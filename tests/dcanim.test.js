// Embodied first-person animations for the Googol data center (src/world/datacenter/dcanim.js):
// shaft fall knee recovery, Vita rummet slow CRT glide, and memory-house uncanny bed rise.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import {
  HEMMA_BED_EYE, HEMMA_BESIDE_BED, HEMMA_NORMAL_FACE, HEMMA_WRONG_FACE,
  SHAFT_FALL_MIN, UNCANNY_RISE_TIME, VITA_EYE, VITA_GLIDE_TIME,
  shaftRecover, shaftRecoverTime, shaftStrength, uncannyRise, vitaSeat,
} from '../src/world/datacenter/dcanim.js'
import { planNow } from '../src/world/datacenter/dcplan.js'
import { ROOMS } from '../src/world/datacenter/dcrooms.js'
import { WALK, createGround } from '../src/world/datacenter/dcwalk.js'

describe('shaftRecover (big drops and central shaft falls)', () => {
  test('only triggers above SHAFT_FALL_MIN and scales duration and compression with fall height', () => {
    expect(shaftStrength(1.0)).toBe(0)
    expect(shaftStrength(SHAFT_FALL_MIN)).toBe(0)
    const small = shaftStrength(5), huge = shaftStrength(104)
    expect(small).toBeGreaterThan(.2)
    expect(huge).toBe(1)
    expect(shaftRecoverTime(small)).toBeGreaterThanOrEqual(.9)
    expect(shaftRecoverTime(huge)).toBeCloseTo(1.4, 5)
    expect(shaftRecoverTime(huge)).toBeGreaterThan(shaftRecoverTime(small))
  })

  test('compresses to knees, pauses a beat, then stands cleanly back to zero offset', () => {
    const dur = shaftRecoverTime(1), buf = {}
    const start = shaftRecover(0, 1, buf)
    expect(start).toBe(buf)
    expect(start.dy).toBeCloseTo(0, 6)
    expect(start.pitch).toBeCloseTo(0, 6)
    expect(start.roll).toBeCloseTo(0, 6)
    expect(start.done).toBe(false)

    // Compressed near the floor with downward pitch and slight disoriented roll
    const impact = shaftRecover(dur * .16, 1)
    const beat = shaftRecover(dur * .32, 1)
    expect(impact.dy).toBeLessThan(-.65)
    expect(impact.pitch).toBeLessThan(-.3)
    expect(Math.abs(impact.roll)).toBeGreaterThan(.05)
    expect(impact.pace).toBeLessThan(.05)
    // Holds low through the stunned beat before pushing up
    expect(beat.dy).toBeLessThan(-.65)

    // Mid-stand rising steadily
    const rising = shaftRecover(dur * .6, 1)
    expect(rising.dy).toBeGreaterThan(beat.dy + .15)
    expect(rising.dy).toBeLessThan(-.1)

    // Complete recovery returns every offset cleanly to zero
    const end = shaftRecover(dur, 1)
    expect(end.dy).toBeCloseTo(0, 6)
    expect(end.pitch).toBeCloseTo(0, 6)
    expect(end.roll).toBeCloseTo(0, 6)
    expect(end.pace).toBeCloseTo(1, 6)
    expect(end.done).toBe(true)

    // Stronger fall compresses deeper than a smaller big fall
    const lightLow = shaftRecover(shaftRecoverTime(.3) * .16, .3).dy
    expect(impact.dy).toBeLessThan(lightLow - .1)
  })
})

describe('vitaSeat (slow, heavy CRT glide in Vita rummet)', () => {
  test('glides slowly and heavily from standing pose straight in front of the old CRT screen', () => {
    expect(VITA_GLIDE_TIME).toBeGreaterThanOrEqual(1.6)
    const from = { x: .6, y: ROOMS.vit.y + WALK.eye, z: 6.4, yaw: .8, pitch: -.25 }, buf = {}
    const s0 = vitaSeat(from, 0, buf)
    expect(s0).toBe(buf)
    expect(s0).toEqual({ ...from, roll: 0 })

    const s1 = vitaSeat(from, 1)
    expect(s1.x).toBeCloseTo(VITA_EYE.x, 6)
    expect(s1.y).toBeCloseTo(VITA_EYE.y, 6)
    expect(s1.z).toBeCloseTo(VITA_EYE.z, 6)
    expect(s1.yaw).toBeCloseTo(0, 6)
    expect(s1.pitch).toBeCloseTo(0, 6)
    expect(s1.roll).toBe(0)

    // Mid-glide sits heavily down onto the chair below the linear height chord
    const mid = vitaSeat(from, .55)
    const linearY = from.y + (VITA_EYE.y - from.y) * .55
    expect(mid.y).toBeLessThan(linearY - .05)
    // Heavy reluctant start (moves less than 20% of distance in first 25% of time)
    const early = vitaSeat(from, .25)
    expect(Math.abs(early.x - from.x)).toBeLessThan(Math.abs(VITA_EYE.x - from.x) * .2)
  })

  test('takes the shortest yaw arc across +/-pi', () => {
    const from = { x: 0, y: ROOMS.vit.y + WALK.eye, z: 6.2, yaw: Math.PI - .1, pitch: 0 }
    const s1 = vitaSeat(from, 1)
    expect(Math.abs(Math.atan2(Math.sin(s1.yaw - VITA_EYE.yaw), Math.cos(s1.yaw - VITA_EYE.yaw)))).toBeLessThan(1e-6)
  })
})

