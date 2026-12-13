// A few canoes on the smaller inland waters on summer days. No DOM or three.js: where they go and how they move; the
// canoe and its paddlers are assets/people/canoe.js.
import { rng } from './geo.js'

export const CANOES = 9
// WIDE: a water this far to the shore on average is a big one, left alone; APART: between two canoes; CLEAR: from the
// middle of a canoe to the shore (it is 3.6 long)
const WIDE = 40, APART = 150, CLEAR = 2.2, SPEED = .9
const DIRS = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)])

// water(x, z), waterY(x, z): the board's (a lake's or river's level, 0 for the sea's); free(x, z): nothing else there.
// Returns [{ cx, cz, rx, rz, rot, w, ph, two }]: each goes round a long loop of its own, the same every time
export function planCanoes(rect, { water, waterY, free = () => true }, { count = CANOES, seed = 31 } = {}) {
  const r = rng(seed), out = []
  const inland = (x, z) => water(x, z) && waterY(x, z) > 0
  const clear = (x, z) => inland(x, z) && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([u, v]) => inland(x + u * CLEAR, z + v * CLEAR))
  const reach = (x, z, [u, v]) => {
    let d = 4
    while (d < WIDE * 2 && inland(x + u * d, z + v * d)) d += 4
    return d
  }
  for (let i = 0; i < 400000 && out.length < count; i++) {
    const cx = r.range(rect.x0 + 10, rect.x1 - 10), cz = r.range(rect.z0 + 10, rect.z1 - 10)
    if (!inland(cx, cz) || out.some(c => Math.hypot(c.cx - cx, c.cz - cz) < APART)) continue
    if (DIRS.reduce((sum, d) => sum + reach(cx, cz, d), 0) / DIRS.length > WIDE) continue
    const level = waterY(cx, cz), rx = r.range(4, 12), rz = r.range(.8, 4), rot = r() * Math.PI
    const loop = { cx, cz, rx, rz, rot }
    let ok = true
    for (let a = 0; ok && a < Math.PI * 2; a += .2) {
      const [x, z] = canoeAt(loop, a)
      ok = clear(x, z) && free(x, z) && Math.abs(waterY(x, z) - level) < .4
    }
    if (ok) out.push({ ...loop, w: SPEED / ((rx + rz) / 2) * (r() < .5 ? -1 : 1), ph: r() * 6, two: r() < .5 })
  }
  return out
}

// where a canoe is at angle a of its loop, and which way the loop runs there: [x, z, dx, dz]
export function canoeAt({ cx, cz, rx, rz, rot }, a) {
  const c = Math.cos(rot), s = Math.sin(rot), u = Math.cos(a) * rx, v = Math.sin(a) * rz
  const du = -Math.sin(a) * rx, dv = Math.cos(a) * rz
  return [cx + u * c - v * s, cz + u * s + v * c, du * c - dv * s, du * s + dv * c]
}
