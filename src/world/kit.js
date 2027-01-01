// Small modelling kit: merge coloured primitives into one geometry, shared materials, sign textures.
import * as THREE from 'three/webgpu'
import { uniformArray, renderGroup, If, Loop, Discard, vec2, dot, abs, distance, positionWorld } from 'three/tsl'
import { standardMat } from './material.js'
import { coated } from './carcoat.js'
import { PARK } from './beam.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3()
const _c = new THREE.Color()

// A coloured primitive placed in model space. geo is consumed (transformed in place).
export function part(geo, color, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
  let g = geo.index ? geo.toNonIndexed() : geo
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k)
  _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz))
  g.applyMatrix4(_m)
  _c.set(color)
  const n = g.attributes.position.count, col = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  if (globalThis.__ASSET_TRACE) g.userData.src = callSite()
  return g
}
// (the asset editor's static build writes each call part.at('src/…:line:col')(…), as the stack can't say it from a
// bundle: src/editor/sites.js)
part.at = at => (...a) => { const g = part(...a); if (globalThis.__ASSET_TRACE) g.userData.src = at; return g }
export function merge(parts) {
  const list = parts.flat().filter(Boolean), out = mergeGeometries(list, false)
  if (globalThis.__ASSET_TRACE && out) out.userData.parts = traceParts(list)
  return out
}
// The asset editor (editor.html, src/editor/) sets globalThis.__ASSET_TRACE before the models load: then each part
// remembers where in the source it was made (src: 'src/…/file.js:line:col', from the stack: the first caller outside
// this file), and a merged geometry which vertices came from which part (userData.parts: [{ start, count, src }], parts
// merged before keep theirs). The game never sets it
function callSite() {
  for (const l of (new Error().stack ?? '').split('\n').slice(1)) {
    const m = /(\/src\/[^?:)\s]+\.js)(?:\?[^:)\s]*)?:(\d+):(\d+)/.exec(l)
    if (m && !m[1].endsWith('/world/kit.js')) return `${m[1].slice(1)}:${m[2]}:${m[3]}`
  }
  return null
}
function traceParts(list) {
  const out = []
  let start = 0
  for (const g of list) {
    const n = g.attributes.position.count
    if (g.userData.parts) for (const p of g.userData.parts) out.push({ ...p, start: start + p.start })
    else out.push({ start, count: n, src: g.userData.src ?? null })
    start += n
  }
  return out
}

// primitives with their base on y = 0 unless noted
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0)
export const cyl = (rt, rb, h, seg = 12) => new THREE.CylinderGeometry(rt, rb, h, seg).translate(0, h / 2, 0)
export const cone = (r, h, seg = 10) => new THREE.ConeGeometry(r, h, seg).translate(0, h / 2, 0)
export const ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d)
// gable roof prism: ridge along x, width w (x), depth d (z), height h, base at y = 0
export function gable(w, d, h, over = 0, floor = true) {
  const W = w / 2 + over, D = d / 2 + over
  const v = [
    -W, 0, -D, W, h, 0, W, 0, -D, -W, 0, -D, -W, h, 0, W, h, 0,
    -W, 0, D, W, 0, D, W, h, 0, -W, 0, D, W, h, 0, -W, h, 0,
    -W, 0, -D, -W, 0, D, -W, h, 0, W, 0, -D, W, h, 0, W, 0, D,
    ...(floor ? [-W, 0, -D, W, 0, -D, W, 0, D, -W, 0, -D, W, 0, D, -W, 0, D] : []),
  ]
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
  g.computeVertexNormals()
  return g
}

