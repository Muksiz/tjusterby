import { afterAll, expect, test } from 'bun:test'
import { mainMap, restoreMap } from './mainmap.js'
import { SITES } from '../src/world/land.js'
import { BERTHS, PIER_X, SCREEN_X, hamariAt, summerBoats } from '../src/world/hamari.js'

afterAll(restoreMap)

test('Hammars SEO stands on dry ground clear of the street with the screen at the edge of the water', () => {
  const { L, water } = mainMap()
  expect(SITES.bar).toEqual(hamariAt(0, 0))
  expect(SITES.barScreen).toEqual(hamariAt(SCREEN_X, 11))
  for (const x of [-8, 0, 8]) {
    for (const z of [-4, 0, 4]) {
      const p = hamariAt(x, z)
      expect(water(...p)).toBe(false)
      expect(L.roadD(...p)).toBeGreaterThan(0)
      expect(L.height(...p)).toBeCloseTo(L.height(...SITES.bar), 1)
    }
    expect(water(...hamariAt(x, 12))).toBe(true)
  }
})

test('the pier and each guest boat fit in open water and the berths clear for winter', () => {
  const { water } = mainMap()
  expect(BERTHS.length).toBeGreaterThan(0)
  for (const z of BERTHS) {
    for (let x = -1; x <= 10; x++) for (const dz of [-1.5, 0, 1.5]) {
      expect(water(...hamariAt(PIER_X + x, z + dz))).toBe(true)
    }
  }
  expect([0, .49, .5, 1, 0].map(summerBoats)).toEqual([true, true, false, false, true])
})
