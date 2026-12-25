// A car off an entrance ramp on to the E18 (vehicles.js junction, J.merge; mergeClear): it waits short of the lane's end
// for a car in the lane coming up to where it joins, and goes when the lane is clear, without the E18's traffic braking
// for it. Built over the main map (scripts/lib/mainmap.js): one car on the entrance ramp at Kullo, one on Riksväg 7 D behind where the ramp
// joins, both at speed. The E18 bends there: a car 90 back in the lane is 7 off a straight line from the merge, and was
// missed (the check follows its path now). A truck queued on the ramp behind the car is not E18 traffic either.
import '../scripts/lib/canvas-stub.js'
import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import { mainBoard, restoreMap } from '../scripts/lib/mainmap.js'

describe('E18 merge', () => {
  let B, rnd
  beforeAll(() => {
    let seed = 7; rnd = Math.random; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    B = mainBoard()
    // (no trucks, buses or dump trucks: they take the E18 too, and a car braking behind one is not what this is about)
    for (const F of [B.vehicles.trucks, B.vehicles.buses, B.vehicles.dumpers]) F?.set(0)
  }, 60000)
  afterAll(() => { Math.random = rnd; restoreMap() })
  // the two put on the road (no E18 car with D 0) and stepped 20 s at 10 a second
  function run(D) {
    const V = B.vehicles, G = B.L.net.graph
    // (the entrance ramp at Kullo: its tip beside the E18 at (429, 1230), its far end at Nestevägen)
    const n = G.nodes.filter(n => n.side).sort((a, b) => Math.hypot(a.p[0] - 429, a.p[1] - 1230) - Math.hypot(b.p[0] - 429, b.p[1] - 1230))[0]
    const e = n.m.find(m => m.id === n.side.id), sd = n.side.dir, ramp = n.m.find(m => G.roads[m.id].kind === 'ramp')
    // (40 back up it from its tip, heading for the tip)
    const rr = G.roads[ramp.id], at = ramp.s < rr.len / 2 ? 40 : rr.len - 40, dirR = ramp.s < rr.len / 2 ? -1 : 1
    expect(rr.oneway).toBe(dirR)
    const scene = [[ramp.id, at, dirR, null, [n.side.id]]]
    if (D) scene.push([n.side.id, e.s - sd * D, sd, null, null])
    const ids = V.debugScene(scene)
    expect(ids.every(i => i >= 0)).toBe(true)
    const [a, b] = ids.map(i => V.cars[i]), J = a.P.nodes[0], P0 = a.P
    expect(J.merge).toBe(true)
    a.v = 12; if (b) b.v = 22
    let waited = 0, gap = Infinity, apart = Infinity, minV = Infinity, on = -1, brake = 0
    for (let i = 0; i < 200; i++) {
      const v0 = b?.v
      V.update(i * .1, .1, false, 0)
      if (a.jwhy === 'merge') waited++
      if (on < 0 && (a.P !== P0 || a.s > J.sOut + 20)) on = i
      if (b && (on < 0 || i < on + 30)) { gap = Math.min(gap, sameLane(a, b)); apart = Math.min(apart, Math.hypot(a.x - b.x, a.z - b.z)); minV = Math.min(minV, b.v); if (i > 2) brake = Math.max(brake, (v0 - b.v) / .1) }
    }
    return { waited, on, gap, apart, minV, brake }
  }
  // how far apart two cars are along the way in one lane (Infinity when a lane or more apart side by side: the E18 car
  // may pass one that got on ahead of it in the left lane, vehicles.js laneStep)
  const sameLane = (a, b) => {
    const dx = b.x - a.x, dz = b.z - a.z
    return Math.abs(dx * a.hz - dz * a.hx) < 1.5 ? Math.hypot(dx, dz) : Infinity
  }
  test('on the E18 a faster car comes up behind a slower one easing off, never braking hard', () => {
    // (it slows to the one ahead's speed from far enough back, FOLLOW_B; it used to close up at speed and brake hard at
    // the last, as did each behind it. Then it may pass it in the left lane: e18lanes.test.js)
    const V = B.vehicles, G = B.L.net.graph, r = G.roads['Riksväg 7']
    // (between Kullo and Tjusterby, so neither slows for an exit)
    for (const gap of [40, 60, 80]) {
      const ids = V.debugScene([['Riksväg 7', 800, 1, null, null], ['Riksväg 7', 800 - gap, 1, null, null]])
      const [a, b] = ids.map(i => V.cars[i])
      expect(r.kind).toBe('e18')
      a.vf = .9; b.vf = 1.1; a.v = 20; b.v = 25
      let worst = 0, near = Infinity, apart = Infinity
      for (let i = 0; i < 150; i++) {
        const v0 = b.v
        V.update(i * .1, .1, false, 0)
        if (i > 2) worst = Math.max(worst, (v0 - b.v) / .1)
        near = Math.min(near, sameLane(a, b)); apart = Math.min(apart, Math.hypot(a.x - b.x, a.z - b.z))
      }
      expect(worst).toBeLessThan(8.5)
      expect(near).toBeGreaterThan(6)
      // (and passing it, if it does, a lane apart)
      expect(apart).toBeGreaterThan(2.2)
    }
  }, 30000)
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
      expect(r.apart).toBeGreaterThan(2.2)
      // (at most easing off behind one that has got on ahead of it, never braking hard)
      expect(r.brake).toBeLessThan(8.5)
      expect(r.minV).toBeGreaterThan(14)
    }
  }, 60000)
})
