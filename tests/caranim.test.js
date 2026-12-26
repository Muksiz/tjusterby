// Embodied walk <-> cockpit car entry/exit animations (src/world/caranim.js) and their integration in firstperson.js.
import '../scripts/lib/canvas-stub.js'
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import {
  CAR_ENTRY_TIME, CAR_EXIT_TIME, CAR_SWAP_ENTRY, CAR_SWAP_EXIT, carEntry, carExit,
} from '../src/world/caranim.js'
import { createFirstPerson, FOV } from '../src/world/firstperson.js'
import { CAR_SIZE } from '../src/world/vehicles.js'
import { WALKER, walkerYaw } from '../src/world/walk.js'

const carAt = (h = 0, kind = 'm5') => ({ x: 10, y: 0, z: 20, h, kind })
const seatFor = (car, eye) => {
  const fx = Math.cos(car.h), fz = -Math.sin(car.h), rx = -fz, rz = fx
  return {
    x: car.x + (fx * eye[0] + rx * eye[2]) * CAR_SIZE,
    y: car.y + eye[1] * CAR_SIZE,
    z: car.z + (fz * eye[0] + rz * eye[2]) * CAR_SIZE,
    yaw: walkerYaw(car.h),
    pitch: -.22,
  }
}
const M5_SEAT_LOCAL = [-.26, 1.273, -.36]
const SUPRA_SEAT_LOCAL = [-.36, 1.075, -.34]

