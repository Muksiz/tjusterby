// Lovisa on the map (issue #148), with no DOM or three.js, for the tests: its places (the import's, from
// the old board's, scripts/worldmap/lovisasites.js), Östbanan's line and the old freight line to Valkom moved from the
// old board, the rubbish trucks' turning loop at Valkom and their way there from Borgå along the streets.
import { SITES as OLD_SITES, RAIL, OLD_RAIL } from '../data-lovisa.js'
import { fromOld } from './scale.js'
import { turningLoop } from './land.js'
import { streetWays } from './fleet.js'

// where the player's road changes on this board are saved (main.js S.roads, roadgraph.js), apart from the main map's
// and the old board's
export const LOVISA_ROADS = 'lovisa'

// Lovisa's places ({ key: [x, z] }, the old board's keys, data-lovisa.js SITES): where the import put them (game),
// else moved from the old board
export function lovisaSites(S, game = {}) {
  return Object.fromEntries(Object.entries(OLD_SITES).map(([k, p]) => [k, game[k] ? [game[k][0], game[k][1]] : fromOld(S, ...p)]))
}
// Östbanan through Lovisa (data-lovisa.js RAIL), and the old line from the north to the harbour (OLD_RAIL)
export const railOf = S => RAIL.map(p => fromOld(S, ...p))
export const freightOf = S => OLD_RAIL.map(p => fromOld(S, ...p))

// the street end at the board's west edge, the way in from Borgå: the westmost of the planner's streets (P, ways.js)
// that end at the edge, or null
export function westEdge(P) {
  let best = null
  for (const r of P.roads ?? []) for (const end of [0, 1]) {
    if (r.ends?.[end] !== 'edge') continue
    const p = end ? r.line.at(-1) : r.line[0]
    if (!best || p[0] < best[0]) best = p
  }
  return best
}

// The rubbish trucks' turning loop at Valkom (land.js turningLoop), beside the street nearest the heaps (at), its middle
// OUT units from the road, as near the heaps as it can be with room for them (its middle at least `room` from theirs),
// on either side of the road (on the left of the way the trucks come from `from`, they turn across it). ok(x, z):
// ground the loop may stand on (land, no road, no house). Tried at points along the street out to 60 units either way
// of the nearest. Returns the loop, or null.
export const OUT = 14
export function valkomLoop(L, P, at, from, { ok = () => true, room = 0 } = {}) {
  const { streets } = streetWays(L, kitless, P)
  const q = P.snap(...at)
  if (!q) return null
  const r = L.net.street?.(q.id) ?? L.net.graph.roads[q.id]
  let best = null
  for (const ds of [0, 12, -12, 24, -24, 36, -36, 48, -48, 60, -60]) {
    const s = q.s + ds
    if (s < 20 || s > r.len - 20) continue
    const Q = pointOnLine(r, s), w = streets(from, Q)
    if (!w) continue
    // (the way the trucks arrive: the street's direction at Q, as the last piece runs)
    const last = w.pieces.at(-1), sgn = Array.isArray(last) && last[0] === q.id ? Math.sign(s - nearS(r, last[1])) || 1 : 1
    const d = dirAt(r, s, sgn), right = [-d[1], d[0]]
    // (x east, z south: [-dz, dx] is on the right of the way)
    for (const k of [1, -1]) {
      const C = [Q[0] + right[0] * OUT * k, Q[1] + right[1] * OUT * k], far = Math.hypot(C[0] - at[0], C[1] - at[1])
      if (far < room || (best && far >= best.far)) continue
      if (![[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7]].every(([u, v]) => ok(C[0] + u, C[1] + v))) continue
      best = { C, far, left: k < 0 }
    }
  }
  return best && turningLoop(q.id, r.line, best.C, -80, best.left)
}

// The rubbish trucks' ways (infra.routes.sopbil, sopbilHem, as world/infra.js builds them on the old board): onto the
// board at `from` along the streets to the loop, round it to tip beside the heaps, and back off the board the same way.
// kit: infra.js routeKit
export function sopRoutes(L, kit, P, lp, from) {
  const { streets } = streetWays(L, kit, P), { route, loopIn, loopOut, loopWays } = kit
  // (by the motorway from its own west end where it can be reached from there both ways, else from `from`)
  const w = [...P.ends ?? []].sort((a, b) => a.p[0] - b.p[0])[0]?.p, at = w && streets(w, lp.road) && streets(lp.road, w) ? w : from
  const inn = streets(at, lp.road), out = streets(lp.road, at)
  if (!inn || !out) return {}
  const sopbil = Object.assign(loopWays(route([...inn.pieces, loopIn(lp)]), null, lp), { edgeIn: true })
  const sopbilHem = Object.assign(loopWays(route([loopOut(lp), ...out.pieces]), lp, null), { edgeOut: true, unload: 8 })
  sopbil.goal = 'Valkom: tömmer soporna'; sopbil.routeId = 'SOP:valkom'
  sopbilHem.goal = 'Av kartan mot Borgå'; sopbilHem.routeId = 'SOP:valkom:hem'
  return { sopbil, sopbilHem }
}

// (the street's point at s, how far along it a point is, and its direction at s, sgn: -1 against its line)
function pointOnLine(r, s) {
  let i = 0
  while (i < r.s.length - 2 && r.s[i + 1] < s) i++
  const a = r.line[i], b = r.line[i + 1], u = (s - r.s[i]) / ((r.s[i + 1] - r.s[i]) || 1)
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]
}
function nearS(r, p) {
  let best = 0, bd = Infinity
  for (let i = 0; i < r.line.length; i++) { const d = Math.hypot(r.line[i][0] - p[0], r.line[i][1] - p[1]); if (d < bd) { bd = d; best = r.s[i] } }
  return best
}
function dirAt(r, s, sgn) {
  const a = pointOnLine(r, Math.max(0, s - 3)), b = pointOnLine(r, Math.min(r.len, s + 3)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  return [(b[0] - a[0]) / l * sgn, (b[1] - a[1]) / l * sgn]
}
// (streetWays only needs ringWay and toRing for the roundabouts on the way; for finding the way, no route is built)
const kitless = { ringWay: () => () => null, toRing: () => [[0, 0]] }
