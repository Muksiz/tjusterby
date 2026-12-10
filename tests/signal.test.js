// Headless tests for the traffic lights' cycle in src/world/signal.js: run with `bun test`.
import { describe, test, expect } from 'bun:test'
import { GREEN, AMBER, ALLRED, CYCLE, HOLD_MAX, phaseState, newSignal, stepSignal } from '../src/world/signal.js'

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
