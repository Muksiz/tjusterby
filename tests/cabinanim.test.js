// First-person embodied animations and physics for the Emsalö cabin (src/world/cabin/cabinanim.js & cabinworld.js):
// striped yard hammock pendulum stability, lie down, side-aware rise with ground clearance; moored wooden boat
// coupled buoyancy/roll physics, stepping down from the jetty and back up; and world integration / resume / reduce.
import '../scripts/lib/canvas-stub.js'
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import {
  BOAT_ENTER_TIME, BOAT_EXIT_TIME, BOAT_EXIT_YAW, BOAT_FACE_YAW, BOAT_SEAT_PITCH,
  CABIN_BOAT, CABIN_HAMMOCK, CABIN_HAMMOCK_LIE_PITCH, CABIN_HAMMOCK_LIE_YAW,
  HAMMOCK_LIE_TIME, HAMMOCK_RISE_TIME,
  besideCabinBoat, besideCabinHammock, boatEnter, boatExit,
  cabinHammockLie, cabinHammockRise, cabinHammockSide,
  createBoatState, createCabinHammockState, hammockApproachSide, hammockCloth,
  nearestCabinInteractable, stepBoat, stepCabinHammock,
} from '../src/world/cabin/cabinanim.js'
import { JETTY, WATER, YARD, floorAt, groundAt } from '../src/world/cabin/cabinplan.js'
import { WALKER, createEnv, stepWalk } from '../src/world/cabin/cabinwalk.js'
import { trunks } from '../src/world/cabin/cabinvista.js'
import { buildCabinWorld } from '../src/world/cabin/cabinworld.js'
import { daylight } from '../src/world/sky.js'

const env = createEnv(trunks())
const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b))

describe('yard hammock pendulum physics (stepCabinHammock)', () => {
  const rock = (press, { secs = 30, dt = 1 / 60, yaw = null, hm = Object.assign(createCabinHammockState(), { seated: true }) } = {}) => {
    const angles = [], out = { angle: 0, eye: { x: 0, y: 0, z: 0 } }
    for (let t = 0; t < secs; t += dt) {
      stepCabinHammock(hm, { s: press(hm, t) }, dt, t, yaw, out)
      angles.push(hm.angle)
    }
    return { hm, angles, max: Math.max(...angles), min: Math.min(...angles) }
  }
  const crossings = angles => angles.filter((a, i) => i && a * angles[i - 1] < 0).length

  test('a held A/D key rocks it across center and cannot hold it out to one side', () => {
    for (const s of [1, -1]) for (const dt of [1 / 144, 1 / 60, .05]) {
      const { angles, max, min } = rock(() => s, { dt })
      expect(s * (s > 0 ? max : min)).toBeGreaterThan(.12)
      expect(crossings(angles)).toBeGreaterThan(20)
      expect(Math.abs(angles.reduce((a, b) => a + b) / angles.length)).toBeLessThan(.05)
    }
  })

  test('no key pattern tips it over or pins it off-center', () => {
    const ways = [
      hm => Math.sign(hm.vel) || 1,
      (_, t) => t % .1 < .05 ? 1 : 0,
      (_, t) => t % .1 < .05 ? 1 : -1,
      (_, t) => t % 2.3 < 1.15 ? 1 : -1,
    ]
    for (const way of ways) for (const dt of [1 / 60, .05]) {
      const { max, min, angles } = rock(way, { secs: 90, dt })
      expect(Math.max(max, -min)).toBeLessThan(.5)
      expect(Math.abs(angles.reduce((a, b) => a + b) / angles.length)).toBeLessThan(.06)
    }
  })

  test('comes back to gentle rest when keys are released, seated or empty', () => {
    for (const seated of [true, false]) {
      const { hm } = rock(() => 1, { secs: 10 })
      hm.seated = seated
      rock(() => 0, { hm })
      expect(Math.abs(hm.angle)).toBeLessThan(.035)
    }
  })

  test('D always swings to the right of whoever lies in it, whichever way they look', () => {
    const { ry } = CABIN_HAMMOCK
    for (const yaw of [ry + .8, ry + 2, ry - .8, ry - Math.PI / 2]) {
      const hm = Object.assign(createCabinHammockState(), { seated: true })
      const from = { ...stepCabinHammock(hm, {}, 0).eye }
      let to
      for (let i = 0; i < 20; i++) to = stepCabinHammock(hm, { s: 1 }, 1 / 60, 0, yaw).eye
      expect((to.x - from.x) * Math.cos(yaw) - (to.z - from.z) * Math.sin(yaw)).toBeGreaterThan(0)
    }
  })
})

