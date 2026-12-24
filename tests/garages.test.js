// Garages beside some of the bigger one-family houses (world/garages.js): which houses get one, where it may stand,
// and its model.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { readFileSync } from 'node:fs'
import { planGarages, GARAGE, TOWN_R } from '../src/world/garages.js'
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
  test('out of town more houses have one, the small ones and red cottages too', () => {
    const town = [-TOWN_R * 3, 0]
    for (const style of ['allmoge', 'stuga', 'bungalow', 'parstuga', 'veranda', 'egnahem', 'sax']) {
      const got = planGarages(many(style), { ...flat, town }).length
      expect(got).toBeGreaterThan(15)
      expect(got).toBeLessThan(25)
    }
    const red = Array.from({ length: 30 }, (_, i) => ({ kind: 'red', x: i * 30.01, z: 0, w: 5, d: 4, h: 2.5, a: 0, wall: 0xffffff, roof: -1 }))
    const garages = planGarages(red, { ...flat, town })
    expect(garages.length).toBeGreaterThan(15)
    for (const g of garages) { expect(g.wall).not.toBe(0xffffff); expect(g.roof).toBeGreaterThanOrEqual(0) }
    // (in town they stay as they were)
    expect(planGarages(red, { ...flat, town: [0, 0] }).filter(g => g.x < TOWN_R)).toEqual([])
    expect(planGarages(many('stuga').slice(0, 10), { ...flat, town: [0, 0] })).toEqual([])
    for (const style of ['lamell', 'radhus', 'parhus', 'aframe', 'lhouse', 'tradgard', 'kedja', 'skargard', 'atrium']) expect(planGarages(many(style), { ...flat, town })).toEqual([])
  })
  test('a garage leaves room for towers, decks and ladders', () => {
    for (const [style, side] of [['jugend', -1], ['nordic', -1], ['allmoge', -1], ['egnahem', 1]]) {
      const list = many(style), garages = planGarages(list, { ...flat, town: [-TOWN_R * 3, 0] })
      expect(garages.length).toBeGreaterThan(0)
      for (const g of garages) expect(Math.sign(g.x - list.find(h => Math.abs(h.x - g.x) < 10).x)).toBe(side)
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
  test('some stand open, a car inside that fits through the door', () => {
    const garages = planGarages(many('allmoge'), flat), open = garages.filter(g => g.open).length
    expect(open).toBeGreaterThan(0)
    expect(open).toBeLessThan(garages.length / 2)
    const { car } = garageGeos(GARAGE, true)
    car.computeBoundingBox()
    expect(car.boundingBox.max.x - car.boundingBox.min.x).toBeLessThan(2.94)
    expect(car.boundingBox.max.z).toBeLessThan(GARAGE.d / 2)
    expect(garageGeos(GARAGE).car).toBeUndefined()
    // nothing of the walls or plinth stands across the doorway
    const geos = garageGeos(GARAGE, true)
    for (const g of [geos.wall, geos.fixed]) {
      const hit = new THREE.Raycaster(new THREE.Vector3(-1, .2, 9), new THREE.Vector3(0, 0, -1))
        .intersectObject(new THREE.Mesh(g, new THREE.MeshBasicMaterial()))[0]
      expect(hit.point.z).toBeLessThan(-GARAGE.d / 2 + .3)
    }
  })
  test('a driveway leads from the door down to the foot of the skirt', () => {
    const mesh = new THREE.Mesh(garageGeos(GARAGE).fixed, new THREE.MeshBasicMaterial())
    const at = z => new THREE.Raycaster(new THREE.Vector3(0, 1, z), new THREE.Vector3(0, -1, 0)).intersectObject(mesh)[0].point.y
    expect(at(GARAGE.d / 2 + .3)).toBeGreaterThan(-.3)
    expect(at(GARAGE.d / 2 + 2.7)).toBeLessThan(-1.2)
  })
  test('one instanced mesh a part, in the house\'s paint', () => {
    const list = many('allmoge'), garages = planGarages(list, flat)
    const g = buildHouses(new THREE.Scene(), list, () => 2, garages)
    const wall = g.getObjectByName('garages-wall'), c = new THREE.Color()
    const open = garages.filter(k => k.open)
    expect(wall.count).toBe(garages.length - open.length)
    expect(g.getObjectByName('garages-open-wall').count).toBe(open.length)
    const car = g.getObjectByName('garages-open-car')
    car.getColorAt(0, c)
    expect(c.getHex()).toBe(open[0].car)
    wall.getColorAt(0, c)
    expect(c.getHex()).toBe(0xff0000)
  })
})

describe('sloping ground', () => {
  const town = [-TOWN_R * 3, 0]
  // ground rising towards the back of the house
  const slope = k => ({ ...flat, height: (x, z) => 2 - z * k })
  test('out of town a garage takes a gentle slope, standing at its driveway', () => {
    const list = many('allmoge'), garages = planGarages(list, { ...slope(.12), town })
    expect(garages.length).toBeGreaterThan(15)
    for (const g of garages) expect(g.y).toBeCloseTo(2 - GARAGE.d / 2 * .12)
    expect(planGarages(list, slope(.12))).toEqual([])
  })
  test('but not a steep one', () => {
    expect(planGarages(many('allmoge'), { ...slope(.6), town })).toEqual([])
  })
})
