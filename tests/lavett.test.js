// The excavator's trips (vehicles.js roam's kit): Box Schakt's Skaanja tractor unit (tanker.js dragbil) in place of the
// dump truck sent, towing the low-loader (lavett.js) with the excavator on it to a building site; the ramps go down for
// it to drive off and back on; then fetched home the same way.
import '../scripts/lib/canvas-stub.js'
import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import { mainBoard, restoreMap } from '../scripts/lib/mainmap.js'
import { lavett, RAMP_DOWN, DECK_Y } from '../src/assets/vehicles/lavett.js'
import { dragbil, hitch, KINGPIN } from '../src/assets/vehicles/tanker.js'

describe('the low-loader (lavett.js)', () => {
  test('its ramps stand up, and swing back 110° to the ground; it hitches to the tractor at the kingpin', () => {
    const t = lavett(), g = dragbil(0)
    expect(t.userData.rampGroup.rotation.z).toBe(0)
    t.userData.ramp(1); expect(t.userData.rampGroup.rotation.z).toBeCloseTo(RAMP_DOWN, 6); expect(RAMP_DOWN).toBeCloseTo(110 * Math.PI / 180, 6)
    t.userData.ramp(0)
    expect(t.userData.axle).toBeLessThan(-5); expect(DECK_Y).toBeGreaterThan(1)
    hitch(g, t); expect(g.userData.trailer).toBe(t); expect(t.parent).toBe(g); expect(t.position.x).toBe(KINGPIN)
    hitch(g, null, null); expect(g.userData.trailer).toBe(null)
  })
})

describe('the excavator to a building site and back', () => {
  let B, D
  // (quarter-second steps: the kit's own timing goes by dt)
  const step = (n, dt = .25) => { for (let i = 0; i < n; i++) B.vehicles.update(0, dt, false, 0) }
  const until = (f, n = 5000) => { for (let i = 0; i < n; i++) { if (f()) return true; step(1) } return f() }
  beforeAll(() => { B = mainBoard(); D = B.vehicles.dumpers; D.set(3) })
  afterAll(() => { D.set(0); restoreMap() })

  test('out as the tractor towing the trailer, unloaded down the ramps, fetched home', () => {
    const P = Object.values(B.infra.routes.jobs)[0]
    expect(D.atJob(P)).toBe(false); expect(D.atJob(undefined)).toBe(false)
    D.job(P, 480)
    expect(D.atJob(P)).toBe(true)
    const K = () => D.kitState()
    // out: a truck goes as the tractor, its dump truck hidden, the trailer hitched behind it
    expect(until(() => K()?.phase === 'out')).toBe(true)
    const v = K().v
    step(5)
    expect(v.rig).toBeTruthy(); expect(v.obj.visible).toBe(false); expect(v.rig.userData.trailer).toBe(K().trailer)
    // dropped beside the way, the ramps down while the excavator drives off, then up again while it works
    expect(until(() => K()?.phase === 'unload')).toBe(true)
    expect(K().trailer.parent).not.toBe(v.rig)
    expect(until(() => K().ramp === 1, 80)).toBe(true)
    expect(until(() => K().phase === 'work')).toBe(true)
    expect(until(() => K().ramp === 0, 80)).toBe(true)
    expect(D.atJob(P)).toBe(true)
    // the job over: fetched by a tractor, the excavator back up the ramps, hitched and home
    expect(until(() => K()?.phase === 'fetch' || K()?.phase === 'load')).toBe(true)
    expect(K().v.rig).toBeTruthy()
    expect(until(() => K()?.phase === 'home')).toBe(true)
    const w = K().v
    step(5)
    expect(w.rig.userData.trailer).toBe(K().trailer)
    expect(until(() => !K())).toBe(true)
    // (its earth cleared away once the last truck is off it: infra.js haulsShown)
    expect(until(() => !D.atJob(P))).toBe(true)
    // home: the dump trucks again, no tractor left
    step(20)
    expect(D.list.every(u => !u.rig && u.obj.visible)).toBe(true)
  }, 300000)
})
