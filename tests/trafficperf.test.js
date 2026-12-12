// The traffic's shortcuts for speed give the same answers as the long way: Path.fill (a car's look ahead, a point
// every unit) as Path.at point by point.
import { test, expect, describe } from 'bun:test'
import { Path } from '../src/world/geo.js'

describe('Path.fill', () => {
  // (a bend, a point twice over: a segment of no length, and a long straight)
  const P = new Path([[0, 0], [3, 0], [5, 1], [5, 1], [6, 4], [6, 30]], (x, z) => x * .5 + z * .1)
  test('every point as at gives it, from before the start to past the end', () => {
    for (const s0 of [-3, 0, .3, 2.9, 3, 4.5, 20, P.len - 2, P.len + 1]) {
      const out = new Float32Array(42 * 3)
      P.fill(s0, 41, out)
      for (let k = 0; k <= 41; k++) {
        const q = P.at(s0 + k)
        expect([out[k * 3], out[k * 3 + 1], out[k * 3 + 2]]).toEqual([q[0], q[1], q[2]].map(v => Math.fround(v)))
      }
    }
  })
})
