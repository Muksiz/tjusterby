// The nearest point on a line and where lines cross (roadgraph.js nearestOn and farFrom, ways.js nearOn, geo.js crossings), which
// take short cuts as the map's build calls them so often: exactly what trying every piece in full gives.
import { describe, expect, test } from 'bun:test'
import { farFrom, nearestOn } from '../src/world/roadgraph.js'
import { nearOn } from '../src/world/ways.js'
import { clamp, crossings, rng } from '../src/world/geo.js'

const r = rng(7)
// (some points twice, and some on whole numbers, so there are ties, pieces of no length and shared points)
const line = n => {
  const P = [[r() * 60, r() * 60]]
  while (P.length < n) { const [x, z] = P.at(-1), q = r(); P.push(q < .1 ? [x, z] : q < .3 ? [Math.round(x) + 5, Math.round(z)] : [x + (r() - .5) * 20, z + (r() - .5) * 20]) }
  return P
}

// (+ 0: never a zero with a minus sign)
function slowNearest(P, p) {
  let best = null, s = 0
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz, l = Math.sqrt(l2)
    const u = l2 ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2, 0, 1) + 0 : 0, q = [a[0] + dx * u, a[1] + dz * u], d = Math.hypot(p[0] - q[0], p[1] - q[1])
    if (!best || d < best.d) best = { q, i, u, d, s: s + l * u }
    s += l
  }
  return best
}
function slowCrossings(A, B) {
  const out = []
  for (let i = 1; i < A.length; i++) for (let j = 1; j < B.length; j++) {
    const [ax, az] = A[i - 1], [bx, bz] = A[i], [cx, cz] = B[j - 1], [dx, dz] = B[j]
    const den = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx)
    if (!den) continue
    const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / den, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / den
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) out.push([ax + t * (bx - ax), az + t * (bz - az)])
  }
  return out
}

describe('short cuts that change nothing', () => {
  test('the nearest point on a line, off it, at its points and on it', () => {
    for (let k = 0; k < 400; k++) {
      const P = line(2 + Math.floor(r() * 30)), on = P[Math.floor(r() * P.length)]
      for (const p of [[r() * 80 - 10, r() * 80 - 10], on]) {
        const want = slowNearest(P, p)
        expect(nearestOn(P, p)).toEqual(want)
        const s = [0]; for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
        const got = nearOn({ line: P, s }, ...p)
        expect(got.p).toEqual(want.q); expect(got.d).toBe(want.d); expect(got.s).toBeCloseTo(want.s, 9)
      }
    }
    expect(nearestOn([[3, 4]], [0, 0])).toEqual({ q: [3, 4], i: 0, u: 0, d: 5, s: 0 })
  })
  test('a line said to be far from a point is, and most of those far off are said to be', () => {
    let far = 0, told = 0
    for (let k = 0; k < 2000; k++) {
      const P = line(2 + Math.floor(r() * 30)), p = [r() * 200 - 70, r() * 200 - 70], by = r() * 20, d = nearestOn(P, p).d
      if (d >= by) far++
      if (farFrom(P, p, by)) { told++; expect(d).toBeGreaterThanOrEqual(by) }
    }
    expect(told).toBeGreaterThan(far * .8)
  })
  test('where two lines cross, near each other, touching or far apart', () => {
    let found = 0
    for (let k = 0; k < 400; k++) {
      const A = line(20), B = k % 4 ? line(20) : line(20).map(([x, z]) => [x + 500, z])
      if (k % 3 === 0) B[5] = [...A[7]]
      const want = slowCrossings(A, B)
      expect(crossings(A, B)).toEqual(want)
      found += want.length
    }
    expect(found).toBeGreaterThan(100)
  })
})
