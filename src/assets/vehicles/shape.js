// A shape imported from a modelling tool (scripts/model-import.js): its corners (v: x, y, z, …) and triangles (f), as
// a geometry for part(…), flat-shaded. A new geometry every call (part(…) places the one it is given).
import * as THREE from 'three/webgpu'

export function shape({ v, f }) {
  const pos = new Float32Array(f.length * 3)
  for (let i = 0; i < f.length; i++) { const k = f[i] * 3; pos[i * 3] = v[k]; pos[i * 3 + 1] = v[k + 1]; pos[i * 3 + 2] = v[k + 2] }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.computeVertexNormals()
  return g
}

// a non-indexed geometry's triangles sorted into groups by key(centre of the triangle: x, y, z): { key: geometry }
export function splitTris(g, key) {
  const p = g.attributes.position, by = {}
  for (let t = 0; t < p.count / 3; t++) {
    const c = [0, 1, 2].map(a => (p.array[t * 9 + a] + p.array[t * 9 + 3 + a] + p.array[t * 9 + 6 + a]) / 3)
    ;(by[key(...c)] ??= []).push(t)
  }
  const out = {}
  for (const [k, ts] of Object.entries(by)) {
    const r = new THREE.BufferGeometry()
    for (const [name, a] of Object.entries(g.attributes)) {
      const n = 3 * a.itemSize, arr = new a.array.constructor(ts.length * n)
      ts.forEach((t, i) => arr.set(a.array.subarray(t * n, (t + 1) * n), i * n))
      r.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize, a.normalized))
    }
    out[k] = r
  }
  return out
}
