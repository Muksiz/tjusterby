// Big vehicles meeting on a narrow road (signal.js bendWait, vehicles.js bendYield): on a bend too tight for two long
// bodies to pass (a gravel road's hairpin), one waits short of it while the other comes through, instead of the two
// driving through each other. And a gravel road is wide enough for two trucks to meet on the straight.
import { test, expect, describe } from 'bun:test'
import { Path } from '../src/world/geo.js'
import { bendsOf, bendWait } from '../src/world/signal.js'
import { TYPES } from '../src/world/roadgraph.js'
import { BOX, BIG_SIZE } from '../src/world/vehicles.js'

// 60 east along z = 0, a hairpin of radius r round to z = 2r, and 60 back west
function hairpin(r = 10) {
  const pts = []
  for (let x = 0; x <= 60; x += 1.5) pts.push([x, 0])
  for (let a = 0; a <= Math.PI; a += .08) pts.push([60 + Math.sin(a) * r, r - Math.cos(a) * r])
  for (let x = 60; x >= 0; x -= 1.5) pts.push([x, 2 * r])
  return new Path(pts, null)
}
const P = hairpin(), [[b0, b1]] = bendsOf(P)
// a mover at s along P, heading dir (1: the way P runs), its lane off the middle line to its right
const at = (s, dir, o = {}) => { const q = P.at(s), t = P.dir(s, 3); return { x: q[0] - t[1] * dir * 1.25, z: q[2] + t[0] * dir * 1.25, hx: t[0] * dir, hz: t[1] * dir, half: 4.9, hw: 1.12, ref: { ...o } } }
const rank = v => v.r ?? 0

describe('big vehicles at a tight bend', () => {
  test('the hairpin is a tight bend; a straight and a wide curve are not', () => {
    expect(bendsOf(P).length).toBe(1)
    expect(b0).toBeGreaterThan(50); expect(b0).toBeLessThan(65)
    expect(b1 - b0).toBeGreaterThan(30)
    expect(bendsOf(new Path([[0, 0], [100, 0]], null))).toEqual([])
    const wide = []
    for (let a = 0; a <= 1.2; a += .02) wide.push([Math.sin(a) * 80, 80 - Math.cos(a) * 80])
    expect(bendsOf(new Path(wide, null))).toEqual([])
  })
  test('it waits short of the bend while one comes the other way through it', () => {
    const me = { r: 1 }, s = b0 - 4.9 - 10
    const w = bendWait(P, s, 1, 4.9, [at((b0 + b1) / 2, -1)], me, rank)
    expect(w).not.toBeNull()
    expect(w.d).toBeCloseTo(10, 0)
    // (not for one going its own way, nor for a car)
    expect(bendWait(P, s, 1, 4.9, [at((b0 + b1) / 2, 1)], me, rank)).toBeNull()
    expect(bendWait(P, s, 1, 4.9, [{ ...at((b0 + b1) / 2, -1), hw: .8 }], me, rank)).toBeNull()
    // (nor while still far off, nor once in it itself)
    expect(bendWait(P, b0 - 40, 1, 4.9, [at((b0 + b1) / 2, -1)], me, rank)).toBeNull()
    expect(bendWait(P, b0 + 8, 1, 4.9, [at((b0 + b1) / 2, -1)], me, rank)).toBeNull()
  })
  test('the nearer of two coming up to it from either side goes first', () => {
    const me = { r: 1 }
    expect(bendWait(P, b0 - 4.9 - 12, 1, 4.9, [at(b1 + 4.9 + 4, -1)], me, rank)).not.toBeNull()
    expect(bendWait(P, b0 - 4.9 - 4, 1, 4.9, [at(b1 + 4.9 + 12, -1)], me, rank)).toBeNull()
    // (one behind it on this side, in the other lane, is no matter)
    expect(bendWait(P, b0 - 4.9 - 4, 1, 4.9, [at(b0 - 30, -1)], me, rank)).toBeNull()
  })
  test('never two waiting for each other', () => {
    const me = { r: 1 }, s = b0 - 4.9 - 6
    // (one in the bend that waits itself: the one ranked first goes)
    expect(bendWait(P, s, 1, 4.9, [at(b1 - 2, -1, { why: 'bend', r: 2 })], me, rank)).toBeNull()
    expect(bendWait(P, s, 1, 4.9, [at(b1 - 2, -1, { why: 'bend', r: 0 })], me, rank)).not.toBeNull()
    // (one standing in it that is held up, down the line, by this one)
    const m = at((b0 + b1) / 2, -1)
    m.ref.heldBy = { heldBy: me }
    expect(bendWait(P, s, 1, 4.9, [m], me, rank)).toBeNull()
  })
  test('a gravel road is wide enough for two trucks to meet on the straight', () => {
    const truck = BOX.lastbil[1] * BIG_SIZE
    expect(TYPES.grus.lane).toBeGreaterThanOrEqual(truck)
    expect(TYPES.grus.w / 2).toBeGreaterThanOrEqual(TYPES.grus.lane + truck - .2)
  })
})