describe('carEntry and carExit curves', () => {
  test('exact endpoints, clamping, and reusable output object for M5 and Supra', () => {
    for (const [kind, local] of [['m5', M5_SEAT_LOCAL], ['supra', SUPRA_SEAT_LOCAL]]) {
      const car = carAt(.4, kind), seat = seatFor(car, local)
      const from = { x: car.x - 1.5, y: WALKER.eye, z: car.z - 1.5, yaw: seat.yaw + .7, pitch: -.08 }
      const buf = {}
      const s0 = carEntry(0, kind, from, seat, car, buf)
      expect(s0).toBe(buf)
      expect(s0.x).toBeCloseTo(from.x, 6); expect(s0.y).toBeCloseTo(from.y, 6); expect(s0.z).toBeCloseTo(from.z, 6)
      expect(s0.yaw).toBeCloseTo(from.yaw, 6); expect(s0.pitch).toBeCloseTo(from.pitch, 6); expect(s0.roll).toBeCloseTo(0, 6)
      expect(s0.inside).toBe(false)

      const s1 = carEntry(CAR_ENTRY_TIME + 1, kind, from, seat, car, buf)
      expect(s1.x).toBeCloseTo(seat.x, 6); expect(s1.y).toBeCloseTo(seat.y, 6); expect(s1.z).toBeCloseTo(seat.z, 6)
      expect(s1.yaw).toBeCloseTo(seat.yaw, 6); expect(s1.pitch).toBeCloseTo(seat.pitch, 6); expect(s1.roll).toBeCloseTo(0, 6)
      expect(s1.inside).toBe(true)

      const e0 = carExit(-1, kind, seat, from, car, buf)
      expect(e0.x).toBeCloseTo(seat.x, 6); expect(e0.y).toBeCloseTo(seat.y, 6); expect(e0.z).toBeCloseTo(seat.z, 6)
      expect(e0.yaw).toBeCloseTo(seat.yaw, 6); expect(e0.pitch).toBeCloseTo(seat.pitch, 6); expect(e0.roll).toBeCloseTo(0, 6)
      expect(e0.inside).toBe(true)

      const e1 = carExit(CAR_EXIT_TIME, kind, seat, from, car, buf)
      expect(e1.x).toBeCloseTo(from.x, 6); expect(e1.y).toBeCloseTo(from.y, 6); expect(e1.z).toBeCloseTo(from.z, 6)
      expect(e1.yaw).toBeCloseTo(from.yaw, 6); expect(e1.pitch).toBeCloseTo(from.pitch, 6); expect(e1.roll).toBeCloseTo(0, 6)
      expect(e1.inside).toBe(false)
    }
  })

  test('entry ducks under roofline, rolls inward, settles into seat; Supra ducks distinctly lower than M5', () => {
    const m5 = carAt(0, 'm5'), supra = carAt(0, 'supra')
    const m5Seat = seatFor(m5, M5_SEAT_LOCAL), supraSeat = seatFor(supra, SUPRA_SEAT_LOCAL)
    // Standing on the driver's left side (z < car.z when h = 0)
    const from = { x: 9.2, y: WALKER.eye, z: 18.2, yaw: walkerYaw(0), pitch: -.05 }

    const sample = (fn, kind, a, b, car) => {
      let minY = Infinity, maxAbsRoll = 0, rollAtMid = 0
      for (let t = 0; t <= CAR_ENTRY_TIME + 1e-6; t += .01) {
        const p = fn(t, kind, a, b, car)
        if (p.y < minY) minY = p.y
        if (Math.abs(p.roll) > maxAbsRoll) maxAbsRoll = Math.abs(p.roll)
        if (Math.abs(t - .42) < .011) rollAtMid = p.roll
      }
      return { minY, maxAbsRoll, rollAtMid }
    }
    const mIn = sample(carEntry, 'm5', from, m5Seat, m5)
    const sIn = sample(carEntry, 'supra', from, supraSeat, supra)

    // Both duck below their seated eye height while clearing the roofline
    expect(mIn.minY).toBeLessThan(m5Seat.y - .05)
    expect(sIn.minY).toBeLessThan(supraSeat.y - .15)
    // Supra coupe requires a noticeably lower duck and stronger inward roll than M5 saloon
    expect(mIn.minY - sIn.minY).toBeGreaterThan(.25)
    expect(sIn.maxAbsRoll).toBeGreaterThan(mIn.maxAbsRoll * 1.3)
    // Driver's left side entry rolls inward (negative Z roll in YXZ)
    expect(mIn.rollAtMid).toBeLessThan(-.04)
    expect(sIn.rollAtMid).toBeLessThan(-.07)
    // Seat cushion settle dip right before final rest
    const settle = carEntry(.68, 'supra', from, supraSeat, supra)
    expect(settle.y).toBeLessThan(supraSeat.y - .02)
    expect(carEntry(CAR_ENTRY_TIME, 'supra', from, supraSeat, supra).y).toBeCloseTo(supraSeat.y, 6)
  })

  test('exit rolls outward under roofline and hauls upright; passenger side mirrors roll sign', () => {
    const car = carAt(0, 'supra'), seat = seatFor(car, SUPRA_SEAT_LOCAL)
    const leftExit = { x: car.x, y: WALKER.eye, z: car.z - 1.8, yaw: walkerYaw(0), pitch: -.05 }
    const rightExit = { x: car.x, y: WALKER.eye, z: car.z + 1.8, yaw: walkerYaw(0), pitch: -.05 }

    const midL = carExit(.36, 'supra', seat, leftExit, car)
    const midR = carExit(.36, 'supra', seat, rightExit, car)
    const haul = carExit(.70, 'supra', seat, leftExit, car)

    // Outward roll on driver's left exit is positive (opposite of entry's negative inward roll)
    expect(midL.roll).toBeGreaterThan(.07)
    // Passenger-side exit mirrors the roll sign cleanly
    expect(midR.roll).toBeLessThan(-.07)
    // Clears under the roof rail low before hauling upright
    expect(midL.y).toBeLessThan(seat.y - .12)
    expect(haul.y).toBeGreaterThan(seat.y + .2)
    expect(haul.y).toBeLessThan(leftExit.y)
    // Doorway visibility swap threshold
    expect(carExit(CAR_SWAP_EXIT - .02, 'supra', seat, leftExit, car).inside).toBe(true)
    expect(carExit(CAR_SWAP_EXIT + .02, 'supra', seat, leftExit, car).inside).toBe(false)
    expect(carEntry(CAR_SWAP_ENTRY - .02, 'supra', leftExit, seat, car).inside).toBe(false)
    expect(carEntry(CAR_SWAP_ENTRY + .02, 'supra', leftExit, seat, car).inside).toBe(true)
  })

  test('shortest-angle yaw wrap across +/-pi never spins around', () => {
    const car = carAt(Math.PI, 'm5'), seat = seatFor(car, M5_SEAT_LOCAL)
    // Place from.yaw just on the opposite side of the -pi/+pi cut from seat.yaw (pi/2 -> wrap test with h = -pi/2)
    const car2 = carAt(-Math.PI / 2, 'm5'), seat2 = seatFor(car2, M5_SEAT_LOCAL) // seat2.yaw = -pi
    const from = { x: car2.x + 1.8, y: WALKER.eye, z: car2.z, yaw: Math.PI - .15, pitch: 0 }
    const mid = carEntry(CAR_ENTRY_TIME / 2, 'm5', from, seat2, car2)
    const d = Math.abs(Math.atan2(Math.sin(mid.yaw - from.yaw), Math.cos(mid.yaw - from.yaw)))
    expect(d).toBeLessThan(.2)
    // Also sanity check car at pi
    expect(Math.abs(carEntry(CAR_ENTRY_TIME, 'm5', from, seat, car).roll)).toBe(0)
  })
})

