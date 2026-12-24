// The driveways (src/world/drives.js, scripts/redrive.js) and what goes with a house the map editor moves or takes away.
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { drivesOf } from '../src/world/drives.js'
import { KIND, laneIndex, laneList } from '../src/world/lanes.js'
import { planGarages } from '../src/world/garages.js'
import { planYard } from '../src/world/yards.js'
import { editHouses, editLanes } from '../src/world/mapedit.js'
import { houseList } from '../src/world/board.js'
import { mainMap, mainTown } from '../scripts/lib/mainmap.js'

const house = (x, z, more) => ({ kind: 'house', style: 'allmoge', x, z, w: 10, d: 4.6, h: 3.3, a: 0, wall: 0, roof: 0, ...more })
const lane = (kind, ...pts) => ({ kind: KIND[kind], w: 2, pts })

describe('a house\'s own drive', () => {
  const a = house(0, 0), b = house(30, 0), both = [a, b]
  test('leads from it to a road', () => {
    const own = lane('grus', [0, 3], [0, 20]), other = lane('grus', [30, 3], [30, 20])
    expect(drivesOf(a, both, [own, other])).toEqual([own])
    expect(drivesOf(b, both, [own, other])).toEqual([other])
  })
  test('is not one that goes on to another house, that others lead out of, or a street', () => {
    expect(drivesOf(a, both, [lane('grus', [0, 3], [15, 12], [30, 3])])).toEqual([])
    const long = lane('grus', [0, 3], [0, 40]), out = lane('grus', [30, 3], [0, 20])
    expect(drivesOf(a, both, [long, out])).toEqual([])
    expect(drivesOf(b, both, [long, out])).toEqual([out])
    expect(drivesOf(a, both, [lane('gata', [0, 3], [0, 20])])).toEqual([])
  })
})

describe('a garage', () => {
  const flat = { height: () => 0, roadD: () => 99, railD: () => 99, water: () => false, free: () => true, town: [-2000, 0] }
  // (one that has a garage, by its lot)
  const h = [0, 1, 2].map(i => house(i / 100, 0)).find(o => planGarages([o], flat).length), [g] = planGarages([h], flat)
  const at = (u, v) => [g.x + u, g.z + v]
  test('stands when a drive leads up to its door, not when one runs over it', () => {
    const plan = (...pts) => planGarages([h], { ...flat, laneD: laneIndex([lane('grus', ...pts)]).dist }).filter(o => o.x === g.x)
    expect(plan(at(0, g.d / 2 + .1), at(0, 15))).toHaveLength(1)
    expect(plan(at(0, -15), at(0, 15))).toHaveLength(0)
  })
  test('and the yard stay a house\'s when it is moved', () => {
    const row = ['house', h.x, h.z, h.w, h.d, h.h, h.a, 0, 0, 0, 'allmoge']
    for (const dx of [40, 40.01, 40.02]) {
      const rows = [[...row]]
      editHouses(rows, 'main', { main: { houses: [{ at: [h.x, h.z], to: [h.x + dx, 0] }] } })
      const [m] = houseList(rows)
      expect(m.x).toBe(h.x + dx)
      expect(planGarages([m], flat)).toHaveLength(1)
      const free = () => true, was = planYard(h, [h], free), now = planYard(m, [m], free)
      expect(now.map(q => q[0])).toEqual(was.map(q => q[0]))
    }
  })
})

test('out of town every drive leads to a building', () => {
  const T = mainTown(mainMap()), lanes = laneList(JSON.parse(readFileSync('public/map/main/lanes.json', 'utf8')))
  expect(editLanes(lanes, 'main')).toEqual([])
  const own = new Set(T.houses.flatMap(h => drivesOf(h, T.houses, lanes)))
  expect(own.size).toBeGreaterThan(900)
}, 120000)
