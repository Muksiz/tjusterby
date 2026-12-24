import '../scripts/lib/canvas-stub.js'
import { headlights } from '../src/assets/vehicles/lights.js'
import * as THREE from 'three/webgpu'
import { expect, test } from 'bun:test'
import { MAT } from '../src/world/kit.js'
import { playerCar } from '../src/assets/vehicles/m5.js'
import { poseCar } from '../src/assets/vehicles/playercar.js'
import { supraCar } from '../src/assets/vehicles/supra.js'
import { createDebris } from '../src/world/debris.js'
import { createSkidMarks, SKID_LIFE } from '../src/world/skidmarks.js'
import { CAR, createCar, createSurface } from '../src/world/walk.js'
import { CAR_SIZE } from '../src/world/vehicles.js'

test('the M5 rolls in both directions and steers only its front axle', () => {
  const car = playerCar()
  const { wheels, rear } = car.userData
  const running = rear.emissiveIntensity
  expect(wheels).toHaveLength(4)
  expect((wheels[0].position.x - wheels[1].position.x) * CAR_SIZE).toBeCloseTo(CAR.wheelbase, 1)
  poseCar(car, 1, .2, true)
  expect(rear.emissiveIntensity).toBeGreaterThan(running)
  for (const wheel of wheels) {
    expect(wheel.rotation.y).toBe(wheel.position.x > 0 ? .2 : 0)
    expect(wheel.userData.spin.rotation.z * wheel.position.y).toBeCloseTo(-1)
  }
  poseCar(car, -1, 0, false)
  expect(rear.emissiveIntensity).toBe(running)
  for (const wheel of wheels) expect(wheel.userData.spin.rotation.z).toBeCloseTo(0)
})

test('the modern headlights light the road at night and switch off when parked', () => {
  const car = playerCar()
  const { lamps, beam, flare, old } = car.userData
  expect(old).toBe(false)
  expect(lamps).toHaveLength(1)
  expect(flare).toHaveLength(2)
  headlights(car, 1)
  expect(beam[0].visible).toBe(true)
  expect(flare.every(light => light.visible)).toBe(true)
  headlights(car, 0)
  expect(beam[0].visible).toBe(false)
  expect(flare.some(light => light.visible)).toBe(false)
})

test("the M5 is as long as the real car, and no wider or taller than a road car", () => {
  const car = playerCar()
  // (the beam and the glares are light, not car)
  for (const o of [...car.userData.beam, ...car.userData.flare, car.userData.flames, ...car.userData.glow]) o.removeFromParent()
  const size = new THREE.Box3().setFromObject(car, true).getSize(new THREE.Vector3())
  expect(size.x).toBeCloseTo(5.096, 2)
  expect(size.y).toBeGreaterThan(1.45)
  expect(size.y).toBeLessThan(1.55)
  expect(size.z).toBeGreaterThan(1.9)
  expect(size.z).toBeLessThan(2.18)
})

test('no snow settles on the car', () => {
  playerCar().traverse(o => { if (o.isMesh && o.material.isWorldStandardMaterial && o.material !== MAT.ledLamp) expect(o.material.userData.noSnow).toBe(true) })
})

test('a backfire bursts back out of the tips and burns out; its light shows only after dark', () => {
  const car = playerCar(), { flames, glow } = car.userData, { at, look } = flames.geometry.attributes
  const shown = () => { let n = 0; for (let i = 0; i < look.count; i++) if (look.getX(i) > 0 && look.getW(i) > 0) n++; return n }
  const back = () => { let x = 0; for (let i = 0; i < at.count; i++) x = Math.min(x, at.getX(i)); return x }
  const bang = age => ({ bangs: 3, bangAge: age })
  poseCar(car, 0, 0, false)
  expect(shown()).toBe(0)
  poseCar(car, 0, 0, false, bang(.01), 0)
  const early = back()
  expect(shown()).toBeGreaterThan(40)
  expect(glow.map(g => g.material.opacity)).toEqual([0, 0, 0])
  poseCar(car, 0, 0, false, bang(.1), 1)
  expect(back()).toBeLessThan(early)
  for (const g of glow) expect(g.material.opacity).toBeGreaterThan(0)
  poseCar(car, 0, 0, false, bang(.5), 1)
  expect(shown()).toBe(0)
  for (const g of glow) expect(g.material.opacity).toBe(0)
})

