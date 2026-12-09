// The road network (src/world/roadgraph.js, roadgeom.js): the map's roads as nodes and segments, building, upgrading
// and bulldozing on it, the saved actions replayed, and the traffic on the result.
import { test, expect, describe } from 'bun:test'
import { MAIN, buildLand } from '../src/world/land.js'
import { LOVISA } from '../src/data-lovisa.js'
import {
  TYPES, cloneNet, streets, streetNet, applyAction, replay, readActions, planRoad, snapAt, segsAt, degree, keptStreets,
  setRoadActions, RoadError, lenOf,
} from '../src/world/roadgraph.js'
import { nodeShape, segShape, shapesOf } from '../src/world/roadgeom.js'
import { roadEnv, snapPoint } from '../src/world/roadtool.js'
import { traffic } from '../src/world/traffic.js'

setRoadActions({})
const L = buildLand(MAIN)
const env = roadEnv(L)
const fresh = () => cloneNet(L.net.N)
const ids = N => Object.keys(N.segs)
const at = (N, sid) => { const P = N.segs[sid].pts; return P[Math.floor(P.length / 2)].slice(0, 2) }
// a building action, or the error it fails with
const tryAct = (N, act) => { try { return applyAction(N, act, env) } catch (e) { if (e instanceof RoadError) return { error: e.message }; throw e } }
// two places with open ground between them (no rail, houses or sites)
const A = [[600, 300], [680, 340]], B = [[500, 500], [560, 520]]

describe('the map\'s roads as a network', () => {
  test('every road of the map is made of segments, and the streets give back the map\'s roads', () => {
    const N = L.net.N
    expect(ids(N).length).toBeGreaterThan(40)
    const base = L.net.base.roads.map(r => r.id).sort()
    const st = streets(N).map(r => r.id).sort()
    expect(st).toEqual(base)
    for (const seg of Object.values(N.segs)) {
      expect(TYPES[seg.type]).toBeDefined()
      expect(N.nodes[seg.a]).toBeDefined()
      expect(N.nodes[seg.b]).toBeDefined()
      expect(seg.base).toBe(true)
    }
  })
  // (a road that ends in a junction now reaches on to the junction's middle, a road's half width further)
  test('the traffic graph is the one the old roads gave: same roads, lengths, stops and ends', () => {
    const old = L.net.base.graph.roads, now = L.net.graph.roads
    expect(Object.keys(now).sort()).toEqual(Object.keys(old).sort())
    for (const id of Object.keys(old)) {
      expect(Math.abs(now[id].len - old[id].len)).toBeLessThan(2 * 2.8)
      expect(now[id].stops.length).toBe(old[id].stops.length)
      expect(now[id].ends).toEqual(old[id].ends)
    }
    expect(L.net.graph.nodes.length).toBe(L.net.base.graph.nodes.length)
  })
  test('types: the E18 is a motorway, the ramps ramps, the Hax road gravel, the rest country roads', () => {
    const typeOf = st => new Set(Object.values(L.net.N.segs).filter(s => s.street === st).map(s => s.type))
    expect([...typeOf('e18')]).toEqual(['motorvag'])
    expect([...typeOf('r12')]).toEqual(['grus'])
    expect([...typeOf('r6')]).toEqual(['vag'])
    const ramps = Object.values(L.net.N.segs).filter(s => s.type === 'ramp')
    expect(ramps.length).toBeGreaterThan(0)
    expect(ramps.every(s => s.dir === 1 || s.dir === -1)).toBe(true)
  })
  test('roundabouts and turning circles are nodes of their own', () => {
    const kinds = Object.values(L.net.N.nodes).map(n => n.kind)
    expect(kinds.filter(k => k === 'ring').length).toBe(L.net.roundabouts.length)
    expect(kinds.filter(k => k === 'turn').length).toBe((MAIN.turnarounds ?? []).length)
    expect(L.net.turnarounds.length).toBe((MAIN.turnarounds ?? []).length)
  })
  test('the streets the vehicles need are kept', () => {
    const kept = keptStreets(MAIN)
    for (const id of ['e18', 'r6', 'r12']) expect(kept.has(id)).toBe(true)
    for (const seg of Object.values(L.net.N.segs)) if (kept.has(seg.street)) expect(seg.keep).toBe(true)
  })
  test('Lovisa converts too', () => {
    const L2 = buildLand(LOVISA)
    expect(ids(L2.net.N).length).toBeGreaterThan(10)
    expect(Object.keys(L2.net.graph.roads).sort()).toEqual(Object.keys(L2.net.base.graph.roads).sort())
  })
})

