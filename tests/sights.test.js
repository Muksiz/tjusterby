// Borgå's sights (src/world/sights.js): where they stand on the built map, and their models.
import './canvas-stub.js'
import { afterAll, describe, expect, test } from 'bun:test'
import * as THREE from 'three'
import { SIGHTS } from '../src/world/sights.js'
import { sight } from '../src/assets/buildings/sights.js'
import { overlaps, toWorld } from '../src/world/footprint.js'
import { MAT } from '../src/world/kit.js'
import { mainMap, mainTown, pictureKinds, restoreMap } from './mainmap.js'

describe('the sights on the map', () => {
  afterAll(() => restoreMap())
  const over = (s, f) => { for (let u = -.5; u <= .5; u += .125) for (let v = -.5; v <= .5; v += .125) f(...toWorld(s, u * s.w, v * s.d)) }
  test('stand on dry land, off the roads, the small roads and the railway', () => {
    const M = mainMap(), { L } = M, { idx, G } = pictureKinds(M.meta)
    for (const s of SIGHTS) over(s, (x, z) => {
      const kind = G.kinds[idx[Math.floor(z - G.z0) * G.w + Math.floor(x - G.x0)]]
      const at = `${s.id} at ${x.toFixed(1)}, ${z.toFixed(1)}`
      expect({ at, wet: ['water', 'sea', 'shore', 'beach'].includes(kind), road: L.roadD(x, z) > .5, lane: L.laneD(x, z) > .2, rail: L.railD(x, z) > 6 }).toEqual({ at, wet: false, road: true, lane: true, rail: true })
    })
  }, 60000)
  test('no house, garage, old-town building or other place shares their ground', () => {
    const town = mainTown(mainMap())
    for (const s of SIGHTS) {
      expect(town.allHouses.filter(h => overlaps(s, { a: 0, ...h, w: h.w, d: h.d })).map(h => [s.id, h.x, h.z])).toEqual([])
      expect(SIGHTS.filter(o => o !== s && overlaps(s, o, 1)).map(o => o.id)).toEqual([])
    }
    // (the old town keeps its hall, its chapel and most of its houses)
    const styles = town.oldPorvooHouses.map(h => h.style)
    for (const k of ['hall', 'chapel']) expect(styles).toContain(k)
    expect(styles.length).toBeGreaterThan(60)
    // (nothing grows on them)
    const { free } = town.freeOf([])
    for (const s of SIGHTS) expect([s.id, free(s.x, s.z, 1)]).toEqual([s.id, false])
  }, 60000)
})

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
