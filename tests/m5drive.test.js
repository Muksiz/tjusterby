import { describe, expect, test } from 'bun:test'
import { M5, SUPRA, RATIOS, CRUISE_MIN, createBox, driveKey, driveKeyUp, driveKeyClear, boxStep, rpmAt } from '../src/world/m5drive.js'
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
    for (const k of [100, 200, 375.9]) if (at[k] === undefined && kmh >= k) at[k] = t
    if (car.box.gear !== gears.at(-1)) gears.push(car.box.gear)
  }
  return { car, at, gears, most }
}

describe("the M5's drivetrain", () => {
  test("pulls as the real car: 0–100 in ~3.5 s, 0–200 in ~10.75 s, on to 376 km/h in 8th and no further", () => {
    const { at, most, gears } = flatOut(90)
    expect(Math.abs(at[100] - 3.5)).toBeLessThan(.03)
    expect(Math.abs(at[200] - 10.75)).toBeLessThan(.07)
    expect(at[375.9]).toBeLessThan(80)
    expect(most).toBeLessThanOrEqual(376 + 1e-9)
    expect(CAR.top * KMH).toBeCloseTo(376, 9)
    expect(gears).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  })
  test('full braking stops crisply across frame rates and takes longer on wet and winter asphalt', () => {
    function stop(kmh, wet, winter, hz) {
      const car = createCar(0, 0, 0), track = { ...env, wet, winter }
      car.v = kmh / KMH
      for (let i = 0; i < hz * 12 && car.v > 0; i++) driveStep(car, { f: -1, s: 0 }, 1 / hz, track)
      expect(car.v).toBe(0)
      return car.x * KMH / 3.6
    }
    const base100 = stop(100, 0, 0, 60)
    expect(base100).toBeGreaterThan(23)
    expect(base100).toBeLessThan(28)
    for (const hz of [30, 60, 120]) {
      const dry = stop(100, 0, 0, hz), wet = stop(100, 1, 0, hz), snow = stop(100, 0, 1, hz)
      expect(Math.abs(dry - base100)).toBeLessThan(.6)
      expect(wet).toBeGreaterThan(dry)
      expect(snow).toBeGreaterThan(wet)
    }
  })
  test('changes up one gear at a time near the red line, without hunting', () => {
    const { gears, car } = flatOut(60)
    expect(gears).toEqual([1, 2, 3, 4, 5, 6, 7])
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
  expect(Math.abs(fast.steer / steerMax(40))).toBeLessThan(.2)
  expect(Math.abs(slow.steer / steerMax(6))).toBeGreaterThan(.25)
  // Both sports cars maintain decisive cornering authority at motorway speeds (150 km/h)
  const highV = 150 / KMH
  expect(CAR.wheelbase / Math.tan(steerMax(highV, 'm5'))).toBeLessThan(65)
  expect(2.223 / Math.tan(steerMax(highV, 'supra'))).toBeLessThan(60)
  for (const hz of [30, 120]) expect(tap(40, hz).steer).toBeCloseTo(fast.steer, 8)
  for (let i = 0; i < 36; i++) steerStep(fast, 1, 40, DT)
  expect(fast.steer).toBeCloseTo(-steerMax(40))
  const opposite = { ...fast }
  for (let i = 0; i < 6; i++) {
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
    if (handbrake) car.box.dsc = 1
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
      for (const [wet, winter, min, max] of [
        [0, 0, 3.65, 3.95], [1, 0, 4.6, 5.4], [0, 1, 7, 10],
      ]) {
        const car = createCar(0, 0, 0), track = { ...env, wet, winter }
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

  test('DSC ON stops wheelspin, DSC OFF releases the rear, and launch still hooks up', () => {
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
    expect(run(1, true)).toBe(0)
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
    mashed.box.dsc = careful.box.dsc = 1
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

test('V toggles DSC ON/OFF ignoring key repeat, and removed controls are ignored', () => {
  const b = createBox(() => .5)
  expect(b.dsc).toBe(0)
  expect(driveKey(b, 'KeyV')).toBe(true)
  expect(b.dsc).toBe(1)
  expect(driveKey(b, 'KeyV', true)).toBe(true)
  expect(b.dsc).toBe(1)
  expect(driveKey(b, 'KeyV')).toBe(true)
  expect(b.dsc).toBe(0)
  for (const code of ['KeyT', 'KeyG', 'KeyM', 'KeyZ', 'KeyX']) {
    expect(driveKey(b, code)).toBe(false)
  }
  expect(b.dsc).toBe(0)
})

test('automatic waits for kickdown and holds its gear mid-corner', () => {
  const b = createBox()
  b.gear = 8
  for (let i = 0; i < 7; i++) boxStep(b, 100, 1, DT)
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

test('no automatic creep, hybrid assist drains charge under power and regeneration restores it', () => {
  const c = createCar(0, 0, 0), b = c.box
  const run = (f, n) => {
    for (let i = 0; i < n; i++) driveStep(c, { f, s: 0 }, DT, env)
  }
  run(0, 60)
  expect(c.v).toBe(0)
  driveKey(b, 'KeyG')
  run(0, 120)
  expect(c.v).toBe(0)
  run(1, 60)
  expect(b.boost).toBeGreaterThan(.9)
  expect(b.charge).toBeLessThan(.8)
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
    c.v = 50 / KMH
    for (let i = 0; i < 60; i++) driveStep(c, { f: 0, s: 0 }, DT, env)
    return c.v
  }
  expect(coast(1)).toBeLessThan(coast(4))
})

describe('manual paddle shifting and cruise control (issue #363)', () => {
  function tap(box, code) {
    expect(driveKey(box, code)).toBe(true)
    expect(driveKeyUp(box, code)).toBe(true)
  }

  test('cars start in automatic mode, R toggles manual/automatic ignoring repeat, and switching to manual cancels cruise', () => {
    for (const kind of ['m5', 'supra']) {
      const b = createBox(() => .5, kind)
      expect(b.manual).toBe(false)
      expect(b.cruise).toBe(0)
      tap(b, 'KeyE')
      expect(b.cruise).toBe(CRUISE_MIN)
      expect(driveKey(b, 'KeyR')).toBe(true)
      expect(b.manual).toBe(true)
      expect(b.cruise).toBe(0)
      expect(driveKey(b, 'KeyR', true)).toBe(true)
      expect(b.manual).toBe(true)
      expect(driveKey(b, 'KeyR')).toBe(true)
      expect(b.manual).toBe(false)
    }
  })

  test('in manual mode Q shifts down and E shifts up, with rev limiter, downshift over-rev protection and anti-stall', () => {
    for (const [kind, spec] of [['m5', M5], ['supra', SUPRA]]) {
      const car = createCar(0, 0, 0, 0, kind)
      const b = car.box
      driveKey(b, 'KeyR')
      expect(b.manual).toBe(true)
      // Full throttle in 1st stays in 1st and hits the rev limiter instead of auto-upshifting
      for (let i = 0; i < 240; i++) driveStep(car, { f: 1, s: 0 }, DT, env)
      const firstLimitKmh = spec.redline / rpmAt(1, 1, spec)
      expect(b.gear).toBe(1)
      expect(car.v * KMH).toBeGreaterThan(firstLimitKmh - 2)
      expect(car.v * KMH).toBeLessThan(firstLimitKmh + 1)

      // Paddle upshift (E) shifts to 2nd with upshift thump and lets the car accelerate past 1st gear's speed
      const bangsBefore = b.bangs
      driveKey(b, 'KeyE')
      driveStep(car, { f: 1, s: 0 }, DT, env)
      expect(b.gear).toBe(2)
      expect(b.bangs).toBeGreaterThan(bangsBefore)
      expect(b.thump).toBe(true)
      for (let i = 0; i < 90; i++) driveStep(car, { f: 1, s: 0 }, DT, env)
      expect(b.gear).toBe(2)
      expect(car.v * KMH).toBeGreaterThan(firstLimitKmh + 15)

      // Upshift to 3rd and accelerate to ~140 km/h
      driveKey(b, 'KeyE')
      for (let i = 0; i < 120; i++) driveStep(car, { f: 1, s: 0 }, DT, env)
      expect(b.gear).toBe(3)
      // Downshift into 2nd is blocked if it would over-rev past redline
      car.v = 135 / KMH
      driveStep(car, { f: 0, s: 0 }, DT, env)
      driveKey(b, 'KeyQ')
      driveStep(car, { f: 0, s: 0 }, DT, env)
      expect(b.gear).toBe(3)

      // At 80 km/h downshifting 3 -> 2 is safe and blips the engine
      car.v = 80 / KMH
      driveStep(car, { f: 0, s: 0 }, DT, env)
      driveKey(b, 'KeyQ')
      driveStep(car, { f: 0, s: 0 }, DT, env)
      expect(b.gear).toBe(2)
      driveStep(car, { f: 0, s: 0 }, b.duration / 2, env)
      expect(b.blip).toBeGreaterThan(0)

      // Slowing to near-idle triggers anti-stall downshift back to 1st
      car.v = 6 / KMH
      b.age = 1
      driveStep(car, { f: 0, s: 0 }, DT, env)
      expect(b.gear).toBe(1)
    }
  })

  test('manual standstill allows M2 start (blocking M3–M8 like ZF 8HP) with gentler dry launch and cleaner snow traction', () => {
    for (const kind of ['m5', 'supra']) {
      const car = createCar(0, 0, 0, 0, kind)
      const b = car.box
      driveKey(b, 'KeyR')
      driveStep(car, { f: 0, s: 0 }, DT, env)
      expect(b.gear).toBe(1)

      // At 0 km/h, E selects M2, further E taps are blocked (cannot start in M3–M8), Q returns to M1
      driveKey(b, 'KeyE')
      driveStep(car, { f: 0, s: 0 }, DT, env)
      expect(b.gear).toBe(2)
      for (let k = 0; k < 6; k++) {
        driveKey(b, 'KeyE')
        driveStep(car, { f: 0, s: 0 }, DT, env)
      }
      expect(b.gear).toBe(2)
      driveKey(b, 'KeyQ')
      driveStep(car, { f: 0, s: 0 }, DT, env)
      expect(b.gear).toBe(1)

      // Launch from 0 km/h in M2 holds 2nd under throttle and pulls slower 0–55 than M1 on dry asphalt
      const run55 = startGear => {
        const c = createCar(0, 0, 0, 0, kind)
        driveKey(c.box, 'KeyR')
        if (startGear === 2) {
          driveKey(c.box, 'KeyE')
          driveStep(c, { f: 0, s: 0 }, DT, env)
          expect(c.box.gear).toBe(2)
        }
        let t = 0
        while (c.v * KMH < 55 && t < 8) {
          driveStep(c, { f: 1, s: 0 }, DT, env)
          if (startGear === 2) expect(c.box.gear).toBe(2)
          t += DT
        }
        return t
      }
      expect(run55(2)).toBeGreaterThan(run55(1) + .25)

      // On snow with stability control off, M2 start avoids the wheelspin of M1 under moderate gas
      const snowRun = startGear => {
        const c = createCar(0, 0, 0, 0, kind)
        const track = { ...env, winter: 1 }
        c.box.dsc = 1
        driveKey(c.box, 'KeyR')
        if (startGear === 2) {
          driveKey(c.box, 'KeyE')
          driveStep(c, { f: 0, s: 0 }, DT, track)
        }
        let maxSpin = 0
        for (let i = 0; i < 90; i++) {
          driveStep(c, { f: .55, s: 0 }, DT, track)
          maxSpin = Math.max(maxSpin, c.spin)
        }
        return maxSpin
      }
      expect(snowRun(2)).toBeLessThan(snowRun(1) * .25)

      // Switching back to automatic at standstill resets M2 to D1
      driveKey(b, 'KeyE')
      driveStep(car, { f: 0, s: 0 }, DT, env)
      expect(b.gear).toBe(2)
      driveKey(b, 'KeyR')
      driveStep(car, { f: 0, s: 0 }, DT, env)
      expect(b.manual).toBe(false)
      expect(b.gear).toBe(1)
    }
  })

  test('gear selection strongly affects acceleration, turbo boost, G-force feel and short-shift pace on both cars', () => {
    for (const [kind, spec] of [['m5', M5], ['supra', SUPRA]]) {
      // Rolling 80 -> 130 km/h in fixed gears M3..M8 slows monotonically, with M8 > 3x slower than M3
      const times = [], peakG = [], peakDrive = []
      for (let g = 3; g <= 8; g++) {
        const c = createCar(0, 0, 0, 0, kind)
        driveKey(c.box, 'KeyR')
        c.v = 80 / KMH
        c.box.gear = g
        c.box.rpm = rpmAt(80, g, spec)
        let t = 0, maxG = 0, maxD = 0
        while (c.v * KMH < 130 && t < 25) {
          driveStep(c, { f: 1, s: 0 }, DT, env)
          maxG = Math.max(maxG, c.gSmooth)
          maxD = Math.max(maxD, c.box.drive)
          t += DT
        }
        times.push(t)
        peakG.push(maxG)
        peakDrive.push(maxD)
      }
      for (let i = 1; i < times.length; i++) {
        expect(times[i]).toBeGreaterThan(times[i - 1])
        expect(peakG[i]).toBeLessThan(peakG[i - 1])
      }
      expect(times[5]).toBeGreaterThan(times[0] * 3.5)
      expect(peakDrive[5]).toBeLessThan(peakDrive[0] * .5)

      // Lugging in 8th at 60 km/h builds noticeably less turbo boost than pulling in 2nd
      const boostAt = gear => {
        const c = createCar(0, 0, 0, 0, kind)
        driveKey(c.box, 'KeyR')
        c.v = 60 / KMH
        c.box.gear = gear
        c.box.rpm = rpmAt(60, gear, spec)
        for (let i = 0; i < 45; i++) {
          c.v = 60 / KMH
          driveStep(c, { f: 1, s: 0 }, DT, env)
        }
        return c.box.boost
      }
      expect(boostAt(8)).toBeLessThan(boostAt(2) * .65)

      // Shifting early at 3,000 RPM is substantially slower 0 -> 180 km/h than shifting near peak power
      const pace180 = shiftRpm => {
        const c = createCar(0, 0, 0, 0, kind)
        driveKey(c.box, 'KeyR')
        let t = 0
        while (c.v * KMH < 180 && t < 35) {
          if (rpmAt(c.v * KMH, c.box.gear, spec) >= shiftRpm && c.box.gear < 8) driveKey(c.box, 'KeyE')
          driveStep(c, { f: 1, s: 0 }, DT, env)
          t += DT
        }
        return t
      }
      expect(pace180(3000)).toBeGreaterThan(pace180(spec.shiftUp) + 5)
    }
  })

  test('in automatic mode single-clicking Q/E jumps cruise control by 10 km/h and clamps to valid speeds', () => {
    const car = createCar(0, 0, 0, 0, 'supra')
    const b = car.box
    // From rest: E engages at 10, then steps by 10; Q steps down by 10 and turns off below 10
    tap(b, 'KeyE')
    expect(b.cruise).toBe(10)
    tap(b, 'KeyE')
    expect(b.cruise).toBe(20)
    tap(b, 'KeyQ')
    expect(b.cruise).toBe(10)
    tap(b, 'KeyQ')
    expect(b.cruise).toBe(0)
    // Pressing Q when stopped and cruise is off keeps it off
    tap(b, 'KeyQ')
    expect(b.cruise).toBe(0)

    // Engaging while moving snaps cleanly to 10 km/h steps
    car.v = 74 / KMH
    driveStep(car, { f: 0, s: 0 }, DT, env)
    tap(b, 'KeyE')
    expect(b.cruise).toBe(80)
    tap(b, 'KeyE')
    expect(b.cruise).toBe(90)
    tap(b, 'KeyQ')
    expect(b.cruise).toBe(80)

    // Off at 74 km/h, tapping Q engages at 70 km/h
    b.cruise = 0
    tap(b, 'KeyQ')
    expect(b.cruise).toBe(70)

    // Clamps to top speed (Supra 325 km/h)
    b.cruise = 320
    tap(b, 'KeyE')
    expect(b.cruise).toBe(SUPRA.top)

    // Never engages while reversing
    b.cruise = 0
    car.v = -10 / KMH
    driveStep(car, { f: 0, s: 0 }, DT, env)
    tap(b, 'KeyE')
    expect(b.cruise).toBe(0)
  })

  test('holding Q or E adjusts cruise control smoothly by 1 km/h for accuracy and accelerates faster when held longer', () => {
    const car = createCar(0, 0, 0, 0, 'm5')
    const b = car.box
    car.v = 80 / KMH
    driveStep(car, { f: 0, s: 0 }, DT, env)
    tap(b, 'KeyE')
    expect(b.cruise).toBe(80)

    // Short hold (~0.45s): fine 1 km/h adjustment (not a 10 km/h jump) and keyup does not add +10
    driveKey(b, 'KeyE')
    for (let i = 0; i < 27; i++) driveStep(car, { f: 0, s: 0 }, DT, env)
    driveKeyUp(b, 'KeyE')
    const fine = b.cruise
    expect(fine).toBeGreaterThan(80)
    expect(fine).toBeLessThan(88)
    // Keyup after a hold does not add an extra +10 jump
    expect(b.cruise).toBe(fine)

    // Long hold (~2.0s): ramps up much faster
    driveKey(b, 'KeyE')
    for (let i = 0; i < 120; i++) driveStep(car, { f: 0, s: 0 }, DT, env)
    driveKeyUp(b, 'KeyE')
    expect(b.cruise - fine).toBeGreaterThan(60)
    expect(b.cruise).toBeLessThanOrEqual(M5.top)

    // Holding Q lowers smoothly down to CRUISE_MIN without dropping below it
    b.cruise = 15
    driveKey(b, 'KeyQ')
    for (let i = 0; i < 90; i++) driveStep(car, { f: 0, s: 0 }, DT, env)
    driveKeyUp(b, 'KeyQ')
    expect(b.cruise).toBe(CRUISE_MIN)

    // driveKeyClear drops an active hold without triggering a tap
    b.cruise = 60
    driveKey(b, 'KeyE')
    driveKeyClear(b)
    driveKeyUp(b, 'KeyE')
    expect(b.cruise).toBe(60)
  })

  test('cruise control holds target speed accurately on both cars and turns off on gas, brake or handbrake', () => {
    for (const kind of ['m5', 'supra']) {
      const car = createCar(0, 0, 0, 0, kind)
      const b = car.box
      // Engage cruise at 80 km/h from standstill by tapping E eight times
      for (let k = 0; k < 8; k++) tap(b, 'KeyE')
      expect(b.cruise).toBe(80)
      for (let i = 0; i < 60 * 12; i++) driveStep(car, { f: 0, s: 0 }, DT, env)
      expect(car.v * KMH).toBeGreaterThan(78.5)
      expect(car.v * KMH).toBeLessThan(81.5)

      // Lower cruise target to 50 km/h: coasts smoothly down and settles at 50 km/h
      for (let k = 0; k < 3; k++) tap(b, 'KeyQ')
      expect(b.cruise).toBe(50)
      for (let i = 0; i < 60 * 14; i++) driveStep(car, { f: 0, s: 0 }, DT, env)
      expect(car.v * KMH).toBeGreaterThan(48.5)
      expect(car.v * KMH).toBeLessThan(51.5)

      // Accelerating turns cruise off
      driveStep(car, { f: 1, s: 0 }, DT, env)
      expect(b.cruise).toBe(0)

      // Re-engage, then braking turns cruise off
      tap(b, 'KeyE')
      expect(b.cruise).toBeGreaterThan(0)
      driveStep(car, { f: -1, s: 0 }, DT, env)
      expect(b.cruise).toBe(0)

      // Re-engage, then handbrake turns cruise off (and cancels any held key)
      tap(b, 'KeyE')
      expect(b.cruise).toBeGreaterThan(0)
      driveKey(b, 'KeyE')
      driveStep(car, { f: 0, s: 0, handbrake: true }, DT, env)
      expect(b.cruise).toBe(0)
      driveKeyUp(b, 'KeyE')
      expect(b.cruise).toBe(0)
    }
  })
})

describe('driving feel upgrades: body roll, rev-limiter bounce, trail braking, lift-off turn-in & exhaust pops (issue #366)', () => {
  test('cornering produces opposite body roll left vs right, with heavier M5 leaning more than stiffer Supra', () => {
    function cornerRoll(kind, steer) {
      const car = createCar(0, 0, 0, 0, kind)
      car.v = 18
      for (let i = 0; i < 45; i++) driveStep(car, { f: .4, s: steer }, DT, env)
      return car.roll
    }
    const m5Left = cornerRoll('m5', -1), m5Right = cornerRoll('m5', 1)
    const supraLeft = cornerRoll('supra', -1), supraRight = cornerRoll('supra', 1)
    // Turning left pushes the roof right (negative roll); turning right pushes left (positive roll)
    expect(m5Left).toBeLessThan(-.02)
    expect(m5Right).toBeGreaterThan(.02)
    expect(m5Left).toBeCloseTo(-m5Right, 4)
    expect(Math.abs(supraLeft)).toBeGreaterThan(.015)
    expect(Math.abs(m5Left)).toBeGreaterThan(Math.abs(supraLeft))
    expect(supraLeft).toBeCloseTo(-supraRight, 4)
  })

  test('manual rev limiter bounces RPM and load at redline and pops when the exhaust is hot', () => {
    for (const [kind, spec] of [['m5', M5], ['supra', SUPRA]]) {
      const car = createCar(0, 0, 0, 0, kind)
      const b = car.box
      b.rnd = () => .2
      b.heat = .85
      driveKey(b, 'KeyR')
      // Drive into 1st-gear redline and hold pinned for ~1.5 s
      for (let i = 0; i < 180; i++) driveStep(car, { f: 1, s: 0 }, DT, env)
      const bangsBefore = b.bangs
      let minRpm = Infinity, maxRpm = 0, minLoad = 1, maxLoad = 0
      for (let i = 0; i < 60; i++) {
        driveStep(car, { f: 1, s: 0 }, DT, env)
        minRpm = Math.min(minRpm, b.rpm)
        maxRpm = Math.max(maxRpm, b.rpm)
        minLoad = Math.min(minLoad, b.load)
        maxLoad = Math.max(maxLoad, b.load)
      }
      expect(b.gear).toBe(1)
      expect(maxRpm - minRpm).toBeGreaterThan(80)
      expect(maxRpm).toBeLessThanOrEqual(spec.redline)
      expect(maxLoad - minLoad).toBeGreaterThan(.35)
      expect(b.bangs).toBeGreaterThan(bangsBefore)
    }
  })

  test('lift-off after acceleration tucks the nose in tighter, and trail braking / lift-off rotate the rear with stability control off', () => {
    for (const kind of ['m5', 'supra']) {
      const coast = createCar(0, 0, 0, 0, kind)
      const lifted = createCar(0, 0, 0, 0, kind)
      coast.v = lifted.v = 18
      // Pre-load recent throttle history on lifted car
      lifted.box.history = .95
      for (let i = 0; i < 20; i++) {
        driveStep(coast, { f: 0, s: 1 }, DT, env)
        driveStep(lifted, { f: 0, s: 1 }, DT, env)
      }
      expect(Math.abs(lifted.h)).toBeGreaterThan(Math.abs(coast.h))

      // With stability control OFF, trail braking into a corner induces controllable rear rotation
      const safe = createCar(0, 0, 0, 0, kind)
      const trail = createCar(0, 0, 0, 0, kind)
      trail.box.dsc = 1
      safe.v = trail.v = 22
      for (let i = 0; i < 24; i++) {
        driveStep(safe, { f: -1, s: 1 }, DT, env)
        driveStep(trail, { f: -1, s: 1 }, DT, env)
      }
      expect(Math.abs(trail.slip)).toBeGreaterThan(Math.abs(safe.slip) + .02)
    }
  })

  test('hot aggressive downshifts pop the exhaust and trigger a short burble on both cars while cool downshifts stay quiet', () => {
    for (const [kind, spec] of [['m5', M5], ['supra', SUPRA]]) {
      const hot = createBox(() => .25, kind)
      hot.manual = true
      hot.gear = 3
      hot.heat = .85
      hot.rpm = rpmAt(85, 3, spec)
      boxStep(hot, 85, 0, DT)
      driveKey(hot, 'KeyQ')
      boxStep(hot, 85, 0, DT)
      expect(hot.gear).toBe(2)
      expect(hot.bangs).toBeGreaterThan(0)
      expect(hot.overrun).toBeGreaterThan(0)

      const cold = createBox(() => .25, kind)
      cold.manual = true
      cold.gear = 3
      cold.heat = .2
      cold.rpm = rpmAt(85, 3, spec)
      boxStep(cold, 85, 0, DT)
      driveKey(cold, 'KeyQ')
      boxStep(cold, 85, 0, DT)
      expect(cold.gear).toBe(2)
      expect(cold.bangs).toBe(0)
    }
  })
})
