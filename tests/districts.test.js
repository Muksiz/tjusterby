// The houses' looks by district and street (scripts/worldmap/districts.js): on made-up streets.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import { DISTRICTS, ERAS, districtAt, dressAll, streetsOf, styleOf } from '../scripts/worldmap/districts.js'
import { HOME_STYLES } from '../src/assets/buildings/homeStyles.js'
import { KIND, KINDS } from '../src/world/lanes.js'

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
