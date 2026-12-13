// The traffic's shortcuts for speed give the same answers as the long way: Path.fill (a car's look ahead, a point
// every unit) as Path.at point by point.
import { test, expect, describe } from 'bun:test'
import { Path } from '../src/world/geo.js'

describe('Path.fill', () => {
  // (a bend, a point twice over: a segment of no length, and a long straight)
  const P = new Path([[0, 0], [3, 0], [5, 1], [5, 1], [6, 4], [6, 30]], (x, z) => x * .5 + z * .1)
  test('every point as at gives it, from before the start to past the end', () => {
    for (const s0 of [-3, 0, .3, 2.9, 3, 4.5, 20, P.len - 2, P.len + 1]) {
      const out = new Float32Array(42 * 3)
      P.fill(s0, 41, out)
      for (let k = 0; k <= 41; k++) {
        const q = P.at(s0 + k)
        expect([out[k * 3], out[k * 3 + 1], out[k * 3 + 2]]).toEqual([q[0], q[1], q[2]].map(v => Math.fround(v)))
      }
    }
  })
})

// Path.index remembers the last index found and tries it and its neighbours first (Path.dir walks from one end of its
// window to the other): the same answers as the binary search alone, and so the same points and directions, whatever
// order the lookups come in.
describe('Path lookups with a hint', () => {
  // (the binary search alone, and at, dir and side as they were before the hint)
  const index0 = (P, s) => { let lo = 0, hi = P.n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P.s[m] <= s) lo = m; else hi = m } return lo }
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v
  const at0 = (P, s) => {
    s = clamp(s, 0, P.len)
    const i = index0(P, s), j = Math.min(i + 1, P.n - 1), d = P.s[j] - P.s[i], t = d > 0 ? (s - P.s[i]) / d : 0
    return [lerp(P.x[i], P.x[j], t), lerp(P.y[i], P.y[j], t), lerp(P.z[i], P.z[j], t)]
  }
  const dir0 = (P, s, w) => { const a = at0(P, s - w), b = at0(P, s + w), dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l] }
  const side0 = (P, s, off) => { const p = at0(P, s), d = dir0(P, s, 3); p[0] += -d[1] * off; p[2] += d[0] * off; return p }
  // (seeded: the same lookups every run)
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const paths = [
    new Path([[0, 0], [3, 0], [5, 1], [5, 1], [6, 4], [6, 30]], (x, z) => x * .5 + z * .1),
    // (one segment, one point, points close together and far apart, a point three times over)
    new Path([[0, 0], [10, 0]], null),
    new Path([[2, 2]], null),
    new Path(Array.from({ length: 300 }, (_, i) => [i * (i % 7 ? .3 : 4), Math.sin(i) * 2]), (x, z) => x - z),
    new Path([[0, 0], [1, 0], [1, 0], [1, 0], [2, 0], [2, 5]], null),
  ]

  test('index: as the binary search, for lookups near each other, far apart, out of order, off either end', () => {
    for (const P of paths) for (let k = 0; k < 4000; k++) {
      const s = k % 3 ? (P.hint < P.n ? P.s[P.hint] : 0) + (rnd() - .5) * 6 : (rnd() * 1.2 - .1) * P.len
      // (now and then right on a point: the ties)
      const q = k % 11 === 0 ? P.s[Math.floor(rnd() * P.n)] : s
      expect(P.index(q)).toBe(index0(P, q))
    }
  })

  test('at, dir and side: as before, value for value', () => {
    for (const P of paths) for (let k = 0; k < 3000; k++) {
      const s = (rnd() * 1.2 - .1) * P.len, w = [1.2, 1.5, 2, 3][k % 4]
      expect(P.at(s)).toEqual(at0(P, s))
      expect(P.dir(s, w)).toEqual(dir0(P, s, w))
      for (const off of [0, 1.75, -3.5]) expect(P.side(s, off)).toEqual(side0(P, s, off))
    }
  })
})
