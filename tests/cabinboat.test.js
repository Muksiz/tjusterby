import '../scripts/lib/canvas-stub.js'
import { expect, test } from 'bun:test'
import { hullAt, insideAt } from '../src/assets/cabin/boat.js'

// The cabin's two boats (assets/cabin/boat.js), as yard.js has them: [length, width, height]
const BOATS = [[3.8, 1.35, .5], [4.6, 1.6, .62]]

test('what lies across a boat stays inside its planks', () => {
  for (const [l, w, h] of BOATS) for (const u of [-.7, -.4, 0, .4, .7]) for (const y of [h * .3, h * .5, h * .66]) {
    const x = insideAt(l, w, h, u, y)
    // (the side at that height, looked for from the bottom up)
    let v = 0; while (v < 1 && hullAt(l, w, h, u, v)[1] < y) v += .002
    expect(x).toBeLessThanOrEqual(hullAt(l, w, h, u, v)[0] + .004)
  }
  expect(insideAt(...BOATS[0], 0, -.1)).toBe(0)
})
