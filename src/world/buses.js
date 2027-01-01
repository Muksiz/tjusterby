// The buses, Ville's taxi and Kreppelby's night cruise on the map (issue #143): the bus stop in Tjusterby
// laid on the street nearest where the board has it, the bus lines from Borgå busstation out to the streets leaving the
// map in the directions the board's lines leave it, and their routes built with the board's route builder
// (world/infra.js routeKit) so world/vehicles.js drives them as it does there.
import { slicePolyline, Path, sampleCurve, smooth } from './geo.js'
import { SITES, BAY, BUS_ST, BUS_STOP, busStAt, busStopOn, oldAt } from './land.js'
import { radiusAt, roundCorners } from './corners.js'
import { ROADS, E18, KREPPELBY } from './data.js'
import { pointOn } from './ways.js'
import { streetWays } from './fleet.js'
import { finish } from './slices.js'

// the old board's edges (geo.js BOARD there), to tell which end of one of its roads leaves it
const OLD_BOARD = { x0: -80, x1: 1120, z0: -80, z1: 880 }
const oldEdge = line => {
  const d = p => Math.min(p[0] - OLD_BOARD.x0, OLD_BOARD.x1 - p[0], p[1] - OLD_BOARD.z0, OLD_BOARD.z1 - p[1])
  return d(line[0]) < d(line.at(-1)) ? line[0] : line.at(-1)
}
// the E18's west and east ends on the board (towards Helsingfors and Kotka)
const e18W = () => E18[0][0] < E18.at(-1)[0] ? E18[0] : E18.at(-1), e18E = () => E18[0][0] < E18.at(-1)[0] ? E18.at(-1) : E18[0]
// The lines, as the board runs them (world/infra.js LINES): each its name and where on the board it leaves (its road's
// end at the board's edge), and whether it stops in Tjusterby
export const LINES = [
  ['Hagalund', () => oldEdge(ROADS.r10), true],
  ['Helsingfors', e18W],
  ['Mäntsälä', () => oldEdge(ROADS.r6)],
  ['Pellinge', () => oldEdge(ROADS.r3)],
  ['Kotka', e18E],
  ['Emsalö', () => oldEdge(ROADS.r7)],
  ['Box', () => oldEdge(ROADS.r0)],
  ['Seitlax', () => oldEdge(ROADS.r18)],
]

// the streets' ends at the map's edge (the traffic graph's roads, ends 'edge'), those the trucks may take: [{ id, p }]
export function edgeEnds(P) {
  const out = []
  for (const r of P.roads) for (const end of [0, 1]) if (r.ends?.[end] === 'edge') out.push({ id: r.id, p: end ? r.line.at(-1) : r.line[0] })
  return out
}
// the motorway's end at the map's edge nearest T, or null
export const motorwayEnd = (P, T) => [...P.ends ?? []].sort((a, b) => Math.hypot(a.p[0] - T[0], a.p[1] - T[1]) - Math.hypot(b.p[0] - T[0], b.p[1] - T[1]))[0]?.p ?? null
// For each target (a point, likely off the map), the edge end nearest it, each a different one while there are enough
export function pickEdges(ends, targets) {
  const used = new Set()
  return targets.map(T => {
    const by = ends.map((e, i) => [Math.hypot(e.p[0] - T[0], e.p[1] - T[1]), i]).sort((a, b) => a[0] - b[0])
    const k = (by.find(([, i]) => !used.has(i)) ?? by[0])?.[1]
    if (k == null) return null
    used.add(k)
    return ends[k].p
  })
}

// The bus stop in Tjusterby on this map (L.stops.busA): on the street nearest where the board has it, its middle kept
// off the street's junctions (its bays need a straight stretch). P: the planner; byId: the streets by id (their line
// and width w)
export function placeStop(P, byId) {
  const [, at] = BUS_STOP.busA, a = oldAt(...at), q = P.snap(a[0], a[1])
  if (!q) return null
  const road = byId.get(q.id), r = P.roads.find(o => o.id === q.id)
  if (!road || !r) return null
  // (along the street, the nearest point at least `room` from either end: its ends are its junctions)
  const room = BAY.L + BAY.T + 16, s = Math.max(room, Math.min(r.len - room, q.s))
  if (r.len < room * 2) return null
  return busStopOn(q.id, road, pointOn(r, s))
}

