// First-person embodied animations for Sköldvik's refinery (src/world/oil/oilanim.js), plus boarding-rocking in
// createTub (src/story/side.js) and ladder-top mantle timing in stepClimber (src/world/oil/oilwalk.js).
import { describe, expect, test } from 'bun:test'
import {
  BIKE_IN_TIME, BIKE_OUT_TIME,
  HEAP_START_PITCH, HEAP_UP_TIME,
  KNEEL_DOWN_TIME, KNEEL_UP_TIME,
  LADDER_TOP_TIME,
  TUB_IN_TIME,
  VAN_IN_TIME, VAN_OUT_TIME,
  bikeDismount, bikeMount,
  heapGetUp,
  kneelDown, kneelUp,
  ladderMantle,
  tubClimbIn,
  vanEnter, vanExit,
} from '../src/world/oil/oilanim.js'
import { createTub } from '../src/story/side.js'
import { BODY, createClimber, createEnv, grab, stepClimber } from '../src/world/oil/oilwalk.js'
import { createSite } from '../src/world/oil/oilkit.js'
import { PUSH, TUB_START } from '../src/world/oil/oiltub.js'

const { PI, abs, sin, cos, atan2 } = Math
const angleDiff = (a, b) => atan2(sin(a - b), cos(a - b))

describe('cult kneel down and stand up', () => {
  const from = { x: -12, y: -11.4 + BODY.eye, z: 28.5, yaw: 0, pitch: -.08 }
  const to = { x: -12.9, y: -11.4 + 1.02, z: 29.9, yaw: PI, pitch: .16 }

  test('kneelDown starts at standing eyes, drops onto both knees with opposing rolls and head bow, and ends facing the leader', () => {
    for (const yaw of [-3.1, -1.2, 0, .9, 2.8, PI]) {
      const f = { ...from, yaw }
      const s = kneelDown(0, f, to), e = kneelDown(KNEEL_DOWN_TIME, f, to)
      expect(s).toMatchObject({ x: f.x, y: f.y, z: f.z, yaw, pitch: f.pitch, roll: 0 })
      expect(e.x).toBeCloseTo(to.x, 5); expect(e.y).toBeCloseTo(to.y, 5); expect(e.z).toBeCloseTo(to.z, 5)
      expect(angleDiff(e.yaw, to.yaw)).toBeCloseTo(0, 5)
      expect(e.pitch).toBeCloseTo(to.pitch, 5); expect(e.roll).toBeCloseTo(0, 5)
      // shortest-arc yaw turn
      expect(abs(e.yaw - yaw)).toBeLessThanOrEqual(PI + 1e-6)
    }
    // two-knee cadence: opposite rolls and a respectful head bow along the way
    const first = kneelDown(.74, from, to), second = kneelDown(1.12, from, to)
    expect(first.roll).toBeGreaterThan(.03)
    expect(second.roll).toBeLessThan(-.02)
    expect(second.pitch).toBeLessThan(to.pitch - .1)
    // clamps outside [0, KNEEL_DOWN_TIME]
    expect(kneelDown(-1, from, to)).toEqual(kneelDown(0, from, to))
    expect(kneelDown(9, from, to)).toEqual(kneelDown(KNEEL_DOWN_TIME, from, to))
  })

  test('kneelUp shifts weight onto one knee/foot and rises solemnly to full standing height', () => {
    const low = { x: -12.9, y: -11.4 + 1.02, z: 29.9 }
    const high = { x: -12.9, y: -11.4 + BODY.eye, z: 29.9 }
    const s = kneelUp(0, low, high), e = kneelUp(KNEEL_UP_TIME, low, high)
    expect(s).toEqual({ x: low.x, y: low.y, z: low.z, dpitch: 0, roll: 0 })
    expect(e).toEqual({ x: high.x, y: high.y, z: high.z, dpitch: 0, roll: 0 })
    // slight weight-gathering dip before rising, roll onto knee then counter-balance
    const gather = kneelUp(.32, low, high), heave = kneelUp(.78, low, high), plant = kneelUp(1.16, low, high)
    expect(gather.y).toBeLessThan(low.y)
    expect(heave.roll).toBeGreaterThan(.03)
    expect(heave.dpitch).toBeLessThan(-.06)
    expect(plant.roll).toBeLessThan(0)
    // clamps cleanly and reuses out object
    const out = {}
    expect(kneelUp(9, low, high, out)).toBe(out)
    expect(out).toEqual(e)
    expect(kneelUp(-2, low, high)).toEqual(s)
  })
})

