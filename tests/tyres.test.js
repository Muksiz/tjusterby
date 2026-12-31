import { describe, expect, test } from 'bun:test'
import { KMH, createCar, createSurface, driveStep, solidGrid } from '../src/world/walk.js'
import { bite, castor, TYRE } from '../src/world/tyres.js'

const env = { solids: solidGrid([]), surface: createSurface({ ground: () => 0 }), water: () => false, bounds: null, wet: 0, winter: 0 }
const DEG = 180 / Math.PI
const car = (kind, kmh, dsc) => { const c = createCar(0, 0, 0, 0, kind); c.v = kmh / KMH; c.box.dsc = dsc; c.box.gear = 2; return c }
// seconds of keys(t, car), at hz frames a second
function drive(c, seconds, keys, { hz = 60, ...on } = {}, each) {
  for (let i = 0; i < seconds * hz; i++) { driveStep(c, { f: 0, s: 0, ...keys(i / hz, c) }, 1 / hz, { ...env, ...on }); each?.(i / hz) }
  return c
}
// into a slide to the left with the handbrake
const flick = (c, on) => drive(c, .55, t => ({ s: -1, handbrake: t > .2 }), on)

describe('the tyres', () => {
  test('they push the more they are turned up to a peak, and less past it, the same to both sides', () => {
    const [peak] = TYRE.peak, [left] = TYRE.left
    expect(bite(peak, peak, left)).toBeCloseTo(1)
    expect(bite(peak / 3, peak, left)).toBeLessThan(.6)
    expect(bite(peak * 5, peak, left)).toBeLessThan(.7)
    expect(bite(-.3, peak, left)).toBe(-bite(.3, peak, left))
  })
  test('in an ordinary bend the car goes where it points; the front wheels only follow a real slide', () => {
    expect(castor(.08)).toBe(0)
    expect(castor(.5)).toBeLessThan(0)
    for (const kind of ['m5', 'supra', 'van']) expect(Math.abs(drive(car(kind, 60, 0), 2, () => ({ f: .3, s: -1 })).slip)).toBeLessThan(.12)
  })
})

describe('sliding', () => {
  test('a slide is held on power by steering against it, and goes on round the bend', () => {
    for (const kind of ['m5', 'supra']) {
      const c = flick(car(kind, 65, 1)), from = c.h, seen = []
      drive(c, 3, (t, c) => ({ f: c.slip * DEG > 45 ? 0 : 1, s: c.slip * DEG > 35 ? 1 : c.slip * DEG < 25 ? -1 : 0 }), {}, t => t > .5 && seen.push(c.slip * DEG))
      expect(Math.min(...seen)).toBeGreaterThan(10)
      expect(Math.max(...seen)).toBeLessThan(60)
      expect(c.h - from).toBeGreaterThan(.8)
      expect(c.v * KMH).toBeGreaterThan(25)
    }
  })
  test('off the gas and steered against, it straightens out within a second and does not swing the other way', () => {
    for (const kind of ['m5', 'supra']) for (const on of [{}, { wet: 1 }, { winter: 1 }]) {
      const c = flick(car(kind, 65, 1), on)
      expect(c.slip).toBeGreaterThan(.12)
      let other = 0
      drive(c, 1.2, (t, c) => ({ s: c.slip * DEG > 8 ? 1 : 0 }), on, () => { other = Math.min(other, c.slip) })
      expect(Math.abs(c.slip)).toBeLessThan(.06)
      expect(other).toBeGreaterThan(-.15)
    }
  })
  test('full power in a bend spins the Supra with stability control off, and not with it on', () => {
    const most = dsc => { let m = 0; const c = car('supra', 45, dsc); drive(c, 2.5, t => ({ f: t > .3 ? 1 : 0, s: -1 }), {}, () => { m = Math.max(m, Math.abs(c.slip)) }); return m }
    expect(most(1)).toBeGreaterThan(1)
    expect(most(0)).toBeLessThan(.2)
  })
  test('one that has spun round slides on backwards, slower and slower, and stops', () => {
    const c = drive(car('supra', 70, 1), 1.1, t => ({ s: -1, handbrake: t > .2 }))
    let before = Infinity
    for (let k = 0; k < 6; k++) { drive(c, .5, () => ({ handbrake: true })); const v = Math.abs(c.v); expect(v).toBeLessThanOrEqual(before); before = v }
    expect(before).toBe(0)
    expect([c.x, c.z, c.h, c.beta, c.turning].every(Number.isFinite)).toBe(true)
  })
  test('to the left and to the right alike, and nearly the same whatever the frame rate', () => {
    const run = (s, hz) => drive(car('supra', 65, 1), 1.5, t => ({ f: t > .6 ? 1 : 0, s: t < 1 ? s : 0, handbrake: t > .2 && t < .6 }), { hz })
    const l = run(-1, 60), r = run(1, 60), fast = run(-1, 144), slow = run(-1, 30)
    expect(l.h).toBeCloseTo(-r.h, 6); expect(l.z).toBeCloseTo(-r.z, 6)
    for (const c of [fast, slow]) { expect(Math.abs(c.h - l.h)).toBeLessThan(.45); expect(Math.hypot(c.x - l.x, c.z - l.z)).toBeLessThan(1.6) }
  })
})

