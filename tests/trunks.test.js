// The trees as something to walk and drive into (src/world/trunks.js), with walk.js's real walker, car and camera.
import { test, expect, describe } from 'bun:test'
import { createTrunks, withTrunks, trunkR } from '../src/world/trunks.js'
import { plantChunk, ALPHA_FOREST, TRUNK_R } from '../src/world/forest.js'
import { CHUNK } from '../src/world/lod.js'
import { yardPlans, THINGS } from '../src/world/yards.js'
import { rng } from '../src/world/geo.js'
import { WALKER, CAR, KMH, solidGrid, createSurface, createWalker, walkStep, createCar, driveStep, createChase, chaseStep, freeSpot } from '../src/world/walk.js'

const DT = 1 / 60, FAR = { x0: -1e4, z0: -1e4, x1: 1e4, z1: 1e4 }
// a source of the trees listed
const listed = (trees, more = {}) => ({ size: CHUNK, version: 0, treesOf: (ci, cj) => trees.filter(t => Math.floor(t.x / CHUNK) === ci && Math.floor(t.z / CHUNK) === cj), ...more })
const envOf = (sources, solids = []) => {
  const walls = solidGrid(solids)
  return { walls, solids: withTrunks(walls, createTrunks(sources)), surface: createSurface({ ground: () => 0 }), water: () => false, bounds: FAR }
}
const woods = () => {
  const plant = (ci, cj) => plantChunk(ci, cj, { kindAt: () => ALPHA_FOREST, roadD: () => 99, water: () => false, houses: { free: () => true }, rect: FAR })
  return { size: CHUNK, version: 0, treesOf: plant }
}

describe('the trunks', () => {
  test('the same answers as going through every tree, over the squares\' borders and west and north of 0 too', () => {
    const src = woods(), T = createTrunks([src]), all = [], r = rng(5)
    for (let i = -2; i < 2; i++) for (let j = -2; j < 2; j++) all.push(...src.treesOf(i, j))
    let hits = 0
    for (let n = 0; n < 3000; n++) {
      // (half of them close to a border)
      const near = n % 2, x = near ? r.int(-1, 1) * CHUNK + r.range(-2, 2) : r.range(-200, 200), z = r.range(-200, 200), R = r.range(.2, 1.2)
      const want = all.some(t => Math.hypot(t.x - x, t.z - z) < trunkR(t) + R)
      expect(T.hit(x, z, R)).toBe(want)
      hits += want
    }
    expect(hits).toBeGreaterThan(200)
  })
  test('trees that changed are looked up again, and a felled one is in nobody\'s way', () => {
    const trees = [{ x: 5, z: 5, kind: 0, s: 1 }]
    let up = true
    const src = listed(trees, { stands: () => up }), T = createTrunks([src])
    expect(T.hit(5, 5, .3)).toBe(true)
    up = false
    expect(T.hit(5, 5, .3)).toBe(false)
    up = true
    trees.length = 0; src.version++
    expect(T.hit(5, 5, .3)).toBe(false)
  })
  test('a square is planted once, however often it is asked about', () => {
    let n = 0
    const src = woods(), T = createTrunks([{ ...src, treesOf: (...a) => { n++; return src.treesOf(...a) } }])
    for (let i = 0; i < 500; i++) T.hit(20 + i % 80, 60, 1)
    expect(n).toBe(1)
  })
  test('the gardens\' apple trees, where the yards have them', () => {
    const houses = Array.from({ length: 12 }, (_, i) => ({ kind: 'house', style: 'egnahem', x: i * 40, z: 7, w: 10, d: 8, a: 0, h: 5 }))
    const Y = yardPlans(houses, { free: () => true }), T = createTrunks([Y.trunkSource])
    const apples = houses.flatMap(h => Y.plan(h)).filter(p => THINGS[p[0]] === 'apple')
    expect(apples.length).toBeGreaterThan(3)
    for (const [, x, z] of apples) { expect(T.hit(x, z, .1)).toBe(true); expect(T.hit(x + .6, z, .1)).toBe(false) }
    const v = Y.trunkSource.version
    Y.forget(houses[0])
    expect(Y.trunkSource.version).not.toBe(v)
  })
})

describe('in first person', () => {
  const spruce = { x: 20, z: 0, kind: 0, s: 1.2 }
  test('nobody walks through a tree, but round it', () => {
    const env = envOf([listed([spruce])]), me = createWalker(16, .1, 0, -Math.PI / 2)
    for (let i = 0; i < 240; i++) {
      walkStep(me, { f: 1, s: 0, run: true }, DT, env)
      expect(Math.hypot(me.x - spruce.x, me.z - spruce.z)).toBeGreaterThan(TRUNK_R[0] * 1.2 + WALKER.r * .9)
    }
    expect(me.x).toBeGreaterThan(22)
  })
  test('a car stops at a tree at any speed, damaged, and a fast one is a wreck', () => {
    for (const kmh of [20, 50, 120, 350]) {
      const env = envOf([listed([spruce])]), car = createCar(14, 0, 0, 0)
      car.v = kmh / KMH
      let crashed = false
      for (let i = 0; i < 180; i++) {
        driveStep(car, { f: 0, s: 0 }, DT, env)
        crashed ||= car.crashed
        for (const e of [1, -1]) expect(Math.hypot(car.x + Math.cos(car.h) * CAR.axle * e - spruce.x, car.z - Math.sin(car.h) * CAR.axle * e - spruce.z)).toBeGreaterThan(CAR.r * .85)
      }
      expect(car.damage.total).toBeGreaterThan(0)
      expect(crashed).toBe(kmh > 100)
    }
  })
  test('without the trees the same car drives on', () => {
    const env = envOf([]), car = createCar(0, 0, 0, 0)
    car.v = 50 / KMH
    for (let i = 0; i < 180; i++) driveStep(car, { f: 0, s: 0 }, DT, env)
    expect(car.x).toBeGreaterThan(22); expect(car.damage.total).toBe(0)
  })
  test('a tree between the car and the camera doesn\'t pull it in; a house does', () => {
    const pull = env => { const cam = createChase(); chaseStep(cam, createCar(0, 0, 0, 0), DT, env); return cam.pull }
    expect(pull(envOf([listed([{ x: -4, z: 0, kind: 0, s: 1 }])]))).toBe(1)
    expect(pull(envOf([], [{ x: -4, z: 0, w: 1, d: 1, a: 0 }]))).toBeLessThan(1)
  })
  test('one lands beside a tree, not in it, and thick forest can be walked through', () => {
    const env = envOf([woods()]), t = woods().treesOf(0, 0)[200], at = freeSpot(env, t.x, t.z, WALKER.r)
    expect(env.solids.hit(at.x, at.z, WALKER.r)).toBe(false)
    const me = createWalker(at.x, at.z, 0, .3)
    for (let i = 0; i < 1200; i++) { walkStep(me, { f: 1, s: 0, run: true }, DT, env); expect(env.solids.hit(me.x, me.z, WALKER.r * .9)).toBe(false) }
    expect(Math.hypot(me.x - at.x, me.z - at.z)).toBeGreaterThan(100)
  })
})