describe('yard hammock lie down and first-person rise', () => {
  test('both sides beside the hammock are clear, walkable yard ground', () => {
    const { x, z, ry } = CABIN_HAMMOCK
    for (const off of [0, 1.4, -1.4, 1.8, Math.PI, -1.8]) {
      const yaw = ry + off, side = cabinHammockSide(yaw, env), at = besideCabinHammock(side)
      expect(-Math.sin(yaw) * (at.x - x) - Math.cos(yaw) * (at.z - z)).toBeGreaterThan(0)
      const me = { x: at.x, y: at.y, z: at.z, yaw, pitch: 0 }
      stepWalk(me, { f: 1, s: 0 }, 1e-5, env)
      expect(Math.hypot(me.x - at.x, me.z - at.z)).toBeLessThan(.001)
      expect(me.y).toBeCloseTo(groundAt(at.x, at.z), 3)
    }
  })

  test('cabinHammockSide falls back to the opposite side if the preferred ground is blocked', () => {
    const { ry } = CABIN_HAMMOCK
    const preferred = cabinHammockSide(ry, null) // -1
    const blocked = { ground: { hit: (px, pz) => Math.hypot(px - besideCabinHammock(preferred).x, pz - besideCabinHammock(preferred).z) < .5 } }
    expect(cabinHammockSide(ry, blocked)).toBe(-preferred)
  })

  test('cabinHammockLie eases smoothly from standing onto the cloth and looks up at the canopy', () => {
    const hm = createCabinHammockState(), lying = stepCabinHammock(hm, {}, 0).eye
    const side = 1, spot = besideCabinHammock(side)
    const from = { x: spot.x, y: spot.y + WALKER.eye, z: spot.z, yaw: 1.9, pitch: -.1 }
    expect(hammockApproachSide(spot.x, spot.z)).toBe(1)

    const start = cabinHammockLie(hm, 0, side, from, lying, {})
    expect(start.x).toBeCloseTo(from.x, 5); expect(start.y).toBeCloseTo(from.y, 5); expect(start.z).toBeCloseTo(from.z, 5)
    expect(start.yaw).toBeCloseTo(from.yaw, 5); expect(start.pitch).toBeCloseTo(from.pitch, 5)
    expect(start.roll).toBeCloseTo(0, 5); expect(start.tilt).toBeCloseTo(0, 5)

    // Mid-motion pulls the cloth aside and briefly glances down toward the cloth
    const mid = cabinHammockLie(hm, .28, side, from, lying, {})
    expect(mid.pitch).toBeLessThan(from.pitch)
    expect(Math.abs(hm.pull)).toBeGreaterThan(.05)

    const end = cabinHammockLie(hm, HAMMOCK_LIE_TIME, side, from, lying, {})
    expect(end.x).toBeCloseTo(lying.x, 5); expect(end.y).toBeCloseTo(lying.y, 5); expect(end.z).toBeCloseTo(lying.z, 5)
    expect(angleDiff(end.yaw, CABIN_HAMMOCK_LIE_YAW)).toBeCloseTo(0, 5)
    expect(end.pitch).toBeCloseTo(CABIN_HAMMOCK_LIE_PITCH, 5)
    expect(end.roll).toBeCloseTo(0, 5); expect(end.tilt).toBeCloseTo(1, 5)
    expect(hm.seated).toBe(true); expect(hm.pull).toBe(0)
  })

  test('the eyes never go through the cloth, on the way in or out, from either side', () => {
    const { x, z, ry, pivotY } = CABIN_HAMMOCK, s = Math.sin(ry), c = Math.cos(ry), cloth = {}
    // the eyes in the swinging cloth's own frame: how far over it, or over its edge just outside
    const over = (p, angle) => {
      const dz = (p.x - x) * s + (p.z - z) * c, dy = p.y - pivotY
      const up = dy * Math.cos(angle) + dz * Math.sin(angle), out = dz * Math.cos(angle) - dy * Math.sin(angle)
      const q = Math.abs(out) / hammockCloth(.5, 1).z
      return q > 1.15 ? Infinity : up - hammockCloth(.5, Math.min(1, q), cloth).y
    }
    const run = (time, seated, step) => {
      const hm = Object.assign(createCabinHammockState(), { seated }), pose = { angle: 0, eye: {} }
      let least = Infinity
      for (let t = 0; t <= time; t += 1 / 60) { stepCabinHammock(hm, {}, 1 / 60, 0, null, pose); least = Math.min(least, over(step(hm, t, pose.eye), pose.angle)) }
      return least
    }
    for (const side of [-1, 1]) {
      for (const d of [.92, 1.4, 2.2]) {
        const from = { x: x + s * side * d, z: z + c * side * d, yaw: ry, pitch: 0 }; from.y = groundAt(from.x, from.z) + WALKER.eye
        expect(run(HAMMOCK_LIE_TIME, false, (hm, t, eye) => cabinHammockLie(hm, t, side, from, eye, {}))).toBeGreaterThan(.07)
      }
      const from = { yaw: CABIN_HAMMOCK_LIE_YAW, pitch: CABIN_HAMMOCK_LIE_PITCH }
      expect(run(HAMMOCK_RISE_TIME, true, (hm, t, eye) => cabinHammockRise(hm, t, side, from, eye, {}))).toBeGreaterThan(.1)
    }
  })

  test('cabinHammockRise sits up, the cloth giving under the weight, glances at the grass and stands on clear ground', () => {
    const { ry } = CABIN_HAMMOCK
    for (const side of [-1, 1]) {
      const hm = Object.assign(createCabinHammockState(), { seated: true })
      const lying = stepCabinHammock(hm, {}, 0).eye
      const from = { yaw: CABIN_HAMMOCK_LIE_YAW, pitch: CABIN_HAMMOCK_LIE_PITCH }
      const to = besideCabinHammock(side), face = side < 0 ? ry : ry + Math.PI

      const start = cabinHammockRise(hm, 0, side, from, lying, {})
      expect(start.x).toBeCloseTo(lying.x, 5); expect(start.y).toBeCloseTo(lying.y, 5); expect(start.z).toBeCloseTo(lying.z, 5)
      expect(start.yaw).toBeCloseTo(from.yaw, 5); expect(start.pitch).toBeCloseTo(from.pitch, 5)
      expect(start.roll).toBeCloseTo(0, 5); expect(start.tilt).toBeCloseTo(1, 5)

      const sat = cabinHammockRise(hm, .75, side, from, lying, {})
      expect(sat.y).toBeGreaterThan(lying.y + .25)
      expect(Math.sign(hm.pull)).toBe(side)

      const edge = cabinHammockRise(hm, 1.2, side, from, lying, {})
      expect(edge.pitch).toBeLessThan(-.4)

      const end = cabinHammockRise(hm, HAMMOCK_RISE_TIME, side, from, lying, {})
      expect(end.x).toBeCloseTo(to.x, 5)
      expect(end.y).toBeCloseTo(to.y + WALKER.eye, 5)
      expect(end.z).toBeCloseTo(to.z, 5)
      expect(angleDiff(end.yaw, face)).toBeCloseTo(0, 5)
      expect(Math.abs(end.yaw - from.yaw)).toBeLessThanOrEqual(Math.PI + 1e-6)
      expect(end.roll).toBeCloseTo(0, 5); expect(end.tilt).toBeCloseTo(0, 5)
      expect(hm.seated).toBe(false); expect(hm.pull).toBe(0)
    }
  })
})

