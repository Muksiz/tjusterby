// Headless tests for the road cars' tours on the main map (src/world/traffic.js): car parks at a dead end hand out
// their bays, and a car park with every bay taken is not driven to. Run with `bun test`.
import { describe, expect, test, afterAll } from 'bun:test'
import { KUNGS_LOT } from '../src/world/land.js'
import { traffic } from '../src/world/traffic.js'
import { rng } from '../src/world/geo.js'
import { mainMap, restoreMap } from '../scripts/lib/mainmap.js'

afterAll(restoreMap)
const L = mainMap().L
// Kungsporten's car park as the map lays it (lots.js parksOn: the lot on the road it is at the end of)
const KUNGS = L.map.parks.find(p => p.name === KUNGS_LOT.name)
// tours from the far end of Kungsporten's way in, heading out, and whether any parks there
const kungsTours = (taken, n = 200) => {
  const T = traffic(L.net, new Set(), L.map.parks, taken), r = rng(7), R = L.net.graph.roads[KUNGS.road]
  const out = []
  for (let i = 0; i < n; i++) { const P = T.from(KUNGS.road, R.len - 2, -1, r); if (P) out.push(P) }
  return out
}

describe('car parks', () => {
  test('Kungsporten has every bay but the meetups\' for the road cars and the staff', () => {
    expect(KUNGS_LOT.free.length + KUNGS_LOT.staff.length).toBe(KUNGS_LOT.rows[0][1] + KUNGS_LOT.rows[1][1] - KUNGS_LOT.meet.length)
    // (the staff's bays are theirs: no shopper is sent to one)
    for (const k of KUNGS_LOT.staff) expect(KUNGS_LOT.free).not.toContain(k)
    for (const k of [...KUNGS_LOT.free, ...KUNGS_LOT.staff]) {
      const pl = KUNGS_LOT.plan(k)
      // it backs out no further west than the paving
      for (const [x] of pl.back) expect(x).toBeGreaterThanOrEqual(KUNGS_LOT.WEST)
      // and its way in runs west, never back east
      for (let i = 1; i < pl.inn.length; i++) expect(pl.inn[i][0]).toBeLessThanOrEqual(pl.inn[i - 1][0])
    }
  })

  test('with free bays, some tours come back to park', () => {
    const tours = kungsTours(() => new Map())
    expect(tours.some(P => P.park?.lot === KUNGS)).toBe(true)
  })

  test('a commuter drives in to its staff bay, stays its time and leaves the board', () => {
    const T = traffic(L.net, new Set(), L.map.parks), r = rng(3)
    for (const bay of KUNGS_LOT.staff) {
      const P = T.toLot(KUNGS, bay, 300, r)
      expect(P).not.toBeNull()
      expect(P.edgeIn).toBe(true)
      expect(P.park).toMatchObject({ lot: KUNGS, bay, T: 300 })
      // home: off the board (until the map has yards)
      expect(P.edgeOut).toBe(true)
    }
  })

  test('shoppers are never sent to a staff bay', () => {
    const tours = kungsTours(() => new Map(), 400)
    const bays = tours.filter(P => P.park?.lot === KUNGS).map(P => P.park.bay)
    expect(bays.length).toBeGreaterThan(0)
    for (const b of bays) expect(KUNGS_LOT.staff).not.toContain(b)
  })

  test('with every bay taken, no tour drives in to wait for one', () => {
    const full = new Map(KUNGS_LOT.free.map(b => [b, 1]))
    const tours = kungsTours(lot => lot === KUNGS ? full : new Map())
    expect(tours.length).toBeGreaterThan(0)
    expect(tours.some(P => P.park?.lot === KUNGS)).toBe(false)
  })
})
