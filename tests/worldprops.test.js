// The old board's props on the map (issue #183, src/world/props.js): the boulders, Borgå's red storehouses
// on the river bank, and the road signs beside the roads where the board has them.
import { test, expect, describe } from 'bun:test'
import { readFileSync } from 'node:fs'
import { planRocks, shoreStores, placeSigns, STORE } from '../src/world/props.js'
import { oldPorvooGeos, buildOldPorvooGroup, oldPorvooMats } from '../src/assets/buildings/oldporvoo.js'
import { MAPS, fromOld } from '../src/world/scale.js'
import { streets } from '../src/world/roadgraph.js'
import { SIGNS } from '../src/world/data.js'

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')

describe('the boulders', () => {
  // the sea west of x = 0, a road along z = 50, a field north of z = -100
  const rect = { x0: -200, z0: -200, x1: 200, z1: 200 }
  const env = { sdf: x => x, roadD: (x, z) => Math.abs(z - 50), railD: () => 99, free: () => true, field: (x, z) => z < -100 }
  test('along the shore and in the woods, never on a road or a field', () => {
    const rocks = planRocks(rect, env, { n: 100 })
    expect(rocks.length).toBeGreaterThan(25); expect(rocks.length).toBeLessThanOrEqual(100)
    for (const k of rocks) {
      expect(k.x > -3 && k.x < 5 || k.x > 8).toBe(true)
      expect(Math.abs(k.z - 50)).toBeGreaterThanOrEqual(3)
      expect(k.z).toBeGreaterThanOrEqual(-100)
    }
    // (some on the shore, a thin strip where every rock found is kept; one in ten found in the woods)
    expect(rocks.filter(k => k.x < 5).length).toBeGreaterThan(3)
  })
  test('none where something stands', () => {
    expect(planRocks(rect, { ...env, free: () => false }, { n: 50 })).toEqual([])
  })
  test('the same every time (seeded)', () => {
    expect(planRocks(rect, env, { n: 40 })).toEqual(planRocks(rect, env, { n: 40 }))
  })
})

describe("Borgå's storehouses", () => {
  // a river 10 wide along x = 0..10
  const water = x => x >= 0 && x <= 10
  test('a row on the east bank, right by the water and clear of it', () => {
    const row = shoreStores({ water, ok: () => true, x0: 5, z0: 0, z1: 60 }).stores
    expect(row.length).toBeGreaterThan(5)
    for (const s of row) {
      expect(s.kind).toBe('red')
      expect(s.x - STORE.w / 2).toBeGreaterThan(10)
      expect(s.x - STORE.w / 2).toBeLessThan(12)
    }
    // (side by side, not overlapping)
    for (let i = 1; i < row.length; i++) expect(row[i].z - row[i - 1].z).toBeGreaterThanOrEqual(STORE.d)
  })
  test('follows the river as it bends', () => {
    const bend = (x, z) => x >= z * .2 && x <= z * .2 + 10
    const row = shoreStores({ water: bend, ok: () => true, x0: 5, z0: 0, z1: 80 }).stores
    expect(row.length).toBeGreaterThan(6)
    for (const s of row) expect(s.x - STORE.w / 2 - (s.z * .2 + 10)).toBeLessThan(3)
  })
  test('none where there is no room, nor without a river', () => {
    expect(shoreStores({ water, ok: () => false, x0: 5, z0: 0, z1: 60 }).stores).toEqual([])
    expect(shoreStores({ water: () => false, ok: () => true, x0: 5, z0: 0, z1: 60 }).stores).toEqual([])
  })
  test('a small house on the bank gives way to one; a block of flats does not', () => {
    const houses = [{ kind: 'house', x: 14.5, z: 18, w: 6, d: 4 }, { kind: 'block', x: 15, z: 45, w: 12, d: 8 }, { kind: 'house', x: 80, z: 18, w: 6, d: 4 }]
    const { stores, gone } = shoreStores({ water, ok: () => true, houses, x0: 5, z0: 0, z1: 60 })
    expect([...gone]).toEqual([0])
    expect(stores.some(s => Math.abs(s.z - 18) < 6)).toBe(true)
    expect(stores.some(s => Math.abs(s.z - 45) < 6)).toBe(false)
  })
})

