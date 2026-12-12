// No house of the main map's (houses.json) stands on a road (its footprint, as scenery.js draws it: w along its own x,
// d along z, turned by a about y, kept inside the road's edge by more than .3): the ramps that reramp.js laid anew
// included (two houses stood on them).
import { test, expect, describe } from 'bun:test'
import { readFileSync } from 'node:fs'
import { mainMap } from './mainmap.js'

describe('houses and roads', () => {
  test('no house stands on a road', () => {
    const net = mainMap().L.net, H = JSON.parse(readFileSync('public/map/main/houses.json'))
    const on = []
    for (const [kind, x, z, w, d, , a] of H) for (const r of net.roads) {
      const m = Math.hypot(w, d) / 2 + r.w / 2
      if (x < r.box[0] - m || x > r.box[2] + m || z < r.box[1] - m || z > r.box[3] + m) continue
      const c = Math.cos(a), s = Math.sin(a)
      let near = Infinity
      for (let u = -1; u <= 1; u += .25) for (let v = -1; v <= 1; v += .25) near = Math.min(near, net.project(r.id, x + u * w / 2 * c + v * d / 2 * s, z - u * w / 2 * s + v * d / 2 * c).d)
      if (near < r.w / 2 - .3) on.push(`${kind} (${x}, ${z}) on ${r.id}`)
    }
    expect(on).toEqual([])
  }, 30000)
})
