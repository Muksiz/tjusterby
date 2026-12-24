// Detailed apartment and commercial block buildings (src/assets/buildings/block.js) and their integration in
// src/world/scenery.js buildHouses: geometry bounds, clearance, determinism, night lighting materials, and batching.
import '../scripts/lib/canvas-stub.js'
import { describe, test, expect } from 'bun:test'
import fs from 'fs'
import path from 'path'
import * as THREE from 'three/webgpu'
import { blockSeed, isApartment, blockGeos, blockModel, blockMats, buildBlockGroup } from '../src/assets/buildings/block.js'
import { buildHouses } from '../src/world/scenery.js'
import { NIGHT_MATS } from '../src/world/kit.js'

const boxOf = geo => { geo.computeBoundingBox(); return geo.boundingBox }

describe('detailed apartment and commercial blocks (block.js)', () => {
  test('classifies tall and compact footprints as apartments and wide low footprints as commercial blocks', () => {
    expect(isApartment({ w: 13.2, d: 7.2, h: 9.2 })).toBe(true)
    expect(isApartment({ w: 14.5, d: 8.1, h: 13 })).toBe(true)
    expect(isApartment({ w: 12.8, d: 7.3, h: 6.2 })).toBe(true)
    expect(isApartment({ w: 21.5, d: 14.0, h: 6.3 })).toBe(false)
    expect(isApartment({ w: 18.7, d: 10.6, h: 5.6 })).toBe(false)
  })

  test('apartment blocks have foundation skirt, balconies/canopy within clearance, rooftop structures, and windows above ground', () => {
    const sample = { x: 1626.64, z: 398.54, w: 13.22, d: 7.23, h: 9.2, a: 0, wall: 0xe9e4da }
    const geos = blockGeos(sample)
    expect(geos.solid).not.toBeNull()
    expect(geos.glassOff).not.toBeNull()
    expect(geos.glassWarm).not.toBeNull()

    const sb = boxOf(geos.solid)
    // foundation skirt sinks 1.4 below ground
    expect(sb.min.y).toBeCloseTo(-1.4, 2)
    // roof parapet + penthouse or pitched roof + chimneys rise noticeably above h
    expect(sb.max.y).toBeGreaterThan(sample.h + 1.2)
    // balconies & entrance canopy project beyond d/2 but stay safely inside road/building clearance (< 1.6)
    expect(sb.max.z).toBeGreaterThan(sample.d / 2 + .5)
    expect(sb.max.z).toBeLessThan(sample.d / 2 + 1.4)
    expect(sb.min.z).toBeGreaterThan(-sample.d / 2 - 1.4)
    expect(sb.max.x).toBeLessThan(sample.w / 2 + .7)
    expect(sb.min.x).toBeGreaterThan(-sample.w / 2 - .7)

    // windows never dip into the foundation skirt below ground
    for (const g of [geos.glassOff, geos.glassWarm, geos.glassCool]) {
      if (!g) continue
      const gb = boxOf(g)
      expect(gb.min.y).toBeGreaterThan(0)
      expect(gb.max.y).toBeLessThan(sample.h)
    }
  })

  test('commercial blocks have plinth, parapet + rooftop units/skylights, entrance canopy, and finite unit normals', () => {
    const comm = { x: 1619.85, z: 423.67, w: 21.42, d: 13.67, h: 4.5, a: 2.351, wall: 0xbfc7c9 }
    expect(isApartment(comm)).toBe(false)
    const geos = blockGeos(comm)
    const sb = boxOf(geos.solid)
    expect(sb.min.y).toBeCloseTo(-1.4, 2)
    expect(sb.max.y).toBeGreaterThan(comm.h + .8)
    expect(sb.max.z).toBeGreaterThan(comm.d / 2 + .8) // front entrance canopy
    expect(sb.max.z).toBeLessThan(comm.d / 2 + 1.5)

    const pos = geos.solid.attributes.position.array
    const norm = geos.solid.attributes.normal.array
    for (let i = 0; i < pos.length; i++) expect(Number.isFinite(pos[i])).toBe(true)
    for (let i = 0; i < norm.length; i += 3) {
      const len = Math.hypot(norm[i], norm[i + 1], norm[i + 2])
      expect(len).toBeCloseTo(1, 3)
    }
  })

  test('deterministic geometry for the same building and roof/height variation across apartments', () => {
    const b = { x: 1668.23, z: 403.78, w: 11.82, d: 8.45, h: 13, a: -2.911, wall: 0xe9e4da }
    expect(blockSeed(b)).toBe(blockSeed({ ...b }))
    const a1 = blockGeos(b), a2 = blockGeos(b)
    expect(Array.from(a1.solid.attributes.position.array)).toEqual(Array.from(a2.solid.attributes.position.array))
    expect(Array.from(a1.solid.attributes.color.array)).toEqual(Array.from(a2.solid.attributes.color.array))

    // across 30 seeds, apartment blocks produce distinct roof heights and vertex counts (parapet/hipped/gable + balcony layouts)
    const tops = new Set(), counts = new Set()
    for (let s = 1; s <= 30; s++) {
      const g = blockGeos({ w: 13, d: 7.5, h: 9.2, wall: 0xd9d2c4 }, { seed: s * 97 })
      tops.add(Math.round(boxOf(g.solid).max.y * 10))
      counts.add(g.solid.attributes.position.count)
    }
    expect(tops.size).toBeGreaterThanOrEqual(3)
    expect(counts.size).toBeGreaterThanOrEqual(4)
  })

  test('shared WorldStandardMaterials register warm and cool night window materials in NIGHT_MATS once', () => {
    const m1 = blockMats(), m2 = blockMats()
    expect(m1).toBe(m2)
    for (const mat of Object.values(m1)) expect(mat.isWorldStandardMaterial).toBe(true)
    expect(NIGHT_MATS.filter(([m]) => m === m1.glassWarm).length).toBe(1)
    expect(NIGHT_MATS.filter(([m]) => m === m1.glassCool).length).toBe(1)
    expect(m1.glassWarm.emissiveIntensity).toBe(0)
    expect(m1.glassCool.emissiveIntensity).toBe(0)

    const model = blockModel({ x: 10, z: 20, w: 13, d: 7.5, h: 9.2, wall: 0xe9e4da })
    expect(model.children.length).toBeGreaterThanOrEqual(2)
  })

  test('buildBlockGroup batches all main-map block houses into at most 4 meshes and handles empty input', () => {
    expect(buildBlockGroup([]).children.length).toBe(0)

    const raw = JSON.parse(fs.readFileSync(path.join(import.meta.dir, '../public/map/main/houses.json'), 'utf8'))
    const blocks = raw
      .filter(h => h[0] === 'block')
      .map(h => ({ kind: h[0], x: h[1], y: 0, z: h[2], w: h[3], d: h[4], h: h[5], a: h[6], wall: h[7] }))
    expect(blocks.length).toBeGreaterThan(50)

    const g = buildBlockGroup(blocks)
    expect(g.name).toBe('blocks')
    expect(g.children.length).toBeLessThanOrEqual(4)
    expect(g.children.length).toBeGreaterThanOrEqual(3)
    const solidMesh = g.children.find(m => m.name === 'blocks-solid')
    expect(solidMesh.castShadow).toBe(true)
    expect(solidMesh.receiveShadow).toBe(true)
    for (const m of g.children) {
      if (m !== solidMesh) {
        expect(m.castShadow).toBe(false)
        expect(m.receiveShadow).toBe(true)
      }
      const pos = m.geometry.attributes.position.array
      expect(pos.length).toBeGreaterThan(0)
      for (let i = 0; i < pos.length; i += 97) expect(Number.isFinite(pos[i])).toBe(true)
    }
  })

  test('scenery.js buildHouses renders block houses via buildBlockGroup and other kinds via InstancedMesh', () => {
    const scene = new THREE.Scene()
    const houses = [
      { kind: 'house', x: 0, z: 0, w: 6.4, d: 4.8, h: 3.3, a: 0, wall: 0xf1d36a, roof: 0x5b3a30, rh: -1 },
      { kind: 'block', x: 20, z: 10, w: 13.2, d: 7.5, h: 9.2, a: .5, wall: 0xe9e4da, roof: -1, rh: -1 },
      { kind: 'block', x: 50, z: 10, w: 20.5, d: 13.2, h: 5.5, a: 1.2, wall: 0xbfc7c9, roof: -1, rh: -1 },
    ]
    const g = buildHouses(scene, houses, () => 2)
    const blocksGroup = g.children.find(c => c.name === 'blocks')
    expect(blocksGroup).toBeDefined()
    expect(blocksGroup.children.length).toBeGreaterThanOrEqual(2)
    // regular houses + gable roofs + chimneys still use InstancedMesh
    expect(g.children.some(c => c.isInstancedMesh)).toBe(true)
  })
})
