// Headless tests for the enlarged detailed Borgå Cathedral & bell tower (src/assets/buildings/cathedral.js),
// Old Porvoo historic buildings (src/assets/buildings/oldporvoo.js), and hilltop placement / Old Porvoo layout
// (src/world/props.js, src/world/places.js).
import { describe, test, expect, afterAll } from 'bun:test'
import { readFileSync, existsSync } from 'node:fs'
import * as THREE from 'three/webgpu'
import { cathedral, BELL_TOWER_POS, cathedralGlassMat } from '../src/assets/buildings/cathedral.js'
import { oldPorvooGeos, buildOldPorvooGroup, oldPorvooMats, oldHouseSeed, OLD_PORVOO_WALLS } from '../src/assets/buildings/oldporvoo.js'
import { CATHEDRAL_HILL, BELL_TOWER_OFFSET, OLD_PORVOO_ZONE, localToWorld, cathedralClearances, planOldPorvoo } from '../src/world/props.js'
import { buildPlaces } from '../src/world/places.js'
import { NIGHT_MATS } from '../src/world/kit.js'
import { houseList } from '../src/world/board.js'
import { gameFootprints } from '../src/world/game.js'
import { buildMain, restoreMap, ROOT } from './mainmap.js'

// (buildMain moves the shared tables, SITES, OLD_AT and the rest, onto the real map: put them back for the files after)
afterAll(restoreMap)

const boxOf = obj => { obj.updateMatrixWorld(true); return new THREE.Box3().setFromObject(obj) }

describe('Borgå Cathedral and separate bell tower (cathedral.js)', () => {
  test('is enlarged and detailed with main nave, separate bell tower, WorldStandardMaterials and night-lit stained glass', () => {
    const g = cathedral()
    expect(g.children.length).toBe(2)
    const [body, bell] = g.children
    expect(body.name).toBe('cathedralBody')
    expect(bell.name).toBe('bellTower')
    expect(bell.position.toArray()).toEqual(BELL_TOWER_POS)
    expect([BELL_TOWER_POS[0], BELL_TOWER_POS[2]]).toEqual(BELL_TOWER_OFFSET)

    const bMain = boxOf(body)
    const bBell = boxOf(bell)
    // Enlarged cathedral nave + annexes and high steep medieval roof + cross
    expect(bMain.max.x - bMain.min.x).toBeGreaterThan(42)
    expect(bMain.max.z - bMain.min.z).toBeGreaterThan(30)
    expect(bMain.max.y).toBeGreaterThan(32)
    expect(bMain.min.y).toBeLessThanOrEqual(-4.5)
    // Enlarged bell tower with tall spire & deep hillside foundation skirt
    expect(bBell.max.x - bBell.min.x).toBeGreaterThan(10)
    expect(bBell.max.y).toBeGreaterThan(34)
    expect(bBell.min.y).toBeLessThanOrEqual(-5.5)

    let totalTris = 0
    const mats = new Set()
    g.traverse(o => {
      if (!o.isMesh) return
      totalTris += o.geometry.attributes.position.count / 3
      mats.add(o.material)
      expect(o.material.isWorldStandardMaterial).toBe(true)
    })
    expect(totalTris).toBeGreaterThan(2000)
    const glass = cathedralGlassMat()
    expect(mats.has(glass)).toBe(true)
    expect(NIGHT_MATS.some(([m]) => m === glass)).toBe(true)
  })

  test('buildPlaces grounds the separate bell tower to the terrain height at its world position', () => {
    const sc = new THREE.Scene()
    const yAt = (x, z) => 10 + (x - 1762) * .08 - (z - 244) * .05
    const g = buildPlaces(sc, { sites: { cathedral: CATHEDRAL_HILL } }, yAt)
    const cat = g.children.find(c => c.name === 'cathedral')
    expect(cat).toBeTruthy()
    const bt = cat.getObjectByName('bellTower')
    expect(bt).toBeTruthy()
    const [bx, bz] = localToWorld(CATHEDRAL_HILL, BELL_TOWER_OFFSET[0], BELL_TOWER_OFFSET[1])
    expect(bt.position.y).toBeCloseTo(yAt(bx, bz) - yAt(CATHEDRAL_HILL[0], CATHEDRAL_HILL[1]), 4)
  })
})

