// Kungsporten's car park (towns.js kungsportenLot): the parked cars drawn as scenery leave empty every bay a moving car
// parks in (land.js KUNGS_LOT: free, staff, and the front row's meet bays), so none parks on top of one
import '../scripts/lib/canvas-stub.js'
import { test, expect } from 'bun:test'
import * as THREE from 'three/webgpu'
import { kungsportenLot } from '../src/world/towns.js'
import { KUNGS_LOT } from '../src/world/land.js'
import { CARS } from '../src/assets/vehicles/car.js'

test('no scenery car in a bay the road cars, the commuters or the meetups use', () => {
  const g = kungsportenLot(), m = new THREE.Matrix4(), p = new THREE.Vector3()
  // (both models' parked cars: the Oktania's and the Bassat's paint)
  const all = []; g.traverse(o => { if (o.isInstancedMesh && Object.values(CARS).some(M => o.geometry === M.paint)) all.push(o) })
  expect(all.length).toBeGreaterThan(0)
  for (const cars of all) {
  const { BAY, X0, rows } = KUNGS_LOT
  const used = [...KUNGS_LOT.free, ...KUNGS_LOT.staff, ...KUNGS_LOT.meet.map(k => 100 + k)]
  for (let i = 0; i < cars.count; i++) {
    cars.getMatrixAt(i, m); p.setFromMatrixPosition(m)
    const ri = rows.findIndex(([z]) => Math.abs(p.z - z) < 1), k = Math.floor((p.x - X0) / BAY)
    expect(ri).toBeGreaterThanOrEqual(0)
    expect(used).not.toContain(ri * 100 + k)
  }
  }
})
