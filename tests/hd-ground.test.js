import { test, expect } from 'bun:test'
import { plantable } from '../src/world/plantplan.js'
import { KIND } from '../src/world/paint.js'
import { SITES, PITCH } from '../src/world/land.js'
import { cover } from '../src/assets-hd/groundcover.js'

test('water, shoreline, floodwater and mapped pitches reject ground cover even away from buildings', () => {
  const idx = [KIND.sea, KIND.water, KIND.pitch, KIND.meadow, KIND.meadow, KIND.meadow, KIND.beach, KIND.shore]
  const free = plantable({
    G: { x0: 0, z0: 0, w: idx.length, h: 1 }, idx, sites: SITES,
    wet: x => x >= 3 && x < 4 ? .35 : 0, flooded: x => x >= 4 && x < 5,
  })
  expect(idx.map((_, i) => free(i + .5, .5))).toEqual([false, false, false, false, false, true, false, false])
  expect(free(idx.length, .5)).toBe(false)
})

test('both rotated Tolkis pitches stay clear even on meadow pixels', () => {
  const sites = { football: [[35, 25], [24, 44]], footballA: SITES.footballA }
  const free = plantable({
    G: { x0: 0, z0: 0, w: 80, h: 80 }, idx: new Uint8Array(6400).fill(KIND.meadow),
    wet: () => 0, flooded: () => false, sites,
  })
  const c = Math.cos(sites.footballA), s = Math.sin(sites.footballA)
  for (const [x, z] of sites.football) {
    expect(free(x, z)).toBe(false)
    for (const u of [-PITCH[0] / 2, PITCH[0] / 2]) for (const v of [-PITCH[1] / 2, PITCH[1] / 2]) {
      expect(free(x + u * c + v * s, z - u * s + v * c)).toBe(false)
    }
  }
  expect(free(65, 65)).toBe(true)
  expect(cover([31, 21, 39, 29], { free, houses: [{ x: 35, z: 25, w: 4, d: 3, a: 0 }] }))
    .toEqual({ tufts: [], flowers: [], shrubs: [] })
})