describe('oil-drum shortcut climb in and sulphur-heap get up', () => {
  test('tubClimbIn steps up over the rim, drops onto the cushion and turns along the pipe via shortest arc', () => {
    const from = { x: 240, y: 58.66, z: 12, yaw: 0, pitch: -.2 }
    const seat = { x: 240.2, y: 58.0, z: 13.6, yaw: -PI + .2, pitch: -.1 }
    for (const yaw of [-2.9, -.5, 0, 1.5, 3.0]) {
      const f = { ...from, yaw }
      const s = tubClimbIn(0, f, seat), e = tubClimbIn(TUB_IN_TIME, f, seat)
      expect(s).toMatchObject({ x: f.x, y: f.y, z: f.z, yaw, pitch: f.pitch, roll: 0, sway: 0 })
      expect(e.x).toBeCloseTo(seat.x, 5); expect(e.y).toBeCloseTo(seat.y, 5); expect(e.z).toBeCloseTo(seat.z, 5)
      expect(angleDiff(e.yaw, seat.yaw)).toBeCloseTo(0, 5)
      expect(e.pitch).toBeCloseTo(seat.pitch, 5); expect(e.roll).toBeCloseTo(0, 5); expect(e.sway).toBeCloseTo(1, 5)
      expect(abs(e.yaw - yaw)).toBeLessThanOrEqual(PI + 1e-6)
    }
    // step up over the rim rises above standing height, then drops onto cushion below seat height
    const rim = tubClimbIn(.28, from, seat), drop = tubClimbIn(.82, from, seat)
    expect(rim.y).toBeGreaterThan(from.y + .1)
    expect(rim.roll).toBeGreaterThan(.04)
    expect(drop.y).toBeLessThan(seat.y)
    expect(drop.sway).toBeGreaterThan(.7)
    expect(tubClimbIn(-1, from, seat)).toEqual(tubClimbIn(0, from, seat))
    expect(tubClimbIn(5, from, seat)).toEqual(tubClimbIn(TUB_IN_TIME, from, seat))
  })

  test('createTub boarding mode rocks the suspended drum without moving along the pipe until launch()', () => {
    const S = createTub(() => {})
    S.start(true)
    expect(S.on).toBe(true); expect(S.boarding).toBe(true); expect(S.v).toBe(0); expect(S.s).toBe(TUB_START)
    // step() is a no-op while boarding, and back() does not retract the occupied drum
    S.step(.5, 1); expect(S.s).toBe(TUB_START); expect(S.t).toBe(0); expect(S.back(1)).toBe(false)
    // rocking under the rider's weight swings the drum and damps back
    S.rock(.016, 1.35)
    let peak = 0
    for (let i = 0; i < 40; i++) { S.rock(1 / 60, 0); peak = Math.max(peak, abs(S.a)) }
    expect(peak).toBeGreaterThan(.15)
    expect(S.s).toBe(TUB_START)
    // launch starts moving down the pipe at PUSH
    S.launch()
    expect(S.boarding).toBe(false); expect(S.v).toBe(PUSH); expect(S.t).toBe(0)
    S.step(.5, 0); expect(S.s).toBeGreaterThan(TUB_START + 1.5)
  })

  test('heapGetUp lands tumbled in the sulphur and pushes up cleanly to standing height', () => {
    const from = { x: 77.2, y: 1.2, z: 154.45 }, to = { x: 77.8, y: 1.2, z: 154.2 }
    const s = heapGetUp(0, from, to), e = heapGetUp(HEAP_UP_TIME, from, to)
    expect(s.x).toBeCloseTo(from.x, 5); expect(s.z).toBeCloseTo(from.z, 5)
    expect(s.y).toBeLessThan(from.y + .7)
    expect(s.pitch).toBeCloseTo(HEAP_START_PITCH, 5)
    expect(s.roll).toBeGreaterThan(.15)
    expect(e.x).toBeCloseTo(to.x, 5); expect(e.y).toBeCloseTo(to.y + BODY.eye, 5); expect(e.z).toBeCloseTo(to.z, 5)
    expect(e.pitch).toBeCloseTo(0, 5); expect(e.roll).toBeCloseTo(0, 5)
    // counter-roll while pushing off the ground
    expect(heapGetUp(.62, from, to).roll).toBeLessThan(0)
    expect(heapGetUp(-1, from, to)).toEqual(s)
    expect(heapGetUp(5, from, to)).toEqual(e)
  })
})

