// Kinks too tight for a road's width eased, and the small roads that ended there led on to it (src/world/roadkinks.js).
import '../scripts/lib/canvas-stub.js'
import { test, expect, describe, afterAll } from 'bun:test'
import { easeKinks, easeLine, followRoads, kinks } from '../src/world/roadkinks.js'
import { nearestOn } from '../src/world/roadgraph.js'
import { segShape } from '../src/world/roadgeom.js'
import { mainMap, restoreMap } from '../scripts/lib/mainmap.js'

// a line through corners, a point every 1.5 units, at height 2
const line = (...C) => C.slice(1).flatMap(([x, z], k) => {
  const [a, b] = C[k], n = Math.round(Math.hypot(x - a, z - b) / 1.5)
  return Array.from({ length: n }, (_, i) => [a + (x - a) * i / n, b + (z - b) * i / n, 2])
}).concat([[...C.at(-1), 2]])
const corner = () => line([0, 0], [60, 0], [60, 60]), HALF = 4

describe('a road\'s kinks', () => {
  test('a square corner is one, a straight road and a wide bend are not', () => {
    expect(kinks(corner(), HALF).length).toBeGreaterThan(0)
    expect(kinks(line([0, 0], [60, 0]), HALF)).toEqual([])
    const arc = Array.from({ length: 40 }, (_, i) => [20 * Math.cos(i / 25), 20 * Math.sin(i / 25), 0])
    expect(kinks(arc, HALF)).toEqual([])
    expect(easeLine(arc, HALF)).toBe(null)
  })
  test('eased: none left, the rest of the road and its heights as they were, what it was given untouched', () => {
    const was = corner(), P = easeLine(was, HALF)
    expect(was).toEqual(corner())
    expect(kinks(P, HALF)).toEqual([])
    expect(P.length).toBe(was.length)
    P.forEach((p, i) => { expect(p[2]).toBe(2); if (Math.hypot(was[i][0] - 60, was[i][1]) > 26) expect(p).toEqual(was[i]) })
    expect(Math.max(...P.map((p, i) => Math.hypot(p[0] - was[i][0], p[1] - was[i][1])))).toBeLessThan(6)
    // (and nothing to do the second time)
    expect(easeLine(P, HALF)).toBe(null)
  })
  test('the motorway, ramps and roads with a merge lane\'s rows are left alone; a dead end\'s hook is eased to its end', () => {
    const rows = corner(); rows[3][3] = [[0, 0, 0], [0, 0, 0]]
    const hook = line([0, 0], [60, 0], [60, 5])
    const N = { nodes: { a: { kind: 'plain' }, b: { kind: 'end' } }, segs: Object.fromEntries([['m', 'motorvag', corner()], ['r', 'ramp', corner()], ['w', 'vag', rows], ['h', 'vag', hook]].map(([id, type, pts]) => [id, { id, type, pts, a: 'a', b: 'b' }])) }
    const eased = easeKinks(N)
    expect(eased.map(e => e.was)).toEqual([hook])
    expect(kinks(N.segs.h.pts, HALF)).toEqual([])
    expect(N.segs.h.pts.at(-1)).toEqual(hook.at(-1))
    expect(N.segs.m.pts).toEqual(corner())
  })
  test('a lane that ended at the corner is led on to the road; one elsewhere, or ending on the inside, is not', () => {
    const was = corner(), pts = easeLine(was, HALF)
    const lanes = [{ pts: [[90, -20], [62, -2]] }, { pts: [[20, -4], [20, -40]] }, { pts: [[57, 3], [40, 20]] }, { pts: [[90, 90], [80, 80]] }]
    const before = structuredClone(lanes)
    expect(followRoads(lanes, [{ was, pts, half: HALF }])).toBe(1)
    expect(lanes[0].pts.slice(0, 2)).toEqual(before[0].pts)
    expect(nearestOn(pts, lanes[0].pts.at(-1)).d).toBeLessThan(1e-6)
    expect(lanes.slice(1)).toEqual(before.slice(1))
  })
})

describe('on the main map', () => {
  afterAll(restoreMap)
  test('no road\'s side line crosses itself in a bend', async () => {
    const { N, L } = await mainMap(), found = []
    const cross = (a, b, c, d) => { const r = (p, q, s) => (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]); return r(a, b, c) * r(a, b, d) < 0 && r(c, d, a) * r(c, d, b) < 0 }
    for (const s of Object.values(N.segs)) for (const e of [0, 1]) {
      const Q = segShape(N, s.id, L.net.shapes).S.map(p => [p.row[e][0], p.row[e][2]])
      for (let i = 1; i < Q.length; i++) for (let j = i + 2; j < Math.min(Q.length, i + 16); j++) if (cross(Q[i - 1], Q[i], Q[j - 1], Q[j])) found.push([s.street, ...Q[i].map(Math.round)])
    }
    expect(found).toEqual([])
  })
})