describe('uncannyRise (memory-house bed in Tjusterby, ur minnet)', () => {
  test('starts on the pillow, stalls eerily halfway sat up, and stands beside the bed facing slightly wrong', () => {
    expect(UNCANNY_RISE_TIME).toBeGreaterThanOrEqual(2.2)
    const from = { yaw: HEMMA_BED_EYE.yaw, pitch: HEMMA_BED_EYE.pitch }, buf = {}
    const s0 = uncannyRise(0, from, buf)
    expect(s0).toBe(buf)
    expect(s0.x).toBeCloseTo(HEMMA_BED_EYE.x, 6)
    expect(s0.y).toBeCloseTo(HEMMA_BED_EYE.y, 6)
    expect(s0.z).toBeCloseTo(HEMMA_BED_EYE.z, 6)
    expect(s0.yaw).toBeCloseTo(from.yaw, 6)
    expect(s0.pitch).toBeCloseTo(from.pitch, 6)
    expect(s0.roll).toBeCloseTo(0, 6)

    // Half-second uncanny freeze halfway sat up (0.85..1.35 s): height dips slightly instead of rising
    const beforeFreeze = uncannyRise(.85, from)
    const midFreeze = uncannyRise(1.12, from)
    const endFreeze = uncannyRise(1.35, from)
    expect(beforeFreeze.y).toBeGreaterThan(HEMMA_BED_EYE.y + .4)
    expect(midFreeze.y).toBeLessThan(beforeFreeze.y)
    expect(Math.abs(endFreeze.x - beforeFreeze.x)).toBeLessThan(.03)
    expect(Math.abs(endFreeze.y - beforeFreeze.y)).toBeLessThan(.04)

    // Finishes upright at HEMMA_BESIDE_BED facing noticeably off-axis from straight into the room
    const end = uncannyRise(UNCANNY_RISE_TIME, from)
    expect(end.x).toBeCloseTo(HEMMA_BESIDE_BED.x, 6)
    expect(end.z).toBeCloseTo(HEMMA_BESIDE_BED.z, 6)
    expect(end.y).toBeCloseTo(ROOMS.by.y + WALK.eye, 6)
    expect(end.roll).toBeCloseTo(0, 6)
    const wrongOff = Math.abs(Math.atan2(Math.sin(end.yaw - HEMMA_NORMAL_FACE), Math.cos(end.yaw - HEMMA_NORMAL_FACE)))
    expect(wrongOff).toBeGreaterThan(.35)
    expect(Math.abs(Math.atan2(Math.sin(end.yaw - HEMMA_WRONG_FACE), Math.cos(end.yaw - HEMMA_WRONG_FACE)))).toBeLessThan(1e-6)
  })

  test('memory-house bed spot exists in by and standing spot is clear walkable floor outside the bed solid', () => {
    const plan = planNow(), G = createGround(plan)
    const spot = plan.rooms.by.spots.find(s => s.id === 'sangen')
    expect(spot).toBeDefined()
    expect(spot.bed).toBe(true)
    expect(spot.prompt).toBe('Ligg ner')
    // Standing spot has valid floor at by's level and no blocking solid within walker radius
    const floor = G.floor('by', HEMMA_BESIDE_BED.x, HEMMA_BESIDE_BED.z, ROOMS.by.y, 1.6)
    expect(floor).toBeCloseTo(ROOMS.by.y, 2)
    let blocked = false
    G.each('by', HEMMA_BESIDE_BED.x, HEMMA_BESIDE_BED.z, s => {
      if (s.top > floor + .3 && s.y0 < floor + 1.7 &&
        HEMMA_BESIDE_BED.x > s.x0 - WALK.r && HEMMA_BESIDE_BED.x < s.x1 + WALK.r &&
        HEMMA_BESIDE_BED.z > s.z0 - WALK.r && HEMMA_BESIDE_BED.z < s.z1 + WALK.r) blocked = true
    })
    expect(blocked).toBe(false)
  })
})
