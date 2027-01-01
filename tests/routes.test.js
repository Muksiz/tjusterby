// The fleets' routes on the main map (fleet.js, buses.js, through infra.js routeKit): on the roads they keep to the
// same lane as the cars, through the junctions too, and the bus station takes two buses at a time
import { LINES } from '../src/world/buses.js'
import '../scripts/lib/canvas-stub.js'
import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import { mainMap, mainRoutes, restoreMap } from '../scripts/lib/mainmap.js'

let R, paths
beforeAll(() => {
  R = mainMap().L.net.graph.roads
  const r = mainRoutes()
  paths = [r.lastbil, r.lastbilHem, r.buss, r.bussHem, r.coffee, ...Object.values(r.dumpers ?? {})].flat().filter(p => p?.n)
})
afterAll(restoreMap)

describe('fleet routes', () => {
  test('on the roads, the fleets drive the same lane as the cars, leaving it only at their own places', () => {
    // (their own places: a bus stop's bay, the bus station, Snigel's forecourt, a car park's way in, a ramp's merge)
    let on = 0, all = 0
    for (const P of paths) for (let i = 0; i < P.n; i++) {
      const r = R[P.ids[i]]
      if (r?.kind !== 'road') continue
      all++
      if (Math.abs(Math.abs(P.lane[i]) - r.lane) < .05) on++
    }
    expect(all).toBeGreaterThan(5000)
    expect(on / all).toBeGreaterThan(.95)
  })

  test("round a junction's corner short of a hairpin, the lane stays close to the road's", () => {
    let worst = Infinity, turns = 0
    for (const P of paths) for (let i = 1; i < P.n - 1; i++) {
      if (P.ids[i - 1] === P.ids[i] || R[P.ids[i - 1]]?.kind !== 'road' || R[P.ids[i]]?.kind !== 'road') continue
      // (the turn there: the way in over the 8 units before the join against the way out over the 8 after)
      const back = P.s[i] - 8, on = P.s[i] + 8
      if (back < 0 || on > P.len) continue
      const a = P.dir(back, 2, [0, 0]), b = P.dir(on, 2, [0, 0]), cos = a[0] * b[0] + a[1] * b[1]
      // (a turn of 70° to 120°: there it used to swing in towards the middle, across the way of the traffic coming
      // the other way)
      if (cos > .3 || cos < -.5) continue
      turns++
      for (let s = back; s <= on; s += .5) worst = Math.min(worst, P.laneAt(s))
    }
    expect(turns).toBeGreaterThan(10)
    expect(worst).toBeGreaterThan(1.24)
  })

  test('two buses at a time at the bus station', () => {
    const { bussHem } = mainRoutes()
    expect(bussHem.length).toBeGreaterThan(0)
    for (const B of bussHem) { expect(B.zoneRoom).toBe(2); expect(B.zone).toBeLessThan(B.len) }
  })
})

describe('the bus lines', () => {
  test('every line drives: out and home, its stops in order, never turning back in the road', () => {
    const { buss, bussHem } = mainRoutes()
    expect(buss.map(Q => Q.no)).toEqual(LINES.map(l => l.no)); expect(bussHem.map(Q => Q.no)).toEqual(LINES.map(l => l.no))
    buss.forEach((Q, i) => {
      const B = bussHem[i], l = LINES[i], dir = (P, s) => P.dir(s, 2)
      expect(Q.edgeOut).toBe(!!l.edge); expect(B.edgeIn).toBe(!!l.edge)
      // (where it turns round on the map it goes on the way it came)
      if (l.at) {
        const a = dir(Q, Q.len - 2), b = dir(B, 2)
        expect(Math.hypot(Q.x[Q.n - 1] - B.x[0], Q.z[Q.n - 1] - B.z[0])).toBeLessThan(3)
        expect(a[0] * b[0] + a[1] * b[1], l.no).toBeGreaterThan(.8)
      }
      for (const P of [Q, B]) {
        for (let s = 6; s < P.len - 6; s += 3) { const a = dir(P, s - 2), b = dir(P, s + 2); expect(a[0] * b[0] + a[1] * b[1], `${P.routeId} at ${Math.round(s)}`).toBeGreaterThan(-.5) }
        expect([...P.stops]).toEqual([...P.stops].sort((a, b) => a - b))
      }
    })
    expect(buss.find(Q => Q.no === '2H').stops.length).toBe(1)
  })
})
