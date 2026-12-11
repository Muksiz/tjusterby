// The player's trucks on the simplified map (issue #142): finding the way along the streets (src/simple/ways.js), the tip
// spurs, and the depot and yard turned to face their street (src/simple/fleet.js).
import { test, expect, describe } from 'bun:test'
import { readFileSync, existsSync } from 'node:fs'
import { nearOn, pointOn, planner, spurNear, spurFrom } from '../src/simple/ways.js'
import { faceStreets, gateTracks } from '../src/simple/fleet.js'
import { SITES, depotAt, schaktAt, DEPOT_LOT, SCHAKT_YARD } from '../src/world/land.js'

// a street from its line, with the length along it at each point
const street = (id, line, kind = 'road') => {
  const s = [0]
  for (let i = 1; i < line.length; i++) s.push(s[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
  return { id, kind, line, s, len: s.at(-1) }
}
// A little town: a main street west to east (A), two side streets north from it (B at x 100, C at x 300), joined at
// their top by D; a roundabout at x 500 where A meets E going south; the motorway (M) from D's end, and a street on its
// own off the motorway (F)
const roads = Object.fromEntries([
  street('A', [[0, 0], [100, 0], [300, 0], [490, 0]]),
  street('A2', [[510, 0], [700, 0]]),
  street('B', [[100, 0], [100, -100]]),
  street('C', [[300, 0], [300, -100]]),
  street('D', [[100, -100], [300, -100]]),
  street('E', [[500, 10], [500, 200]]),
  street('M', [[300, -100], [900, -100]], 'e18'),
  street('F', [[900, -110], [900, -300]]),
].map(r => [r.id, r]))
const nodes = [
  { p: [100, 0], m: [{ id: 'A', s: 100 }, { id: 'B', s: 0 }] },
  { p: [300, 0], m: [{ id: 'A', s: 300 }, { id: 'C', s: 0 }] },
  { p: [100, -100], m: [{ id: 'B', s: 100 }, { id: 'D', s: 0 }] },
  { p: [300, -100], m: [{ id: 'C', s: 100 }, { id: 'D', s: 200 }, { id: 'M', s: 0 }] },
  { p: [500, 0], ring: { at: [500, 0], ro: 10, ri: 6 }, m: [{ id: 'A', s: 490 }, { id: 'A2', s: 0 }, { id: 'E', s: 0 }] },
  { p: [900, -100], m: [{ id: 'M', s: 600 }, { id: 'F', s: 0 }] },
]
const G = { nodes, roads }

describe('along a street', () => {
  test('the nearest point, and the point at a length', () => {
    const q = nearOn(roads.A, 150, 7)
    expect(q.s).toBeCloseTo(150); expect(q.d).toBeCloseTo(7); expect(q.p).toEqual([150, 0])
    expect(pointOn(roads.B, 40)).toEqual([100, -40])
    // (clamped to its ends)
    expect(pointOn(roads.B, 500)).toEqual([100, -100])
  })
})

describe('the way along the streets', () => {
  const P = planner(G)
  test('snaps to the nearest street, never the motorway or a street that leads nowhere', () => {
    expect(P.snap(200, 5).id).toBe('A')
    // (nearer the motorway, and F, than anything else: but they are not for the trucks)
    expect(P.snap(600, -95).id).not.toBe('M')
    expect(P.snap(905, -200).id).not.toBe('F')
  })
  test('along one street, straight there', () => {
    const legs = P.way({ id: 'A', s: 20 }, { id: 'A', s: 250 })
    expect(legs).toEqual([{ id: 'A', s0: 20, s1: 250 }])
  })
  test('round the block by the shorter side', () => {
    // from B's middle to C's middle: down B to A, along A to C, up C (300) beats up B, along D, down C (300)? Equal
    // lengths, so check only that it is one of them and as short
    const legs = P.way({ id: 'B', s: 50 }, { id: 'C', s: 50 })
    const len = legs.reduce((t, l) => t + Math.abs(l.s1 - l.s0), 0)
    expect(len).toBeCloseTo(300)
    expect(legs[0].id).toBe('B'); expect(legs.at(-1).id).toBe('C')
  })
  test('the shortest of two ways', () => {
    // from D near C's top to A near C's foot: down C (100 + a little), not round by B
    const legs = P.way({ id: 'D', s: 190 }, { id: 'A', s: 310 })
    expect(legs.map(l => l.id)).toEqual(['D', 'C', 'A'])
  })
  test('round a roundabout from one street to another', () => {
    const legs = P.way({ id: 'A', s: 400 }, { id: 'E', s: 100 })
    expect(legs.map(l => l.ring ? 'ring' : l.id)).toEqual(['A', 'ring', 'E'])
    const ring = legs[1]
    expect(ring.from).toBe('A'); expect(ring.to).toBe('E')
  })
  test('none to a street the trucks may not take', () => {
    expect(P.way({ id: 'A', s: 0 }, { id: 'M', s: 10 })).toBe(null)
  })
})

describe('the tips', () => {
  const P = planner(G)
  test('a spur off a street at a right angle, from its edge', () => {
    const [a, b] = spurFrom([150, 0], [1, 0], 6, 1, 20)
    expect(a[0]).toBeCloseTo(150); expect(a[1]).toBeCloseTo(3)
    expect(b[0]).toBeCloseTo(150); expect(b[1]).toBeCloseTo(23)
  })
  test('towards the side asked for, the other where that is not clear, further along where neither is', () => {
    const all = () => true
    const [, b] = spurNear(P, 200, 1, { to: [200, 50], len: 16, clear: all })
    expect(b[1]).toBeGreaterThan(10)
    const [, c] = spurNear(P, 200, 1, { to: [200, 50], len: 16, clear: (x, z) => z < 0 })
    expect(c[1]).toBeLessThan(-10)
    // (nothing clear near x 200: further along A)
    const [a2] = spurNear(P, 200, 1, { len: 16, clear: (x, z) => Math.abs(x - 200) > 30 })
    expect(Math.abs(a2[0] - 200)).toBeGreaterThan(20)
    // (none at all)
    expect(spurNear(P, 200, 1, { len: 16, clear: () => false })).toBe(null)
  })
  test('the turning patch at its end clear all round', () => {
    // a house 10 units past where a spur north from x 200 would end: that spur is refused
    const house = (x, z) => Math.hypot(x - 200, z - 30) > 4
    const sp = spurNear(P, 200, 1, { to: [200, 50], len: 16, clear: house })
    expect(Math.hypot(sp[1][0] - 200, sp[1][1] - 30)).toBeGreaterThan(8)
  })
})

describe('the depot and the yard', () => {
  test('turned so their gates face the street nearest them', () => {
    const keep = { depot: SITES.depot, schakt: SITES.schakt, depotA: SITES.depotA, schaktA: SITES.schaktA }
    try {
      // both north of A, the depot west of the yard, away from the side streets
      SITES.depot = [200, -50]; SITES.schakt = [400, -60]
      const P = planner(G)
      faceStreets(P)
      const D = DEPOT_LOT
      // (the depot's way out, and the yard's gate, now nearer the street than the building's middle: towards z 0)
      expect(depotAt(D.out, D.slab[3] + 7)[1]).toBeGreaterThan(-50 + 20)
      expect(schaktAt(SCHAKT_YARD.gate, 28)[1]).toBeGreaterThan(-60 + 20)
      // and the tracks from them to the street end on it
      for (const [, b] of gateTracks(P)) expect(Math.abs(b[1])).toBeLessThan(.01)
    } finally { Object.assign(SITES, keep) }
  })
})

const ROADS = 'public/map/simple-main/roads.json'
describe.if(existsSync(ROADS))('the main board', () => {
  test('most streets are joined, and a way runs between far corners', async () => {
    const { streetNet, streets } = await import('../src/world/roadgraph.js')
    const N = JSON.parse(readFileSync(ROADS, 'utf8')), net = streetNet(N, streets(N))
    const P = planner(net.graph)
    expect(P.roads.length).toBeGreaterThan(Object.keys(net.graph.roads).length * .8)
    const a = P.snap(0, 0), b = P.snap(2500, 2000)
    const legs = P.way(a, b)
    expect(legs?.length).toBeGreaterThan(2)
    // (each leg on a street the trucks may take, or round a roundabout)
    const ok = new Set(P.roads.map(r => r.id))
    for (const l of legs) expect(l.ring ? true : ok.has(l.id)).toBe(true)
  })
})
