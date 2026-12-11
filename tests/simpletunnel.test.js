// Östbanan's tunnel on the simplified map (issue #185, src/simple/tunnel.js): the board's tunnel found on this map's
// line, down its cuttings to the mouths and under the ground between them.
import { test, expect, describe } from 'bun:test'
import { tunnelOn, tunnelY } from '../src/simple/tunnel.js'
import { MAIN } from '../src/world/land.js'
import { SIMPLE, fromOld } from '../src/simple/frame.js'
import { sampleCurve } from '../src/world/geo.js'
import { RAIL } from '../src/data.js'

// a straight line along x, on the board and here at twice the size, shifted
const oldLine = Array.from({ length: 401 }, (_, i) => [i * 1.5, 10])
const toNew = (x, z) => [x * 2 + 100, z * 2]
const line = Array.from({ length: 1201 }, (_, i) => [100 + i * 1.5, 20])
const spec = { x: [100, 150, 300, 350], depth: 9 }

describe('the tunnel found on the line', () => {
  const T = tunnelOn(line, oldLine, toNew, spec)
  test('where the board has it, at this map\'s size', () => {
    // (to within a point of each line: the board's 1.5 apart, 3 at this size, and this one's 1.5)
    for (const [k, v] of [['s0', 200], ['s1', 300], ['s2', 600], ['s3', 700]]) expect(Math.abs(T.tunnel[k] - v)).toBeLessThanOrEqual(4.5)
    expect(T.tunnel.depth).toBe(9)
  })
  test('down a cutting to the mouth, the depth inside, back up after', () => {
    expect(T.drop(100)).toBe(0)
    expect(T.drop(250)).toBeGreaterThan(0)
    expect(T.drop(250)).toBeLessThan(9)
    expect(T.drop(300)).toBeCloseTo(9)
    expect(T.drop(450)).toBe(9)
    expect(T.drop(800)).toBe(0)
    expect(T.inside(450)).toBe(true)
    expect(T.inside(250)).toBe(false)
  })
  test('the nearest point of the stretch, and nothing far off it', () => {
    const t = T.at(100 + 450, 23)
    expect(t.s).toBeCloseTo(450, 0)
    expect(t.d).toBeCloseTo(3, 0)
    expect(T.span(550, 20)).toBe(true)
    expect(T.span(100 + 900, 20)).toBe(false)
  })
  test('none where the board\'s points are off the line', () => {
    expect(tunnelOn(line, oldLine, toNew, { x: [100, 150, 300, 9999], depth: 9 })).toBe(null)
  })
})

describe('the line\'s height with it', () => {
  const T = tunnelOn(line, oldLine, toNew, spec), y = tunnelY(T, () => 5, () => 4.5)
  test('as laid outside, down its cuttings, under the ground inside', () => {
    expect(y(150, 20)).toBe(5)
    expect(y(100 + 250, 20)).toBeLessThan(5)
    expect(y(100 + 450, 20)).toBeLessThanOrEqual(4.5 - 7)
    // (and deep under a river bed in the middle)
    expect(y(100 + 450, 20)).toBeLessThanOrEqual(-11 + 1e-9)
    expect(y(100 + 900, 20)).toBe(5)
  })
})

describe('on the simplified map', () => {
  test("the board's tunnel lies on Östbanan here, a few hundred units long", () => {
    const S = SIMPLE.main, line = sampleCurve(RAIL.map(([x, z]) => fromOld(S, x, z)), 1.5)
    const T = tunnelOn(line, sampleCurve(RAIL, 1.5), (x, z) => fromOld(S, x, z), MAIN.tunnel)
    expect(T).not.toBe(null)
    const { s0, s1, s2, s3 } = T.tunnel
    expect(s1 - s0).toBeGreaterThan(30)
    expect(s2 - s1).toBeGreaterThan(150)
    expect(s3 - s2).toBeGreaterThan(30)
  })
})

describe('a street over a cutting', () => {
  // (a street's line as the map has it: a point every couple of units)
  const across = x => Array.from({ length: 51 }, (_, i) => [x, -50 + i * 2])
  // (the cuttings keep their lengths: the tunnel with no street over it)
  const B = tunnelOn(line, oldLine, toNew, spec).tunnel
  test('the tunnel runs on under it, its mouth past the street', () => {
    // a street across the second cutting, at s = 650 (x = 750 here)
    const street = across(750)
    const T = tunnelOn(line, oldLine, toNew, spec, [street])
    expect(T.tunnel.s2).toBeGreaterThanOrEqual(650 + 14 - 1.5)
    expect(T.tunnel.s3 - T.tunnel.s2).toBeCloseTo(B.s3 - B.s2, 6)
    expect(T.inside(T.at(750, 0).s)).toBe(true)
  })
  test('and one across the first cutting brings the first mouth back before it', () => {
    const T = tunnelOn(line, oldLine, toNew, spec, [across(350)])
    expect(T.tunnel.s1).toBeLessThanOrEqual(250 - 14 + 1.5)
    expect(T.tunnel.s1 - T.tunnel.s0).toBeCloseTo(B.s1 - B.s0, 6)
    expect(T.inside(T.at(350, 0).s)).toBe(true)
  })
  test('a street off the stretch changes nothing', () => {
    const T = tunnelOn(line, oldLine, toNew, spec, [across(1500)])
    expect(Math.abs(T.tunnel.s2 - 600)).toBeLessThanOrEqual(4.5)
  })
})
