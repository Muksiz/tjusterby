// Drawing the road network (roadgraph.js, shaped by roadgeom.js): every segment and every node its own meshes, each
// road type its own look (TYPES): gravel with ruts and potholes, cobblestones (kullersten), a country road with white edge lines and a yellow
// centre line, a four-lane avenue with kerbs, pavements and street lamps, the motorway with its median and guard rails,
// a one-way ramp with arrows. A junction's asphalt, a roundabout's ring and a turning circle belong to their nodes.
// The layer can rebuild what an edit touched (update), show and hide a street's meshes, and light up segments (the
// road tool's highlight). Also the drawing helpers the railway shares (samplesOf, extrude, bridges, trimToBoard).
import * as THREE from 'three/webgpu'
import { attribute, dot, materialColor, max, min, mix, positionWorld, smoothstep, texture, vec3, vertexColor } from 'three/tsl'
import { gravelTile } from './gravel.js'
import { asphalt as drawAsphalt, normalOf } from './asphalt.js'
import { asphaltSet, addFills, addRoad, cutAway, asphaltSide, normalAt } from './onasphalt.js'
import { roadSurface, kerbVerge, SURFACED, asphaltLook, asphaltTone, UV } from './roadsurface.js'
import { standardMat } from './material.js'
import { roadSnowify } from './winter.js'
import { CELLS, CL } from './roadsnow.js'
import { finish } from './slices.js'
import { BOARD, rng, lerp, clamp, dLine, smooth } from './geo.js'
import { merge, box, cyl, MAT, instanced, clipRing, setLotAsphalt } from './kit.js'
import { TYPES, segsAt, lenOf, nearestOn, parkingBays, openEdge } from './roadgraph.js'
import { carParts } from '../assets/vehicles/car.js'
import { CAR_SIZE } from './vehicles.js'
import { nodeShape, segShape } from './roadgeom.js'
import { ringMouths, FLARE_REACH } from './ringflare.js'
import { createRoadFloor } from './roadfloor.js'
import { onLots } from './lots.js'

