// Headless tests for the detailed Borgå å bridges (src/assets/buildings/porvoobridges.js):
// Mannerheimgatan historic 3-arch granite & iron bridge and Alexandersgatan steel tied-arch bridge.
import { describe, test, expect, afterAll } from 'bun:test'
import { existsSync } from 'node:fs'
import * as THREE from 'three/webgpu'
import {
  mannerheimBridge,
  alexanderBridge,
  porvooBridgeLampMat,
  bridgeSpanSamples,
  buildPorvooBridges,
} from '../src/assets/buildings/porvoobridges.js'
import { NIGHT_MATS } from '../src/world/kit.js'
import { buildMain, restoreMap, ROOT } from '../scripts/lib/mainmap.js'

// (buildMain moves the shared tables, SITES, OLD_AT and the rest, onto the real map: put them back for the files after)
afterAll(restoreMap)

const boxOf = obj => { obj.updateMatrixWorld(true); return new THREE.Box3().setFromObject(obj) }
const triCount = obj => {
  let n = 0
  obj.traverse(o => { if (o.isMesh) n += o.geometry.attributes.position.count / 3 })
  return n
}

describe('Borgå å detailed bridges (porvoobridges.js)', () => {
  test('mannerheimBridge builds detailed 1957 concrete beam/slab bridge with night-lit streetlamps and no overhead arches', () => {
    const g = mannerheimBridge()
    expect(g.name).toBe('mannerheimBridge')
    expect(g.children.length).toBe(2)
    expect(triCount(g)).toBeGreaterThan(2000)
    const b = boxOf(g)
    // Piers anchored deep into riverbed and streetlamps rising above the deck (y = 3.5)
    expect(b.min.y).toBeLessThan(-4.5)
    expect(b.max.y).toBeGreaterThan(8)
    const lampMat = porvooBridgeLampMat()
    expect(NIGHT_MATS.some(([m]) => m === lampMat)).toBe(true)
    g.traverse(o => { if (o.isMesh) expect(o.material.isWorldStandardMaterial).toBe(true) })
  })

  test('alexanderBridge builds detailed 2004 white curved concrete slab bridge with boat-hull piers and night-lit lamps', () => {
    const g = alexanderBridge()
    expect(g.name).toBe('alexanderBridge')
    expect(g.children.length).toBe(2)
    expect(triCount(g)).toBeGreaterThan(1500)
    const b = boxOf(g)
    // Boat-hull piers anchored deep into riverbed and slim streetlamps above deck (y = 3.0)
    expect(b.min.y).toBeLessThan(-4.5)
    expect(b.max.y).toBeGreaterThan(8)
    g.traverse(o => { if (o.isMesh) expect(o.material.isWorldStandardMaterial).toBe(true) })
  })

  test('bridgeSpanSamples extracts and pads a water crossing cleanly', () => {
    const pts = [[0, 0, 3], [50, 0, 3]]
    const span = bridgeSpanSamples(pts, x => x >= 15 && x <= 35, { pad: 2.5, step: 1.5 })
    expect(span).toBeTruthy()
    expect(span[0].x).toBeGreaterThanOrEqual(12)
    expect(span[0].x).toBeLessThanOrEqual(14.5)
    expect(span[span.length - 1].x).toBeGreaterThanOrEqual(35.5)
    expect(span[span.length - 1].x).toBeLessThanOrEqual(38)
    expect(span[0].s).toBe(0)
    expect(span[span.length - 1].s).toBeGreaterThan(21)
  })

  const MAIN_META = ROOT + '/public/map/main/meta.json'
  test.skipIf(!existsSync(MAIN_META))('buildPorvooBridges builds both Mannerheimgatan and Alexandersgatan bridges on the real main map', () => {
    const M = buildMain()
    const g = buildPorvooBridges(M.N, M.water)
    const names = g.children.map(c => c.name).sort()
    expect(names).toEqual(['alexanderBridge', 'mannerheimBridge'])
    for (const child of g.children) {
      expect(triCount(child)).toBeGreaterThan(1500)
      const b = boxOf(child)
      // Spans Borgå å in central Borgå (x ~ 1700..1765, z ~ 325..400), with no stray geometry at the origin
      expect(b.min.x).toBeGreaterThan(1680)
      expect(b.max.x).toBeLessThan(1790)
      expect(b.max.x - b.min.x).toBeGreaterThan(20)
      expect(b.min.y).toBeLessThan(-4)
    }
  })
})