// The routes (infra.routes): buss and bussHem (a way out and home for each line), ville ({ out, back }) and cruise.
// L: the land; kit: infra.js routeKit; P: the planner; stop: L.stops.busA
export function busRoutes(...of) { return finish(busRoutesSteps(...of)) }
// (the same a piece at a time: slices.js)
export function* busRoutesSteps(L, kit, P, stop) {
  const { route, busWays, loopY } = kit
  const { streets } = streetWays(L, kit, P)
  const routes = {}
  const cat = (...ws) => ws.every(Boolean) ? ws.flatMap(w => w.pieces) : null
  // The stop on a way from `from` to `to`: in along the street to its bay, into the bay and out, and on; whichever way
  // round along the street makes the shorter trip. { pieces, at: where the bus stops } or null
  const span = BAY.L + BAY.T + 6
  const viaStop = (from, to) => {
    if (!stop) return null
    let best = null
    for (const dir of [1, -1]) {
      const a = stop.at(-dir * span), b = stop.at(dir * span), [qx, qz] = stop.Q
      const lane = p => { const u = dir * ((p[0] - qx) * stop.t[0] + (p[1] - qz) * stop.t[1]); return 1.3 + (BAY.LANE - 1.3) * (1 - smooth(BAY.L - 2, BAY.L + BAY.T - 1, Math.abs(u - BAY.AT))) }
      const w1 = streets(from, a), w2 = streets(b, to)
      if (!w1 || !w2) continue
      const len = w1.len + w2.len
      if (!best || len < best.len) best = { len, pieces: [...w1.pieces, [stop.id, a, b, lane], ...w2.pieces], at: stop.at(dir * BAY.AT) }
    }
    return best
  }

  // ----- the bus lines from Borgå busstation -----
  // out of the station onto its street and along the streets to the edge; home the same way and into the station
  // (its own lot points, as on the board: BUS_ST)
  {
    const near = P.snap(...SITES.busSt)
    // (laid: it meets the road in its lane, infra.js route)
    const lot = lps => ['lot', { pts: loopY({ id: near?.id }, sampleCurve(lps.map(p => busStAt(...p)), 1)), laid: true }, null, 0]
    const inRoad = busStAt(...BUS_ST.inn[0]), inRoadE = busStAt(...BUS_ST.inE[0]), outRoad = busStAt(...BUS_ST.outt.at(-1)), outRoadE = busStAt(...BUS_ST.outE.at(-1))
    // (the way out the other way along the street, laid into its lane as the way in is)
    const lotE = lot(BUS_ST.outE)
    // the tightest radius on the first stretch out of the lot (a U-turn back along the street: under one)
    // (inn: or the last into it)
    const tightest = (Q, inn = false) => {
      const end = inn ? Q.s[Q.ids.indexOf('lot')] : Q.s[Q.ids.lastIndexOf('lot')], pts = Array.from({ length: Q.n }, (_, i) => [Q.x[i], Q.z[i]])
      let r = Infinity
      for (let i = 0; i < Q.n; i++) if (Q.s[i] > end - (inn ? 40 : 10) && Q.s[i] < end + (inn ? 30 : 40)) r = Math.min(r, radiusAt(pts, i) - Math.abs(Q.lane[i]))
      return r
    }
    yield
    const edges = pickEdges(edgeEnds(P), LINES.map(([, at]) => oldAt(...at())))
    // (the two that leave by the E18: on it, where they can get onto it)
    LINES.forEach(([, at], i) => {
      const e = at === e18W || at === e18E ? motorwayEnd(P, oldAt(...at())) : null
      if (e && streets(outRoad, e) && streets(e, inRoad)) edges[i] = e
    })
    const ringBlink = Q => Q.ids.forEach((id, i) => { if (id === 'ring' && Q.ids[i + 1] !== 'ring') Q.blink.push([Q.s[i] - 6, Q.s[i] + 2, 1]) })
    routes.buss = []; routes.bussHem = []
    for (const [i, [name, , stops]] of LINES.entries()) {
      yield
      const edge = edges[i]
      if (!edge) continue
      // (out by whichever of the two ways out of the lot turns on to the street the way the line goes)
      const outBy = (start, from) => {
        const there = stops ? viaStop(from, edge) : null, out = there?.pieces ?? cat(streets(from, edge))
        return out && { Q: busWays(route([start, ...out]), there ? [there.at] : []), from }
      }
      // (home by whichever of the two ways into it the line comes from)
      const homeBy = (to, lps) => {
        const back = stops ? viaStop(edge, to) : null, home = back?.pieces ?? cat(streets(edge, to))
        return home && { Q: busWays(route([...home, lot(lps)]), back ? [back.at] : []), to }
      }
      const homes = [homeBy(inRoad, BUS_ST.inn), homeBy(inRoadE, BUS_ST.inE)].filter(Boolean)
      yield
      const ways = [outBy(lot(BUS_ST.outt), outRoad), outBy(lotE, outRoadE)].filter(Boolean)
      // (right out of the ordinary way out, left out of the other)
      if (!ways.length || !homes.length) continue
      const came = homes.reduce((a, b) => tightest(b.Q, true) > tightest(a.Q, true) + .5 ? b : a)
      const best = ways.reduce((a, b) => tightest(b.Q) > tightest(a.Q) + .5 ? b : a)
      const Q = Object.assign(best.Q, { edgeOut: true, line: name })
      const B = Object.assign(came.Q, { edgeIn: true, line: name })
      // (indicators off each roundabout, out of the station and into it; giving way on the way out and in; two at a
      // time at the platform, as on the board)
      const lotOut = Q.s[Q.ids.lastIndexOf('lot')], lotIn = B.s[B.ids.indexOf('lot')]
      ringBlink(Q); ringBlink(B)
      Q.blink.push([lotOut - 16, lotOut + 3, best.from === outRoad ? 1 : -1]); B.blink.push([lotIn - 30, lotIn + 8, came.to === inRoad ? -1 : 1])
      Q.giveWay = [[lotOut - 5, ...best.from]]; B.giveWay = [[lotIn - 1, ...came.to]]
      B.zone = B.len - 14; B.zoneRoom = 2; Q.zoneEnd = 12
      Q.goal = `Linje ${name}, av kartan`; Q.goalBack = 'Borgå busstation'; Q.routeId = `BUS:${name}`
      B.goal = 'Borgå busstation'; B.routeId = `BUS:${name}:hem`
      routes.buss.push(Q); routes.bussHem.push(B)
    }
  }

  // ----- Ville's taxi to Gupittaa -----
  // from the bus stop in Tjusterby along the streets and off the map to the west (where the board's E18 leaves it),
  // and back the same way
  {
    const from = stop ? stop.at(0) : SITES.busA, [west] = pickEdges(edgeEnds(P), [oldAt(...e18W())]), e = motorwayEnd(P, oldAt(...e18W()))
    const to = e && streets(from, e) && streets(e, from) ? e : west, out = to && streets(from, to), back = to && streets(to, from)
    if (out && back) routes.ville = { out: route(out.pieces), back: route(back.pieces) }
  }

  // ----- Kreppelby's night cruise -----
  // a closed loop on the street past the towers, out on the right-hand lane, round a wide U-turn at each end and back on
  // the other; two laps one after the other (as on the board: vehicles.cruise)
  yield
  routes.cruise = cruiseOn(L, P, KREPPELBY)
  return routes
}

