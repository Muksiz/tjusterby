// The fleets' routes (infra.js route): on the roads they keep to the same lane as the cars, through the junctions too,
// and the bus station takes two buses at a time
import './canvas-stub.js'
import { test, expect, describe } from 'bun:test'
import * as THREE from 'three'
import { MAIN, buildLand } from '../src/world/land.js'
import { buildRoads } from '../src/world/infra.js'

const L = buildLand(MAIN), infra = buildRoads(L, new THREE.Scene()), R = L.net.graph.roads
const paths = [infra.routes.lastbil, infra.routes.lastbilHem, infra.routes.buss, infra.routes.bussHem, infra.routes.sopbil, infra.routes.sopbilHem,
  ...Object.values(infra.routes.dumpers ?? {})].flat().filter(Boolean)

describe('fleet routes', () => {
  test('on the roads, the fleets drive the same lane as the cars, leaving it only at their own places', () => {
    // (their own places: a bus stop's bay, the bus station, Snigel's forecourt, the pier at Sköldvik, a ramp's merge)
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
    let worst = Infinity
    for (const P of paths) for (let i = 1; i < P.n - 1; i++) {
      if (P.ids[i - 1] === P.ids[i] || R[P.ids[i - 1]]?.kind !== 'road' || R[P.ids[i]]?.kind !== 'road') continue
      // (the turn there: the way in over the 8 units before the join against the way out over the 8 after)
      const back = P.s[i] - 8, on = P.s[i] + 8
      if (back < 0 || on > P.len) continue
      const a = P.dir(back, 2, [0, 0]), b = P.dir(on, 2, [0, 0]), cos = a[0] * b[0] + a[1] * b[1]
      // (a turn of 70° to 120°, as at Kullo (r0×r2), r1×r10 and r15×r7: there it used to swing in towards the middle,
      // across the way of the traffic coming the other way)
      if (cos > .3 || cos < -.5) continue
      for (let s = back; s <= on; s += .5) worst = Math.min(worst, P.laneAt(s))
    }
    expect(worst).toBeGreaterThan(1.25)
  })

  test('two buses at a time at Borgå busstation', () => {
    expect(infra.routes.bussHem.length).toBeGreaterThan(0)
    for (const B of infra.routes.bussHem) { expect(B.zoneRoom).toBe(2); expect(B.zone).toBeLessThan(B.len) }
  })
})

// Tjusterby C: the railway works' digs (the haul track's end, haulEnd) lay beside the station building, not in it, where
// the dump trucks used to turn round inside it once it was built (the building: x 274-291, z 253-262)
import { HAULS, haulEnd } from '../src/world/land.js'
describe('the railway works by Tjusterby C', () => {
  const inBuilding = ([x, z], m = 3) => x > 274 - m && x < 291 + m && z > 253 - m && z < 262 + m
  test.each(['p_station', 'p_dubbel'])('%s digs clear of the station building', id => {
    expect(inBuilding(haulEnd(HAULS[id]))).toBe(false)
  })
  test('the two digs lie apart', () => {
    const [a, b] = ['p_station', 'p_dubbel'].map(id => haulEnd(HAULS[id]))
    expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(20)
  })
})
