// Headless tests for how high the car parks' asphalt lies (src/world/lotfloor.js): found in the scene by its material, so that
// wheels and feet stand on it and not in it. Run with `bun test`.
import '../scripts/lib/canvas-stub.js'
import { expect, test } from 'bun:test'
import * as THREE from 'three'
import { createLotFloor } from '../src/world/lotfloor.js'
import { MAT } from '../src/world/kit.js'

const slab = (w, d, y, mat = MAT.lot) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), mat); m.position.y = y; return m }

test('a lot as high as it is drawn, wherever its group stands, and only while it shows', () => {
  let t = 0
  const root = new THREE.Group(), place = new THREE.Group(), lot = slab(10, 6, .2)
  place.position.set(100, 3, 50); place.rotation.y = Math.PI / 2; place.add(lot); root.add(place)
  root.add(Object.assign(slab(40, 40, 9, MAT.vc)))
  const floor = createLotFloor(root, { now: () => t })
  expect(floor.top(100, 54, 99)).toBeCloseTo(3.2, 5)
  expect(floor.top(104, 50, 99)).toBe(-Infinity) // (turned: it is 6 wide that way)
  expect(floor.top(0, 0, 99)).toBe(-Infinity) // (not a lot's material)
  place.visible = false; t += 5000
  expect(floor.top(100, 54, 99)).toBe(-Infinity)
  place.visible = true; place.position.y = 4; t += 5000
  expect(floor.top(100, 54, 99)).toBeCloseTo(4.2, 5)
  expect(floor.size).toBe(1)
})
