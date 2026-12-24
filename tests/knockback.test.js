import '../scripts/lib/canvas-stub.js'
import { afterAll, expect, test } from 'bun:test'
import * as THREE from 'three'
import { mainBoard, restoreMap } from '../scripts/lib/mainmap.js'

afterAll(restoreMap)

test('traffic collision queries follow the rendered knockback pose across grid cells', () => {
  const { vehicles } = mainBoard()
  vehicles.update(0, 0, true)
  const c = vehicles.carsOn().find(car => !car.model)
  // Use the individual model path to inspect the transform sent to the renderer.
  c.model = new THREE.Object3D()
  const x = c.x, z = c.z
  vehicles.hitVehicle({ kind: 'car', ref: c }, -1, 0, 70)
  vehicles.update(.1, .1, false)
  const at = (x, z) => vehicles.nearVehicles(x, z, c.y, .35, []).find(o => o.ref === c)
  function checkPose() {
    const p = c.model.position, yaw = c.model.rotation.y
    const box = at(p.x, p.z)
    expect(box).toBeDefined()
    expect(box.x).toBeCloseTo(p.x, 6)
    expect(box.y).toBeCloseTo(p.y, 6)
    expect(box.z).toBeCloseTo(p.z, 6)
    expect(box.hx).toBeCloseTo(Math.cos(yaw), 6)
    expect(box.hz).toBeCloseTo(-Math.sin(yaw), 6)
  }
  expect(c.model.position.x).toBeGreaterThan(x + .3)
  checkPose()
  // Exaggerate the offset to cross a whole cell regardless of spawn position.
  c.hitOx = 55
  vehicles.update(.1, 0, true)
  checkPose()
  expect(at(x, z)).toBeUndefined()
  c.hitOx = 0
  vehicles.update(.1, 0, true)
  checkPose()
})
