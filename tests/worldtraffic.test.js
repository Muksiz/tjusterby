// The map's traffic (issue #141): which junctions get traffic lights, and the network written for the main
// board giving some.
import { test, expect, describe } from 'bun:test'
import { readFileSync, existsSync } from 'node:fs'
import { pickLights, RANK } from '../src/world/junctions.js'

// a made-up network: streets as { id, kind, segs }, each seg with its class; junction nodes with their members
const roads = [
  { id: 'Big', kind: 'road', segs: ['a'] }, { id: 'Mid', kind: 'road', segs: ['b'] }, { id: 'Small', kind: 'road', segs: ['c'] },
  { id: 'Side', kind: 'road', segs: ['d'] }, { id: 'E18', kind: 'e18', segs: ['e'] }, { id: 'Mid2', kind: 'road', segs: ['f', 'g'] },
]
const N = { segs: { a: { cls: 'primary' }, b: { cls: 'secondary' }, c: { cls: 'tertiary' }, d: { cls: 'residential' }, e: { cls: 'motorway' }, f: { cls: 'residential' }, g: { cls: 'secondary' } } }
const node = (p, ...m) => ({ p, m: m.map(([id, end]) => ({ id, end })) })
describe('traffic lights', () => {
  test('where two big streets cross, the bigger runs through', () => {
    const G = { nodes: [node([0, 0], ['Big', null], ['Mid', null])] }
    expect(pickLights(G, N, roads)).toEqual([['Big', 'Mid']])
  })
  test('a street takes the class of its biggest piece', () => {
    const G = { nodes: [node([0, 0], ['Mid2', null], ['Small', 0])] }
    expect(pickLights(G, N, roads)).toEqual([['Mid2', 'Small']])
  })
  test('none where a small street meets a small one, at a bend, a roundabout or by the motorway', () => {
    const G = { nodes: [
      node([0, 0], ['Small', null], ['Side', 0]),
      node([500, 0], ['Big', 1], ['Mid', 0]),
      { ...node([1000, 0], ['Big', null], ['Mid', null]), ring: { ro: 10 } },
      node([1500, 0], ['Big', null], ['E18', null]),
      node([2000, 0], ['Big', null], ['Side', 0]),
    ] }
    expect(pickLights(G, N, roads)).toEqual([])
  })
  test('the biggest junctions first, kept apart, each pair once, at most max', () => {
    const G = { nodes: [
      node([0, 0], ['Mid', null], ['Small', 0]),
      node([50, 0], ['Big', null], ['Mid', null]),
      node([400, 0], ['Big', null], ['Small', null]),
      node([800, 0], ['Big', null], ['Small', 1]),
      node([1200, 0], ['Mid2', null], ['Small', null]),
    ] }
    // (Big and Mid win; Mid and Small are too close to it; Big and Small meet twice, so only the first can be lit)
    expect(pickLights(G, N, roads)).toEqual([['Big', 'Mid'], ['Big', 'Small'], ['Mid2', 'Small']])
    expect(pickLights(G, N, roads, { max: 1 })).toEqual([['Big', 'Mid']])
  })
  test('none at a junction on the unlit list, though it would qualify', () => {
    const G = { nodes: [node([0, 0], ['Big', null], ['Mid', null])] }
    expect(pickLights(G, N, roads, { unlit: [[1, 1]] })).toEqual([])
    expect(pickLights(G, N, roads, { unlit: [[50, 0]] })).toEqual([['Big', 'Mid']])
  })
  test('the classes ranked', () => {
    expect(RANK.primary).toBeGreaterThan(RANK.secondary); expect(RANK.secondary).toBeGreaterThan(RANK.tertiary)
  })
})

const ROADS = 'public/map/main/roads.json'
describe.if(existsSync(ROADS))('the main board', () => {
  test('a handful of junctions get lights, on streets the network has', async () => {
    const { streetNet, streets } = await import('../src/world/roadgraph.js')
    const N = JSON.parse(readFileSync(ROADS, 'utf8')), list = streets(N), net = streetNet(N, list)
    const lights = pickLights(net.graph, N, net.roads ?? list)
    expect(lights.length).toBeGreaterThanOrEqual(5)
    const ids = new Set(list.map(r => r.id))
    for (const [a, b] of lights) { expect(ids.has(a)).toBe(true); expect(ids.has(b)).toBe(true) }
  })
  test('K107, Helsingforsvägen by the short road v1, has none', async () => {
    const { streetNet, streets } = await import('../src/world/roadgraph.js')
    const N = JSON.parse(readFileSync(ROADS, 'utf8')), list = streets(N), net = streetNet(N, list)
    const lit = pickLights(net.graph, N, net.roads ?? list).map(([a, b]) => net.graph.nodes.find(n => !n.ring && n.m.some(m => m.id === a) && n.m.some(m => m.id === b)))
    expect(lit.some(n => Math.hypot(n.p[0] - 1098, n.p[1] - 659) < 4)).toBe(false)
  })
})
