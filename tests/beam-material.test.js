import '../scripts/lib/canvas-stub.js'
import { test, expect } from 'bun:test'
import * as THREE from 'three/webgpu'
import { addBeams, headlights } from '../src/assets/vehicles/lights.js'

function beam(ground) {
  const car = new THREE.Group()
  addBeams(car, 2, .65, .6)
  headlights(car, 1, 0, 0, ground)
  return car.userData.beam[0].material
}

test('a shared headlight shader reads the current car’s road heights and shadows', () => {
  const hill = beam(x => Math.max(0, x - 4) * .5)
  const flat = beam(() => 0)
  expect(hill.userData.rows.bH1.w).toBeGreaterThan(4)
  // Three can reuse the first material's node graph for the second draw.
  const seen = new Set()
  for (const root of [hill.positionNode, hill.opacityNode]) root.traverse(node => {
    if (!node.isMaterialReferenceNode || !node.property.startsWith('userData.rows.')) return
    const name = node.property.split('.').at(-1)
    seen.add(name)
    for (const material of [hill, flat]) {
      node.updateReference({ material })
      expect(node.getValueFromReference()).toBe(material.userData.rows[name])
    }
  })
  expect([...seen].sort()).toEqual(['bD0', 'bD1', 'bH0', 'bH1'])
})

test('a vehicle without a road profile starts flat and fully lit at all eight rows', () => {
  for (const row of Object.values(beam(null).userData.rows)) expect(row.toArray()).toEqual([0, 0, 0, 0])
})
