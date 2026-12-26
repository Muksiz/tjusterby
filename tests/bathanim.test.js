// Embodied first-person animations for Borgå simhall (src/world/bath/bathanim.js) and their mission hooks (swim.js, swimgames.js):
// endpoints, dips, rolls, shortest-arc yaw turns, non-fighting back-float posture, and Sist kvar settle safety.
import { describe, expect, test } from 'bun:test'
import { BATHER, POOLS, SPOTS, UP, createBather, floorAt, slideAt, stepBather } from '../src/world/bath/bathplan.js'
import {
  BACK_FLOAT_IN, BACK_FLOAT_OUT, CLIMB_TIME, SIT_DOWN_TIME, SLIDE_LAUNCH_TIME, STAND_UP_TIME, STEP_OFF_TIME,
  backFloat, climbOut, liesBack, sitPose, slideLaunch, standPose, stepOff,
} from '../src/world/bath/bathanim.js'
import { createBathEnv } from '../src/world/bath/bathsolids.js'
import { LEDGE, createSwim, freshSwim, playerOf } from '../src/story/swim.js'

const { PI } = Math
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))

describe('climbOut (Kliv upp)', () => {
  const from = { x: 10, y: .08, z: -36.6, pitch: .1 }
  const to = { x: 10, y: 0, z: -35.5 }

  test('mantles from water eye height to full standing height with curb glance and lateral roll', () => {
    const start = climbOut(0, from, to, 1), end = climbOut(CLIMB_TIME, from, to, 1)
    expect(start).toMatchObject({ x: from.x, y: from.y, z: from.z, pitch: from.pitch, roll: 0 })
    expect(end.x).toBeCloseTo(to.x, 5)
    expect(end.y).toBeCloseTo(to.y + BATHER.eye, 5)
    expect(end.z).toBeCloseTo(to.z, 5)
    expect(end.pitch).toBeCloseTo(from.pitch, 5)
    expect(end.roll).toBeCloseTo(0, 5)

    // sharp initial arm push lifts well off the water early, glancing down at the tile edge
    const push = climbOut(.22, from, to, 1), plant = climbOut(.48, from, to, 1)
    expect(push.y - from.y).toBeGreaterThan((to.y + BATHER.eye - from.y) * .3)
    expect(plant.pitch).toBeLessThan(from.pitch - .2)
    expect(Math.abs(plant.roll)).toBeGreaterThan(.03)
    // opposite side flips roll direction
    expect(climbOut(.48, from, to, -1).roll).toBeCloseTo(-plant.roll, 5)
    // clamps outside [0, CLIMB_TIME] and reuses out object
    const out = {}
    expect(climbOut(-1, from, to, 1, out)).toBe(out)
    expect(out.y).toBeCloseTo(from.y, 5)
    climbOut(CLIMB_TIME + 5, from, to, 1, out)
    expect(out.y).toBeCloseTo(to.y + BATHER.eye, 5)
  })
})

describe('slideLaunch (Manetbadet chute)', () => {
  const lip = slideAt(0, {})

  test('steps onto rim, swings legs in with pitch dip & roll, leans back, and aligns via shortest yaw arc', () => {
    for (const yaw of [-PI + .15, PI - .15, 0, -PI / 2, lip.yaw]) {
      const from = { x: 84.6, y: 7.6 + BATHER.eye, z: 6.7, yaw, pitch: -.1 }
      const start = slideLaunch(0, from, lip), end = slideLaunch(SLIDE_LAUNCH_TIME, from, lip)
      expect(start.x).toBeCloseTo(from.x, 5)
      expect(start.y).toBeCloseTo(from.y, 5)
      expect(start.z).toBeCloseTo(from.z, 5)
      expect(start.yaw).toBeCloseTo(yaw, 5)
      expect(start.pitch).toBeCloseTo(from.pitch, 5)
      expect(start.roll).toBeCloseTo(0, 5)

      expect(end.x).toBeCloseTo(lip.x, 5)
      expect(end.y).toBeCloseTo(lip.y + .12, 5)
      expect(end.z).toBeCloseTo(lip.z, 5)
      expect(wrap(end.yaw - lip.yaw)).toBeCloseTo(0, 5)
      expect(Math.abs(end.yaw - yaw)).toBeLessThanOrEqual(PI + 1e-6)
      expect(end.pitch).toBeCloseTo(lip.pitch * .8, 5)
      expect(end.roll).toBeCloseTo(0, 5)
    }

    const from = { x: 84.6, y: 7.6 + BATHER.eye, z: 6.7, yaw: lip.yaw, pitch: 0 }
    const rim = slideLaunch(.24, from, lip), swing = slideLaunch(.52, from, lip), lean = slideLaunch(.74, from, lip)
    expect(rim.pitch).toBeLessThan(-.2)
    expect(rim.roll * swing.roll).toBeLessThan(0)
    expect(lean.pitch).toBeGreaterThan(swing.pitch + .15)
    const out = {}
    expect(slideLaunch(.4, from, lip, out)).toBe(out)
  })
})

