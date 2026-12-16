import './canvas-stub.js'
import { headlights } from '../src/assets/vehicles/lights.js'
import * as THREE from 'three/webgpu'
import { expect, test } from 'bun:test'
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
    expect(wheel.rotation.z * wheel.position.y).toBeCloseTo(-1)
  }
  poseM5(car, -1, 0, false)
  expect(rear.emissiveIntensity).toBe(running)
  for (const wheel of wheels) expect(wheel.rotation.z).toBeCloseTo(0)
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
  for (const o of [...car.userData.beam, ...car.userData.flare]) o.removeFromParent()
  const size = new THREE.Box3().setFromObject(car, true).getSize(new THREE.Vector3())
  expect(size.x).toBeCloseTo(5.096, 2)
  expect(size.y).toBeGreaterThan(1.45)
  expect(size.y).toBeLessThan(1.55)
  expect(size.z).toBeGreaterThan(1.9)
  expect(size.z).toBeLessThan(2.18)
})
