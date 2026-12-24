// Borgå's sights (src/world/sights.js): their models.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three'
import { SIGHTS } from '../src/world/sights.js'
import { sight } from '../src/assets/buildings/sights.js'
import { MAT } from '../src/world/kit.js'

describe('their models', () => {
  test('each has a name and a tip, is at most two meshes, and fits its footprint with its foundation in the ground', () => {
    expect(new Set(SIGHTS.map(s => s.id)).size).toBe(SIGHTS.length)
    for (const s of SIGHTS) {
      expect(s.name && s.tip).toBeTruthy()
      const o = sight(s.id), meshes = []
      o.traverse(m => { if (m.isMesh) meshes.push(m) })
      expect(meshes.length).toBeLessThanOrEqual(2)
      for (const m of meshes) { expect([MAT.vc, MAT.glass]).toContain(m.material); expect(m.geometry.attributes.position.array.every(Number.isFinite)).toBe(true) }
      const b = new THREE.Box3().setFromObject(o)
      expect(b.min.y).toBeLessThan(-1)
      expect(b.max.y).toBeGreaterThan(5)
      // (roofs, steps and canopies may reach a little over)
      for (const [lo, hi, size] of [[b.min.x, b.max.x, s.w], [b.min.z, b.max.z, s.d]]) { expect([s.id, -lo < size / 2 + 1.4]).toEqual([s.id, true]); expect([s.id, hi < size / 2 + 1.4]).toEqual([s.id, true]) }
      const tris = meshes.reduce((t, m) => t + m.geometry.attributes.position.count / 3, 0)
      expect(tris).toBeLessThan(8000)
    }
  })
})