describe('on the gas', () => {
  test('a slide with the gas held keeps its speed', () => {
    for (const kind of ['m5', 'supra']) {
      const c = flick(car(kind, 65, 1)), v = c.v
      drive(c, 3, (t, c) => ({ f: 1, s: c.slip * DEG > 34 ? 1 : c.slip * DEG < 24 ? -1 : 0 }))
      expect(c.v).toBeGreaterThan(v)
      expect(c.box.drive).toBeGreaterThan(.3)
    }
  })
  test('gas and brake together: it stands and spins its wheels, swings round its nose, and is off when the brake is let go', () => {
    for (const kind of ['m5', 'supra']) {
      const c = drive(car(kind, 0, 1), 1.5, () => ({ f: 1, brake: true }))
      expect(c.v).toBe(0); expect(c.spin).toBeGreaterThan(.8); expect(c.box.rpm).toBeGreaterThan(4500)
      expect(Math.hypot(c.x, c.z)).toBeLessThan(.01)
      drive(c, 1, () => ({ f: 1, brake: true, s: -1 }))
      expect(c.h).toBeGreaterThan(.5)
      expect(drive(c, 1, () => ({ f: 1 })).v * KMH).toBeGreaterThan(15)
    }
  })
  test('with stability control on the brake wins, and in a slide a dab of it slows the car without ending the slide', () => {
    const on = drive(car('supra', 60, 0), 2.5, () => ({ f: 1, brake: true }))
    expect(on.v).toBe(0); expect(on.spin).toBeLessThan(.05)
    const aim = c => c.slip * DEG > 35 ? 1 : c.slip * DEG < 25 ? -1 : 0, c = flick(car('supra', 75, 1))
    drive(c, .9, (t, c) => ({ f: 1, s: aim(c) })); const v = c.v
    drive(c, .6, (t, c) => ({ f: 1, brake: true, s: aim(c) }))
    expect(c.v).toBeLessThan(v); expect(c.slip).toBeGreaterThan(.12)
  })
})

describe('the clutch', () => {
  test('held down the engine revs by itself and the car only rolls; let up it goes, the wheels spinning', () => {
    for (const kind of ['m5', 'supra']) {
      const c = drive(car(kind, 0, 1), 1, () => ({ f: 1, clutch: true }))
      expect(c.v).toBe(0); expect(c.spin).toBe(0); expect(c.box.rpm).toBeGreaterThan(6000)
      let spin = 0; drive(c, .4, () => ({ f: 1 }), {}, () => { spin = Math.max(spin, c.spin) })
      expect(spin).toBeGreaterThan(.6); expect(c.v).toBeGreaterThan(.5)
      expect(drive(car(kind, 80, 1), 1, () => ({ f: 1, clutch: true })).v * KMH).toBeLessThan(80)
    }
  })
  test('a kick of it in a bend breaks the tail loose where the gas alone does not, and stability control stops that', () => {
    const tail = (kind, dsc, kick) => { let m = 0; const c = car(kind, 100, dsc); c.box.gear = 4; drive(c, 2, t => ({ f: t < 1 ? .35 : 1, s: -1, clutch: kick && t > 1 && t < 1.25 }), {}, () => { m = Math.max(m, c.slip) }); return m }
    for (const kind of ['m5', 'supra']) {
      expect(tail(kind, 1, false)).toBeLessThan(.12)
      expect(tail(kind, 1, true)).toBeGreaterThan(.25)
      expect(tail(kind, 0, true)).toBeLessThan(.15)
    }
  })
})
