// The dump trucks' tips on the main map (fleet.js routes.dumpers): each well away from the traffic lights, and Borgå's
// with room for a queue before the last junction on the way.
import './canvas-stub.js'
import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import { mainMap, mainRoutes, restoreMap } from './mainmap.js'
import { TIPS } from '../src/world/land.js'

let L, R
beforeAll(() => { L = mainMap().L; R = mainRoutes() })
afterAll(restoreMap)
const end = P => [P.x[P.n - 1], P.z[P.n - 1]]

describe('the tips', () => {
  test('every tip has a route, and each lies well away from the traffic lights\' junctions', () => {
    expect(Object.keys(R.dumpers).sort()).toEqual(Object.keys(TIPS).sort())
    const lights = L.net.graph.nodes.filter(n => L.map.lights.some(([a, b]) => n.m.some(m => m.id === a) && n.m.some(m => m.id === b)))
    expect(lights.length).toBe(L.map.lights.length)
    for (const P of Object.values(R.dumpers)) for (const n of lights) expect(Math.hypot(end(P)[0] - n.p[0], end(P)[1] - n.p[1])).toBeGreaterThan(100)
  })
  // (fails on the map until #196 is fixed: then drop .failing)
  test.failing('a queue for Borgå\'s has room before the last junction on the way', () => {
    const P = R.dumpers.borga
    // the last junction it passes on the way (a node of the road graph with three or more ways), and the road left from there
    let last = -1
    for (const n of L.net.graph.nodes) if (n.m.length > 1 || n.ring) for (let i = 0; i < P.n; i++) if (Math.hypot(P.x[i] - n.p[0], P.z[i] - n.p[1]) < 4) last = Math.max(last, i)
    expect(last).toBeGreaterThan(0)
    // room for the place it waits (26 short of the end) and three dump trucks behind it
    expect(P.len - P.s[last]).toBeGreaterThan(26 + 3 * 17)
  })
})
