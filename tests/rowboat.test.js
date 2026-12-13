// The anglers' rowboats (assets/nature/rowboat.js): their shape, and that a followed boat is in the chip's order.
import './canvas-stub.js'
import { expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { rowboat, LIVERIES } from '../src/assets/nature/rowboat.js'
import { FOLLOW_ORDER } from '../src/world/camera.js'

test('a detailed open boat whose floor stays above the water', () => {
  for (let i = 0; i < LIVERIES.length; i++) {
    const m = rowboat(i)
    expect(m.geometry.attributes.position.array.every(Number.isFinite)).toBe(true)
    expect(m.geometry.attributes.position.count).toBeGreaterThan(1500)
    // looking down into it, amidships, the floor or what lies on it is seen before the water
    m.material.side = THREE.FrontSide
    for (const [x, z] of [[0, 0], [-2, .3], [1, -.3], [0, .6]]) {
      const hit = new THREE.Raycaster(new THREE.Vector3(x, 3, z), new THREE.Vector3(0, -1, 0)).intersectObject(m)[0]
      expect(hit.point.y).toBeGreaterThan(.1)
    }
  }
})

test('every kind of boat has a place in the follow order', () => {
  for (const kind of ['tanker', 'segelbåt', 'motorbåt', 'kanot', 'roddbåt']) expect(FOLLOW_ORDER).toContain(kind)
})
