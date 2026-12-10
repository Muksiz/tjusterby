// Headless tests for the traffic lights' cycle in src/world/signal.js: run with `bun test`.
import { describe, test, expect } from 'bun:test'
import { GREEN, AMBER, ALLRED, CYCLE, HOLD_MAX, MIN_GREEN, MAX_GREEN, phaseState, newSignal, stepSignal, approachLoad, moverTakes, carTakes, oncomingMutual } from '../src/world/signal.js'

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

describe('actuated green (the queues at the lights)', () => {
  // run with the queue on each phase given by want(t)
  const go = (sig, secs, want, dt = .1) => { for (let t = 0; t < secs; t += dt) stepSignal(sig, dt, false, want(t)) }
  test('a green holds past its time while a queue is still on it, so the line clears', () => {
    const sig = newSignal(0)
    go(sig, GREEN[0] + 5, () => [4, 3])
    expect(phaseState(sig.tau, 0)).toBe('g')
    // its queue gone: it ends (the other phase is waiting)
    go(sig, .5, () => [0, 3])
    expect(phaseState(sig.tau, 0)).toBe('y')
  })
  test('but not past MAX_GREEN when the other road is waiting', () => {
    const sig = newSignal(0)
    go(sig, MAX_GREEN[0] + 1, () => [9, 2])
    expect(phaseState(sig.tau, 0)).not.toBe('g')
  })
  test('it ends early when nothing comes on it and the other road waits, after MIN_GREEN', () => {
    const sig = newSignal(0)
    go(sig, MIN_GREEN - 1, () => [0, 2])
    expect(phaseState(sig.tau, 0)).toBe('g')
    go(sig, 1.5, () => [0, 2])
    expect(phaseState(sig.tau, 0)).toBe('y')
    // and the other road's green comes after the amber and all-red
    go(sig, AMBER + ALLRED + .3, () => [0, 2])
    expect(phaseState(sig.tau, 1)).toBe('g')
  })
  test('with no one waiting on the other road the green stays', () => {
    const sig = newSignal(0)
    go(sig, CYCLE * 3, () => [0, 0])
    expect(phaseState(sig.tau, 0)).toBe('g')
    go(sig, CYCLE * 3, () => [5, 0])
    expect(phaseState(sig.tau, 0)).toBe('g')
  })
  test('the side road gets its turn and gives it back', () => {
    const sig = newSignal(0)
    go(sig, MIN_GREEN + 1, () => [0, 3])
    go(sig, AMBER + ALLRED + .5, () => [0, 3])
    expect(phaseState(sig.tau, 1)).toBe('g')
    // the side road's queue cleared, the main road waiting: back to it
    go(sig, MIN_GREEN + AMBER + ALLRED + 1, () => [3, 0])
    expect(phaseState(sig.tau, 0)).toBe('g')
  })
  test('a way in counts what comes up to its stop line, not what leaves or comes the other way', () => {
    // the way in along -x towards the stop line at x 0 (traffic comes in going +x), two pieces of 10
    const way = [{ x: 0, z: 0, tx: 1, tz: 0, len: 10 }, { x: -10, z: 0, tx: 1, tz: 0, len: 10 }]
    const vs = [
      { x: -3, z: 1.2, hx: 1, hz: 0 }, // waiting at the line
      { x: -15, z: 1, hx: 1, hz: 0, w: 2 }, // a bus further back
      { x: -5, z: -1.3, hx: -1, hz: 0 }, // going the other way
      { x: 4, z: 1, hx: 1, hz: 0 }, // past the line, in the junction
      { x: -30, z: 1, hx: 1, hz: 0 }, // too far back
      { x: -5, z: 9, hx: 1, hz: 0 }, // on another road beside it
    ]
    expect(approachLoad(way, vs)).toBe(3)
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
