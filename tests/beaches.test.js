// The bathing beaches (scripts/worldmap/beaches.js places them when the map is built; world/beachgoods.js fills them).
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { beachGoods } from '../src/world/beachgoods.js'
import { MAPS } from '../src/world/scale.js'

const read = f => JSON.parse(readFileSync('public/map/main/' + f, 'utf8'))
const { beaches, sites } = read('places.json'), houses = read('houses.json')

// (here since it reads the same map files: the sign is 18 wide, and houses are kept off it)
test('no house stands in the refinery sign', () => {
  const [x, z] = read('places.json').game.refSign
  for (const [, hx, hz, w, d] of houses) expect(Math.hypot(hx - x, hz - z)).toBeGreaterThan(10 + Math.hypot(w, d) / 2 - .5)
})

describe('beaches', () => {
  test('several, in the south, away from Borgå, the refinery and the houses', () => {
    const S = MAPS.main
    expect(beaches.length).toBeGreaterThanOrEqual(8)
    expect(beaches.length).toBeLessThanOrEqual(12)
    for (const b of beaches) {
      expect(b.z).toBeGreaterThan(S.z0 + (S.z1 - S.z0) * .5)
      expect(Math.hypot(b.x - sites.cathedral[0], b.z - sites.cathedral[1])).toBeGreaterThan(500)
      expect(Math.hypot(b.x - sites.refinery[0], b.z - sites.refinery[1])).toBeGreaterThan(430)
      for (const h of houses) expect(Math.hypot(h[1] - b.x, h[2] - b.z)).toBeGreaterThan(8)
    }
  })
  test('parasols, towels and bathers lie dry and apart, the same every time', () => {
    const beach = { x: 0, z: 0, a: 0, half: 24, depth: 10 }, water = x => x > 0
    const [one] = beachGoods([beach], water)
    expect(beachGoods([beach], water)).toEqual([one])
    expect(one.goods.length).toBeGreaterThan(5)
    for (const kind of ['parasol', 'towel', 'bather', 'ball']) expect(one.goods.some(g => g.kind === kind)).toBe(true)
    for (const g of one.goods) {
      expect(g.x).toBeLessThan(0)
      for (const o of one.goods) if (o !== g) expect(Math.hypot(o.x - g.x, o.z - g.z)).toBeGreaterThanOrEqual(2.4)
    }
  })
})
