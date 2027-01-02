// The buses, Ville's taxi and Kreppelby's night cruise on the map (issue #143): the bus stop in Tjusterby
// laid on the street nearest where the board has it, the bus lines from Borgå busstation out to the streets leaving the
// map in the directions the board's lines leave it, and their routes built with the board's route builder
// (world/infra.js routeKit) so world/vehicles.js drives them as it does there.
import { slicePolyline, Path, sampleCurve, smooth } from './geo.js'
import { SITES, BAY, BUS_ST, BUS_STOP, busStAt, busStopOn, oldAt } from './land.js'
import { radiusAt, roundCorners } from './corners.js'
import { E18, KREPPELBY } from './data.js'
import { pointOn } from './ways.js'
import { streetWays } from './fleet.js'
import { finish } from './slices.js'

// the E18's west end on the old board (towards Helsingfors)
const e18W = () => E18[0][0] < E18.at(-1)[0] ? E18[0] : E18.at(-1)
// The lines: Borgå's own (https://www.porvoo.fi, winter 2026-2027; 848 is HSL's), with their numbers, each as far as the map goes. no: its
// number, on the buses' displays; name: where it goes; at: where on the map it turns round, a point on a street from which the
// streets lead on and back another way, or edge: near which end of a street at the map's edge it leaves (e18: on the motorway,
// west); tjusterby: it stops in the bays there; calls: points beside which it stops in its lane, by the railway stations of Borgå
// and Kreppelby (Tjusterby's is by the bays), a shelter at each (L.stops.kerbs).
// In the order the player's buses take them
export const LINES = [
  { no: '2H', name: 'Hindhår', at: [283, 318], tjusterby: true },
  { no: '1', name: 'Tolkis', at: [1329, 1022] },
  { no: '3', name: 'Kungsporten', at: [1314, 283], calls: [[1396, 153]] },
  { no: '16', name: 'Lappträsk', edge: [3182, 50], calls: [[2815, 42]] },
  { no: '848', name: 'Helsingfors', edge: [-227, 1577], e18: true },
  { no: 'S3', name: 'Tirmo', edge: [3182, 1492] },
  { no: '1E', name: 'Emsalö', edge: [1630, 2500] },
  { no: '18', name: 'Monby', edge: [1145, -227] },
  { no: '10', name: 'Mörskom', edge: [1816, -227] },
  { no: 'S1', name: 'Sondby', at: [2811, 2079] },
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

const CALL = 25 // how near one of its calls a line must pass to stop there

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
    // (and on past it: no way in or out that turns back in the road there)
    let best = null
    const bar = { id: stop.id, s: P.snap(...stop.Q).s }
    P.bars.push(bar)
    for (const dir of [1, -1]) {
      const a = stop.at(-dir * span), b = stop.at(dir * span), [qx, qz] = stop.Q
      const lane = p => { const u = dir * ((p[0] - qx) * stop.t[0] + (p[1] - qz) * stop.t[1]); return 1.3 + (BAY.LANE - 1.3) * (1 - smooth(BAY.L - 2, BAY.L + BAY.T - 1, Math.abs(u - BAY.AT))) }
      const w1 = streets(from, a), w2 = streets(b, to)
      if (!w1 || !w2) continue
      const len = w1.len + w2.len
      if (!best || len < best.len) best = { len, pieces: [...w1.pieces, [stop.id, a, b, lane], ...w2.pieces], at: stop.at(dir * BAY.AT) }
    }
    P.bars.splice(P.bars.indexOf(bar), 1)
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
    const off = LINES.filter(l => l.edge), edges = new Map(pickEdges(edgeEnds(P), off.map(l => l.edge)).map((e, i) => [off[i], e]))
    // (the one that leaves by the E18: on it, where it can get onto it)
    for (const l of off) if (l.e18) { const e = motorwayEnd(P, oldAt(...e18W())); if (e && streets(outRoad, e) && streets(e, inRoad)) edges.set(l, e) }
    // (f with no way back the way a bus came: pieces, its way to where it turns round on the map, T)
    const onward = (pieces, T, f) => {
      const last = pieces.at(-1), from = last && P.snap(...last[1])
      if (!from || from.id !== T.id) return null
      const bar = { id: T.id, s: T.s + (from.s < T.s ? -1 : 1) }
      P.bars.push(bar)
      try { return f() } finally { P.bars.splice(P.bars.indexOf(bar), 1) }
    }
    const ringBlink = Q => Q.ids.forEach((id, i) => { if (id === 'ring' && Q.ids[i + 1] !== 'ring') Q.blink.push([Q.s[i] - 6, Q.s[i] + 2, 1]) })
    routes.buss = []; routes.bussHem = []
    const kerbs = (L.stops ??= {}).kerbs = []
    for (const l of LINES) {
      yield
      const T = l.at && P.snap(...l.at), far = T?.p ?? edges.get(l)
      if (!far) continue
      // (its stops: the bays in Tjusterby, and in its lane beside the railway stations it calls at)
      const withStops = (pieces, bay) => {
        const Q = route(pieces), by = (l.calls ?? []).map(at => {
          let b = null, bd = CALL
          for (let i = 0; i < Q.n; i++) { const d = Math.hypot(Q.x[i] - at[0], Q.z[i] - at[1]); if (d < bd) { bd = d; b = i } }
          return b == null ? null : Object.assign([Q.x[b], Q.z[b]], { kerb: true })
        })
        return busWays(Q, [bay, ...by].filter(Boolean))
      }
      // (out by whichever of the two ways out of the lot turns on to the street the way the line goes)
      const outBy = (start, from) => {
        const there = l.tjusterby ? viaStop(from, far) : null, out = there?.pieces ?? cat(streets(from, far))
        return out && { Q: withStops([start, ...out], there?.at), from, out }
      }
      const ways = [outBy(lot(BUS_ST.outt), outRoad), outBy(lotE, outRoadE)].filter(Boolean)
      if (!ways.length) continue
      // (right out of the ordinary way out, left out of the other)
      const best = ways.reduce((a, b) => tightest(b.Q) > tightest(a.Q) + .5 ? b : a)
      yield
      // (home by whichever of the two ways into it the line comes from; on from where it turns round, not back)
      const homeBy = (to, lps) => {
        const find = () => { const back = l.tjusterby ? viaStop(far, to) : null, home = back?.pieces ?? cat(streets(far, to)); return home && { home, bay: back?.at } }
        const h = T ? onward(best.out, T, find) : find()
        return h && { Q: withStops([...h.home, lot(lps)], h.bay), to }
      }
      const homes = [homeBy(inRoad, BUS_ST.inn), homeBy(inRoadE, BUS_ST.inE)].filter(Boolean)
      if (!homes.length) continue
      const came = homes.reduce((a, b) => tightest(b.Q, true) > tightest(a.Q, true) + .5 ? b : a)
      const Q = Object.assign(best.Q, { edgeOut: !T, no: l.no })
      const B = Object.assign(came.Q, { edgeIn: !T, no: l.no })
      // (indicators off each roundabout, out of the station and into it; giving way on the way out and in; two at a
      // time at the platform, as on the board)
      const lotOut = Q.s[Q.ids.lastIndexOf('lot')], lotIn = B.s[B.ids.indexOf('lot')]
      ringBlink(Q); ringBlink(B)
      Q.blink.push([lotOut - 16, lotOut + 3, best.from === outRoad ? 1 : -1]); B.blink.push([lotIn - 30, lotIn + 8, came.to === inRoad ? -1 : 1])
      Q.giveWay = [[lotOut - 5, ...best.from]]; B.giveWay = [[lotIn - 1, ...came.to]]
      B.zone = B.len - 14; B.zoneRoom = 2; Q.zoneEnd = 12
      Q.goal = `Linje ${l.no}, ${l.name}`; Q.goalBack = 'Borgå busstation'; Q.routeId = `BUS:${l.no}`
      B.goal = `Linje ${l.no}, Borgå busstation`; B.routeId = `BUS:${l.no}:hem`
      routes.buss.push(Q); routes.bussHem.push(B)
      if (l.calls) for (const W of [Q, B]) for (const s of W.stops) { const k = shelterBy(L, W, s); if (k) kerbs.push(k) }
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

// where a shelter stands beside way Q at s, on its right, clear of the road: { x, z, a }, or null where there is no room
const shelterBy = (L, Q, s) => {
  const [dx, dz] = Q.dir(s), [x, , z] = Q.at(s)
  for (let o = 3; o < 12; o += .25) { const p = [x - dz * o, z + dx * o]; if (L.roadD(...p) > 2) return { x: p[0], z: p[1], a: Math.atan2(dz, -dx) } }
  return null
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
