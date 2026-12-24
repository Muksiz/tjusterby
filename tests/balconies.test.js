// The smokers on the balconies at night (world/balconies.js): who has one, when they are out and how many, and that
// they stand on a balcony.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { buildBalconySmokers, hasSmoker, balconyOf, POOL, NIGHT, SMOKER_SHARE } from '../src/world/balconies.js'
import { homeBalconies, homeGeos } from '../src/assets/buildings/homes.js'
import { HOME_STYLES } from '../src/assets/buildings/homeStyles.js'
import { buildHouses } from '../src/world/scenery.js'
import { houseList } from '../src/world/board.js'
import { readFileSync } from 'node:fs'

const set = () => {
  const emitters = [], figures = []
  const emit = { add: e => (emitters.push(e), e) }
  const make = () => {
    const f = { visible: false, rotation: { y: 0 }, position: { set(x, y, z) { Object.assign(f.position, { x, y, z }) } } }
    figures.push(f)
    return f
  }
  return { emit, emitters, figures, make }
}
const spots = n => Array.from({ length: n }, (_, i) => ({ at: () => [i * 5, 3, 0, 0] }))
const eye = { x: 0, y: 3, z: 0 }

describe('smokers', () => {
  test('only at night, a few, the nearest the camera', () => {
    const { emit, emitters, figures, make } = set(), update = buildBalconySmokers(emit, spots(40), make)
    update(1, eye, NIGHT - .1)
    expect(figures.length).toBe(0)
    update(1, eye, 1)
    expect(figures.filter(f => f.visible).length).toBe(POOL)
    expect(Math.max(...figures.map(f => f.position.x))).toBe((POOL - 1) * 5)
    expect(emitters.every(e => e.on)).toBe(true)
    update(1, eye, 0)
    expect(figures.some(f => f.visible) || emitters.some(e => e.on)).toBe(false)
  })
  test('none far away or under the sea', () => {
    const { emit, figures, make } = set()
    buildBalconySmokers(emit, [{ at: () => null }, { at: () => [900, 3, 0, 0] }], make)(1, eye, 1)
    expect(figures.length).toBe(0)
  })
  test('only some buildings have one, always the same', () => {
    const list = Array.from({ length: 1000 }, (_, i) => ({ x: i * 7.3, z: i * 3.1 }))
    const share = list.filter(hasSmoker).length / list.length
    expect(Math.abs(share - SMOKER_SHARE)).toBeLessThan(.06)
    for (const h of list) expect(balconyOf(h, 4)).toBeLessThan(4)
  })
})

describe('balconies', () => {
  test('each place is on a balcony\'s floor', () => {
    let styles = 0
    for (const name of Object.keys(HOME_STYLES)) {
      const places = homeBalconies(name)
      if (!places.length) continue
      styles++
      const mesh = new THREE.Mesh(homeGeos(name).fixed, new THREE.MeshBasicMaterial())
      for (const p of places) {
        const hit = new THREE.Raycaster(new THREE.Vector3(p.x, p.y + .4, p.z), new THREE.Vector3(0, -1, 0)).intersectObject(mesh)[0]
        expect(hit.point.y).toBeCloseTo(p.y, 4)
      }
    }
    expect(styles).toBeGreaterThan(2)
  })
  test('the main map has some smokers, a small part of its buildings', () => {
    const list = houseList(JSON.parse(readFileSync('public/map/main/houses.json', 'utf8')))
    const g = buildHouses(new THREE.Scene(), list, () => 5)
    expect(g.balconies.length).toBeGreaterThan(10)
    expect(g.balconies.length).toBeLessThan(80)
    for (const s of g.balconies) expect(s.at().every(Number.isFinite)).toBe(true)
  })
})