describe('stepOff (Simma ut over the great hall)', () => {
  const from = { x: LEDGE.x, y: LEDGE.y + BATHER.eye, z: LEDGE.z, pitch: -.05 }

  test('steps past the rim, dips with a stomach-drop arc, then catches and lifts buoyantly', () => {
    const dir = { x: 3, z: 4, dist: 2.5 } // unnormalized on purpose
    const start = stepOff(0, from, dir), mid = stepOff(.64, from, dir), end = stepOff(STEP_OFF_TIME, from, dir)
    expect(start).toMatchObject({ x: from.x, y: from.y, z: from.z, pitch: from.pitch, roll: 0 })
    // dips significantly mid-arc with downward glance and subtle roll
    expect(mid.y).toBeLessThan(from.y - .45)
    expect(mid.pitch).toBeLessThan(from.pitch - .15)
    expect(Math.abs(mid.roll)).toBeGreaterThan(.02)
    // buoyant catch lifts back up before handoff, returning pitch and roll cleanly
    expect(end.y).toBeGreaterThan(mid.y + .35)
    expect(Math.hypot(end.x - from.x, end.z - from.z)).toBeCloseTo(2.5, 5)
    expect(end.x - from.x).toBeCloseTo(1.5, 5)
    expect(end.z - from.z).toBeCloseTo(2.0, 5)
    expect(end.pitch).toBeCloseTo(from.pitch, 5)
    expect(end.roll).toBeCloseTo(0, 5)

    const out = {}
    expect(stepOff(.5, from, dir, out)).toBe(out)
  })

  test('createSwim runs buoyant step-off by default and snaps immediately when reduce is true', () => {
    const runSwim = reduce => {
      const swim = createSwim({ ...freshSwim(), begun: true, step: 'fritt', dives: 5 }, { reduce })
      const me = createBather({ x: LEDGE.x, y: LEDGE.y, z: LEDGE.z, yaw: -PI / 2, pitch: 0 })
      const eyes = { x: me.x, y: me.y + BATHER.eye, z: me.z }, p = playerOf({}, me, {}, eyes, 'hall', null, 0)
      const spot = swim.spot(p)
      expect(spot?.id).toBe('ut')
      spot.use()
      expect(swim.flying).toBe(true)
      let minY = eyes.y, maxRoll = 0, pitchSum = 0, activeFrames = 0
      const dt = 1 / 30
      for (let i = 0; i < Math.ceil((STEP_OFF_TIME + .2) / dt); i++) {
        playerOf(p, me, {}, eyes, 'hall', null, dt)
        swim.drive(dt, p, eyes)
        if (swim.stepPose.active) {
          activeFrames++
          pitchSum += swim.stepPose.dpitch
          maxRoll = Math.max(maxRoll, Math.abs(swim.stepPose.roll))
        }
        minY = Math.min(minY, eyes.y)
      }
      return { eyes, minY, maxRoll, pitchSum, activeFrames, stepPose: { ...swim.stepPose } }
    }

    const anim = runSwim(false)
    expect(anim.activeFrames).toBeGreaterThan(30)
    expect(anim.minY).toBeLessThan(LEDGE.y + BATHER.eye - .4)
    expect(anim.eyes.y).toBeGreaterThan(anim.minY + .3)
    expect(anim.eyes.x).toBeGreaterThan(-38) // cleared the high deck rim
    expect(anim.maxRoll).toBeGreaterThan(.02)
    expect(anim.pitchSum).toBeCloseTo(0, 2)
    expect(anim.stepPose).toMatchObject({ active: false, dpitch: 0, roll: 0 })

    const snap = runSwim(true)
    expect(snap.activeFrames).toBe(0)
    expect(snap.maxRoll).toBe(0)
    expect(snap.eyes.x).toBeCloseTo(LEDGE.x, 4)
  })
})

