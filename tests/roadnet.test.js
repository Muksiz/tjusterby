// The road network (src/world/roadgraph.js, roadgeom.js) on the main map: its roads as nodes and segments, building,
// upgrading and bulldozing on it, the saved actions replayed, and the traffic on the result.
import { test, expect, describe, afterAll } from 'bun:test'
import {
  TYPES, cloneNet, streets, streetNet, applyAction, replay, readActions, planRoad, snapAt, segsAt, degree,
  RoadError, lenOf, bulldoze, unit, nearestOn, pointAt,
} from '../src/world/roadgraph.js'
import { nodeShape, segShape, shapesOf } from '../src/world/roadgeom.js'
import { roadEnv, snapPoint } from '../src/world/roadtool.js'
import { traffic } from '../src/world/traffic.js'
import { mainMap, buildMain, openGround, restoreMap, S } from '../scripts/lib/mainmap.js'

afterAll(restoreMap)
const M = mainMap(), L = M.L
const env = roadEnv(L)
const fresh = () => cloneNet(L.net.N)
const ids = N => Object.keys(N.segs)
const at = (N, sid) => { const P = N.segs[sid].pts; return P[Math.floor(P.length / 2)].slice(0, 2) }
// a building action, or the error it fails with
const tryAct = (N, act) => { try { return applyAction(N, act, env) } catch (e) { if (e instanceof RoadError) return { error: e.message }; throw e } }
// open ground (no street, water or railway), 170 by 150 from its corner O; o(x, z): a point in it
const [O] = openGround(M, { w: 170, d: 150 }), o = (x, z) => [O[0] + x, O[1] + z]
// two places with open ground between them
const A = [o(20, 15), o(100, 55)], B = [o(20, 40), o(80, 60)]
// the middle of a line by length (not by its points, which run closer together near a junction)
const midOf = line => pointAt(line, lenOf(line) / 2)
const motorway = s => TYPES[s.type].kind === 'e18'
// a country road of the map with open ground off its middle: a road can be built from there 40 east and 25 south
const ROAD = (() => {
  const segs = Object.values(L.net.N.segs)
  for (const r of streetNet(L.net.N).roads) {
    if (!segs.some(s => s.street === r.id && s.type === 'vag')) continue
    const m = midOf(r.line), e = [m[0] + 40, m[1] + 25]
    const clear = [.5, .75, 1].every(t => { const q = [m[0] + 40 * t, m[1] + 25 * t]; return M.natural(...q) > .5 && L.railD(...q) > 15 && segs.every(s => s.street === r.id || nearestOn(s.pts, q).d > 15) })
    if (clear && nearestOn(r.line, e).d > 30) return r.id
  }
  throw new Error('no road with open ground beside it')
})()

