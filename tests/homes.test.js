// The house styles (src/assets/buildings/homes.js, homeStyles.js): each one's model, the map picker's choice among
// them, their instanced drawing and the close-up trim.
import './canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { readFileSync } from 'node:fs'
import { HOME_STYLES } from '../src/assets/buildings/homeStyles.js'
import { homeGeos, homeMats, SKIRT } from '../src/assets/buildings/homes.js'
import { houseFor } from '../scripts/worldmap/houses.js'
import { buildHouses } from '../src/world/scenery.js'
import { houseList } from '../src/world/board.js'
import { NIGHT_MATS } from '../src/world/kit.js'
import { rng } from '../src/world/geo.js'

describe('house styles', () => {
  test('every style has all its parts, stands on the ground and fits its footprint', () => {
    for (const [name, s] of Object.entries(HOME_STYLES)) {
      const geos = homeGeos(name)
      expect(Object.keys(geos).sort()).toEqual(['fixed', 'lit', 'roof', 'trim', 'wall'])
      const all = new THREE.Box3()
      for (const g of Object.values(geos)) {
        g.computeBoundingBox()
        all.union(g.boundingBox)
        expect(g.attributes.position.array.every(Number.isFinite)).toBe(true)
      }
      expect(all.min.y).toBeCloseTo(-SKIRT)
      expect(all.max.y).toBeGreaterThan(s.h)
      // (eaves, porches, balconies and front steps may reach a little over)
      expect(all.max.x - all.min.x).toBeLessThan(s.w + 2.2)
      expect(all.max.z - all.min.z).toBeLessThan(s.d + 4)
    }
  })
  test('the windows that light up are a night material', () => {
    const { lit } = homeMats()
    expect(NIGHT_MATS.some(([m]) => m === lit)).toBe(true)
  })
})

describe('the picker', () => {
  const draw = (b, area, seed = 3) => {
    const r = rng(seed)
    return Array.from({ length: 400 }, () => houseFor(b, { area }, r))
  }
  const styles = list => new Set(list.map(h => h.style ?? h.kind))
  test('many kinds of one-family houses, sized and painted by their style', () => {
    const list = draw({ kind: 'house' }, 140)
    expect(styles(list).size).toBeGreaterThan(8)
    for (const h of list.filter(h => h.style)) {
      const s = HOME_STYLES[h.style]
      expect(h.kind).toBe(s.kind)
      expect(Math.abs(h.w / s.w - 1)).toBeLessThanOrEqual(.1)
      expect(s.walls).toContain(h.wall)
      expect(s.roofs).toContain(h.roof)
    }
  })
  test('small buildings get small houses, apartment buildings several homes', () => {
    for (const h of draw({ kind: 'house' }, 70)) expect(h.w).toBeLessThan(8)
    for (const h of draw({ kind: 'apartments', levels: 4 }, 500)) expect(h.kind).toBe('block')
    expect([...styles(draw({ kind: 'apartments', levels: 6 }, 500))].sort()).toEqual(['block', 'lamell', 'punkt'])
    expect([...styles(draw({ kind: 'terrace' }, 300))].sort()).toEqual(['parhus', 'radhus'])
  })
  test('barns and commercial buildings keep their own models', () => {
    expect(draw({ kind: 'barn' }, 200)[0].kind).toBe('barn')
    for (const h of draw({ kind: 'retail' }, 900)) { expect(h.kind).toBe('block'); expect(h.style).toBeUndefined() }
  })
})

describe('drawing', () => {
  const house = (style, x, wall = 0xffffff) => ({ kind: HOME_STYLES[style].kind, style, x, z: 0, w: HOME_STYLES[style].w, d: HOME_STYLES[style].d, h: HOME_STYLES[style].h, a: 0, wall, roof: 0x333333, rh: -1 })
  test('the main map is drawn with many styles, read from its file', () => {
    const list = houseList(JSON.parse(readFileSync('public/map/main/houses.json', 'utf8')))
    const used = new Set(list.map(h => h.style).filter(Boolean))
    expect(used.size).toBe(Object.keys(HOME_STYLES).length)
    for (const h of list) if (h.style) expect(HOME_STYLES[h.style].kind).toBe(h.kind)
  })
  test('a style shares one instanced mesh a part, walls in each house\'s paint, without the plain models', () => {
    const g = buildHouses(new THREE.Scene(), [house('jugend', 0, 0xff0000), house('jugend', 20, 0x0000ff)], () => 5)
    const wall = g.getObjectByName('homes-jugend-wall'), c = new THREE.Color()
    expect(wall.count).toBe(2)
    wall.getColorAt(1, c)
    expect(c.getHex()).toBe(0x0000ff)
    expect(g.getObjectByName('houses')?.children.some(m => m.name === 'blocks')).toBeFalsy()
  })
  test('the trim is only on the houses near the camera, and follows their walls down', () => {
    const g = buildHouses(new THREE.Scene(), [house('stuga', 0), house('stuga', 900)], () => 5)
    const wall = g.getObjectByName('homes-stuga-wall'), trim = g.getObjectByName('homes-stuga-trim')
    // (not the flood's to sink: it copies the walls)
    expect(trim.userData.dynamic).toBe(true)
    const eye = new THREE.Vector3(0, 20, 0), m = new THREE.Matrix4()
    g.updateDetails(eye)
    expect(trim.count).toBe(1)
    wall.getMatrixAt(0, m)
    m.elements[13] -= 3
    wall.setMatrixAt(0, m)
    wall.instanceMatrix.needsUpdate = true
    g.updateDetails(eye)
    trim.getMatrixAt(0, m)
    expect(m.elements[13]).toBeCloseTo(2)
    g.updateDetails(eye.set(2000, 20, 0))
    expect(trim.visible).toBe(false)
  })
  test("a plain house's porch and gable trim go down with its body in the flood, and are gone once it is under", () => {
    const plain = { kind: 'house', x: 0, z: 0, w: 6.4, d: 4.8, h: 3.3, a: 0, wall: 0xf1d36a, roof: 0x5b3a30, rh: -1 }
    const g = buildHouses(new THREE.Scene(), [plain], () => 5)
    const porch = g.getObjectByName('house-porches'), gable = g.getObjectByName('house-gable-trim')
    const body = g.getObjectByName('houses-house')
    const eye = new THREE.Vector3(0, 20, 0), m = new THREE.Matrix4(), at = () => { porch.getMatrixAt(0, m); return m.elements[13] }
    g.updateDetails(eye)
    expect(porch.count).toBe(1)
    const y0 = at()
    // (the flood lowers the body 3, the camera still: the trim follows)
    body.getMatrixAt(0, m); m.elements[13] -= 3; body.setMatrixAt(0, m); body.instanceMatrix.needsUpdate = true
    g.updateDetails(eye)
    expect(at()).toBeCloseTo(y0 - 3)
    // (and once it is under, the flood shrinks it to nothing: no trim left standing)
    body.getMatrixAt(0, m); m.scale(new THREE.Vector3(0, 0, 0)); body.setMatrixAt(0, m); body.instanceMatrix.needsUpdate = true
    g.updateDetails(eye)
    expect(porch.count).toBe(0); expect(gable.count).toBe(0)
  })
})