describe('moored wooden boat buoyancy, roll physics & jetty boarding', () => {
  test('unoccupied boat bobs gently on waves and stays still when clock is frozen (reduce)', () => {
    const calm = createBoatState()
    for (let i = 0; i < 60; i++) stepBoat(calm, {}, 1 / 60, 0)
    expect(calm.roll).toBeCloseTo(0, 5); expect(calm.heave).toBeCloseTo(0, 5)

    const live = createBoatState()
    let maxRoll = 0, maxHeave = 0
    for (let t = 0; t < 12; t += 1 / 60) {
      stepBoat(live, {}, 1 / 60, t)
      maxRoll = Math.max(maxRoll, Math.abs(live.roll))
      maxHeave = Math.max(maxHeave, Math.abs(live.heave))
    }
    expect(maxRoll).toBeGreaterThan(.015); expect(maxRoll).toBeLessThan(.08)
    expect(maxHeave).toBeGreaterThan(.015); expect(maxHeave).toBeLessThan(.08)
  })

  test('A/D gently shifts weight to rock the seated boat and damps back smoothly when released', () => {
    for (const dt of [1 / 144, 1 / 60, .05]) {
      const bt = Object.assign(createBoatState(), { seated: true })
      // Hold D (lean right = starboard -> negative roll when facing bow)
      for (let t = 0; t < 4; t += dt) stepBoat(bt, { s: 1 }, dt, 0, BOAT_FACE_YAW)
      expect(bt.roll).toBeLessThan(-.08)
      expect(Math.abs(bt.roll)).toBeLessThan(.25)
      expect(bt.heave).toBeLessThan(-.03) // seated weight sinks hull slightly

      // Hold A (lean left = port -> positive roll)
      for (let t = 0; t < 4; t += dt) stepBoat(bt, { s: -1 }, dt, 0, BOAT_FACE_YAW)
      expect(bt.roll).toBeGreaterThan(.08)
      expect(Math.abs(bt.roll)).toBeLessThan(.25)

      // Release -> damps smoothly back toward level
      for (let t = 0; t < 8; t += dt) stepBoat(bt, { s: 0 }, dt, 0, BOAT_FACE_YAW)
      expect(Math.abs(bt.roll)).toBeLessThan(.015)
    }
  })

  test('seated eye rides with boat roll and heave', () => {
    const bt = Object.assign(createBoatState(), { seated: true, roll: 0, heave: 0 })
    const level = { ...stepBoat(bt, {}, 0, 0).eye }
    bt.roll = .14 // port dips down -> eye moves toward port (-X)
    const rolled = { ...stepBoat(bt, {}, 0, 0).eye }
    expect(rolled.x).toBeLessThan(level.x - .08)
    expect(rolled.y).toBeLessThan(level.y)
    bt.roll = 0; bt.heave = -.06
    const sunk = { ...stepBoat(bt, {}, 0, 0).eye }
    expect(sunk.y).toBeCloseTo(level.y - .06 - CABIN_BOAT.thwartZ * Math.sin(-.06 * .08), 4)
  })

  test('besideCabinBoat stands cleanly on the jetty planks, unobstructed', () => {
    const at = besideCabinBoat()
    expect(floorAt(at.x, at.z, JETTY.y)).toBeCloseTo(JETTY.y, 3)
    const me = { x: at.x, y: at.y, z: at.z, yaw: BOAT_EXIT_YAW, pitch: 0 }
    stepWalk(me, { f: 1, s: 0 }, 1e-5, env)
    expect(Math.hypot(me.x - at.x, me.z - at.z)).toBeLessThan(.001)
    expect(me.y).toBeCloseTo(JETTY.y, 3)
  })

  test('boatEnter steps off the jetty into the hull, imparting coupled roll + heave impulses', () => {
    const bt = createBoatState(), pose = { roll: 0, heave: 0, pitch: 0, eye: { x: 0, y: 0, z: 0 } }
    stepBoat(bt, {}, 0, 0, null, pose)
    const j = besideCabinBoat()
    const from = { x: j.x, y: j.y + WALKER.eye, z: j.z, yaw: -Math.PI / 2, pitch: 0 }

    const start = boatEnter(bt, 0, 0, from, pose, {})
    expect(start.x).toBeCloseTo(from.x, 5); expect(start.y).toBeCloseTo(from.y, 5); expect(start.z).toBeCloseTo(from.z, 5)
    expect(start.yaw).toBeCloseTo(from.yaw, 5); expect(start.pitch).toBeCloseTo(from.pitch, 5)
    expect(start.tilt).toBeCloseTo(0, 5)

    // Run through the full 1.2 s transition coupled with live stepBoat physics
    let minPitch = 0, maxRoll = 0, minHeave = 0, heardStep = false
    const dt = 1 / 60, cur = {}
    for (let t = 0; t < BOAT_ENTER_TIME; t += dt) {
      const next = Math.min(BOAT_ENTER_TIME, t + dt)
      stepBoat(bt, {}, dt, 0, null, pose)
      boatEnter(bt, next, t, from, pose, cur)
      minPitch = Math.min(minPitch, cur.pitch)
      maxRoll = Math.max(maxRoll, bt.roll)
      minHeave = Math.min(minHeave, bt.heave)
      if (cur.sound === 'step') heardStep = true
    }
    expect(heardStep).toBe(true)
    expect(minPitch).toBeLessThan(-.35) // downward glance stepping off the jetty
    expect(maxRoll).toBeGreaterThan(.04) // real port-down roll impulse from landing foot
    expect(minHeave).toBeLessThan(-.06) // real downward heave impulse
    expect(bt.seated).toBe(true)
    expect(cur.x).toBeCloseTo(pose.eye.x, 4)
    expect(cur.y).toBeCloseTo(pose.eye.y, 4)
    expect(cur.z).toBeCloseTo(pose.eye.z, 4)
    expect(angleDiff(cur.yaw, BOAT_FACE_YAW)).toBeCloseTo(0, 4)
    expect(cur.pitch).toBeCloseTo(BOAT_SEAT_PITCH, 4)
    expect(cur.roll).toBeCloseTo(0, 5); expect(cur.tilt).toBeCloseTo(1, 5)
  })

  test('boatExit pushes off the rocking hull and settles upright on the jetty', () => {
    const bt = Object.assign(createBoatState(), { seated: true })
    const pose = { roll: 0, heave: 0, pitch: 0, eye: { x: 0, y: 0, z: 0 } }
    for (let i = 0; i < 60; i++) stepBoat(bt, {}, 1 / 60, 0, null, pose)
    const from = { yaw: BOAT_FACE_YAW, pitch: BOAT_SEAT_PITCH }
    const to = besideCabinBoat()

    const start = boatExit(bt, 0, 0, from, pose, {})
    expect(start.x).toBeCloseTo(pose.eye.x, 5); expect(start.y).toBeCloseTo(pose.eye.y, 5); expect(start.z).toBeCloseTo(pose.eye.z, 5)
    expect(start.tilt).toBeCloseTo(1, 5)

    let maxRoll = 0, heardStep = false
    const dt = 1 / 60, cur = {}
    for (let t = 0; t < BOAT_EXIT_TIME; t += dt) {
      const next = Math.min(BOAT_EXIT_TIME, t + dt)
      stepBoat(bt, {}, dt, 0, null, pose)
      boatExit(bt, next, t, from, pose, cur)
      maxRoll = Math.max(maxRoll, bt.roll)
      if (cur.sound === 'step') heardStep = true
    }
    expect(heardStep).toBe(true)
    expect(maxRoll).toBeGreaterThan(.04) // push-off reaction rolls the boat
    expect(bt.seated).toBe(false)
    expect(cur.x).toBeCloseTo(to.x, 4)
    expect(cur.y).toBeCloseTo(to.y + WALKER.eye, 4)
    expect(cur.z).toBeCloseTo(to.z, 4)
    expect(angleDiff(cur.yaw, BOAT_EXIT_YAW)).toBeCloseTo(0, 4)
    expect(cur.roll).toBeCloseTo(0, 5); expect(cur.tilt).toBeCloseTo(0, 5)
  })
})