// the cruise's loop on the street nearest (x, z): reach units of it either way, or as much as it has
export function cruiseOn(L, P, [x, z], reach = 110) {
  const q = P.snap(x, z)
  if (!q) return null
  const r = P.roads.find(o => o.id === q.id), line = L.roads.find(o => o.id === q.id)?.line ?? r.line
  const s0 = Math.max(0, q.s - reach), s1 = Math.min(r.len, q.s + reach)
  if (s1 - s0 < 40) return null
  const base = slicePolyline(line, pointOn(r, s0), pointOn(r, s1)), lane = 1.3, ring = []
  // (the street's sharp bends rounded first, so neither lane folds round them: corners.js)
  roundCorners(base, base.map(() => lane), base.map(() => q.id), () => true)
  const side = (Q, sgn) => Q.map((p, i) => {
    const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [p[0] - (b[1] - a[1]) / l * lane * sgn, p[1] + (b[0] - a[0]) / l * lane * sgn]
  })
  const turn = Q => {
    const c = Q.at(-1), a = Q.at(-2), l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, d = [(c[0] - a[0]) / l, (c[1] - a[1]) / l], n = [-d[1], d[0]]
    // (on 6 - lane, then round in a half circle from the one lane to the other: as wide a turn as the lanes leave)
    const on = 6 - lane, out = []
    for (let k = 1; k <= 4; k++) { const g = on * k / 5; out.push([c[0] + n[0] * lane + d[0] * g, c[1] + n[1] * lane + d[1] * g]) }
    for (let k = 0; k <= 10; k++) { const f = Math.PI * k / 10; out.push([c[0] + n[0] * lane * Math.cos(f) + d[0] * (on + lane * Math.sin(f)), c[1] + n[1] * lane * Math.cos(f) + d[1] * (on + lane * Math.sin(f))]) }
    for (let k = 4; k >= 1; k--) { const g = on * k / 5; out.push([c[0] - n[0] * lane + d[0] * g, c[1] - n[1] * lane + d[1] * g]) }
    return out
  }
  const back = [...base].reverse()
  ring.push(...side(base, 1), ...turn(base), ...side(back, 1), ...turn(back))
  const Q = new Path([...ring, ...ring, ring[0]], (px, pz) => L.roadY(px, pz, q.id))
  Q.lap = Q.s[ring.length]
  return Q
}
