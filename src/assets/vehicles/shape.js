// A shape imported from a modelling tool (scripts/model-import.js): its corners (v: x, y, z, …) and triangles (f), as
// a geometry for part(…), flat-shaded. A new geometry every call (part(…) places the one it is given).
import * as THREE from 'three'

export function shape({ v, f }) {
  const pos = new Float32Array(f.length * 3)
  for (let i = 0; i < f.length; i++) { const k = f[i] * 3; pos[i * 3] = v[k]; pos[i * 3 + 1] = v[k + 1]; pos[i * 3 + 2] = v[k + 2] }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.computeVertexNormals()
  return g
}
