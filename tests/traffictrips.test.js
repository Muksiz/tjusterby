// Headless tests for the road cars' trips (src/world/traffic.js, trips): a car given a goal drives to it, the cheapest
// way by the streets' weights, instead of wandering. Run with `bun test`.
import { describe, expect, test } from 'bun:test'
import { MAIN, buildLand } from '../src/world/land.js'
import { traffic, TRIP_EDGE } from '../src/world/traffic.js'
import { SMALL_COST } from '../src/world/ways.js'
import { rng } from '../src/world/geo.js'

const L = buildLand(MAIN), R = L.net.graph.roads
const tours = (opts, n = 300, seed = 3) => {
  const T = traffic(L.net, new Set(), L.map.parks, () => new Map(), [], opts), r = rng(seed), out = []
  for (let i = 0; i < n; i++) { const P = T.anywhere('road', r); if (P) out.push(P) }
  return out
}
const uses = (P, id) => P.rid.includes(id)

describe('trips', () => {
  test('without trips a tour has no goal (the random walk, as before)', () => {
    for (const P of tours({}, 60)) { expect(P.trip).toBeNull(); expect(P.tripTo).toBeNull() }
  })
  test('every tour gets a goal: off the board, a car park or a junction, about as often as set', () => {
    const P = tours({ trips: true }, 400), n = k => P.filter(p => p.trip === k).length
    expect(n('node') + n('edge') + n('lot')).toBe(P.length)
    expect(n('edge') / P.length).toBeGreaterThan(TRIP_EDGE - .1)
    expect(n('edge') / P.length).toBeLessThan(TRIP_EDGE + .1)
    expect(n('node')).toBeGreaterThan(P.length / 3)
  })
  test('a trip to a junction drives through it', () => {
    // (not one that set off heading straight off the board, with no junction on the way to turn at)
    const P = tours({ trips: true }, 300).filter(p => p.trip === 'node' && p.nodes.length)
    expect(P.length).toBeGreaterThan(50)
    const reached = P.filter(p => p.reached && p.nodes.some(n => n.node === p.tripTo)).length
    expect(reached / P.length).toBeGreaterThan(.95)
  })
  test('a trip off the board ends at its edge', () => {
    const P = tours({ trips: true }, 300).filter(p => p.trip === 'edge')
    expect(P.length).toBeGreaterThan(30)
    expect(P.filter(p => p.edgeOut).length / P.length).toBeGreaterThan(.95)
  })
  test('a trip takes the cheapest way by the streets\' weights', () => {
    // from r6 into the roundabout, bound for the junction of r0 and r1: straight down r1 (252), or by r9 and r0 (322)
    const G = L.net.graph, goal = G.nodes.find(n => n.m.some(m => m.id === 'r1' && m.end === 0) && n.m.some(m => m.id === 'r0'))
    const go = weight => traffic(L.net, new Set(), L.map.parks, () => new Map(), [], { trips: true, weight }).from('r6', 150, -1, rng(1), goal)
    const plain = go(() => 1), dear = go(id => id === 'r1' ? SMALL_COST : 1)
    expect(plain.reached && dear.reached).toBe(true)
    expect(uses(plain, 'r1')).toBe(true)
    expect(uses(dear, 'r1')).toBe(false)
    expect(uses(dear, 'r9')).toBe(true)
  })
  test('a trip set off the wrong way turns round at a dead end to get there', () => {
    // on r3 heading for r16 (its other way runs off the board), bound for a junction by the roundabout: r16 only leads
    // to dead ends, so it turns round in one and comes back, rather than giving up its goal
    const G = L.net.graph, goal = G.nodes.find(n => n.m.some(m => m.id === 'r13') && n.m.some(m => m.id === 'r14'))
    const P = traffic(L.net, new Set(), L.map.parks, () => new Map(), [], { trips: true }).from('r3', 700, -1, rng(1), goal)
    expect(P.reached).toBe(true)
    expect(uses(P, 'r16')).toBe(true)
  })
  test('the same seed gives the same trips', () => {
    const a = tours({ trips: true }, 50, 9).map(p => [p.trip, p.len.toFixed(2)]), b = tours({ trips: true }, 50, 9).map(p => [p.trip, p.len.toFixed(2)])
    expect(a).toEqual(b)
  })
})
