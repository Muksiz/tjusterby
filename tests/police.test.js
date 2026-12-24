// The police van (src/assets/vehicles/police.js): its light bar split out of the model, and its blue lamps flashing in turn
import '../scripts/lib/canvas-stub.js'
import { expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { policeVan, blueLights } from '../src/assets/vehicles/police.js'

test('the van stands on the ground, a blue lamp at either end of its light bar', () => {
  const van = policeVan(), box = new THREE.Box3().setFromObject(van.children[0])
  expect(box.min.y).toBeCloseTo(0, 2)
  const [l, r] = van.userData.blue.map(m => { m.geometry.computeBoundingBox(); return m.geometry.boundingBox })
  expect(l.max.z).toBeLessThan(-.4)
  expect(r.min.z).toBeGreaterThan(.4)
  for (const b of [l, r]) expect(b.min.y).toBeGreaterThan(2)
  // (each a whole block of 12 triangles, none left in the body)
  for (const m of van.userData.blue) expect(m.geometry.attributes.position.count).toBe(36)
})
test('one lamp is lit at a time, or both when nothing should flash', () => {
  const van = policeVan(), lit = (t, still) => { blueLights(van, t, still); return van.userData.blue.map(m => m.material.emissiveIntensity > 1) }
  expect(lit(.1)).toEqual([true, false])
  expect(lit(.4)).toEqual([false, true])
  expect(lit(.4, true)).toEqual([true, true])
})
