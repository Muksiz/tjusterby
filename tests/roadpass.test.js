// Passing on an ordinary road (vehicles.js roadPass, the tours' pass in traffic.js): a car held up behind a much slower
// one on a long straight stretch with no junction pulls out into the oncoming lane, indicating, passes and comes back
// in; with something coming the other way it waits behind; and it never pulls out with a junction within the stretch
// it needs. On the main map (scripts/lib/mainmap.js), on the straight part of Helsingforsvägen.
import '../scripts/lib/canvas-stub.js'
import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import { mainBoard, restoreMap } from '../scripts/lib/mainmap.js'

const ROAD = 'Helsingforsvägen', AT = 1420
describe('passing on an ordinary road', () => {
  let B, rnd
  beforeAll(() => {
    let seed = 3; rnd = Math.random; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    B = mainBoard()
    for (const F of [B.vehicles.trucks, B.vehicles.buses, B.vehicles.dumpers]) F?.set(0)
  }, 60000)
  afterAll(() => { Math.random = rnd; restoreMap() })
  // a slow car ahead and a faster one behind (and any others), stepped 30 s at 10 a second
  function run(others = [], steps = 300) {
    const V = B.vehicles
    const ids = V.debugScene([[ROAD, AT, 1, null, null], [ROAD, AT - 25, 1, null, null], ...others])
    const cs = ids.map(i => V.cars[i]), [a, b] = cs
    a.vf = .4; b.vf = 1.1; a.v = 6; b.v = 10
    const out = { out: 0, blinks: new Set(), passed: false, back: false, near: Infinity, junction: false }
    for (let i = 0; i < steps; i++) {
      V.update(i * .1, .1, false, 0)
      if (b.lane === 2) {
        out.out++
        // (no junction within the stretch it is passing on)
        if (out.out === 1) out.junction = b.P.nodes.some(N => N.sOut > b.s - 2 && N.sIn < b.s + 150)
      }
      if (b.bl) out.blinks.add(b.bl)
      const dx = b.x - a.x, dz = b.z - a.z, along = dx * a.hx + dz * a.hz, lat = Math.abs(dx * a.hz - dz * a.hx)
      if (lat < 1.5) out.near = Math.min(out.near, Math.abs(along))
      if (along > 0) out.passed = true
      if (out.passed && along > 0 && !b.lane && !(b.ov > 0)) out.back = true
    }
    return { ...out, a, b, cs }
  }
  test('the stretch is one cars may pass on', () => {
    const V = B.vehicles, [i] = V.debugScene([[ROAD, AT, 1, null, null]]), c = V.cars[i]
    expect(c.P.pass[c.P.index(c.s + 10)]).toBeGreaterThan(0)
    // (never on a junction, a turn or a ring)
    for (const N of c.P.nodes) for (let s = N.sIn; s <= N.sOut; s += 1) expect(c.P.pass[c.P.index(s)]).toBe(0)
  }, 30000)
  test('a faster car passes a slow one in the oncoming lane, indicating out and back in', () => {
    const r = run()
    expect(r.out).toBeGreaterThan(0)
    expect(r.passed).toBe(true)
    expect(r.back).toBe(true)
    expect([...r.blinks].sort()).toEqual([-1, 1])
    expect(r.near).toBeGreaterThan(4)
    expect(r.junction).toBe(false)
  }, 30000)
  test('with a car coming the other way, it stays behind until that has gone by', () => {
    const V = B.vehicles
    // (one coming towards them, 200 on)
    const r = run([[ROAD, AT + 200, -1, null, null]], 40)
    const o = r.cs[2]
    expect(o.hx * r.b.hx + o.hz * r.b.hz).toBeLessThan(-.5)
    expect(r.out).toBe(0)
    expect(V.cars.includes(o)).toBe(true)
  }, 30000)
})