describe('the road signs', () => {
  const e18 = { kind: 'e18', w: 14, line: [[-200, 0], [200, 0]] }, road = { kind: 'road', w: 6, line: [[0, -200], [0, 200]] }
  const env = { at: (x, z) => [x, z], roadD: () => 99, railD: () => 99 }
  test('a shield beside the E18 and a place sign beside an ordinary road, each facing along it', () => {
    const [sh, pl] = placeSigns([['E18', 30, 20, 0, 'e18'], ['Borgå', 20, 30, 0, 'place']], [e18, road], env)
    expect(sh).toMatchObject({ text: 'E18', kind: 'e18' })
    expect(sh.x).toBeCloseTo(30); expect(sh.z).toBeCloseTo(11)
    expect(Math.abs(Math.sin(sh.a))).toBeCloseTo(1)
    expect(pl.text).toBe('Borgå')
    expect(pl.x).toBeCloseTo(7); expect(pl.z).toBeCloseTo(30)
    expect(Math.abs(Math.cos(pl.a))).toBeCloseTo(1)
  })
  test('on the side of the road the board has it', () => {
    expect(placeSigns([['E18', 30, -20, 0, 'e18']], [e18], env)[0].z).toBeCloseTo(-11)
  })
  test('nudged off a road it would stand on', () => {
    const s = placeSigns([['E18', 30, 20, 0, 'e18']], [e18], { ...env, roadD: (x, z) => Math.abs(z) - 12 })[0]
    expect(Math.abs(s.z) - 12).toBeGreaterThanOrEqual(2.5)
  })
  test('every sign of the board finds its road on the map', () => {
    const meta = JSON.parse(readFileSync(ROOT + 'public/map/main/meta.json', 'utf8'))
    const N = JSON.parse(readFileSync(ROOT + 'public/map/main/' + meta.roads, 'utf8'))
    const S = MAPS.main, list = streets(N)
    const out = placeSigns(SIGNS, list, { ...env, at: (x, z) => fromOld(S, x, z) })
    expect(out.map(s => s.text)).toEqual(SIGNS.map(s => s[0]))
    // (each near where the board has it: none sent to another road far off)
    out.forEach((s, i) => { const [x, z] = fromOld(S, SIGNS[i][1], SIGNS[i][2]); expect(Math.hypot(x - s.x, z - s.z)).toBeLessThan(130) })
  })
})

test('river stores fit the row, face their hoists west and share the historic glass batches', () => {
  const { stores } = shoreStores({ water: x => x <= 0, ok: () => true, x0: 0, z0: 0, z1: 72 })
  const group = buildOldPorvooGroup(stores)
  expect(group.children.map(m => m.material)).toEqual(Object.values(oldPorvooMats()))
  let hoists = 0
  for (const store of stores) {
    const { solid, glassWarm, glassOff } = oldPorvooGeos(store)
    expect(glassWarm.attributes.position.count).toBeGreaterThan(0)
    expect(glassOff.attributes.position.count).toBeGreaterThan(0)
    solid.rotateY(store.a)
    solid.computeBoundingBox()
    const { min, max } = solid.boundingBox
    expect(Math.max(-min.z, max.z)).toBeLessThan(store.d / 2 + .2)
    expect(max.y).toBeGreaterThan(store.h + store.rh)
    expect(max.x).toBeLessThan(store.w / 2 + .5)
    // Every loading deck projects over the river. Only some have a hoist above it.
    expect(min.x).toBeLessThan(-store.w / 2 - 1)
    const pos = solid.attributes.position
    for (let i = 0; i < pos.count; i++) {
      if (pos.getX(i) < -store.w / 2 - 1 && pos.getY(i) > store.h) { hoists++; break }
    }
  }
  expect(hoists).toBeGreaterThan(0)
  expect(hoists).toBeLessThan(stores.length)
})
