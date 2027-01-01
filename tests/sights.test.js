// Borgå's sights (src/world/sights.js): their models.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three'
import { SIGHTS, lotPads, lotBeds } from '../src/world/sights.js'
import { sight } from '../src/assets/buildings/sights.js'
import { mainMap } from '../scripts/lib/mainmap.js'
import { settleGround } from '../src/world/settle.js'
import { MAT } from '../src/world/kit.js'

describe('their models', () => {
  test('each has a name and a tip, is at most two meshes (one with a lot, its ways in too, seven and its cars), and fits its footprint with its foundation in the ground', () => {
    expect(new Set(SIGHTS.map(s => s.id)).size).toBe(SIGHTS.length)
    for (const s of SIGHTS) {
      expect(s.name && s.tip).toBeTruthy()
      const o = sight(s.id), meshes = []
      o.traverse(m => { if (m.isMesh && !m.isInstancedMesh) meshes.push(m) })
      expect(meshes.length).toBeLessThanOrEqual(s.plot ? 7 : 2)
      for (const m of meshes) { if (!s.plot) expect([MAT.vc, MAT.glass]).toContain(m.material); expect(m.geometry.attributes.position.array.every(Number.isFinite)).toBe(true) }
      const b = new THREE.Box3().setFromObject(o)
      expect(b.min.y).toBeLessThan(-1)
      expect(b.max.y).toBeGreaterThan(5)
      // (roofs, steps and canopies may reach a little over)
      for (const [lo, hi, size] of [[b.min.x, b.max.x, s.w], [b.min.z, b.max.z, s.d]]) { expect([s.id, -lo < size / 2 + Math.max(1.4, s.out ?? 0)]).toEqual([s.id, true]); expect([s.id, hi < size / 2 + 1.4]).toEqual([s.id, true]) }
      const tris = meshes.reduce((t, m) => t + m.geometry.attributes.position.count / 3, 0)
      expect(tris).toBeLessThan(8000)
    }
  })
})

describe('the restaurants in Kullo', () => {
  const own = (s, x, z) => { const c = Math.cos(s.a), n = Math.sin(s.a), dx = x - s.x, dz = z - s.z; return [dx * c - dz * n, dx * n + dz * c] }
  test('their lots stand clear of the roads on ground laid level at one height out past their edges', () => {
    // (the ground as settle.js leaves it, over the pads and beds)
    const { L } = mainMap(), G = settleGround(L.height, { roadD: L.roadD })
    for (const s of SIGHTS) G.house(s)
    for (const s of SIGHTS.filter(q => q.plot)) {
      const c = Math.cos(s.a), n = Math.sin(s.a), at = (x, z) => [s.x + x * c + z * n, s.z - x * n + z * c]
      for (let u = -1; u <= 1; u += .25) for (let v = -1; v <= 1; v += .25) {
        const p = at(u * s.w / 2, v * s.d / 2)
        expect([s.id, u, v, L.roadD(...p) > .3]).toEqual([s.id, u, v, true])
        // (by a road's edge its own bank counts)
        expect(Math.abs(G.height(...p) - s.level)).toBeLessThan(L.roadD(...p) > 4 ? .02 : .5)
      }
    }
  })
  test('the pads cover the lot and the beds lie within it at its height', () => {
    const pads = lotPads(), beds = lotBeds(.12)
    for (const s of SIGHTS.filter(q => q.plot)) {
      const mine = pads.filter(p => p.key === s.id)
      expect(mine.every(p => p.h === s.level)).toBe(true)
      for (const p of mine) { const [x, z] = own(s, p.x, p.z); expect(x - p.r >= s.plot[0] - .01 && x + p.r <= s.plot[1] + .01 && z - p.r >= s.plot[2] - .01 && z + p.r <= s.plot[3] + .01).toBe(true) }
      const row = beds.filter(b => b.line[0].y === s.level + .12)
      expect(row.length).toBeGreaterThan(3)
      for (const b of row) for (const q of b.line) { const [x, z] = own(s, q[0], q[1]); expect(Math.abs(x) + b.w / 2).toBeLessThanOrEqual(s.w / 2 + .01); expect(Math.abs(z) + b.w / 2).toBeLessThanOrEqual(s.d / 2 + .01) }
    }
  })
})
