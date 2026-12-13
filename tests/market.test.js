import { afterAll, expect, test } from 'bun:test'
import { mainMap, restoreMap } from './mainmap.js'
import { MARKET, localToWorld, marketFloor } from '../src/world/props.js'
import houses from '../public/map/main/houses.json'

afterAll(restoreMap)

test('Borgå torg fits between the streets and its paving covers the slope', () => {
  const { L } = mainMap()
  const { site, w, d } = MARKET
  const top = marketFloor(L.height)
  let clearance = Infinity, highest = -Infinity, lowest = Infinity
  for (let i = -10; i <= 10; i++) for (let j = -24; j <= 24; j++) {
    const p = localToWorld(site, i * w / 20, j * d / 48)
    clearance = Math.min(clearance, L.roadD(...p))
    highest = Math.max(highest, L.height(...p))
    lowest = Math.min(lowest, L.height(...p))
  }
  expect(clearance).toBeGreaterThan(.25)
  expect(top).toBeGreaterThan(highest)
  expect(top - lowest).toBeLessThan(1)
  expect(houses.some(([, x, z, width, depth]) =>
    Math.hypot(x - site[0], z - site[1]) < (Math.hypot(width, depth) + Math.hypot(w, d)) / 2)).toBe(false)
})
