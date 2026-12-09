// Headless tests for the road cars' tours (src/world/traffic.js): car parks at a dead end hand out their bays, and a
// car park with every bay taken is not driven to. Run with `bun test`.
import { describe, expect, test } from 'bun:test'
import { MAIN, buildLand, KUNGS_LOT } from '../src/world/land.js'
import { traffic } from '../src/world/traffic.js'
import { rng } from '../src/world/geo.js'

const L = buildLand(MAIN)
// tours from the far end of Kungsporten's way in (r14), heading out towards the roundabout, and whether any parks there
const kungsTours = (taken, n = 200) => {
  const T = traffic(L.net, new Set(), L.map.parks, taken), r = rng(7), R = L.net.graph.roads.r14
  const out = []
  for (let i = 0; i < n; i++) { const P = T.from('r14', R.len - 2, -1, r); if (P) out.push(P) }
  return out
}

describe('car parks', () => {
  test('Kungsporten has every bay but the meetups\' for the road cars', () => {
    expect(KUNGS_LOT.free.length).toBe(KUNGS_LOT.rows[0][1] + KUNGS_LOT.rows[1][1] - KUNGS_LOT.meet.length)
    for (const k of KUNGS_LOT.free) {
      const pl = KUNGS_LOT.plan(k)
      // it backs out no further west than the paving
      for (const [x] of pl.back) expect(x).toBeGreaterThanOrEqual(KUNGS_LOT.WEST)
      // and its way in runs west, never back east
      for (let i = 1; i < pl.inn.length; i++) expect(pl.inn[i][0]).toBeLessThanOrEqual(pl.inn[i - 1][0])
    }
  })

  test('with free bays, some tours come back to park', () => {
    const tours = kungsTours(() => new Map())
    expect(tours.some(P => P.park?.lot === KUNGS_LOT)).toBe(true)
  })

  test('with every bay taken, no tour drives in to wait for one', () => {
    const full = new Map(KUNGS_LOT.free.map(b => [b, 1]))
    const tours = kungsTours(lot => lot === KUNGS_LOT ? full : new Map())
    expect(tours.length).toBeGreaterThan(0)
    expect(tours.some(P => P.park?.lot === KUNGS_LOT)).toBe(false)
  })
})
