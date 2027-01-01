// Drawing the road network (roadgraph.js, shaped by roadgeom.js): every segment and every node its own meshes, each
// road type its own look (TYPES): gravel with ruts and potholes, cobblestones (kullersten), a country road with white edge lines and a yellow
// centre line, a four-lane avenue with kerbs, pavements and street lamps, the motorway with its median and guard rails,
// a one-way ramp with arrows. A junction's asphalt, a roundabout's ring and a turning circle belong to their nodes.
// The layer can rebuild what an edit touched (update), show and hide a street's meshes, and light up segments (the
// road tool's highlight). Also the drawing helpers the railway shares (samplesOf, extrude, bridges, trimToBoard).
import * as THREE from 'three/webgpu'
import { attribute, diffuseColor, dot, floor, fract, materialColor, max, min, mix, normalMap, positionWorld, sin, smoothstep, step, texture, uv, vec2, vec3, vertexColor } from 'three/tsl'
import { gravelTile } from './gravel.js'
import { gravelNodes } from './gravelmat.js'
import { asphalt as drawAsphalt, normalOf, CRACK_CELLS, CRACK_SHARE } from './asphalt.js'
import { asphaltSet, addFills, addRoad, cutAway, asphaltSide, normalAt } from './onasphalt.js'
import { roadSurface, dirtEdge, dirtBank, CLEAR, DIRT_FADE, SURFACED, asphaltLook, asphaltTone, UV } from './roadsurface.js'
import { standardMat } from './material.js'
import { roadSnowify } from './winter.js'
import { CELLS, CL } from './roadsnow.js'
import { finish } from './slices.js'
import { BOARD, rng, lerp, clamp, smooth } from './geo.js'
import { merge, box, cyl, MAT, instanced, clipRing, setLotAsphalt, asphaltLot } from './kit.js'
import { TYPES, segsAt, lenOf, parkingBays, openEdge, widthAlong, THIN_TAR } from './roadgraph.js'
import { carParts } from '../assets/vehicles/car.js'
import { CAR_SIZE } from './vehicles.js'
import { nodeShape, segShape, nodeTriangles, fillY } from './roadgeom.js'
import { ringMouths, FLARE_REACH } from './ringflare.js'
import { createRoadFloor } from './roadfloor.js'
import { islandMesh } from './islandmesh.js'
import { cobbled } from './cobblemat.js'
import { designOf, KERB } from './roundabouts.js'
import { islandGeometry } from '../assets/buildings/roundabouts.js'
import { wayAt } from './islands.js'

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
// The broken line across a junction's mouth, from a to c along a segment len long. from: where the junction's node is along it
// (0 or len, or past an end where a joint lies between). Counted out from the node, so the pieces of every segment
// it crosses meet as one line; it runs to the segment's very end where the mouth goes on past it, and no stub is left at its own
export function mouthDashes(a, c, len, from) {
  const lo = a <= 0 ? 0 : a + .5, hi = c >= len ? len : c - .5, out = []
  for (let k = Math.floor((lo - from) / 2); from + 2 * k - .5 < hi; k++) {
    const s = Math.max(lo, from + 2 * k - .5), e = Math.min(hi, from + 2 * k + .5)
    if (e - s > .6 || (e - s > .02 && (s === 0 || e === len))) out.push([s, e])
  }
  return out
}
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
const allMaps = () => ASPHALT_MAPS ??= drawMaps()
export const asphaltMaps = () => allMaps().plain
function drawMaps() {
  const n = 256, a = drawAsphalt(n), data = (rgb, srgb, alpha = null) => {
    const rgba = new Uint8Array(n * n * 4)
    for (let i = 0; i < n * n; i++) { rgba[i * 4] = rgb[i * 3]; rgba[i * 4 + 1] = rgb[i * 3 + 1]; rgba[i * 4 + 2] = rgb[i * 3 + 2]; rgba[i * 4 + 3] = alpha?.[i] ? 0 : 255 }
    const t = new THREE.DataTexture(rgba, n, n, THREE.RGBAFormat)
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter
    t.anisotropy = 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true
    return t
  }
  // (cracked: the same picture with the cracks in its alpha, for the roads' own materials (cracked, below))
  return { plain: { map: data(a.rgb, true), normalMap: data(normalOf(a.height, n, 2.6), false) }, cracked: data(a.rgb, true, a.crack) }
}
// The cracks on a road's asphalt (its map with them in the alpha): a few of the picture's cells (asphalt.js CRACK_CELLS)
// show theirs, picked by where they lie, so they are far between and no two near each other need be alike
function cracked(m) {
  m.fx.cracks = {
    key: 'cracks',
    apply() {
      const on = step(1 - CRACK_SHARE, fract(sin(dot(floor(uv().mul(CRACK_CELLS)), vec2(12.9898, 78.233))).mul(43758.5453)))
      diffuseColor.rgb.mulAssign(materialColor.a.oneMinus().mul(on).mul(-.72).add(1))
    },
  }
  return m
}
// the same worn asphalt for a paved yard (the refinery's), tinted by its vertex colours: snow lies on it as on the ground
export function wornAsphalt(offset, extra = {}) {
  const m = standardMat({ ...asphaltMaps(), vertexColors: true, roughness: .95, polygonOffset: true, polygonOffsetFactor: offset, polygonOffsetUnits: offset, ...extra })
  m.userData.snowMask = true
  return m
}
// a material that fades into the ground at a road's edge (the vertex attribute soft: 1 to 0). Drawn before everything
// else that is see-through (the headlights' beams), and after the small roads (lanemesh.js), which it covers
export const EDGE_ORDER = -1
function fading(m) {
  m.transparent = true
  // (no depth of its own: a road's faded edge would else hide the junction's gravel under it)
  m.depthWrite = false
  m.opacityNode = attribute('soft', 'float')
  m.userData.fading = true
  return m
}
// a mesh of a fading material: soft 1 where its geometry says nothing
function edged(geo, mat) {
  if (!geo.attributes.soft) geo.setAttribute('soft', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(1), 1))
  const m = new THREE.Mesh(geo, mat)
  m.renderOrder = EDGE_ORDER
  m.receiveShadow = true
  return m
}
export function gravelMaterial() {
  const { width, height, color, normal } = gravelTile()
  const made = data => {
    const t = new THREE.DataTexture(data, width, height)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.generateMipmaps = true
    t.minFilter = THREE.LinearMipmapLinearFilter
    t.magFilter = THREE.LinearFilter
    t.anisotropy = 8
    t.needsUpdate = true
    return t
  }
  const map = made(color)
  map.colorSpace = THREE.SRGBColorSpace
  const m = standardMat({ map, normalMap: made(normal), color: 0xf2f2f2, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  m.userData.snowMask = true
  // (opaque but for its loose edge, the attribute soft: the picture's alpha is the snow's)
  const G = gravelNodes()
  m.colorNode = stony(m, G)
  m.normalNode = mix(normalMap(texture(m.normalMap)), G.normal, G.near).normalize()
  return fading(m)
}
// a dirt road's own colour, its stones from gravelmat.js (G) close by, in the picture's lighter and darker stretches
const stony = (m, G) => mix(materialColor.rgb, texture(m.map).level(5).rgb.mul(vec3(m.color.r, m.color.g, m.color.b)).mul(G.tint), G.near)
// the kerb stones down each edge of a cobbled street (kullersten); cobblemat.js lays the setts between them
function kerbTexture() {
  const W = 128, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H
  const g = cv.getContext('2d'), r = rng(51)
  for (const x0 of [0, W - 7]) for (let y = 0; y < H; y += 20) {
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
// dirt roads and the cobbles (-2) under a junction's asphalt (-3) under the asphalt roads and the rings (-4), the
// rings' paint (-5) and the lines (-6, -8) over all: asphalt always over gravel and cobbles where they meet)
let MATS = null
export function mats() {
  if (MATS) return MATS
  const asphalt = kind => paved(standardMat({ map: roadTexture(kind), roughness: .88, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }))
  const lip = color => { const m = standardMat({ color, roughness: .95, side: THREE.DoubleSide }); m.userData.noSnow = true; return m }
  const paint = color => paved(standardMat({ color, roughness: .75, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }))
  const maps = { ...asphaltMaps(), map: allMaps().cracked }, worn = (roughness, offset, extra = {}) => cracked(standardMat({ ...maps, normalScale: new THREE.Vector2(1, 1), vertexColors: true, roughness, polygonOffset: true, polygonOffsetFactor: offset, polygonOffsetUnits: offset, ...extra }))
  MATS = {
    // (the roads' carriageway, roadsurface.js; a street's own is still its picture's)
    carriage: paved(worn(.9, -4)), 
    surface: { gata: asphalt('gata') },
    // (a cobbled road: the setts of cobbles.js between its picture's rows of kerb stones)
    cobble: paved(cobbled(standardMat({ map: kerbTexture(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), vec2(uv().x.mul(TYPES.sten.w), uv().y.mul(24)), step(.5 - 7 / 128, uv().x.sub(.5).abs()))),
    cobbleNode: paved(cobbled(standardMat({ polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), positionWorld.xz)),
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
    island: standardMat({ vertexColors: true, roughness: .85, flatShading: true }),
  }
  // (a roundabout's own: the roads under it are clipped away inside it, kit.js clipRing)
  MATS.ringTop.userData.noLotClip = true
  MATS.ringPaint.userData.noLotClip = true
  // Use the same world-space asphalt as the junction (roadsurface.js asphaltLook). The gravel texel
  // breaks up the fade so the boundary follows the stones.
  const approach = MATS.gravel.clone()
  const t = attribute('gravelShare', 'float')
  const share = smoothstep(.08, .92, t.add(materialColor.r.sub(.35).mul(.22)))
  const G = gravelNodes({ on: share })
  approach.colorNode = mix(texture(MATS.junction.map, positionWorld.xz.mul(UV)).rgb.mul(vec3(...asphaltTone())), stony(approach, G), share)
  approach.normalNode = mix(normalMap(texture(approach.normalMap)), G.normal, G.near).normalize()
  fading(approach)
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
  for (const m of [MATS.carriage, MATS.cobble, MATS.cobbleNode, MATS.gravel, MATS.approach, MATS.ringTop, MATS.junction, ...Object.values(MATS.surface), ...Object.values(MATS.node)]) m.userData.surface = true
  return MATS
}

// ---------- bridges ----------
// cached bounding box [x0, x1, z0, z1] per road line, so nearRoads skips distant streets in O(1)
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
// the streets other than street `own` (L.roads) near (x, z): [street, distance off its middle, its height there, whether
// (x, z) is on past its end]
function nearRoads(L, x, z, own, reach) {
  const out = []
  for (const r of L.roads) {
    if (r.id === own) continue
    const pad = reach + r.w / 2, [x0, x1, z0, z1] = lineBox(r.line)
    if (x < x0 - pad || x > x1 + pad || z < z0 - pad || z > z1 + pad) continue
    let bd = Infinity, by = 0, off = false
    for (let i = 1; i < r.line.length; i++) {
      const p = r.line[i - 1], q = r.line[i], dx = q[0] - p[0], dz = q[1] - p[1], l2 = dx * dx + dz * dz
      if (Math.min(p[0], q[0]) - x > pad || x - Math.max(p[0], q[0]) > pad || Math.min(p[1], q[1]) - z > pad || z - Math.max(p[1], q[1]) > pad) continue
      const t0 = l2 ? ((x - p[0]) * dx + (z - p[1]) * dz) / l2 : 0, t = clamp(t0, 0, 1), d = Math.hypot(p[0] + dx * t - x, p[1] + dz * t - z)
      if (d < bd) { bd = d; by = lerp(p.y, q.y, t); off = (i === 1 && t0 < 0) || (i === r.line.length - 1 && t0 > 1) }
    }
    if (bd < pad) out.push([r, bd, by, off])
  }
  return out
}
// whether (x, z) is on a roundabout under height y, or within reach of it: its ring is a node, not one of the roads
const onRing = (L, x, z, y, reach) => Object.values(L.net?.N.nodes ?? {}).some(n => n.kind === 'ring' && n.ring && n.y < y - 1.3 && Math.hypot(n.x - x, n.z - z) < n.ring.ro + reach)
// would a pier at sample p (as wide as the road) stand on the railway, or on another road that runs underneath?
function pierInTheWay(L, p, half, own) {
  return [-1, 0, 1].some(k => {
    const x = p.x + p.rx * half * .8 * k, z = p.z + p.rz * half * .8 * k
    // A rail pier sits on its own track axis. Check the road below it instead.
    if (own == null) return L.roadD(x, z) < 2 || L.laneD?.(x, z) < 1
    return (L.railD(x, z) < 6.5 && !(L.railY?.(x, z) > p.y)) || nearRoads(L, x, z, own, 2.5).some(([, , y]) => y < p.y - 1.3) || onRing(L, x, z, p.y, 2)
  })
}
// does another street run within `reach` of (x, z) at about height y, so it joins this one there?
const joins = (L, x, z, y, own, reach) => nearRoads(L, x, z, own, reach).some(([, , ry]) => Math.abs(ry - y) < 1.5)

// Where on a bridge's samples (run) the abutment past a road under it starts: the first one free to stand on beyond those
// that are not, going on by step from the outermost pier, if the deck is still over the ground there. free(k), over(k):
// whether one may stand at the k-th, and how far the deck's underside is over the ground. -1: none
export function abutmentPast(run, from, step, free, over) {
  let k = from + step
  while (run[k] && !free(k)) k += step
  return run[k] && run[k + step] && over(k) > .05 ? k : -1
}
const WALL_LAP = 1.6
// A straight-sided bar along the samples from o0 to o1 out (right of the way they run), from top to foot over the road's
// height, each of its faces flat and both its ends closed: a parapet, a bridge's deck. taper: [at its start, at its end]
// whether its top comes down there to TAPER over TAPER_L, as a parapet does where the bridge it is on has come to the ground
// (no shorter piece of parapet than this is left standing between two mouths)
const WALL_MIN = 4
const TAPER_L = 3.5, TAPER = .15
export function bar(S, o0, o1, top, foot, taper = [false, false], vRepeat = 10) {
  const pos = [], uv = [], idx = [], a = S[0].s, b = S[S.length - 1].s, long = Math.min(TAPER_L, (b - a) / 2)
  // (a sample more where a taper starts)
  const R = [...S]
  for (const s of [taper[0] ? a + long : null, taper[1] ? b - long : null]) {
    const k = s == null ? -1 : R.findIndex(p => p.s > s + .05)
    if (k < 1 || s - R[k - 1].s < .05) continue
    const p = R[k - 1], q = R[k], t = (s - p.s) / (q.s - p.s)
    R.splice(k, 0, Object.fromEntries(['x', 'y', 'z', 'rx', 'rz', 's'].map(n => [n, lerp(p[n], q[n], t)])))
  }
  const topAt = p => Math.min(taper[0] ? lerp(TAPER, top, clamp((p.s - a) / long, 0, 1)) : top, taper[1] ? lerp(TAPER, top, clamp((b - p.s) / long, 0, 1)) : top)
  const at = (p, o, y) => [p.x + p.rx * o, p.y + y, p.z + p.rz * o]
  const faces = [p => [at(p, o1, topAt(p)), at(p, o1, foot)], p => [at(p, o1, foot), at(p, o0, foot)], p => [at(p, o0, foot), at(p, o0, topAt(p))], p => [at(p, o0, topAt(p)), at(p, o1, topAt(p))]]
  for (const f of faces) R.forEach((p, i) => {
    const n = pos.length / 3
    for (const [k, v] of f(p).entries()) { pos.push(...v); uv.push(k, p.s / vRepeat) }
    if (i) idx.push(n - 2, n - 1, n, n - 1, n + 1, n)
  })
  for (const [p, turn] of [[R[0], false], [R[R.length - 1], true]]) {
    const n = pos.length / 3
    for (const [o, y, u] of [[o0, topAt(p), 0], [o1, topAt(p), 1], [o1, foot, 1], [o0, foot, 0]]) { pos.push(...at(p, o, y)); uv.push(u, y / vRepeat) }
    idx.push(...(turn ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map(k => n + k))
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
// The parapets round a junction's corner that stands over the ground, as its roads' own on a bridge (bridges): pts, the
// kerb's line [x, z, y]; out, the side away from the asphalt along its normal (1 or -1). → geometries, one a stretch
export function cornerParapet(pts, out, height, parapet = 1.1, least = 2.5) {
  let s = 0
  const S = pts.map(([x, z, y], k) => {
    if (k) s += Math.hypot(x - pts[k - 1][0], z - pts[k - 1][1])
    const n = normalAt(pts, k)
    return { x, z, y, s, rx: n[0] * out, rz: n[1] * out }
  }), over = S.map(p => p.y - height(p.x, p.z))
  if (!over.some(d => d > 1.4)) return []
  // (extrude faces outwards with the normal to the right of the way it runs)
  if (out < 0) { S.reverse(); over.reverse(); for (const p of S) p.s = s - p.s }
  // (none for a mere joint in the road, a unit or two long; the nose between a road and a ramp is as short: least)
  return runsOf(0, S.length, k => over[k] > .5).filter(([a, b]) => b - a > 1 && S[b - 1].s - S[a].s > least)
    .map(([a, b]) => bar(S.slice(a, b), 0, .4, parapet, -1.32, [a > 0, b < S.length]))
}

// Between two samples of a road, p where a parapet stands and q where it is open: the last place where it isn't (open(sample))
export function lastShut(p, q, open) {
  const at = u => ({ ...p, ...Object.fromEntries(['x', 'y', 'z', 's', 'rx', 'rz'].map(k => [k, lerp(p[k], q[k], u)])) })
  let lo = .001, hi = 1
  for (let i = 0; i < 5; i++) { const u = (lo + hi) / 2; if (open(at(u))) hi = u; else lo = u }
  return at(lo)
}
// Where a bridge comes down beside a junction: the samples on from its last (S[k], step 1 or -1 the way out) that its parapet
// runs past to meet the one round the junction's corner; none where no mouth opens within a few, or it is down first
export function toMouth(S, over, k, step, open) {
  const out = []
  for (let i = k + step, n = 0; S[i] && n < 3; i += step, n++) {
    if (open(S[i])) return [...out, lastShut(S[i - step], S[i], open)]
    if (over[i] < .5) break
    out.push(S[i])
  }
  return []
}

// Deck, parapets and piers wherever the line runs above the ground. own: the street the road is on (none for the
// railway), so its piers keep off the other roads and the rail, and its parapets open where another road joins it
// (mouth(side, s): whether a junction's mouth is there, s along it; side 1 the right). A parapet stands along the whole of
// the road's edge there but where another road's asphalt lies on past it (a junction, a ramp leaving the motorway).
// Returns where the parapets stand, [side, from, to] along the road: the motorway's guard rails go on from them
export function bridges(L, S, half, group, own = null, parapet = 1.1, mouth = () => false) {
  const M = mats(), walls = [], fast = r => r?.kind === 'ramp' || r?.kind === 'e18', road = own != null && L.roads.find(r => r.id === own), mine = fast(road), isE18 = road?.kind === 'e18'
  // (does another road's asphalt go on past the edge at (x, z)? A ramp's and the motorway's are told by their very edges,
  // so the parapets of both run on to where the two part, and a road's over the motorway to the nose of a ramp's corner.
  // Not one that ends short of that edge, in the middle of this road: the far side of a T keeps its parapet)
  const onward = (x, z, y) => nearRoads(L, x, z, own, 1).some(([r, d, ry, off]) => Math.abs(ry - y) < 1.5 && !off && d < r.w / 2 + (fast(r) ? mine ? .1 : .25 : 1))
  const over = S.map(p => p.y - L.height(p.x, p.z)), up = over.map(d => d > 1.4)
  // (one bridge, not two, where it only just comes down between them)
  for (const [a, b] of runsOf(0, S.length, k => !up[k])) if (a > 0 && b < S.length && S[b].s - S[a].s < 24 && over.slice(a, b).every(d => d > .5)) up.fill(true, a, b)
  // (the deck no wider than the road, its parapets outside it: where there is none, at a ramp's mouth, nothing sticks out.
  // The railway's runs out under its ballast)
  const deck = own == null ? half + .6 : half - .04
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
      const slab = new THREE.Mesh(own == null ? extrude(run, [[deck, -.15], [deck, -1.3], [-deck, -1.3], [-deck, -.15], [deck, -.15]]) : bar(run, -deck, deck, -.15, -1.3), M.bridge)
      slab.castShadow = slab.receiveShadow = true
      group.add(slab)
      for (const side of [1, -1]) {
        const o = side * (half + .2)
        const at = p => [p.x + p.rx * o, p.z + p.rz * o]
        // (the motorway has no mouths but its ramps' lanes, told by their asphalt. Where a ramp and the motorway part both
        // parapets start a sample early, or the bit between two samples stood open)
        const past = run.map(p => own != null && onward(...at(p), p.y)), open = run.map((p, k) => (!isE18 && own != null && mouth(side, p.s)) || (past[k] && !(mine && (past[k - 1] === false || past[k + 1] === false))))
        for (const [k, jj] of runsOf(0, run.length, k => !open[k])) {
          // (a short one stands where the road runs on in its next piece, up on the bridge: its parapet goes on there)
          const on = (k === 0 && a === 0 && over[0] > 1.4) || (jj === run.length && b === S.length && over[b - 1] > 1.4)
          // (and one at a mouth goes on to where that opens, between two samples, or it stopped short of the corner's)
          const W = run.slice(k, jj)
          if (!mine && own != null) {
            const isOpen = p => mouth(side, p.s) || onward(...at(p), p.y)
            if (k) W.unshift(lastShut(run[k], run[k - 1], isOpen))
            else W.unshift(...toMouth(S, over, a, -1, isOpen).reverse())
            if (jj < run.length) W.push(lastShut(run[jj - 1], run[jj], isOpen))
            else W.push(...toMouth(S, over, b - 1, 1, isOpen))
          }
          // (nor one three times that alone, sloping down at both ends: a low dip beside a ramp)
          const dip = own != null && W[0] === S[a] && over[a] < 1.4 && W[W.length - 1] === S[b - 1] && over[b - 1] < 1.4
          if (W.length < 2 || (W[W.length - 1].s - W[0].s < WALL_MIN * (dip ? 3 : 1) && !on) || W[W.length - 1].s - W[0].s < .1) continue
          const low = Math.min(o - .2, o + .2)
          walls.push([side, W[0].s, W[W.length - 1].s])
          // (coming down where the bridge does, not at a mouth nor where the road goes on in its next piece)
          const wall = new THREE.Mesh(own == null ? extrude(W, [[o + .2, parapet], [o + .2, -1.32], [o - .2, -1.32], [o - .2, parapet], [o + .2, parapet]]) : bar(W, low, low + .4, parapet, -1.32, [W[0] === S[a] && over[a] < 1.4, W[W.length - 1] === S[b - 1] && over[b - 1] < 1.4]), M.bridge)
          wall.castShadow = wall.receiveShadow = true
          group.add(wall)
        }
      }
      const overE18 = own != null && L.map.roadOver?.some(o => o.id === own)
      const piers = []
      // (where a road runs along under it at a slant, no wall of a pier stands clear of that for a long way: there a beam
      // under the deck on columns, those of them that do)
      const cols = [], beams = []
      let last = -99
      for (let k = 0; k < run.length; k += 2) {
        const p = run[k], g = L.height(p.x, p.z), hgt = p.y - 1.3 - g
        if (hgt < 2 || overE18 || p.s - last < 7.5) continue
        const wet = [-1, 0, 1].some(o => L.isWater(p.x + p.rx * half * .8 * o, p.z + p.rz * half * .8 * o))
        if (own == null && pierInTheWay(L, p, half, own)) continue
        if (own != null && (wet || pierInTheWay(L, p, half, own))) {
          if (p.s - last < 11 || hgt < 3) continue
          const spots = (half > 4 ? [-.78, -.39, 0, .39, .78] : [-.6, .6]).map(o => { const x = p.x + p.rx * half * o, z = p.z + p.rz * half * o; return { x, z, o, free: !L.isWater(x, z) && L.railD(x, z) > 7 && !nearRoads(L, x, z, own, 1.6).some(([, , y]) => y < p.y - 1.3) && !onRing(L, x, z, p.y, 1.2) } }), up = spots.filter(q => q.free)
          // (enough of them, and on both sides of its middle or right under it)
          if (up.length < 2 || (half > 4 && Math.min(...up.map(q => q.o)) > .1) || (half > 4 && Math.max(...up.map(q => q.o)) < -.1)) continue
          const ry = Math.atan2(p.rx, p.rz)
          for (const q of up) { const gy = L.height(q.x, q.z) - 1; cols.push({ x: q.x, y: gy, z: q.z, ry, sx: 1.1, sy: p.y - 2 - gy, sz: 1.1 }) }
          beams.push({ x: p.x, y: p.y - 2.05, z: p.z, ry, sx: 1.5, sy: .8, sz: half * 2 * .86 })
          last = p.s
          continue
        }
        last = p.s
        piers.push({ x: p.x, y: g - 1, z: p.z, ry: Math.atan2(p.rx, p.rz), sx: 1.6, sy: hgt + 1, sz: half * 2 * .8 })
      }
      if (own == null && piers.length > 2 && L.map.railEndPiers?.some(([x, z]) => run.some(p => Math.hypot(p.x - x, p.z - z) < 8))) piers.splice(1, piers.length - 2)
      if (piers.length) group.add(instanced(box(1, 1, 1), M.bridge, piers))
      if (cols.length) group.add(instanced(box(1, 1, 1), M.bridge, cols), instanced(box(1, 1, 1), M.bridge, beams))
      // at each end the outermost pier carried back under the deck to where it meets the ground: an abutment
      if (piers.length || overE18) {
        const idxOf = q => run.findIndex(p => p.x === q.x && p.z === q.z)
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
        const at = k => run[k].y - 1.3 - L.height(run[k].x, run[k].z)
        // (until the ground meets the deck on both sides too: on a slope the middle does so first)
        const met = k => [-half - .4, 0, half + .4].every(o => run[k].y - 1.3 - L.height(run[k].x + run[k].rx * o, run[k].z + run[k].rz * o) < .05)
        const ends = [[k0, 0, -1, half * .8], [k1, run.length - 1, 1, half * .8]].filter(e => e[0] >= 0), far = []
        // (a road or the railway under the bridge between the outermost pier and the hill it runs into: an abutment on the
        // far side too, or the deck went into the hill with nothing under it, K108. As wide as the deck with its parapets:
        // on the slope it stands in, the road's dark skirt showed beside a narrower one)
        if (own != null && !overE18) for (const [from, to, step] of ends) {
          let k = from
          while (k !== to && free(run[k]) && !met(k)) k += step
          const past = k !== to && pierInTheWay(L, run[k], half, own) ? abutmentPast(run, k, step, j => free(run[j]), at) : -1
          if (past >= 0) far.push([past, to, step, half + .38])
        }
        for (const [from, to, step, w] of ends.concat(far)) {
          const seg = [run[from]]
          for (let k = from + step; step < 0 ? k >= to : k <= to; k += step) {
            if (!free(run[k])) break
            seg.push(run[k])
            if (met(k)) break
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
  return walls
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

// a segment's samples run on LAP past the ends asked for ([first, last]), over the junction's own asphalt: edge to edge
// a hairline of what lies under them showed between the two
const LAP = .3
function lapped(S, ends) {
  const past = (p, q) => {
    const d = Math.hypot(p.x - q.x, p.z - q.z) || 1, dx = (p.x - q.x) / d * LAP, dy = clamp((p.y - q.y) / d, -.2, .2) * LAP, dz = (p.z - q.z) / d * LAP
    return { ...p, x: p.x + dx, y: p.y + dy, z: p.z + dz, row: p.row.map(([x, y, z]) => [x + dx, y + dy, z + dz]) }
  }
  const n = S.length, out = [...S]
  if (ends[0]) out.unshift({ ...past(S[0], S[1]), s: S[0].s - LAP })
  if (ends[1]) out.push({ ...past(S[n - 1], S[n - 2]), s: S[n - 1].s + LAP })
  return out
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
  // the dirt roads' banks (roadsurface.js dirtBank), in a material of this board's own: roads.js gives it the ground's picture
  const bank = standardMat({ color: 0x8aa35c, roughness: 1 })
  const addBank = (g, geo) => { if (!geo) return; const m = new THREE.Mesh(geo, bank); m.name = 'bank'; m.receiveShadow = true; g.add(m) }
  const isles = want => Object.values(L.net.graph?.roads ?? {}).flatMap(r => r.isles ?? []).filter(want)
  const streetOf = sid => L.roads.find(r => r.segs?.includes(sid))?.id ?? N().segs[sid]?.street

  // a dirt edge with what lies on other roads' or junctions' asphalt cut away (onasphalt.js): that of the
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
    const names = ['position', 'color', 'uv', 'normal', 'soft'].filter(n => geo.attributes[n]), cut = cutAway(names.map(n => [geo.attributes[n].array, geo.attributes[n].itemSize]), geo.index.array, set)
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
      if (!on) return []
      const d = on.pts.reduce((t, p, i, P) => i ? t + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0, 0)
      return [[on.a === nid ? on.b : on.a, nid === seg.a ? -d : len + d]]
    })
    for (const [nid, from] of [[seg.a, 0], [seg.b, len], ...beyond]) for (const gp of L.net.shapes[nid]?.gaps ?? []) {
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
      mouth[side].push(...mouthDashes(a, c, len, from))
    }
    const isOpen = (sg, s) => open[sg].some(([a, c]) => s > a && s < c)
    // the surface
    if (seg.type === 'grus') {
      // sampled for humps and potholes
      // (its two ends across as the junction has them, mitred with the road that runs on: square to its own way a bend
      // there left a wedge of ground open between the two)
      // (and lapped a little over what they meet, a junction or the next road)
      S = lapped(S, [seg.a, seg.b].map(nid => N().nodes[nid]?.kind === 'plain' && segsAt(N(), nid).length > 1)).map((p, i) => i && i < S.length - 1 ? p : { ...p, rx: (p.row[1][0] - p.row[0][0]) / (2 * h), rz: (p.row[1][2] - p.row[0][2]) / (2 * h) })
      const F = []
      for (let i = 0; i < S.length; i++) {
        if (i) { const q = S[i - 1], p = S[i], n = Math.ceil(Math.hypot(p.x - q.x, p.z - q.z) / 1.5); for (let k = 1; k < n; k++) { const t = k / n; F.push({ x: lerp(q.x, p.x, t), z: lerp(q.z, p.z, t), y: lerp(q.y, p.y, t), rx: lerp(q.rx, p.rx, t), rz: lerp(q.rz, p.rz, t), s: lerp(q.s, p.s, t) }) } }
        F.push(S[i])
      }
      // (a low crown, its loose edges down into the ground, fading into it: soft)
      const prof = [[-h - DIRT_FADE, -.1], [-h + .15, .01], [0, .06], [h - .15, .01], [h + DIRT_FADE, -.1]]
      const dyOf = new Map(prof)
      const gnd = (x, z) => Math.max(L.height(x, z), L.groundY ? L.groundY(x, z) : -Infinity)
      const pavedEnd = nid => segsAt(N(), nid).some(other => other.type !== 'grus' && other.type !== 'sten')
      const start = pavedEnd(seg.a), end = pavedEnd(seg.b)
      const fade = Math.min(7, len / (start && end ? 2 : 1))
      // (a dead end fades out into the ground too)
      const [stopA, stopB] = [0, 1].map(e => segsAt(N(), e ? seg.b : seg.a).length === 1 && N().nodes[e ? seg.b : seg.a]?.kind !== 'turn' && !openEdge(N(), sid, e))
      // (one a small road carries on from, narrowed to it: over as much as the small road runs on under it, roadends.js)
      const wide = widthAlong(N(), seg), [lapA, lapB] = [seg.a, seg.b].map(id => N().nodes[id]?.over ?? 1.5)
      const endAt = s => Math.min(1, stopA ? s / lapA : 1, stopB ? (len - s) / lapB : 1)
      const narrow = s => h - wide(s + shape.s0) / 2
      const mixAt = s => smooth(0, fade, Math.min(start ? s : len, end ? len - s : len))
      const bumpy = new THREE.Mesh(extrude(F, prof, 24, (p, o) => {
        // (the loose edge dips off the road, but not across a mouth where another road joins: it runs on level there)
        const dy = Math.abs(o) > h && isOpen(Math.sign(o), p.s) ? .02 : dyOf.get(o), y = p.y + dy + haxBump(p.s, o) + .06, x = p.x + p.rx * o, z = p.z + p.rz * o
        return Math.max(y, gnd(x, z) + (Math.abs(o) > h ? .04 : .16)) - p.y - dy
      }), start || end ? M.approach : M.gravel)
      if (wide.thin.some(Boolean)) {
        const pos = bumpy.geometry.attributes.position
        F.forEach((p, i) => { const by = narrow(p.s); if (by > 0) prof.forEach(([o], j) => { const k = i * prof.length + j, d = Math.sign(o) * by; pos.setX(k, pos.getX(k) - p.rx * d); pos.setZ(k, pos.getZ(k) - p.rz * d) }) })
        bumpy.geometry.computeVertexNormals()
      }
      bumpy.renderOrder = EDGE_ORDER
      bumpy.geometry.setAttribute('soft', new THREE.BufferAttribute(Float32Array.from({ length: F.length * prof.length }, (_, k) => k % prof.length % (prof.length - 1) ? endAt(F[Math.floor(k / prof.length)].s) : 0), 1))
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
      const at = bumpy.geometry.attributes.position, n = prof.length
      // (where a small road runs onto it the bank lies well under, or its grass came up through that one's side)
      const byLane = p => [-1, 1].some(sd => L.laneD?.(p.x + p.rx * sd * (h + 1), p.z + p.rz * sd * (h + 1)) < 1.5)
      addBank(g, dirtBank(F.map((_, i) => prof.map((_, j) => [at.getX(i * n + j), at.getY(i * n + j), at.getZ(i * n + j)])), gnd, undefined, i => mixAt(F[i].s) < 1 || isOpen(-1, F[i].s) || isOpen(1, F[i].s) || byLane(F[i])))
      const rs = rng(45 + sid.length * 7 + sid.charCodeAt(sid.length - 1)), stones = []
      for (const p of F) if (rs() < .25 && mixAt(p.s) > .65 && !(narrow(p.s) > .2)) {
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
      const taper = [seg.a, seg.b].map(nid => segsAt(N(), nid).length > 2 && (N().nodes[nid]?.kind !== 'plain' || (L.net.shapes[nid]?.trims?.[sid] ?? 1) > .01))
      const m = new THREE.Mesh(roadSurface(lapped(S, [seg.a, seg.b].map(nid => N().nodes[nid]?.kind === 'plain' && (L.net.shapes[nid]?.trims?.[sid] ?? 0) > .01)), seg.type, { taper, open }), M.carriage)
      m.receiveShadow = true
      g.add(m)
      yield
    } else {
      const m = new THREE.Mesh(ribbon(S, rows, T.kind === 'e18' ? 40 : 24), seg.type === 'sten' ? M.cobble : M.surface[seg.type] ?? M.surface.gata)
      m.receiveShadow = true
      g.add(m)
    }
    // Central Borgå bridges (Mannerheimgatan & Alexandersgatan) use detailed custom 3D structures (porvoobridges.js)
    const customBridge = seg.street === 'Alexandersgatan' || seg.street === 'Mannerheimgatan' || seg.street === 'Västra Mannerheimleden'
    // The E18 over the river to Lovisa already carries a steel rail. Give it a low concrete kerb.
    const parapets = customBridge ? [] : bridges(L, S, h, g, own, T.kind === 'e18' && L.map.id === 'trip' ? .24 : 1.1,
      // (a little on into a mouth, so that they meet those round its corners: cornerParapet)
      (side, s) => isOpen(side, s - WALL_LAP) && isOpen(side, s + WALL_LAP))
    yield
    // a skirt down each edge, the asphalt's colour, into the ground (only down to a bridge deck's underside on a bridge;
    // none where the edge is open onto other asphalt, a merge lane's inner edge, and it lies on the ground), and on a little past its
    // ends, so that it meets the next road's or the junction's lip
    const lineS = lapped(S, [seg.a, seg.b].map(nid => segsAt(N(), nid).length > 1))
    for (const side of [0, 1]) {
      const sg = side ? 1 : -1, lined = [...edge[sg], ...dashed[sg]], has = s => lined.some(([a, c]) => s >= a - .6 && s <= c + .6)
      const lp = [], idx = []
      lineS.forEach((p, i) => {
        const [x, y, z] = p.row[side], hh = L.height(x, z), up = y - hh, at = clamp(p.s, 0, len)
        // (a dirt road lies on its bank: a skirt only on a bridge; and none across a mouth, where the junction's asphalt runs on
        // under the road)
        if ((seg.type === 'grus' && up <= CLEAR) || isOpen(sg, at)) { lp.push(x, y - .2, z, x, y - .2, z); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } return }
        const bot = up > 1.4 ? y - 1.3 : !has(at) && up < .5 && joins(L, x + p.rx * sg * .5, z + p.rz * sg * .5, y, own, .3) ? y - .02 : Math.min(y - .45, hh - .4)
        lp.push(x, y - .02, z, x, bot, z)
        if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
      })
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); geo.setIndex(idx); geo.computeVertexNormals()
      const sk = new THREE.Mesh(geo, T.kind === 'e18' ? M.lipE18 : seg.type === 'grus' ? M.lipGravel : seg.type === 'sten' ? M.lipCobble : M.lip); sk.receiveShadow = true; sk.userData.lip = true
      g.add(sk)
      yield
    }
    // the lines of each type
    const white = painter(M.white), yellow = painter(M.yellow), green = painter(M.median)
    if (seg.type === 'vag' || seg.type === 'ramp') {
      for (const sg of [-1, 1]) white.along(S, rows, sg, .3, .16, [...edge[sg], ...dashed[sg], ...mouth[sg]])
      // (no middle line where it narrows to a small road, roadends.js)
      const [ta, tb] = widthAlong(N(), seg).thin
      // (nor under a traffic island)
      const under = isles(i => i.seg === sid).map(i => [i.from - 1, i.to + 1].map(u => sOf(wayAt(i, u).p).s).sort((a, b) => a - b))
      if (seg.type === 'vag') yellow.along(S, rows, 0, 0, .16, dashes(ta ? THIN_TAR : 0, len - (tb ? THIN_TAR : 0), 2.25, 2.25).filter(([a, b]) => !under.some(([c, d]) => a < d && b > c)))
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
        // (along its slope: level, half of it lay under the asphalt)
        m.rotation.set(0, -Math.atan2((b.z - a.z) * d, (b.x - a.x) * d), Math.atan2((b.y - a.y) * d, Math.hypot(b.x - a.x, b.z - a.z)), 'YZX')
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
          // (none on a bridge, which has its parapets: up to them)
          open.push(parapets.some(([side, a, b]) => side === sg && p.s > a + 1 && p.s < b - 1) || joins(L, p.x + p.rx * o, p.z + p.rz * o, p.y, own, .3))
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
      const segs = segsAt(N(), nid).filter(s => !s.off), gravel = segs.every(s => s.type === 'grus'), cobble = segs.every(s => s.type === 'sten')
      // the asphalt (roadgeom.js nodeTriangles), every triangle facing up
      const pos = [], uv = [], idx = [], at = new Map()
      const vert = p => { let i = at.get(p); if (i == null) { at.set(p, i = pos.length / 3); pos.push(p[0], p[2] - .02, p[1]); uv.push(p[0] / 5, p[1] / 24) } return i }
      for (const [p, q, r] of nodeTriangles(sh)) {
        // (facing up: anticlockwise seen from above, with z down the screen that is a negative cross product)
        const [a, b, c] = [p, q, r].map(vert)
        idx.push(...((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]) > 0 ? [a, c, b] : [a, b, c]))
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
      const m = gravel ? edged(geo, M.gravel) : new THREE.Mesh(geo, cobble ? M.cobbleNode : plain ? M.junction : M.node[nk]); m.receiveShadow = true
      g.add(m)
      // the edge lines round its corners, and the asphalt's lip down into the ground round them
      const white = painter(M.white), lp = [], li = [], edges = [], banks = []
      const gnd = (x, z) => Math.max(L.height(x, z), L.groundY ? L.groundY(x, z) : -Infinity)
      const paved = asphaltBy([nid]), walls = [], ending = segs.length > 2 && segs.filter(s => s.type !== 'grus').length === 1
      for (const c of sh.corners) {
        const types = [c.from, c.to].map(id => N().segs[id]?.type)
        const inset = types.includes('motorvag') ? .44 : types.includes('gata') ? 1.35 : .3
        const nAt = k => normalAt(c.pts, k)
        const fc = sh.fills.find(f => f.pts.includes(c.pts[1]))?.c ?? [nd.x, nd.z], hand = asphaltSide(c.pts, paved, fc)
        // (where a paved road ends in dirt roads its edge lines run on round the corners, up to the dirt: K119)
        if (!types.includes('sten') && (!types.includes('grus') || (ending && types.some(t => t !== 'grus')))) {
          const P = c.pts.map(([x, z, y], k) => { const n = nAt(k); const px = x + n[0] * inset * hand, pz = z + n[1] * inset * hand; return [px, pz, Math.max(y, fillY(sh, px, pz) ?? y)] })
          // (on the junction's asphalt as it lies there: where that rises from its edge the line went under it)
          white.through(P, .16)
        }
        // (a dirt junction's edge fades into the ground, as its roads' do)
        if (gravel) {
          const v = dirtEdge(c.pts, k => { const n = nAt(k); return [-n[0] * hand, -n[1] * hand] }, gnd)
          if (v) edges.push(v)
          const b = dirtBank(c.pts.map(([x, z, y], k) => { const n = nAt(k), px = x - n[0] * hand * DIRT_FADE, pz = z - n[1] * hand * DIRT_FADE; return [[x, y, z], [px, Math.max(y - .1, gnd(px, pz) + .04), pz]] }), gnd, [false, true])
          if (b) banks.push(b)
          continue
        }
        walls.push(...cornerParapet(c.pts, -hand, L.height, 1.1, segs.length > 2 ? .4 : 2.5))
        const o = lp.length / 3
        c.pts.forEach(([x, z, y], k) => {
          lp.push(x, y - .03, z, x, Math.max(y - 1.3, Math.min(y - .45, L.height(x, z) - .1)), z)
          if (k) { const a = o + (k - 1) * 2; li.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
        })
      }
      if (walls.length) {
        const wall = new THREE.Mesh(walls.length > 1 ? merge(walls) : walls[0], M.bridge)
        wall.name = 'corner parapets'; wall.castShadow = wall.receiveShadow = true
        g.add(wall)
      }
      for (const isle of isles(i => i.nid === nid)) g.add(islandMesh(isle, white, (x, z) => fillY(sh, x, z) ?? L.net.surfaceY(streetOf(isle.seg), x, z)))
      const wm = white.mesh(); if (wm) g.add(wm)
      if (edges.length) {
        const geo = offAsphalt(edges.length > 1 ? merge(edges) : edges[0], paved)
        // (its own gravel, laid as the junction's)
        const p = geo.attributes.position, u = geo.attributes.uv
        for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 5, p.getZ(i) / 24)
        g.add(edged(geo, M.gravel))
      }
      for (const b of banks) addBank(g, b)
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
      const lm = new THREE.Mesh(lg, gravel ? M.lipGravel : cobble ? M.lipCobble : M.lip); lm.receiveShadow = true; lm.userData.lip = true; g.add(lm)
    }
    trimToBoard(g)
    return g
  }
  // a roundabout: a ring of asphalt over the roads' ends, a dashed give-way line where each comes in (filled where a
  // road is away, showRoad), a solid line round the island, and the island (assets/buildings/roundabouts.js)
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
    // (each road's own edge line, which runs on straight to the ring, painted out from where the flare's line leaves it)
    const outP = []
    for (const m of mouths) for (const sd of m.sides) {
      const R = Math.hypot(sd.arc[0][0] - sd.f[0], sd.arc[0][1] - sd.f[1]), t0 = Math.sqrt(Math.max(0, ro * ro - m.hw * m.hw)) - .9, t1 = sd.t1 - Math.min(1.7, R * .5), n = Math.ceil((t1 - t0) / .8)
      const y0 = nd.y, y1 = sd.arc[0][2], at = (t, off) => { const w = Math.min(1, Math.max(0, (t - t0) / (sd.t1 - t0))); return [cx + m.u[0] * t + sd.n[0] * off, y0 + (y1 - y0) * w * w * (3 - 2 * w) + .055, cz + m.u[1] * t + sd.n[1] * off] }
      for (let i = 0; i < n; i++) { const a = t0 + (t1 - t0) * i / n, b = t0 + (t1 - t0) * (i + 1) / n, q = [at(a, m.hw - .95), at(a, m.hw - .2), at(b, m.hw - .2), at(b, m.hw - .95)]; const up = (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) - (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) > 0; outP.push(...(up ? [q[0], q[2], q[1], q[0], q[3], q[2]] : [q[0], q[1], q[2], q[0], q[2], q[3]])) }
    }
    if (outP.length) {
      const og = new THREE.BufferGeometry()
      og.setAttribute('position', new THREE.Float32BufferAttribute(outP.flat(), 3)); og.setAttribute('uv', new THREE.Float32BufferAttribute(outP.flatMap(([x, , z]) => [x / 5, z / 24]), 2)); og.computeVertexNormals()
      const col = new THREE.Color(0x6d6e70); og.setAttribute('color', new THREE.Float32BufferAttribute(outP.flatMap(() => [col.r, col.g, col.b]), 3)); og.deleteAttribute('uv')
      const om = M.ringOut ??= asphaltLot(standardMat({ vertexColors: true, roughness: .72, metalness: .05, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -10 }))
      const o = new THREE.Mesh(og, om); o.receiveShadow = true; g.add(o)
    }
    // (round the ring between a road's way in and where its flare meets the ring, no edge line: the mouth is open there)
    const dA = (x, y) => Math.abs(Math.atan2(Math.sin(x - y), Math.cos(x - y)))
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
    // (the island: one mesh, a design of its own for each roundabout)
    const isle = new THREE.Mesh(islandGeometry(designOf(N(), nd), ri - KERB.in, mouths.map(m => m.a), Math.round(cx * 7 + cz * 13)), M.island)
    isle.position.set(cx, y0 + .02, cz); isle.castShadow = isle.receiveShadow = true; g.add(isle)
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
    if (!N().segs[sid]) { segMeshes.delete(sid); cells.dropSeg(sid); floor.remove('s' + sid); return }
    const g = yield* drawSeg(sid)
    yield* snowTag(g)
    g.visible = !hidden.has(streetOf(sid))
    group.add(g); segMeshes.set(sid, g)
    lay('s' + sid, g, g.visible)
  }
  function* nodeSteps(nid) {
    const old = nodeMeshes.get(nid)
    if (old) { group.remove(old); dispose(old) }
    if (!N().nodes[nid]) { nodeMeshes.delete(nid); cells.dropNode(nid); floor.remove('n' + nid); return }
    const g = drawNode(nid)
    yield* snowTag(g)
    // (drawn again while all its streets are away: not back with it)
    g.visible = !segsAt(N(), nid).length || !segsAt(N(), nid).every(s => hidden.has(streetOf(s.id)))
    group.add(g); nodeMeshes.set(nid, g)
    lay('n' + nid, g, g.visible)
  }
  for (const nid of only?.nodes ?? Object.keys(N().nodes)) { yield* nodeSteps(nid); yield }
  for (const sid of only?.segs ?? Object.keys(N().segs)) { yield* segSteps(sid); yield }

  return {
    group, bank,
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
      for (const nid of touched) for (const s of segsAt(net, nid)) if (!s.off) redo.add(s.id)
      for (const nid of touched) putNode(nid)
      for (const sid of redo) putSeg(sid)
    },
    // a street's meshes (to hide or sink): its segments'
    // (and the junctions where they meet only each other: nodesOf, the streets given as a set)
    nodesOf(streets) {
      const ids = new Set()
      for (const sid of segMeshes.keys()) if (streets.has(streetOf(sid))) { const s = N().segs[sid]; if (s) { ids.add(s.a); ids.add(s.b) } }
      return [...ids].filter(n => segsAt(N(), n).every(s => streets.has(streetOf(s.id))) && nodeMeshes.get(n))
    },
    meshesOf(street) { return [...segMeshes.entries()].filter(([sid]) => streetOf(sid) === street).map(([, g]) => g) },
    setVisible(street, on) {
      if (on) hidden.delete(street); else hidden.add(street)
      for (const g of this.meshesOf(street)) { g.visible = !!on; lay('s' + g.userData.seg, g, !!on) }
      for (const n of this.nodesOf(new Set([...hidden, street]))) { const g = nodeMeshes.get(n), show = !segsAt(N(), n).every(s => hidden.has(streetOf(s.id))); if (g.visible !== show) { g.visible = show; lay('n' + n, g, show) } }
      for (const m of ringFills.get(street) ?? []) m.visible = !on
    },
    segGroup: sid => segMeshes.get(sid),
    nodeGroup: nid => nodeMeshes.get(nid),
  }
}

export { lenOf }