describe('backFloat (Kupolen / Stjärnbilden)', () => {
  test('eases lower eye height, upward dome pitch drift, and slow watery roll sway cleanly from zero', () => {
    expect(BACK_FLOAT_IN).toBeGreaterThan(0)
    expect(BACK_FLOAT_OUT).toBeGreaterThan(0)
    // at k = 0 everything is strictly zero regardless of clock
    for (const clock of [0, 1.5, 9.2]) {
      expect(backFloat(0, clock)).toEqual({ dy: 0, pitch: 0, roll: 0, bob: 0 })
    }
    // monotonic drop in dy and rise in pitch across k in [0, 1]
    let prevDy = 0, prevPitch = 0
    for (const k of [.2, .4, .6, .8, 1]) {
      const f = backFloat(k, 0)
      expect(f.dy).toBeLessThan(prevDy)
      expect(f.pitch).toBeGreaterThan(prevPitch)
      prevDy = f.dy; prevPitch = f.pitch
    }
    const full = backFloat(1, 0)
    expect(full.dy).toBeLessThan(-.05)
    expect(full.dy).toBeGreaterThan(-.15) // stays safely above underwater fog
    expect(full.pitch).toBeGreaterThan(.35)

    // watery roll oscillates gently both positive and negative over time
    let minR = Infinity, maxR = -Infinity
    for (let t = 0; t < 15; t += .2) {
      const f = backFloat(1, t)
      minR = Math.min(minR, f.roll); maxR = Math.max(maxR, f.roll)
    }
    expect(minR).toBeLessThan(-.02)
    expect(maxR).toBeGreaterThan(.02)
    expect(Math.max(Math.abs(minR), Math.abs(maxR))).toBeLessThan(.07)

    // clamping and out reuse
    const out = {}
    expect(backFloat(2, 0, out)).toBe(out)
    expect(out.pitch).toBeCloseTo(full.pitch, 5)
    expect(backFloat(-1, 3, out).roll).toBe(0)
  })

  test('one lies back in Kupolen by keeping still, and only there', () => {
    const env = createBathEnv(), still = {}, walk = { f: 1 }
    const at = (x, z, level = 0) => { const me = createBather({ x, z, y: floorAt(x, z, level), yaw: 0, pitch: 0 }); for (let i = 0; i < 60; i++) stepBather(me, still, 1 / 60, env); return me }
    const kupol = POOLS.find(p => p.id === 'kupol'), me = at(-69, -45)
    expect(me.pool).toBe(kupol)
    expect(liesBack(me, still)).toBe(true)
    expect(liesBack(me, walk)).toBe(false); expect(liesBack(me, { crouch: true })).toBe(false)
    const deck = at(-69 + 11, -45); expect(deck.pool?.id).not.toBe('kupol'); expect(liesBack(deck, still)).toBe(false)
  })
})