describe('van and bicycle mount / dismount', () => {
  const from = { x: 10, y: 1.66, z: 20, yaw: 2.5, pitch: -.1 }
  const seat = { x: 11.4, y: 1.62, z: 20.4, yaw: -2.6, pitch: -.05 }

  test('vanEnter steps up, ducks under the doorframe, settles into the seat, and mirrors roll by side', () => {
    const s = vanEnter(0, from, seat, -1), e = vanEnter(VAN_IN_TIME, from, seat, -1)
    expect(s).toMatchObject({ x: from.x, y: from.y, z: from.z, yaw: from.yaw, pitch: from.pitch, roll: 0 })
    expect(e.x).toBeCloseTo(seat.x, 5); expect(e.y).toBeCloseTo(seat.y, 5); expect(e.z).toBeCloseTo(seat.z, 5)
    expect(angleDiff(e.yaw, seat.yaw)).toBeCloseTo(0, 5)
    expect(abs(e.yaw - from.yaw)).toBeLessThanOrEqual(PI + 1e-6)
    expect(e.pitch).toBeCloseTo(seat.pitch, 5); expect(e.roll).toBeCloseTo(0, 5)
    // step up heave at .22, doorframe duck at .46
    const stepUp = vanEnter(.22, from, seat, -1), duck = vanEnter(.46, from, seat, -1)
    expect(stepUp.y).toBeGreaterThan(from.y + .06)
    expect(duck.y).toBeLessThan(seat.y - .04)
    expect(vanEnter(.22, from, seat, 1).roll).toBeCloseTo(-stepUp.roll, 6)
    expect(vanEnter(-1, from, seat, -1)).toEqual(s)
    expect(vanEnter(4, from, seat, -1)).toEqual(e)
  })

  test('vanExit shifts out and hops down onto the asphalt with a landing dip', () => {
    const cab = { x: 11.4, y: 1.62, z: 20.4 }, stand = { x: 10, y: 1.66, z: 20 }
    const s = vanExit(0, cab, stand, -1), e = vanExit(VAN_OUT_TIME, cab, stand, -1)
    expect(s).toEqual({ x: cab.x, y: cab.y, z: cab.z, dpitch: 0, roll: 0 })
    expect(e).toEqual({ x: stand.x, y: stand.y, z: stand.z, dpitch: 0, roll: 0 })
    const land = vanExit(.46, cab, stand, -1)
    expect(land.y).toBeLessThan(stand.y - .08)
    expect(land.dpitch).toBeLessThan(-.04)
    expect(vanExit(.22, cab, stand, 1).roll).toBeCloseTo(-vanExit(.22, cab, stand, -1).roll, 6)
    expect(vanExit(4, cab, stand, -1)).toEqual(e)
  })

  test('bikeMount and bikeDismount produce crisp leg-over tilts and clean endpoints', () => {
    const bSeat = { x: 10.6, y: 1.62, z: 20.1, yaw: -2.7, pitch: -.16 }
    const ms = bikeMount(0, from, bSeat, -1), me = bikeMount(BIKE_IN_TIME, from, bSeat, -1)
    expect(ms).toMatchObject({ x: from.x, y: from.y, z: from.z, yaw: from.yaw, pitch: from.pitch, roll: 0 })
    expect(me.x).toBeCloseTo(bSeat.x, 5); expect(me.y).toBeCloseTo(bSeat.y, 5); expect(me.z).toBeCloseTo(bSeat.z, 5)
    expect(angleDiff(me.yaw, bSeat.yaw)).toBeCloseTo(0, 5); expect(abs(me.yaw - from.yaw)).toBeLessThanOrEqual(PI + 1e-6)
    expect(me.pitch).toBeCloseTo(bSeat.pitch, 5); expect(me.roll).toBeCloseTo(0, 5)
    const swing = bikeMount(.2, from, bSeat, -1), settle = bikeMount(.42, from, bSeat, -1)
    expect(abs(swing.roll)).toBeGreaterThan(.08)
    expect(swing.y).toBeGreaterThan(from.y + .03)
    expect(settle.y).toBeLessThan(bSeat.y - .02)
    expect(bikeMount(.2, from, bSeat, 1).roll).toBeCloseTo(-swing.roll, 6)

    const ds = bikeDismount(0, bSeat, from, -1), de = bikeDismount(BIKE_OUT_TIME, bSeat, from, -1)
    expect(ds).toEqual({ x: bSeat.x, y: bSeat.y, z: bSeat.z, dpitch: 0, roll: 0 })
    expect(de).toEqual({ x: from.x, y: from.y, z: from.z, dpitch: 0, roll: 0 })
    expect(abs(bikeDismount(.18, bSeat, from, -1).roll)).toBeGreaterThan(.07)
    expect(bikeDismount(.38, bSeat, from, -1).y).toBeLessThan(from.y - .03)
    expect(bikeDismount(-1, bSeat, from, -1)).toEqual(ds)
    expect(bikeDismount(3, bSeat, from, -1)).toEqual(de)
  })
})