export const MAT = {
  vc: standardMat({ vertexColors: true, roughness: .72, metalness: .05 }),
  // a car park's surface and its markings (lotMesh): the roads running into it are not drawn inside it (clipUnderLots),
  // so it needs only a road's offset (infra.js: -2). A bigger one would draw it over the wheels on it, far off
  lot: standardMat({ vertexColors: true, roughness: .72, metalness: .05, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  vcFlat: standardMat({ vertexColors: true, roughness: .85, flatShading: true }),
  // (rust and weathered steel)
  vcDull: standardMat({ vertexColors: true, roughness: .95, side: THREE.DoubleSide }),
  vcShiny: standardMat({ vertexColors: true, roughness: .32, metalness: .25 }),
  // (the cars and the bus: glass, rubber and rims each with their own gloss)
  vcCar: coated(standardMat({ vertexColors: true, roughness: .32, metalness: .25 })),
  glass: standardMat({ color: 0x9fd3ea, roughness: .08, metalness: .6, emissive: 0xffd99a, emissiveIntensity: 0 }),
  lamp: standardMat({ color: 0xfff2c8, emissive: 0xffd27a, emissiveIntensity: 0, roughness: .4 }),
  // a modern vehicle's white headlamps (MAT.lamp, warm, is also an old car's: see beam.js TONE)
  ledLamp: standardMat({ color: 0xf4f8ff, emissive: 0xeef4ff, emissiveIntensity: 0, roughness: .4 }),
  // the two lamps dimmed to parking lights (see beam.js PARK)
  lampPark: standardMat({ color: 0xfff2c8, emissive: 0xffd27a, emissiveIntensity: 0, roughness: .4 }),
  ledLampPark: standardMat({ color: 0xf4f8ff, emissive: 0xeef4ff, emissiveIntensity: 0, roughness: .4 }),
  // daytime running lights: lit day and night, dimmer than the headlights at night
  drl: standardMat({ color: 0xfff6e0, emissive: 0xffe6b0, emissiveIntensity: 0, roughness: .4 }),
  // fog lights: yellow glass, lit dimly at night only
  fog: standardMat({ color: 0xe8c840, emissive: 0xffd040, emissiveIntensity: 0, roughness: .4 }),
  red: standardMat({ color: 0x661111, emissive: 0xff2a1a, emissiveIntensity: 0, roughness: .4 }),
}
// the materials of car parks laid in the roads' asphalt: roadmesh.js gives them its picture (asphaltLot) once it has
// made it, so nothing is drawn for them before the roads are. Only the parts of a lot coloured asphalt-grey take it, not
// its white lines, its kerbs or its grass
const ASPHALT_LOTS = new Set()
let lotLook = null
export function asphaltLot(m) { ASPHALT_LOTS.add(m); lotLook?.(m); return m }
export const isLotAsphalt = m => ASPHALT_LOTS.has(m)
export function setLotAsphalt(look) { lotLook = look; for (const m of ASPHALT_LOTS) look(m) }
asphaltLot(MAT.lot)
// what drives about carries no snow on it, whatever lies on the ground and on what is parked: bareMat(m) is one of the painted
// materials without it (made with them, before the snow is put on: winter.js snowify), and bareOf(o) gives all of a model that.
// (the lamps' are left: they follow the night)
const BARE = new Map([MAT.vc, MAT.vcShiny, MAT.vcCar, MAT.vcFlat].map(m => { const c = m.clone(); c.userData.noSnow = true; return [m, c] })), SHARED = new Set(Object.values(MAT))
export const bareMat = m => BARE.get(m) ?? m
export function bareOf(o) {
  o.traverse(q => {
    if (!q.isMesh || Array.isArray(q.material)) return
    if (SHARED.has(q.material)) q.material = bareMat(q.material); else if (!q.material.userData.snow) q.material.userData.noSnow = true
  })
  return o
}
// emissive materials that follow the night: [material, day intensity, night intensity]
export const NIGHT_MATS = [[MAT.glass, 0, .55], [MAT.lamp, .05, 2.2], [MAT.ledLamp, .05, 2.2], [MAT.lampPark, .05, 2.2 * PARK.glass], [MAT.ledLampPark, .05, 2.2 * PARK.glass], [MAT.red, .4, 2.4], [MAT.drl, .6, .8], [MAT.fog, 0, .7]]

export function mesh(geo, mat = MAT.vc, { shadow = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat)
  m.castShadow = shadow; m.receiveShadow = receive
  return m
}

// a car park as two meshes: the faces that look up drawn with `mat`, its sides and skirt without any offset, so the
// ground hides them where they reach under it. The top is registered as a lot: the roads and their markings that run
// into it are not drawn inside it (clipUnderLots), so it needs no more offset than a road's to show over the ground
const LOTS = [], MAX_LOTS = 16, MAX_RINGS = 16
const lotArr = Array.from({ length: MAX_LOTS * 2 }, () => new THREE.Vector4())
const lotU = uniformArray(lotArr, 'vec4').setGroup(renderGroup)
// and the roundabouts' rings (infra.js): [centre x, z, outer radius, the ring's height]; a road isn't drawn under one
const ringArr = Array.from({ length: MAX_RINGS }, () => new THREE.Vector4(0, 0, 0, -1e9))
const ringU = uniformArray(ringArr, 'vec4').setGroup(renderGroup)
let rings = 0
export function clipRing(x, z, r, y) {
  // (a board built again has the same ones)
  for (let i = 0; i < rings; i++) if (ringArr[i].x === x && ringArr[i].y === z) { ringArr[i].set(x, z, r, y); return }
  if (rings < MAX_RINGS) ringArr[rings++].set(x, z, r, y)
}
// how many lots and rings are registered (the tests)
export const clipCounts = () => ({ lots: LOTS.length, rings })
const SIDES = new WeakMap()
export function lotMesh(geo, mat = MAT.lot, opts) {
  if (geo.index) geo = geo.toNonIndexed()
  let side = SIDES.get(mat)
  if (!side) { side = mat.clone(); side.polygonOffset = false; SIDES.set(mat, side) }
  const P = geo.attributes.position, up = [], rest = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
  for (let t = 0; t < P.count; t += 3) {
    a.fromBufferAttribute(P, t); b.fromBufferAttribute(P, t + 1); c.fromBufferAttribute(P, t + 2)
    const n = b.sub(a).cross(c.sub(a)).normalize();
    (n.y > .5 ? up : rest).push(t)
  }
  const pick = ts => {
    const g = new THREE.BufferGeometry()
    for (const [k, A] of Object.entries(geo.attributes)) {
      const w = A.itemSize, out = new Float32Array(ts.length * 3 * w)
      ts.forEach((t, i) => out.set(A.array.subarray(t * w, (t + 3) * w), i * 3 * w))
      g.setAttribute(k, new THREE.BufferAttribute(out, w))
    }
    return g
  }
  const g = new THREE.Group()
  if (up.length) {
    const top = mesh(pick(up), mat, opts); g.add(top)
    if (LOTS.length < MAX_LOTS) { top.geometry.computeBoundingBox(); LOTS.push(top) }
  }
  if (rest.length) g.add(mesh(pick(rest), side, opts))
  return g
}
// the lots' rectangles in world space, for clipUnderLots: [centre x, z, the lot's local x as cos, sin], [half its size
// along x, z, its top's height, on]. Each frame (index.js): a lot can move, sink (the flood) or be hidden. scene: the one drawn, only its lots count (both boards lie
// at the same coordinates)
const _lv = new THREE.Vector3(), _lx = new THREE.Vector3(), _lw = new THREE.Vector3()
export function updateLotClips(scene = null) {
  LOTS.forEach((m, i) => {
    const A = lotArr[i * 2], B = lotArr[i * 2 + 1]
    let on = true, top = m
    for (let o = m; o; o = o.parent) { if (!o.visible) { on = false; break } top = o }
    if (!on || !m.parent || (scene && top !== scene)) { B.w = 0; return }
    const bb = m.geometry.boundingBox
    _lv.set((bb.min.x + bb.max.x) / 2, bb.max.y, (bb.min.z + bb.max.z) / 2).applyMatrix4(m.matrixWorld)
    _lx.set(1, 0, 0).transformDirection(m.matrixWorld)
    _lw.setFromMatrixScale(m.matrixWorld)
    const l = Math.hypot(_lx.x, _lx.z) || 1
    A.set(_lv.x, _lv.z, _lx.x / l, _lx.z / l)
    B.set((bb.max.x - bb.min.x) / 2 * _lw.x, (bb.max.z - bb.min.z) / 2 * _lw.z, _lv.y, 1)
  })
}
// a road's or a marking's material: not drawn inside a car park or a roundabout's ring (from a little over its top up,
// a bridge, it is). A ring's own materials are marked userData.noLotClip
export function clipUnderLots(m) {
  if (!m?.isWorldStandardMaterial || m.userData.lotClip || m.userData.noLotClip) return
  m.userData.lotClip = true
  m.fx.lots = {
    key: 'lots',
    discard() {
      Loop(MAX_LOTS, ({ i }) => {
        const a = lotU.element(i.mul(2)), b = lotU.element(i.mul(2).add(1))
        If(b.w.greaterThanEqual(0.5).and(positionWorld.y.lessThanEqual(b.z.add(0.6))), () => {
          const d = positionWorld.xz.sub(a.xy)
          If(abs(dot(d, a.zw)).lessThan(b.x).and(abs(dot(d, vec2(a.w.negate(), a.z))).lessThan(b.y)), () => {
            Discard()
          })
        })
      })
      Loop(MAX_RINGS, ({ i }) => {
        const c = ringU.element(i)
        If(positionWorld.y.lessThan(c.w.add(0.6)).and(distance(positionWorld.xz, c.xy).lessThan(c.z.sub(0.05))), () => {
          Discard()
        })
      })
    },
  }
  m.needsUpdate = true
}

// Canvas texture with text (signs, banners, labels painted on things)
export function signTexture(text, { w = 256, h = 64, bg = '#fff', fg = '#16221d', font = '600 40px Rubik, sans-serif', border = null } = {}) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h
  const g = cv.getContext('2d')
  g.fillStyle = bg; g.fillRect(0, 0, w, h)
  if (border) { g.strokeStyle = border; g.lineWidth = Math.max(3, h * .08); g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth) }
  g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'
  const lines = String(text).split('\n')
  lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * h / (lines.length + .4)))
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}
// a plane with a front on both sides, so text reads the right way round from behind too (DoubleSide mirrors it)
export const twoSided = (w, h) => mergeGeometries([new THREE.PlaneGeometry(w, h), new THREE.PlaneGeometry(w, h).rotateY(Math.PI)])
export function signMesh(text, w, h, opts = {}) {
  const tex = signTexture(text, opts)
  const m = new THREE.Mesh(opts.double ? twoSided(w, h) : new THREE.PlaneGeometry(w, h), standardMat({ map: tex, roughness: .6 }))
  m.castShadow = !!opts.shadow
  return m
}

// instanced mesh helper: items [{x,y,z, ry, sx,sy,sz, color}]
const _o = new THREE.Object3D()
export function instanced(geo, mat, items, { shadow = true, receive = true } = {}) {
  const im = new THREE.InstancedMesh(geo, mat, Math.max(1, items.length))
  im.count = items.length
  items.forEach((it, i) => {
    _o.position.set(it.x, it.y, it.z)
    _o.rotation.set(it.rx || 0, it.ry || 0, it.rz || 0)
    _o.scale.set(it.sx ?? it.s ?? 1, it.sy ?? it.s ?? 1, it.sz ?? it.s ?? 1)
    _o.updateMatrix()
    im.setMatrixAt(i, _o.matrix)
    if (it.color !== undefined) im.setColorAt(i, _c.set(it.color))
  })
  im.instanceMatrix.needsUpdate = true
  if (im.instanceColor) im.instanceColor.needsUpdate = true
  im.castShadow = shadow; im.receiveShadow = receive
  im.computeBoundingSphere()
  return im
}
