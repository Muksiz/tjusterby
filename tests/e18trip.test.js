// The corridor of E18 between the main map and Lovisa (src/world/e18trip.js): it meets both boards, rides gently,
// varies, and changes board in the middle without flipping back and forth.
import '../scripts/lib/canvas-stub.js'
import { test, expect, describe, beforeAll } from 'bun:test'
import { readFileSync } from 'node:fs'
import { buildTrip, LEN, HALF, EXIT, ENTRY, OFFSET, BRIDGES, RIVER, DAM, HEAD, TAILWATER, KM, CLIFF_TOP, MIDDLE, TURN, WAIT_AT, sections, sectionAt, cliffAt, along, across, project, roadY, boardFor, inCorridor, onMain, onLovisa, roadSnowShare } from '../src/world/e18trip.js'
import { LOVISA_EDGE } from '../src/world/tripedge.js'
import { lovisaEdge } from '../scripts/tripedge.js'
import { TYPES } from '../src/world/roadgraph.js'
import { createSurface } from '../src/world/walk.js'
import { ALPHA } from '../src/map/style.js'

const roadsOf = id => JSON.parse(readFileSync(new URL(`../public/map/${id}/roads.json`, import.meta.url)))
let T
beforeAll(() => { T = buildTrip({ mainEdge: () => 7.5 }) })

describe('the line', () => {
  test('leaves the main map and enters Lovisa where their E18s end, along them', () => {
    for (const [id, end] of [['main', EXIT], ['lovisa', ENTRY]]) {
      const N = roadsOf(id), seg = Object.values(N.segs).find(s => s.type === 'motorvag' && [s.pts[0], s.pts.at(-1)].some(p => Math.hypot(p[0] - end.x, p[1] - end.z) < .01))
      expect(seg).toBeDefined()
      const P = Math.hypot(seg.pts[0][0] - end.x, seg.pts[0][1] - end.z) < .01 ? seg.pts : [...seg.pts].reverse()
      expect(P[0][2]).toBeCloseTo(end.y, 2)
      const s = id === 'main' ? -1 : 1, h = Math.atan2(s * (P[1][1] - P[0][1]), s * (P[1][0] - P[0][0]))
      expect(Math.abs(h - end.h)).toBeLessThan(.02)
    }
    const a = along(0), b = along(LEN)
    expect([a.x, a.z]).toEqual([EXIT.x, EXIT.z])
    expect(b.x - OFFSET[0]).toBeCloseTo(ENTRY.x, 6); expect(b.z - OFFSET[1]).toBeCloseTo(ENTRY.z, 6)
    expect(Math.atan2(b.dz, b.dx)).toBeCloseTo(ENTRY.h, 6)
  })
  test('is nearly straight, with slight climbs and falls', () => {
    let turn = 0, grade = 0, up = 0, down = 0
    const p = {}, q = {}
    for (let s = 0; s < LEN; s += 20) {
      along(s, p); along(s + 20, q)
      turn = Math.max(turn, Math.abs(Math.atan2(q.dz, q.dx) - Math.atan2(p.dz, p.dx)) / 20)
      const g = (roadY(s + 20) - roadY(s)) / 20
      grade = Math.max(grade, Math.abs(g)); if (g > .008) up++; if (g < -.008) down++
    }
    expect(turn).toBeLessThan(1 / 1000)
    expect(grade).toBeGreaterThan(.015); expect(grade).toBeLessThan(.04)
    expect(up).toBeGreaterThan(50); expect(down).toBeGreaterThan(50)
  })
  test('a point finds its place along it and across it', () => {
    const o = {}, r = {}
    for (let s = -200; s <= LEN + 200; s += 173) for (const u of [-HALF, -40, 0, 5.3, HALF]) {
      across(s, u, o); project(o.x, o.z, r)
      expect(Math.abs(r.s - s)).toBeLessThan(.05); expect(Math.abs(r.u - u)).toBeLessThan(.05)
    }
  })
})