describe('firstperson.js embodied car transitions', () => {
  const keep = { add: globalThis.addEventListener, doc: document.addEventListener }
  beforeAll(() => { globalThis.addEventListener = () => {}; document.addEventListener = () => {} })
  afterAll(() => { globalThis.addEventListener = keep.add; document.addEventListener = keep.doc })

  function setup({ reduce = false, carView = { outside: false } } = {}) {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1.6), held = new Set()
    let curBoard = 'main'
    const fp = createFirstPerson({
      scene, camera, carView, controls: { target: new THREE.Vector3(), enabled: true, update() {} },
      el: { addEventListener() {} }, reduce, hooks: {}, keys: { held, fast: false, clear() { held.clear() } },
      ground: () => 0, water: () => false, roads: () => [], segments: () => ({}), solids: () => [], bounds: null,
      weather: { wet: 0 }, winter: () => 0, night: () => 0, board: () => curBoard, between: () => false,
      letGo() {}, fov: f => { camera.fov = f },
    })
    return { fp, scene, camera, held, setBoard: b => { curBoard = b } }
  }

  test('walk <-> cockpit plays embodied duck/swap/settle animation and restores visibility on finish', () => {
    const { fp, scene, camera } = setup({ reduce: false })
    fp.setCars({ m5: null, supra: { x: 0, z: 0, h: 0 } })
    fp.enter(0, -2, walkerYaw(0), true)
    fp.frame(1 / 60)

    // Enter Supra cockpit
    fp.toggleCar()
    expect(fp.mode).toBe('drive')
    expect(fp.cockpit).toBe(true)
    expect(fp.state().blending).toBe(true)
    const model = scene.children.find(o => o.userData.kind === 'mycar')
    // Initially outside the door: exterior visible so the car doesn't vanish before ducking in
    expect(model.userData.exterior.visible).toBe(true)

    let minY = Infinity
    for (let t = 0; t < .30; t += 1 / 60) { fp.frame(1 / 60); minY = Math.min(minY, camera.position.y) }
    expect(model.userData.exterior.visible).toBe(true)

    // Cross the doorway threshold -> exterior hides, interior shows, camera ducks low under coupe roofline
    for (let t = 0; t < .20; t += 1 / 60) { fp.frame(1 / 60); minY = Math.min(minY, camera.position.y) }
    expect(model.userData.exterior.visible).toBe(false)
    expect(minY).toBeLessThan(SUPRA_SEAT_LOCAL[1] * CAR_SIZE - .1)

    // Finish entry
    for (let t = 0; t < .50; t += 1 / 60) fp.frame(1 / 60)
    expect(fp.state().blending).toBe(false)
    expect(model.userData.exterior.visible).toBe(false)
    expect(camera.position.y).toBeCloseTo(SUPRA_SEAT_LOCAL[1] * CAR_SIZE, 2)
    expect(camera.fov).toBeCloseTo(FOV.cockpit, 1)

    // Exit Supra cockpit
    fp.toggleCar()
    expect(fp.mode).toBe('walk')
    expect(fp.cockpit).toBe(false)
    expect(fp.state().blending).toBe(true)
    // Starts inside cockpit pivoting toward door
    expect(model.userData.exterior.visible).toBe(false)

    // Step across doorway swap -> exterior reappears outside
    for (let t = 0; t < .45; t += 1 / 60) fp.frame(1 / 60)
    expect(model.userData.exterior.visible).toBe(true)

    // Finish exit upright at full walker height
    for (let t = 0; t < .55; t += 1 / 60) fp.frame(1 / 60)
    expect(fp.state().blending).toBe(false)
    expect(model.userData.exterior.visible).toBe(true)
    expect(camera.position.y).toBeCloseTo(WALKER.eye, 2)
    expect(camera.fov).toBeCloseTo(FOV.walk, 1)
  })

  test('reduce mode and drive(kind, true) snap immediately; chase view keeps exterior visible', () => {
    const r = setup({ reduce: true })
    r.fp.setCars({ m5: { x: 0, z: 0, h: 0 }, supra: null })
    r.fp.enter(0, -2, walkerYaw(0), true)
    r.fp.toggleCar()
    expect(r.fp.state().blending).toBe(false)
    const m = r.scene.children.find(o => o.userData.kind === 'mycar')
    expect(m.userData.exterior.visible).toBe(false)

    const inst = setup({ reduce: false })
    inst.fp.setCars({ m5: { x: 0, z: 0, h: 0 }, supra: null })
    expect(inst.fp.drive('m5', true)).toBe(true)
    expect(inst.fp.state().blending).toBe(false)

    const chase = setup({ reduce: false, carView: { outside: true } })
    chase.fp.setCars({ m5: { x: 0, z: 0, h: 0 }, supra: null })
    chase.fp.enter(0, -2, walkerYaw(0), true)
    chase.fp.frame(1 / 60)
    chase.fp.toggleCar()
    const cm = chase.scene.children.find(o => o.userData.kind === 'mycar')
    expect(chase.fp.cockpit).toBe(false)
    expect(chase.fp.state().blending).toBe(true)
    expect(cm.userData.exterior.visible).toBe(true)
  })

  test('toggleView, leave, and shift during an active car animation restore clean state', () => {
    const { fp, scene, camera, setBoard } = setup({ reduce: false })
    fp.setCars({ m5: { x: 10, z: 10, h: 0 }, supra: null })
    fp.enter(10, 8, walkerYaw(0), true)
    fp.frame(1 / 60)
    fp.toggleCar()
    fp.frame(.15)
    // Board shift moves car and carMove coordinates seamlessly together
    const xBefore = camera.position.x
    setBoard('lovisa')
    fp.shift(100, -50)
    fp.frame(1 / 60)
    expect(camera.position.x).toBeGreaterThan(xBefore + 90)
    // Switching to chase view mid-entry cancels cleanly and shows exterior
    fp.toggleView()
    const model = scene.children.find(o => o.userData.kind === 'mycar')
    expect(fp.cockpit).toBe(false)
    expect(model.userData.exterior.visible).toBe(true)
    // Leaving mid-exit restores clean state
    fp.toggleView()
    fp.toggleCar()
    fp.frame(.1)
    fp.leave(true)
    expect(fp.active).toBe(false)
    expect(model.userData.exterior.visible).toBe(true)
  })
})
