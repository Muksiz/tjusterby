// The plants on the tractors' fields (world/crops.js), one clump each: wheat and barley with their ears, rape in flower,
// low bushes of potatoes and hay. Bare triangles from the ground up, every face both ways round and all normals up, so
// they are lit as the ground they stand on; darker towards the root.
import * as THREE from 'three/webgpu'

const LOOK = {
  wheat: { stems: 5, height: 1.35, width: .2, spread: .42, lean: .1, stem: 0xd9a93c, top: 0xe8b84a, ear: [.56, .1] },
  barley: { stems: 5, height: 1.1, width: .2, spread: .42, lean: .22, stem: 0xcfc478, top: 0xe6dc9c, ear: [.5, .085] },
  rape: { stems: 5, height: 1.25, width: .2, spread: .46, lean: .14, stem: 0x6f9a3a, top: 0xf6dc1e, ear: [.42, .22] },
  potato: { stems: 7, height: .62, width: .5, spread: .3, lean: .75, stem: 0x3f7a34, top: 0x5c9a45 },
  hay: { stems: 7, height: .95, width: .2, spread: .46, lean: .35, stem: 0x5f9a35, top: 0x9cc552 },
}
export function cropGeometry(kind) {
  const L = LOOK[kind], pos = [], col = [], idx = [], stem = new THREE.Color(L.stem), top = new THREE.Color(L.top)
  const vert = (x, y, z, c, k = 1) => { pos.push(x, y, z); col.push(c.r * k, c.g * k, c.b * k); return pos.length / 3 - 1 }
  const tri = (a, b, c) => idx.push(a, b, c, a, c, b)
  for (let i = 0; i < L.stems; i++) {
    const a = 1 + i * 2.4, d = L.spread * Math.sqrt((i + .5) / L.stems), cx = Math.cos(a), cz = Math.sin(a)
    const h = L.height * (.75 + .25 * ((i * 3 % L.stems) / L.stems)), x = cx * d, z = cz * d, tx = x + cx * L.lean * h, tz = z + cz * L.lean * h
    const wx = -cz * L.width / 2, wz = cx * L.width / 2
    tri(vert(x - wx, 0, z - wz, stem, .55), vert(x + wx, 0, z + wz, stem, .55), vert(tx, h, tz, L.ear ? stem : top))
    if (!L.ear) continue
    // (the ear or the flowers: a diamond round the stem's top)
    const [eh, ew] = L.ear, low = vert(tx, h - eh / 2, tz, top, .85), up = vert(tx, h + eh / 2, tz, top, 1.05)
    const l = vert(tx + cz * ew, h, tz - cx * ew, top), r = vert(tx - cz * ew, h, tz + cx * ew, top)
    tri(low, r, up)
    tri(low, up, l)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => +(i % 3 === 1)), 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.setIndex(idx)
  return g
}