describe('beside it', () => {
  test('fields, forest and rock on both sides, each side its own, forest at the ends', () => {
    for (const list of sections) {
      const len = k => list.filter(c => c.kind === k).reduce((a, c) => a + c.to - c.from, 0) / LEN
      expect(len('forest')).toBeGreaterThan(.25); expect(len('field')).toBeGreaterThan(.2); expect(len('cliff')).toBeGreaterThan(.06)
      list.forEach((c, i) => { if (i) { expect(c.from).toBe(list[i - 1].to) } })
      expect(list[0].kind).toBe('forest'); expect(list.at(-1).kind).toBe('forest')
    }
    let same = 0, n = 0
    for (let s = 300; s < LEN - 300; s += 50) { n++; if (sectionAt(s, -1).kind === sectionAt(s, 1).kind) same++ }
    expect(same / n).toBeLessThan(.7)
  })
  test('the land stays below the road, close to it except at the river bridge', () => {
    const o = {}
    for (let s = 0; s <= LEN; s += 11) for (const u of [-9, -7, -3, 0, 3, 7, 9]) {
      across(s, u, o)
      if (onMain(o.x, o.z) || onLovisa(o.x, o.z)) continue
      const d = roadY(s) - T.ground(o.x, o.z)
      expect(d).toBeGreaterThan(Math.abs(u) < 7.5 ? .05 : -.2)
      if (Math.abs(s - RIVER) > 65) expect(d).toBeLessThan(1)
    }
  })
  test('the motorway runs on a deck over the river, with a higher pond behind the dam', () => {
    const surface = createSurface({ ground: T.ground, roads: T.land.roads, segments: T.N.segs })
    for (let s = RIVER - 80; s <= RIVER + 80; s += 2) for (const u of [-5.3, -2.15, 2.15, 5.3]) {
      const { x, z } = across(s, u), y = surface.at(x, z)
      expect(y).toBeCloseTo(roadY(s), 1)
      if (Math.abs(s - RIVER) <= 35) {
        expect(T.land.isWater(x, z)).toBe(true)
        expect(surface.deck(y, x, z)).toBe(true)
        expect(y - TAILWATER).toBeGreaterThan(5)
      } else if (Math.abs(s - RIVER) > 65) expect(T.land.isWater(x, z)).toBe(false)
    }
    for (const u of [-90, -20, 32, DAM + 22]) {
      const { x, z } = across(RIVER, u)
      expect(T.land.isWater(x, z)).toBe(true)
      expect(T.ground(x, z)).toBeLessThan(TAILWATER + (u > DAM ? HEAD : 0))
      if (u > DAM) expect(T.ground(x, z)).toBeGreaterThan(TAILWATER)
      expect(T.kindAt(x, z)).toBe(ALPHA.hard)
    }
  })
  test('widely spaced landmarks leave the highway clear and trees clear of their footprints', () => {
    let last = 0
    for (const site of T.sights) {
      expect(site.s - last).toBeGreaterThan(2500)
      expect(Math.abs(project(site.x, site.z).u)).toBeGreaterThan(site.kind === 'hydro' ? 45 : 75)
      expect(T.free(site.x, site.z, 1)).toBe(false)
      last = site.s
    }
  })
  test('signs stand on the right with the distance to the destination from their actual position', () => {
    for (const way of [1, -1]) {
      const signs = T.signs.filter(q => q.way === way)
      const town = way > 0 ? 'Lovisa' : 'Borgå'
      expect(signs.at(-1).text).toBe(town)
      for (const [i, q] of signs.entries()) {
        expect(project(q.x, q.z).u * way).toBeGreaterThan(10)
        if (i) expect((q.s - signs[i - 1].s) * way).toBeGreaterThanOrEqual(70)
        if (q.kind === 'far' && q !== signs.at(-1)) expect(q.text).toBe(town + ' ' + Math.round((way > 0 ? LEN - q.s : q.s) * KM))
      }
    }
  })
  test('a cutting is a wall a few units off, up to its height', () => {
    const c = sections[1].find(c => c.kind === 'cliff'), s = (c.from + c.to) / 2, o = {}
    const y = u => { across(s, u, o); return T.ground(o.x, o.z) - roadY(s) }
    expect(cliffAt(s, 1)).toBeGreaterThan(5)
    expect(y(CLIFF_TOP + 1)).toBeGreaterThan(5); expect(y(11)).toBeLessThan(.5)
  })
  test('the corridor is closed in: its land stands higher at its sides than the road', () => {
    const o = {}
    let low = 0, n = 0
    for (let s = 300; s < LEN - 300; s += 40) for (const u of [-HALF + 2, HALF - 2]) { across(s, u, o); n++; if (T.ground(o.x, o.z) < roadY(s) + 4) low++ }
    expect(low / n).toBeLessThan(.1)
  })
  test('trees grow in the forest only, none on the boards', () => {
    const o = {}, f = sections[0].find(c => c.kind === 'forest' && c.from > 0), w = sections[0].find(c => c.kind === 'field')
    const k = (c, u) => { across((c.from + c.to) / 2, u, o); return T.kindAt(o.x, o.z) }
    expect(k(f, -40)).toBe(ALPHA.forest); expect(k(w, -40)).toBe(ALPHA.open)
    expect(T.kindAt(2000, 500)).toBe(ALPHA.hard); expect(T.kindAt(OFFSET[0] + 100, OFFSET[1] + 100)).toBe(ALPHA.hard)
  })
})

