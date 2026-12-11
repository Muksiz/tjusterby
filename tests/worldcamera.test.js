// The map's camera and day (issue #140): home, the follow chip's order, and the sun through the day.
import { test, expect, describe } from 'bun:test'
import { homeView, followNext, FOLLOW_ORDER, FOLLOW_KINDS, boughtToFollow, nearestIndex, followDirIndex, ARROW_DIRS } from '../src/world/camera.js'
import { sunAt, SKY } from '../src/world/sky.js'
import { DAY_T, NIGHT_T } from '../src/world/daytime.js'

describe('home', () => {
  test('a wide window sees more than a narrow one, both over Tjusterby', () => {
    const wide = homeView(10, 20, { w: 1200, h: 700 }), narrow = homeView(10, 20, { w: 380, h: 700 })
    expect([wide.x, wide.z]).toEqual([10, 20]); expect([narrow.x, narrow.z]).toEqual([10, 20])
    expect(wide.dist).toBeGreaterThan(narrow.dist)
  })
})

describe('the follow chip', () => {
  const v = (kind, d) => ({ o: { kind, d }, kind, d })
  const list = [v('buss', 30), v('buss', 10), v('traktor', 5), v('flyg', 1), v('dumper-jok', 2)]
  test('nothing to follow: null', () => {
    expect(followNext([], null, 1)).toBeNull()
  })
  test('from nothing, the first kind there is, and its nearest', () => {
    expect(followNext(list, null, 1)).toEqual({ kind: 'traktor', d: 5 })
    expect(followNext(list, null, -1)).toEqual({ kind: 'flyg', d: 1 })
  })
  test('on to the next kind in order, round at the ends', () => {
    expect(followNext(list, 'traktor', 1).kind).toBe('dumper-jok')
    const bus = followNext(list, 'dumper-jok', 1)
    expect(bus).toEqual({ kind: 'buss', d: 10 })
    expect(followNext(list, 'flyg', 1).kind).toBe('traktor')
    expect(followNext(list, 'traktor', -1).kind).toBe('flyg')
  })
  test('a kind with none left goes on from where it would be', () => {
    // (lastbil comes between bonde and dumper-ifk)
    expect(FOLLOW_ORDER.indexOf('lastbil')).toBeLessThan(FOLLOW_ORDER.indexOf('dumper-jok'))
    expect(followNext(list, 'lastbil', 1).kind).toBe('dumper-jok')
    expect(followNext(list, 'lastbil', -1).kind).toBe('traktor')
  })
})

describe('the sun', () => {
  test('midday is day, midnight is night', () => {
    const d = sunAt(DAY_T), n = sunAt(NIGHT_T)
    expect(d.night).toBe(0); expect(d.up).toBeGreaterThan(.99)
    expect(n.night).toBe(1); expect(n.up).toBe(0)
  })
  test('the light comes from above, never under the horizon, as a unit vector', () => {
    for (let t = 0; t < 1; t += .01) {
      const { dir, night, dusk } = sunAt(t)
      expect(Math.hypot(...dir)).toBeCloseTo(1, 6)
      expect(dir[1]).toBeGreaterThan(.1)
      expect(night).toBeGreaterThanOrEqual(0); expect(night).toBeLessThanOrEqual(1)
      expect(dusk).toBeGreaterThanOrEqual(0); expect(dusk).toBeLessThanOrEqual(1)
    }
  })
  test('the sun goes across the sky: east in the morning, west in the evening', () => {
    expect(sunAt(.05).dir[0]).toBeGreaterThan(0); expect(sunAt(.65).dir[0]).toBeLessThan(0)
  })
  test('dusk is when the sun is low, not at midday', () => {
    const ts = Array.from({ length: 100 }, (_, i) => i / 100)
    const peak = ts.reduce((b, t) => sunAt(t).dusk > sunAt(b).dusk ? t : b, 0)
    expect(sunAt(peak).dusk).toBeGreaterThan(.8)
    expect(Math.abs(sunAt(peak).sinE)).toBeLessThan(.3)
    expect(sunAt(DAY_T).dusk).toBeLessThan(.05)
  })
  test('every theme has a sky by day, at night and at dusk', () => {
    for (const k of ['green', 'light', 'oled']) expect(SKY[k]).toHaveLength(3)
  })
})

