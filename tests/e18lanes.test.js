// The E18's two lanes each way (roadgraph.js TYPES.motorvag: lane, the right one, and fast, the left; vehicles.js
// laneStep): everyone keeps right; a car held up behind a slower one pulls out into the left lane with its left indicator
// on, passes and comes back in with its right on, never close to anything in the lane it is in. Built over the main map
// (scripts/lib/mainmap.js), the cars put on Riksväg 7 (the E18) going its way.
import '../scripts/lib/canvas-stub.js'
import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import { mainBoard, restoreMap } from '../scripts/lib/mainmap.js'
import { TYPES } from '../src/world/roadgraph.js'

const RIGHT = TYPES.motorvag.lane, LEFT = TYPES.motorvag.fast
// (where along it: between Kullo and Tjusterby, no exit a car might take on the way)
const AT = 800
describe('the E18\'s lanes', () => {
  let B, rnd
  beforeAll(() => {
    let seed = 11; rnd = Math.random; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    B = mainBoard()
    for (const F of [B.vehicles.trucks, B.vehicles.buses, B.vehicles.dumpers]) F?.set(0)
  }, 60000)
  afterAll(() => { Math.random = rnd; restoreMap() })
  // how far a car is out from the E18's middle line
  const fromMiddle = c => {
    const l = B.L.net.graph.roads['Riksväg 7'].line
    let best = Infinity
    for (let i = 0; i < l.length - 1; i++) {
      const a = l[i], b = l[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], u = Math.max(0, Math.min(1, ((c.x - a[0]) * dx + (c.z - a[1]) * dz) / (dx * dx + dz * dz || 1)))
      best = Math.min(best, Math.hypot(c.x - a[0] - dx * u, c.z - a[1] - dz * u))
    }
    return best
  }
  // a slow car ahead and a faster one gap behind it, stepped 30 s at 10 a second or until it leaves the E18: what the
  // faster one did
  function run(gap, slow = .6, others = []) {
    const V = B.vehicles
    const ids = V.debugScene([['Riksväg 7', AT, 1, null, null], ['Riksväg 7', AT - gap, 1, null, null], ...others])
    const [a, b] = ids.map(i => V.cars[i])
    a.vf = slow; b.vf = 1.1; a.v = 15; b.v = 25
    const out = { lanes: [], blinks: new Set(), firstBlink: 0, passed: false, worst: 0, near: Infinity, back: false }
    for (let i = 0; i < 300; i++) {
      const v0 = b.v
      V.update(i * .1, .1, false, 0)
      // (its braking while in the E18's lanes: not on a slip road its way takes off it after the pass)
      const m = fromMiddle(b)
      if (m > RIGHT + 1.5) break
      if (i > 2) out.worst = Math.max(out.worst, (v0 - b.v) / .1)
      out.lanes.push(m);
      if (b.bl) { out.blinks.add(b.bl); out.firstBlink ||= b.bl }
      // (along each other, in the same lane: side by side less than a lane apart)
      const dx = b.x - a.x, dz = b.z - a.z, along = Math.abs(dx * a.hx + dz * a.hz), lat = Math.abs(dx * a.hz - dz * a.hx)
      if (lat < 1.5) out.near = Math.min(out.near, along)
      const ahead = dx * a.hx + dz * a.hz > 0
      if (ahead) out.passed = true
      if (out.passed && ahead && Math.abs(fromMiddle(b) - RIGHT) < .3) out.back = true
    }
    return out
  }
  test('everyone keeps to the right lane', () => {
    const V = B.vehicles
    const [i] = V.debugScene([['Riksväg 7', AT, 1, null, null]])
    for (let k = 0; k < 30; k++) V.update(k * .1, .1, false, 0)
    expect(fromMiddle(V.cars[i])).toBeCloseTo(RIGHT, 0)
  }, 30000)
  test('a faster car passes a slow one in the left lane, indicating out and back in', () => {
    const r = run(40)
    // (out in the left lane, and back in the right ahead of it)
    expect(Math.min(...r.lanes)).toBeLessThan(LEFT + .3)
    expect(r.passed).toBe(true)
    expect(r.back).toBe(true)
    expect(r.firstBlink).toBe(-1)
    expect([...r.blinks].sort()).toEqual([-1, 1])
    // (never close behind it in its lane, nor braking hard)
    expect(r.near).toBeGreaterThan(4)
    expect(r.worst).toBeLessThan(8.5)
  }, 30000)
  test('with the left lane taken beside it, it waits behind', () => {
    const V = B.vehicles
    // (a slow car, one held up behind it, and one out in the left lane beside that one, going as slow)
    const ids = V.debugScene([['Riksväg 7', AT, 1, null, null], ['Riksväg 7', AT - 20, 1, null, null], ['Riksväg 7', AT - 19, 1, null, null]])
    const [a, b, c] = ids.map(i => V.cars[i])
    for (const o of [a, b, c]) { o.vf = .6; o.v = 15 }
    b.vf = 1.1
    Object.assign(c, { lane: 1, ov: 1, lx: LEFT - RIGHT })
    // (where each is drawn and heads, as after a frame on the road: c out in the left lane)
    for (const o of [a, b, c]) { const d = o.P.dir(0, 1.5), p = o.P.side(0, o.lx || 0); Object.assign(o, { hx: d[0], hz: d[1], x: p[0], y: p[1], z: p[2] }) }
    let out = 0, beside = 0
    for (let i = 0; i < 40; i++) {
      V.update(i * .1, .1, false, 0)
      const dx = c.x - b.x, dz = c.z - b.z
      if (Math.abs(dx * b.hx + dz * b.hz) < 8) { beside++; if (b.lane) out++ }
    }
    expect(beside).toBeGreaterThan(15)
    expect(out).toBe(0)
  }, 30000)
})
