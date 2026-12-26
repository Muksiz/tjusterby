// The ways in to car parks through a street's kerb (src/world/gateways.js, roadgraph.js addWays): short roads only the cars'
// network has, never drawn, which the cars take to park and the trucks' planner leaves alone. On a small network of its own.
import { beforeAll, describe, expect, test } from 'bun:test'
import { gateWays } from '../src/world/gateways.js'
import { streetNet } from '../src/world/roadgraph.js'
import { nameNodes } from '../src/devtools/debuglog.js'
import { traffic } from '../src/world/traffic.js'
import { planner } from '../src/world/ways.js'
import { rng } from '../src/world/geo.js'

// a street along x from edge to edge of the board, 3 up, with a side street off it to the south; the lot lies north of it,
// its front 8 from the street's middle, its frame turned round so that +z of it looks at the street
const EAST = 3180
const seg = (id, street, a, b, pts) => ({ id, street, type: 'vag', a, b, pts })
const fresh = () => ({
  board: 'main',
  nodes: { w: { id: 'w', x: -226, z: 500, y: 3, kind: 'edge' }, m: { id: 'm', x: 600, z: 500, y: 3 }, e: { id: 'e', x: EAST, z: 500, y: 3, kind: 'edge' }, s: { id: 's', x: 600, z: 900, y: 3 } },
  segs: {
    a: seg('a', 'Storgatan', 'w', 'm', [[-226, 500, 3], [200, 500, 3], [600, 500, 3]]),
    b: seg('b', 'Storgatan', 'm', 'e', [[600, 500, 3], [1200, 500, 3], [EAST, 500, 3]]),
    c: seg('c', 'Sidogatan', 'm', 's', [[600, 500, 3], [600, 700, 3], [600, 900, 3]]),
  },
})
const at = (x, z) => [300 + x, 482 + z] // (frame: +z towards the street, the front at z 10)
const plan = k => ({ inn: [[k * 3, 0, 0, -1]], back: [[k * 3 - 3, 5, 1, 0]], out: [] })
const lot = { name: 'P', free: [0, 1, 2], T: [5, 5], at, plan }, gate = { id: 'P-infart', lots: [lot], at, gate: [4, 10], inside: 2, y: 3.4, lane: 1.4 }

describe('a way in through the kerb', () => {
  let N, net, ways, before
  beforeAll(() => {
    N = fresh(); before = streetNet(N); net = streetNet(N)
    ways = gateWays(net, [gate]); net.addWays(ways)
  })

  test("runs from the street's middle straight in to the lot, up to its height", () => {
    const [w] = ways
    expect(w.line[0][0]).toBeCloseTo(304, 5); expect(w.line[0][1]).toBeCloseTo(500, 5)
    expect(w.line.at(-1)[1]).toBeCloseTo(490, 5); expect(w.line.at(-1).y).toBe(3.4); expect(w.line[0].y).toBeCloseTo(3, 5)
  })
  test('is a junction on the street for the cars, and no street that is drawn', () => {
    const r = net.graph.roads['P-infart'], node = r.stops[0].node
    expect(r.ends).toEqual(['node', 'dead'])
    expect(node.m.find(m => m.id !== 'P-infart').end).toBe(null)
    expect(net.roads.map(q => q.id)).toEqual(before.roads.map(q => q.id))
    // (asked for twice it is still there once)
    net.addWays(ways); expect(net.graph.nodes.filter(n => n.way).length).toBe(1)
  })
  test('is on a network made again from the map, as after the player has built a road', () => {
    const M = fresh(); M.ways = ways
    expect(streetNet(M).graph.roads['P-infart'].len).toBeCloseTo(net.graph.roads['P-infart'].len, 5)
  })
  test('no street before the gate: no way in', () => expect(gateWays(net, [{ ...gate, at: (x, z) => [300 + x, 100 + z] }])).toEqual([]))

  test('a car turns in, stops in its bay and drives off again', () => {
    const park = { ...lot, road: 'P-infart' }, T = traffic(net, new Set(), [park])
    const P = T.toLot(park, 2, 7, rng(3)), [x, , z] = P.at(P.park.s)
    expect(P.park.T).toBe(7); expect(x).toBeCloseTo(306, 1); expect(z).toBeCloseTo(482, 1)
    expect(P.edgeIn && P.edgeOut).toBe(true)
    // (off the street only through the gate)
    for (let i = 0; i < P.n; i++) if (P.z[i] < 496 && P.z[i] > 491) expect(Math.abs(P.x[i] - 304)).toBeLessThan(2.5)
  })
  test("the trucks' ways are the same as without it, planned after it or before", () => {
    const go = (n, P = planner(n.graph)) => P.way(P.snap(0, 500), P.snap(600, 800)).map(l => l.id ?? 'ring')
    expect(go(net)).toEqual(go(before))
    expect(planner(net.graph).snap(...at(4, 9)).id).toBe('Storgatan')
  })
  test("shifts no other junction's id", () => {
    const ids = n => nameNodes(n.graph.nodes).filter(q => !q.node.way).map(q => q.id + q.name)
    expect(ids(net)).toEqual(ids(before))
  })
})
