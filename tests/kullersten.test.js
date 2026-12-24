// Kullerstensgata (roadgraph.js TYPES.sten): a cobbled road type, built, rebuilt, saved and driven on like the others.
import { test, expect, describe, afterAll } from 'bun:test'
import { readFileSync } from 'fs'
import { TYPES, TYPE_ORDER, cloneNet, streetNet, applyAction, replay, readActions, RoadError } from '../src/world/roadgraph.js'
import { roadEnv } from '../src/world/roadtool.js'
import { traffic } from '../src/world/traffic.js'
import { mainMap, buildMain, openGround, restoreMap } from '../scripts/lib/mainmap.js'

afterAll(restoreMap)
const M = mainMap(), L = M.L
const env = roadEnv(L)
const fresh = () => cloneNet(L.net.N)
const at = (N, sid) => { const P = N.segs[sid].pts; return P[Math.floor(P.length / 2)].slice(0, 2) }
const tryAct = (N, act) => { try { return applyAction(N, act, env) } catch (e) { if (e instanceof RoadError) return { error: e.message }; throw e } }
// open ground, and the middle of a road across it (a junction there)
const A = openGround(M), MID = [(A[0][0] + A[1][0]) / 2, (A[0][1] + A[1][1]) / 2]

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
    const html = readFileSync(new URL('../map.html', import.meta.url), 'utf8')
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
    const N = fresh(), r6 = Object.values(N.segs).find(s => s.type === 'vag' && s.pts.length > 10)
    expect(applyAction(N, { op: 'upgrade', at: at(N, r6.id), type: 'sten' }, env).changed).toEqual([r6.id])
    expect(N.segs[r6.id].type).toBe('sten')
    expect(tryAct(N, { op: 'upgrade', at: at(N, r6.id), type: 'sten' }).error).toBe('Vägen är redan en kullerstensgata.')
    applyAction(N, { op: 'upgrade', at: at(N, r6.id), type: 'vag' }, env)
    expect(N.segs[r6.id].type).toBe('vag')
    const c = applyAction(N, { op: 'build', type: 'sten', a: A[0], b: A[1] }, env)
    const d = applyAction(N, { op: 'build', type: 'vag', a: MID, b: [MID[0] + 20, MID[1] - 40] }, env)
    const node = Object.values(N.nodes).find(n => Math.hypot(n.x - MID[0], n.z - MID[1]) < 2)
    expect(node).toBeDefined()
    const types = Object.values(N.segs).filter(s => s.a === node.id || s.b === node.id).map(s => s.type).sort()
    expect(types).toEqual(['sten', 'sten', 'vag'])
    expect(d.segs.length).toBeGreaterThan(0)
    expect(c.street).toBeTruthy()
  })
  test('is saved and replayed, and a map built with it carves the ground and has traffic on it', () => {
    const acts = [{ op: 'build', type: 'sten', a: A[0], b: A[1] }]
    expect(readActions(acts)).toEqual(acts)
    const M2 = fresh(), r = replay(M2, acts, env)
    expect(r.skipped.length).toBe(0)
    const L2 = buildMain({ actions: acts }).L
    const v = L2.roads.find(q => !L.roads.some(r => r.id === q.id))
    expect(v.w).toBe(TYPES.sten.w)
    expect(L2.roadD(...MID)).toBeLessThan(1)
    expect(traffic(L2.net).from(v.id, 10, 1, () => .5)).toBeTruthy()
  })
})