// ---------- shared helpers (the railway draws with them too) ----------
// samples along a 2D line with heights and right vectors (a road's points carry their own height, p.y)
export function samplesOf(line, yAt) {
  const out = []
  let s = 0
  for (let i = 0; i < line.length; i++) {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], p = line[i]
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1
    if (i) s += Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1])
    out.push({ x: p[0], z: p[1], y: p.y ?? yAt(p[0], p[1]), rx: -dz / l, rz: dx / l, s, edge: p.edge })
  }
  return out
}
// the road's surface between its rows
export function ribbon(S, rows, vRepeat) {
  const pos = new Float32Array(S.length * 6), uv = new Float32Array(S.length * 4), idx = []
  rows.forEach(([l, r], i) => {
    pos.set(l, i * 6); pos.set(r, i * 6 + 3)
    uv.set([0, S[i].s / vRepeat, 1, S[i].s / vRepeat], i * 4)
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
// Ranges of arc length [[s0, s1], ...]: what is left of `on` once [a, b] is taken out, and dashes over [a, b]
const without = (on, a, b) => on.flatMap(([s0, s1]) => s1 <= a || s0 >= b ? [[s0, s1]] : [...(s0 < a ? [[s0, a]] : []), ...(s1 > b ? [[b, s1]] : [])])
export const dashes = (a, b, len, gap) => { const out = []; for (let s = Math.ceil(a / (len + gap)) * (len + gap); s < b; s += len + gap) out.push([s, Math.min(b, s + len)]); return out }
// Painted lines, one mesh per material: quads lying on the road. A line runs along the rows `inset` in from the left
// edge (side -1), the right edge (1) or on the middle (0), over the ranges given; or through given points.
export function painter(material) {
  const pos = [], idx = []
  const quadStrip = pts => {
    for (let i = 0; i < pts.length; i++) {
      const [x, y, z, nx, nz, h] = pts[i], n = pos.length / 3
      pos.push(x - nx * h, y + .015, z - nz * h, x + nx * h, y + .015, z + nz * h)
      if (i) idx.push(n - 2, n - 1, n, n - 1, n + 1, n)
    }
  }
  return {
    along(S, rows, side, inset, wd, ranges) {
      const at = i => {
        const [l, r] = rows[i], ux = r[0] - l[0], uz = r[2] - l[2], w = Math.hypot(ux, uz) || 1, o = side < 0 ? inset : side > 0 ? w - inset : w / 2
        return [l[0] + ux / w * o, lerp(l[1], r[1], o / w), l[2] + uz / w * o, ux / w, uz / w]
      }
      const point = s => {
        let i = 0
        while (i < S.length - 2 && S[i + 1].s < s) i++
        const f = clamp((s - S[i].s) / ((S[i + 1].s - S[i].s) || 1), 0, 1), a = at(i), b = at(i + 1)
        return [0, 1, 2, 3, 4].map(k => lerp(a[k], b[k], f))
      }
      for (const [s0, s1] of ranges) {
        if (s1 - s0 < .05 || S.length < 2) continue
        const pts = [point(s0)]
        for (let i = 0; i < S.length; i++) if (S[i].s > s0 && S[i].s < s1) pts.push(at(i))
        pts.push(point(s1))
        quadStrip(pts.map(p => [...p.slice(0, 5), wd / 2]))
      }
    },
    // a line through given points [x, z, y]
    through(P, wd) {
      quadStrip(P.map((p, i) => {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
        return [p[0], p[2], p[1], -(b[1] - a[1]) / d, (b[0] - a[0]) / d, wd / 2]
      }))
    },
    mesh() {
      if (!idx.length) return null
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      g.setIndex(idx)
      g.computeVertexNormals()
      const m = new THREE.Mesh(g, material)
      m.receiveShadow = true
      return m
    },
  }
}
// sweep a cross-section profile [[offsetRight, dy], ...] along the samples (dyAt(p, o): more height at offset o)
export function extrude(S, profile, vRepeat = 10, dyAt = null) {
  const np = profile.length, ns = S.length
  const pos = new Float32Array(ns * np * 3), uv = new Float32Array(ns * np * 2)
  const pu = [0]
  for (let k = 1; k < np; k++) pu.push(pu[k - 1] + Math.hypot(profile[k][0] - profile[k - 1][0], profile[k][1] - profile[k - 1][1]))
  for (let i = 0; i < ns; i++) {
    const p = S[i]
    for (let k = 0; k < np; k++) {
      const [o, dy] = profile[k], j = i * np + k
      pos[j * 3] = p.x + p.rx * o; pos[j * 3 + 1] = p.y + dy + (dyAt ? dyAt(p, o) : 0); pos[j * 3 + 2] = p.z + p.rz * o
      uv[j * 2] = pu[k] / pu[np - 1]; uv[j * 2 + 1] = p.s / vRepeat
    }
  }
  const idx = []
  for (let i = 0; i < ns - 1; i++) for (let k = 0; k < np - 1; k++) {
    const a = i * np + k, b = a + 1, c = a + np, d = c + 1
    idx.push(a, b, c, b, d, c)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  g.userData.perSample = (np - 1) * 6
  return g
}
// a gravel road's strip: its profile from one loose edge to the other (the gravel texture's width across)
const GRAVEL_W = 5.6
// the way the road runs through junction nid (segs: the segments at it): the unit [x, z] between the two of them that
// leave it most nearly opposite, or null when none do (a bend, or no two)
function throughDir(nid, segs) {
  const outs = segs.map(sg => {
    const P = sg.pts, at = sg.a === nid ? 0 : P.length - 1, q = P[Math.min(P.length - 1, Math.max(0, at + (at ? -3 : 3)))]
    const dx = q[0] - P[at][0], dz = q[1] - P[at][1], l = Math.hypot(dx, dz) || 1
    return [dx / l, dz / l]
  })
  let best = null, cos = -.7
  for (let i = 0; i < outs.length; i++) for (let j = i + 1; j < outs.length; j++) {
    const c = outs[i][0] * outs[j][0] + outs[i][1] * outs[j][1]
    if (c < cos) { cos = c; const dx = outs[i][0] - outs[j][0], dz = outs[i][1] - outs[j][1], l = Math.hypot(dx, dz); best = [dx / l, dz / l] }
  }
  return best
}
// runs of samples in [a, b) where ok(k) holds: [[from, to], ...] with `to` exclusive
export function runsOf(a, b, ok) {
  const out = []
  for (let k = a; k < b; k++) { if (!ok(k)) continue; let j = k; while (j < b && ok(j)) j++; out.push([k, j]); k = j }
  return out
}
// ploughed: paved roads and rail take no snow on what faces up in winter (see winter.js); the roads' own (paved) have
// the snow that lies on them until a plough clears it instead (roadSnowify, roadsnow.js)
export const clear = m => { m.userData.noSnow = true; return m }
const paved = m => { roadSnowify(clear(m)); return m }

// ---------- textures ----------
// a junction's asphalt, in the roads' own grey (plain: its lines are painted on it, roadmesh.js)
export function roadTexture(kind) {
  const W = 128, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const g = cv.getContext('2d'), r = rng(kind === 'e18' ? 2 : kind === 'gata' ? 4 : 3)
  g.fillStyle = kind === 'e18' ? '#4d5054' : kind === 'gata' ? '#525456' : '#585a5c'; g.fillRect(0, 0, W, H)
  for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${r.range(.03, .09)})`; g.fillRect(r() * W, r() * H, 2, 2) }
  const t = new THREE.CanvasTexture(cv)
  // (repeating both ways: a junction's asphalt is laid by its x and z, far past one road's width)
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}
// the worn asphalt of roadsurface.js: its texture and the normal map of its height (the vertex colours tint it)
let ASPHALT_MAPS = null
const asphaltMaps = () => ASPHALT_MAPS ??= drawMaps()
function drawMaps() {
  const n = 256, a = drawAsphalt(n), data = (rgb, srgb) => {
    const rgba = new Uint8Array(n * n * 4)
    for (let i = 0; i < n * n; i++) { rgba[i * 4] = rgb[i * 3]; rgba[i * 4 + 1] = rgb[i * 3 + 1]; rgba[i * 4 + 2] = rgb[i * 3 + 2]; rgba[i * 4 + 3] = 255 }
    const t = new THREE.DataTexture(rgba, n, n, THREE.RGBAFormat)
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter
    t.anisotropy = 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true
    return t
  }
  return { map: data(a.rgb, true), normalMap: data(normalOf(a.height, n, 2.6), false) }
}
// the same worn asphalt for a paved yard (the refinery's), tinted by its vertex colours: snow lies on it as on the ground
export function wornAsphalt(offset, extra = {}) {
  const m = standardMat({ ...asphaltMaps(), vertexColors: true, roughness: .95, polygonOffset: true, polygonOffsetFactor: offset, polygonOffsetUnits: offset, ...extra })
  m.userData.snowMask = true
  return m
}
export function gravelMaterial() {
  const { width, height, color, normal } = gravelTile()
  const texture = data => {
    const t = new THREE.DataTexture(data, width, height)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.generateMipmaps = true
    t.minFilter = THREE.LinearMipmapLinearFilter
    t.magFilter = THREE.LinearFilter
    t.anisotropy = 8
    t.needsUpdate = true
    return t
  }
  const map = texture(color)
  map.colorSpace = THREE.SRGBColorSpace
  const m = standardMat({ map, normalMap: texture(normal), color: 0xf2f2f2, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  m.userData.snowMask = true
  return m
}
// a cobbled street (kullersten): rows of grey granite setts, each a little different, in dark joints, and a band of
// long kerb stones down each edge (plain: none, for a junction). Each row is offset half a sett from the one before
function cobbleTexture(plain = false) {
  const W = 128, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const g = cv.getContext('2d'), r = rng(51), SW = 9, SH = 7
  g.fillStyle = '#4a4744'; g.fillRect(0, 0, W, H)
  for (let row = 0, y = 0; y < H; row++, y += SH) {
    for (let x = row % 2 ? -SW / 2 : 0; x < W; x += SW) {
      const v = Math.round(r.range(-14, 14)), warm = r() < .25 ? 8 : 0
      g.fillStyle = `rgb(${128 + v + warm},${124 + v},${118 + v - warm})`
      g.fillRect(x + 1, y + 1, SW - 2, SH - 2)
      g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 1.5, y + 1.2, SW - 3, 1.2)
    }
  }
  if (!plain) for (const x0 of [0, W - 7]) for (let y = 0; y < H; y += 20) {
    const v = Math.round(r.range(-10, 10))
    g.fillStyle = '#3e3b38'; g.fillRect(x0, y, 7, 20)
    g.fillStyle = `rgb(${150 + v},${147 + v},${140 + v})`; g.fillRect(x0 + 1, y + 1, 5, 18)
  }
  const t = new THREE.CanvasTexture(cv)
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
  return t
}
// how far a gravel road rises (humps) or sinks (potholes) at arc length s, offset o from the middle
export function haxBump(s, o) {
  const hump = .16 * Math.sin(s * .9 + Math.sin(s * .23) * 2) * Math.sin(s * .37 + 1.3) + .06 * Math.sin(s * 2.3 + o * 1.7)
  const k = Math.round(s / 7), c = k * 7 + Math.sin(k * 12.9898) * 2.2, side = Math.sin(k * 78.233) > 0 ? 1.2 : -1.2
  const d = Math.hypot((s - c) / 1.3, (o - side) / .9)
  return hump - (d < 1 ? .24 * (1 - d * d) : 0)
}

// ---------- materials (shared: one of each, so lot clipping and snow apply once) ----------
// (drawn over each other where they meet by their polygon offsets, nearer the more negative: the small lanes (-1), the
// gravel, the cobbles and the dirt (-2) under a junction's asphalt (-3) under the asphalt roads and the rings (-4), the
// rings' paint (-5) and the lines (-6, -8) over all: asphalt always over gravel and cobbles where they meet)
let MATS = null
function mats() {
  if (MATS) return MATS
  const asphalt = kind => paved(standardMat({ map: roadTexture(kind), roughness: .88, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }))
  const lip = color => { const m = standardMat({ color, roughness: .95, side: THREE.DoubleSide }); m.userData.noSnow = true; return m }
  const paint = color => paved(standardMat({ color, roughness: .75, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }))
  const maps = asphaltMaps(), worn = (roughness, offset, extra = {}) => standardMat({ ...maps, normalScale: new THREE.Vector2(1, 1), vertexColors: true, roughness, polygonOffset: true, polygonOffsetFactor: offset, polygonOffsetUnits: offset, ...extra })
  MATS = {
    // (the roads' carriageway, and the shoulder and verge beside it, roadsurface.js; a street's own is still its picture's)
    carriage: paved(worn(.9, -4)), verge: worn(.95, -2),
    surface: { gata: asphalt('gata') },
    cobble: paved(standardMat({ map: cobbleTexture(), roughness: .95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })),
    cobbleNode: paved(standardMat({ map: cobbleTexture(true), roughness: .95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })),
    gravel: gravelMaterial(),
    // a junction's own asphalt, the road through it's (plain: no lines), under the roads that meet there
    node: Object.fromEntries(['road', 'gata', 'e18'].map(k => [k, paved(standardMat({ map: roadTexture(k), roughness: .88, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }))])),
    // (a country road's or the motorway's junction, a roundabout's top and a turning circle: the carriageway's own asphalt,
    // roadsurface.js asphaltLook, under the roads that meet there; a street's junction keeps its picture, node above)
    junction: paved(worn(.9, -3)),
    ringTop: paved(worn(.9, -4)),
    lip: lip(0x585a5c), lipE18: lip(0x4d5054), lipGravel: lip(0x8a7a5c), lipCobble: lip(0x6e6a64),
    white: paint(0xefefe6), yellow: paint(0xe9c444),
    median: paved(standardMat({ color: 0x6d7a5a, roughness: .9, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })),
    ringPaint: paved(standardMat({ color: 0xefefe6, roughness: .8, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })),
    turnPaint: paved(standardMat({ color: 0xefefe6, roughness: .8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 })),
    bridge: standardMat({ color: 0xb9b6ad, roughness: .8, side: THREE.DoubleSide }),
    rail: standardMat({ color: 0xc7cbcd, metalness: .6, roughness: .35, side: THREE.DoubleSide }),
    post: standardMat({ color: 0x9aa0a3, metalness: .5, roughness: .4 }),
    kerb: clear(standardMat({ color: 0xb4b1a8, roughness: .9 })),
    stone: standardMat({ roughness: 1, flatShading: true }),
    arrow: standardMat({ color: 0xf2f2ee, roughness: .8, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }),
    island: standardMat({ color: 0xc9c6bd, roughness: .9 }),
    grass: standardMat({ color: 0x7fae55, roughness: 1 }),
  }
  // (a roundabout's own: the roads under it are clipped away inside it, kit.js clipRing)
  MATS.ringTop.userData.noLotClip = true
  MATS.ringPaint.userData.noLotClip = true
  // Use the same world-space asphalt as the junction (roadsurface.js asphaltLook). The gravel texel
  // breaks up the fade so the boundary follows the stones and wheel tracks.
  const approach = MATS.gravel.clone()
  const t = attribute('gravelShare', 'float')
  const share = smoothstep(.08, .92, t.add(materialColor.r.sub(.35).mul(.22)))
  approach.colorNode = mix(texture(MATS.junction.map, positionWorld.xz.mul(UV)).mul(vec3(...asphaltTone())), materialColor, share)
  MATS.approach = approach
  // (the car parks: their asphalt-grey parts in the carriageway's own picture and tone, laid by the world's x and z as a
  // junction's is, so a road runs into one with no change of surface; their lines, kerbs and grass as they were. A lot
  // tinted by its vertex colours has them divided out again where the picture goes, the material multiplying them in)
  setLotAsphalt(m => {
    const tex = texture(MATS.junction.map, positionWorld.xz.mul(UV)).rgb.mul(vec3(...asphaltTone()))
    const base = m.vertexColors ? vertexColor().rgb : materialColor.rgb
    const lum = dot(base, vec3(.2126, .7152, .0722)), sat = max(max(base.r, base.g), base.b).sub(min(min(base.r, base.g), base.b))
    const grey = smoothstep(.05, .07, lum).mul(smoothstep(.3, .22, lum)).mul(smoothstep(.04, .02, sat))
    m.colorNode = m.vertexColors ? mix(vec3(1), tex.div(max(base, vec3(.01))), grey) : mix(base, tex, grey)
    m.needsUpdate = true
  })
  // (the surfaces a road lays, the ground as drawn kept under them: roadfloor.js)
  for (const m of [MATS.carriage, MATS.verge, MATS.cobble, MATS.cobbleNode, MATS.gravel, MATS.approach, MATS.ringTop, MATS.junction, ...Object.values(MATS.surface), ...Object.values(MATS.node)]) m.userData.surface = true
  return MATS
}

// ---------- bridges ----------
// cached bounding box [x0, x1, z0, z1] per road line, so nearRoads/nearRamp skip distant streets in O(1)
const LINE_BOX = new WeakMap()
function lineBox(line) {
  let b = LINE_BOX.get(line)
  if (b) return b
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
  for (const p of line) {
    if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]
    if (p[1] < z0) z0 = p[1]; if (p[1] > z1) z1 = p[1]
  }
  b = [x0, x1, z0, z1]
  LINE_BOX.set(line, b)
  return b
}
// the streets other than street `own` (L.roads) near (x, z): [street, distance off its middle, its height there]
function nearRoads(L, x, z, own, reach) {
  const out = []
  for (const r of L.roads) {
    if (r.id === own) continue
    const pad = reach + r.w / 2, [x0, x1, z0, z1] = lineBox(r.line)
    if (x < x0 - pad || x > x1 + pad || z < z0 - pad || z > z1 + pad) continue
    let bd = Infinity, bp = null
    for (const p of r.line) { if (Math.abs(p[0] - x) > pad || Math.abs(p[1] - z) > pad) continue; const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd) { bd = d; bp = p } }
    if (bp && bd < pad) out.push([r, bd, bp.y])
  }
  return out
}
// does (x, z) lie beside one of the motorway's ramps?
const RAMP_GAP = TYPES.motorvag.w / 2 + TYPES.ramp.w
const nearRamp = (L, x, z) => L.roads.some(r => {
  if (r.kind !== 'ramp') return false
  const [x0, x1, z0, z1] = lineBox(r.line)
  if (x < x0 - RAMP_GAP || x > x1 + RAMP_GAP || z < z0 - RAMP_GAP || z > z1 + RAMP_GAP) return false
  return r.line.some(p => Math.abs(p[0] - x) < RAMP_GAP && Math.abs(p[1] - z) < RAMP_GAP && Math.hypot(p[0] - x, p[1] - z) < RAMP_GAP)
})
// would a pier at sample p (as wide as the road) stand on the railway, or on another road that runs underneath?
function pierInTheWay(L, p, half, own) {
  return [-1, 0, 1].some(k => {
    const x = p.x + p.rx * half * .8 * k, z = p.z + p.rz * half * .8 * k
    // A rail pier sits on its own track axis. Check the road below it instead.
    if (own == null) return L.roadD(x, z) < 2
    return L.railD(x, z) < 6.5 || nearRoads(L, x, z, own, 2.5).some(([, , y]) => y < p.y - 1.3)
  })
}
// does another street run within `reach` of (x, z) at about height y, so it joins this one there?
const joins = (L, x, z, y, own, reach) => nearRoads(L, x, z, own, reach).some(([, , ry]) => Math.abs(ry - y) < 1.5)

// Deck, parapets and piers wherever the line runs above the ground. own: the street the road is on (none for the
// railway), so its piers keep off the other roads and the rail, and its parapets open where another road joins it
export function bridges(L, S, half, group, own = null, parapet = 1.1) {
  const M = mats()
  const up = S.map(p => p.y - L.height(p.x, p.z) > 1.4)
  let i = 0
  while (i < S.length) {
    if (!up[i]) { i++; continue }
    let j = i
    while (j < S.length && up[j]) j++
    const inJunction = k => own != null && joins(L, S[k].x, S[k].z, S[k].y, own, half)
    let a = i, b = j
    while (a > 0 && i - a < 3 && !inJunction(a - 1)) a--
    while (b < S.length && b - j < 3 && !inJunction(b)) b++
    const run = S.slice(a, b)
    if (run.length > 2) {
      const slab = new THREE.Mesh(extrude(run, [[half + .6, -.15], [half + .6, -1.3], [-half - .6, -1.3], [-half - .6, -.15], [half + .6, -.15]]), M.bridge)
      slab.castShadow = slab.receiveShadow = true
      group.add(slab)
      for (const side of [1, -1]) {
        const o = side * (half + .4)
        const at = p => [p.x + p.rx * o, p.z + p.rz * o]
        const open = run.map(p => own != null && (joins(L, ...at(p), p.y, own, 1) || (own === 'e18' && nearRamp(L, ...at(p))) || (String(own).startsWith('ramp') && dLine(...at(p), L.e18Line) < RAMP_GAP)))
        for (const [k, jj] of runsOf(0, run.length, k => !open[k])) {
          if (jj - k < 2) continue
          const wall = new THREE.Mesh(extrude(run.slice(k, jj), [[o + .2, parapet], [o + .2, -.15], [o - .2, -.15], [o - .2, parapet], [o + .2, parapet]]), M.bridge)
          wall.castShadow = wall.receiveShadow = true
          group.add(wall)
        }
      }
      const over = own != null && L.map.roadOver?.some(o => o.id === own)
      const piers = []
      for (let k = 0; k < run.length; k += 8) {
        const p = run[k], g = L.height(p.x, p.z), hgt = p.y - 1.3 - g
        if (hgt < 2 || pierInTheWay(L, p, half, own) || over) continue
        piers.push({ x: p.x, y: g - 1, z: p.z, ry: Math.atan2(p.rx, p.rz), sx: 1.6, sy: hgt + 1, sz: half * 2 * .8 })
      }
      if (own == null && piers.length > 2 && L.map.railEndPiers?.some(([x, z]) => run.some(p => Math.hypot(p.x - x, p.z - z) < 8))) piers.splice(1, piers.length - 2)
      if (piers.length) group.add(instanced(box(1, 1, 1), M.bridge, piers))
      // at each end the outermost pier carried back under the deck to where it meets the ground: an abutment
      if (piers.length || over) {
        const idxOf = q => run.findIndex(p => p.x === q.x && p.z === q.z)
        const w = half * .8
        let k0 = piers.length ? idxOf(piers[0]) : -1, k1 = piers.length ? idxOf(piers[piers.length - 1]) : -1
        const free = p => !pierInTheWay(L, p, half, own) && !(own == null && L.roadD(p.x, p.z) < 2) && !L.isWater(p.x, p.z) && L.riverD(p.x, p.z) > 6
        if (!piers.length) {
          let aa = 0; while (aa + 1 < run.length && free(run[aa + 1])) aa++
          let bb = run.length - 1; while (bb - 1 > aa && free(run[bb - 1])) bb--
          k0 = aa > 0 ? aa : -1; k1 = bb < run.length - 1 ? bb : -1
          if (k0 >= 0 && k1 >= 0) {
            const d = Math.min(run[k0].s - run[0].s, run.at(-1).s - run[k1].s)
            while (k0 > 0 && run[k0].s - run[0].s > d + .01) k0--
            while (k1 < run.length - 1 && run.at(-1).s - run[k1].s > d + .01) k1++
          }
        }
        for (const [from, to, step] of [[k0, 0, -1], [k1, run.length - 1, 1]]) {
          if (from < 0) continue
          const seg = [run[from]]
          for (let k = from + step; step < 0 ? k >= to : k <= to; k += step) {
            if (!free(run[k])) break
            seg.push(run[k])
            if (run[k].y - 1.3 - L.height(run[k].x, run[k].z) < .05) break
          }
          if (seg.length < 2) continue
          if (step < 0) seg.reverse()
          const ab = new THREE.Mesh(extrude(seg, [[w, -1.3], [w - .001, -1.3], [-w + .001, -1.3], [-w, -1.3], [w, -1.3]], 10,
            (p, o) => Math.abs(o) < w - .0005 ? L.height(p.x, p.z) - 1 - (p.y - 1.3) : 0), M.bridge)
          ab.castShadow = ab.receiveShadow = true
          group.add(ab)
          for (const p of [seg[0], seg[seg.length - 1]]) {
            const top = p.y - 1.3, bot = L.height(p.x, p.z) - 1, at = o => [p.x + p.rx * o, p.z + p.rz * o]
            const v = [[...at(w), top], [...at(-w), top], [...at(-w), bot], [...at(w), bot]].map(([x, z, y]) => [x, y, z])
            const g = new THREE.BufferGeometry()
            g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals()
            const cap = new THREE.Mesh(g, M.bridge); cap.castShadow = cap.receiveShadow = true
            group.add(cap)
          }
        }
      }
    }
    i = j
  }
}

// Cut what a group holds flush with the board's edge: each triangle that crosses it is clipped against the edge (every
// attribute carried along), and those wholly outside go. Only meshes drawn in the world's own frame.
const _zero = new THREE.Vector3(), IDENTITY = new THREE.Matrix4()
export function trimToBoard(group) { finish(trimSteps(group)) }
function* trimSteps(group) {
  const { x0, x1, z0, z1 } = BOARD
  const planes = [[0, 1, -x0], [0, -1, x1], [2, 1, -z0], [2, -1, z1]]
  for (const m of group.children) {
    if (!m.isMesh || m.isInstancedMesh || !m.position.equals(_zero) || m.rotation.x || m.rotation.y || m.rotation.z || m.scale.x !== 1) continue
    const pos = m.geometry.attributes.position
    if (!pos) continue
    let any = false
    for (let i = 0; i < pos.count && !any; i++) any = pos.getX(i) < x0 || pos.getX(i) > x1 || pos.getZ(i) < z0 || pos.getZ(i) > z1
    if (!any) continue
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, names = Object.keys(g.attributes), A = names.map(n => g.attributes[n])
    const out = names.map(() => [])
    const vert = i => A.map(a => Array.from({ length: a.itemSize }, (_, c) => a.array[i * a.itemSize + c]))
    const mix = (a, b, f) => a.map((v, k) => v.map((x, c) => x + (b[k][c] - x) * f))
    const xyz = g.attributes.position, inside = i => { const x = xyz.getX(i), z = xyz.getZ(i); return x >= x0 && x <= x1 && z >= z0 && z <= z1 }
    for (let t = 0; t < xyz.count; t += 3) {
      if (t % 3000 === 2997) yield
      // (one wholly on the board goes as it is)
      if (inside(t) && inside(t + 1) && inside(t + 2)) {
        for (let n = 0; n < A.length; n++) { const a = A[n].array, size = A[n].itemSize; for (let c = t * size; c < (t + 3) * size; c++) out[n].push(a[c]) }
        continue
      }
      let poly = [vert(t), vert(t + 1), vert(t + 2)]
      for (const [ax, sg, off] of planes) {
        const d = v => sg * v[0][ax] + off, next = []
        for (let k = 0; k < poly.length; k++) {
          const a = poly[k], b = poly[(k + 1) % poly.length], da = d(a), db = d(b)
          if (da >= 0) next.push(a)
          if ((da >= 0) !== (db >= 0)) next.push(mix(a, b, da / (da - db)))
        }
        poly = next
        if (poly.length < 3) break
      }
      for (let k = 1; k + 1 < poly.length; k++) for (const v of [poly[0], poly[k], poly[k + 1]]) v.forEach((vals, n) => out[n].push(...vals))
    }
    const geo = new THREE.BufferGeometry()
    names.forEach((n, k) => geo.setAttribute(n, new THREE.Float32BufferAttribute(out[k], A[k].itemSize)))
    geo.computeBoundingSphere()
    if (m.geometry !== geo) m.geometry.dispose()
    m.geometry = geo
    yield
  }
}

// ---------- the layer ----------
// L: the land (L.net.N the network, L.net.shapes its nodes' shapes, L.roads its streets); parent: the group to draw in
// The snow on the roads (roadsnow.js, winter.js roadSnowify): each mesh of a segment or junction drawn with a paved
// material gets the attribute snowCell on its vertices: on a segment the cell along (base + .5 + s / CL) and where
// across it (0 its left edge, 1 its right, as it runs), found by the nearest point of its samples; on a junction its
// one cell (and a half) and 2. Instanced meshes (the lane ticks) take a copy of their material without the snow instead.
const _v = new THREE.Vector3(), plainMats = new Map()
const plainOf = m => { let p = plainMats.get(m); if (!p) { p = m.clone(); delete p.fx.roadSnow; plainMats.set(m, p) } return p }
function* snowTag(g) {
  const sn = g.userData.snow
  if (!sn) return
  g.updateMatrixWorld(true)
  const all = []
  g.traverse(o => { if (o.isMesh && o.material?.fx?.roadSnow && !o.geometry.attributes.snowCell) all.push(o) })
  for (const o of all) {
    if (o.isInstancedMesh || sn.base == null) { o.material = plainOf(o.material); continue }
    const pos = o.geometry.attributes.position, out = new Float32Array(pos.count * 2)
    let k = 0
    for (let i = 0; i < pos.count; i++) {
      if (i % 1500 === 1499) yield
      _v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld)
      // (a junction: its cell and a half, clear of the edge between it and the one before when the shader takes .5 off)
      if (!sn.S) { out[i * 2] = sn.base + 1; out[i * 2 + 1] = 2; continue }
      // (the nearest piece of the samples: from the last one found, then everywhere if that is not near)
      const S = sn.S, near = (a, b) => {
        let bd = Infinity, bk = a, bu = 0, bo = 0
        for (let j = Math.max(0, a); j < Math.min(S.length - 1, b); j++) {
          const p = S[j], q = S[j + 1], dx = q.x - p.x, dz = q.z - p.z, l2 = dx * dx + dz * dz || 1
          const u = clamp(((_v.x - p.x) * dx + (_v.z - p.z) * dz) / l2, 0, 1), ex = _v.x - p.x - dx * u, ez = _v.z - p.z - dz * u, d = ex * ex + ez * ez
          if (d < bd) { bd = d; bk = j; bu = u; bo = ex * lerp(p.rx, q.rx, u) + ez * lerp(p.rz, q.rz, u) }
        }
        return { d: Math.sqrt(bd), k: bk, u: bu, o: bo }
      }
      let r = near(k - 8, k + 9)
      if (r.d > sn.half + 1.5) r = near(0, S.length)
      k = r.k
      out[i * 2] = sn.base + .5 + lerp(S[r.k].s, S[r.k + 1].s, r.u) / CL
      out[i * 2 + 1] = clamp(.5 + r.o / (2 * sn.half), 0, 1)
    }
    o.geometry.setAttribute('snowCell', new THREE.BufferAttribute(out, 2))
  }
}

// (cells: where the lanes' cells for the snow go, roadsnow.js: the board's own, or a test's)
// only: the ids it draws ({ nodes, segs }), else the whole network
export function createRoadLayer(L, parent, cells = CELLS, only = null) { return finish(roadLayerSteps(L, parent, cells, only)) }
// (the same a segment or junction at a time: slices.js)
export function* roadLayerSteps(L, parent, cells = CELLS, only = null) {
  const M = mats(), group = new THREE.Group()
  parent.add(group)
  const segMeshes = new Map(), nodeMeshes = new Map(), hidden = new Set(), ringFills = new Map()
  const N = () => L.net.N
  // (the ground as drawn kept under every road surface drawn here, roadfloor.js: what each segment and node lays, by the
  // materials of its surfaces, while it is shown)
  const floor = createRoadFloor()
  const partsOf = g => {
    const out = []
    g.updateMatrixWorld(true)
    g.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || !o.material.userData.surface) return
      const geo = o.geometry, e = o.matrixWorld
      out.push({ pos: geo.attributes.position.array, idx: geo.index?.array ?? null, e: e.equals(IDENTITY) ? null : e.elements.slice() })
    })
    return out
  }
  const lay = (id, g, shown) => { if (shown) floor.set(id, partsOf(g)); else floor.remove(id) }
  const streetOf = sid => L.roads.find(r => r.segs?.includes(sid))?.id ?? N().segs[sid]?.street

  // a shoulder and verge with what lies on other roads' or junctions' asphalt cut away (onasphalt.js): that of the
  // junctions nids, those a short road away from them, and the roads meeting there (own: the road it lies beside)
  function asphaltBy(nids, own = null) {
    const at = new Set(nids), segs = new Set(), set = asphaltSet()
    for (const nid of nids) for (const s of segsAt(N(), nid)) if (Math.hypot(N().nodes[s.a].x - N().nodes[s.b].x, N().nodes[s.a].z - N().nodes[s.b].z) < 30) at.add(s.a).add(s.b)
    const places = [...at].map(nid => [N().nodes[nid].x, N().nodes[nid].z])
    for (const nid of at) { addFills(set, L.net.shapes[nid]); for (const s of segsAt(N(), nid)) if (s.id !== own) segs.add(s.id) }
    for (const id of segs) addRoad(set, segShape(N(), id, L.net.shapes).S, places)
    return set
  }
  function offAsphalt(geo, set) {
    const names = ['position', 'color', 'uv', 'normal'], cut = cutAway(names.map(n => [geo.attributes[n].array, geo.attributes[n].itemSize]), geo.index.array, set)
    if (!cut) return geo
    names.forEach((n, i) => geo.setAttribute(n, new THREE.BufferAttribute(cut.arrays[i], geo.attributes[n].itemSize)))
    geo.setIndex(cut.idx)
    return geo
  }

  // ----- a segment -----
  // (yields between its parts: a long stretch of motorway is many frames' work, slices.js)
  function* drawSeg(sid) {
    const seg = N().segs[sid], T = TYPES[seg.type], h = T.w / 2, g = new THREE.Group()
    g.userData.seg = sid
    const shape = segShape(N(), sid, L.net.shapes)
    let S = shape.S
    if (S.length < 2) return g
    // an end at the board's edge (openEdge: the road's last piece there) runs straight on past it, level; trimToBoard cuts
    // it flush with the edge
    const past = (p, q) => {
      if (Math.min(p.x - BOARD.x0, BOARD.x1 - p.x, p.z - BOARD.z0, BOARD.z1 - p.z) > 3) return null
      const d = Math.hypot(p.x - q.x, p.z - q.z) || 1, k = (T.w + 4) / d, x = p.x + (p.x - q.x) * k, z = p.z + (p.z - q.z) * k
      return { ...p, x, z, row: [[x - p.rx * h, p.y, z - p.rz * h], [x + p.rx * h, p.y, z + p.rz * h]] }
    }
    if (openEdge(N(), sid, 0)) { const e = past(S[0], S[1]); if (e) { S = [e, ...S]; let s = 0; S = S.map((p, i) => (i && (s += Math.hypot(p.x - S[i - 1].x, p.z - S[i - 1].z)), { ...p, s })) } }
    if (openEdge(N(), sid, 1)) { const e = past(S[S.length - 1], S[S.length - 2]); if (e) S = [...S, { ...e, s: S[S.length - 1].s + Math.hypot(e.x - S[S.length - 1].x, e.z - S[S.length - 1].z) }] }
    const rows = S.map(p => p.row), len = S[S.length - 1].s, own = streetOf(sid)
    // (its lanes' cells for the snow on them, roadsnow.js: tagged on its meshes once drawn, snowTag)
    g.userData.snow = { S, half: h, base: cells.addSeg(sid, S, h) }
    // the painted lines, broken where the map says (beside a merge lane)
    const edge = { [-1]: [[0, len]], 1: [[0, len]] }, dashed = { [-1]: [], 1: [] }
    const sOf = ([x, z]) => { let bs = 0, bd = 1e18; for (let i = 0; i < S.length - 1; i++) { const a = S[i], b = S[i + 1], dx = b.x - a.x, dz = b.z - a.z, ll = dx * dx + dz * dz, u = ll ? clamp(((x - a.x) * dx + (z - a.z) * dz) / ll, 0, 1) : 0, d = (x - a.x - u * dx) ** 2 + (z - a.z - u * dz) ** 2; if (d < bd) { bd = d; bs = lerp(a.s, b.s, u) } } return { s: bs, d: Math.sqrt(bd) } }
    for (const b of N().marks ?? []) {
      if (b.street !== seg.street) continue
      const A = sOf(b.from), B = sOf(b.to)
      if (A.d > T.w * 1.5 && B.d > T.w * 1.5) continue
      const a = Math.min(A.s, B.s), c = Math.max(A.s, B.s)
      if (c - a < .1) continue
      const k = S.reduce((bi, p, i) => Math.hypot(p.x - b.ref[0], p.z - b.ref[1]) < Math.hypot(S[bi].x - b.ref[0], S[bi].z - b.ref[1]) ? i : bi, 0)
      const side = (b.ref[0] - S[k].x) * S[k].rx + (b.ref[1] - S[k].z) * S[k].rz > 0 ? 1 : -1
      edge[side] = without(edge[side], a, c)
      if (b.what === 'dash') dashed[side].push(...dashes(a, c, 1.5, 1.5))
    }
    // and open where another road joins this one at a junction it runs through (roadgeom.js: the node's gaps)
    const open = { [-1]: [], 1: [] }, mouth = { [-1]: [], 1: [] }
    // (and the junctions past a joint at either end, a plain node with no other road: a corner there can run on into
    // this segment, roadgeom.js throughShape lineOf)
    const beyond = [seg.a, seg.b].flatMap(nid => {
      const at = segsAt(N(), nid)
      if (N().nodes[nid]?.kind !== 'plain' || at.length !== 2) return []
      const on = at.find(sg => sg.id !== sid)
      return on ? [on.a === nid ? on.b : on.a] : []
    })
    for (const nid of [seg.a, seg.b, ...beyond]) for (const gp of L.net.shapes[nid]?.gaps ?? []) {
      if (gp.seg !== sid) continue
      const A = sOf(gp.a), B = sOf(gp.b)
      if (A.d > h + 2 && B.d > h + 2) continue
      const k = S.reduce((bi, p, i) => Math.hypot(p.x - gp.ref[0], p.z - gp.ref[1]) < Math.hypot(S[bi].x - gp.ref[0], S[bi].z - gp.ref[1]) ? i : bi, 0)
      const side = (gp.ref[0] - S[k].x) * S[k].rx + (gp.ref[1] - S[k].z) * S[k].rz > 0 ? 1 : -1
      const a = Math.max(0, Math.min(A.s, B.s) - .2), c = Math.min(len, Math.max(A.s, B.s) + .2)
      if (c - a < .1) continue
      edge[side] = without(edge[side], a, c)
      open[side].push([a, c])
      // (its edge line carried across the mouth broken, as a main road's is past a side road)
      mouth[side].push(...dashes(a + .5, c - .5, 1, 1))
    }
    const isOpen = (sg, s) => open[sg].some(([a, c]) => s > a && s < c)
    // the surface
    if (seg.type === 'grus') {
      // sampled for humps and potholes; a crown in the middle and two sunken wheel tracks
      const F = []
      for (let i = 0; i < S.length; i++) {
        if (i) { const q = S[i - 1], p = S[i], n = Math.ceil(Math.hypot(p.x - q.x, p.z - q.z) / 1.5); for (let k = 1; k < n; k++) { const t = k / n; F.push({ x: lerp(q.x, p.x, t), z: lerp(q.z, p.z, t), y: lerp(q.y, p.y, t), rx: lerp(q.rx, p.rx, t), rz: lerp(q.rz, p.rz, t), s: lerp(q.s, p.s, t) }) } }
        F.push(S[i])
      }
      const prof = [[-h - .4, -.14], [-h, .02], [-1.35, -.06], [0, .06], [1.35, -.06], [h, .02], [h + .4, -.14]].map(([o, dy]) => [clamp(o, -h - .4, h + .4), dy])
      const dyOf = new Map(prof.map(([o, dy]) => [o, dy]))
      const gnd = (x, z) => Math.max(L.height(x, z), L.groundY ? L.groundY(x, z) : -Infinity)
      const pavedEnd = nid => segsAt(N(), nid).some(other => other.type !== 'grus' && other.type !== 'sten')
      const start = pavedEnd(seg.a), end = pavedEnd(seg.b)
      const fade = Math.min(7, len / (start && end ? 2 : 1))
      const mixAt = s => smooth(0, fade, Math.min(start ? s : len, end ? len - s : len))
      const bumpy = new THREE.Mesh(extrude(F, prof, 24, (p, o) => {
        // (the loose edge dips off the road, but not across a mouth where another road joins: it runs on level there)
        const dy = Math.abs(o) > h && isOpen(Math.sign(o), p.s) ? .02 : dyOf.get(o), y = p.y + dy + haxBump(p.s, o) + .06, x = p.x + p.rx * o, z = p.z + p.rz * o
        return Math.max(y, gnd(x, z) + (Math.abs(o) > h ? .04 : .16)) - p.y - dy
      }), start || end ? M.approach : M.gravel)
      if (start || end) {
        const geo = bumpy.geometry, pos = geo.attributes.position, share = new Float32Array(pos.count)
        F.forEach((p, i) => {
          const t = mixAt(p.s)
          // Flatten the crown and taper the shoulders into the exact junction row.
          for (let j = 0; j < prof.length; j++) {
            const k = i * prof.length + j, u = clamp(.5 + prof[j][0] / (2 * h), 0, 1)
            share[k] = t
            if (t === 1) continue
            const row = p.row
            const x = row ? lerp(row[0][0], row[1][0], u) : p.x + p.rx * h * (2 * u - 1)
            const z = row ? lerp(row[0][2], row[1][2], u) : p.z + p.rz * h * (2 * u - 1)
            pos.setXYZ(k, lerp(x, pos.getX(k), t), lerp(p.y - .02, pos.getY(k), t), lerp(z, pos.getZ(k), t))
          }
        })
        geo.setAttribute('gravelShare', new THREE.BufferAttribute(share, 1))
        geo.computeVertexNormals()
      }
      bumpy.receiveShadow = true; bumpy.castShadow = false
      g.add(bumpy)
      // a narrow verge each side, as the paved roads have a wider one (roadsurface.js kerbVerge), broken where another
      // road joins this one (open: the junction's mouth), so no dark strip runs across it
      const sides = [-1, 1].flatMap(sg => runsOf(0, F.length, k => !isOpen(sg, F[k].s)).map(([k0, k1]) => {
        if (k1 - k0 < 2) return null
        const run = F.slice(k0, k1), edge = run.map(p => { const o = sg * (h + .4 * mixAt(p.s)), x = p.x + p.rx * o, z = p.z + p.rz * o; return [x, z, Math.max(p.y - .14 * mixAt(p.s), gnd(x, z) + .04)] })
        return kerbVerge(edge, k => [run[k].rx * sg, run[k].rz * sg], gnd, { narrow: true })
      })).filter(Boolean)
      if (sides.length) { const vm = new THREE.Mesh(offAsphalt(merge(sides), asphaltBy([seg.a, seg.b, ...beyond], sid)), M.verge); vm.receiveShadow = true; g.add(vm) }
      const rs = rng(45 + sid.length * 7 + sid.charCodeAt(sid.length - 1)), stones = []
      for (const p of F) if (rs() < .25 && mixAt(p.s) > .65) {
        const o = rs.pick([-h - .2, -h + .3, 0, h - .3, h + .2]) + rs.range(-.3, .3), sz = rs.range(.18, .42)
        stones.push({ x: p.x + p.rx * o, y: p.y + haxBump(p.s, o) + .05, z: p.z + p.rz * o, sx: sz, sy: sz * .6, sz: sz * rs.range(.8, 1.3), ry: rs() * 3, color: rs.pick([0x8f8a82, 0x77726b, 0xa7a196, 0x6b655d]) })
      }
      if (stones.length) {
        const pebbles = instanced(new THREE.OctahedronGeometry(.55, 0), M.stone, stones, { shadow: false })
        pebbles.name = 'pebbles'
        pebbles.userData.detail = 'pebbles'
        g.add(pebbles)
      }
    } else if (SURFACED.has(seg.type)) {
      // (the shoulder and verge draw in where the segment meets a junction, which lays its own asphalt there)
      const gnd = (x, z) => Math.max(L.height(x, z), L.groundY ? L.groundY(x, z) : -Infinity)
      // (and where its edge opens onto a junction's asphalt beside it, a merge or a slip road's mouth: the gaps above)
      // (drawn in at an end trimmed back to a junction's asphalt, or at a roundabout: not where it runs on through one,
      // whose asphalt only opens one side, the gaps; and none where it runs onto a lot, which is laid over its end)
      const taper = [seg.a, seg.b].map(nid => segsAt(N(), nid).length > 2 && (N().nodes[nid]?.kind !== 'plain' || (L.net.shapes[nid]?.trims?.[sid] ?? 1) > .01))
      const lotted = runsOf(0, S.length, k => onLots(S[k].x, S[k].z, 1)).map(([k, j]) => [S[k].s - .5, S[Math.max(k, j - 1)].s + .5])
      const opened = lotted.length ? { [-1]: [...open[-1], ...lotted], 1: [...open[1], ...lotted] } : open
      // (an end whose junction has a kerb corner on it: that corner's own shoulder and verge carry them on, drawNode)
      const joined = [seg.a, seg.b].map(nid => N().nodes[nid]?.kind === 'plain' && !!L.net.shapes[nid]?.corners?.some(c => c.from === sid || c.to === sid))
      const { road, edge } = roadSurface(S, seg.type, { ground: gnd, taper, joined, open: opened })
      const m = new THREE.Mesh(road, M.carriage)
      m.receiveShadow = true
      g.add(m)
      if (edge) { const e = new THREE.Mesh(offAsphalt(edge, asphaltBy([seg.a, seg.b, ...beyond], sid)), M.verge); e.receiveShadow = true; g.add(e) }
      yield
    } else {
      const m = new THREE.Mesh(ribbon(S, rows, T.kind === 'e18' ? 40 : 24), seg.type === 'sten' ? M.cobble : M.surface[seg.type] ?? M.surface.gata)
      m.receiveShadow = true
      g.add(m)
    }
    // Central Borgå bridges (Mannerheimgatan & Alexandersgatan) use detailed custom 3D structures (porvoobridges.js)
    const customBridge = seg.street === 'Alexandersgatan' || seg.street === 'Mannerheimgatan' || seg.street === 'Västra Mannerheimleden'
    // The E18 over the river to Lovisa already carries a steel rail. Give it a low concrete kerb.
    if (T.kind !== 'ramp' && !customBridge) bridges(L, S, h, g, own, T.kind === 'e18' && L.map.id === 'trip' ? .24 : 1.1)
    yield
    // a skirt down each edge, the asphalt's colour, into the ground (only down to a bridge deck's underside on a bridge;
    // none where the edge is open onto other asphalt, a merge lane's inner edge, and it lies on the ground)
    for (const side of [0, 1]) {
      const sg = side ? 1 : -1, lined = [...edge[sg], ...dashed[sg]], has = s => lined.some(([a, c]) => s >= a - .6 && s <= c + .6)
      const lp = [], idx = []
      rows.forEach((row, i) => {
        const [x, y, z] = row[side], hh = L.height(x, z), up = y - hh
        const bot = up > 1.4 ? y - 1.3 : !has(S[i].s) && up < .5 ? y - .02 : Math.min(y - .45, hh - .4)
        lp.push(x, y - .02, z, x, bot, z)
        if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
      })
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); geo.setIndex(idx); geo.computeVertexNormals()
      const sk = new THREE.Mesh(geo, T.kind === 'e18' ? M.lipE18 : seg.type === 'grus' ? M.lipGravel : seg.type === 'sten' ? M.lipCobble : M.lip); sk.receiveShadow = true
      g.add(sk)
      yield
    }
    // the lines of each type
    const white = painter(M.white), yellow = painter(M.yellow), green = painter(M.median)
    if (seg.type === 'vag' || seg.type === 'ramp') {
      for (const sg of [-1, 1]) white.along(S, rows, sg, .3, .16, [...edge[sg], ...dashed[sg], ...mouth[sg]])
      if (seg.type === 'vag') yellow.along(S, rows, 0, 0, .16, dashes(0, len, 2.25, 2.25))
    } else if (seg.type === 'motorvag') {
      for (const sg of [-1, 1]) white.along(S, rows, sg, .44, .26, [...edge[sg], ...dashed[sg], ...mouth[sg]])
      // the lanes' dashes, and the median: a strip of grass between two white lines (the old road picture's, drawn)
      for (const sg of [-1, 1]) {
        yield
        white.along(S, rows, sg, T.w * .25, .2, dashes(0, len, 5, 5))
        white.along(S, rows, sg, T.w * .455, .2, [[0, len]])
      }
      green.along(S, rows, 0, 0, T.w * .06, [[0, len]])
    } else if (seg.type === 'gata') {
      // pavements each side (PAVE wide), a parking lane (PARK wide) inside each, the carriageway's edge lines, two lanes
      // each way and a double yellow middle
      const { pave: PAVE, lane: PARK } = T.park, cw = h - PAVE - PARK
      for (const sg of [-1, 1]) {
        white.along(S, rows, sg, PAVE + PARK, .16, [...edge[sg], ...mouth[sg]])
        white.along(S, rows, sg, PAVE + PARK + cw / 2, .14, dashes(0, len, 3, 3))
        yellow.along(S, rows, sg, h - .16, .12, [[0, len]])
      }
      for (const sg of [-1, 1]) {
        const o0 = sg * h, o1 = sg * (h - PAVE)
        // (in runs: none across the mouth of a road that joins it)
        for (const [k, j] of runsOf(0, S.length, k => !isOpen(sg, S[k].s))) {
          if (j - k < 2) continue
          const kerb = new THREE.Mesh(extrude(S.slice(k, j), sg > 0 ? [[o1, 0], [o1, .16], [o0, .16], [o0, 0]] : [[o0, 0], [o0, .16], [o1, .16], [o1, 0]], 10), M.kerb)
          kerb.receiveShadow = kerb.castShadow = true
          g.add(kerb)
        }
      }
      // street lamps along the pavements, every 18 units, the two sides in turn
      const poles = [], heads = []
      for (let s = 6, k = 0; s < len - 3; s += 9, k++) {
        const i = S.findIndex(p => p.s >= s), p = S[Math.max(0, i)], sg = k % 2 ? 1 : -1, o = sg * (h - .45)
        if (!p || p.y - L.height(p.x, p.z) > 1.4 || open[sg].some(([a, c]) => s > a - 2 && s < c + 2)) continue
        const x = p.x + p.rx * o, z = p.z + p.rz * o
        poles.push({ x, y: p.y + 2.4, z, sx: .14, sy: 4.8, sz: .14 })
        heads.push({ x: x - p.rx * sg * .9, y: p.y + 4.8, z: z - p.rz * sg * .9, sx: .5, sy: .18, sz: .5 })
      }
      if (poles.length) g.add(instanced(cyl(1, 1, 1, 6), M.post, poles), instanced(box(1, 1, 1), MAT.lamp, heads, { shadow: false }))
      // the parking bays (roadgraph.js parkingBays): a painted end to each, and a car parked in about half, facing the
      // way the traffic beside it goes; none on a bridge or by the mouth of a road that joins it
      const ticks = [], cars = [], rp = rng(71 + [...sid].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) % 9973)
      for (const b of parkingBays(seg.pts, seg.type)) {
        const { s: bs } = sOf([b.x, b.z]), dx = Math.cos(b.a), dz = -Math.sin(b.a), BAY = T.park.bay
        if (b.y - L.height(b.x, b.z) > 1.4 || open[-1].concat(open[1]).some(([a, c]) => bs > a - BAY && bs < c + BAY)) continue
        for (const e of [-.5, .5]) ticks.push({ x: b.x + dx * BAY * e, y: b.y + .03, z: b.z + dz * BAY * e, sx: .14, sy: .04, sz: PARK - .2, ry: b.a })
        if (rp() < .55) cars.push({ x: b.x + dx * rp.range(-.4, .4), y: b.y, z: b.z + dz * rp.range(-.4, .4), ry: b.a + rp.range(-.03, .03), s: CAR_SIZE, color: rp.pick([0xd8d8d4, 0x2b2f33, 0x9aa3a8, 0x8f1d1d, 0x2f4f7a, 0xf4f4f2, 0x3e5a3a, 0xb8862b]) })
      }
      if (ticks.length) g.add(instanced(box(1, 1, 1), M.white, ticks, { shadow: false }))
      if (cars.length) { const pc = carParts(cars); pc.name = 'parked'; g.add(pc) }
    }
    if (seg.type === 'ramp') {
      // arrows the way it goes (dir: 1 the way it runs, -1 against)
      const sh = new THREE.Shape([[-1.7, -.22], [.3, -.22], [.3, -.7], [1.7, 0], [.3, .7], [.3, .22], [-1.7, .22]].map(([a, b]) => new THREE.Vector2(a, b)))
      const arrow = new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), d = seg.dir ?? 1
      for (const f of [.3, .62]) {
        const k = S.findIndex(p => p.s >= f * len), p = S[clamp(k, 1, S.length - 2)], a = S[clamp(k, 1, S.length - 2) - 1], b = S[clamp(k, 1, S.length - 2) + 1]
        const m = new THREE.Mesh(arrow, M.arrow)
        m.position.set(p.x, p.y + .03, p.z)
        m.rotation.y = -Math.atan2((b.z - a.z) * d, (b.x - a.x) * d)
        m.receiveShadow = true
        g.add(m)
      }
    }
    yield
    for (const p of [white, yellow, green]) { const m = p.mesh(); if (m) g.add(m) }
    yield
    // guard rails along the motorway, open where a road or a ramp joins it
    if (T.kind === 'e18') {
      const posts = []
      for (const sg of [-1, 1]) {
        const o = sg * (h + .5)
        const open = []
        for (const p of S) {
          open.push(joins(L, p.x + p.rx * o, p.z + p.rz * o, p.y, own, 1.5) || nearRamp(L, p.x + p.rx * o, p.z + p.rz * o))
          if (open.length % 40 === 0) yield
        }
        for (let k = 0; k < S.length; k += 3) {
          const p = S[k], x = p.x + p.rx * o, z = p.z + p.rz * o
          if (!open[k] && x > BOARD.x0 + .2 && x < BOARD.x1 - .2 && z > BOARD.z0 + .2 && z < BOARD.z1 - .2) posts.push({ x, y: p.y - .3, z, sx: .2, sy: 1.3, sz: .2 })
        }
        for (const [k, j] of runsOf(0, S.length, k => !open[k])) if (j - k > 1) g.add(new THREE.Mesh(extrude(S.slice(k, j), [[sg * (h + .45), .7], [sg * (h + .45), 1.05]], 10), M.rail))
      }
      if (posts.length) {
        const pm = instanced(box(1, 1, 1), M.post, posts, { shadow: false })
        pm.userData.detail = 'posts'
        g.add(pm)
      }
    }
    yield
    yield* trimSteps(g)
    yield
    return g
  }

  // ----- a node -----
  function drawNode(nid) {
    const nd = N().nodes[nid], g = new THREE.Group(), sh = L.net.shapes[nid]
    g.userData.node = nid
    if (!nd || !sh) return g
    // (its one cell for the snow on it, roadsnow.js: as far out as its asphalt reaches)
    const reach = nd.kind === 'ring' ? nd.ring.ro + FLARE_REACH : nd.kind === 'turn' ? Math.hypot(nd.turn.at[0] - nd.x, nd.turn.at[1] - nd.z) + nd.turn.r
      : Math.max(4, ...(sh.fills ?? []).flatMap(f => f.pts.map(([x, z]) => Math.hypot(x - nd.x, z - nd.z))))
    g.userData.snow = { base: cells.addNode(nid, nd.x, nd.z, reach, nd.y) }
    if (nd.kind === 'ring') drawRing(nd, g)
    else if (nd.kind === 'turn') drawTurn(nd, g)
    else if (sh.fills?.length) {
      const segs = segsAt(N(), nid), gravel = segs.every(s => s.type === 'grus'), cobble = segs.every(s => s.type === 'sten')
      // the asphalt: each fill a fan from its middle round its edge, every triangle facing up
      const pos = [], uv = [], idx = [], thru = gravel ? throughDir(nid, segs) : null
      for (const { c, pts } of sh.fills) {
        const o = pos.length / 3
        // (a gravel junction: mapped as the road running through it, its ruts carried on across, so it reads as that road
        // with the other joining it, not as a patch; others: world-mapped)
        for (const [x, z, y] of [c, ...pts]) { pos.push(x, y - .02, z); if (thru) uv.push(.5 + ((x - nd.x) * thru[1] - (z - nd.z) * thru[0]) / GRAVEL_W, ((x - nd.x) * thru[0] + (z - nd.z) * thru[1]) / 24); else uv.push(x / 5, z / 24) }
        for (let i = 0; i < pts.length; i++) {
          const a = o + 1 + i, b = o + 1 + (i + 1) % pts.length, [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length]
          // (facing up: anticlockwise seen from above, with z down the screen that is a negative cross product)
          idx.push(...((ax - c[0]) * (bz - c[1]) - (az - c[1]) * (bx - c[0]) > 0 ? [o, b, a] : [o, a, b]))
        }
      }
      const widest = segs.reduce((w, s) => TYPES[s.type].w > TYPES[w.type].w ? s : w, segs[0]), nk = widest.type === 'gata' ? 'gata' : widest.type === 'motorvag' ? 'e18' : 'road'
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
      geo.setIndex(idx)
      // (a country road's or the motorway's: the carriageway's asphalt, shaded by its own slope; the others flat up)
      const plain = !gravel && !cobble && nk !== 'gata'
      if (plain) asphaltLook(geo, nk === 'e18')
      else geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3))
      const m = new THREE.Mesh(geo, gravel ? M.gravel : cobble ? M.cobbleNode : plain ? M.junction : M.node[nk]); m.receiveShadow = true
      g.add(m)
      // the edge lines round its corners, and the asphalt's lip down into the ground round them
      const white = painter(M.white), lp = [], li = [], verges = []
      const gnd = (x, z) => Math.max(L.height(x, z), L.groundY ? L.groundY(x, z) : -Infinity)
      const paved = asphaltBy([nid])
      for (const c of sh.corners) {
        const types = [c.from, c.to].map(id => N().segs[id]?.type)
        const inset = types.includes('motorvag') ? .44 : types.includes('gata') ? 1.35 : .3
        const nAt = k => normalAt(c.pts, k)
        const fc = sh.fills.find(f => f.pts.includes(c.pts[1]))?.c ?? [nd.x, nd.z], hand = asphaltSide(c.pts, paved, fc)
        if (!types.includes('grus') && !types.includes('sten')) {
          const P = c.pts.map(([x, z, y], k) => { const n = nAt(k); return [x + n[0] * inset * hand, z + n[1] * inset * hand, y] })
          white.through(P, .16)
        }
        // the shoulder and verge outside it, as along the roads (a dirt road's narrower), away from the fill
        if (c.pts.length > 1) {
          const v = kerbVerge(c.pts, k => { const n = nAt(k); return [-n[0] * hand, -n[1] * hand] }, gnd, { from: types[0] === 'grus' ? 0 : 1, to: types[1] === 'grus' ? 0 : 1 })
          if (v) verges.push(v)
        }
        const o = lp.length / 3
        c.pts.forEach(([x, z, y], k) => {
          lp.push(x, y - .03, z, x, Math.max(y - 1.3, Math.min(y - .45, L.height(x, z) - .1)), z)
          if (k) { const a = o + (k - 1) * 2; li.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
        })
      }
      const wm = white.mesh(); if (wm) g.add(wm)
      if (verges.length) { const vm = new THREE.Mesh(offAsphalt(verges.length > 1 ? merge(verges) : verges[0], paved), M.verge); vm.receiveShadow = true; g.add(vm) }
      // a road here that comes and goes (hideable): while it is away, the edge line runs on across its mouth
      for (const s of segs) {
        const st = streetOf(s.id)
        // (from where the corner before it leaves the road on one side to where the one after it meets the other: the
        // other road's edge, straight across)
        const cIn = sh.corners.find(c => c.to === s.id), cOut = sh.corners.find(c => c.from === s.id)
        if (!hideable(st) || !cIn || !cOut || segs.length < 3) continue
        const fill = painter(M.white), l = cIn.pts[0], r = cOut.pts[cOut.pts.length - 1], inset = .3
        const dx = nd.x - (l[0] + r[0]) / 2, dz = nd.z - (l[1] + r[1]) / 2, d = Math.hypot(dx, dz) || 1
        fill.through([l, r].map(([x, z, y]) => [x + dx / d * inset, z + dz / d * inset, y]), .16)
        const fm = fill.mesh()
        if (!fm) continue
        fm.visible = hidden.has(st)
        g.add(fm)
        if (!ringFills.has(st)) ringFills.set(st, [])
        ringFills.get(st).push(fm)
      }
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setIndex(li); lg.computeVertexNormals()
      const lm = new THREE.Mesh(lg, gravel ? M.lipGravel : cobble ? M.lipCobble : M.lip); lm.receiveShadow = true; g.add(lm)
    }
    trimToBoard(g)
    return g
  }
  // a roundabout: a ring of asphalt over the roads' ends, a dashed give-way line where each comes in (filled where a
  // road is away, showRoad), a solid line round the island, and the island, kerbed and grassed with a few shrubs
  function drawRing(nd, g) {
    const { ro, ri } = nd.ring, cx = nd.x, cz = nd.z, y0 = nd.y
    const ring = (r0, r1, dy, seg = 72) => {
      const geo = new THREE.RingGeometry(r0, r1, seg, 1).rotateX(-Math.PI / 2), pos = geo.attributes.position
      for (let i = 0; i < pos.count; i++) pos.setXYZ(i, cx + pos.getX(i), y0 + dy, cz + pos.getZ(i))
      geo.computeVertexNormals()
      return geo
    }
    // (one mesh for each material: the ring's asphalt, its lip and its paint, the flared mouths' merged into them,
    // docs/optimisations_tricks.md)
    const top = [ring(ri - .2, ro, .02)], lip = [new THREE.CylinderGeometry(ro, ro, 1.2, 72, 1, true).translate(cx, y0 - .62, cz).toNonIndexed()]
    const paint = [ring(ri + .35, ri + .55, .03).toNonIndexed()]
    if (!nd.clipped) { clipRing(cx, cz, ro, y0); nd.clipped = true }
    // the flared mouths (ringflare.js): asphalt round each kerb arc from the road's edge into the ring, the ring's edge
    // line carried on round it, and its lip down into the ground
    const mouths = ringMouths(N(), nd), flat = [], tris = [], line = [], lipP = []
    for (const m of mouths) for (const sd of m.sides) {
      const o = flat.length
      flat.push(...sd.poly)
      for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(sd.poly.map(([x, z]) => new THREE.Vector2(x, z)), [])) {
        // (facing up: anticlockwise seen from above, with z down the screen a negative cross product)
        const [ax, az] = flat[o + a], [bx, bz] = flat[o + b], [qx, qz] = flat[o + c]
        tris.push(...((bx - ax) * (qz - az) - (bz - az) * (qx - ax) > 0 ? [o + a, o + c, o + b] : [o + a, o + b, o + c]))
      }
      // (the edge line: .35 to .55 out from the kerb arc, as the ring's is in from its edge, so the two meet in line where
      // the arc meets the ring; the lip down from the arc)
      const off = (p, r) => { const dx = p[0] - sd.f[0], dz = p[1] - sd.f[1], l = Math.hypot(dx, dz); return [sd.f[0] + dx / l * r, sd.f[1] + dz / l * r] }
      const R = Math.hypot(sd.arc[0][0] - sd.f[0], sd.arc[0][1] - sd.f[1])
      for (let i = 0; i < sd.arc.length - 1; i++) {
        const p = sd.arc[i], q = sd.arc[i + 1], [a0, a1, b0, b1] = [off(p, R + .35), off(p, R + .55), off(q, R + .35), off(q, R + .55)]
        line.push([a0[0], p[2] + .03, a0[1]], [a1[0], p[2] + .03, a1[1]], [b1[0], q[2] + .03, b1[1]], [a0[0], p[2] + .03, a0[1]], [b1[0], q[2] + .03, b1[1]], [b0[0], q[2] + .03, b0[1]])
        lipP.push([p[0], p[2] + .02, p[1]], [q[0], q[2] + .02, q[1]], [q[0], q[2] - 1.2, q[1]], [p[0], p[2] + .02, p[1]], [q[0], q[2] - 1.2, q[1]], [p[0], p[2] - 1.2, p[1]])
      }
    }
    if (tris.length) {
      const fg = new THREE.BufferGeometry()
      fg.setAttribute('position', new THREE.Float32BufferAttribute(flat.flatMap(([x, z, y]) => [x, y + .02, z]), 3))
      fg.setAttribute('uv', new THREE.Float32BufferAttribute(flat.flatMap(([x, z]) => [x / 5, z / 24]), 2))
      fg.setIndex(tris); fg.computeVertexNormals()
      top.push(fg)
      // (uv all 0: the ring's paint and lip have uvs, so their merged geometry needs them on every part)
      const tg = geo => {
        const q = new THREE.BufferGeometry()
        q.setAttribute('position', new THREE.Float32BufferAttribute(geo.flat(), 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.length * 2), 2))
        q.computeVertexNormals(); return q
      }
      paint.push(tg(line)); lip.push(tg(lipP))
    }
    // (round the ring between a road's way in and where its flare meets the ring, no edge line: the mouth is open there)
    const dA = (x, y) => Math.abs(Math.atan2(Math.sin(x - y), Math.cos(x - y)))
    // the shoulder and verge round the outside (roadsurface.js kerbVerge): out from each flare's kerb arc (away from the
    // asphalt: towards the arc's middle, f), and round the ring's edge between the mouths
    {
      const gnd = (x, z) => Math.max(L.height(x, z), L.groundY ? L.groundY(x, z) : -Infinity), parts = []
      for (const m of mouths) for (const sd of m.sides) parts.push(kerbVerge(sd.arc, i => { const p = sd.arc[i], dx = sd.f[0] - p[0], dz = sd.f[1] - p[1], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l] }, gnd))
      const open = w => mouths.some(m => dA(w, m.a) < Math.max(...m.sides.map(sd => dA(sd.aRing, m.a))))
      const K = 120, run = []
      const flush = () => { if (run.length > 1) parts.push(kerbVerge(run.map(w => [cx + Math.cos(w) * ro, cz + Math.sin(w) * ro, y0]), i => [Math.cos(run[i]), Math.sin(run[i])], gnd)); run.length = 0 }
      // (from a mouth round, so no run is split where the angles wrap)
      const start = mouths.length ? mouths[0].a : 0
      for (let i = 0; i <= K; i++) { const w = start + i / K * Math.PI * 2; if (open(w)) flush(); else run.push(w) }
      flush()
      const got = parts.filter(Boolean)
      if (got.length) { const vm = new THREE.Mesh(merge(got), M.verge); vm.receiveShadow = true; g.add(vm) }
    }
    const inMouth = w => mouths.some(m => m.sides.some(sd => dA(w, m.a) < dA(sd.aRing, m.a) - .01 && dA(w, sd.aRing) < dA(sd.aRing, m.a)))
    const outer = ro - .45, dash = [], fills = {}
    // the segment that comes in at angle a round the ring, if one does
    const arms = segsAt(N(), nd.id)
    const inArm = a => arms.find(seg => seg.pts.some(([x, z]) => Math.abs(Math.hypot(x - cx, z - cz) - ro) < 2.5 && Math.abs(Math.atan2(Math.sin(Math.atan2(z - cz, x - cx) - a), Math.cos(Math.atan2(z - cz, x - cx) - a))) < 3.2 / ro))
    // (a piece of the line from a0 to a1, angles as RingGeometry's: round the other way from the world's x to z)
    const piece = (a0, a1) => {
      const geo = new THREE.RingGeometry(outer - .1, outer + .1, 2, 1, a0, a1 - a0).rotateX(-Math.PI / 2), pos = geo.attributes.position
      for (let i = 0; i < pos.count; i++) pos.setXYZ(i, cx + pos.getX(i), y0 + .03, cz + pos.getZ(i))
      return geo
    }
    // (where each flare meets the ring, in those angles: the line stops there exactly, not at the end of the piece that
    // holds it, which ran on beside the flare's own line, a jog in the kerb's line)
    const TAU = Math.PI * 2, cuts = mouths.flatMap(m => m.sides.map(sd => ((-sd.aRing % TAU) + TAU) % TAU))
    for (let k = 0; k < 96; k++) {
      const a0 = k / 96 * TAU, a1 = (k + 1) / 96 * TAU, am = (a0 + a1) / 2, arm = inArm(-am), st = arm && streetOf(arm.id)
      if (arm && k % 2 && !hideable(st)) continue
      if (arm) { const geo = piece(a0, a1); if (k % 2) (fills[st] ??= []).push(geo); else dash.push(geo); continue }
      const at = [a0, ...cuts.filter(c => c > a0 + 1e-4 && c < a1 - 1e-4).sort((x, y) => x - y), a1]
      for (let i = 0; i < at.length - 1; i++) if (!inMouth(-(at[i] + at[i + 1]) / 2)) dash.push(piece(at[i], at[i + 1]))
    }
    for (const [parts, mat] of [[top, M.ringTop], [lip, M.lip], [[...paint, ...dash.map(q => q.toNonIndexed())], M.ringPaint]]) {
      const geo = merge(parts)
      if (mat === M.ringTop) asphaltLook(geo)
      const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; g.add(m)
    }
    for (const [st, gs] of Object.entries(fills)) {
      const m = new THREE.Mesh(merge(gs.map(q => q.toNonIndexed())), M.ringPaint)
      m.visible = hidden.has(st)
      g.add(m)
      if (!ringFills.has(st)) ringFills.set(st, [])
      ringFills.get(st).push(m)
    }
    const kerb = new THREE.Mesh(new THREE.CylinderGeometry(ri - .2, ri - .1, .45, 48), M.island)
    kerb.position.set(cx, y0 + .2, cz); kerb.castShadow = kerb.receiveShadow = true; g.add(kerb)
    const grass = new THREE.Mesh(new THREE.CylinderGeometry(ri - .45, ri - .45, .5, 48), M.grass)
    grass.position.set(cx, y0 + .24, cz); grass.receiveShadow = true; g.add(grass)
    const rs = rng(77), shrubs = []
    for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2 + rs() * .4, d = k ? rs.range(1.3, ri - 1.2) : 0, sz = k ? rs.range(.6, 1) : 1.4; shrubs.push({ x: cx + Math.cos(a) * d, y: y0 + .45 + sz * .4, z: cz + Math.sin(a) * d, s: sz, color: rs.pick([0x3f7a3a, 0x4f8a43, 0x5c9a4a, 0xc7a23b]) }) }
    g.add(instanced(new THREE.IcosahedronGeometry(1, 0), M.stone, shrubs))
  }
  // a turning circle at a dead end: a round of asphalt the road runs into, a white line round its edge (open where the
  // road comes in) and the asphalt's lip down into the ground
  function drawTurn(nd, g) {
    const { r, at: [cx, cz], dir } = nd.turn, y = nd.y
    const disc = new THREE.Mesh(asphaltLook(new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2), false, cx, cz), M.ringTop)
    disc.position.set(cx, y, cz); disc.receiveShadow = true; g.add(disc)
    const lip = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1.2, 48, 1, true), M.lip)
    lip.position.set(cx, y - .62, cz); lip.receiveShadow = true; g.add(lip)
    const back = Math.atan2(-dir[1], -dir[0]), open = Math.asin(Math.min(1, 2.9 / (r - .3))), pos = [], R0 = r - .38, R1 = r - .22
    for (let k = 0; k < 64; k++) {
      const a0 = k / 64 * Math.PI * 2, a1 = (k + 1) / 64 * Math.PI * 2, am = (a0 + a1) / 2
      if (Math.abs(Math.atan2(Math.sin(am - back), Math.cos(am - back))) < open) continue
      const P = (a, rr) => [cx + Math.cos(a) * rr, y + .015, cz + Math.sin(a) * rr]
      pos.push(...P(a0, R0), ...P(a0, R1), ...P(a1, R1), ...P(a0, R0), ...P(a1, R1), ...P(a1, R0))
    }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lg.computeVertexNormals()
    g.add(new THREE.Mesh(lg, M.turnPaint))
  }
  // (a street that can be away, so the ring's dashes are filled for it: the map's roads that come and go)
  const hideable = st => ['r13', 'r20', 'r22'].includes(st)

  // ----- build, rebuild, take away -----
  const dispose = obj => obj.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.isInstancedMesh) o.dispose?.() } })
  const putSeg = sid => finish(segSteps(sid))
  const putNode = nid => finish(nodeSteps(nid))
  function* segSteps(sid) {
    const old = segMeshes.get(sid)
    if (old) { group.remove(old); dispose(old) }
    if (!N().segs[sid]) { segMeshes.delete(sid); floor.remove('s' + sid); return }
    const g = yield* drawSeg(sid)
    yield* snowTag(g)
    g.visible = !hidden.has(streetOf(sid))
    group.add(g); segMeshes.set(sid, g)
    lay('s' + sid, g, g.visible)
  }
  function* nodeSteps(nid) {
    const old = nodeMeshes.get(nid)
    if (old) { group.remove(old); dispose(old) }
    if (!N().nodes[nid]) { nodeMeshes.delete(nid); floor.remove('n' + nid); return }
    const g = drawNode(nid)
    yield* snowTag(g)
    group.add(g); nodeMeshes.set(nid, g)
    lay('n' + nid, g, true)
  }
  for (const nid of only?.nodes ?? Object.keys(N().nodes)) { yield* nodeSteps(nid); yield }
  for (const sid of only?.segs ?? Object.keys(N().segs)) { yield* segSteps(sid); yield }

  return {
    group,
    // the ground as drawn kept under the roads (roadfloor.js): floor.at(x, z, r), the terrain's sampling
    floor,
    // rebuild what a change touched (roadgraph.js: segs added or changed, nodes touched, segs removed): the nodes' shapes,
    // every segment at those nodes, and the nodes themselves
    update({ segs = [], nodes = [], removed = [], changed = [] }) {
      const net = N(), touched = new Set(nodes)
      for (const sid of [...segs, ...changed]) { const s = net.segs[sid]; if (s) { touched.add(s.a); touched.add(s.b) } }
      for (const sid of removed) { putSeg(sid) }
      for (const nid of nodeMeshes.keys()) if (!net.nodes[nid]) putNode(nid)
      for (const nid of touched) if (net.nodes[nid]) L.net.shapes[nid] = nodeShape(net, nid)
      const redo = new Set([...segs, ...changed])
      for (const nid of touched) for (const s of segsAt(net, nid)) redo.add(s.id)
      for (const nid of touched) putNode(nid)
      for (const sid of redo) putSeg(sid)
    },
    // a street's meshes (to hide or sink): its segments'
    meshesOf(street) { return [...segMeshes.entries()].filter(([sid]) => streetOf(sid) === street).map(([, g]) => g) },
    setVisible(street, on) {
      if (on) hidden.delete(street); else hidden.add(street)
      for (const g of this.meshesOf(street)) { g.visible = !!on; lay('s' + g.userData.seg, g, !!on) }
      for (const m of ringFills.get(street) ?? []) m.visible = !on
    },
    segGroup: sid => segMeshes.get(sid),
    nodeGroup: nid => nodeMeshes.get(nid),
  }
}

// the segment nearest (x, z) within its own width (+ more): { seg, d } (the road tool's picking)
export function segAt(N, x, z, more = 1.5) {
  let best = null
  for (const seg of Object.values(N.segs)) {
    const o = nearestOn(seg.pts, [x, z]), w = TYPES[seg.type]?.w ?? 5
    if (o.d < w / 2 + more && (!best || o.d - w / 2 < best.d)) best = { seg, d: o.d - w / 2 }
  }
  return best
}
export { lenOf }
