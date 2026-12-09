// The realistic-scale map's world (issue #89): what can be checked without a browser.
import { test, expect } from 'bun:test'
import { showRadius } from '../src/world2/tiles.js'

test('showRadius: nothing from the whole-board view, a ring of tiles closer in', () => {
  expect(showRadius(30000)).toBe(0)
  expect(showRadius(20)).toBe(900)
  expect(showRadius(1000)).toBe(2000)
  expect(showRadius(8000)).toBe(3200)
})
