// The buses, Ville's taxi and Kreppelby's night cruise on the map (issue #143): the bus lines' ends at the
// map's edge, the stop in Tjusterby kept off the junctions, the bus station square to its street, and the cruise's loop.
import { test, expect, describe } from 'bun:test'
import { planner } from '../src/world/ways.js'
import { LINES, edgeEnds, pickEdges, cruiseOn, placeStop } from '../src/world/buses.js'
import { faceStreets } from '../src/world/fleet.js'
import { SITES, BUS_ST, busStAt, BAY } from '../src/world/land.js'

const street = (id, line, ends = ['node', 'node'], kind = 'road') => {
  const s = [0]
  for (let i = 1; i < line.length; i++) s.push(s[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
  return { id, kind, line, s, len: s.at(-1), ends }
}
// a cross of four streets meeting in the middle, each running out to the map's edge: N, E, S, W
const roads = Object.fromEntries([
  street('N', [[0, 0], [0, -500]], ['node', 'edge']),
  street('E', [[0, 0], [500, 0]], ['node', 'edge']),
  street('S', [[0, 0], [0, 500]], ['node', 'edge']),
  street('W', [[0, 0], [-500, 0]], ['node', 'edge']),
].map(r => [r.id, r]))
const G = { nodes: [{ p: [0, 0], m: ['N', 'E', 'S', 'W'].map(id => ({ id, s: 0 })) }], roads }

describe('the bus lines', () => {
  test('each with a number of its own, and either a place it turns round at or an end at the edge', () => {
    expect(new Set(LINES.map(l => l.no)).size).toBe(LINES.length)
    for (const l of LINES) { expect(!!l.at).toBe(!l.edge); expect(l.name).toBeTruthy() }
  })
  test("each to the map's edge nearest where it leaves the board, a different one while there are enough", () => {
    const ends = edgeEnds(planner(G))
    expect(ends.map(e => e.id).sort()).toEqual(['E', 'N', 'S', 'W'])
    const picked = pickEdges(ends, [[900, 10], [800, -20], [-900, 0]])
    expect(picked[0]).toEqual([500, 0])
    // (the second wants E too, but that is taken: the next nearest)
    expect(picked[1]).not.toEqual([500, 0])
    expect(picked[2]).toEqual([-500, 0])
    // (more lines than ends: the nearest again)
    expect(pickEdges(ends.slice(0, 1), [[0, 0], [1, 1]]).length).toBe(2)
  })
})

describe('the bus station', () => {
  test('square to its street, the street along its frame where the buses turn in', () => {
    const keep = { busSt: SITES.busSt, busStA: SITES.busStA, depot: SITES.depot, schakt: SITES.schakt, depotA: SITES.depotA, schaktA: SITES.schaktA }
    try {
      SITES.busSt = [100, 40]; SITES.depot = [300, 300]; SITES.schakt = [-300, 300]
      faceStreets(planner(G))
      // (E runs along z 0: the frame's z = road lands on it, and its x runs along it)
      const a = busStAt(-20, BUS_ST.road), b = busStAt(20, BUS_ST.road)
      expect(Math.abs(a[1])).toBeLessThan(.01); expect(Math.abs(b[1])).toBeLessThan(.01)
      expect(Math.abs(b[0] - a[0])).toBeCloseTo(40)
      // (and the station itself off the street, on the side it was)
      expect(SITES.busSt[1]).toBeCloseTo(BUS_ST.road)
    } finally { Object.assign(SITES, keep) }
  })
})

describe("Kreppelby's night cruise", () => {
  test('a closed loop along the street, out and back, two laps', () => {
    const L = { roads: Object.values(roads), roadY: () => 1 }
    const P = cruiseOn(L, planner(G), [250, 3])
    expect(P).not.toBe(null)
    // (along E either side of x 250: out on one side, back on the other, and two laps)
    expect(P.lap).toBeGreaterThan(400); expect(P.len).toBeCloseTo(P.lap * 2, -1)
    const xs = Array.from(P.x), zs = Array.from(P.z)
    expect(Math.min(...xs)).toBeLessThan(150); expect(Math.max(...xs)).toBeGreaterThan(350)
    expect(Math.min(...zs)).toBeLessThan(-1); expect(Math.max(...zs)).toBeGreaterThan(1)
    expect(P.y[0]).toBe(1)
  })
  test('none where the street is too short', () => {
    const short = { N: street('N', [[0, 0], [0, -30]], ['node', 'node']), E: street('E', [[0, 0], [30, 0]], ['node', 'node']) }
    const g = { nodes: [{ p: [0, 0], m: [{ id: 'N', s: 0 }, { id: 'E', s: 0 }] }], roads: short }
    expect(cruiseOn({ roads: Object.values(short), roadY: () => 0 }, planner(g), [10, 0])).toBe(null)
  })
})

describe('the stop in Tjusterby', () => {
  // (on the board the stop is at (336, 205): oldAt leaves it there)
  const at = (x0, x1) => {
    const r = street('K', Array.from({ length: 41 }, (_, i) => [x0 + (x1 - x0) * i / 40, 205]))
    const g = { nodes: [{ p: [x0, 205], m: [{ id: 'K', s: 0 }] }, { p: [x1, 205], m: [{ id: 'K', s: r.len }] }], roads: { K: r } }
    return placeStop(planner(g), new Map([['K', { ...r, w: 6 }]]))
  }
  test('on the street nearest, with a bay each side', () => {
    const st = at(100, 600)
    expect(st.id).toBe('K'); expect(st.Q[0]).toBeCloseTo(336, -1); expect(st.bays.length).toBe(2)
  })
  test('moved along it off a junction close by', () => {
    const st = at(320, 700), room = BAY.L + BAY.T + 16
    expect(st.Q[0] - 320).toBeGreaterThanOrEqual(room - 13)
  })
  test('none on a street too short for its bays', () => {
    expect(at(320, 350)).toBe(null)
  })
})
