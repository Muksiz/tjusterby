// The high-detail set's three.js side, built without a GPU (a stub canvas): the materials, the swap hook, the whole area
// as meshes (the new set and the old set's own builders), so a typo in the parts only a browser would run is caught here.
import './canvas-stub.js'
import { test, expect, describe } from 'bun:test'
import { readFileSync } from 'node:fs'
import * as THREE from 'three/webgpu'
import { hdMaterials, hdMaterialList } from '../src/assets-hd/materials.js'
import { takePart, swapUniforms } from '../src/assets-hd/swap.js'
import { buildNew, buildNewSteps, buildOld, buildGround } from '../src/assets-hd/area.js'
import { standardMat } from '../src/world/material.js'
import { KEYS } from '../src/assets-hd/building.js'

const raw = JSON.parse(readFileSync(new URL('../src/assets-hd/area/suburb.json', import.meta.url), 'utf8'))
// (what compare.js adds when it loads the snapshot)
const { x0, z0, n } = raw.grid
raw.height = (x, z) => { const i = Math.min(n - 2, Math.max(0, Math.floor(x - x0))), j = Math.min(n - 2, Math.max(0, Math.floor(z - z0))); return raw.ground[j * n + i] }
raw.roadD = (x, z) => { let best = Infinity; for (const r of raw.roads) for (const p of r.pts) best = Math.min(best, Math.hypot(x - p[0], z - p[1]) - r.w / 2); return best }
raw.inHouse = (x, z, r = 0) => raw.houses.some(h => Math.hypot(x - h.x, z - h.z) < Math.max(h.w, h.d) / 2 + r)

describe('materials', () => {
  test('every material the models ask for exists, and the textures are real', () => {
    const M = hdMaterials()
    for (const k of KEYS) expect(M[k]).toBeDefined()
    expect(hdMaterials()).toBe(M)
    for (const m of hdMaterialList()) expect(m.isWorldStandardMaterial).toBe(true)
    expect(M.wall.map.image.width).toBe(256)
    expect(M.asphalt.normalMap.image.data.length).toBe(512 * 512 * 4)
    // (the lit glass is on the game's night table)
    expect(M.bark.length).toBe(3)
  })
})

describe('the swap hook', () => {
  test('a material takes part once, with its own key, and a plain material is left alone', () => {
    const a = takePart(standardMat({ color: 0xffffff }), 'hd'), b = takePart(standardMat({ color: 0xffffff }), 'old')
    expect(a.fx.swap.key).toBe('swap-hd'); expect(b.fx.swap.key).toBe('swap-old')
    expect(a.customProgramCacheKey()).not.toBe(b.customProgramCacheKey())
    const plain = new THREE.MeshStandardMaterial()
    expect(takePart(plain, 'hd')).toBe(plain)
    expect(swapUniforms.blend.value).toBe(1)
  })
})

describe('the area as meshes', () => {
  test('built a step at a time (issue #323): a step a house and a road, the same set as built whole', () => {
    const steps = buildNewSteps(raw)
    let n = 0, r
    while (!(r = steps.next()).done) n++
    expect(n).toBeGreaterThanOrEqual(raw.houses.length + raw.roads.length)
    const count = g => { let k = 0; g.traverse(o => { if (o.isMesh) k += o.geometry.attributes.position.count * (o.count ?? 1) }); return k }
    expect(count(r.value)).toBe(count(buildNew(raw)))
  })
  test('the new set is a few meshes, no more draw calls than the budget, every material in the swap', () => {
    const hd = buildNew(raw), meshes = []
    hd.traverse(o => { if (o.isMesh) meshes.push(o) })
    expect(hd.userData.stats.houses).toBe(raw.houses.length)
    expect(meshes.length).toBeLessThan(40)
    for (const m of meshes) { expect(m.material.fx.swap.key).toBe('swap-hd'); expect(m.geometry.attributes.position.count).toBeGreaterThan(0) }
    // draw calls the new set costs: houses (a mesh a material), the road, trees (two a kind), the cover
    let tris = 0
    for (const m of meshes) { const g = m.geometry, c = (g.index ? g.index.count : g.attributes.position.count) / 3; tris += c * (m.isInstancedMesh ? m.count : 1) }
    expect(tris).toBeLessThan(1500000)
    expect(hd.userData.stats.cover.tufts).toBeGreaterThan(500)
  })
  test('the old set and the ground build with the game\'s own code', () => {
    const old = buildOld(raw), ground = buildGround(raw)
    let meshes = 0
    old.traverse(o => { if (o.isMesh) meshes++ })
    expect(meshes).toBeGreaterThan(5)
    expect(ground.geometry.attributes.position.count).toBe(n * n)
  })
})
