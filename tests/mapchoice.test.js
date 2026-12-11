// Which map the game draws (src/mapchoice.js, issue #150): the simplified map by default, the old board and the
// realistic-scale map only when asked for by name.
import { test, expect } from 'bun:test'
import { mapFor } from '../src/mapchoice.js'

test('the simplified map is the default, and its old address still opens it', () => {
  for (const q of [null, undefined, '', 'ny', 'whatever']) expect(mapFor(q)).toBe('simple')
})
test('the old board and the realistic-scale map only by name', () => {
  expect(mapFor('gammal')).toBe('board')
  expect(mapFor('old')).toBe('board')
  expect(mapFor('ny1')).toBe('world2')
})