describe('the flyovers', () => {
  test('clear the motorway, and their banks keep off it', () => {
    const surface = createSurface({ ground: T.ground, roads: T.land.roads, segments: T.N.segs }), o = {}
    for (const b of BRIDGES) {
      for (const u of [-5, 0, 5]) {
        across(b, u, o)
        const under = surface.at(o.x, o.z, roadY(b) + 1), over = surface.at(o.x, o.z)
        expect(Math.abs(under - roadY(b))).toBeLessThan(.2)
        expect(over - under).toBeGreaterThan(5.5)
      }
      // (its road rideable to its ends)
      for (let u = -HALF + 8; u < HALF - 8; u += 4) { const y = across(b, u, o) && surface.at(o.x, o.z), z = across(b, u + 4, o) && surface.at(o.x, o.z); expect(Math.abs(z - y) / 4).toBeLessThan(.35) }
    }
  })
})

describe('the boards\' edges', () => {
  test('Lovisa\'s baked edge is its map\'s (else run bun scripts/tripedge.js)', () => { expect(lovisaEdge()).toEqual(LOVISA_EDGE) })
  test('the land meets each board at its own height', () => {
    expect(T.ground(2600, EXIT.z - .01)).toBeCloseTo(7.5, 1)
    for (const z of [60, 111, 240, 291]) {
      const i = (z - LOVISA_EDGE.z0) / LOVISA_EDGE.step
      expect(T.ground(OFFSET[0] + ENTRY.x - .05, OFFSET[1] + z)).toBeCloseTo(LOVISA_EDGE.y[i] / 100, 0)
    }
  })
  test('one motorway the whole way, its nodes shared', () => {
    const S = Object.values(T.N.segs).filter(s => s.type === 'motorvag')
    S.slice(1).forEach((s, i) => expect(s.a).toBe(S[i].b))
    expect(T.land.roads.filter(r => r.kind === TYPES.motorvag.kind).length).toBe(1)
  })
})

describe('the drive', () => {
  test('changes board once in the middle, and back only well before it', () => {
    let where = 'main', flips = 0
    const go = (s, ready = true) => { const to = boardFor(s, where, ready); if (to !== 'wait' && to !== where) { where = to; flips++ } return to }
    for (let s = 0; s < LEN; s += 5) go(s)
    expect(where).toBe('lovisa'); expect(flips).toBe(1)
    for (let k = 0; k < 20; k++) { go(MIDDLE + TURN + 5); go(MIDDLE + TURN - 5); go(MIDDLE) }
    expect(flips).toBe(1)
    for (let s = LEN; s > 0; s -= 5) go(s)
    expect(where).toBe('main'); expect(flips).toBe(2)
  })
  test('waits before Lovisa only if it is still not built', () => {
    expect(boardFor(MIDDLE + 1000, 'main', false)).toBe('main')
    expect(boardFor(WAIT_AT + 1, 'main', false)).toBe('wait'); expect(boardFor(WAIT_AT + 1, 'main', true)).toBe('lovisa')
    expect(boardFor(MIDDLE - 1000, 'lovisa', false)).toBe('lovisa'); expect(boardFor(LEN - WAIT_AT - 1, 'lovisa', false)).toBe('wait'); expect(boardFor(MIDDLE - 1000, 'lovisa', true)).toBe('main')
  })
  test('open all the way, but not past its sides', () => {
    const at = s => { const o = across(s, 3); return [o.x, o.z] }
    for (let s = -50; s <= LEN + 50; s += 50) expect(inCorridor(...at(s))).toBe(true)
    const side = across(5000, HALF); expect(inCorridor(side.x, side.z)).toBe(false)
    const o = across(3000, HALF); expect(inCorridor(o.x, o.z)).toBe(false)
  })
  test('the snow on the road is gone before the boards change', () => { expect(roadSnowShare(0)).toBe(1); expect(roadSnowShare(MIDDLE - TURN)).toBe(0) })
})
