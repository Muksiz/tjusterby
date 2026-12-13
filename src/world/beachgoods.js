// What is on the beaches: where each thing lies. No DOM or three.js (assets/nature/beach.js draws them).
import { rng } from './geo.js'

// beaches: the map's [{ x, z, a, half, depth }] (a: the way to the sea); water(x, z). Returns, a beach: { hut: [x, z],
// goods: [{ kind: 'parasol' | 'towel' | 'bather' | 'ball', x, z, a, c }] } (c: which colour). The hut stands at the
// back of the sand; the rest is spread over it, dry and apart from each other
export function beachGoods(beaches, water, seed = 9) {
  const r = rng(seed)
  return beaches.map(b => {
    const c = Math.cos(b.a), s = Math.sin(b.a)
    // u along the shore, v inland
    const at = (u, v) => [b.x - c * v - s * u, b.z - s * v + c * u]
    const goods = []
    const place = kind => {
      for (let i = 0; i < 40; i++) {
        const [x, z] = at(r.range(-.75, .75) * b.half, r.range(2.5, b.depth - 1.5))
        if (water(x, z) || water(x + c * 1.5, z + s * 1.5) || goods.some(g => Math.hypot(g.x - x, g.z - z) < 2.4)) continue
        goods.push({ kind, x, z, a: b.a + r.range(-.4, .4), c: Math.floor(r() * 6) })
        return
      }
    }
    const n = Math.round(b.half / 6)
    for (let i = 0; i < n; i++) { place('parasol'); place(i % 2 ? 'towel' : 'bather') }
    place('ball')
    return { hut: at(b.half * (r() < .5 ? -.45 : .45), b.depth - .5), goods }
  })
}