describe('following a vehicle just bought (issue #186)', () => {
  const car = (kind, jokerit = false) => ({ userData: { kind, jokerit } })
  test('the first of its kind on the main board', () => {
    const old = car('buss'), nu = car('lastbil')
    expect(boughtToFollow(new Set([old]), [old, nu], 'main')).toBe(nu)
  })
  test('not another of a kind already there, unless it wears Jokerit\'s sticker', () => {
    const a = car('dumper'), b = car('dumper'), j = car('dumper', true)
    expect(boughtToFollow(new Set([a]), [a, b], 'main')).toBeNull()
    expect(boughtToFollow(new Set([a]), [a, b, j], 'main')).toBe(j)
  })
  test('nothing while the player is in Lovisa', () => {
    expect(boughtToFollow(new Set(), [car('lastbil')], 'lovisa')).toBeNull()
  })
  test('only the kinds the camera follows', () => {
    expect(FOLLOW_KINDS).not.toContain('sopbil')
    expect(boughtToFollow(new Set(), [car('sopbil')], 'main')).toBeNull()
    const t = car('traktor')
    expect(boughtToFollow(new Set(), [car('sopbil'), t], 'main')).toBe(t)
  })
})

describe('Space and the arrows: which vehicle to follow', () => {
  const list = [{ x: 10, z: 0 }, { x: -3, z: 1 }, { x: 0, z: 30 }, { x: 500, z: 0 }]
  test('Space follows the vehicle nearest the middle of the view, none if all are too far', () => {
    expect(nearestIndex(list, 0, 0)).toBe(1)
    expect(nearestIndex(list, 480, 0)).toBe(3)
    expect(nearestIndex(list, 2000, 2000)).toBe(-1)
    expect(nearestIndex([], 0, 0)).toBe(-1)
  })
  test('an arrow goes to the nearest vehicle that way on the screen, the one followed and those behind skipped', () => {
    // (the camera south of the point it looks at, theta 0: up the screen is -z, right is +x)
    const up = ARROW_DIRS.ArrowUp(0), right = ARROW_DIRS.ArrowRight(0), left = ARROW_DIRS.ArrowLeft(0), down = ARROW_DIRS.ArrowDown(0)
    expect(up[0]).toBeCloseTo(0); expect(up[1]).toBeCloseTo(-1); expect(right[0]).toBeCloseTo(1)
    const cars = [{ x: 0, z: 0 }, { x: 20, z: 2 }, { x: 12, z: -40 }, { x: -15, z: 0 }, { x: 0, z: -25 }, { x: 0, z: 18 }]
    const at = cars[0]
    expect(followDirIndex(cars, at, right)).toBe(1)
    expect(followDirIndex(cars, at, left)).toBe(3)
    // (straight up the screen beats one nearer as the crow flies but well off to the side)
    expect(followDirIndex(cars, at, up)).toBe(4)
    expect(followDirIndex(cars, at, down)).toBe(5)
  })
  test('nothing that way within 60°, or only too far: nowhere to go', () => {
    const cars = [{ x: 0, z: 0 }, { x: 5, z: -20 }, { x: 900, z: 0 }]
    expect(followDirIndex(cars, cars[0], [1, 0])).toBe(-1)
    // (a turned camera turns the arrows with it: theta π/2, the camera east of the point, up the screen is -x)
    const up = ARROW_DIRS.ArrowUp(Math.PI / 2)
    expect(followDirIndex([{ x: -30, z: 1 }, { x: 30, z: 0 }], { x: 0, z: 0 }, up)).toBe(0)
  })
})
