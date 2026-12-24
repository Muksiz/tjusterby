// Stadsgata's parking lanes (roadgraph.js TYPES.gata.park, parkingBays): where the bays lie along a street.
import { test, expect, describe, afterAll } from 'bun:test'
import { TYPES, parkingBays, PARK_CLEAR, cloneNet, applyAction, streetNet, nearestOn, lenOf } from '../src/world/roadgraph.js'
import { roadEnv } from '../src/world/roadtool.js'
import { CAR_SIZE } from '../src/world/vehicles.js'
import { mainMap, openGround, restoreMap } from '../scripts/lib/mainmap.js'

afterAll(restoreMap)

const G = TYPES.gata, P = G.park, OFF = G.w / 2 - P.pave - P.lane / 2
// a car at the road cars' size (vehicles.js CAR_SIZE of carGeo's 4.2 by 1.9)
const CAR_L = 4.2 * CAR_SIZE, CAR_W = 1.9 * CAR_SIZE

describe('parking lanes on a Stadsgata', () => {
  test('the street is wide enough: pavement, a parking lane and two traffic lanes each side', () => {
    expect(G.w).toBeGreaterThan(12)
    expect(P.lane).toBeGreaterThan(CAR_W + .4)
    expect(P.bay).toBeGreaterThan(CAR_L + 1)
    // a car driving in its lane (lane: its middle) keeps clear of the parked cars
    expect(OFF - CAR_W / 2 - (G.lane + CAR_W / 2)).toBeGreaterThan(.4)
  })
  test('a car on its line stays between the painted lines of the outer lane', () => {
    // (roadmesh.js: the edge line at the parking lane's inner side, the dashed one halfway from it to the middle)
    const edge = G.w / 2 - P.pave - P.lane, dash = edge / 2
    expect(G.lane - CAR_W / 2).toBeGreaterThan(dash)
    expect(G.lane + CAR_W / 2).toBeLessThan(edge)
  })
  test('a straight street: bays down both sides, in the parking lane, a bay apart, clear of the ends', () => {
    const pts = [[0, 0, 1], [100, 0, 1]], B = parkingBays(pts, 'gata')
    const n = Math.floor((100 - 2 * PARK_CLEAR) / P.bay)
    expect(B.length).toBe(n * 2)
    for (const side of [1, -1]) {
      const S = B.filter(b => b.side === side)
      expect(S.length).toBe(n)
      for (const b of S) {
        expect(Math.abs(b.z - side * OFF)).toBeLessThan(1e-9)
        expect(b.y).toBe(1)
        expect(b.x - P.bay / 2).toBeGreaterThanOrEqual(PARK_CLEAR - 1e-9)
        expect(b.x + P.bay / 2).toBeLessThanOrEqual(100 - PARK_CLEAR + 1e-9)
      }
      for (let i = 1; i < S.length; i++) expect(S[i].x - S[i - 1].x).toBeCloseTo(P.bay, 9)
    }
    // the cars face the way the traffic beside them goes (keeping right): side 1 along the line (+x, a = 0), side -1 back
    expect(B.find(b => b.side === 1).a).toBeCloseTo(0, 9)
    expect(Math.abs(B.find(b => b.side === -1).a)).toBeCloseTo(Math.PI, 9)
  })
  test('a curved street: every bay is in its parking lane', () => {
    const pts = Array.from({ length: 41 }, (_, i) => { const t = i / 40 * Math.PI / 2; return [Math.cos(t) * 80, Math.sin(t) * 80, 0] })
    const B = parkingBays(pts, 'gata')
    expect(B.length).toBeGreaterThan(20)
    for (const b of B) expect(Math.abs(nearestOn(pts, [b.x, b.z]).d - OFF)).toBeLessThan(.1)
  })
  test('none on a street too short for a bay, and none on the other types', () => {
    expect(parkingBays([[0, 0, 0], [2 * PARK_CLEAR + P.bay - .1, 0, 0]], 'gata')).toEqual([])
    expect(parkingBays([[0, 0, 0], [2 * PARK_CLEAR + P.bay + .1, 0, 0]], 'gata').length).toBe(2)
    for (const t of ['grus', 'vag', 'motorvag', 'ramp']) expect(parkingBays([[0, 0, 0], [200, 0, 0]], t)).toEqual([])
  })
  test('a Stadsgata built on the map gets bays, its street is as wide as the type, and the traffic lane is unchanged', () => {
    const M = mainMap(), L = M.L, N = cloneNet(L.net.N), [a, b] = openGround(M)
    const c = applyAction(N, { op: 'build', type: 'gata', a, b }, roadEnv(L))
    const seg = N.segs[c.segs[0]], net = streetNet(N)
    expect(net.roads.find(r => r.id === c.street).w).toBe(G.w)
    expect(net.graph.roads[c.street].lane).toBe(G.lane)
    const B = parkingBays(seg.pts, seg.type)
    expect(B.length).toBe(2 * Math.floor((lenOf(seg.pts) - 2 * PARK_CLEAR) / P.bay))
  })
})
