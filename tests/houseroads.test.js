// The road types' widths and lanes (src/world/roadgraph.js TYPES).
import { test, expect, describe } from 'bun:test'
import { TYPES } from '../src/world/roadgraph.js'

describe('widened roads', () => {
  test('non-dirt roads and lanes are widened while dirt roads stay narrow', () => {
    expect(TYPES.grus.w).toBe(4.8)
    expect(TYPES.grus.lane).toBe(1.25)
    expect(TYPES.vag.w).toBeGreaterThan(6.5)
    expect(TYPES.vag.lane).toBeGreaterThan(1.7)
    expect(TYPES.sten.w).toBeGreaterThan(7)
    expect(TYPES.sten.lane).toBeGreaterThan(1.8)
    expect(TYPES.gata.w).toBeGreaterThan(17)
    expect(TYPES.gata.lane).toBeGreaterThan(3.8)
    expect(TYPES.motorvag.w).toBeGreaterThan(14)
    expect(TYPES.motorvag.lane).toBeGreaterThan(5)
    expect(TYPES.motorvag.fast).toBeGreaterThan(2)
    // (a motorway ramp: one lane, wider than a lane on the road)
    expect(TYPES.ramp.w).toBeGreaterThan(TYPES.vag.lane * 1.8)
    expect(TYPES.ramp.w).toBeLessThan(TYPES.vag.w * .6)
  })
})
