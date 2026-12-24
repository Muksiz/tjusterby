// The farmhouse in the middle of Tjusterby (world/homestead.js): moved over Storkärrsvägen, facing east over its
// yard, its hall in place of a garage, its drive laid out to the road, the plot levelled.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { HOMESTEAD, HOMESTEAD_FROM, homesteadHouse, homesteadPads, paintHomestead } from '../src/world/homestead.js'
import { hallGeos } from '../src/assets/buildings/homes.js'

describe('the plan', () => {
  test('only the one house moves, keeping its size, paint and style', () => {
    const h = { kind: 'house', style: 'parstuga', x: HOMESTEAD_FROM[0], z: HOMESTEAD_FROM[1], w: 9.73, d: 4.55, h: 4.88, a: .266, wall: 1, roof: 2 }
    const m = homesteadHouse(h)
    expect([m.x, m.z, m.a]).toEqual([HOMESTEAD.house.x, HOMESTEAD.house.z, HOMESTEAD.house.a])
    expect([m.w, m.d, m.h, m.wall, m.roof, m.style]).toEqual([h.w, h.d, h.h, h.wall, h.roof, h.style])
    const other = { ...h, x: h.x + 3 }
    expect(homesteadHouse(other)).toBe(other)
  })
  test('the pads cover the whole plot, all at one height', () => {
    const [x0, x1, z0, z1] = HOMESTEAD.plot, pads = homesteadPads()
    expect(new Set(pads.map(p => p.key)).size).toBe(1)
    for (let x = x0; x <= x1; x += 2) for (let z = z0; z <= z1; z += 2) expect(pads.some(p => Math.hypot(p.x - x, p.z - z) <= p.r + .5)).toBe(true)
  })
  test('the gravel lot: under the house, the hall and the yard, inside the levelled plot, the drive starting on it', () => {
    const [x0, x1, z0, z1] = HOMESTEAD.lot, [px0, px1, pz0, pz1] = HOMESTEAD.plot
    const inLot = (x, z, m = 0) => x > x0 + m && x < x1 - m && z > z0 + m && z < z1 - m
    // (the house's and the hall's corners: their w along local x, turned by a)
    const corners = ({ x, z, a }, w, d) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + u * w / 2 * Math.cos(a) + v * d / 2 * Math.sin(a), z - u * w / 2 * Math.sin(a) + v * d / 2 * Math.cos(a)])
    for (const [x, z] of [...corners(HOMESTEAD.house, 9.73, 4.55), ...corners(HOMESTEAD.hall, HOMESTEAD.hall.w, 9.73)]) expect(inLot(x, z, .8)).toBe(true)
    expect(x0 > px0 && x1 < px1 && z0 > pz0 && z1 < pz1).toBe(true)
    expect(inLot(...HOMESTEAD.drive.end)).toBe(true)
    // (painted as asked, the rim a little ragged, nothing outside it)
    const G = { x0: 860, z0: 540, w: 50, h: 40 }, idx = new Uint8Array(G.w * G.h)
    paintHomestead(idx, G, 7)
    const at = (x, z) => idx[Math.floor(z - G.z0) * G.w + Math.floor(x - G.x0)]
    expect(at(HOMESTEAD.house.x, HOMESTEAD.house.z)).toBe(7); expect(at(HOMESTEAD.hall.x, HOMESTEAD.hall.z)).toBe(7)
    expect(at(x0 - 1.5, z0 + 5)).toBe(0); expect(at(x1 + 1.5, z1 - 5)).toBe(0)
  })
  test('the hall model: as long as asked, wider than the house, its door at the front', () => {
    const parts = hallGeos({ w: 6.8, d: 9.73, h: 4.6, rise: 2.3 })
    const box = new THREE.Box3()
    for (const g of Object.values(parts)) { g.computeBoundingBox(); box.union(g.boundingBox) }
    const size = box.getSize(new THREE.Vector3())
    expect(size.x).toBeGreaterThan(6.8); expect(size.x).toBeLessThan(7.8)
    expect(size.z).toBeGreaterThan(9.73); expect(box.max.y).toBeCloseTo(4.6 + 2.3, 0)
    expect(Object.keys(parts)).toContain('fixed')
  })
})
