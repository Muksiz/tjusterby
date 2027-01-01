// What the refinery is made of (src/world/oil/oilkit.js PAINT): its bare metal, which mirrors what is round it.
import { test, expect } from 'bun:test'
import { PAINT, TEX, createModel, paint, rusted } from '../src/world/oil/oilkit.js'

test('a thing of bare metal keeps what it is made of when it is set down, and when it rusts', () => {
  const M = createModel(S => S.box(0, 0, 0, 1, 1, 1, PAINT.alu)), { aux, n } = M.main
  expect(n).toBeGreaterThan(0)
  // (as air.js reads it back from the byte)
  const id = b => Math.floor(b / 255 * 25.5 + .5)
  for (let i = 0; i < n; i++) expect(id(aux[i * 4 + 3])).toBe(TEX.sheet)
  expect(id(rusted(PAINT.steel).tex)).toBe(TEX.zinc)
  expect(rusted(PAINT.steel).rust).toBe(255)
})
test('every material can be told from the others, and from plain paint', () => {
  const ids = Object.keys(TEX).map(k => Math.floor(paint(0, 0, { tex: k }).tex / 255 * 25.5 + .5))
  expect(new Set(ids).size).toBe(ids.length)
  expect(Math.max(...ids)).toBeLessThan(24.5)
  expect(Math.floor(PAINT.red.tex / 255 * 25.5 + .5)).toBeGreaterThan(24.5)
})
