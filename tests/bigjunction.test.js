// Big vehicles at a junction without lights take it one at a time (vehicles.js junctionYield): one that another big
// vehicle has said it goes through (jNext.go) waits, with its front short of the box, unless that one is ahead of it
// going its own way. Waiting for one never runs out (BIG_PATIENT is for the cars), but for the
// way out of a jam (boss: stallStep). Tankers summoned on every way
// through K146 (Kungsvägen×Tjusterbyvägen, a tight Y where they used to meet in the middle), at least two minutes,
// and until ten are through (four at most), at 10 steps a second over the main map (scripts/lib/mainmap.js).
import '../scripts/lib/canvas-stub.js'
import { test, expect, describe, afterAll } from 'bun:test'
import { mainBoard, restoreMap } from '../scripts/lib/mainmap.js'

describe('big vehicles at a junction', () => {
  afterAll(() => restoreMap())
  test('tankers from different ways are never in the box together, and they all get through', () => {
    let seed = 7; const rnd = Math.random; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    const B = mainBoard(), V = B.vehicles
    Math.random = rnd
    const J = B.L.net.graph.nodes.filter(n => !n.ring).reduce((a, n) => Math.hypot(n.p[0] - 958, n.p[1] - 413) < Math.hypot(a.p[0] - 958, a.p[1] - 413) ? n : a)
    const [jx, jz] = J.p
    expect(V.debugSummon('lastbil', J, 12)).toBe(12)
    // (followed from step to step by where they are: the ids are each fleet's own, so two tankers can share one)
    let before = [], crossing = 0, through = 0
    // (how soon the tenth is through hangs on what else is on the roads, which the map's houses and sites shift a little)
    for (let i = 0; i < 1200 || (through < 10 && i < 2400); i++) {
      V.update(i * .1, .1, false, 0)
      const now = [], box = []
      for (const q of V.debugList(true)) {
        if (q.kind !== 'lastbil') continue
        const o = before.find(p => p.id === q.id && Math.hypot(p.x - q.x, p.z - q.z) < 3)
        const inBox = Math.hypot(q.x - jx, q.z - jz) < 7, hx = o ? q.x - o.x : 0, hz = o ? q.z - o.z : 0, l = Math.hypot(hx, hz)
        // (boss: one that has stood very long takes the way, vehicles.js stallStep; so it has until it is out of the box)
        const c = { id: q.id, x: q.x, z: q.z, done: o?.done || inBox, boss: q.boss || (inBox && !!o?.boss), hx: hx / l, hz: hz / l }
        if (inBox && !o?.done) through++
        if (inBox && l > .01) box.push(c)
        now.push(c)
      }
      before = now
      for (let a = 0; a < box.length; a++) for (let b = a + 1; b < box.length; b++) if (!box[a].boss && !box[b].boss && box[a].hx * box[b].hx + box[a].hz * box[b].hz < .7) crossing++
    }
    expect(crossing).toBe(0)
    expect(through).toBeGreaterThanOrEqual(10)
  }, 60000)
})
