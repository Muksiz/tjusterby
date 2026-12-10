// Headless tests for the traffic lights' cycle in src/world/signal.js: run with `bun test`.
import { describe, test, expect } from 'bun:test'
import { GREEN, AMBER, ALLRED, CYCLE, HOLD_MAX, phaseState, newSignal, stepSignal, moverTakes, carTakes, oncomingMutual } from '../src/world/signal.js'

const run = (sig, secs, busy = () => false, dt = .1) => { for (let t = 0; t < secs; t += dt) stepSignal(sig, dt, busy(t)) }

describe('traffic light cycle', () => {
  test('one phase green at a time, with all-red between', () => {
    for (let tau = 0; tau < CYCLE; tau += .25) {
      const a = phaseState(tau, 0), b = phaseState(tau, 1)
      expect(a !== 'r' && b !== 'r').toBe(false)
    }
    expect(phaseState(1, 0)).toBe('g'); expect(phaseState(1, 1)).toBe('r')
    expect(phaseState(GREEN[0] + 1, 0)).toBe('y')
    expect(phaseState(GREEN[0] + AMBER + .5, 0)).toBe('r'); expect(phaseState(GREEN[0] + AMBER + .5, 1)).toBe('r')
    expect(phaseState(GREEN[0] + AMBER + ALLRED + 1, 1)).toBe('g')
  })
  test('with the box clear it runs like a clock', () => {
    const sig = newSignal(0)
    run(sig, CYCLE + 2)
    expect(sig.tau).toBeCloseTo(2, 3)
  })
  test('the all-red before a green holds while the box is busy, then goes on', () => {
    const sig = newSignal(0), end = GREEN[0] + AMBER + ALLRED
    // into phase 0's all-red, then a vehicle still in the box for 6 s
    run(sig, end - .5)
    const busyFor = 6
    run(sig, busyFor, t => true)
    expect(phaseState(sig.tau, 1)).toBe('r')
    expect(phaseState(sig.tau, 0)).toBe('r')
    expect(sig.held).toBeGreaterThan(busyFor - 1)
    run(sig, 1)
    expect(phaseState(sig.tau, 1)).toBe('g')
    expect(sig.held).toBe(0)
  })
  test('busy during green changes nothing', () => {
    const a = newSignal(0), b = newSignal(0)
    run(a, 10, () => true); run(b, 10)
    expect(a.tau).toBeCloseTo(b.tau, 6)
  })
  test('a box that never clears holds the light at most HOLD_MAX', () => {
    const sig = newSignal(CYCLE - ALLRED / 2)
    run(sig, HOLD_MAX + 3, () => true)
    expect(phaseState(sig.tau, 0)).toBe('g')
  })
})

describe('room past a light', () => {
  // a bus (half 6.5 long, 1 wide either side) standing at (x, z), heading (hx, hz)
  const bus = (hx, hz, x = 10, z = 0) => ({ x, z, hx, hz, half: 6.5, hw: 1 })
  test('one coming the other way takes no room, even with the lanes close together', () => {
    // the point on the way out, at (10, 0), going +x; the bus faces -x, 1.2 to the side where the lanes close in (in
    // the game 1.3 against a reach of 1.31 held two buses facing each other across K5 for good)
    expect(moverTakes(10, 0, 1, 0, bus(-1, 0, 10, 1.2))).toBe(false)
    expect(carTakes(10, 0, 1, 0, { x: 10.5, z: 1.2, hx: -1, hz: 0 }, 1.8)).toBe(false)
  })
  test('one going the same way or across does', () => {
    expect(moverTakes(10, 0, 1, 0, bus(1, 0))).toBe(true)
    expect(moverTakes(10, 0, 1, 0, bus(0, 1, 10, 0))).toBe(true)
    expect(carTakes(10, 0, 1, 0, { x: 10.5, z: .5, hx: 1, hz: 0 }, 1.8)).toBe(true)
    expect(carTakes(10, 0, 1, 0, { x: 10.5, z: .5, hx: 0, hz: -1 }, 1.8)).toBe(true)
  })
  test('one clear of the point takes none', () => {
    expect(moverTakes(10, 0, 1, 0, bus(1, 0, 30, 0))).toBe(false)
    expect(moverTakes(10, 0, 1, 0, bus(1, 0, 10, 3))).toBe(false)
  })
})

describe('two big ones meeting in a bend', () => {
  test('each held up by the other, coming towards each other: they are meeting', () => {
    const a = {}, b = {}
    a.heldBy = b; b.heldBy = a
    // (headings 144° apart, as two dump trucks in the bend at K4 that stood for good)
    expect(oncomingMutual(a, b, Math.cos(144 / 57.3))).toBe(true)
    // once a moves it is no longer held by b
    a.heldBy = null
    expect(oncomingMutual(b, a, Math.cos(144 / 57.3))).toBe(false)
  })
  test('one behind another going the same way, or held by something else, still waits', () => {
    const a = {}, b = {}, c = {}
    a.heldBy = b; b.heldBy = a
    expect(oncomingMutual(a, b, .9)).toBe(false)
    a.heldBy = c
    expect(oncomingMutual(a, b, -1)).toBe(false)
    expect(oncomingMutual(a, null, -1)).toBe(false)
  })
})
