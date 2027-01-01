// The player's car in deep water (src/world/sink.js, walk.js, firstperson.js): it goes in, stalls and stays on the bottom,
// the player gets out on the shore, and it is there still until it is called home. Never from a bridge.
import '../scripts/lib/canvas-stub.js'
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { createFirstPerson } from '../src/world/firstperson.js'
import { inWater, sink, sinkAll, sinkStep } from '../src/world/sink.js'
import { DEEP, KMH, createCar, createSurface, driveStep, solidGrid } from '../src/world/walk.js'
import { HOME_SLOTS, carsOut, freshCars, freshGarage, place, recall } from '../src/story/cars.js'

const DT = 1 / 60
// a beach along x = 20: the bottom slopes down from there to `deep` under the water, whose surface is at `top`
const beach = ({ top = 0, slope = .25, deep = 6 } = {}) => x => top + (x < 20 ? .2 : Math.max(-deep, .2 - (x - 20) * slope))
const line = pts => ({ w: 6, line: pts.map(([x, z, y]) => Object.assign([x, z], { y, w: 6 })) })
const wetOf = (ground, top = 0) => ({ water: x => x > 20 && top - ground(x) > DEEP, level: x => x > 20 ? top : -Infinity })
const envOf = (ground, { top = 0, roads = [], solids = [] } = {}) => ({ solids: solidGrid(solids), surface: createSurface({ ground, roads }), bounds: null, ...wetOf(ground, top) })
function into(env, kmh = 40, h = 0, x0 = 10) {
  const car = createCar(x0, 0, env.surface.at(x0, 0), h, 'supra')
  car.v = kmh / KMH
  for (let i = 0; i < 1200 && !car.sunk; i++) { const { x, z } = car; driveStep(car, { f: 1, s: 0 }, DT, env); if (inWater(car, env)) sink(car, x, z) }
  return car
}

describe('into the water', () => {
  test('from a beach: it stalls, and ends whole under the surface, standing on the bottom', () => {
    for (const top of [0, 31.5]) for (const kmh of [5, 40, 160]) {
      const g = beach({ top }), env = envOf(g, { top }), car = into(env, kmh)
      expect(car.sunk).toBeTruthy(); expect(car.box.rpm).toBe(0)
      let v = Infinity
      for (let i = 0; i < 60 * 25; i++) { sinkStep(car, DT, env); expect(Math.abs(car.v)).toBeLessThanOrEqual(v); v = Math.abs(car.v); expect(car.y).toBeGreaterThanOrEqual(Math.min(g(car.x - 1.2), g(car.x + 1.2)) - .01) }
      expect(car.sunk.rest).toBe(true); expect(car.v).toBe(0)
      expect(top - car.y).toBeGreaterThan(1.5); expect(car.y).toBeCloseTo(g(car.x), 0)
    }
  })
  test('it floats first, nose down, and the same at 30 frames a second', () => {
    const g = beach({ slope: 4 }), ends = []
    for (const dt of [1 / 30, 1 / 144]) {
      const env = envOf(g), car = into(env, 60)
      let t = 0
      for (; t < 1; t += dt) sinkStep(car, dt, env)
      expect(car.y).toBeGreaterThan(-1.6)
      for (; t < 4; t += dt) sinkStep(car, dt, env)
      expect(car.pitch).toBeLessThan(-.1)
      sinkAll(car, env); ends.push(car)
    }
    expect(ends[0].x).toBeCloseTo(ends[1].x, 0); expect(ends[0].y).toBeCloseTo(-6, 1)
  })
  test('off a quay, and backwards', () => {
    const quay = x => x < 20 ? 1 : -5
    expect(into(envOf(quay), 30).sunk).toBeTruthy()
    const env = envOf(beach()), car = createCar(14, 0, .2, Math.PI, 'supra')
    for (let i = 0; i < 1200 && !car.sunk; i++) { const { x, z } = car; driveStep(car, { f: -1, s: 0 }, DT, env); if (inWater(car, env)) sink(car, x, z) }
    expect(car.sunk).toBeTruthy(); expect(car.v).toBeLessThan(0); expect(car.sunk.shore.x).toBeLessThan(car.x)
  })
  test('a wall in the water stops it', () => {
    const env = envOf(beach(), { solids: [{ x: 32, z: 0, w: 2, d: 60, a: 0 }] }), car = into(env, 90)
    for (let i = 0; i < 1500; i++) sinkStep(car, DT, env)
    expect(car.x).toBeLessThan(31); expect(car.sunk.rest).toBe(true)
  })
  test('a car on a bridge is not in the water, nor gets over its side', () => {
    const g = x => x < 20 || x > 80 ? 0 : -3, road = line([[0, 0, 0], [20, 0, 1.2], [80, 0, 1.2], [100, 0, 0]])
    const env = { ...envOf(g, { roads: [road] }), water: x => x > 20 && x < 80, level: x => x > 20 && x < 80 ? 0 : -Infinity }, car = createCar(0, 0, 0, 0, 'supra')
    for (let i = 0; i < 1200 && car.x < 95; i++) { driveStep(car, { f: 1, s: 0 }, DT, env); expect(inWater(car, env)).toBe(false) }
    expect(car.x).toBeGreaterThan(94)
    const off = createCar(50, 0, 1.2, -Math.PI / 2, 'supra')
    for (let i = 0; i < 300; i++) { driveStep(off, { f: 1, s: 0 }, DT, env); expect(inWater(off, env)).toBe(false) }
    expect(Math.abs(off.z)).toBeLessThan(3)
  })
})

