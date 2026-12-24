// Car parks in winter: Kungsporten's and Biltema's take the snow as Snigel's lot does (winter.js snowify skips a
// material with userData.noSnow), and Biltema's slab is deep enough to reach down into ground falling away from it
import { describe, test, expect } from 'bun:test'
import '../scripts/lib/canvas-stub.js'
import * as THREE from 'three/webgpu'
import { kungsportenLot } from '../src/world/towns.js'
import { biltema } from '../src/world/sites.js'
import { ROAD_UP } from '../src/world/land.js'

const lotMeshes = g => { const out = []; g.traverse(o => { if (o.isMesh && o.material?.polygonOffsetFactor === -2 && o.material.vertexColors && !o.isInstancedMesh) out.push(o) }); return out }

describe('car parks in winter', () => {
  test('Kungsporten: its asphalt and paint take the snow', () => {
    const g = kungsportenLot()
    const mats = []; g.traverse(o => { if (o.isMesh && o.material?.polygonOffset) mats.push(o.material) })
    expect(mats.length).toBeGreaterThan(1)
    for (const m of mats) expect(m.userData.noSnow).toBeFalsy()
  })
  test('Biltema: its car park takes the snow, its slab reaches a metre and more down', () => {
    const g = biltema(), lots = lotMeshes(g)
    expect(lots.length).toBeGreaterThan(0)
    for (const o of lots) expect(o.material.userData.noSnow).toBeFalsy()
    const bb = new THREE.Box3()
    for (const o of lots) bb.expandByObject(o)
    // (its top a road's surface, the paint .03 over it)
    expect(bb.max.y).toBeGreaterThan(ROAD_UP - .01); expect(bb.max.y).toBeLessThan(ROAD_UP + .05)
    expect(bb.max.y - bb.min.y).toBeGreaterThan(1.2)
  })
})
