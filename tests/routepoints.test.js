// Headless test that the fleets' routes (infra.js route) have no two points in the same place: where two pieces met at
// a shared point each kept its own, with its own lane, so the lane stepped sideways in no distance and a truck's front
// axle (vehicles.js articulate) was jerked across it, its pace leaping for a frame. Run with `bun test`.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test, afterAll } from 'bun:test'
import { mainRoutes, restoreMap } from '../scripts/lib/mainmap.js'

afterAll(restoreMap)

describe('the fleets\' routes', () => {
  test('never put two points in the same place', () => {
    const seen = new Set(), paths = [], doubled = []
    // (every Path among the routes, however they are nested: lists of legs, a fleet's routes by name)
    const walk = (o, name, depth) => {
      if (!o || typeof o !== 'object' || seen.has(o) || depth > 4) return
      seen.add(o)
      if (o.s instanceof Float32Array && o.x instanceof Float32Array) {
        paths.push(name)
        for (let i = 1; i < o.n; i++) if (o.s[i] - o.s[i - 1] < 1e-6) doubled.push(`${name} at ${i} (${o.x[i].toFixed(1)}, ${o.z[i].toFixed(1)})`)
        return
      }
      for (const [k, v] of Object.entries(o)) walk(v, `${name}.${k}`, depth + 1)
    }
    walk(mainRoutes(), 'routes', 0)
    expect(paths.length).toBeGreaterThan(50)
    expect(doubled).toEqual([])
  }, 120000)
})
