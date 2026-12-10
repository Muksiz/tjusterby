// The player's trucks on the simplified map (issue #142): Kullo åkeri's tankers and Box Schakt's dump trucks, on routes
// found along the streets (ways.js) instead of the old board's hand-written ones (world/infra.js), and built with its
// route builder (routeKit), so world/vehicles.js drives them as it does there. Also where the dump trucks tip and the
// haul tracks to the building sites (world/land.js TIPS, HAULS), worked out afresh for this map.
import { lerp, sampleCurve, BOARD } from '../world/geo.js'
import {
  SITES, DC_SPOTS, oldAt, BUS_ST, DEPOT_LOT, depotAt, SCHAKT_YARD, schaktAt, SNIGEL_TANK, snigelAt, TIPS, TIP_SPEC, HAULS,
  tipEnd, haulEnd, HAUL_SHORT, HAUL_ROOM, ROAD_UP,
} from '../world/land.js'
import { AIR } from '../data.js'
import { planner, spurNear, pointOn } from './ways.js'

// Kullo åkeri's depot and Box Schakt's yard turned so their gates (each on its +z side) face the street nearest them,
// as on the board, where a road runs past each gate. P: the planner (ways.js)
export function faceStreets(P) {
  for (const [k, gate] of [['depot', [18, 34]], ['schakt', [SCHAKT_YARD.gate, 34]]]) {
    const [x, z] = SITES[k], q = P.snap(x, z)
    if (!q) continue
    // (the angle that turns the gate's own direction onto the street's)
    SITES[k + 'A'] = Math.atan2(q.p[0] - x, q.p[1] - z) - Math.atan2(gate[0], gate[1])
  }
  // Borgå busstation: its frame's x along the street, z = BUS_ST.road on the street's middle (the buses turn in and out
  // of it there), so turned square to the street and set back from it
  {
    const [x, z] = SITES.busSt, q = P.snap(x, z)
    if (q && q.d > 1) {
      const u = [(q.p[0] - x) / q.d, (q.p[1] - z) / q.d]
      SITES.busStA = Math.atan2(u[0], u[1])
      SITES.busSt = [q.p[0] - u[0] * BUS_ST.road, q.p[1] - u[1] * BUS_ST.road]
    }
  }
}

// the tracks from those gates to their street (the depot's way out and in, the yard's gate), for the trees to keep off
export function gateTracks(P) {
  const D = DEPOT_LOT
  return [depotAt(D.out, D.slab[3] + 7), depotAt(D.rear, D.slab[3] + 7), schaktAt(SCHAKT_YARD.gate, 28)].map(g => {
    const q = P.snap(...g)
    return q ? [g, q.p] : [g, g]
  })
}

// The tips and the haul tracks on this map, laid over land.js TIPS and HAULS (before the forest is planted, so it keeps
// off them, and before the dirt roads are drawn). P: the planner; clear(x, z): open ground. Each tip near where the old
// board has it (oldAt), off the street nearest it, on the side towards its old far end if that is clear.
export function placeDirt(P, clear) {
  for (const [k, [, at, to, len]] of Object.entries(TIP_SPEC)) {
    const a = oldAt(...at), sp = spurNear(P, a[0], a[1], { to: oldAt(...to), len, clear })
    if (sp) TIPS[k] = sp
  }
  // the haul tracks: from the street nearest the site, straight to it
  const RAIL = oldAt(282, 246)
  const site = { p_air1: [AIR.x, AIR.y], p_air2: [AIR.x, AIR.y], p_air3: [AIR.x, AIR.y - 58], p_air4: [AIR.x + 58, AIR.y - 64], p_kylning: DC_SPOTS[0].slice(0, 2), p_ostbanan: RAIL, p_station: RAIL, p_dubbel: RAIL }
  const air = P.snap(AIR.x, AIR.y)
  for (const [id, to] of Object.entries(site)) {
    // (the airport's stages share one track off the road)
    const q = id.startsWith('p_air') ? air : P.snap(...to)
    if (!q) continue
    // (a site close by the road: the track still runs a little way in, so the trucks leave the road to be loaded)
    const d = Math.hypot(to[0] - q.p[0], to[1] - q.p[1]), k = Math.max(d, HAUL_SHORT + 10) / (d || 1)
    HAULS[id] = [q.p, [q.p[0] + (to[0] - q.p[0]) * k, q.p[1] + (to[1] - q.p[1]) * k]]
  }
}

