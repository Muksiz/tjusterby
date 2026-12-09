// Kullerstensgata (roadgraph.js TYPES.sten): a cobbled road type, built, rebuilt, saved and driven on like the others.
import { test, expect, describe } from 'bun:test'
import { readFileSync } from 'fs'
import { MAIN, buildLand } from '../src/world/land.js'
import { TYPES, TYPE_ORDER, cloneNet, streetNet, applyAction, replay, readActions, setRoadActions, RoadError } from '../src/world/roadgraph.js'
import { roadEnv } from '../src/world/roadtool.js'
import { traffic } from '../src/world/traffic.js'

setRoadActions({})
const L = buildLand(MAIN)
const env = roadEnv(L)
const fresh = () => cloneNet(L.net.N)
const at = (N, sid) => { const P = N.segs[sid].pts; return P[Math.floor(P.length / 2)].slice(0, 2) }
const tryAct = (N, act) => { try { return applyAction(N, act, env) } catch (e) { if (e instanceof RoadError) return { error: e.message }; throw e } }
// open ground (as in roadnet.test.js)
const A = [[600, 300], [680, 340]]

describe('the cobblestone type', () => {
  test('is a road of its own: paved, between a gravel road and a country road in width, in the type order', () => {
    const T = TYPES.sten
    expect(T.name).toBe('Kullerstensgata')
    expect(T.kind).toBe('road')
    expect(T.w).toBeGreaterThan(TYPES.grus.w)
    expect(T.w).toBeLessThan(TYPES.gata.w)
    expect(T.lane).toBeLessThan(T.w / 2)
    expect(TYPE_ORDER.indexOf('sten')).toBe(TYPE_ORDER.indexOf('grus') + 1)
  })
  test('every road type has a button in the road tools', () => {
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
    for (const t of TYPE_ORDER) expect(html).toContain(`data-type="${t}"`)
  })
  test('can be built on open ground, and the traffic drives it in its lanes', () => {
    const N = fresh(), c = applyAction(N, { op: 'build', type: 'sten', a: A[0], b: A[1] }, env)
    expect(N.segs[c.segs[0]].type).toBe('sten')
    const net = streetNet(N)
    expect(net.graph.roads[c.street].lane).toBe(TYPES.sten.lane)
    expect(net.roads.find(r => r.id === c.street).w).toBe(TYPES.sten.w)
  })
  test('a road can be rebuilt as cobblestones and back, and a cobbled road joins a country road in a junction', () => {
    const N = fresh(), r6 = Object.values(N.segs).find(s => s.street === 'r6')
    expect(applyAction(N, { op: 'upgrade', at: at(N, r6.id), type: 'sten' }, env).changed).toEqual([r6.id])
    expect(N.segs[r6.id].type).toBe('sten')
    expect(tryAct(N, { op: 'upgrade', at: at(N, r6.id), type: 'sten' }).error).toBe('Vägen är redan en kullerstensgata.')
    applyAction(N, { op: 'upgrade', at: at(N, r6.id), type: 'vag' }, env)
    expect(N.segs[r6.id].type).toBe('vag')
    const c = applyAction(N, { op: 'build', type: 'sten', a: A[0], b: A[1] }, env)
    const d = applyAction(N, { op: 'build', type: 'vag', a: [640, 320], b: [660, 280] }, env)
    const node = Object.values(N.nodes).find(n => Math.hypot(n.x - 640, n.z - 320) < 2)
    expect(node).toBeDefined()
    const types = Object.values(N.segs).filter(s => s.a === node.id || s.b === node.id).map(s => s.type).sort()
    expect(types).toEqual(['sten', 'sten', 'vag'])
    expect(d.segs.length).toBeGreaterThan(0)
    expect(c.street).toBeTruthy()
  })
  test('is saved and replayed, and a board built with it carves the ground and has traffic on it', () => {
    const acts = [{ op: 'build', type: 'sten', a: A[0], b: A[1] }]
    expect(readActions(acts)).toEqual(acts)
    const M2 = fresh(), r = replay(M2, acts, env)
    expect(r.skipped.length).toBe(0)
    setRoadActions({ main: acts })
    const L2 = buildLand(MAIN)
    setRoadActions({})
    const v = L2.roads.find(q => q.id.startsWith('v'))
    expect(v.w).toBe(TYPES.sten.w)
    expect(L2.roadD(640, 320)).toBeLessThan(1)
    expect(traffic(L2.net).from(v.id, 10, 1, () => .5)).toBeTruthy()
  })
})
