// Chimney smoke: only some houses, only in winter, only near the camera, and none from a house that has sunk.
import '../scripts/lib/canvas-stub.js'
import { test, expect } from 'bun:test'
import * as THREE from 'three/webgpu'
import { buildChimneySmoke, hasFire, LIT_SHARE } from '../src/world/chimneys.js'
import { homeFlues } from '../src/assets/buildings/homes.js'
import { HOME_STYLES } from '../src/assets/buildings/homeStyles.js'
import { buildHouses } from '../src/world/scenery.js'

const fake = () => {
  const list = []
  return { list, add: e => { e.on ??= true; list.push(e); return e } }
}
const eye = new THREE.Vector3(0, 20, 0)
const at = x => ({ at: () => [x, 5, 0] })

test('some houses keep a fire, the same ones every time', () => {
  const houses = Array.from({ length: 2000 }, (_, i) => ({ x: i * 7.3, z: i * -3.1 }))
  const share = houses.filter(hasFire).length / houses.length
  expect(Math.abs(share - LIT_SHARE)).toBeLessThan(.05)
  expect(houses.map(hasFire)).toEqual(houses.map(hasFire))
})

test('smoke only in winter', () => {
  const emit = fake(), update = buildChimneySmoke(emit, [at(10)])
  update(.1, eye, false)
  expect(emit.list).toHaveLength(0)
  update(.1, eye, true)
  expect(emit.list.map(e => [e.x, e.on])).toEqual([[10, true]])
  update(.1, eye, false)
  expect(emit.list[0].on).toBe(false)
})

test('the nearest chimneys smoke, from a bounded pool, and far ones do not', () => {
  const emit = fake(), update = buildChimneySmoke(emit, [at(5000), ...Array.from({ length: 100 }, (_, i) => at(100 - i))])
  update(.1, eye, true)
  expect(emit.list.length).toBe(30)
  expect(Math.max(...emit.list.map(e => e.x))).toBe(30)
  update(1, new THREE.Vector3(9000, 20, 0), true)
  expect(emit.list.every(e => !e.on)).toBe(true)
})

test('every flue is above its house\'s walls', () => {
  for (const [name, { h }] of Object.entries(HOME_STYLES)) for (const [, y] of homeFlues(name)) expect(y).toBeGreaterThan(h)
  expect(homeFlues('stuga')).toHaveLength(1)
})

test('a house that sinks smokes no more', () => {
  const houses = Array.from({ length: 20 }, (_, i) => ({ kind: 'house', style: 'stuga', x: i * 9, z: 0, w: 4.2, d: 3.4, h: 2.4, a: 0, wall: 0xffffff, roof: 0x333333, rh: -1 }))
  const g = buildHouses(new THREE.Scene(), houses, () => 5)
  expect(g.smokers.length).toBe(houses.filter(hasFire).length)
  const wall = g.getObjectByName('homes-stuga-wall'), s = g.smokers[0], m = new THREE.Matrix4()
  expect(s.at()[1]).toBeGreaterThan(5 + 2.4)
  const i = houses.findIndex(hasFire)
  wall.getMatrixAt(i, m)
  m.elements[13] -= 3
  wall.setMatrixAt(i, m)
  expect(s.at()).toBeNull()
})