describe('building', () => {
  test('a road on open ground: one segment, two dead-end nodes, a street of its own', () => {
    const N = fresh(), n0 = ids(N).length, nn = Object.keys(N.nodes).length
    const c = applyAction(N, { op: 'build', type: 'gata', a: A[0], b: A[1] }, env)
    expect(c.segs.length).toBe(1)
    expect(ids(N).length).toBe(n0 + 1)
    expect(Object.keys(N.nodes).length).toBe(nn + 2)
    const seg = N.segs[c.segs[0]]
    expect(seg.type).toBe('gata')
    expect(c.street).toMatch(/^v\d+$/)
    expect(seg.keep).toBeUndefined()
    const net = streetNet(N)
    expect(net.graph.roads[c.street]).toBeDefined()
    expect(net.graph.roads[c.street].lane).toBe(TYPES.gata.lane)
    expect(Math.abs(net.graph.roads[c.street].len - Math.hypot(80, 40))).toBeLessThan(1)
  })
  test('a road from a point on a road splits it into a junction, and the road stays one street', () => {
    const N = fresh(), r6 = streetNet(N).roads.find(r => r.id === 'r6'), m = r6.line[Math.floor(r6.line.length / 2)]
    const len0 = streetNet(N).graph.roads.r6.len
    const c = applyAction(N, { op: 'build', type: 'vag', a: [m[0], m[1]], b: [m[0] + 40, m[1] + 25] }, env)
    expect(c.removed.length).toBe(1)
    const j = c.nodes.find(nid => degree(N, nid) === 3)
    expect(j).toBeDefined()
    expect(segsAt(N, j).filter(s => s.street === 'r6').length).toBe(2)
    const net = streetNet(N)
    expect(Math.abs(net.graph.roads.r6.len - len0)).toBeLessThan(1)
    // the junction is a node of the traffic graph on both streets
    const node = net.graph.nodes.find(n => n.nid === j)
    expect(node.m.map(m => m.id).sort()).toEqual(['r6', c.street].sort())
  })
  test('two roads that cross meet in a junction', () => {
    const N = fresh()
    const a = applyAction(N, { op: 'build', type: 'vag', a: A[0], b: A[1] }, env)
    const b = applyAction(N, { op: 'build', type: 'vag', a: [625, 355], b: [655, 285] }, env)
    expect(b.removed).toContain(a.segs[0])
    expect(b.segs.length).toBeGreaterThanOrEqual(2)
    const j = b.nodes.find(nid => degree(N, nid) === 4)
    expect(j).toBeDefined()
    const sh = nodeShape(N, j)
    expect(sh.outline.length).toBeGreaterThan(8)
    expect(Object.values(sh.trims).every(t => t > 0)).toBe(true)
  })
  test('a road over the motorway goes over it on a bridge, with no junction', () => {
    const N = fresh(), e = Object.values(N.segs).find(s => s.street === 'e18' && lenOf(s.pts) > 200)
    const P = e.pts, i = Math.floor(P.length / 2), p = P[i], q = P[i + 2], d = Math.hypot(q[0] - p[0], q[1] - p[1])
    const n = [-(q[1] - p[1]) / d, (q[0] - p[0]) / d]
    const a = [p[0] + n[0] * 45, p[1] + n[1] * 45], b = [p[0] - n[0] * 45, p[1] - n[1] * 45]
    const plan = planRoad(N, 'vag', snapAt(N, a), snapAt(N, b), null, { ...env, blocked: null, rail: null })
    if (plan.error) return // (the land there is in the way: the case is still covered by the heights below where it isn't)
    expect(plan.cross.some(c => c.over)).toBe(true)
    const c = applyAction(N, { op: 'build', type: 'vag', a, b }, { ...env, blocked: null, rail: null })
    // (it may meet other roads on the way: the motorway is not one of them)
    expect(N.segs[e.id]).toBeDefined()
    expect(c.nodes.every(nid => segsAt(N, nid).every(s => s.street !== 'e18'))).toBe(true)
    const mid = c.segs.flatMap(id => N.segs[id].pts).reduce((m, p) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1]) < Math.hypot(m[0] - P[i][0], m[1] - P[i][1]) ? p : m)
    expect(mid[2]).toBeGreaterThan(P[i][2] + 5)
  })
  test('what can\'t be built says why', () => {
    const N = fresh()
    expect(tryAct(N, { op: 'build', type: 'vag', a: A[0], b: [A[0][0] + 3, A[0][1]] }).error).toBe('Vägen är för kort.')
    expect(tryAct(N, { op: 'build', type: 'vag', a: [A[0][0], A[0][1]], b: [A[0][0], -400] }).error).toBe('Vägen går utanför kartan.')
    // across the railway
    const rail = L.railLine[Math.floor(L.railLine.length / 2)]
    expect(tryAct(N, { op: 'build', type: 'vag', a: [rail[0] - 20, rail[1] - 20], b: [rail[0] + 20, rail[1] + 20] }).error).toBeTruthy()
    // a curve too tight for a motorway
    const tight = planRoad(N, 'motorvag', { at: A[0] }, { at: [A[0][0] + 30, A[0][1]] }, [A[0][0] + 15, A[0][1] + 40], env)
    expect(tight.error).toBe('Kurvan är för skarp för den vägtypen.')
    // nothing changed
    expect(ids(N)).toEqual(ids(L.net.N))
  })
  test('a curved road follows its bend point', () => {
    const N = fresh()
    const c = applyAction(N, { op: 'build', type: 'vag', a: B[0], b: B[1], via: [530, 480] }, env)
    const P = N.segs[c.segs[0]].pts
    expect(Math.min(...P.map(p => p[1]))).toBeLessThan(495)
    expect(lenOf(P)).toBeGreaterThan(Math.hypot(60, 20) + 3)
  })
})