describe('the map\'s roads as a network', () => {
  test('every road of the map is made of segments between its nodes', () => {
    const N = L.net.N
    expect(ids(N).length).toBeGreaterThan(40)
    expect(streets(N).length).toBe(L.roads.length)
    for (const seg of Object.values(N.segs)) {
      expect(TYPES[seg.type]).toBeDefined()
      expect(N.nodes[seg.a]).toBeDefined()
      expect(N.nodes[seg.b]).toBeDefined()
    }
  })
  test('types: motorways, their ramps one way each, the Hax road gravel, country roads', () => {
    const typeOf = st => new Set(Object.values(L.net.N.segs).filter(s => s.street === st).map(s => s.type))
    expect(Object.values(L.net.N.segs).some(motorway)).toBe(true)
    expect([...typeOf('Haxvägen')]).toEqual(['grus'])
    expect([...typeOf(ROAD)]).toContain('vag')
    const ramps = Object.values(L.net.N.segs).filter(s => s.type === 'ramp')
    expect(ramps.length).toBeGreaterThan(0)
    expect(ramps.every(s => s.dir === 1 || s.dir === -1)).toBe(true)
  })
  test('roundabouts are nodes of their own', () => {
    expect(Object.values(L.net.N.nodes).filter(n => n.kind === 'ring').length).toBeGreaterThan(0)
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
    const net = streetNet(N)
    expect(net.graph.roads[c.street]).toBeDefined()
    expect(net.graph.roads[c.street].lane).toBe(TYPES.gata.lane)
    expect(Math.abs(net.graph.roads[c.street].len - Math.hypot(80, 40))).toBeLessThan(1)
  })
  test('a road from a point on a road splits it into a junction, and the road stays one street', () => {
    const N = fresh(), r6 = streetNet(N).roads.find(r => r.id === ROAD), m = midOf(r6.line)
    const len0 = streetNet(N).graph.roads[ROAD].len
    const c = applyAction(N, { op: 'build', type: 'vag', a: [m[0], m[1]], b: [m[0] + 40, m[1] + 25] }, env)
    expect(c.removed.length).toBe(1)
    const j = c.nodes.find(nid => degree(N, nid) === 3)
    expect(j).toBeDefined()
    expect(segsAt(N, j).filter(s => s.street === ROAD).length).toBe(2)
    const net = streetNet(N)
    expect(Math.abs(net.graph.roads[ROAD].len - len0)).toBeLessThan(1)
    // the junction is a node of the traffic graph on both streets
    const node = net.graph.nodes.find(n => n.nid === j)
    expect(node.m.map(m => m.id).sort()).toEqual([ROAD, c.street].sort())
  })
  test('two roads that cross meet in a junction', () => {
    const N = fresh()
    const a = applyAction(N, { op: 'build', type: 'vag', a: A[0], b: A[1] }, env)
    const b = applyAction(N, { op: 'build', type: 'vag', a: o(45, 70), b: o(75, 0) }, env)
    expect(b.removed).toContain(a.segs[0])
    expect(b.segs.length).toBeGreaterThanOrEqual(2)
    const j = b.nodes.find(nid => degree(N, nid) === 4)
    expect(j).toBeDefined()
    const sh = nodeShape(N, j)
    expect(sh.outline.length).toBeGreaterThan(8)
    // one road runs through (two segments of one street, untrimmed), the other's two arms are trimmed back to its
    // edges and join it in rounded corners, its edge lines open across each arm's mouth
    const segs = segsAt(N, j), thru = segs.filter(s => sh.trims[s.id] === 0), arms = segs.filter(s => sh.trims[s.id] > 0)
    expect(thru.length).toBe(2)
    expect(thru[0].street).toBe(thru[1].street)
    expect(arms.length).toBe(2)
    expect(arms.every(s => sh.trims[s.id] >= TYPES.vag.w / 2)).toBe(true)
    expect(sh.fills.length).toBe(2)
    expect(sh.corners.length).toBe(4)
    expect(sh.gaps.length).toBe(4)
  })
  test('a road over the motorway goes over it on a bridge, with no junction', () => {
    const N = fresh(), e = Object.values(N.segs).find(s => motorway(s) && lenOf(s.pts) > 200)
    const P = e.pts, i = Math.floor(P.length / 2), p = P[i], q = P[i + 2], d = Math.hypot(q[0] - p[0], q[1] - p[1])
    const n = [-(q[1] - p[1]) / d, (q[0] - p[0]) / d]
    const a = [p[0] + n[0] * 45, p[1] + n[1] * 45], b = [p[0] - n[0] * 45, p[1] - n[1] * 45]
    const plan = planRoad(N, 'vag', snapAt(N, a), snapAt(N, b), null, { ...env, blocked: null, rail: null })
    expect(plan.error).toBeFalsy()
    expect(plan.cross.some(c => c.over)).toBe(true)
    const c = applyAction(N, { op: 'build', type: 'vag', a, b }, { ...env, blocked: null, rail: null })
    // (it may meet other roads on the way: the motorway is not one of them)
    expect(N.segs[e.id]).toBeDefined()
    expect(c.nodes.every(nid => segsAt(N, nid).every(s => !motorway(s)))).toBe(true)
    const mid = c.segs.flatMap(id => N.segs[id].pts).reduce((m, p) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1]) < Math.hypot(m[0] - P[i][0], m[1] - P[i][1]) ? p : m)
    expect(mid[2]).toBeGreaterThan(P[i][2] + 5)
  })
  test('a road that bends at a junction: the corners start on its own edges, with no spike', () => {
    const N = fresh(), free = { ...env, blocked: null, rail: null }
    const J = o(60, 60)
    applyAction(N, { op: 'build', type: 'vag', a: o(20, 40), b: J }, free)
    applyAction(N, { op: 'build', type: 'vag', a: J, b: o(110, 40) }, free)
    const c = applyAction(N, { op: 'build', type: 'vag', a: J, b: o(68, 105) }, free)
    const j = Object.values(N.nodes).find(n => Math.hypot(n.x - J[0], n.z - J[1]) < .5).id, sh = nodeShape(N, j)
    expect(sh.trims[c.segs[0]]).toBeGreaterThan(0)
    expect(segsAt(N, j).filter(s => sh.trims[s.id] === 0).length).toBe(2)
    // every corner leaves the through road exactly on that segment's edge, half its width out from its middle line
    for (const k of sh.corners) {
      const thru = k.from === c.segs[0] ? k.to : k.from, P = k.from === c.segs[0] ? k.pts[k.pts.length - 1] : k.pts[0]
      const near = Math.min(...N.segs[thru].pts.map(q => Math.hypot(q[0] - P[0], q[1] - P[1])))
      expect(Math.abs(near - TYPES.vag.w / 2)).toBeLessThan(.4)
    }
  })
  test('a road that curves through a junction: each corner leaves its edge along it, with no spike', () => {
    const N = fresh(), free = { ...env, blocked: null, rail: null }
    const v = applyAction(N, { op: 'build', type: 'vag', a: o(10, 70), b: o(150, 70), via: o(80, 140) }, free)
    const mid = Object.values(N.segs).find(s => s.street === v.street), X = O[0] + 110
    const P0 = mid.pts.reduce((b, p) => Math.abs(p[0] - X) < Math.abs(b[0] - X) ? p : b)
    const c = applyAction(N, { op: 'build', type: 'vag', a: [P0[0], P0[1]], b: [P0[0] + 30, P0[1] - 45] }, free)
    const j = Object.values(N.nodes).find(n => Math.hypot(n.x - P0[0], n.z - P0[1]) < .7).id, sh = nodeShape(N, j)
    expect(segsAt(N, j).filter(s => sh.trims[s.id] === 0).length).toBe(2)
    for (const k of sh.corners) {
      // (each corner from its through road's end: the edge's own way there, and the corner's first step)
      const onThru = k.from !== c.segs[0], pts = onThru ? k.pts : [...k.pts].reverse(), thru = N.segs[onThru ? k.from : k.to]
      const P = pts[0], step = unit(pts[1][0] - P[0], pts[1][1] - P[1])
      const o = nearestOn(thru.pts, P), a = pointAt(thru.pts, Math.max(0, o.s - 1)), b = pointAt(thru.pts, o.s + 1), along = unit(b[0] - a[0], b[1] - a[1])
      expect(Math.abs(step[0] * along[0] + step[1] * along[1])).toBeGreaterThan(Math.cos(.25))
    }
    // and the mouth's asphalt closes along the through road's own edge, never off it over the verge
    const inCorner = new Set(sh.corners.flatMap(k => k.pts)), thru = segsAt(N, j).filter(s => sh.trims[s.id] === 0)
    const off = q => Math.min(...thru.map(s => nearestOn(s.pts, q).d))
    for (const { pts } of sh.fills) pts.forEach((q, i) => {
      const r = pts[(i + 1) % pts.length]
      if (inCorner.has(q) && inCorner.has(r)) return
      for (const t of [.25, .5, .75]) expect(off([q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t])).toBeLessThan(TYPES.vag.w / 2 + .1)
    })
  })
  test('a ramp starts on the motorway', () => {
    const N = fresh(), free = { ...env, blocked: null, rail: null }
    expect(planRoad(N, 'ramp', snapAt(N, A[0]), snapAt(N, A[1]), null, free).error).toBe('En ramp börjar på motorvägen.')
  })
  test('a ramp joins the motorway beside it, an exit or an entrance by the traffic on that side', () => {
    const e = Object.values(L.net.N.segs).find(s => motorway(s) && lenOf(s.pts) > 150 && !s.pts.some(p => p[3])), P = e.pts, i = Math.floor(P.length * .3)
    const p = P[i], q = P[i + 2], dd = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / dd, (q[1] - p[1]) / dd], n = [-d[1], d[0]]
    const free = { ...env, blocked: null, rail: null }
    // (right-hand traffic: on the motorway's right of d it goes along d)
    for (const [along, side, exit] of [[1, 1, true], [-1, 1, false], [-1, -1, true], [1, -1, false]]) {
      const N = fresh(), far = [p[0] + d[0] * 70 * along + n[0] * 28 * side, p[1] + d[1] * 70 * along + n[1] * 28 * side]
      // (drawn either way round: from the motorway out, or from the far end in)
      const act = exit ? { op: 'build', type: 'ramp', a: [p[0], p[1]], b: far } : { op: 'build', type: 'ramp', a: far, b: [p[0], p[1]] }
      const r = applyAction(N, act, free), s = N.segs[r.segs[0]], m = N.nodes[s.a]
      expect(N.segs[e.id]).toBeDefined() // the motorway left whole: no junction on it
      expect(r.changed).toEqual([e.id]) // (drawn again: its guard rail opens beside the lane)
      expect(m.kind).toBe('merge')
      expect(s.dir).toBe(exit ? 1 : -1)
      // the lane beside the motorway, level with it: its tip at the motorway's edge, its rows widening out of it
      const lane = s.pts.filter(pt => pt[3])
      expect(lane.length).toBeGreaterThan(10)
      // (how far out from the motorway's middle line)
      const off = pt => Math.min(...P.map(c => Math.hypot(pt[0] - c[0], pt[1] - c[1])))
      expect(off(lane[0])).toBeLessThan(TYPES.motorvag.w / 2)
      expect(off(lane[lane.length - 1])).toBeGreaterThan(TYPES.motorvag.w / 2 + 1)
      expect(Math.abs(lane[3][2] - P[i][2])).toBeLessThan(.6)
      const w0 = Math.hypot(lane[0][3][0][0] - lane[0][3][1][0], lane[0][3][0][1] - lane[0][3][1][1]), w1 = Math.hypot(lane[lane.length - 1][3][0][0] - lane[lane.length - 1][3][1][0], lane[lane.length - 1][3][0][1] - lane[lane.length - 1][3][1][1])
      expect(w0).toBeLessThan(.5)
      expect(Math.abs(w1 - TYPES.ramp.w)).toBeLessThan(.1)
      // the motorway's edge line dashed beside it; bulldozed, the ramp takes its markings with it
      expect(N.marks.filter(k => k.by === r.street).map(k => k.what).sort()).toEqual(['dash', 'edge'])
      bulldoze(N, r.segs[0])
      expect(N.marks.some(k => k.by === r.street)).toBe(false)
    }
    // straight out from the motorway, or a plain road onto it: no
    const N = fresh(), out = [p[0] + n[0] * 60, p[1] + n[1] * 60]
    expect(planRoad(N, 'ramp', snapAt(N, [p[0], p[1]]), snapAt(N, out), null, free).error).toMatch(/längs med motorvägen/)
    expect(planRoad(N, 'vag', snapAt(N, [p[0], p[1]]), snapAt(N, [p[0] + d[0] * 60 + n[0] * 30, p[1] + d[1] * 60 + n[1] * 30]), null, free).error).toBe('Bara en ramp kan ansluta till motorvägen.')
  })
  test('what can\'t be built says why', () => {
    const N = fresh()
    expect(tryAct(N, { op: 'build', type: 'vag', a: A[0], b: [A[0][0] + 3, A[0][1]] }).error).toBe('Vägen är för kort.')
    expect(tryAct(N, { op: 'build', type: 'vag', a: [A[0][0], A[0][1]], b: [A[0][0], S.z0 - 100] }).error).toBe('Vägen går utanför kartan.')
    // across the railway (where it runs on the ground: 30 units clear of any street)
    const rail = L.railLine.find(p => Object.values(N.segs).every(s => nearestOn(s.pts, p).d > 30))
    expect(tryAct(N, { op: 'build', type: 'vag', a: [rail[0] - 20, rail[1] - 20], b: [rail[0] + 20, rail[1] + 20] }).error).toBeTruthy()
    // a curve too tight for a motorway
    const tight = planRoad(N, 'motorvag', { at: A[0] }, { at: [A[0][0] + 30, A[0][1]] }, [A[0][0] + 15, A[0][1] + 40], env)
    expect(tight.error).toBe('Kurvan är för skarp för den vägtypen.')
    // nothing changed
    expect(ids(N)).toEqual(ids(L.net.N))
  })
  test('a curved road follows its bend point', () => {
    const N = fresh()
    const c = applyAction(N, { op: 'build', type: 'vag', a: B[0], b: B[1], via: o(50, 20) }, env)
    const P = N.segs[c.segs[0]].pts
    expect(Math.min(...P.map(p => p[1]))).toBeLessThan(O[1] + 35)
    expect(lenOf(P)).toBeGreaterThan(Math.hypot(60, 20) + 3)
  })
})

