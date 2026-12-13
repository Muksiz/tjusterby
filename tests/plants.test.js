// Headless tests for the standing grass and grain: where they grow (world/plantplan.js) and the pooled meshes round
// the camera (world/plants.js). Run with `bun test`.
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { plantTile, tilesNear, growsAt, TILE, STEPS, tileCells } from '../src/world/plantplan.js'
import { createPlants, clumpGeometry, REACH } from '../src/world/plants.js'
import { KIND } from '../src/world/paint.js'

const everywhere = () => true
const clumps = list => Array.from({ length: list.length / 5 }, (_, i) => list.slice(i * 5, i * 5 + 5))

describe('where they grow', () => {
  test('grass on the meadows, grain of its crop on the fields, nothing elsewhere', () => {
    expect(growsAt(KIND.meadow)).toBe(0)
    expect(growsAt(KIND.farm0)).toBe(1)
    expect(growsAt(KIND.farm6)).toBe(7)
    for (const k of ['forest', 'water', 'sea', 'shore', 'parking', 'pitch', 'res']) expect(growsAt(KIND[k])).toBe(-1)
  })

  test('a tile half field and half meadow grows each on its own half, inside the tile', () => {
    const grows = x => x < TILE * 1.5 ? 3 : 0
    const { grass, grain } = plantTile(1, -2, { grows, free: everywhere })
    expect(grass.length).toBeGreaterThan(0)
    expect(grain.length).toBeGreaterThan(0)
    for (const [x, , , , g] of clumps(grain)) { expect(x).toBeLessThan(TILE * 1.5); expect(g).toBe(3) }
    for (const [x, , , , g] of clumps(grass)) { expect(x).toBeGreaterThanOrEqual(TILE * 1.5); expect(g).toBe(0) }
    for (const [x, z] of [...clumps(grass), ...clumps(grain)]) {
      expect(x).toBeGreaterThanOrEqual(TILE); expect(x).toBeLessThan(TILE * 2)
      expect(z).toBeGreaterThanOrEqual(-TILE * 2); expect(z).toBeLessThan(-TILE)
    }
  })

  test('nothing where the ground is taken, and the rest stays where it was', () => {
    const all = plantTile(0, 0, { grows: () => 2, free: everywhere })
    const half = plantTile(0, 0, { grows: () => 2, free: (x, z) => z > TILE / 2 })
    expect(clumps(half.grain)).toEqual(clumps(all.grain).filter(c => c[1] > TILE / 2))
    expect(plantTile(0, 0, { grows: () => -1, free: everywhere })).toEqual({ grass: [], grain: [] })
  })

  test('low quality grows fewer, and no tile holds more than its cells', () => {
    for (const q of ['high', 'low']) for (const [kind, g] of [['grass', 0], ['grain', 1]]) {
      const n = plantTile(4, 4, { grows: () => g, free: everywhere, steps: STEPS[q] })[kind].length / 5
      expect(n).toBe(tileCells(STEPS[q][kind]))
    }
    expect(tileCells(STEPS.low.grain)).toBeLessThan(tileCells(STEPS.high.grain))
  })

  test('tiles come nearest first, all within reach', () => {
    const t = tilesNear(10, 10, 60)
    expect(t[0].slice(0, 2)).toEqual([0, 0])
    for (let i = 1; i < t.length; i++) expect(t[i][2]).toBeGreaterThanOrEqual(t[i - 1][2])
    expect(t.some(([i, j]) => i === 5 && j === 5)).toBe(false)
  })
})

describe('the meshes round the camera', () => {
  const make = (grows = () => 1) => createPlants(new THREE.Scene(), { grows, free: everywhere, yAt: () => 2 })
  const settle = (p, at, dist = 100) => { for (let i = 0; i < 200; i++) p.update(at, dist) }
  const shown = p => p.group.children.filter(m => m.visible)

  test('one tile a frame until the ring round the target is planted', () => {
    const p = make(), at = { x: 0, z: 0 }
    p.update(at, 100)
    expect(p.tiles.size).toBe(1)
    settle(p, at)
    expect(p.tiles.size).toBe(tilesNear(0, 0, REACH.high.r).length)
    expect(shown(p).length).toBe(p.tiles.size)
    for (const m of shown(p)) { expect(m.castShadow).toBe(false); expect(m.count).toBeLessThanOrEqual(m.instanceMatrix.count) }
  })

  test('meshes are reused as the camera travels, not piling up', () => {
    const p = make()
    settle(p, { x: 0, z: 0 })
    const first = p.group.children.length
    for (let x = 0; x <= 2000; x += 200) settle(p, { x, z: 0 })
    expect(p.group.children.length).toBeLessThan(first * 2)
    for (const t of p.tiles.values()) expect(Math.hypot((t.ti + .5) * TILE - 2000, (t.tj + .5) * TILE)).toBeLessThan(REACH.high.r + TILE * 2)
  })

  test('put away from far off and in winter, building nothing then', () => {
    const p = make()
    p.update({ x: 0, z: 0 }, REACH.high.far + 1)
    expect(p.group.visible).toBe(false)
    p.update({ x: 0, z: 0 }, 50, true)
    expect(p.group.visible).toBe(false)
    expect(p.tiles.size).toBe(0)
  })

  test('a change to the ground plants those tiles again', () => {
    let taken = false
    const p = createPlants(new THREE.Scene(), { grows: () => 1, free: x => !taken || x < 0, yAt: () => 0 })
    settle(p, { x: 0, z: 0 })
    taken = true
    p.refresh(5, 5, 6, 6)
    settle(p, { x: 0, z: 0 })
    expect(p.tiles.get('0,0').grain).toBeNull()
    expect(p.tiles.get('-1,0').grain.count).toBeGreaterThan(0)
  })

  test('changing the quality plants again with the other spacing', () => {
    const p = make()
    settle(p, { x: 0, z: 0 })
    const high = p.tiles.get('0,0').grain.count
    p.setQuality(true)
    expect(p.tiles.size).toBe(0)
    settle(p, { x: 0, z: 0 }, 80)
    expect(p.tiles.get('0,0').grain.count).toBeLessThan(high)
  })

  test('a clump stands on the ground, faces drawn both ways, normals up', () => {
    const g = clumpGeometry({ blades: 4, height: .8, width: .08, spread: .4, lean: .1, ear: .2 })
    const pos = g.attributes.position, nor = g.attributes.normal
    for (let i = 0; i < pos.count; i++) {
      expect(pos.getY(i)).toBeGreaterThanOrEqual(0)
      expect([nor.getX(i), nor.getY(i), nor.getZ(i)]).toEqual([0, 1, 0])
    }
    expect(g.index.count).toBe(4 * 3 * 6)
  })
})