describe('refinery ladder roof mantle', () => {
  test('ladderMantle heaves over the parapet, glances toward the deck edge, rolls laterally, and straightens cleanly', () => {
    const s = ladderMantle(0, 1), e = ladderMantle(LADDER_TOP_TIME, 1)
    expect(s).toEqual({ dy: 0, dpitch: 0, roll: 0 })
    expect(e).toEqual({ dy: 0, dpitch: 0, roll: 0 })
    const pull = ladderMantle(.15, 1), step = ladderMantle(.34, 1), plant = ladderMantle(.46, 1)
    expect(pull.dy).toBeGreaterThan(.06)
    expect(step.dpitch).toBeLessThan(-.08)
    expect(step.roll).toBeLessThan(-.04)
    expect(plant.dy).toBeLessThan(0)
    expect(ladderMantle(.34, -1).roll).toBeCloseTo(-step.roll, 6)
    expect(ladderMantle(-1, 1)).toEqual(s)
    expect(ladderMantle(3, 1)).toEqual(e)
  })

  test('stepClimber eases top mantle over LADDER_TOP_TIME while keeping bottom dismount snappy (.32 s)', () => {
    const site = createSite(); site.chunk('t')
    site.floor(-4, -4, 4, 4, 5, { rail: {} })
    site.ladders.push({ x: 0, z: 4.3, y0: 0, y1: 5, tx: 0, tz: 3.5, fx: 0, fz: -1 })
    const env = createEnv(site, () => 0), l = site.ladders[0]

    // Climb over the top: takes LADDER_TOP_TIME
    const up = createClimber({ x: l.x, z: l.z, y: 4.85, yaw: 0, pitch: .7 })
    grab(up, { ladder: l, end: 'foot' })
    up.move = null; up.y = 4.85
    const evTop = stepClimber(up, { f: 1 }, .05, env)
    expect(evTop).toBe('top')
    expect(up.move.top).toBe(true)
    expect(up.move.dur).toBe(LADDER_TOP_TIME)
    stepClimber(up, {}, .35, env); expect(up.move).not.toBeNull()
    stepClimber(up, {}, .25, env); expect(up.move).toBeNull()
    expect(up.y).toBeCloseTo(5, 5); expect(up.z).toBeCloseTo(3.5, 5)

    // Climb off the bottom: stays snappy (.32 s)
    const dn = createClimber({ x: l.x, z: l.z, y: .05, yaw: 0, pitch: -.7 })
    grab(dn, { ladder: l, end: 'foot' })
    dn.move = null; dn.y = .05
    const evFoot = stepClimber(dn, { f: 1 }, .05, env)
    expect(evFoot).toBe('foot')
    expect(dn.move.top).toBe(false)
    expect(dn.move.dur).toBeCloseTo(.32, 5)
    stepClimber(dn, {}, .35, env); expect(dn.move).toBeNull()
  })
})
