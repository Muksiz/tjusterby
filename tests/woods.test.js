// The woods grown over the land the map data leaves blank (scripts/worldmap/woods.js), on a small board of its own: blank
// land by a wood turns to forest, but not mapped meadows, somebody's ground, the verge of a road or a house's yard.
import { describe, expect, test } from 'bun:test'
import { fillWoods } from '../scripts/worldmap/woods.js'
import { KIND } from '../src/world/paint.js'
import { K } from '../src/world/scale.js'

const W = 200, S = { x0: 0, z0: 0, x1: W, z1: W }, at = (x, z) => Math.floor(z) * W + Math.floor(x)
const rect = (x0, z0, x1, z1) => [[[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(p => p.map(v => v * K))]
function grow() {
  const idx = new Uint8Array(W * W).fill(KIND.meadow)
  const put = (kind, x0, z0, x1, z1) => { for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) idx[at(x, z)] = kind }
  put(KIND.forest, 0, 0, W, 20); put(KIND.farm0, 150, 60, 200, 120); put(KIND.res, 0, 150, 40, 200)
  const pic = { w: W, h: W, idx }, tiles = [{ areas: { meadow: [rect(20, 60, 60, 100)] }, buildings: [], lines: {} }]
  const with_ = { N: { segs: { a: { type: 'vag', pts: [[100, 0, 0], [100, 200, 0]] } } }, houses: [{ x: 130, z: 150, r: 4 }], places: [[60, 150, 15]] }
  return { idx, grown: fillWoods(S, pic, tiles, with_), again: () => fillWoods(S, pic, tiles, with_) }
}

describe('the woods on blank land', () => {
  const { idx, grown, again } = grow()
  test('blank land by a wood is forest', () => { expect(idx[at(40, 30)]).toBe(KIND.forest); expect(idx[at(140, 50)]).toBe(KIND.forest); expect(grown).toBeGreaterThan(5000) })
  test('what the map says is something else stays', () => {
    expect(idx[at(40, 80)]).toBe(KIND.meadow); expect(idx[at(170, 90)]).toBe(KIND.farm0); expect(idx[at(20, 180)]).toBe(KIND.res)
  })
  test("roads keep their verges, houses their yards, the game's places their room", () => {
    for (const [x, z] of [[100, 50], [105, 50], [130, 150], [137, 150], [60, 150], [70, 155]]) expect(idx[at(x, z)]).toBe(KIND.meadow)
  })
  test('done again it changes next to nothing', () => expect(again()).toBeLessThan(grown * .02))
})