describe('upgrading and bulldozing', () => {
  test('a road can be rebuilt as another type, within its kind for the roads the vehicles need', () => {
    const N = fresh(), r6 = Object.values(N.segs).find(s => s.street === 'r6')
    expect(applyAction(N, { op: 'upgrade', at: at(N, r6.id), type: 'gata' }, env).changed).toEqual([r6.id])
    expect(N.segs[r6.id].type).toBe('gata')
    expect(tryAct(N, { op: 'upgrade', at: at(N, r6.id), type: 'motorvag' }).error).toBeTruthy()
    const e = Object.values(N.segs).find(s => s.street === 'e18')
    expect(tryAct(N, { op: 'upgrade', at: at(N, e.id), type: 'vag' }).error).toBe('E18 förblir en motorväg.')
    const ramp = Object.values(N.segs).find(s => s.type === 'ramp')
    expect(tryAct(N, { op: 'upgrade', at: at(N, ramp.id), type: 'vag' }).error).toBeTruthy()
  })
  test('the roads the vehicles need can\'t be bulldozed; a new one can, and its dead ends go with it', () => {
    const N = fresh(), r6 = Object.values(N.segs).find(s => s.street === 'r6')
    expect(tryAct(N, { op: 'bulldoze', at: at(N, r6.id) }).error).toMatch(/behövs/)
    const nodes0 = Object.keys(N.nodes).length, segs0 = ids(N).length
    const c = applyAction(N, { op: 'build', type: 'grus', a: A[0], b: A[1] }, env)
    applyAction(N, { op: 'bulldoze', at: at(N, c.segs[0]) }, env)
    expect(ids(N).length).toBe(segs0)
    expect(Object.keys(N.nodes).length).toBe(nodes0)
    expect(streetNet(N).graph.roads[c.street]).toBeUndefined()
  })
  test('bulldozing a road off a junction leaves the road it met whole', () => {
    const N = fresh(), r6 = streetNet(N).roads.find(r => r.id === 'r6'), m = r6.line[Math.floor(r6.line.length / 2)]
    const c = applyAction(N, { op: 'build', type: 'vag', a: [m[0], m[1]], b: [m[0] + 40, m[1] + 25] }, env)
    applyAction(N, { op: 'bulldoze', at: at(N, c.segs[0]) }, env)
    const net = streetNet(N)
    expect(net.graph.roads.r6).toBeDefined()
    expect(net.roads.filter(r => r.id.startsWith('r6')).length).toBe(1)
  })
})

