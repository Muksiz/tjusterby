// Two junctions so close that one's box starts before the other's ends (K58 and K59 on Emsalövägen, K66 and K107 at
// Järnbölevägen: 15 units apart): a car takes both at once or neither (vehicles.js junction). Without that, two cars
// coming along the road from either end, each turning off at the far junction, each went into the near one, stood in
// its box waiting for the far one, and held the claim the other needed: both stood for good. Built over the main map
// (scripts/lib/mainmap.js) with only the two cars on the road (vehicles.debugScene, routes given by the roads they turn on to).
import '../scripts/lib/canvas-stub.js'
import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import { mainBoard, restoreMap } from '../scripts/lib/mainmap.js'

describe('junctions close together: one junction to a car', () => {
  let B
  beforeAll(() => { B = mainBoard() })
  afterAll(() => restoreMap())
  const node = id => B.L.net.graph.nodes.find(n => n.nid === id)
  // the two cars put on the road, stepped (secs at 10 a second); for each: how long it stood (under .3) longest, and
  // whether it got past both junctions
  function run(scene, a, b, secs = 25) {
    const V = B.vehicles, ids = V.debugScene(scene), A = node(a), Bn = node(b)
    expect(ids.every(i => i >= 0)).toBe(true)
    const cars = ids.map(i => V.cars[i]), P0 = cars.map(c => c.P)
    // (the route given: both junctions on each car's way, in turn)
    for (const c of cars) { const ns = c.P.nodes.map(J => J.node); expect(Math.abs(ns.indexOf(A) - ns.indexOf(Bn))).toBe(1) }
    const stood = cars.map(() => 0), most = cars.map(() => 0), past = cars.map(() => false)
    for (let i = 0; i < secs * 10; i++) {
      V.update(i * .1, .1, false, 0)
      cars.forEach((c, k) => {
        stood[k] = c.v < .3 ? stood[k] + .1 : 0; most[k] = Math.max(most[k], stood[k])
        const last = Math.max(...[A, Bn].map(n => P0[k].nodes.findIndex(J => J.node === n)))
        if (c.P !== P0[k] || c.s > P0[k].nodes[last].sOut) past[k] = true
      })
    }
    return { most, past }
  }

  test('K58 and K59: from either end of Emsalövägen, each turning off at the far one, both get through', () => {
    const { most, past } = run([['Emsalövägen', 1141, -1, null, ['Långsandsvägen']], ['Emsalövägen', 1066, 1, null, ['Lisusvägen']]], 'n181', 'n183')
    expect(past).toEqual([true, true])
    // (one waits its turn behind the other, a few seconds; not for good)
    expect(Math.max(...most)).toBeLessThan(10)
  })

  test('K66 and K107: one along Järnbölevägen on to Finnbyvägen, one the other way on to Hjortronstigen', () => {
    const { most, past } = run([['Järnbölevägen', 213, 1, null, ['Finnbyvägen']], ['Finnbyvägen', 170, 1, null, ['Järnbölevägen', 'Hjortronstigen']]], 'n261', 'n248')
    expect(past).toEqual([true, true])
    expect(Math.max(...most)).toBeLessThan(10)
  })
})
