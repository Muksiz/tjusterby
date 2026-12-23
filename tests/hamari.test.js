import { expect, test } from 'bun:test'
import { forecourtBike } from '../src/assets/buildings/hamari.js'
import { summerBoats } from '../src/world/hamari.js'

test('the guest boats are out in winter', () => {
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
