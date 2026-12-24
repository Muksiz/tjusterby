// A detailed model of the refinery's (geometry.js bakeModel) made cheap enough to be drawn as itself at any distance:
// corners that are alike are shared, and copies with ever fewer triangles are worked out from it, each with how far (in the
// model's units) it strays from the original. pickLevel takes the plainest one whose straying can't be seen from where one
// stands, so no switch shows. Used for Näste's tankers (tankers.js).
import * as THREE from 'three/webgpu'
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js'

const PARTS = ['nrm', 'col', 'aux']
// g with every corner that is the same in place, normal, colour and glow there once
export function weld(g) {
  const n = g.attributes.position.count, ix = g.index.array, P = new Uint32Array(g.attributes.position.array.buffer), A = PARTS.map(k => new Uint32Array(g.attributes[k].array.buffer))
  let size = 1; while (size < n * 2) size *= 2
  const table = new Int32Array(size).fill(-1), to = new Int32Array(n).fill(-1), from = [], idx = new Uint32Array(ix.length)
  const same = (a, b) => P[a * 3] === P[b * 3] && P[a * 3 + 1] === P[b * 3 + 1] && P[a * 3 + 2] === P[b * 3 + 2] && A.every(q => q[a] === q[b])
  for (let i = 0; i < ix.length; i++) {
    const v = ix[i]
    if (to[v] < 0) {
      let h = 0; for (const w of [P[v * 3], P[v * 3 + 1], P[v * 3 + 2], A[0][v], A[1][v], A[2][v]]) { h = Math.imul(h ^ w, 0x9e3779b1); h ^= h >>> 15 }
      h &= size - 1
      while (table[h] >= 0 && !same(from[table[h]], v)) h = (h + 1) & (size - 1)
      if (table[h] < 0) { table[h] = from.length; from.push(v) }
      to[v] = table[h]
    }
    idx[i] = to[v]
  }
  const out = new THREE.BufferGeometry()
  for (const [k, a] of Object.entries(g.attributes)) {
    const s = a.itemSize, arr = new a.array.constructor(from.length * s)
    from.forEach((v, i) => { for (let j = 0; j < s; j++) arr[i * s + j] = a.array[v * s + j] })
    out.setAttribute(k, new THREE.BufferAttribute(arr, s, a.normalized))
  }
  return indexed(out, idx)
}
function indexed(g, idx) {
  g.setIndex(new THREE.BufferAttribute(g.attributes.position.count < 65536 ? Uint16Array.from(idx) : idx, 1)); g.computeBoundingSphere()
  return g
}
// g (welded) and a plainer copy for each of `strays`, all on the same corners: [{ geo, stray }], the detailed one first.
// Only the detailed one where the browser has no WebAssembly
export async function levelsOf(g, strays) {
  const out = [{ geo: g, stray: 0 }]
  if (!MeshoptSimplifier.supported) return out
  await MeshoptSimplifier.ready
  const pos = g.attributes.position.array, n = pos.length / 3, look = new Float32Array(n * 7), { nrm, col, aux } = g.attributes
  for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) { look[i * 7 + j] = nrm.array[i * 4 + j] / 127; look[i * 7 + 3 + j] = col.array[i * 4 + j] / 255 } look[i * 7 + 6] = aux.array[i * 4] / 255 }
  let idx = Uint32Array.from(g.index.array), gone = 0
  for (const s of strays) {
    // (each made from the one before, which is quicker, so what they stray adds up)
    const [less, off] = MeshoptSimplifier.simplifyWithAttributes(idx, pos, 3, look, 7, [.3, .3, .3, 1, 1, 1, 1], null, 0, s - gone, ['ErrorAbsolute', 'Permissive', 'Prune'])
    const geo = new THREE.BufferGeometry(); for (const k in g.attributes) geo.setAttribute(k, g.attributes[k])
    idx = less; gone += off
    out.push({ geo: indexed(geo, idx), stray: gone })
  }
  return out
}
// two models' levels as one's, b moved x ahead: one thing to draw instead of two
export function joinLevels(a, b, x) {
  const base = a[0].geo, more = b[0].geo, n = base.attributes.position.count, all = new THREE.BufferGeometry()
  for (const [k, p] of Object.entries(base.attributes)) {
    const q = more.attributes[k], arr = new p.array.constructor(p.array.length + q.array.length)
    arr.set(p.array); arr.set(q.array, p.array.length)
    if (k === 'position') for (let i = p.array.length; i < arr.length; i += 3) arr[i] += x
    all.setAttribute(k, new THREE.BufferAttribute(arr, p.itemSize, p.normalized))
  }
  return a.map((l, i) => {
    const p = l.geo.index.array, q = b[i].geo.index.array, idx = new Uint32Array(p.length + q.length), geo = new THREE.BufferGeometry()
    idx.set(p); for (let j = 0; j < q.length; j++) idx[p.length + j] = q[j] + n
    for (const k in all.attributes) geo.setAttribute(k, all.attributes[k])
    return { geo: indexed(geo, idx), stray: Math.max(l.stray, b[i].stray) }
  })
}
// which of the levels to draw d metres off. scale: metres a unit of the model; seen: the least one can see a metre off
export function pickLevel(levels, d, scale, seen) {
  let i = levels.length - 1
  while (i > 0 && levels[i].stray * scale > d * seen) i--
  return i
}
