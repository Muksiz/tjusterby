// A car off an entrance ramp on to the E18 (vehicles.js junction, J.merge; mergeClear): it waits short of the lane's end
// for a car in the lane coming up to where it joins, and goes when the lane is clear, without the E18's traffic braking
// for it. Built over the main map (tests/mainmap.js): one car on ramp v36, one on Riksväg 7 D behind where the ramp
// joins, both at speed. The E18 bends there: a car 90 back in the lane is 7 off a straight line from the merge, and was
// missed (the check follows its path now). A truck queued on the ramp behind the car is not E18 traffic either.
import './canvas-stub.js'
import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import { mainBoard, restoreMap } from './mainmap.js'

describe('E18 merge', () => {
  let B, rnd
  beforeAll(() => {
    let seed = 7; rnd = Math.random; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    B = mainBoard()
  }, 60000)
  afterAll(() => { Math.random = rnd; restoreMap() })
  // the two put on the road (no E18 car with D 0) and stepped 20 s at 10 a second
  function run(D) {
    const V = B.vehicles, G = B.L.net.graph
    const n = G.nodes.find(n => n.side && n.m.some(m => m.id === 'v36')), e = n.m.find(m => m.id === n.side.id), sd = n.side.dir
    const scene = [['v36', 40, -1, null, [n.side.id]]]
    if (D) scene.push([n.side.id, e.s - sd * D, sd, null, null])
    const ids = V.debugScene(scene)
    expect(ids.every(i => i >= 0)).toBe(true)
    const [a, b] = ids.map(i => V.cars[i]), J = a.P.nodes[0], P0 = a.P
    expect(J.merge).toBe(true)
    a.v = 12; if (b) b.v = 22
    let waited = 0, gap = Infinity, minV = Infinity, on = -1
    for (let i = 0; i < 200; i++) {
      V.update(i * .1, .1, false, null, 0)
      if (a.jwhy === 'merge') waited++
      if (on < 0 && (a.P !== P0 || a.s > J.sOut + 20)) on = i
      if (b && (on < 0 || i < on + 30)) { gap = Math.min(gap, Math.hypot(a.x - b.x, a.z - b.z)); minV = Math.min(minV, b.v) }
    }
    return { waited, on, gap, minV }
  }
  test('an empty E18: straight on to it', () => {
    const r = run(0)
    expect(r.waited).toBe(0)
    expect(r.on).toBeGreaterThan(0); expect(r.on).toBeLessThan(80)
  }, 30000)
  test('a car coming up the lane: the ramp car waits for it, then goes; the E18 car never brakes for it', () => {
    const all = [20, 40, 50, 60, 70, 80, 90, 100, 120, 140].map(D => ({ D, ...run(D) }))
    // (the ones it meets at the merge: it waits for those)
    expect(all.filter(r => r.D >= 50 && r.D <= 90).every(r => r.waited > 0)).toBe(true)
    // (one far enough back: it goes first)
    expect(all.find(r => r.D === 140).waited).toBe(0)
    for (const r of all) {
      expect(r.on).toBeGreaterThan(0); expect(r.on).toBeLessThan(120)
      expect(r.gap).toBeGreaterThan(3.5)
      expect(r.minV).toBeGreaterThan(18)
    }
  }, 60000)
})
