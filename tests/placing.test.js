// Putting things down on the map: where there is room for what (src/world/placing.js), and the fleets going on
// from where the player put them (vehicles.js place and tractors.set), on the main map.
import '../scripts/lib/canvas-stub.js'
import { afterAll, describe, expect, test } from 'bun:test'
import { mainMap, mainBoard, restoreMap } from '../scripts/lib/mainmap.js'
import { createPlacing, WHY, STEEP } from '../src/world/placing.js'
import { KINDS } from '../src/tycoon/placed.js'
import { tendedFields } from '../src/world/cropplan.js'
import { Path, rng } from '../src/world/geo.js'

afterAll(restoreMap)

// flat, open ground with a road along z = 0 (4 to each side), a track along z = -100, a house and two fields
const field = (x, z) => ({ f: { x, z, w: 40, d: 30, a: .3 } }), FIELDS = [field(-100, 100), field(100, 100)]
const way = new Path([[-150, 0, 0], [150, 0, 0]], null)
const world = (over = {}, list = []) => createPlacing({
  things: () => list,
  map: {
    rect: { x0: -200, z0: -200, x1: 200, z1: 200 }, height: () => 1, water: () => false, dark: () => false, roadD: (x, z) => Math.abs(z) - 4, laneD: () => 99, railD: (x, z) => Math.abs(z + 100),
    free: (x, z, pad) => Math.hypot(x - 50, z - 50) > 6 + pad, fields: () => FIELDS, ways: { lastbil: () => [way], tag: () => [] }, ...over,
  },
})

describe('a building', () => {
  test('stands on open ground, and says why where it can\'t', () => {
    const P = world(), bad = (x, z, a = 0, p = P) => p.at('p_kross', x, z, { a }).bad
    expect(bad(0, 30)).toBeNull()
    expect(bad(0, 2)).toBe(WHY.road); expect(bad(0, -100)).toBe(WHY.rail); expect(bad(50, 50)).toBe(WHY.taken); expect(bad(199, 30)).toBe(WHY.edge)
    expect(bad(0, 30, 0, world({ water: x => x > 5 }))).toBe(WHY.water); expect(bad(0, 30, 0, world({ dark: () => true }))).toBe(WHY.dark)
    expect(bad(0, 30, 0, world({ height: x => x * STEEP * 2 / 12 }))).toBe(WHY.steep); expect(bad(0, 30, 0, world({ height: x => x * .1 }))).toBeNull()
  })
  test('its turn counts: the long side takes more room along the road', () => {
    const P = world(), { w, d } = KINDS.p_kross, z = 4 + 1.5 + (w + d) / 4
    expect(P.at('p_kross', 0, z, { a: 0 }).bad).toBeNull(); expect(P.at('p_kross', 0, z, { a: Math.PI / 2 }).bad).toBe(WHY.road)
  })
  test('keeps off what the player has put down', () => {
    const P = world({}, [{ id: 7, kind: 'dc', x: 0, z: 60, a: 0 }, { id: 8, kind: 'traktor', x: 0, z: 100, a: 0 }])
    expect(P.at('p_kross', 10, 60).bad).toBe(WHY.taken); expect(P.at('dc', 4, 60).bad).toBe(WHY.taken)
    expect(P.at('p_kross', 0, 100).bad).toBeNull()
  })
  test('faces the road beside it, and has no turn of its own out in the open', () => {
    const P = world()
    expect(Math.cos(P.facing('p_kross', 0, 14))).toBeCloseTo(-1); expect(Math.cos(P.facing('p_kross', 0, -14))).toBeCloseTo(1)
    expect(P.facing('p_kross', 0, 90)).toBeNull(); expect(P.facing('lastbil', 0, 2)).toBeNull()
  })
})

