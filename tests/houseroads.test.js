// No house or tree overlaps a road (its footprint, as scenery.js draws it: w along its own x, d along z, turned by a
// about y, kept outside the road's edge): covering main houses.json, runtime-placed town houses/Old Porvoo/garages,
// Lovisa's houses.json, and forest trees planted beside roads.
import { editHouses } from '../src/world/mapedit.js'
import { test, expect, describe, afterAll } from 'bun:test'
import { readFileSync } from 'node:fs'
import { mainMap, mainTown, restoreMap } from './mainmap.js'
import { TYPES, nearestOn } from '../src/world/roadgraph.js'
import { plantChunk, houseGrid, CROWN, ALPHA_FOREST } from '../src/world/forest.js'
import { MAPS } from '../src/world/scale.js'
import { movedPlaces } from '../src/world/junctiontune.js'
import { MOVED_NEAR } from '../src/world/townplan.js'

afterAll(restoreMap)

describe('houses, trees, and widened roads', () => {
  test('non-dirt roads and lanes are widened while dirt roads stay narrow', () => {
    expect(TYPES.grus.w).toBe(4.8)
    expect(TYPES.grus.lane).toBe(1.25)
    expect(TYPES.vag.w).toBeGreaterThan(6.5)
    expect(TYPES.vag.lane).toBeGreaterThan(1.7)
    expect(TYPES.sten.w).toBeGreaterThan(7)
    expect(TYPES.sten.lane).toBeGreaterThan(1.8)
    expect(TYPES.gata.w).toBeGreaterThan(17)
    expect(TYPES.gata.lane).toBeGreaterThan(3.8)
    expect(TYPES.motorvag.w).toBeGreaterThan(14)
    expect(TYPES.motorvag.lane).toBeGreaterThan(5)
    expect(TYPES.motorvag.fast).toBeGreaterThan(2)
    expect(TYPES.ramp.w).toBeGreaterThan(5.5)
  })

  test('no house on the main map (file or runtime town/Old Porvoo/garages) stands on a road', () => {
    const M = mainMap(), net = M.L.net, H = JSON.parse(readFileSync('public/map/main/houses.json'))
    const check = (list, label) => {
      const on = []
      for (const h of list) for (const r of net.roads) {
        const m = Math.hypot(h.w, h.d) / 2 + r.w / 2
        if (h.x < r.box[0] - m || h.x > r.box[2] + m || h.z < r.box[1] - m || h.z > r.box[3] + m) continue
        const c = Math.cos(h.a), s = Math.sin(h.a)
        let near = Infinity
        for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) {
          near = Math.min(near, net.project(r.id, h.x + u * h.w / 2 * c + v * h.d / 2 * s, h.z - u * h.w / 2 * s + v * h.d / 2 * c).d)
        }
        if (near < r.w / 2) on.push(`${label} (${h.x.toFixed(1)}, ${h.z.toFixed(1)}) on ${r.id} (clear ${(near - r.w / 2).toFixed(2)})`)
      }
      return on
    }
    // (the file's houses near a road the game moves off the import's line, roadclear.js, are stepped off it as the game
    // lays them out, townplan.js offMovedRoads: checked with the town's below)
    const moved = movedPlaces(M.N), byMoved = h => moved.some(([x, z]) => Math.hypot(h.x - x, h.z - z) < MOVED_NEAR)
    const rows = H.map(r => [...r])
    editHouses(rows, 'main')
    expect(check(rows.map(([kind, x, z, w, d, , a]) => ({ kind, x, z, w, d, a })).filter(h => !byMoved(h)), 'file')).toEqual([])
    const town = mainTown(M)
    expect(check(town.houses, 'town')).toEqual([])
    expect(check(town.oldPorvooHouses, 'oldPorvoo')).toEqual([])
    expect(check(town.garages, 'garage')).toEqual([])
    // Nor inside any widened roundabout ring
    const rings = Object.values(M.N.nodes).filter(n => n.kind === 'ring' && n.ring)
    const onRing = []
    for (const h of town.allHouses) {
      const c = Math.cos(h.a), s = Math.sin(h.a)
      for (const r of rings) {
        let near = Infinity
        for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) {
          near = Math.min(near, Math.hypot(h.x + u * h.w / 2 * c + v * h.d / 2 * s - r.x, h.z - u * h.w / 2 * s + v * h.d / 2 * c - r.z))
        }
        if (near < r.ring.ro) onRing.push(`(${h.x.toFixed(1)}, ${h.z.toFixed(1)}) on ring ${r.id}`)
      }
    }
    expect(onRing).toEqual([])
  }, 30000)

  test('no house in Lovisa overlaps a widened road', () => {
    const lovN = JSON.parse(readFileSync('public/map/lovisa/roads.json', 'utf8'))
    const lovH = JSON.parse(readFileSync('public/map/lovisa/houses.json', 'utf8'))
    const segs = Object.values(lovN.segs).map(seg => {
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
      for (const p of seg.pts) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < z0) z0 = p[1]; if (p[1] > z1) z1 = p[1] }
      const hw = TYPES[seg.type].w / 2
      return { seg, hw, x0: x0 - hw, x1: x1 + hw, z0: z0 - hw, z1: z1 + hw }
    })
    const on = []
    for (const [kind, x, z, w, d, , a] of lovH) {
      const c = Math.cos(a), s = Math.sin(a), rad = Math.hypot(w, d) / 2
      for (const { seg, hw, x0, x1, z0, z1 } of segs) {
        if (x + rad < x0 || x - rad > x1 || z + rad < z0 || z - rad > z1) continue
        let near = Infinity
        for (let u = -1; u <= 1; u += .25) for (let v = -1; v <= 1; v += .25) {
          near = Math.min(near, nearestOn(seg.pts, [x + u * w / 2 * c + v * d / 2 * s, z - u * w / 2 * s + v * d / 2 * c]).d)
        }
        if (near < hw) on.push(`${kind} (${x}, ${z}) on ${seg.id} (clear ${(near - hw).toFixed(2)})`)
      }
    }
    expect(on).toEqual([])
  }, 30000)

  test('forest trees keep their crowns clear of every widened road', () => {
    const M = mainMap(), { L } = M, S = MAPS.main
    const env = { kindAt: () => ALPHA_FOREST, roadD: L.roadD, water: L.isWater, houses: houseGrid(mainTown(M).allHouses), rect: S }
    // Sample chunks covering highway, country roads, and Borgå city
    const sample = [[10, 4], [14, 2], [17, 3], [18, 4], [6, 11], [9, 6], [2, 13]]
    let checked = 0
    for (const [cx, cz] of sample) {
      for (const t of plantChunk(cx, cz, env)) {
        checked++
        expect(L.roadD(t.x, t.z)).toBeGreaterThanOrEqual(CROWN[t.kind] * t.s + 1)
      }
    }
    expect(checked).toBeGreaterThan(500)
  }, 30000)
})
