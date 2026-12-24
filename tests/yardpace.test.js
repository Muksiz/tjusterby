// The dump trucks coming into a yard, a tip or a building site: slowed for the yard or the track, the end of their
// trip and the bends by the slowest of these, not by all of them multiplied (vehicles.js slowK), which had them crawl
// in at a tenth of their pace
import '../scripts/lib/canvas-stub.js'
import { describe, test, expect, beforeAll, afterAll } from 'bun:test'
import { mainBoard, restoreMap } from '../scripts/lib/mainmap.js'
import { VEHICLE_MAX } from '../src/world/speeds.js'

describe('into the yard', () => {
  let B, D, rnd
  // (seeded: where on their ways the dump trucks start is random, and a few slow starts tipped the average either way)
  beforeAll(() => {
    let seed = 3; rnd = Math.random; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    B = mainBoard(); D = B.vehicles.dumpers
  })
  afterAll(() => { Math.random = rnd; D.set(0); restoreMap() })
  test('the last stretch of a trip, on the move: over a quarter of their pace on average', () => {
    D.set(6)
    const last = new Map(), seen = []
    for (let t = 0; t < 300; t += .1) {
      B.vehicles.update(t, .1, false, 0)
      for (const v of D.list) {
        const p = last.get(v)
        if (p && p.P === v.P && !v.tn && !(v.wait > 0)) {
          const ends = Math.min(v.s, v.P.len - v.s), sp = Math.abs(v.s - p.s) / .1
          if (ends < 40 && sp > .3) seen.push(sp)
        }
        last.set(v, { P: v.P, s: v.s })
      }
    }
    const avg = seen.reduce((a, b) => a + b, 0) / seen.length, top = VEHICLE_MAX.dumper / 3.6
    expect(seen.length).toBeGreaterThan(100)
    expect(avg / top).toBeGreaterThan(THRESH)
  }, 60000)
})
// (multiplied: .15 of their pace; the slowest: about a third)
const THRESH = .25
