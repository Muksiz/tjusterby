// Box Schakt's dump trucks going for coffee (vehicles.js roam, reroute): when the break starts, or the drivers give up
// for the day, a truck on its way out drives on to the end of its way and turns round there, and one on its way home
// goes home first: none turns round in the middle of the road. They still get to their bays at Biltema. On the main
// map (scripts/lib/mainmap.js), stepped at 10 a second.
import '../scripts/lib/canvas-stub.js'
import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import { mainBoard, restoreMap } from '../scripts/lib/mainmap.js'

describe('the dump trucks\' coffee break', () => {
  let B, D, rnd
  beforeAll(() => {
    let seed = 5; rnd = Math.random; Math.random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    B = mainBoard(); D = B.vehicles.dumpers
  }, 60000)
  afterAll(() => { Math.random = rnd; D.mode('work'); D.set(0); restoreMap() })

  test('no truck turns round in the road; all reach the bays', () => {
    D.set(0); D.set(4)
    let t = 0
    const step = () => B.vehicles.update(t += .1, .1, false, 0)
    // (out on their ways first, a few of them well along)
    for (let i = 0; i < 300; i++) step()
    const out = D.list.filter(v => !v.turn && !v.P.rest && v.s > 30 && v.s < v.P.len - 30)
    expect(out.length).toBeGreaterThan(0)
    D.mode('break')
    const last = new Map(), midTurns = []
    let parked = 0
    for (let i = 0; i < 6000; i++) {
      for (const v of D.list) last.set(v, { P: v.P, s: v.s, turn: !!v.turn })
      step()
      for (const v of D.list) {
        const q = last.get(v)
        // (a turn begun this step: where it was must be an end of its way)
        if (!q.turn && v.turn && q.s > 15 && q.s < q.P.len - 15) midTurns.push([q.s, q.P.len])
      }
      parked = D.list.filter(v => v.parked && v.P.rest).length
      if (parked === D.list.length) break
    }
    expect(midTurns).toEqual([])
    expect(parked).toBe(D.list.length)
  }, 120000)
})
