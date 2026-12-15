// The frame's shared streaming time (world/stream.js, issue #323): what is built round the camera as it moves shares one
// allowance a frame, something always moves on, and no system is starved by the others.
import { test, expect, describe } from 'bun:test'
import { createStream, createCost } from '../src/world/stream.js'

describe('the frame\'s streaming time', () => {
  test('pieces start while they fit; the first of a frame always does', () => {
    const s = createStream({ ms: 4 })
    s.begin()
    expect(s.can('a', 9)).toBe(true)
    s.spend('a', 3)
    expect(s.can('a', 1)).toBe(true)
    expect(s.can('a', 1.5)).toBe(false)
    s.spend('a', 1)
    expect(s.can('a', .1)).toBe(false)
    // a new frame: room again, at the allowance it is given
    s.begin(2)
    expect(s.ms).toBe(2)
    s.spend('a', 1.5)
    expect(s.can('a', 1)).toBe(false)
  })
  test('a system that did nothing last frame gets one piece past the allowance, only one a frame', () => {
    const s = createStream({ ms: 4 })
    // (frame 0: all three work; frame 1: a takes it all, and b and c, which worked last frame, get nothing)
    s.begin(); s.spend('a', 1); s.spend('b', 1); s.spend('c', 1)
    s.begin(); s.spend('a', 4)
    expect(s.can('b', 2)).toBe(false); expect(s.can('c', 2)).toBe(false)
    // frame 2: a first again, then b or c gets its one piece, not both, and a never gets it
    s.begin(); s.spend('a', 4)
    expect(s.can('a', 2)).toBe(false)
    expect(s.can('b', 2)).toBe(true); s.spend('b', 2)
    expect(s.can('c', 2)).toBe(false)
    expect(s.can('b', 2)).toBe(false)
    // frame 3: c, starved twice, gets its turn
    s.begin(); s.spend('a', 4)
    expect(s.can('c', 2)).toBe(true)
  })
  test('the cost estimate jumps to a slow piece and lets down slowly', () => {
    const c = createCost(1)
    c.took(5)
    expect(c.ms).toBe(5)
    c.took(1)
    expect(c.ms).toBeCloseTo(4.6, 9)
    for (let i = 0; i < 100; i++) c.took(1)
    expect(c.ms).toBeLessThan(1.01)
  })
})