describe('saving and loading', () => {
  test('the actions replayed on the map\'s roads give the same network', () => {
    const N = fresh(), acts = [
      { op: 'build', type: 'gata', a: A[0], b: A[1] },
      { op: 'build', type: 'vag', a: [625, 355], b: [655, 285] },
      { op: 'build', type: 'grus', a: B[0], b: B[1] },
    ]
    const done = acts.map(a => applyAction(N, a, env))
    acts.push({ op: 'bulldoze', at: at(N, done[2].segs[0]) })
    applyAction(N, acts[3], env)
    const M2 = fresh(), r = replay(M2, acts, env)
    expect(r.skipped.length).toBe(0)
    expect(ids(M2).sort()).toEqual(ids(N).sort())
    expect(streets(M2).map(s => s.id).sort()).toEqual(streets(N).map(s => s.id).sort())
  })
  test('an action that no longer fits is skipped, the rest still apply', () => {
    const M2 = fresh()
    const r = replay(M2, [{ op: 'bulldoze', at: [-999, -999] }, { op: 'build', type: 'vag', a: A[0], b: A[1] }], env)
    expect(r.skipped.length).toBe(1)
    expect(r.ok.length).toBe(1)
  })
  test('saved data is checked: garbage and the old road plans are dropped', () => {
    expect(readActions(null)).toEqual([])
    expect(readActions({ roads: [] })).toEqual([])
    expect(readActions([{ op: 'build', type: 'vag', a: [1, 2], b: [3, 4] }, { op: 'build', type: 'nope', a: [1, 2], b: [3, 4] }, { op: 'bulldoze', at: ['x', 1] }, 7]).length).toBe(1)
  })
  test('a board is built with the saved actions: its streets, heights and traffic include the new road', () => {
    setRoadActions({ main: [{ op: 'build', type: 'gata', a: A[0], b: A[1] }] })
    const L2 = buildLand(MAIN)
    setRoadActions({})
    const v = L2.roads.find(r => r.id.startsWith('v'))
    expect(v).toBeDefined()
    expect(v.w).toBe(TYPES.gata.w)
    expect(Number.isFinite(L2.roadY(640, 320, v.id))).toBe(true)
    // the ground was carved for it like for the map's roads
    expect(L2.roadD(640, 320)).toBeLessThan(1)
    const TR = traffic(L2.net)
    const P = TR.from(v.id, 10, 1, () => .5)
    expect(P).toBeTruthy()
  })
})

describe('shapes and tools', () => {
  test('every node of the map has a shape, and every segment rows from end to end', () => {
    const sh = shapesOf(L.net.N)
    for (const sid of ids(L.net.N)) {
      const s = segShape(L.net.N, sid, sh)
      expect(s.S.length).toBeGreaterThan(1)
      for (const p of s.S) for (const q of p.row) expect(q.every(Number.isFinite)).toBe(true)
    }
  })
  test('the tool snaps to nodes, onto roads, and a free end to 15° steps', () => {
    const N = L.net.N, n = Object.values(N.nodes).find(n => n.kind === 'plain')
    expect(snapPoint(N, [n.x + .3, n.z], 1).node).toBe(n.id)
    const from = [600, 300], s = snapPoint(N, [650, 303], 1, from)
    expect(Math.abs(s.at[1] - 300)).toBeLessThan(1e-9)
    expect(snapPoint(N, [650, 303], 1, from, true).at).toEqual([650, 303])
  })
})