describe('what is not a building', () => {
  test('a tractor wants a field with room for it', () => {
    const on = { kind: 'traktor', x: -95, z: 102 }, one = world({}, [{ id: 1, ...on }])
    expect(one.at('traktor', -100, 100).bad).toBeNull(); expect(one.openFields('traktor')).toHaveLength(2)
    const P = world({}, [{ id: 1, ...on }, { id: 3, ...on }, { id: 2, kind: 'traktor', x: 100, z: 100, auto: true }])
    expect(P.at('traktor', 0, 30).bad).toBe(WHY.field); expect(P.at('traktor', -100, 100).bad).toBe(WHY.worked)
    // (one the game itself put a tractor on is the player's to take)
    expect(P.at('traktor', 100, 100).bad).toBeNull()
    expect(P.openFields('traktor')).toEqual([FIELDS[1]]); expect(P.openFields('dc')).toEqual([])
  })
  test('a lorry goes to the nearest road it drives, and no further than one can point', () => {
    const P = world(), q = P.at('lastbil', 20, 30)
    expect(q.bad).toBeNull(); expect(q.at.z).toBeCloseTo(0); expect(Math.abs(q.at.x - 20)).toBeLessThan(3)
    expect(P.at('lastbil', 20, 150).bad).toBe(WHY.way)
  })
  test('at random: always somewhere it can stand, not always the same place, and nowhere when there is none', () => {
    const rnd = rng(4), list = [{ id: 1, kind: 'dc', x: 0, z: 60, a: 0 }], P = world({ ways: { lastbil: () => [way], tag: () => [way] } }, list), seen = new Set()
    for (const kind of ['p_kross', 'dc', 'traktor', 'lastbil']) for (let i = 0; i < 30; i++) {
      const at = P.somewhere(kind, rnd)
      expect([kind, P.at(kind, at.x, at.z, { a: at.a }).bad]).toEqual([kind, null]); seen.add(kind + at.x)
    }
    expect(seen.size).toBeGreaterThan(60)
    expect(P.somewhere('tag', rnd).z).toBe(0); expect(P.somewhere('p_lastbil', rnd)).toBeNull()
    const dark = world({ dark: () => true }); for (const kind of ['p_kross', 'traktor', 'lastbil']) expect(dark.somewhere(kind, rnd)).toBeNull()
  })
})

describe('on the main map', () => {
  test('tractors work the fields they were put on, and the rest the first that are free', () => {
    const M = mainMap(), [hx, hz] = M.L.map.home, at = [[60, 40], [-60, 40], [60, -60]].map(([x, z]) => ({ x: hx + x, z: hz + z, w: 46, d: 30, a: .3 }))
    const T = mainBoard({ on: M, fields: at }).vehicles.tractors, on = () => T.starts.map(s => !!s)
    // (the second nearest home: fields are numbered from there)
    const q = tendedFields(at, M.L.map.home)
    T.set(1); expect(on()).toEqual([true])
    T.set(2, [{ x: q[1].f.x, z: q[1].f.z, id: 5 }]); expect(on()).toEqual([true, true])
    T.set(2, [{ x: q[2].f.x, z: q[2].f.z, id: 5 }]); expect(on()).toEqual([true, false, true])
    T.set(0); expect(on()).toEqual([])
  })
  test('a lorry and a dump truck drive on from where they were put down, and off their roads nothing happens', () => {
    const { vehicles } = mainBoard({ on: mainMap() })
    for (const [fleet, n] of [[vehicles.trucks, 2], [vehicles.dumpers, 2]]) {
      fleet.set(n)
      vehicles.update(0, .1, false, 0)
      const P = fleet.list[0].P, p = P.at(P.len * .4)
      const o = fleet.place(p[0], p[2], true)
      expect(o).toBe(fleet.list.at(-1).obj)
      vehicles.update(.1, .1, false, 0)
      expect(Math.hypot(o.position.x - p[0], o.position.z - p[2])).toBeLessThan(16)
      expect(fleet.place(-1e5, 0, true)).toBeNull()
    }
  })
})
