// A truck or bus held in a junction by a car standing at its stop line swings past it after SWEEP_PATIENT s
// (vehicles.js sweep). Without it a bus in the box at Nya Borgåvägen's light by Boxvägen waited for a car at the side's
// red light, and the car, once its green came, waited its turn behind the bus: both stood there for good (a whole-map
// stress run, debug stress 2, locked that junction for the rest of the run after about six minutes).
import { test, expect, describe } from 'bun:test'
import { sweep, SWEEP_PATIENT } from '../src/world/vehicles.js'

const run = (v, rs, by, secs, dt = .1) => { for (let t = 0; t < secs; t += dt) if (sweep(v, rs, by, dt)) return t; return null }

describe('big vehicle held by a car at its stop line', () => {
  test('a car at a red light: the big one swings past after SWEEP_PATIENT s, and only once', () => {
    const v = {}, car = { v: 0, lit: true, why: 'light' }
    const t = run(v, 'path', car, 60)
    expect(t).not.toBeNull()
    expect(t).toBeGreaterThan(SWEEP_PATIENT - .2)
    expect(t).toBeLessThan(SWEEP_PATIENT + .5)
    expect(v.sweep).toBe(0)
  })
  test('a car waiting its turn in the junction (j:*) counts too', () => {
    expect(run({}, 'path', { v: .2, why: 'j:turn' }, 10)).not.toBeNull()
  })
  test('not for a car that is moving, a car in a queue, a truck, or another reason', () => {
    expect(run({}, 'path', { v: 3, lit: true, why: 'light' }, 60)).toBeNull()
    expect(run({}, 'path', { v: 0, why: 'car' }, 60)).toBeNull()
    expect(run({}, 'path', { v: 0, lit: true, obj: {} }, 60)).toBeNull()
    expect(run({}, 'ahead', { v: 0, lit: true }, 60)).toBeNull()
    expect(run({}, 'path', null, 60)).toBeNull()
  })
  test('the count starts over when the hold breaks', () => {
    const v = {}, car = { v: 0, lit: true }
    expect(run(v, 'path', car, SWEEP_PATIENT - 1)).toBeNull()
    sweep(v, 'light', null, .1)
    expect(v.sweep).toBe(0)
    expect(run(v, 'path', car, SWEEP_PATIENT - 1)).toBeNull()
  })
})