describe('cabin interactables and cabinworld integration', () => {
  test('nearestCabinInteractable detects car, hammock and moored boat from valid spots only', () => {
    expect(nearestCabinInteractable(YARD.bil.x, YARD.bil.z + 2, groundAt(YARD.bil.x, YARD.bil.z + 2))).toBe('exit')
    expect(nearestCabinInteractable(YARD.bil.x, YARD.bil.z + 2, groundAt(YARD.bil.x, YARD.bil.z + 2), { exit: false })).toBe(null)
    const h = besideCabinHammock(1)
    expect(nearestCabinInteractable(h.x, h.z, h.y)).toBe('hammock')
    const b = besideCabinBoat()
    expect(nearestCabinInteractable(b.x, b.z, b.y)).toBe('boat')
    // Not from the jetty head or from ashore
    expect(nearestCabinInteractable(2, JETTY.head.z0 + 1, JETTY.y)).toBe(null)
    expect(nearestCabinInteractable(2, -26, groundAt(2, -26))).toBe(null)
  })

  let world, states, sounds, worldEl
  const moveListeners = [], upListeners = []
  const day = daylight(.5), cond = { tod: .5, night: day.night, twilight: day.twilight, sun: day.dir, winterK: 0, weather: { mode: 'clear', cloud: 0 }, snowFall: 0, autumn: 1, spring: 0 }
  const cam = new THREE.PerspectiveCamera(66, 1.8, .05, 3900)
  const keys = { held: new Set(), fast: false }
  const step = (w, n, dt = 1 / 30) => { for (let i = 0; i < n; i++) w.update(i * dt, dt, cam, cond) }

  beforeAll(async () => {
    const prevAdd = globalThis.addEventListener, prevRem = globalThis.removeEventListener
    globalThis.addEventListener = (type, fn) => {
      if (type === 'pointermove') moveListeners.push(fn)
      else if (type === 'pointerup') upListeners.push(fn)
      prevAdd?.(type, fn)
    }
    globalThis.removeEventListener = (type, fn) => {
      const list = type === 'pointermove' ? moveListeners : type === 'pointerup' ? upListeners : null
      if (list) { const i = list.indexOf(fn); if (i >= 0) list.splice(i, 1) }
      prevRem?.(type, fn)
    }
    states = []; sounds = []; worldEl = new EventTarget()
    world = await buildCabinWorld({
      el: worldEl, keys, quality: 'low',
      onState: s => states.push(s), onSound: s => sounds.push(s),
    })
  }, 60000)

  afterAll(() => world?.dispose())

  test('yard hammock and moored boat meshes move in the scene and support full enter/exit/resume cycles', () => {
    const hmGroup = world.scene.getObjectByName('yard-hammock-swing')
    const boatGroup = world.scene.getObjectByName('moored-boat')
    expect(hmGroup).toBeTruthy(); expect(boatGroup).toBeTruthy()

    // 1. Approach yard hammock -> prompt 'Hängmatta' -> lie down -> rock -> rise
    const hSpot = besideCabinHammock(1)
    world.look(hSpot.x, hSpot.z, 2.5, 0, hSpot.y)
    expect(states.at(-1)).toMatchObject({ sitting: null, prompt: 'Hängmatta', promptId: 'hammock' })

    expect(world.interact()).toBe(true)
    expect(world.sitting).toBe('hammock')
    step(world, 35) // > 0.9 s lie down completes
    expect(world.sitting).toBe('hammock')
    expect(cam.position.y).toBeCloseTo(CABIN_HAMMOCK.groundY + CABIN_HAMMOCK.lieHeight, 1)

    // Rock with D -> mesh rotates around its tie axis
    keys.held.add('right')
    step(world, 30)
    keys.held.clear()
    expect(Math.abs(hmGroup.rotation.x)).toBeGreaterThan(.04)

    // Stand up -> animated rise takes ~2.1 s
    expect(world.interact()).toBe(true)
    step(world, 20)
    expect(world.sitting).toBe('hammock') // still rising
    step(world, 60)
    expect(world.sitting).toBe(null)
    expect(world.state().sitting).toBe(null)

    // 2. Approach moored boat on jetty -> prompt 'Kliv i båten' -> step in -> rock -> step back out
    const bSpot = besideCabinBoat()
    world.look(bSpot.x, bSpot.z, -Math.PI / 2, 0, bSpot.y)
    expect(states.at(-1)).toMatchObject({ sitting: null, prompt: 'Kliv i båten', promptId: 'boat' })

    sounds.length = 0
    expect(world.interact()).toBe(true)
    expect(world.sitting).toBe('boat')
    step(world, 45) // > 1.2 s step down completes
    expect(world.sitting).toBe('boat')
    expect(sounds).toContain('step')
    expect(Math.abs(boatGroup.rotation.z)).toBeGreaterThan(.005)
    expect(boatGroup.position.y).toBeLessThan(WATER)

    // Keep & back round-trip while seated in boat and hammock
    const keptBoat = JSON.parse(JSON.stringify(world.keep()))
    expect(keptBoat.sitting).toBe('boat')
    world.look(0, 0, 0, 0, 0)
    expect(world.sitting).toBe(null)
    world.back(keptBoat)
    expect(world.sitting).toBe('boat')

    // Free mouse-look persists through transitions (incremental yaw/pitch deltas)
    sounds.length = 0
    expect(world.standUp()).toBe(true)
    step(world, 15)
    expect(world.sitting).toBe('boat') // mid-exit
    // Simulate a drag look mid-transition
    worldEl.dispatchEvent(Object.assign(new Event('pointerdown'), { button: 0, clientX: 100, clientY: 100 }))
    moveListeners.forEach(fn => fn({ buttons: 1, clientX: 200, clientY: 100 }))
    upListeners.forEach(fn => fn({}))
    step(world, 35)
    expect(world.sitting).toBe(null)
    expect(sounds).toContain('step')
    const st = world.state()
    expect(st.x).toBeCloseTo(bSpot.x, 2); expect(st.z).toBeCloseTo(bSpot.z, 2); expect(st.y).toBeCloseTo(JETTY.y, 2)
    // Mouse drag shifted final yaw away from default BOAT_EXIT_YAW by ~-100 * 0.0024 = -0.24 rad
    expect(angleDiff(st.yaw, BOAT_EXIT_YAW)).toBeCloseTo(-.24, 2)
  })

  test('reduce mode snaps instantly into and out of hammock and boat', async () => {
    const reduced = await buildCabinWorld({
      el: new EventTarget(), keys: { held: new Set(), fast: false }, quality: 'low', reduce: true,
      onState: () => {}, onSound: () => {},
    })
    try {
      const h = besideCabinHammock(1)
      reduced.look(h.x, h.z, 0, 0, h.y)
      expect(reduced.interact()).toBe(true)
      expect(reduced.sitting).toBe('hammock')
      expect(reduced.state().pitch).toBeCloseTo(CABIN_HAMMOCK_LIE_PITCH, 4)
      expect(reduced.standUp()).toBe(true)
      expect(reduced.sitting).toBe(null)

      const b = besideCabinBoat()
      reduced.look(b.x, b.z, 0, 0, b.y)
      expect(reduced.interact()).toBe(true)
      expect(reduced.sitting).toBe('boat')
      expect(reduced.state().yaw).toBeCloseTo(BOAT_FACE_YAW, 4)
      expect(reduced.standUp()).toBe(true)
      expect(reduced.sitting).toBe(null)
    } finally {
      reduced.dispose()
    }
  }, 60000)
})