describe('Old Porvoo historic buildings (oldporvoo.js)', () => {
  test('builds detailed geometry for townhouse, mansion, and chapel styles with WorldStandardMaterials', () => {
    for (const sample of [
      { style: 'townhouse', x: 1750, z: 260, w: 7.2, d: 5.0, h: 3.5, a: .3, wall: OLD_PORVOO_WALLS[0], roof: 0x303439 },
      { style: 'mansion', x: 1760, z: 290, w: 13.5, d: 8.2, h: 5.6, a: -.5, wall: OLD_PORVOO_WALLS[1], roof: 0x6b352a },
      { style: 'chapel', x: 1734, z: 220, w: 11.5, d: 6.8, h: 4.8, a: .35, wall: 0x9b2c22, roof: 0x2d3035 },
    ]) {
      const geos = oldPorvooGeos(sample)
      expect(geos.solid).toBeTruthy()
      expect(geos.solid.attributes.position.count).toBeGreaterThan(200)
      expect(geos.solid.attributes.color.count).toBe(geos.solid.attributes.position.count)
      geos.solid.computeBoundingBox()
      expect(geos.solid.boundingBox.min.y).toBeLessThan(-2)
      expect(geos.solid.boundingBox.max.y).toBeGreaterThan(sample.h + 1.5)
    }
    const mats = oldPorvooMats()
    expect(mats.solid.isWorldStandardMaterial).toBe(true)
    expect(mats.glassWarm.isWorldStandardMaterial).toBe(true)
    expect(NIGHT_MATS.some(([m]) => m === mats.glassWarm)).toBe(true)
  })

  test('batches many Old Porvoo buildings into at most 3 static meshes deterministically', () => {
    const items = [
      { style: 'townhouse', x: 1740, z: 250, w: 7, d: 5, h: 3.5, a: .2 },
      { style: 'mansion', x: 1765, z: 295, w: 13, d: 8, h: 5.5, a: 1.1 },
      { style: 'chapel', x: 1734, z: 220, w: 11.5, d: 6.8, h: 4.8, a: .35 },
    ]
    const g1 = buildOldPorvooGroup(items, () => 9)
    const g2 = buildOldPorvooGroup(items, () => 9)
    expect(g1.children.length).toBeLessThanOrEqual(3)
    expect(g1.children.length).toBeGreaterThanOrEqual(2)
    expect(g1.children[0].geometry.attributes.position.count).toBe(g2.children[0].geometry.attributes.position.count)
    expect(oldHouseSeed(items[0])).toBe(oldHouseSeed(items[0]))
  })
})

describe('Old Porvoo hilltop placement and historic quarter planner (props.js)', () => {
  test('converts modern blocks inside Old Porvoo, clears cathedral & bell tower footprints, and places Lilla kyrkan', () => {
    const [bx, bz] = localToWorld(CATHEDRAL_HILL, BELL_TOWER_OFFSET[0], BELL_TOWER_OFFSET[1])
    const houses = [
      // Collides with moved cathedral center -> removed
      { kind: 'house', x: CATHEDRAL_HILL[0] + 4, z: CATHEDRAL_HILL[1] - 2, w: 6.5, d: 4.6, h: 3.2, a: 0 },
      // Collides with bell tower -> removed
      { kind: 'house', x: bx + 1, z: bz - 1, w: 6.2, d: 4.5, h: 3.2, a: 0 },
      // Modern block inside Old Porvoo -> converted to historic mansion
      { kind: 'block', x: 1760, z: 295, w: 13, d: 7.5, h: 7.2, a: -1.1 },
      // Far modern block outside Old Porvoo -> untouched
      { kind: 'block', x: 1920, z: 380, w: 14, d: 8, h: 8, a: 0 },
    ]
    const res = planOldPorvoo({ site: CATHEDRAL_HILL, houses })
    expect(res.gone.has(0)).toBe(true)
    expect(res.gone.has(1)).toBe(true)
    expect(res.gone.has(2)).toBe(true)
    expect(res.gone.has(3)).toBe(false)
    expect(res.oldHouses.some(h => h.style === 'mansion' && Math.hypot(h.x - 1760, h.z - 295) < .1)).toBe(true)
    expect(res.oldHouses.some(h => h.style === 'chapel')).toBe(true)
    // No placed Old Porvoo building overlaps cathedral or bell tower clearances
    const clears = cathedralClearances(CATHEDRAL_HILL)
    for (const h of res.oldHouses) {
      const rad = Math.hypot(h.w, h.d) / 2
      for (const c of clears) expect(Math.hypot(h.x - c.x, h.z - c.z)).toBeGreaterThanOrEqual(c.r + rad)
    }
  })

  const MAIN_HOUSES = ROOT + '/public/map/main/houses.json'
  test.skipIf(!existsSync(MAIN_HOUSES))('places hilltop cathedral, Lilla kyrkan, and historic houses cleanly on the real main map', () => {
    const M = buildMain()
    const houses = houseList(JSON.parse(readFileSync(MAIN_HOUSES, 'utf8')))
    const foot = gameFootprints(M.places.game, M.places.rooms)
    const ok = (x, z, r) => !foot.some(f => Math.hypot(f.x - x, f.z - z) < f.r + r)

    const res = planOldPorvoo({
      site: CATHEDRAL_HILL,
      houses,
      water: M.water,
      roadD: M.L.roadD,
      railD: M.L.railD,
      ok,
    })

    // Hilltop cathedral sits well above river and clear of roads
    expect(M.L.height(CATHEDRAL_HILL[0], CATHEDRAL_HILL[1])).toBeGreaterThan(8.5)
    expect(M.L.roadD(CATHEDRAL_HILL[0], CATHEDRAL_HILL[1])).toBeGreaterThan(25)
    // Every modern block inside Old Porvoo is replaced by a historic Old Porvoo mansion
    const remainingOldBlocks = houses.filter((h, i) => !res.gone.has(i) && h.kind === 'block' &&
      Math.hypot(h.x - OLD_PORVOO_ZONE.x, h.z - OLD_PORVOO_ZONE.z) <= OLD_PORVOO_ZONE.r)
    expect(remainingOldBlocks.length).toBe(0)
    expect(res.oldHouses.filter(h => h.style === 'mansion').length).toBeGreaterThanOrEqual(4)
    expect(res.oldHouses.filter(h => h.style === 'chapel').length).toBe(1)
    expect(res.oldHouses.length).toBeGreaterThan(30)
    // None of the added/converted Old Porvoo houses stand in water or on roads
    for (const h of res.oldHouses) {
      expect(M.water(h.x, h.z)).toBe(false)
      expect(M.L.roadD(h.x, h.z)).toBeGreaterThan(2)
    }
  })
})