// The pieces (for infra.js route) of a way along the streets: streets(a, b) from point a to point b, each snapped to the
// street nearest, round the roundabouts on it (a street's piece ends where it meets a ring, not at the ring's middle);
// { pieces, from, to: the street points }, or null when there is none. offRoad(a, b): a track on the ground between two
// points off the road, if they are apart.
export function streetWays(L, kit, P) {
  const { ringWay, toRing } = kit, R = L.net.graph.roads
  const ringOf = n => ({ at: n.ring.at, ro: n.ring.ro, ri: n.ring.ri, y: n.ring.y })
  function streets(a, b) {
    const A = P.snap(...a), B = P.snap(...b)
    if (!A || !B) return null
    const legs = P.way(A, B)
    if (!legs) return null
    const out = []
    legs.forEach((l, i) => {
      if (l.ring) { const rb = ringOf(l.ring); out.push(ringWay(rb)(toRing(rb, l.from).at(-1), toRing(rb, l.to).at(-1))); return }
      const prev = legs[i - 1], next = legs[i + 1]
      const p0 = prev?.ring ? toRing(ringOf(prev.ring), l.id).at(-1) : pointOn(R[l.id], l.s0)
      const p1 = next?.ring ? toRing(ringOf(next.ring), l.id).at(-1) : pointOn(R[l.id], l.s1)
      out.push([l.id, p0, p1, 1.3])
    })
    return { pieces: out, from: A.p, to: B.p, len: legs.reduce((t, l) => t + (l.ring ? 0 : Math.abs(l.s1 - l.s0)), 0) }
  }
  const offRoad = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]) > 1.5 ? [['field', a, b, 0]] : []
  return { streets, offRoad }
}