describe('the player in it', () => {
  const node = () => ({ addEventListener() {}, removeEventListener() {}, requestPointerLock() {} })
  const keep = { add: globalThis.addEventListener, doc: document.addEventListener }
  beforeAll(() => { globalThis.addEventListener = () => {}; document.addEventListener = () => {} })
  afterAll(() => { globalThis.addEventListener = keep.add; document.addEventListener = keep.doc })
  function setup(extra = {}) {
    const g = beach(), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1.6), held = new Set(), splashes = [], fades = []
    const fp = createFirstPerson({
      scene, camera, controls: { target: new THREE.Vector3(), enabled: true, minDistance: 8, update() {} }, el: node(), reduce: true, hooks: { onSplash: k => splashes.push(k) }, keys: { held, fast: false, clear() { held.clear() } },
      ground: g, ...wetOf(g), roads: () => [line([[-200, 20, .2], [15, 20, .2]])], segments: () => ({}), solids: () => [], bounds: { x0: -5000, z0: -5000, x1: 5000, z1: 5000 },
      weather: { wet: 0 }, winter: () => 0, night: () => 0, board: () => 'main', between: () => false, fade: f => { fades.push(f); f() }, letGo() {}, fov: f => { camera.fov = f }, ...extra,
    })
    const run = secs => { for (let t = 0; t < secs; t += DT) fp.frame(DT) }
    const swim = () => { fp.setCars({ m5: null, supra: { x: 8, z: 0, h: 0 } }); fp.drive('supra', true); held.add('fwd'); run(4) }
    return { fp, held, run, swim, splashes, fades, g }
  }
  test('sits under the water, dead still, whatever is pressed, and is not carried to the road', () => {
    const { fp, held, run, swim, splashes, fades } = setup()
    swim(); run(20)
    expect(splashes.length).toBe(1); expect(fp.mode).toBe('drive'); expect(fp.state().car.sunk).toBe(true)
    expect(fp.audibleCar).toBe(null); expect(fp.carsHere).toEqual([]); expect(fp.under).toBe(true)
    const at = fp.cars().supra
    run(5); held.clear(); held.add('back'); run(5)
    expect(fp.cars().supra).toEqual(at); expect(at.sunk).toBe(true); expect(fades.length).toBe(0)
  })
  test('gets out on the shore, and can\'t get in again; the car goes on sinking', () => {
    const { fp, run, swim, g } = setup()
    swim(); fp.toggleCar()
    expect(fp.mode).toBe('walk')
    const me = fp.state().me
    expect(-g(me.x)).toBeLessThan(DEEP); expect(me.x).toBeGreaterThan(12)
    run(25); expect(fp.state().car.y).toBeLessThan(-1.5)
    expect(fp.near).toBe(null); fp.toggleCar(); expect(fp.mode).toBe('walk')
  })
  test('left for the map in the car, it stays there, and the way back is on foot on the shore', () => {
    const { fp, swim, g } = setup()
    swim(); fp.leave(true)
    const at = fp.cars().supra
    expect(at.sunk).toBe(true); expect(-g(at.x)).toBeGreaterThan(1.5)
    expect(fp.drive('supra', true)).toBe(true); expect(fp.mode).toBe('walk'); expect(-g(fp.state().me.x)).toBeLessThan(DEEP)
  })
  test('there still when the map is opened again, until it is recalled', () => {
    const { fp, swim, run } = setup(), S = { cars: freshCars(), garage: { ...freshGarage(), chosen: 'supra' } }
    swim(); fp.leave(true)
    place(S, 'supra', fp.cars().supra)
    expect(S.cars.supra.sunk).toBe(true)
    const next = setup()
    next.fp.setCars({ m5: null, ...JSON.parse(JSON.stringify(carsOut(S))) })
    expect(next.fp.cars().supra.sunk).toBe(true)
    expect(next.fp.drive('supra', true)).toBe(true); expect(next.fp.mode).toBe('walk')
    next.run(1); expect(next.fp.near).toBe(null)
    expect(recall(S)).toBe(true); expect(carsOut(S).supra).toEqual(HOME_SLOTS.supra)
    fp.setCars({ m5: null, ...carsOut(S) }); run(.1)
    expect(fp.cars().supra.sunk).toBe(undefined)
  })
})
