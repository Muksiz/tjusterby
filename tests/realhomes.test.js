// The streets dressed after the real homes there (scripts/worldmap/realhomes.js, homefacts.json).
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { BRICKS, ROOFS, eraOf, likeness, mixOf, paintKind, realHomes, roofColour, roofKind } from '../scripts/worldmap/realhomes.js'
import { ERAS, districtAt, dressAll, keepsOwn } from '../scripts/worldmap/districts.js'
import { HOME_STYLES } from '../src/assets/buildings/homeStyles.js'
import { KIND, KINDS } from '../src/world/lanes.js'

const rows = JSON.parse(readFileSync('scripts/worldmap/homefacts.json', 'utf8'))
// a street of plots at (x, z), and n real homes along it
const plots = (x, z, n = 24) => Array.from({ length: n }, (_, i) => ({ kind: 'house', x: x + (i - n / 2) * 6, z: z - 6, w: 8.8, d: 5.6, h: 3, a: 0, wall: 1, roof: 2, rh: -1 }))
const lines = (x, z) => ({ lanes: [{ kind: KIND.gata, w: KINDS[KIND.gata].w, pts: [[x - 80, z], [x + 80, z]] }], roads: [] })
const homes = (x, z, home, n = 60) => realHomes(Array.from({ length: n }, (_, i) => [x + (i - n / 2) * 2.4, z - 5, ...home]))
const RED = 0xc8604a, GREY = 0xa7aca4

describe('roofs from the air', () => {
  test('the kinds are told apart, and so are the paints of the game', () => {
    expect([RED, 0xb48278, 0x8cb09c, 0x4b4a58, GREY].map(roofKind)).toEqual(ROOFS)
    // (a dark roof in the trees' green shade is not verdigris)
    expect(roofKind(0x4b5047)).toBe('dark')
    expect([0x8e3b2b, 0x5d3a2e, 0x3f5f52, 0x2e3032, 0x60676b].map(paintKind)).toEqual(ROOFS)
  })
  test('a colour is the middle of the sunlit side, and none from too few pixels', () => {
    const px = [...Array(50).fill([30, 30, 40]), ...Array(50).fill([200, 100, 80]), ...Array(4).fill([255, 255, 255])]
    expect(roofColour(px)).toBe(200 << 16 | 100 << 8 | 80)
    expect(roofColour(px.slice(0, 5))).toBe(-1)
  })
})

describe('the real homes round a street', () => {
  test('are summed up in shares of those known, and not from too few', () => {
    const real = realHomes([...Array(6)].flatMap((_, i) => [[i, 0, 1975, 1, 2, 0, GREY], [i, 1, 0, 0, 0, 0, -1]]).concat([[0, 2, 2005, 2, 1, 0, RED], [1, 2, 2005, 2, 1, 0, RED]])).round([{ x: 0, z: 0 }])
    expect(real.n).toBe(14)
    expect(real.eras).toEqual({ brick: expect.closeTo(.75), modern: expect.closeTo(.25) })
    expect(real.storeys[0]).toBeCloseTo(.75); expect(real.brick).toBeCloseTo(.75); expect(real.roofs.grey).toBeCloseTo(.75)
    expect(realHomes([[0, 0, 1975, 1, 2, 0, GREY]]).round([{ x: 0, z: 0 }])).toBeNull()
  })
  test('lead to the designs of their years, storeys and walls', () => {
    const brick = homes(0, 0, [1975, 1, 2, 0, GREY]).round(plots(0, 0)), mix = mixOf(ERAS, 'postwar', brick)
    expect(mix.bungalow).toBeGreaterThan(mix.frontman)
    expect(likeness(brick, HOME_STYLES.bungalow)).toBeGreaterThan(likeness(brick, HOME_STYLES.funkis) * 3)
    expect(mixOf(ERAS, 'postwar', null)).toBe(ERAS.postwar)
    expect([1890, 1950, 1975, 2010, 0].map(eraOf)).toEqual(['wood', 'postwar', 'brick', 'modern', null])
  })
  test('a brick street of the 70s gets brick, one of new wooden homes none, and red roofs where they are red', () => {
    const share = (list, f) => list.filter(f).length / list.length
    let brick = 0, wood = 0, red = 0, grey = 0
    const at = [[1710, 115], [1860, 95], [1235, 1100], [2035, 390], [1550, 570]]
    for (const [x, z] of at) {
      const dressed = home => dressAll(plots(x, z), { ...lines(x, z), facts: homes(x, z, home) })
      brick += share(dressed([1975, 1, 2, 0, GREY]), h => BRICKS.has(h.wall)) / at.length
      wood += share(dressed([2010, 2, 1, 0, GREY]), h => BRICKS.has(h.wall)) / at.length
      red += share(dressed([1950, 1, 1, 0, RED]), h => paintKind(h.roof) === 'red') / at.length
      grey += share(dressed([1950, 1, 1, 0, GREY]), h => paintKind(h.roof) === 'red') / at.length
    }
    expect(brick).toBeGreaterThan(.5); expect(wood).toBeLessThan(.1)
    expect(red).toBeGreaterThan(grey + .2)
  })
})

describe('the built map', () => {
  test('the facts hold nothing but the seven numbers, in range', () => {
    expect(rows.length).toBeGreaterThan(10000)
    for (const r of rows) if (!(r.length === 7 && r.every(Number.isFinite) && (r[2] === 0 || (r[2] > 1600 && r[2] < 2100)) && r[4] >= 0 && r[4] <= 3 && r[5] <= 1)) throw new Error(`odd row ${r}`)
  })
  test("the town's roofs are mostly the kinds the real ones near them are", () => {
    const list = JSON.parse(readFileSync('public/map/main/houses.json', 'utf8')).map(h => ({ kind: h[0], x: h[1], z: h[2], roof: h[8], style: h[10] })).filter(h => h.style && !keepsOwn(h) && districtAt(h.x, h.z).era !== 'country')
    let sum = 0, n = 0
    for (const h of list) {
      const near = rows.filter(r => r[6] >= 0 && Math.abs(r[0] - h.x) < 16 && Math.abs(r[1] - h.z) < 16)
      if (near.length < 5) continue
      n++; sum += near.filter(r => roofKind(r[6]) === paintKind(h.roof)).length / near.length
    }
    expect(n).toBeGreaterThan(500)
    // (28 % before the facts were used)
    expect(sum / n).toBeGreaterThan(.4)
  })
})