// L: the land (L.net.graph, L.height); kit: infra.js routeKit(L, out). Returns the routes world/vehicles.js reads
// (infra.routes): lastbil and lastbilHem (a way out and home for each of the depot's bays), dumpers (a way to each tip),
// yard, loadAt, dock, jobs, coffee, hax.
export function fleetRoutes(L, kit, P = planner(L.net.graph)) {
  const { route, track } = kit
  const G = L.net.graph
  const { streets, offRoad } = streetWays(L, kit, P)
  const routes = {}

  // ----- Kullo åkeri's tankers -----
  // out of the depot's lot as on the board (a way in and a way out for each bay), then along the streets: every other
  // one (the first bought among them) to deliver at the Snigel petrol station, the rest off the board to the east,
  // towards Kotka, and back the same way
  {
    const D = DEPOT_LOT, lotY = L.height(...SITES.depot) + .2
    const lot = corners => ({ pts: corners.slice(1).flatMap((q, k) => track(depotAt(...corners[k]), depotAt(...q)).slice(k ? 1 : 0)).map(p => Object.assign(p, { y: lotY })) })
    const lotIn = depotAt(D.rear, D.slab[3] + 7), lotOut = depotAt(D.out, D.slab[3] + 7), bx = (D.x[0] + D.x[1]) / 2
    const bays = Array.from({ length: D.bays }, (_, i) => D.z0 - i * D.w)
    const fromBay = bz => ['lot', lot([[bx, bz], [D.front, bz], [D.front, D.south], [D.out, D.south], [D.out, D.slab[3] + 2]]), null, 0]
    const toBay = bz => ['lot', lot([[D.rear, D.slab[3] + 2], [D.rear, bz], [bx, bz]]), null, 0]
    // the Snigel station: in along the front's far lane to the lids, out round the loop to the west (as on the board),
    // from and to the street point nearest its front
    const T = SNIGEL_TANK, [sx, sz] = SITES.snigel, y0 = L.height(sx, sz) + ROAD_UP
    const yard = lps => ['lot', { pts: sampleCurve(lps, 1).map(p => Object.assign(p, { y: Math.max(y0, L.height(p[0], p[1]) + ROAD_UP) })) }, null, 0]
    const front = snigelAt(14, 10), { c: [cx, cz], r: rr } = T.round
    const arc = Array.from({ length: 17 }, (_, i) => [cx + Math.cos(-Math.PI * i / 16) * rr, cz + Math.sin(-Math.PI * i / 16) * rr])
    const sIn = streets(lotOut, front), sBack = streets(front, lotIn)
    const inn = q => yard([q, front, ...[[11.6, 8], [9.4, 13.4], [4, T.inZ], [T.wait, T.inZ], [-13.6, 15.4], [-16.4, 11], [T.park[0], 5], T.park].map(p => snigelAt(...p))])
    const outt = q => yard([...[T.park, ...arc.slice(1), [cx - rr, 7.5], [cx - rr + 2, 12], [cx - rr + 6.5, T.outZ], [4, T.outZ], [9.8, 12.6], [12.6, 6.6]].map(p => snigelAt(...p)), front, q])
    const nearS = (Q, q) => { let bi = 0, bd = 1e9; for (let i = 0; i < Q.n; i++) { const d = Math.hypot(Q.x[i] - q[0], Q.z[i] - q[1]); if (d < bd) { bd = d; bi = i } } return Q.s[bi] }
    const snigel = sIn && sBack && {
      there: bz => { const Q = route([fromBay(bz), ...offRoad(lotOut, sIn.from), ...sIn.pieces, inn(sIn.to)]); Q.zone = nearS(Q, snigelAt(T.wait, T.inZ)); return Q },
      back: bz => { const Q = route([outt(sBack.from), ...sBack.pieces, ...offRoad(sBack.to, lotIn), toBay(bz)]); Q.zoneEnd = nearS(Q, snigelAt(T.wait + 4, T.outZ)); Q.unload = 10; return Q },
    }
    // off the board: the street end at the board's edge nearest its north-east corner
    const edge = (() => {
      let best = null
      for (const r of P.roads) for (const end of [0, 1]) {
        if (r.ends?.[end] !== 'edge') continue
        const p = end ? r.line.at(-1) : r.line[0], d = Math.hypot(p[0] - BOARD.x1, p[1] - BOARD.z0)
        if (!best || d < best.d) best = { p, d }
      }
      return best?.p
    })()
    const eOut = edge && streets(lotOut, edge), eIn = edge && streets(edge, lotIn)
    const far = bz => Object.assign(route([fromBay(bz), ...offRoad(lotOut, eOut.from), ...eOut.pieces]), { edgeOut: true })
    const farHem = bz => Object.assign(route([...eIn.pieces, ...offRoad(eIn.to, lotIn), toBay(bz)]), { edgeIn: true })
    if (eOut && eIn) {
      routes.lastbil = bays.map((bz, i) => snigel && i % 2 === 0 ? snigel.there(bz) : far(bz))
      routes.lastbilHem = bays.map((bz, i) => snigel && i % 2 === 0 ? snigel.back(bz) : farHem(bz))
    } else if (snigel) {
      routes.lastbil = bays.map(bz => snigel.there(bz)); routes.lastbilHem = bays.map(bz => snigel.back(bz))
    }
  }

  // ----- Box Schakt's dump trucks -----
  // every trip starts at the loading spot in the yard (as on the board: on the gravel, 'field' pieces with points of
  // their own, a unit apart), out through the gate and on to the street nearest it
  const Y = SCHAKT_YARD
  const yardPts = corners => {
    const pts = []
    for (let k = 1; k < corners.length; k++) {
      const [a, b] = [corners[k - 1], corners[k]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))
      for (let i = k > 1 ? 1 : 0; i <= n; i++) pts.push(schaktAt(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)))
    }
    return pts
  }
  const yardZ = p => { const [ox, oz] = SITES.schakt, c = Math.cos(SITES.schaktA), s = Math.sin(SITES.schaktA); return (p[0] - ox) * s + (p[1] - oz) * c }
  const smoothK = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
  const laneOut = p => 1.6 * smoothK(Y.home[1], Y.home[1] + 6, yardZ(p))
  const gateL = schaktAt(Y.gate, 28)
  const yardOut = ['field', { pts: yardPts([Y.home, [Y.gate, 28]]) }, null, laneOut]
  // (from the gate to a point, and back from it to the gate)
  const fromYard = to => { const w = streets(gateL, to); return w && [yardOut, ...offRoad(gateL, w.from), ...w.pieces] }
  // the tips (TIPS): each truck to one, along the streets and the spur to its end
  const tipWay = k => ['field', TIPS[k][0], tipEnd(TIPS[k]), 0]
  routes.dumpers = {}
  for (const k of Object.keys(TIPS)) {
    const w = fromYard(TIPS[k][0])
    if (w) routes.dumpers[k] = route([...w, tipWay(k)])
  }
  // the drivers' rest without coffee: each parks in a bay of its own in the yard; the loading spot and the dock as on
  // the board
  routes.yard = Array.from({ length: Y.bays }, (_, i) => {
    const bz = Y.z0 - i * Y.w
    return Object.assign(route([['field', { pts: yardPts([Y.home, [Y.home[0], Y.cross], [Y.aisle, Y.cross], [Y.aisle, bz], [Y.bayX, bz]].filter((p, k, a) => !k || Math.hypot(p[0] - a[k - 1][0], p[1] - a[k - 1][1]) > .5)) }, null, 0]]), { rest: true, yard: true })
  })
  routes.loadAt = schaktAt(...Y.home)
  const d0 = schaktAt(0, 0), d1 = schaktAt(1, 0)
  routes.dock = { s: Y.dock[1] - Y.home[1], at: schaktAt(...Y.dock[0]), dir: [d1[0] - d0[0], d1[1] - d0[1]] }
  // the building sites (HAULS): along the streets to where its haul track leaves the road, and along it
  routes.jobs = {}
  for (const [id, h] of Object.entries(HAULS)) {
    const w = fromYard(h[0])
    if (!w) continue
    const room = HAUL_ROOM[id] ?? (Math.hypot(haulEnd(h)[0] - h[0][0], haulEnd(h)[1] - h[0][1]) >= 45 ? 2 : 1)
    routes.jobs[id] = Object.assign(route([...w, ['field', h[0], haulEnd(h), 0]]), { job: true, room })
  }
  // coffee at Biltema: to the street nearest the car park, in along the lane in front of the bays and nose in to one
  // (as on the board: backOut, where it reverses out to)
  {
    const [ox, oz] = SITES.biltema, a = SITES.biltemaA, c = Math.cos(a), s = Math.sin(a)
    const bilAt = (lx, lz) => [ox + lx * c + lz * s, oz - lx * s + lz * c], bilY = L.height(ox, oz) + ROAD_UP
    const gate = bilAt(-1, 22), sw = streets(gateL, gate)
    if (sw) routes.coffee = Array.from({ length: 10 }, (_, i) => {
      const bx = -12.6 + i * 3.2, onLot = [...track(gate, bilAt(bx, 15)), ...track(bilAt(bx, 15), bilAt(bx, 7)).slice(1)].map(p => Object.assign(p, { y: bilY }))
      const Q = route([yardOut, ...offRoad(gateL, sw.from), ...sw.pieces, ...offRoad(sw.to, gate), ['lot', { pts: onLot }, null, 0]])
      return Object.assign(Q, { coffee: true, rest: true, backOut: { via: bilAt(Math.max(bx - 2, -11), 17.2), s: Q.len - 12.5 } })
    })
  }
  // the gravel run to Hax: from the yard along the streets to Hax Bil & Plåt's (vehicles.hax drives it out and back)
  { const w = fromYard(SITES.haxGarage); if (w) routes.hax = route(w) }
  // (debug mode: what each route is for, as infra.js names them)
  const goal = (Q, g, back, id) => { if (!Q) return; Q.goal ??= g; if (back) Q.goalBack ??= back; if (id) Q.routeId ??= id }
  ;(routes.lastbil ?? []).forEach((Q, i) => goal(Q, Q.edgeOut ? 'Mot Kotka, av kartan' : 'Snigel: lossar bränsle', 'Hem till Kullo åkeri', `TANK:${Q.edgeOut ? 'kotka' : 'snigel'}-${i + 1}`))
  ;(routes.lastbilHem ?? []).forEach((Q, i) => goal(Q, 'Hem till Kullo åkeri', null, `TANK:hem-${i + 1}`))
  const TIP_NAMES = { skoldvik: 'Sköldvik', tjusterby: 'Tjusterby', borga: 'Borgå', hindhar: 'Hindhår' }
  for (const [k, Q] of Object.entries(routes.dumpers)) goal(Q, `Tippar i ${TIP_NAMES[k] ?? k}`, 'Hem till Box Schakt, lastar', `DUMP:${k}`)
  routes.coffee?.forEach((Q, i) => goal(Q, 'Fika på Biltema', 'Från fikat', `DUMP:fika-${i + 1}`))
  routes.yard.forEach((Q, i) => goal(Q, 'Vilar på gården', 'Från gården', `DUMP:gård-${i + 1}`))
  return routes
}
