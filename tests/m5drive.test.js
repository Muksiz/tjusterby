import { describe, expect, test } from 'bun:test'
import { M5, RATIOS, createBox, boxStep, rpmAt } from '../src/world/m5drive.js'
import { CAR, KMH, createCar, createSurface, driveStep, solidGrid } from '../src/world/walk.js'

const env = { solids: solidGrid([]), surface: createSurface({ ground: () => 0 }), water: () => false, bounds: null }
const DT = 1 / 60
function flatOut(seconds) {
  const car = createCar(0, 0, 0, 0), at = {}, gears = [1]
  let most = 0
  for (let t = DT; t < seconds; t += DT) {
    driveStep(car, { f: 1, s: 0 }, DT, env)
    const kmh = car.v * KMH
    most = Math.max(most, kmh)
    for (const k of [100, 200, 304.9]) if (at[k] === undefined && kmh >= k) at[k] = t
    if (car.box.gear !== gears.at(-1)) gears.push(car.box.gear)
  }
  return { car, at, gears, most }
}

describe("the M5's drivetrain", () => {
  test("pulls as the real car: 0–100 in 3.5 s, 0–200 in 10.9 s, on to 305 km/h and no further", () => {
    const { at, most } = flatOut(60)
    expect(at[100]).toBeCloseTo(3.5, 0)
    expect(Math.abs(at[100] - 3.5)).toBeLessThan(.2)
    expect(Math.abs(at[200] - 10.9)).toBeLessThan(.4)
    expect(at[304.9]).toBeLessThan(45)
    expect(most).toBeLessThanOrEqual(305 + 1e-9)
    expect(CAR.top * KMH).toBeCloseTo(305, 9)
  })
  test('changes up one gear at a time near the red line, without hunting', () => {
    const { gears, car } = flatOut(60)
    expect(gears).toEqual([1, 2, 3, 4, 5, 6])
    expect(car.box.rpm).toBeLessThan(M5.redline)
  })
  test('changes down under braking, takes R backing, and idles standing', () => {
    const box = createBox()
    let gear = box.gear = 7
    for (let kmh = 250; kmh > 0; kmh -= 1) {
      boxStep(box, kmh, -1, .1)
      expect(box.gear).toBeLessThanOrEqual(gear)
      gear = box.gear
    }
    expect(gear).toBe(1)
    boxStep(box, -10, -1, DT)
    expect(box.gear).toBe(-1)
    boxStep(box, 0, 0, DT)
    expect(box.gear).toBe(1)
    expect(box.rpm).toBe(M5.idle)
  })
  test('kicks down when the gas goes down at cruising revs', () => {
    const box = createBox()
    box.gear = RATIOS.length
    for (let i = 0; i < 300; i++) boxStep(box, 100, 1, DT)
    expect(box.gear).toBeLessThan(5)
    expect(rpmAt(100, box.gear)).toBeLessThan(M5.shiftUp)
  })
})

test('backfires at every change, and in a burst when the gas is let go at revs, then falls quiet', () => {
  const car = createCar(0, 0, 0, 0)
  let changes = 0, gear = 1
  for (let t = 0; t < 9; t += DT) {
    driveStep(car, { f: 1, s: 0 }, DT, env)
    if (car.box.gear !== gear) { changes++; gear = car.box.gear; expect(car.box.bangAge).toBeLessThan(DT) }
  }
  expect(changes).toBeGreaterThan(2)
  expect(car.box.bangs).toBe(changes)
  const before = car.box.bangs
  for (let t = 0; t < .8; t += DT) driveStep(car, { f: 0, s: 0 }, DT, env)
  expect(car.box.bangs).toBeGreaterThan(before + 3)
  for (let t = 0; t < 2; t += DT) driveStep(car, { f: 0, s: 0 }, DT, env)
  const after = car.box.bangs, g = car.box.gear
  for (let t = 0; t < .5; t += DT) driveStep(car, { f: 0, s: 0 }, DT, env)
  expect(car.box.bangs - after).toBeLessThanOrEqual(g - car.box.gear)
})

test('a change of gear does not check the car: it only ever gains speed with the gas down', () => {
  const car = createCar(0, 0, 0, 0)
  let last = 0, gain = Infinity
  for (let t = 0; t < 8; t += DT) {
    driveStep(car, { f: 1, s: 0 }, DT, env)
    if (t > 1.5) { expect(car.v - last).toBeGreaterThan(0); expect(car.v - last).toBeLessThanOrEqual(gain + 1e-9); gain = car.v - last }
    last = car.v
  }
})

describe('traction and drifting', () => {
  function corner(wet, winter, handbrake = false) {
    const track = { ...env, wet, winter }, car = createCar(0, 0, 0)
    car.v = 16
    let onset = Infinity
    for (let frame = 1; frame <= 36; frame++) {
      driveStep(car, { f: 1, s: 1, handbrake }, DT, track)
      if (Math.abs(car.slip) > .04) onset = Math.min(onset, frame)
    }
    return { car, onset }
  }

  test('the same turn breaks traction first on snow, then in rain, then on dry asphalt', () => {
    const snow = corner(0, 1), rain = corner(1, 0), dry = corner(0, 0)
    expect(snow.onset).toBeLessThan(rain.onset)
    expect(rain.onset).toBeLessThan(dry.onset)
    expect(snow.car.grip).toBeCloseTo(.45)
    expect(rain.car.grip).toBeCloseTo(.68)
    expect(Math.abs(snow.car.slip)).toBeGreaterThan(Math.abs(rain.car.slip))
    expect(rain.car.skid).toBeGreaterThan(dry.car.skid)
    expect(snow.car.v).toBeLessThan(rain.car.v)
  })

  test('a handbrake turn slides outwards and countersteering restores grip', () => {
    const { car } = corner(0, 0, true)
    expect(car.slip).toBeLessThan(-.5)
    expect(Math.abs(Math.atan2(car.z, car.x))).toBeLessThan(Math.abs(car.h) / 2)
    for (let i = 0; i < 24; i++) driveStep(car, { f: 0, s: -1 }, DT, env)
    expect(Math.abs(car.slip)).toBeLessThan(.18)
    for (let i = 0; i < 120; i++) driveStep(car, { f: 0, s: 0, handbrake: true }, DT, env)
    expect(car.v).toBe(0)
    expect(car.slip).toBe(0)
    expect(car.skid).toBe(0)
  })

  test('the tyres sample gravel, terrain and the correct bridge deck', () => {
    const road = (y, seg) => ({ w: 6, line: [-20, 20].map(x => Object.assign([x, 0], { y, seg })) })
    const surface = createSurface({ ground: () => 0, roads: [road(5, 'upper'), road(0, 'lower')],
      segments: { upper: { type: 'motorvag' }, lower: { type: 'grus' } } })
    function at(z, y) {
      const car = createCar(0, z, y)
      driveStep(car, { f: 1, s: 0 }, DT, { ...env, surface })
      return car
    }
    const below = at(0, 0), above = at(0, 5), outside = at(5, 0)
    expect(below.surface).toBe('gravel')
    expect(above.surface).toBe('asphalt')
    expect(outside.surface).toBe('ground')
    expect(outside.grip).toBeLessThan(below.grip)
    expect(below.grip).toBeLessThan(above.grip)
  })
})
