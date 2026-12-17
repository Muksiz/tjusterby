import { describe, expect, test } from 'bun:test'
import { M5, RATIOS, createBox, driveKey, boxStep, rpmAt } from '../src/world/m5drive.js'
import { CAR, KMH, createCar, createSurface, driveStep, steerStep, steerMax, solidGrid } from '../src/world/walk.js'

const env = { solids: solidGrid([]), surface: createSurface({ ground: () => 0 }), water: () => false, bounds: null }
const DT = 1 / 60
function flatOut(seconds, launch = true) {
  const car = createCar(0, 0, 0, 0), at = {}, gears = [1]
  if (launch) for (let i = 0; i < 60; i++) driveStep(car, { f: 1, s: 0, handbrake: true }, DT, env)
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
    expect(Math.abs(at[100] - 3.5)).toBeLessThan(.025)
    expect(Math.abs(at[200] - 10.9)).toBeLessThan(.025)
    expect(at[304.9]).toBeLessThan(45)
    expect(most).toBeLessThanOrEqual(305 + 1e-9)
    expect(CAR.top * KMH).toBeCloseTo(305, 9)
  })
  test('full braking matches the measured G90 stops and takes longer in winter', () => {
    function stop(kmh, wet, winter, hz) {
      const car = createCar(0, 0, 0), track = { ...env, wet, winter }
      car.v = kmh / KMH
      for (let i = 0; i < hz * 12 && car.v > 0; i++) driveStep(car, { f: -1, s: 0 }, 1 / hz, track)
      expect(car.v).toBe(0)
      return car.x * KMH / 3.6
    }
    for (const hz of [30, 60, 120]) {
      for (const [mph, feet] of [[70, 157], [100, 324]]) {
        expect(Math.abs(stop(mph * 1.609344, 0, 0, hz) - feet * .3048)).toBeLessThan(.15)
      }
      const wet = stop(100, 1, 0, hz)
      expect(wet).toBeGreaterThan(stop(100, 0, 0, hz))
      expect(stop(100, 0, 1, hz)).toBeGreaterThan(wet)
    }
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
    for (let i = 0; i < 90; i++) boxStep(box, 0, 0, DT)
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

test('normal starts build pedal and RPM gradually, gentle gas pulls less, launch control preloads', () => {
  const full = createCar(0, 0, 0), light = createCar(0, 0, 0), staged = createCar(0, 0, 0)
  for (let i = 0; i < 60; i++) {
    driveStep(full, { f: 1, s: 0 }, DT, env)
    driveStep(light, { f: .36, s: 0 }, DT, env)
    driveStep(staged, { f: 1, s: 0, handbrake: true }, DT, env)
    if (!i) {
      expect(full.box.rpm).toBeGreaterThan(M5.idle)
      expect(full.box.rpm).toBeLessThan(850)
      expect(full.box.load).toBeLessThan(.2)
      expect(staged.box.launch).toBe(false)
    }
  }
  expect(full.box.launch).toBe(false)
  expect(light.box.load).toBeCloseTo(.36, 2)
  expect(light.v).toBeLessThan(full.v / 2)
  expect(staged.box.launch).toBe(true)
  expect(staged.v).toBe(0)
  expect(Math.abs(staged.box.rpm - M5.launch)).toBeLessThan(10)
  expect(flatOut(5).at[100]).toBeLessThan(flatOut(5, false).at[100])
  driveStep(staged, { f: 0, s: 0 }, DT, env)
  expect(staged.box.launch).toBe(false)
})

test('shifts cut torque briefly, with different timings and a thump only under load', () => {
  function change(gear, pedal) {
    const b = createBox(() => .5)
    b.pedal = pedal
    b.gear = gear
    b.rpm = 7010
    const speed = 7010 / rpmAt(1, gear)
    boxStep(b, speed, pedal, DT)
    expect(b.gear).toBe(gear + 1)
    expect(b.rpm).toBe(7010)
    boxStep(b, speed, pedal, b.duration / 2)
    return b
  }
  const low = change(1, 1), high = change(4, 1), gentle = change(1, .36)
  expect(low.duration).toBeGreaterThan(high.duration)
  expect(low.torque).toBeLessThan(.25)
  expect(gentle.torque).toBeGreaterThan(low.torque)
  expect(low.thump).toBe(true)
  expect(gentle.bangs).toBe(0)
  boxStep(low, 63, 1, low.duration)
  expect(low.torque).toBe(1)
  expect(low.rpm).toBeLessThan(5000)
})

test('downshifting blips the engine to match the lower gear without adding wheel torque', () => {
  const b = createBox()
  b.gear = 3
  b.rpm = rpmAt(50, 3)
  boxStep(b, 50, -1, DT)
  expect(b.gear).toBe(2)
  boxStep(b, 50, -1, b.duration / 2)
  expect(b.blip).toBeGreaterThan(0)
  expect(b.drive).toBe(0)
  expect(b.rpm).toBeGreaterThan(rpmAt(50, 3))
  boxStep(b, 50, -1, b.duration / 2)
  expect(b.rpm).toBeCloseTo(rpmAt(50, 2))
  expect(b.bangs).toBe(0)
})

test('lift-off can stay quiet or produce a fading cluster, depending on heat, load and RPM', () => {
  function lift(heat, history, kmh, chance) {
    const b = createBox(() => chance)
    Object.assign(b, { heat, history, rpm: rpmAt(kmh, 1), gas: true })
    boxStep(b, kmh, 0, DT)
    return b
  }
  expect(lift(1, 1, 55, .99).overrun).toBe(0)
  expect(lift(0, 1, 55, .6).overrun).toBe(0)
  expect(lift(1, .1, 55, .6).overrun).toBe(0)
  expect(lift(1, 1, 25, .6).overrun).toBe(0)
  expect(lift(1, 1, 55, .6).overrun).toBeGreaterThan(0)
  const b = lift(1, 1, 55, .15)
  while (b.overrun > 0 && !b.bangs) boxStep(b, 55, 0, DT)
  expect(b.cluster).toBeGreaterThan(0)
  const strength = b.intensity
  for (let i = 0; i < 4; i++) boxStep(b, 55, 0, DT)
  expect(b.bangs).toBe(2)
  expect(b.intensity).toBeLessThan(strength)
  boxStep(b, 55, 1, DT)
  expect(b.overrun).toBe(0)
})

test('steering gives small motorway corrections, fast centring and faster opposite lock at different rates', () => {
  function tap(speed, hz) {
    const c = createCar(0, 0, 0)
    for (let i = 0; i < hz / 10; i++) steerStep(c, 1, speed, 1 / hz)
    return c
  }
  const fast = tap(40, 60), slow = tap(6, 60)
  expect(Math.abs(fast.steer / steerMax(40))).toBeLessThan(.1)
  expect(Math.abs(slow.steer / steerMax(6))).toBeGreaterThan(.2)
  for (const hz of [30, 120]) expect(tap(40, hz).steer).toBeCloseTo(fast.steer, 8)
  for (let i = 0; i < 36; i++) steerStep(fast, 1, 40, DT)
  expect(fast.steer).toBeCloseTo(-steerMax(40))
  const opposite = { ...fast }
  for (let i = 0; i < 8; i++) {
    steerStep(fast, 0, 40, DT)
    steerStep(opposite, -1, 40, DT)
  }
  expect(opposite.steer).toBeGreaterThan(0)
  expect(fast.steer).toBeLessThan(0)
  for (let i = 0; i < 4; i++) steerStep(fast, 0, 40, DT)
  expect(fast.steer).toBe(0)
  fast.slip = -.55
  steerStep(fast, 0, 40, DT)
  expect(fast.steer).toBeGreaterThan(0)
})

describe('traction and drifting', () => {
  function corner(wet, winter, handbrake = false) {
    const track = { ...env, wet, winter }, car = createCar(0, 0, 0)
    if (handbrake) car.box.dsc = 2
    car.v = 16
    let onset = Infinity
    for (let frame = 1; frame <= 36; frame++) {
      driveStep(car, { f: 1, s: 1, handbrake }, DT, track)
      if (Math.abs(car.slip) > .04) onset = Math.min(onset, frame)
    }
    return { car, onset }
  }

  test('steering alone runs wider on snow without stepping the rear out', () => {
    for (const s of [-1, 1]) for (const f of [0, .36]) {
      let previous = Infinity
      for (const [wet, winter] of [[0, 0], [1, 0], [0, 1]]) {
        const car = createCar(0, 0, 0), track = { ...env, wet, winter }
        car.v = 16
        for (let frame = 0; frame < 60; frame++) {
          driveStep(car, { f, s }, DT, track)
          expect(car.slip).toBe(0)
        }
        expect(Math.abs(car.h)).toBeLessThan(previous)
        expect(s * car.h).toBeLessThan(0)
        previous = Math.abs(car.h)
      }
    }
  })

  test('a handbrake turn breaks loose earlier on snow than rain or dry asphalt', () => {
    const snow = corner(0, 1, true), rain = corner(1, 0, true), dry = corner(0, 0, true)
    expect(snow.onset).toBeLessThan(rain.onset)
    expect(rain.onset).toBeLessThan(dry.onset)
    expect(Math.abs(snow.car.slip)).toBeGreaterThan(.6)
  })

  test('even full power only nudges the rear out on a slippery bend', () => {
    const snow = corner(0, 1), rain = corner(1, 0), dry = corner(0, 0)
    expect(snow.onset).toBe(Infinity)
    expect(snow.car.grip).toBeCloseTo(.62)
    expect(rain.car.grip).toBeCloseTo(.74)
    expect(Math.abs(snow.car.slip)).toBeGreaterThan(Math.abs(rain.car.slip))
    expect(rain.car.skid).toBeGreaterThan(dry.car.skid)
    expect(snow.car.v).toBeLessThan(rain.car.v)
  })

  test('ordinary starts stay straight and shift in order on all surfaces', () => {
    for (const hz of [30, 60, 120]) {
      for (const [mode, wet, winter, min, max] of [
        [0, 0, 0, 4.3, 4.7], [1, 0, 0, 3.9, 4.2], [2, 0, 0, 3.7, 3.9],
        [1, 1, 0, 4.8, 5.5], [1, 0, 1, 7, 10],
      ]) {
        const car = createCar(0, 0, 0), track = { ...env, wet, winter }
        car.box.mode = mode
        const gears = [1]
        let n = 0, pitch = 0, cut = 0
        while (car.v * KMH < 100 && n < 11 * hz) {
          driveStep(car, { f: 1, s: 0 }, 1 / hz, track)
          if (car.box.gear !== gears.at(-1)) gears.push(car.box.gear)
          expect(car.h).toBe(0)
          expect(car.spin).toBe(0)
          pitch = Math.max(pitch, car.pitch)
          cut = Math.max(cut, car.box.cut)
          n++
        }
        expect(n / hz).toBeGreaterThanOrEqual(min)
        expect(n / hz).toBeLessThan(max)
        expect(gears).toEqual([1, 2, 3])
        expect(pitch).toBeGreaterThan(.015)
        expect(cut > 0).toBe(!!(wet || winter))
      }
    }
  })

  test('DSC modes progressively release the rear, launch still hooks up', () => {
    function run(dsc, launch = false) {
      const car = createCar(0, 0, 0)
      car.box.dsc = dsc
      let peak = 0
      for (let i = launch ? -60 : 0; i < 120; i++) {
        driveStep(car, { f: 1, s: 0, handbrake: i < 0 }, DT, env)
        peak = Math.max(peak, car.spin)
      }
      return peak
    }
    expect(run(0)).toBe(0)
    expect(run(1)).toBeGreaterThan(0)
    expect(run(2)).toBeGreaterThan(run(1))
    expect(run(2, true)).toBe(0)
  })

  test('putting either side on gravel produces opposite steering disturbances', () => {
    function edge(side) {
      const car = createCar(0, 0, 0)
      const surface = { at(_x, z, _top, tyre) {
        if (tyre) tyre.surface = z * side > .4 ? 'gravel' : 'asphalt'
        return 0
      } }
      for (let i = 0; i < 50; i++) driveStep(car, { f: 1, s: 0 }, DT, { ...env, surface })
      return car.h
    }
    expect(edge(1)).toBeLessThan(0)
    expect(edge(-1)).toBeCloseTo(-edge(1), 6)
  })

  test('with DSC off winter wheelspin builds under full gas, stops when lifting off, and careful throttle accelerates faster', () => {
    const winterEnv = { ...env, wet: 0, winter: 1 }
    const mashed = createCar(0, 0, 0), careful = createCar(0, 0, 0)
    mashed.box.dsc = careful.box.dsc = 2
    for (let i = 0; i < 120; i++) {
      driveStep(mashed, { f: 1, s: 0 }, DT, winterEnv)
      driveStep(careful, { f: .36, s: 0 }, DT, winterEnv)
    }
    expect(mashed.spin).toBeGreaterThan(.7)
    expect(mashed.box.gear).toBe(1)
    expect(mashed.box.rpm).toBeGreaterThan(4500)
    expect(mashed.wheelKmh).toBeGreaterThan(mashed.v * KMH + 40)
    expect(careful.spin).toBe(0)
    expect(careful.wheelKmh).toBeCloseTo(careful.v * KMH, 4)
    // Careful throttle avoids wheelspin and accelerates better on snow than holding gas floored
    expect(careful.v).toBeGreaterThan(mashed.v)
    // Letting go of the gas stops the wheels spinning quickly and wheel speed returns to road speed
    for (let i = 0; i < 15; i++) driveStep(mashed, { f: 0, s: 0 }, DT, winterEnv)
    expect(mashed.spin).toBe(0)
    expect(mashed.wheelKmh).toBeCloseTo(mashed.v * KMH, 4)
  })

  test('modern ABS keeps steering responsive while braking hard on dry and winter roads', () => {
    for (const winter of [0, 1]) {
      const track = { ...env, wet: 0, winter }
      const braked = createCar(0, 0, 0), coast = createCar(0, 0, 0)
      braked.v = coast.v = 100 / KMH
      for (let i = 0; i < 45; i++) {
        driveStep(braked, { f: -1, s: 1 }, DT, track)
        driveStep(coast, { f: 0, s: 1 }, DT, track)
      }
      // Turning right while braking hard preserves most steering authority without locking up, and engages ABS
      expect(braked.abs).toBe(true)
      expect(coast.abs).toBe(false)
      expect(braked.h).toBeLessThan(-.14)
      expect(Math.abs(braked.h)).toBeGreaterThan(Math.abs(coast.h) * .72)
      expect(Math.abs(braked.slip)).toBeLessThan(.1)
    }
  })

  test('a handbrake turn slides outwards and countersteering restores grip', () => {
    const { car } = corner(0, 0, true)
    expect(car.slip).toBeLessThan(-.5)
    expect(Math.abs(Math.atan2(car.z, car.x))).toBeLessThan(Math.abs(car.h) / 2)
    for (let i = 0; i < 24; i++) driveStep(car, { f: 0, s: -1 }, DT, env)
    expect(Math.abs(car.slip)).toBeLessThan(.18)
    for (let i = 0; i < 240; i++) driveStep(car, { f: 0, s: 0, handbrake: true }, DT, env)
    expect(car.v).toBe(0)
    expect(car.slip).toBe(0)
    expect(car.skid).toBe(0)
  })

  test('normal foot brakes stop much faster than the handbrake', () => {
    const foot = createCar(0, 0, 0), hand = createCar(0, 0, 0)
    foot.v = hand.v = 100 / KMH
    for (let i = 0; i < 90; i++) {
      driveStep(foot, { f: -1, s: 0 }, DT, env)
      driveStep(hand, { f: 0, s: 0, handbrake: true }, DT, env)
    }
    expect(foot.v).toBeLessThan(hand.v * .7)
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

test('drive settings are independent, ignore key repeat, and paddles protect the engine', () => {
  const b = createBox(() => .5)
  driveKey(b, 'KeyV')
  driveKey(b, 'KeyT')
  driveKey(b, 'KeyT', true)
  expect(b.mode).toBe(2)
  expect(b.dsc).toBe(1)
  driveKey(b, 'KeyX')
  boxStep(b, 55, 1, DT)
  expect(b.manual).toBe(true)
  expect(b.gear).toBe(2)
  for (let i = 0; i < 60; i++) boxStep(b, 100, 1, DT)
  expect(b.gear).toBe(2)
  driveKey(b, 'KeyZ')
  boxStep(b, 90, 1, DT)
  expect(b.gear).toBe(2)
  driveKey(b, 'KeyZ')
  boxStep(b, 45, 1, DT)
  expect(b.gear).toBe(1)
  driveKey(b, 'KeyM')
  expect(b.manual).toBe(false)
})

test('automatic waits for kickdown and holds its gear mid-corner', () => {
  const b = createBox()
  b.gear = 8
  for (let i = 0; i < 12; i++) boxStep(b, 100, 1, DT)
  expect(b.gear).toBe(8)
  b.corner = .9
  for (let i = 0; i < 30; i++) boxStep(b, 100, 1, DT)
  expect(b.gear).toBe(8)
  b.corner = .1
  boxStep(b, 100, 1, DT)
  expect(b.gear).toBe(7)
  boxStep(b, 75, 0, DT)
  expect(b.drive).toBe(0)
})

test('optional creep, electric departure, power request and regeneration', () => {
  const c = createCar(0, 0, 0), b = c.box
  const run = (f, n) => {
    for (let i = 0; i < n; i++) driveStep(c, { f, s: 0 }, DT, env)
  }
  run(0, 60)
  expect(c.v).toBe(0)
  driveKey(b, 'KeyG')
  run(0, 360)
  expect(c.v * KMH).toBeGreaterThan(4)
  expect(c.v * KMH).toBeLessThanOrEqual(6.1)
  run(.36, 90)
  expect(b.electric).toBe(true)
  expect(b.charge).toBeLessThan(.8)
  run(1, 60)
  expect(b.electric).toBe(false)
  expect(b.boost).toBeGreaterThan(.9)
  const charge = b.charge
  run(0, 30)
  expect(b.charge).toBeGreaterThan(charge)
  b.charge = 1
  run(-1, 5)
  expect(b.regen).toBe(0)
  expect(b.charge).toBe(1)
})

test('motor fills shift torque and lower gears increase engine braking', () => {
  const b = createBox()
  b.pedal = b.boost = 1
  boxStep(b, 63, 1, DT)
  boxStep(b, 63, 1, b.duration / 2)
  expect(b.drive).toBeGreaterThan(b.torque)
  expect(b.shiftKick).toBeGreaterThan(.9)
  const coast = gear => {
    const c = createCar(0, 0, 0)
    c.box.gear = gear
    c.box.manual = true
    c.v = 50 / KMH
    for (let i = 0; i < 60; i++) driveStep(c, { f: 0, s: 0 }, DT, env)
    return c.v
  }
  expect(coast(1)).toBeLessThan(coast(4))
})