describe('upgrading and bulldozing', () => {
  test('a road can be rebuilt as another type, within its kind for the roads the vehicles need', () => {
    const N = fresh(), r6 = Object.values(N.segs).find(s => s.street === ROAD && s.type === 'vag')
    expect(applyAction(N, { op: 'upgrade', at: at(N, r6.id), type: 'gata' }, env).changed).toEqual([r6.id])
    expect(N.segs[r6.id].type).toBe('gata')
    expect(tryAct(N, { op: 'upgrade', at: at(N, r6.id), type: 'motorvag' }).error).toBeTruthy()
    const e = Object.values(N.segs).find(motorway)
    expect(tryAct(N, { op: 'upgrade', at: at(N, e.id), type: 'vag' }).error).toBe('E18 förblir en motorväg.')
    const ramp = Object.values(N.segs).find(s => s.type === 'ramp')
    expect(tryAct(N, { op: 'upgrade', at: at(N, ramp.id), type: 'vag' }).error).toBeTruthy()
    // a road the player built on open ground is not marked keep, so it can become a motorway and back
    const built = applyAction(N, { op: 'build', type: 'vag', a: A[0], b: A[1] }, env)
    expect(N.segs[built.segs[0]].keep).toBeUndefined()
    expect(applyAction(N, { op: 'upgrade', at: at(N, built.segs[0]), type: 'motorvag' }, env).changed).toEqual([built.segs[0]])
    expect(applyAction(N, { op: 'upgrade', at: at(N, built.segs[0]), type: 'vag' }, env).changed).toEqual([built.segs[0]])
  })
  // (until #87 the roads the vehicles need could not be bulldozed; now any road can: tests/bulldoze.test.js)
  test('any road can be bulldozed, the ones the vehicles need too; a new one\'s dead ends go with it', () => {
    const N0 = fresh(), r6 = Object.values(N0.segs).find(s => s.street === ROAD)
    expect(tryAct(N0, { op: 'bulldoze', at: at(N0, r6.id) }).removed).toEqual([r6.id])
    const N = fresh()
    const nodes0 = Object.keys(N.nodes).length, segs0 = ids(N).length
    const c = applyAction(N, { op: 'build', type: 'grus', a: A[0], b: A[1] }, env)
    applyAction(N, { op: 'bulldoze', at: at(N, c.segs[0]) }, env)
    expect(ids(N).length).toBe(segs0)
    expect(Object.keys(N.nodes).length).toBe(nodes0)
    expect(streetNet(N).graph.roads[c.street]).toBeUndefined()
  })
  test('bulldozing a road off a junction leaves the road it met whole', () => {
    const N = fresh(), r6 = streetNet(N).roads.find(r => r.id === ROAD), m = midOf(r6.line)
    const c = applyAction(N, { op: 'build', type: 'vag', a: [m[0], m[1]], b: [m[0] + 40, m[1] + 25] }, env)
    applyAction(N, { op: 'bulldoze', at: at(N, c.segs[0]) }, env)
    const net = streetNet(N)
    expect(net.graph.roads[ROAD]).toBeDefined()
    expect(net.roads.filter(r => r.id === ROAD || r.id.startsWith(ROAD + '.')).length).toBe(1)
  })
})

