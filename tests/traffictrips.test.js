// Headless tests for the road cars' trips on the main map (src/world/traffic.js, trips): a car given a goal drives to
// it, the cheapest way by the streets' weights, instead of wandering. Run with `bun test`.
import { describe, expect, test, afterAll } from 'bun:test'
import { traffic, TRIP_EDGE } from '../src/world/traffic.js'
import { smallStreets } from '../src/world/ways.js'
import { rng } from '../src/world/geo.js'
import { mainMap, restoreMap } from '../scripts/lib/mainmap.js'

afterAll(restoreMap)
const M = mainMap(), L = M.L, R = L.net.graph.roads
const small = smallStreets(L.roads, M.N)
const tours = (opts, n = 200, seed = 3) => {
  const T = traffic(L.net, new Set(), L.map.parks, () => new Map(), [], opts), r = rng(seed), out = []
  for (let i = 0; i < n; i++) { const P = T.anywhere('road', r); if (P) out.push(P) }
  return out
}
// the share of a tour's length on small streets
const smallShare = P => { let a = 0; for (let i = 1; i < P.n; i++) if (small(P.rid[i]) > 1) a += P.s[i] - P.s[i - 1]; return a / P.len }

describe('trips', () => {
  test('without trips a tour has no goal (the random walk, as before)', () => {
    for (const P of tours({}, 40)) { expect(P.trip).toBeNull(); expect(P.tripTo).toBeNull() }
  })
  test('every tour gets a goal: off the board, a car park or a junction, about as often as set', () => {
    const P = tours({ trips: true }, 300), n = k => P.filter(p => p.trip === k).length
    expect(n('node') + n('edge') + n('lot')).toBe(P.length)
    expect(n('edge') / P.length).toBeGreaterThan(TRIP_EDGE - .13)
    expect(n('edge') / P.length).toBeLessThan(TRIP_EDGE + .13)
    expect(n('node')).toBeGreaterThan(P.length / 3)
  })
  test('a trip to a junction gets there, turning round in a dead end if it set off the wrong way', () => {
    // (not one that set off heading straight off the board, with no junction on the way to turn at)
    const P = tours({ trips: true }, 300).filter(p => p.trip === 'node' && p.nodes.length)
    expect(P.length).toBeGreaterThan(50)
    expect(P.filter(p => p.reached && p.nodes.some(n => n.node === p.tripTo)).length / P.length).toBeGreaterThan(.95)
  })
  test('a trip off the board ends at its edge', () => {
    const P = tours({ trips: true }, 300).filter(p => p.trip === 'edge')
    expect(P.length).toBeGreaterThan(30)
    expect(P.filter(p => p.edgeOut).length / P.length).toBeGreaterThan(.93)
  })
  test('trips keep to the main roads: far less of them on small streets than the random walk', () => {
    const mean = P => P.reduce((a, p) => a + smallShare(p), 0) / P.length
    const walk = mean(tours({}, 200)), trips = mean(tours({ trips: true, weight: small }, 200))
    expect(trips).toBeLessThan(walk * .6)
  })
  test('a trip takes the cheapest way by the weights: a dear street is driven round wherever there is a way round', () => {
    // a trip across town, then the same trip with each street it used (not where it starts or ends) made dear: it
    // still gets there, and leaves the street out where the trip gets there with that street closed. (Nearly always:
    // with the only way on from a junction closed, a car turns round on the road there, which a trip never plans)
    const T = (w, closed = new Set()) => traffic(L.net, closed, L.map.parks, () => new Map(), [], { trips: true, weight: w })
    // (over the first few such trips: one alone may have only a handful of streets, one of them such a turn)
    let can = 0, round = 0
    for (const P of tours({ trips: true }, 200).filter(p => p.trip === 'node' && p.reached && new Set(p.rid).size >= 6).slice(0, 4)) {
      const [id, s, dir] = [P.rid[0], P.startS, P.startDir], goal = P.tripTo
      const again = T(() => 1).from(id, s, dir, rng(1), goal)
      expect(again.reached).toBe(true)
      const mid = [...new Set(again.rid)].filter(x => R[x] && x !== id && !goal.m.some(m => m.id === x))
      for (const x of mid) {
        const Q = T(y => y === x ? 1e4 : 1).from(id, s, dir, rng(1), goal)
        expect(Q.reached).toBe(true)
        if (T(() => 1, new Set([x])).from(id, s, dir, rng(1), goal)?.reached) { can++; if (!Q.rid.includes(x)) round++ }
      }
    }
    expect(can).toBeGreaterThan(2)
    expect(round / can).toBeGreaterThan(.75)
  })
  test('the same seed gives the same trips', () => {
    const a = tours({ trips: true }, 40, 9).map(p => [p.trip, p.len.toFixed(2)]), b = tours({ trips: true }, 40, 9).map(p => [p.trip, p.len.toFixed(2)])
    expect(a).toEqual(b)
  })
})
