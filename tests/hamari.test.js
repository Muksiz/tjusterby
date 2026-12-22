import { afterAll, expect, test } from 'bun:test'
import { forecourtBike } from '../src/assets/buildings/hamari.js'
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
      expect(Math.abs(L.height(...p) - L.height(...SITES.bar))).toBeLessThan(.2)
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

test('the parked GS rests on both wheels inside the bay nearest the terrace', () => {
  const bike = forecourtBike()
  bike.computeBoundingBox()
  const { min, max } = bike.boundingBox
  expect(min.x).toBeGreaterThan(8.35)
  expect(max.x).toBeLessThan(12.85)
  expect(min.z).toBeGreaterThan(3.445)
  expect(max.z).toBeLessThan(5.755)
  expect(min.y).toBeCloseTo(-.21, 2)
  const p = bike.attributes.position
  for (const axle of [9.9, 11.8]) {
    let bottom = Infinity
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(p.getX(i) - axle) < .15) bottom = Math.min(bottom, p.getY(i))
    }
    expect(bottom).toBeCloseTo(-.21, 2)
  }
})