describe('saving and loading', () => {
  test('the actions replayed on the map\'s roads give the same network', () => {
    const N = fresh(), acts = [
      { op: 'build', type: 'gata', a: A[0], b: A[1] },
      { op: 'build', type: 'vag', a: o(45, 70), b: o(75, 0) },
      { op: 'build', type: 'grus', a: B[0], b: B[1] },
    ]
    const done = acts.map(a => applyAction(N, a, env))
    acts.push({ op: 'bulldoze', at: at(N, done[2].segs[0]) })
    applyAction(N, acts[3], env)
    acts.push({ op: 'upgrade', at: at(N, Object.values(N.segs).find(s => s.street === ROAD && s.type === 'vag').id), type: 'sten' })
    applyAction(N, acts[4], env)
    const M2 = fresh(), r = replay(M2, acts, env)
    expect(r.skipped.length).toBe(0)
    expect(ids(M2).sort()).toEqual(ids(N).sort())
    expect(ids(M2).map(id => M2.segs[id].type)).toEqual(ids(M2).map(id => N.segs[id].type))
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
  test('the map is built with the saved actions: its streets, heights and traffic include the new road', () => {
    const L2 = buildMain({ actions: [{ op: 'build', type: 'gata', a: A[0], b: A[1] }] }).L, m = o(60, 35)
    const v = L2.roads.find(r => !L.roads.some(q => q.id === r.id))
    expect(v).toBeDefined()
    expect(v.w).toBe(TYPES.gata.w)
    expect(Number.isFinite(L2.roadY(...m, v.id))).toBe(true)
    // the ground was carved for it like for the map's roads
    expect(L2.roadD(...m)).toBeLessThan(1)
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
    const from = o(20, 15), p = o(70, 18), s = snapPoint(N, p, 1, from)
    expect(Math.abs(s.at[1] - from[1])).toBeLessThan(1e-9)
    expect(snapPoint(N, p, 1, from, true).at).toEqual(p)
  })
})
