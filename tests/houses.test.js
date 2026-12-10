// Every building stands within reach of a road (towns.js Builder: ROAD_REACH, nearRoad, roadside), on both boards.
import './canvas-stub.js'
import { test, expect, describe } from 'bun:test'
import * as THREE from 'three'
import { MAIN, buildLand } from '../src/world/land.js'
import { LOVISA } from '../src/data-lovisa.js'
import { setRoadActions, nearestOn } from '../src/world/roadgraph.js'
import { buildTowns, Builder, ROAD_REACH } from '../src/world/towns.js'
import { buildTown } from '../src/world/lovisa.js'
import { planTrees } from '../src/world/nature.js'

setRoadActions({})
const boards = [MAIN, LOVISA].map(M => {
  const L = buildLand(M), trees = planTrees(L).trees
  const list = M === MAIN ? buildTowns(L, new THREE.Scene(), { add: () => ({}) }, trees).buildings : buildTown(L, new THREE.Scene(), trees)
  return { M, L, list }
})
// how far the footprint's edge is from the nearest road's edge, measured on the roads' lines (not the land's field)
const gap = (L, b) => Math.min(...L.roads.map(r => nearestOn(r.line, [b.x, b.z]).d - r.w / 2)) - Math.hypot(b.w, b.d) / 2

describe('buildings and roads', () => {
  for (const { M, L, list } of boards) {
    test(`${M.id}: every building is within reach of a road, and the towns still fill out`, () => {
      expect(list.length).toBeGreaterThan(100)
      // (the land's road distance is sampled on a grid: a unit's slack)
      const far = list.filter(b => gap(L, b) > ROAD_REACH + 1)
      expect(far).toEqual([])
      // and none on a road
      expect(list.filter(b => gap(L, b) + Math.hypot(b.w, b.d) / 2 < 1)).toEqual([])
    })
  }
  test('the builder turns down a spot out of reach, and pulls a spot towards the nearest road', () => {
    const { L } = boards[0], B = new Builder(L)
    // a point well away from the roads, on land
    let far = null
    for (let x = 100; x < 1100 && !far; x += 7) for (let z = 50; z < 700 && !far; z += 7) {
      const d = L.roadD(x, z)
      if (d > 30 && d < 40 && !L.isWater(x, z)) far = [x, z]
    }
    expect(far).toBeTruthy()
    expect(B.nearRoad(far[0], far[1], 6, 5)).toBe(false)
    expect(B.add({ kind: 'house', x: far[0], z: far[1], w: 8, d: 6, h: 4, a: 0 })).toBeNull()
    for (const u of [0, .5, .99]) {
      const [x, z] = B.roadside(far[0], far[1], 5, u)
      expect(L.roadD(x, z) - 5).toBeLessThanOrEqual(ROAD_REACH)
      expect(L.roadD(x, z)).toBeGreaterThan(5)
    }
    // a spot already in reach stays where it is
    const near = B.roadside(...B.roadside(far[0], far[1], 5, .5), 5, .3)
    expect(near).toEqual(B.roadside(far[0], far[1], 5, .5))
  })
})
