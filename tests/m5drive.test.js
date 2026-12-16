import { describe, expect, test } from 'bun:test'
import { M5, RATIOS, createBox, boxStep, rpmAt } from '../src/world/m5drive.js'
import { CAR, KMH, createCar, createSurface, driveStep, solidGrid } from '../src/world/walk.js'
import { createEngineSound, engineCycle } from '../src/enginesound.js'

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

test("the engine's loop is eight firings a cycle, within full scale", () => {
  let seed = 1
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const data = engineCycle(44100, 1600, 4, rnd)
  expect(data.length).toBe(Math.round(44100 * 120 / 1600 * 4))
  let peak = 0
  for (const v of data) peak = Math.max(peak, Math.abs(v))
  expect(peak).toBeCloseTo(1, 6)
})

test('the engine sound is built only when first driven, follows the revs through a change, and falls silent', () => {
  // (a stand-in for Web Audio: every node takes every call, and remembers each parameter's last value)
  const param = () => ({ value: 0, setTargetAtTime(v) { this.value = v }, setValueAtTime(v) { this.value = v }, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} })
  const made = []
  const node = () => {
    const n = { gain: param(), frequency: param(), playbackRate: param(), Q: param(), connect: to => to, start: () => {}, stop: () => {} }
    made.push(n)
    return n
  }
  const ctx = {
    currentTime: 0, sampleRate: 8000, createGain: node, createBiquadFilter: node, createWaveShaper: node,
    createBufferSource: node, createOscillator: node, createBuffer: (_, n) => { const d = new Float32Array(n); return { getChannelData: () => d } },
  }
  const sound = createEngineSound(() => ({ ctx, out: {}, noise: {} })), car = createCar(0, 0, 0, 0)
  sound.update(null)
  expect(made).toHaveLength(0)
  const master = () => made[1].gain.value
  for (let i = 0; i < 600; i++) { driveStep(car, { f: 1, s: 0 }, DT, env); sound.update(car) }
  expect(car.box.bangs).toBeGreaterThan(2)
  expect(master()).toBeGreaterThan(0)
  for (const n of made) for (const p of [n.gain, n.frequency, n.playbackRate]) expect(Number.isFinite(p.value)).toBe(true)
  sound.update(null)
  expect(master()).toBe(0)
})
