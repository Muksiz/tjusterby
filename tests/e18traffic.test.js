// The E18's ramps in the traffic graph (roadgraph.js streetNet): each one way (oneway), meeting the motorway at a node
// of its own (side: the motorway's road there and the way its traffic on that side drives). The background cars
// (traffic.js) and the trucks (ways.js planner) keep to them (wayOk): never the wrong way down a ramp, on to the
// motorway and off it only on the ramp's own side. The trucks' ways cost the time they take (byTime, at each street's
// speed limit), so they take the motorway where it is faster; those that drive their way back along itself (the dump
// trucks) keep off the ramps.
import { test, expect, describe } from 'bun:test'
import { mainMap, mainRoutes } from './mainmap.js'
import { traffic } from '../src/world/traffic.js'
import { planner, byTime, smallStreets } from '../src/world/ways.js'
import { wayOk } from '../src/world/roadgraph.js'
import { mapLimits } from '../src/world/speeds.js'

const M = mainMap(), net = M.L.net, G = net.graph, R = G.roads, small = smallStreets(M.L.roads, M.N), limit = mapLimits(M.L.roads, M.N)
const sides = G.nodes.filter(n => n.side)
// (the side node a ramp meets the motorway at)
const sideOf = id => sides.find(n => n.m.some(m => m.id === id))
// (the way road id runs at s: [x, z])
const dirAt = (r, s) => { let i = r.s.findIndex(v => v > s); if (i < 1) i = 1; const a = r.line[i - 1], b = r.line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }

