// Small modelling kit: merge coloured primitives into one geometry, shared materials, sign textures.
import * as THREE from 'three'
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
  return g
}
export const merge = parts => mergeGeometries(parts.flat().filter(Boolean), false)

// primitives with their base on y = 0 unless noted
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0)
export const cyl = (rt, rb, h, seg = 12) => new THREE.CylinderGeometry(rt, rb, h, seg).translate(0, h / 2, 0)
export const cone = (r, h, seg = 10) => new THREE.ConeGeometry(r, h, seg).translate(0, h / 2, 0)
export const ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d)
// gable roof prism: ridge along x, width w (x), depth d (z), height h, base at y = 0
export function gable(w, d, h, over = 0) {
  const W = w / 2 + over, D = d / 2 + over
  const v = [
    -W, 0, -D, W, h, 0, W, 0, -D, -W, 0, -D, -W, h, 0, W, h, 0,
    -W, 0, D, W, 0, D, W, h, 0, -W, 0, D, W, h, 0, -W, h, 0,
    -W, 0, -D, -W, 0, D, -W, h, 0, W, 0, -D, W, h, 0, W, 0, D,
    -W, 0, -D, W, 0, -D, W, 0, D, -W, 0, -D, W, 0, D, -W, 0, D,
  ]
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3))
  g.computeVertexNormals()
  return g
}
// wheel with its axle along z (vehicles face +x)
export const wheel = (r, w) => new THREE.CylinderGeometry(r, r, w, 12).rotateX(Math.PI / 2)

export const MAT = {
  vc: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: .05 }),
  // a car park's surface and its markings: drawn over a road and its markings where they overlap (a road runs on into a
  // car park, just under its top: infra.js draws roads at polygonOffset -2 and their markings at -6 to -8)
  lot: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: .05, polygonOffset: true, polygonOffsetFactor: -12, polygonOffsetUnits: -12 }),
  vcFlat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, flatShading: true }),
  vcShiny: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .32, metalness: .25 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x9fd3ea, roughness: .08, metalness: .6, emissive: 0xffd99a, emissiveIntensity: 0 }),
  lamp: new THREE.MeshStandardMaterial({ color: 0xfff2c8, emissive: 0xffd27a, emissiveIntensity: 0, roughness: .4 }),
  red: new THREE.MeshStandardMaterial({ color: 0x661111, emissive: 0xff2a1a, emissiveIntensity: 0, roughness: .4 }),
}
// emissive materials that follow the night: [material, day intensity, night intensity]
export const NIGHT_MATS = [[MAT.glass, 0, .55], [MAT.lamp, .05, 2.2], [MAT.red, .4, 2.4]]

export function mesh(geo, mat = MAT.vc, { shadow = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat)
  m.castShadow = shadow; m.receiveShadow = receive
  return m
}

// a car park as two meshes: the faces that look up drawn with `mat` (polygon offset: over the road that runs into it), its
// sides and skirt without the offset, so the ground hides them where they reach under it (a big offset on a face seen
// edge-on pulls it through the ground in front)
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
  if (up.length) g.add(mesh(pick(up), mat, opts))
  if (rest.length) g.add(mesh(pick(rest), side, opts))
  return g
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
  const m = new THREE.Mesh(opts.double ? twoSided(w, h) : new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: .6 }))
  m.castShadow = !!opts.shadow
  return m
}

// place an object on the ground at map coords, facing angle a (radians, around y)
export function place(obj, L, x, z, a = 0, dy = 0) {
  obj.position.set(x, L.height(x, z) + dy, z)
  obj.rotation.y = a
  return obj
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
