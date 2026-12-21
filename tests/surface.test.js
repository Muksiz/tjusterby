// The drawn surface (src/world/surface.js): heights of a group's upward-facing triangles near a strip.
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { surfaceSteps } from '../src/world/surface.js'

const run = g => { let r; while (!(r = g.next()).done); return r.value }

describe('surface', () => {
  // a road at height 1 over x 0..10, a bridge deck at 6 over it, a wall, and a slab far off the strip
  const group = new THREE.Group()
  const slab = (x0, x1, z0, z1, y) => {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2)
    const m = new THREE.Mesh(g); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); group.add(m); return m
  }
  slab(0, 10, -2, 2, 1)
  slab(4, 6, -3, 3, 6)
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(4, 4)); wall.position.set(2, 2, 0); group.add(wall)
  slab(100, 110, -2, 2, 0)
  group.updateMatrixWorld(true)
  const at = run(surfaceSteps(group, (x, z) => x < 20 && Math.abs(z) < 4))
  test('the height of what is drawn under a point, a bridge overhead passed over', () => {
    expect(at(3, .5, 1.2)).toBeCloseTo(1, 6)
    expect(at(5, 0, 1.2)).toBeCloseTo(1, 6)
    expect(at(5, 0, 6)).toBeCloseTo(6, 6)
  })
  test('walls are no surface, and nothing is kept off the strip', () => {
    expect(at(2, 0, 1.2)).toBeCloseTo(1, 6)
    expect(at(105, 0, 1)).toBeNull()
    expect(at(50, 0, 1)).toBeNull()
  })
})
