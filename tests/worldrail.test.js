// Östbanan on the map (issue #144): the line's height over this map's ground as it is (src/world/rail.js),
// up on a viaduct over the big roads and the water, level with the small streets, and on an embankment elsewhere.
import { test, expect, describe } from 'bun:test'
import { railProfile, pointGrid, RAIL_CLEAR, RAIL_GRADE } from '../src/world/rail.js'
import { railOn } from '../src/world/board.js'
import { underRail } from '../src/world/mapedit.js'

// a straight line west to east, 1.5 apart, 600 long
const line = Array.from({ length: 401 }, (_, i) => [i * 1.5, 0])
// bumpy ground (a few units up and down), a big road crossing at x 300 and a small street at x 120, a brook at x 480
const ground = x => 2 + Math.sin(x / 7) * 1.5 + Math.sin(x / 31) * 2
const roadAt = x => Math.abs(x - 300) < 5 ? { y: ground(300, 0) + .2, big: true } : Math.abs(x - 120) < 3 ? { y: ground(120, 0) + .1, big: false } : null
const water = x => Math.abs(x - 480) < 4
const R = railProfile(line, { ground, roadAt: x => roadAt(x), water: x => water(x) })
const at = x => R.y[Math.round(x / 1.5)]

describe('the line over the ground', () => {
  test('never under the ground', () => {
    line.forEach(([x], i) => expect(R.y[i]).toBeGreaterThanOrEqual(ground(x, 0) + .5))
  })
  test('over a big road by a bridge, its clearance', () => {
    expect(at(300)).toBeGreaterThanOrEqual(ground(300, 0) + .2 + RAIL_CLEAR - .01)
    expect(R.deck[200]).toBe(1)
    expect(R.bankAt(300, 0)).toBe(null)
  })
  test('up to it and down again no steeper than a railway climbs', () => {
    // (on the ramps either side of the road's bridge, where it is up off the ground: not where it follows the ground's
    // own slopes, which may be steeper)
    let worst = 0
    for (let i = 1; i < line.length; i++) {
      const x = line[i][0]
      if (Math.abs(x - 300) < 100 && Math.abs(x - 300) > 8 && R.y[i] > ground(x, 0) + 1.5) worst = Math.max(worst, Math.abs(R.y[i] - R.y[i - 1]) / 1.5)
    }
    expect(worst).toBeGreaterThan(0)
    expect(worst).toBeLessThan(RAIL_GRADE * 1.3)
    // (and the climb reaches well out from the road)
    expect(at(300 - 40)).toBeGreaterThan(ground(260, 0) + 2)
  })
  test('level with a small street on gentle ground', () => {
    const flat = x => 2 + Math.sin(x / 90)
    const Q = railProfile(line, { ground: flat, roadAt: x => Math.abs(x - 120) < 3 ? { y: flat(120, 0) + .1, big: false } : null })
    expect(Math.abs(Q.y[80] - (flat(120, 0) + .4))).toBeLessThan(.2)
    expect(Q.deck[80]).toBe(0)
  })
  test('over a small street by a bridge where the ground round it is too steep to come down to it', () => {
    // (the bumpy ground: the line rides over its dips, so it cannot come down to the street in one)
    expect(at(120)).toBeGreaterThanOrEqual(ground(120, 0) + .1 + RAIL_CLEAR - .01)
    expect(R.deck[80]).toBe(1)
  })
  test('over the water by a bridge', () => {
    expect(at(480)).toBeGreaterThanOrEqual(ground(480, 0) + 3.5 - .01)
  })
  test('on an embankment elsewhere: its top under the track', () => {
    const b = R.bankAt(60, 1)
    expect(b).not.toBe(null)
    expect(b).toBeCloseTo(at(60) - .6, 5)
    // (none off the line)
    expect(R.bankAt(60, 30)).toBe(null)
  })
})

describe('the lookups', () => {
  test('the height at the nearest point, and how far from the line', () => {
    expect(R.railY(150.2, 3)).toBe(at(150))
    expect(R.railD(150, 3)).toBeCloseTo(3)
    expect(R.railD(150, 0)).toBeCloseTo(0)
    expect(R.railD(150, 300)).toBe(99)
  })
  test('points by where they are', () => {
    const near = pointGrid([[0, 0], [10, 0], [100, 100]], 8), hit = []
    near(2, 1, 12, k => hit.push(k))
    expect(hit.sort()).toEqual([0, 1])
  })
})

test('a higher approach keeps the bridge deck across the whole river and lower road', () => {
  const profile = railProfile(line, {
    ground: () => 0, water: x => x >= 150 && x <= 180,
    roadAt: x => x === 120 || x === 195 ? { y: x === 120 ? 5 : 0, big: true } : null,
  })
  for (let x = 150; x <= 180; x += 1.5) expect(profile.bankAt(x, 0)).toBeNull()
  expect(profile.bankAt(195, 0)).toBeNull()
})

describe('what is drawn across it in the map editor', () => {
  const lay = (roads, segs, lanes) => {
    const L = { height: () => 2, roads }
    return { L, R: railOn(L, { segs }, line, () => false, { lanes }) }
  }
  const across = Array.from({ length: 61 }, (_, i) => [300, i - 30]), over = L => L.railY(300, 0) - 2
  const road = [{ kind: 'road', w: 4.8, segs: ['a'], line: across }]
  test('a small street of the map is crossed level, one drawn is bridged', () => {
    expect(over(lay(road, { a: { cls: 'residential' } }).L)).toBeLessThan(1)
    const { L, R } = lay(road, { a: { built: true } })
    expect(over(L)).toBeGreaterThanOrEqual(RAIL_CLEAR - .01)
    expect(R.bankAt(300, 0)).toBe(null)
  })
  test('and a small road, but not one that only ends near it', () => {
    const lane = (...pts) => [{ w: 2.2, pts }]
    const { L, R } = lay([], {}, lane([300, -30], [300, 30]))
    expect(over(L)).toBeGreaterThanOrEqual(RAIL_CLEAR - .01)
    // (no embankment on it where it goes aslant either)
    const slant = lay([], {}, lane([270, -12], [330, 12])).R
    for (let x = 285; x <= 315; x += 1.5) expect(slant.bankAt(x, 0)).toBe(null)
    expect(R.bankAt(200, 0)).not.toBe(null)
    expect(over(lay([], {}, lane([300, 5], [300, 30])).L)).toBeLessThan(1)
  })
  test('may lie under it, but not along it or in a cutting', () => {
    const railD = (x, z) => Math.abs(z)
    expect(underRail([[0, -30], [0, 30]], 2.2, { railD })).toEqual({ over: true, error: null })
    expect(underRail([[0, 20], [90, 20]], 2.2, { railD })).toEqual({ over: false, error: null })
    expect(underRail([[0, 0], [90, 0]], 2.2, { railD }).error).toContain('för långt')
    expect(underRail([[0, -30], [0, 30]], 2.2, { railD, dug: () => true }).error).toContain('skärning')
  })
})
