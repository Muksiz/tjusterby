// The kit's plain arrays (world/oil/oilkit.js Buf) and the game's own models made into what the refinery's materials draw:
// position, nrm, col (colour and gloss) and aux (glow, rust, room).
import * as THREE from 'three/webgpu'
import { MAT } from '../../world/kit.js'

export function bufGeometry(b) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(b.pos.slice(0, b.n * 3), 3))
  g.setAttribute('nrm', new THREE.BufferAttribute(b.nrm.slice(0, b.n * 4), 4, true))
  g.setAttribute('col', new THREE.BufferAttribute(b.col.slice(0, b.n * 4), 4, true))
  g.setAttribute('aux', new THREE.BufferAttribute(b.aux.slice(0, b.n * 4), 4, true))
  g.setIndex(new THREE.BufferAttribute(b.n < 65536 ? Uint16Array.from(b.idx.subarray(0, b.m)) : b.idx.slice(0, b.m), 1))
  g.computeBoundingSphere()
  return g
}
// the soft patches of a piece (oilkit.js soft, fade), or null where it has none
export function softGeometry(softs) {
  if (!softs?.length) return null
  const P = [], A = [], K = [], I = []
  for (const s of softs) {
    const o = P.length / 3, grad = s.r < 0
    s.at.forEach((c, i) => { P.push(...c); const x = i === 1 || i === 2 ? 1 : -1, y = i > 1 ? 1 : -1; if (grad) A.push(0, y > 0 ? 1 : 0, 1, 1); else A.push(x * s.w / 2, y * s.d / 2, s.w / 2, s.d / 2); K.push(s.k, s.r, s.light) })
    I.push(o, o + 1, o + 2, o, o + 2, o + 3)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('at', new THREE.BufferAttribute(new Float32Array(A), 4)); g.setAttribute('how', new THREE.BufferAttribute(new Float32Array(K), 3))
  g.setIndex(I); g.computeBoundingSphere()
  return g
}
// (srgb 0..1 of a linear colour)
const srgb = v => 255 * Math.sqrt(Math.max(0, Math.min(1, v)))
const LOOK = new Map([[MAT.lamp, [1, .93, .8, 1]], [MAT.ledLamp, [.9, .96, 1, 1]], [MAT.red, [1, .06, .03, .62]], [MAT.drl, [.9, .96, 1, .7]], [MAT.glass, [.03, .04, .05, 0]]])
// a model of the game's (a group, its colours in its vertices) as one mesh's geometry. skip: what to leave out
export function bakeModel(root, { gloss = .5, skip = () => false, rust = 0 } = {}) {
  root.updateMatrixWorld(true)
  const inv = root.matrixWorld.clone().invert(), M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3(), pos = [], nrm = [], col = [], aux = [], idx = []
  const walk = o => {
    if (o.visible === false || skip(o)) return
    const m = Array.isArray(o.material) ? o.material[0] : o.material
    if (o.isMesh && m && m.visible !== false && m.colorWrite !== false && o.geometry.attributes.position) {
      const g = o.geometry, P = g.attributes.position, Q = g.attributes.normal, C = g.attributes.color, base = pos.length / 3, look = LOOK.get(m)
      M.multiplyMatrices(inv, o.matrixWorld); N.getNormalMatrix(M)
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(M); pos.push(v.x, v.y, v.z)
        if (Q) v.fromBufferAttribute(Q, i).applyMatrix3(N).normalize(); else v.set(0, 1, 0)
        nrm.push(v.x * 127, v.y * 127, v.z * 127, 0)
        if (look) { col.push(srgb(look[0]), srgb(look[1]), srgb(look[2]), 200); aux.push(look[3] * 255, 0, 0, 255) } else { const c = m.color; col.push(srgb((C ? C.getX(i) : 1) * (c?.r ?? 1)), srgb((C ? C.getY(i) : 1) * (c?.g ?? 1)), srgb((C ? C.getZ(i) : 1) * (c?.b ?? 1)), gloss * 255); aux.push(0, rust * 255, 0, 255) }
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i)); else for (let i = 0; i < P.count; i++) idx.push(base + i)
    }
    for (const c of o.children) walk(c)
  }
  walk(root)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('nrm', new THREE.BufferAttribute(new Int8Array(nrm), 4, true)); g.setAttribute('col', new THREE.BufferAttribute(new Uint8Array(col), 4, true)); g.setAttribute('aux', new THREE.BufferAttribute(new Uint8Array(aux), 4, true))
  g.setIndex(pos.length / 3 < 65536 ? new THREE.BufferAttribute(new Uint16Array(idx), 1) : new THREE.BufferAttribute(new Uint32Array(idx), 1)); g.computeBoundingSphere()
  return g
}
// geometries (baked, or any on one set of corners) with the colour `from` changed to `to` (hex): the corners are shared, only the
// colours are new
export function repainted(geos, from, to) {
  const bytes = hex => { const c = new THREE.Color(hex); return [c.r, c.g, c.b].map(v => srgb(v) | 0) }, [r, g, b] = bytes(from), into = bytes(to), done = new Map()
  return geos.map(geo => {
    const old = geo.attributes.col
    if (!done.has(old)) {
      const a = old.array.slice()
      for (let i = 0; i < a.length; i += 4) if (a[i] === r && a[i + 1] === g && a[i + 2] === b) a.set(into, i)
      done.set(old, new THREE.BufferAttribute(a, old.itemSize, old.normalized))
    }
    const out = new THREE.BufferGeometry()
    for (const k in geo.attributes) out.setAttribute(k, k === 'col' ? done.get(old) : geo.attributes[k])
    out.setIndex(geo.index); out.boundingSphere = geo.boundingSphere
    return out
  })
}
// a quad (or any small shape) drawn many times: attrs { name: [array, size] }
export function many(shape, count, attrs, sphere = null) {
  const g = new THREE.InstancedBufferGeometry()
  g.index = shape.index
  for (const k in shape.attributes) g.setAttribute(k, shape.attributes[k])
  for (const k in attrs) g.setAttribute(k, new THREE.InstancedBufferAttribute(attrs[k][0], attrs[k][1]))
  g.instanceCount = count
  g.boundingSphere = sphere ?? new THREE.Sphere(new THREE.Vector3(), Infinity)
  return g
}
