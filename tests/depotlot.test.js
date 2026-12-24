// Kullo åkeri's lot on the main map: the ground lies level under all of it (fleet.js dirtLevel), and the morning mist
// keeps off the place (stands.js placeCircles, weather.js mistBanks).
import { test, expect, afterAll } from 'bun:test'
import { mainMap, mainRoutes, restoreMap } from '../scripts/lib/mainmap.js'
import { dirtLevel } from '../src/world/fleet.js'
import { placeCircles } from '../src/world/stands.js'
import { mistBanks } from '../src/world/weather.js'
import { SITES, DEPOT_LOT, depotAt } from '../src/world/land.js'

afterAll(restoreMap)
const [x0, x1, z0, z1] = DEPOT_LOT.slab

test('no ground comes up through the lot, and none falls away under it', () => {
  const M = mainMap(); mainRoutes(M)
  const { L } = M, roadD = (x, z) => Math.min(L.roadD(x, z), L.laneD(x, z)), was = L.height
  const height = dirtLevel(was, roadD, M.water), y = was(...SITES.depot)
  // (what it is for: the ground as it was stands over the asphalt, laid .2 over the depot's ground)
  let before = -Infinity
  for (let u = x0; u <= x1; u += 1.5) for (let v = z0; v <= z1; v += 1.5) {
    const p = depotAt(u, v)
    before = Math.max(before, was(...p) - y)
    expect(height(...p) - y).toBeLessThan(.15)
    if (roadD(...p) > 5) expect(height(...p)).toBeCloseTo(y, 6)
  }
  expect(before).toBeGreaterThan(.2)
  // (the roads keep their beds, and the ground far off is as it was)
  for (let a = 0; a < 6.28; a += .05) for (let r = 0; r < 120; r += 3) {
    const p = depotAt(26 + Math.cos(a) * r, Math.sin(a) * r)
    if (roadD(...p) <= 1) expect(height(...p)).toBe(was(...p))
  }
  expect(height(...depotAt(26, 200))).toBe(was(...depotAt(26, 200)))
})

test('no wisp of mist lies over the shed or the lot, on any of twenty mornings', () => {
  const M = mainMap(); mainRoutes(M)
  const clear = placeCircles(M.places.game, M.places.rooms), spots = [[-13, -7.5], [13, -7.5], [-13, 7.5], [13, 7.5], [0, 0], [x0, z0], [x1, z0], [x0, z1], [x1, z1]].map(p => depotAt(...p))
  const over = list => list.filter(b => spots.some(([x, z]) => ((x - b.x) / (b.width / 2)) ** 2 + ((z - b.z) / (b.height * 2)) ** 2 < .7)).length
  let before = 0
  for (let m = 1; m <= 20; m++) {
    before += over(mistBanks(M.S, M.L.height, m))
    expect(over(mistBanks(M.S, M.L.height, m, clear))).toBe(0)
  }
  expect(before).toBeGreaterThan(0)
})
