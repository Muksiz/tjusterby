// Headless tests for the headlights' pattern and tones in src/world/beam.js: run with `bun test`.
import { describe, expect, test } from 'bun:test'
import { beamAlpha, LAMP_V, BEAM_W, TONE } from '../src/world/beam.js'

const rgb = c => [(c >> 16) & 255, (c >> 8) & 255, c & 255]

describe('headlight pattern', () => {
  test('dark at the lamps, at the far end and at the sides, so the quad has no hard edges', () => {
    for (const v of [-.9, -LAMP_V, 0, LAMP_V, .9]) {
      expect(beamAlpha(0, v)).toBe(0)
      expect(beamAlpha(1, v)).toBe(0)
      expect(beamAlpha(.995, v)).toBeLessThan(.02)
    }
    for (const u of [.1, .3, .6, .9]) {
      expect(beamAlpha(u, -1)).toBe(0)
      expect(beamAlpha(u, 1)).toBe(0)
      expect(beamAlpha(u, .98)).toBeLessThan(.02)
    }
    for (const u of [.2, .5, .8]) for (const v of [-1, -.5, 0, .5, 1]) {
      const a = beamAlpha(u, v)
      expect(a).toBeGreaterThanOrEqual(0)
      expect(a).toBeLessThanOrEqual(1)
    }
  })

  test('close to the car the two lamps are two spots', () => {
    const lamp = beamAlpha(.06, LAMP_V), mid = beamAlpha(.06, 0)
    expect(lamp).toBeGreaterThan(.3)
    expect(mid).toBeLessThan(lamp * .1)
  })

  test('further on the two spots run together into one pool (not two laser beams)', () => {
    for (const u of [.4, .55, .7]) {
      const lamp = Math.min(beamAlpha(u, LAMP_V), beamAlpha(u, -LAMP_V)), mid = beamAlpha(u, 0)
      expect(mid).toBeGreaterThan(lamp * .6)
    }
    // and the light between the lamps never dips to nothing past the first stretch
    for (let u = .3; u < .9; u += .05) expect(beamAlpha(u, 0)).toBeGreaterThan(.05)
  })

  test('the right lamp reaches further than the left (a dipped European beam)', () => {
    expect(beamAlpha(.85, LAMP_V)).toBeGreaterThan(beamAlpha(.85, -LAMP_V) * 1.2)
    // but by the car they are alike
    expect(beamAlpha(.08, LAMP_V) / beamAlpha(.08, -LAMP_V)).toBeCloseTo(1, 1)
  })

  test('the light fills a fan that widens ahead, not a rectangle', () => {
    // narrow by the car, wide further on
    expect(beamAlpha(.08, .6)).toBeLessThan(.02)
    expect(beamAlpha(.5, .6)).toBeGreaterThan(.05)
    // a rounded far end: the middle reaches further than the sides
    expect(beamAlpha(.8, 0)).toBeGreaterThan(.1)
    expect(beamAlpha(.8, -.7)).toBeLessThan(beamAlpha(.8, 0) * .25)
    // the corners of the quad stay dark
    for (const [u, v] of [[.03, -.9], [.03, .9], [.97, -.9], [.97, .9]]) expect(beamAlpha(u, v)).toBeLessThan(.01)
  })

  test('the lamps sit at their places on the quad', () => {
    expect(BEAM_W * LAMP_V).toBe(2)
  })
})

describe('headlight tones', () => {
  test('old cars light warm yellow, modern ones white', () => {
    const [or, og, ob] = rgb(TONE.old.beam), [mr, mg, mb] = rgb(TONE.modern.beam)
    expect(or - ob).toBeGreaterThan(80)
    expect(Math.abs(mr - mb)).toBeLessThan(30)
    expect(mb).toBeGreaterThan(ob)
    for (const k of ['lamp', 'glow']) expect(rgb(TONE.old[k])[2]).toBeLessThan(rgb(TONE.modern[k])[2])
  })
})
