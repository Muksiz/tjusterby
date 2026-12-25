import { describe, expect, test } from 'bun:test'
import { spansOf, flyoversOf, motorwayY, CLEAR } from '../src/world/lanespans.js'

const line = (n, step = 2) => ({ P: Array.from({ length: n }, (_, i) => [i * step, 0]), S: Array.from({ length: n }, (_, i) => i * step) })

describe('small roads over water and the motorway (lanespans.js)', () => {
  test('a stream is bridged from bank to bank, one the road ends in is not', () => {
    const { P, S } = line(30), wet = x => x > 25 && x < 33
    const base = x => wet(x) ? -1 : 1
    const [[a, b]] = spansOf(P, S, base, wet)
    expect(P[a][0]).toBeLessThan(26); expect(P[b][0]).toBeGreaterThan(32)
    expect(base(P[a][0])).toBe(1); expect(base(P[b][0])).toBe(1)
    expect(spansOf(P, S, () => -1, x => x > 25)).toEqual([])
  })
  test('the motorway is crossed clear of it, the deck coming down to the ground without a step', () => {
    const { P, S } = line(61), fast = x => Math.abs(x - 60) < 7.4 ? 2 : null
    const [{ a, b, ys }, more] = flyoversOf(P, S, () => 2, fast)
    expect(more).toBeUndefined()
    P.slice(a, b + 1).forEach(([x], k) => { if (fast(x) != null) expect(ys[k]).toBeGreaterThanOrEqual(2 + CLEAR) })
    expect(ys[0]).toBeCloseTo(2, 1); expect(ys.at(-1)).toBeCloseTo(2, 1)
    for (let k = 1; k < ys.length; k++) expect(Math.abs(ys[k] - ys[k - 1]) / 2).toBeLessThan(.35)
  })
  test('none where the motorway is up on a bridge, where the road ends on it, or where there is no room to come down', () => {
    const { P, S } = line(61), at = y => x => Math.abs(x - 60) < 7.4 ? y : null
    expect(flyoversOf(P, S, () => 2, at(8))).toEqual([])
    expect(flyoversOf(P, S, () => 2, x => x > 60 ? 2 : null)).toEqual([])
    expect(flyoversOf(P, S, () => 2, at(2), x => x > 69)).toEqual([])
  })
  test('motorwayY is the motorway\'s height on it and null off it', () => {
    const y = motorwayY({ segs: { a: { type: 'motorvag', pts: [[0, 0, 1], [100, 0, 3]] }, b: { type: 'vag', pts: [[0, 50, 1], [100, 50, 3]] } } })
    expect(y(50, 5)).toBeCloseTo(2, 5); expect(y(50, 9)).toBeNull(); expect(y(50, 50)).toBeNull()
  })
})
