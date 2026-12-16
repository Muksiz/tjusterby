import './canvas-stub.js'
import { headlights } from '../src/assets/vehicles/lights.js'
import * as THREE from 'three/webgpu'
import { expect, test } from 'bun:test'
import { MAT } from '../src/world/kit.js'
import { playerCar, poseM5 } from '../src/assets/vehicles/m5.js'
import { CAR } from '../src/world/walk.js'
import { CAR_SIZE } from '../src/world/vehicles.js'

test('the M5 rolls in both directions and steers only its front axle', () => {
  const car = playerCar()
  const { wheels, rear } = car.userData
  const running = rear.emissiveIntensity
  expect(wheels).toHaveLength(4)
  expect((wheels[0].position.x - wheels[1].position.x) * CAR_SIZE).toBeCloseTo(CAR.wheelbase, 1)
  poseM5(car, 1, .2, true)
  expect(rear.emissiveIntensity).toBeGreaterThan(running)
  for (const wheel of wheels) {
    expect(wheel.rotation.y).toBe(wheel.position.x > 0 ? .2 : 0)
    expect(wheel.userData.spin.rotation.z * wheel.position.y).toBeCloseTo(-1)
  }
  poseM5(car, -1, 0, false)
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
  poseM5(car, 0, 0, false)
  expect(shown()).toBe(0)
  poseM5(car, 0, 0, false, bang(.01), 0)
  const early = back()
  expect(shown()).toBeGreaterThan(40)
  expect(glow.map(g => g.material.opacity)).toEqual([0, 0, 0])
  poseM5(car, 0, 0, false, bang(.1), 1)
  expect(back()).toBeLessThan(early)
  for (const g of glow) expect(g.material.opacity).toBeGreaterThan(0)
  poseM5(car, 0, 0, false, bang(.5), 1)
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
    poseM5(car, 0, 0, false, { bangs: 7, bangAge: .045, intensity }, night)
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
