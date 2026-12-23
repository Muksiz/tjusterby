// The houses' looks by district and street (scripts/worldmap/districts.js): on made-up streets and on the built map.
import './canvas-stub.js'
import { afterAll, describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { DISTRICTS, ERAS, districtAt, dressAll, keepsOwn, streetLook, streetsOf, styleOf } from '../scripts/worldmap/districts.js'
import { HOME_STYLES } from '../src/assets/buildings/homeStyles.js'
import { houseList } from '../src/world/board.js'
import { KIND, KINDS, laneList } from '../src/world/lanes.js'
import { TYPES } from '../src/world/roadgraph.js'
import { groundOf, homeFacts, DIRT_SITES } from '../scripts/rehouse.js'
import { mainMap, mainRoutes, restoreMap } from './mainmap.js'
import { TIPS, HAULS, SNOW_TIPS, SNOW_PILES, GRAVEL_PITS } from '../src/world/land.js'

const read = f => JSON.parse(readFileSync('public/map/main/' + f, 'utf8'))
const most = list => { const n = new Map(); for (const v of list) n.set(v, (n.get(v) ?? 0) + 1); return Math.max(...n.values()) }
const middle = name => DISTRICTS.find(d => d.name === name)
// a street with a row of equal plots on its north side
function street(x, z, n = 30, size = {}) {
  const plots = Array.from({ length: n }, (_, i) => ({ kind: 'house', style: 'frontman', x: x + (i - n / 2) * 4, z: z - 6, w: 5.8, d: 5, h: 3.9, a: 0, wall: 1, roof: 2, rh: -1, ...size }))
  return { plots, lines: { lanes: [{ kind: KIND.gata, w: KINDS[KIND.gata].w, pts: [[x - n * 2 - 5, z], [x + n * 2 + 5, z]] }], roads: [] } }
}

describe('districts', () => {
  test('each has a known era, and outside them is the country', () => {
    for (const d of DISTRICTS) { expect(ERAS[d.era]).toBeDefined(); expect(districtAt(d.x, d.z).era).toBe(d.era) }
    expect(districtAt(400, 2000).era).toBe('country')
  })
  test('every era only has designs that exist, with one-family and apartment houses', () => {
    for (const era of Object.values(ERAS)) {
      const names = Object.keys(era)
      for (const n of names) expect(n === 'red' || !!HOME_STYLES[n]).toBe(true)
      expect(names.some(n => HOME_STYLES[n]?.kind === 'block')).toBe(true)
      expect(names.some(n => HOME_STYLES[n]?.kind === 'house')).toBe(true)
    }
  })
})

describe('a street', () => {
  test('has mostly one design from its district, few paints, and the plots as they were', () => {
    for (const name of ['Huktis', 'Vårberga', 'Haiko', 'Hammars']) {
      const d = middle(name), { plots, lines } = street(d.x, d.z), out = dressAll(plots, lines)
      expect(most(out.map(styleOf)) / out.length).toBeGreaterThan(.6)
      expect(new Set(out.map(h => h.wall)).size).toBeLessThanOrEqual(5)
      expect(new Set(out.map(h => h.roof)).size).toBeLessThanOrEqual(3)
      out.forEach((h, i) => {
        expect(ERAS[d.era][styleOf(h)]).toBeDefined()
        for (const k of ['x', 'z', 'w', 'd', 'a']) expect(h[k]).toBe(plots[i][k])
        if (h.style) { expect(HOME_STYLES[h.style].walls).toContain(h.wall); expect(HOME_STYLES[h.style].roofs).toContain(h.roof) }
      })
    }
  })
  test('is dressed the same again, whatever it wore before', () => {
    const { plots, lines } = street(2035, 390), once = dressAll(plots, lines)
    expect(dressAll(once, lines)).toEqual(once)
    expect(dressAll(plots.map(h => ({ ...h, kind: 'red', style: undefined })), lines).map(h => ({ ...h, rh: 0 }))).toEqual(once.map(h => ({ ...h, rh: 0 })))
  })
  test('short streets of a district share a look; none is joined to another district', () => {
    const a = street(1700, 100, 3), b = street(1700, 140, 3), far = street(1700, 1100, 3)
    const got = streetsOf([...a.plots, ...b.plots, ...far.plots], { lanes: [...a.lines.lanes, ...b.lines.lanes, ...far.lines.lanes], roads: [] })
    expect(got.map(s => [s.district.name, s.plots.length]).sort()).toEqual([['Huktis', 6], ['Kråkö', 3]])
  })
  test('barns, plain blocks and Old Porvoo are left alone', () => {
    const { plots, lines } = street(1710, 115, 3)
    const own = [{ ...plots[0], kind: 'barn', style: undefined }, { ...plots[1], kind: 'block', style: undefined }, { ...plots[2], x: 1754, z: 265 }]
    dressAll(own, lines).forEach((h, i) => expect(h).toBe(own[i]))
  })
})

describe('the built map', () => {
  afterAll(() => restoreMap())
  test("the houses leave the trucks' sites where they are", () => {
    mainRoutes(mainMap())
    for (const [from, to] of [TIPS, HAULS, SNOW_TIPS, SNOW_PILES, GRAVEL_PITS].flatMap(o => Object.values(o))) {
      const off = DIRT_SITES.map(([a, b]) => Math.hypot(a[0] - from[0], a[1] - from[1]) + Math.hypot(b[0] - to[0], b[1] - to[1]))
      // (a few units either way along the street)
      expect(Math.min(...off)).toBeLessThan(15)
    }
  }, 60000)
  const houses = houseList(read('houses.json'))
  const lines = { lanes: laneList(read('lanes.json')), roads: Object.values(read('roads.json').segs).map(s => ({ pts: s.pts.map(p => [p[0], p[1]]), half: TYPES[s.type].w / 2 })), ground: groundOf('public/map/main'), facts: homeFacts() }
  const streets = streetsOf(houses.filter(h => !keepsOwn(h)), lines)
  test('is dressed by its districts', () => {
    const key = h => [styleOf(h), h.x, h.z, h.w, h.d, h.wall, h.roof]
    expect(dressAll(houses, lines).map(key)).toEqual(houses.map(key))
  })
  test('the country follows its landscape: cabins by the sea, farms by the fields, crofts in the woods', () => {
    const share = (era, names) => { const list = streets.filter(s => s.district.era === era).flatMap(s => s.plots); expect(list.length).toBeGreaterThan(80); return list.filter(h => names.includes(styleOf(h))).length / list.length }
    const cabins = ['skargard', 'strandhus'], farms = ['allmoge', 'parstuga', 'herrgard']
    expect(share('shore', cabins)).toBeGreaterThan(.25)
    expect(share('fields', farms)).toBeGreaterThan(.3)
    for (const era of ['fields', 'woods']) expect(share(era, cabins)).toBeLessThan(.02)
  })
  test('some farmhouses by the fields have a barn and a cottage round a yard', () => {
    const near = (h, list, d) => list.some(o => o !== h && Math.hypot(o.x - h.x, o.z - h.z) < d)
    const barns = houses.filter(h => h.kind === 'barn'), small = houses.filter(h => h.w < 5)
    const farms = houses.filter(h => h.w > 9 && h.w < 11 && h.d < 5 && near(h, barns, 18) && near(h, small, 18))
    expect(farms.length).toBeGreaterThan(40)
  })
  test('rows and flats built as a group are all alike', () => {
    const by = Map.groupBy(houses.filter(h => h.style && !keepsOwn(h) && (h.w > 12.5 || h.kind === 'block')), h => h.w + 'x' + h.d)
    const groups = [...by.values()].filter(g => g.length >= 3)
    expect(groups.length).toBeGreaterThanOrEqual(4)
    for (const g of groups) expect(new Set(g.map(h => [h.style, h.wall, h.roof].join())).size).toBe(1)
  })
  test('the longer streets have a main design, and few paints', () => {
    const long = streets.filter(s => s.plots.length >= 6), mean = f => long.reduce((t, s) => t + f(s), 0) / long.length
    expect(long.length).toBeGreaterThan(50)
    expect(mean(s => most(s.plots.map(styleOf)) / s.plots.length)).toBeGreaterThan(.45)
    expect(mean(s => new Set(s.plots.map(h => h.wall)).size)).toBeLessThan(4.5)
    expect(mean(s => new Set(s.plots.map(h => h.roof)).size)).toBeLessThan(3)
    for (const s of long) { const look = streetLook(s, lines.facts); expect(look.walls.length).toBeLessThanOrEqual(4); expect(look.roofs.length).toBeLessThanOrEqual(2) }
  })
})
