// A heap of loose stuff (gravel, sand, crushed stone): r round and h high, its sides hollowed a little and uneven, its foot
// `sink` below the ground. Flat-shaded (MAT.vcFlat). At t of the way out from its top it is h * (1 - t) ** 1.12 high.
import * as THREE from 'three/webgpu'
import { rng } from '../../world/geo.js'

export function heapGeo(r, h, { seed = 1, long = 1, n = 18, sink = .6 } = {}) {
  const R = rng(seed * 97 + 5), rings = 6, pos = [], idx = [], at = (i, k) => i === 0 ? 0 : 1 + (i - 1) * n + (k % n)
  const wob = Array.from({ length: n }, () => R.range(.86, 1.1))
  pos.push(R.range(-.06, .06) * r, h, R.range(-.06, .06) * r)
  for (let i = 1; i <= rings; i++) for (let k = 0; k < n; k++) {
    const t = i / rings, a = (k + (i % 2) * .5) / n * Math.PI * 2, q = r * t * (1 + (wob[k] - 1) * t) * R.range(.97, 1.03)
    pos.push(Math.cos(a) * q * long, i === rings ? -sink : h * (1 - t) ** 1.12 * R.range(.92, 1.06), Math.sin(a) * q)
  }
  for (let k = 0; k < n; k++) { idx.push(0, at(1, k + 1), at(1, k)); for (let i = 1; i < rings; i++) { const a = at(i, k), b = at(i, k + 1), c = at(i + 1, k), d = at(i + 1, k + 1); if (i % 2) idx.push(a, b, c, b, d, c); else idx.push(a, d, c, a, b, d) } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
  return g
}
