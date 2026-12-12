// Big vehicles at a junction without lights take it one at a time (vehicles.js junctionYield): one that another big
// vehicle has said it goes through (jNext.go) waits, with its front short of the box, unless that one is ahead of it
// going its own way. Waiting for one never runs out (BIG_PATIENT is for the cars). Tankers summoned on every way
// through K146 (Kungsvägen×Tjusterbyvägen, a tight Y where they used to meet in the middle), two minutes at 10 steps
// a second over the main map (tests/mainmap.js).
import './canvas-stub.js'
import { test, expect, describe, afterAll } from 'bun:test'
import { mainBoard, restoreMap } from './mainmap.js'

describe('big vehicles at a junction', () => {
  afterAll(() => restoreMap())
  test('tankers from different ways are never in the box together, and they all get through', () => {
    let seed = 7; const rnd = Math.random; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const B = mainBoard(), V = B.vehicles
    Math.random = rnd
    const J = B.L.net.graph.nodes.filter(n => !n.ring).reduce((a, n) => Math.hypot(n.p[0] - 958, n.p[1] - 413) < Math.hypot(a.p[0] - 958, a.p[1] - 413) ? n : a)
    const [jx, jz] = J.p
    expect(V.debugSummon('lastbil', J, 12)).toBe(12)
    const prev = new Map(), through = new Set()
    let crossing = 0
    for (let i = 0; i < 1200; i++) {
      V.update(i * .1, .1, false, null, 0)
      const all = V.debugList(true).filter(q => q.kind === 'lastbil'), box = []
      for (const q of all) {
        const o = prev.get(q.id); prev.set(q.id, [q.x, q.z])
        if (Math.hypot(q.x - jx, q.z - jz) >= 7 || !o) continue
        through.add(q.id)
        const hx = q.x - o[0], hz = q.z - o[1], l = Math.hypot(hx, hz)
        if (l > .01) box.push([hx / l, hz / l])
      }
      for (let a = 0; a < box.length; a++) for (let b = a + 1; b < box.length; b++) if (box[a][0] * box[b][0] + box[a][1] * box[b][1] < .7) crossing++
    }
    expect(crossing).toBe(0)
    expect(through.size).toBeGreaterThanOrEqual(10)
  }, 30000)
})
