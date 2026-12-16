// Headless tests for the headlights' pattern and tones in src/world/beam.js: run with `bun test`.
import { describe, expect, test } from 'bun:test'
import { beamAlpha, dippedAlpha, LAMP_V, BEAM_W, TONE, PARK, parkFade, beamGround, BEAM_ROWS } from '../src/world/beam.js'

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
    const [or, , ob] = rgb(TONE.old.beam), [mr, , mb] = rgb(TONE.modern.beam)
    expect(or - ob).toBeGreaterThan(80)
    expect(Math.abs(mr - mb)).toBeLessThan(30)
    expect(mb).toBeGreaterThan(ob)
    for (const k of ['lamp', 'glow']) expect(rgb(TONE.old[k])[2]).toBeLessThan(rgb(TONE.modern[k])[2])
  })
})

describe('parking lights', () => {
  test('a parked car dims to its parking lights over about PARK.T seconds, and back when it drives off', () => {
    let k = 0
    for (let t = 0; t < PARK.T / 2; t += .05) k = parkFade(k, true, .05)
    expect(k).toBeGreaterThan(.3)
    expect(k).toBeLessThan(.7)
    for (let t = 0; t < PARK.T; t += .05) k = parkFade(k, true, .05)
    expect(k).toBe(1)
    k = parkFade(k, true, 1)
    expect(k).toBe(1)
    k = parkFade(k, false, PARK.T / 4)
    expect(k).toBeCloseTo(.75, 5)
    k = parkFade(k, false, 10)
    expect(k).toBe(0)
  })

  test('standing still a frame (dt 0) changes nothing', () => {
    expect(parkFade(.4, true, 0)).toBe(.4)
    expect(parkFade(.4, false, 0)).toBe(.4)
  })

  test('parking lights are dimmer than the lamps, but still lit', () => {
    for (const k of ['glass', 'glare']) { expect(PARK[k]).toBeGreaterThan(0); expect(PARK[k]).toBeLessThan(.5) }
  })
})

describe('the beam on the road ahead (beamGround)', () => {
  // a vehicle's matrix (three's Matrix4.elements): at height y0, heading along +x, pitched up by th, scaled by k
  const pose = (y0 = 0, th = 0, k = 1) => { const c = Math.cos(th) * k, sn = Math.sin(th) * k; return [c, sn, 0, 0, -sn, c, 0, 0, 0, 0, k, 0, 0, y0, 0, 1] }
  const run = (e, ground, x0 = 2.3, len = 14) => { const H = new Float64Array(BEAM_ROWS), D = new Float64Array(BEAM_ROWS); beamGround(e, x0, len, .15, [2.1, .6], ground, H, D); return { H, D } }
  const rows = (x0 = 2.3, len = 14) => Array.from({ length: BEAM_ROWS }, (_, k) => x0 + len * k / (BEAM_ROWS - 1))

  test('on a flat road: the flat quad, all of it lit', () => {
    const { H, D } = run(pose(3), () => 3)
    for (const h of H) expect(h).toBeCloseTo(0, 6)
    for (const d of D) expect(d).toBe(0)
  })
  test('up a steady climb, the vehicle tilted with it: still flat to it, and lit', () => {
    const g = .08, th = Math.atan(g)
    const { H, D } = run(pose(1, th), d => 1 + g * d)
    // (the road under a row as far along the vehicle's tilted x: within a little of the quad, which lies along it)
    for (const h of H) expect(Math.abs(h)).toBeLessThan(.01)
    for (const d of D) expect(d).toBe(0)
  })
  test('over a crest: the rows follow the road down, and those past it are out of the lamps\' sight', () => {
    const top = 6, ground = d => d < top ? 0 : -.3 * (d - top)
    const { H, D } = run(pose(0), ground), X = rows()
    X.forEach((x, k) => expect(H[k]).toBeCloseTo(ground(x), 6))
    // (short of the crest lit; well past it dark)
    X.forEach((x, k) => { if (x < top) expect(D[k]).toBe(0) })
    expect(D.at(-1)).toBe(1)
    // (and darker on the further down)
    for (let k = 1; k < BEAM_ROWS; k++) if (X[k] > top) expect(D[k]).toBeGreaterThanOrEqual(D[k - 1])
  })
  test('into a dip and up the far side: the rows go down into it and up, the far side lit', () => {
    const ground = d => -Math.max(0, .8 - ((d - 9) / 4) ** 2) // (a dip .8 deep at 9 ahead)
    const { H, D } = run(pose(0), ground)
    rows().forEach((x, k) => expect(H[k]).toBeCloseTo(ground(x), 6))
    expect(D.at(-1)).toBe(0)
  })
  test('a vehicle drawn at a scale: the rows as far ahead as the scaled quad reaches, in its own units', () => {
    const k = 1.4, ground = d => .05 * d * d / 10
    const { H } = run(pose(0, 0, k), ground)
    rows().forEach((x, i) => expect(H[i] * k).toBeCloseTo(ground(x * k), 6))
  })
})

test('dipped lights merge across the lane, reach farther right and fade at the edges', () => {
  expect(dippedAlpha(.2, 0)).toBeGreaterThan(.85)
  expect(dippedAlpha(.2, -.15)).toBeGreaterThan(.65)
  expect(dippedAlpha(.7, .25)).toBeGreaterThan(dippedAlpha(.7, -.25))
  for (const [u, v] of [[0, 0], [1, .2], [.4, -1], [.4, 1]]) expect(dippedAlpha(u, v)).toBe(0)
})
