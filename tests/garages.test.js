// Garages beside some of the bigger one-family houses (world/garages.js): which houses get one, where it may stand,
// and its model.
import './canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { readFileSync } from 'node:fs'
import { planGarages, GARAGE } from '../src/world/garages.js'
import { garageGeos } from '../src/assets/buildings/homes.js'
import { HOME_STYLES } from '../src/assets/buildings/homeStyles.js'
import { buildHouses } from '../src/world/scenery.js'
import { houseList } from '../src/world/board.js'

const flat = { height: () => 2, roadD: () => 100, railD: () => 100, water: () => false, free: () => true }
// (a spot that passes the one-in-three draw)
const house = (style, i = 0) => ({ kind: HOME_STYLES[style].kind, style, x: i * 30.01, z: 0, w: HOME_STYLES[style].w, d: HOME_STYLES[style].d, h: HOME_STYLES[style].h, a: 0, wall: 0xff0000, roof: 0x333333 })
const many = style => Array.from({ length: 30 }, (_, i) => house(style, i))

describe('planning', () => {
  test('some of the bigger one-family houses get one beside them, the same every time', () => {
    const list = many('allmoge'), garages = planGarages(list, flat)
    expect(garages.length).toBeGreaterThan(5)
    expect(garages.length).toBeLessThan(15)
    expect(planGarages(list, flat)).toEqual(garages)
    for (const g of garages) {
      const h = list.find(h => Math.abs(h.x - g.x) < 10)
      expect(Math.abs(g.x - h.x)).toBeCloseTo((h.w + GARAGE.w) / 2 - .12)
      expect([g.wall, g.roof]).toEqual([h.wall, h.roof])
    }
  })
  test('none for apartment buildings, shared homes or small houses', () => {
    for (const style of ['lamell', 'punkt', 'walkup', 'terrass', 'parhus', 'radhus', 'stuga', 'aframe', 'lhouse']) expect(planGarages(many(style), flat)).toEqual([])
  })
  test('none where it would be on a road, the railway, water, a slope or something else', () => {
    const list = many('mansard')
    for (const bad of [{ roadD: () => 0 }, { railD: () => 0 }, { water: () => true }, { free: () => false }, { height: (x, z) => z }]) {
      expect(planGarages(list, { ...flat, ...bad })).toEqual([])
    }
  })
  test('none into a neighbouring house', () => {
    const h = house('allmoge', 0), side = (h.w + GARAGE.w) / 2
    const boxedIn = [h, ...[-1, 1].map(k => ({ ...house('stuga'), x: k * (side + 1) }))]
    expect(planGarages(boxedIn, flat)).toEqual([])
  })
  test('the main map has them', () => {
    const list = houseList(JSON.parse(readFileSync('public/map/main/houses.json', 'utf8')))
    expect(planGarages(list, flat).length).toBeGreaterThan(20)
  })
})

describe('drawing', () => {
  test('the garage stands on the ground, its door on the front', () => {
    const geos = garageGeos(GARAGE), all = new THREE.Box3()
    for (const g of Object.values(geos)) { g.computeBoundingBox(); all.union(g.boundingBox) }
    expect(all.max.y).toBeGreaterThan(GARAGE.h)
    expect(all.max.z).toBeGreaterThan(GARAGE.d / 2 + .1)
  })
  test('one instanced mesh a part, in the house\'s paint', () => {
    const list = many('allmoge'), garages = planGarages(list, flat)
    const g = buildHouses(new THREE.Scene(), list, () => 2, garages)
    const wall = g.getObjectByName('garages-wall'), c = new THREE.Color()
    expect(wall.count).toBe(garages.length)
    wall.getColorAt(0, c)
    expect(c.getHex()).toBe(0xff0000)
  })
})