describe('sitPose & standPose (sauna benches & sun loungers)', () => {
  test('sitPose turns by shortest yaw arc, dips weight onto loungers, and handles elevated sauna benches', () => {
    const lounger = { x: 10.4, y: .95, z: -8.2, yaw: PI - .1, pitch: .06 }
    for (const yaw of [-PI + .1, 0, PI / 2, lounger.yaw]) {
      const from = { x: 10, y: BATHER.eye, z: -7.5, yaw, pitch: -.05 }
      const start = sitPose(0, from, lounger, 1), end = sitPose(SIT_DOWN_TIME, from, lounger, 1)
      expect(start).toMatchObject({ x: from.x, y: from.y, z: from.z, yaw, pitch: from.pitch, roll: 0 })
      expect(end.x).toBeCloseTo(lounger.x, 5)
      expect(end.y).toBeCloseTo(lounger.y, 5)
      expect(end.z).toBeCloseTo(lounger.z, 5)
      expect(wrap(end.yaw - lounger.yaw)).toBeCloseTo(0, 5)
      expect(Math.abs(end.yaw - yaw)).toBeLessThanOrEqual(PI + 1e-6)
      expect(end.pitch).toBeCloseTo(lounger.pitch, 5)
      expect(end.roll).toBeCloseTo(0, 5)
    }

    // subtle weight-settle dip below lounger rest height & opposing roll
    const from = { x: 10, y: BATHER.eye, z: -7.5, yaw: 0, pitch: 0 }
    const early = sitPose(.24, from, lounger, 1), settle = sitPose(.6, from, lounger, 1)
    expect(settle.y).toBeLessThan(lounger.y)
    expect(early.roll * settle.roll).toBeLessThan(0)
    expect(sitPose(.24, from, lounger, -1).roll).toBeCloseTo(-early.roll, 5)

    // elevated sauna bench (seat eye slightly higher than standing floor eye)
    const sauna = SPOTS.find(s => s.id === 'hbastu')
    const sTo = { x: sauna.at[0], y: sauna.at[1], z: sauna.at[2], yaw: sauna.yaw, pitch: sauna.pitch }
    const sFrom = { x: sauna.x, y: UP + BATHER.eye, z: sauna.z, yaw: 0, pitch: 0 }
    const sEnd = sitPose(SIT_DOWN_TIME, sFrom, sTo, 1)
    expect(sEnd.y).toBeCloseTo(sTo.y, 5)
    expect(wrap(sEnd.yaw - sTo.yaw)).toBeCloseTo(0, 5)
  })

  test('standPose leans forward with a downward glance and rises smoothly to standing height', () => {
    const from = { x: 10.4, y: .95, z: -8.2, yaw: 1.2, pitch: .06 }
    const to = { x: 10, y: BATHER.eye, z: -7.5 }
    const start = standPose(0, from, to, 1), lean = standPose(.24, from, to, 1), push = standPose(.55, from, to, 1), end = standPose(STAND_UP_TIME, from, to, 1)

    expect(start).toMatchObject({ x: from.x, y: from.y, z: from.z, yaw: from.yaw, pitch: from.pitch, roll: 0 })
    expect(lean.pitch).toBeLessThan(from.pitch - .1)
    expect(push.pitch).toBeLessThan(from.pitch - .12)
    expect(lean.roll * push.roll).toBeLessThan(0)
    expect(standPose(.24, from, to, -1).roll).toBeCloseTo(-lean.roll, 5)
    expect(end.x).toBeCloseTo(to.x, 5)
    expect(end.y).toBeCloseTo(to.y, 5)
    expect(end.z).toBeCloseTo(to.z, 5)
    expect(end.yaw).toBe(from.yaw)
    expect(end.pitch).toBeCloseTo(from.pitch, 5)
    expect(end.roll).toBeCloseTo(0, 5)

    const out = {}
    expect(standPose(.4, from, to, 1, out)).toBe(out)
  })

  test('Sist kvar does not falsely fail while sitting down on the sauna bench', () => {
    const told = []
    const swim = createSwim({ ...freshSwim(), begun: true, step: 'fritt', dives: 5 }, { tell: t => told.push(t) })
    const sauna = SPOTS.find(s => s.id === 'hbastu')
    const me = createBather({ x: sauna.x, y: UP, z: sauna.z, yaw: 0, pitch: 0 })
    const eyes = { x: me.x, y: me.y + BATHER.eye, z: me.z }, p = {}
    const dt = 1 / 30

    // enter hBastu and run a sit-down turn with large yaw change while settling = true
    for (let i = 0; i < 60; i++) {
      me.yaw += .08 // rapid turn during sit-down
      playerOf(p, me, {}, eyes, 'hBastu', 'hbastu', dt, true)
      swim.tick(dt, p)
    }
    expect(told.some(t => t.includes('rörde sig'))).toBe(false)

    // once settled (settling = false) and holding still, Sist kvar completes and wins
    for (let i = 0; i < Math.ceil(27 / dt); i++) {
      playerOf(p, me, {}, eyes, 'hBastu', 'hbastu', dt, false)
      swim.tick(dt, p)
    }
    expect(swim.M.cleared).toContain('still')
    expect(told.some(t => t.includes('rörde sig'))).toBe(false)
  })
})