describe('the E18 ramps in the traffic graph', () => {
  test('every ramp is one way and meets the E18 where its traffic on that side goes the ramp\'s way', () => {
    const ramps = Object.values(R).filter(r => r.kind === 'ramp')
    expect(ramps.length).toBe(17)
    expect(sides.length).toBe(17)
    for (const r of ramps) {
      expect([1, -1]).toContain(r.oneway)
      const n = sideOf(r.id), m = n.m.find(q => q.id === r.id), e = n.m.find(q => q.id === n.side.id)
      expect(R[n.side.id].kind).toBe('e18')
      // (driving the ramp at its merge end, the way it may be driven, and the motorway's traffic on its side beside it)
      const t = dirAt(r, m.s < 1 ? 2 : r.len - 2), u = dirAt(R[n.side.id], e.s)
      expect((t[0] * u[0] + t[1] * u[1]) * r.oneway * n.side.dir).toBeGreaterThan(.9)
    }
  })
  test('wayOk: not up a ramp the wrong way, and off the motorway only on the ramp\'s side', () => {
    const n = sides[0], ramp = n.m.find(m => R[m.id].kind === 'ramp').id, e = n.side.id, o = R[ramp].oneway
    expect(wayOk(R, n, null, { id: ramp, dir: -o })).toBe(false)
    expect(wayOk(R, n, { id: e, dir: n.side.dir }, { id: e, dir: n.side.dir })).toBe(true)
    // (an exit: off the motorway's near side only; an entrance: on to it the near side's way only)
    const exit = n.m.find(m => m.id === ramp).s < 1 === (o === 1)
    if (exit) {
      expect(wayOk(R, n, { id: e, dir: n.side.dir }, { id: ramp, dir: o })).toBe(true)
      expect(wayOk(R, n, { id: e, dir: -n.side.dir }, { id: ramp, dir: o })).toBe(false)
    } else {
      expect(wayOk(R, n, { id: ramp, dir: o }, { id: e, dir: n.side.dir })).toBe(true)
      expect(wayOk(R, n, { id: ramp, dir: o }, { id: e, dir: -n.side.dir })).toBe(false)
    }
  })
  test('a tour keeps its speed to its last point: no bend made up at either end, where it has no way on', () => {
    // (each point's bend from the points either side of it: at a tour's first and last the one side was nothing, a right
    // angle, and every car slowed nearly to a stop where one tour ends and the next starts, 120 km/h on the E18 too)
    const TR = traffic(net, new Set(), [], () => new Map(), [], { limit })
    let k = 5; const rand = () => ((k = k * 16807 % 2147483647) / 2147483647)
    let n = 0
    for (let i = 0; i < 40; i++) {
      const P = TR.from('Riksväg 7', 200 + i * 60, i % 2 ? 1 : -1, rand, null, null)
      if (!P || P.edgeOut) continue
      const last = P.vcap.length - 1
      // (on a straight E18 end, as fast as the road ahead of it allows)
      if (P.onE18[last] && P.onE18[last - 3]) { n++; expect(P.vcap[last]).toBeGreaterThan(.8 * P.vcap[last - 3]) }
      expect(P.vcap[0]).toBeGreaterThan(5)
    }
    expect(n).toBeGreaterThan(0)
  })
  test('the cars take the ramps, both off the E18 and on to it, never the wrong way or on to the other carriageway', () => {
    let k = 1; const rand = () => ((k = k * 16807 % 2147483647) / 2147483647)
    const TR = traffic(net, new Set(), [], () => new Map(), [], { limit: limit })
    let exits = 0, entries = 0
    for (let t = 0; t < 300; t++) {
      const P = t % 2 ? TR.fromEdge('e18', rand) : TR.anywhere('road', rand)
      for (let i = 1; i < P.n; i++) {
        const r = R[P.rid[i]], q = R[P.rid[i - 1]]
        if (r?.kind === 'ramp') expect(P.rdir[i]).toBe(r.oneway)
        if (q?.kind === 'e18' && r?.kind === 'ramp') { exits++; expect(P.rdir[i - 1]).toBe(sideOf(r.id).side.dir) }
        if (q?.kind === 'ramp' && r?.kind === 'e18') { entries++; expect(P.rdir[i]).toBe(sideOf(q.id).side.dir) }
      }
    }
    expect(exits).toBeGreaterThan(10)
    expect(entries).toBeGreaterThan(10)
  })
  test('a truck takes the E18 where it is faster, if longer, and keeps to the ramps\' rules', () => {
    const P = planner(G, { weight: byTime(small, limit), ok: () => true })
    // (from the west of town to the east: Nevasvägen's end to Kungsporten's corner)
    const a = P.snap(-13, 1676), b = P.snap(1338, 403)
    const legs = P.way(a, b)
    expect(legs.some(l => R[l.id]?.kind === 'e18')).toBe(true)
    legs.forEach((l, i) => {
      const r = R[l.id], dir = Math.sign(l.s1 - l.s0)
      if (r?.kind === 'ramp') expect(dir).toBe(r.oneway)
      const nx = legs[i + 1]
      if (r?.kind === 'ramp' && R[nx?.id]?.kind === 'e18') expect(Math.sign(nx.s1 - nx.s0)).toBe(sideOf(l.id).side.dir)
      if (r?.kind === 'e18' && R[nx?.id]?.kind === 'ramp') expect(dir).toBe(sideOf(nx.id).side.dir)
    })
    // (by length alone the way through town is shorter)
    const byLen = planner(G, { weight: small, ok: () => true }).way(a, b), len = w => w.reduce((t, l) => t + (l.ring ? 0 : Math.abs(l.s1 - l.s0)), 0)
    expect(len(legs)).toBeGreaterThanOrEqual(len(byLen))
  })
  test('the tankers go by the E18; the dump trucks, which drive back the way they came, keep off the ramps', () => {
    const routes = mainRoutes(M), paths = x => !x || typeof x !== 'object' ? [] : x.ids && x.n ? [x] : (Array.isArray(x) ? x : Object.values(x)).flatMap(y => ArrayBuffer.isView(y) ? [] : paths(y))
    expect(paths(routes.lastbil).some(P => P.ids.some(id => R[id]?.kind === 'e18'))).toBe(true)
    for (const k of ['dumpers', 'snowTips', 'legs', 'hax', 'jobs', 'coffee']) for (const P of paths(routes[k])) expect(P.ids.some(id => R[id]?.kind === 'ramp')).toBe(false)
  })
})