test('door shut lines remain visible over both curved flanks of the M5', () => {
  const { exterior, materials } = playerCar().userData
  const body = exterior.children.filter(m => m.material === materials.paint || m.material === materials.trim)
  for (const sign of [-1, 1]) for (const x of [-.81, -.15, .96]) for (const y of [.39, .55, .72, .82]) {
    const ray = new THREE.Raycaster(new THREE.Vector3(x, y, sign * 2), new THREE.Vector3(0, 0, -sign))
    const [seam, paint] = ray.intersectObjects(body)
    expect(seam.object.material === materials.trim).toBe(true)
    expect(paint.object.material === materials.paint).toBe(true)
    expect(paint.distance - seam.distance).toBeLessThan(.01)
  }
})

test('daylight and low-energy crackles reduce the reach and brightness of exhaust fire', () => {
  const car = playerCar()
  const { at, look } = car.userData.flames.geometry.attributes
  function sample(intensity, night) {
    poseCar(car, 0, 0, false, { bangs: 7, bangAge: .045, intensity }, night)
    let alpha = 0, reach = 0
    for (let i = 0; i < look.count; i++) {
      alpha += look.getW(i)
      if (look.getW(i)) reach = Math.max(reach, -at.getX(i))
    }
    return { alpha, reach }
  }
  const day = sample(1, 0), night = sample(1, 1), small = sample(.12, 1)
  expect(day.alpha).toBeGreaterThan(0)
  expect(day.alpha).toBeLessThan(night.alpha * .2)
  expect(small.alpha).toBeLessThan(night.alpha / 2)
  expect(small.reach).toBeLessThan(night.reach)
})

test('front and rear wheels spin independently, reverse lights glow only in reverse, and crash debris matches car paint', () => {
  for (const [make, kind, paintHex] of [[playerCar, 'm5', 0x087663], [supraCar, 'supra', 0x72c5f4]]) {
    const car = make()
    const { wheels, reverse } = car.userData
    expect(reverse).toBeTruthy()
    expect(reverse.emissiveIntensity).toBe(0)
    // RWD/AWD burnout: rear wheels spin while front wheels stay stationary
    poseCar(car, 0, 0, false, { gear: 1, bangs: 0, bangAge: 1 }, 0, 2)
    for (const w of wheels) {
      if (w.position.x > 0) expect(w.userData.spin.rotation.z).toBeCloseTo(0, 6)
      else expect(Math.abs(w.userData.spin.rotation.z)).toBeGreaterThan(4)
    }
    expect(reverse.emissiveIntensity).toBe(0)
    // Reverse lights turn on when gear < 0 and off when rear is broken
    poseCar(car, 0, 0, false, { gear: -1, bangs: 0, bangAge: 1 }, 0, 0)
    expect(reverse.emissiveIntensity).toBeGreaterThan(2)
    car.userData.brokenRear = true
    poseCar(car, 0, 0, false, { gear: -1, bangs: 0, bangAge: 1 }, 0, 0)
    expect(reverse.emissiveIntensity).toBe(0)

    // Crash debris uses the active car's paint palette (green for M5, baby blue for Supra)
    const scene = new THREE.Scene()
    const debris = createDebris(scene)
    debris.burst(0, 0, 0, 1, 0, 14, 8, kind)
    const col = new THREE.Color(), want = new THREE.Color(paintHex)
    let matched = 0
    for (let i = 0; i < 48; i++) {
      debris.update(0, () => 0)
      scene.children[0].getColorAt(i, col)
      if (Math.abs(col.r - want.r) < .01 && Math.abs(col.g - want.g) < .01 && Math.abs(col.b - want.b) < .01) matched++
    }
    expect(matched).toBeGreaterThan(0)
  }
})

test('tyre skid marks appear during drifts/burnouts and fade completely away over time', () => {
  const scene = new THREE.Scene()
  const skids = createSkidMarks(scene)
  const surface = createSurface({ ground: () => 0 })
  expect(skids.mesh.visible).toBe(false)
  expect(skids.count).toBe(0)

  const car = createCar(0, 0, 0, 0, 'supra')
  car.v = 10
  car.slip = .42
  for (let i = 0; i < 12; i++) {
    car.x = i * .45
    skids.record(car, surface, false)
  }
  expect(skids.mesh.visible).toBe(true)
  expect(skids.count).toBeGreaterThan(10)

  // Marks fade out smoothly and disappear completely after SKID_LIFE seconds (never permanent)
  skids.update(SKID_LIFE - 2)
  expect(skids.count).toBeGreaterThan(0)
  skids.update(3)
  expect(skids.count).toBe(0)
  expect(skids.mesh.visible).toBe(false)
})
