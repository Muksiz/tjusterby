// The map editor's changes to the main map (the junction editor's Vägar and Hus modes, src/devtools/junctionedit.js,
// developer mode): roads dragged and houses moved by hand, kept in src/world/mapedits.json and applied as the map
// loads, after the junction tunings (junctiontune.js) and before anything else reads the roads or the houses.
// No DOM or three.js.
//
// The file, by board: { main: { roads: [edit], houses: [edit] } }, each list applied in order, each edit found by
// where the thing it changes stood when it was made, so a later change to the import still finds most of them:
// - roads: { op: 'move', at, to }: the node at `at` moved to `to` (its roads bent along, junctiontune.js moveNode);
//          { op: 'point', at }: a point put on the road through `at`, to bend it by (no change to the road itself);
//          { op: 'bend', at, to }: the road through `at` pulled to `to` there, smoothly, its ends where they were, and
//            only as far as the points on it either side (or its ends): a point dragged shapes the road between its
//            neighbours, as a curve's control point;
//          { op: 'corner', at, i, f }: the junction at `at`, its kerb corner i reaching f times as far round (the
//            junction editor's corner tuning, roadgeom.js reachOf);
//          { op: 'round', at, r }: the bend at the node at `at`, where just two roads meet end to end, rounded: each
//            cut r along from it and a curve laid between (written by hand: K79, once its road to K196 was laid
//            straight across the corner);
//          { op: 'lift', at, dy }: the junction or the road at `at` dy higher (lower: under 0) there, eased out either way:
//            well over the ground it is a bridge; set with the mouse (last: true) it is done after the roads are graded, by lastRoads;
//          { op: 'angle', at, end, a }: the road through `at` turned by a (radians) where it ends at the node by `end`, the
//            road eased back to its old line further on (turnEnd); one that runs straight on through the node turns on both sides;
//          { op: 'lift', at, dy, flat?, far? } on the motorway: raised, level for flat either side and eased out over far,
//            its ramps' lanes with it;
//          { op: 'remove', at }: the road through `at` taken away as the player's bulldozer does it (roadgraph.js bulldoze),
//            and gone from the vehicles' network too: done by lateRoads;
//          { op: 'even', at, to? }: the road from `at` to `to` (its own piece, or further on along the same street) at one
//            even slope; a ramp's whole way from its lane to its other end, without `to`
//          { op: 'fork', at }: the junction where a road ends in two ramps: each goes on from its own half of the road
//          { op: 'build', type, at, to, via?, on?, under? (beneath a bridge it crosses, not over it), over? (over every road it crosses, no junctions) }: a new road of a type (roadgraph.js TYPES) from `at` through the points via to
//            `to`, joined to the roads it starts, ends or crosses at as the player's road tool does it (buildRoad), and with handles
//            put on it at via (pts: true): by lateRoads too, and so is every other edit made with the mouse (late: true), on the network as it was drawn;
//          { op: 'type', at, type, all? }: the road through `at` made another type (roadgraph.js TYPES), as far as the
//            junctions either side, or its whole street (all: true);
//          { op: 'straight', at }: the road through `at` laid straight between its ends (written by hand in the file:
//            K196's road to K79, once both junctions were moved).
//   and, written by hand too, for junctions laid out anew:
//          { op: 'gone', at }: the road through `at` taken away, and a node it leaves with just two roads of one street
//            welded: the two one road again;
//          { op: 'merge', at, into }: the node at `at` moved onto the one at `into`, the road between them dropped and
//            the others joined there (two junctions side by side made one);
//          { op: 'join', at, end, to }: the road through `at` taken off the node at `end` and joined to the road at `to`
//            instead, a new junction made there (one arm of a crowded junction moved along to one of its own);
//          { op: 'lay', at, pts }: the road through `at` relaid as a smooth curve through pts ([x, z], or [x, z, y] with
//            a height too), from its point nearest the first to its point nearest the last (from its end, where that is
//            within a few units); the rest of it as it was;
//          { op: 'ramp', at, from, pts, to }: the motorway ramp through `at` built again from where its lane starts beside
//            the motorway (`from`), through pts, to the road at `to`, joined there (a junction made where there is none).
// A road is its middle line: its two sides are drawn from it at its width (roadgeom.js), so they stay parallel
// whichever is dragged.
// - houses: { at, to?, a?, s?, gone? }: the house standing at `at` moved to `to`, turned to `a` (radians), made s times as big,
//   or taken away; the other buildings, and new ones, by the edits in buildingedit.js, made later than these.
// - lanes: { at, add: true, kind, pts }: a new small road; and { at, gone } | { at, cut: [p, q] } | { at, pts } | { at, kind }: the small road (lanes.js) nearest `at` taken
//   away, its stretch between the points nearest p and q taken out of it, laid through pts instead, or made another kind
//   (KINDS' names).
// Points are [x, z]. An edit that finds nothing is skipped and reported.
// A motorway is never changed here, and a ramp only past its lane beside the motorway (freeOf).
import EDITS from './mapedits.json'
import { moveNode } from './junctiontune.js'
import { TYPES, bulldoze, fromNode, splitSeg, rampMerge, motorwayAt, farFrom, nearestOn, segsAt, snapAt, buildRoad, curveThrough, LAY_STEP, RoadError, lenOf } from './roadgraph.js'
import { KIND, KINDS } from './lanes.js'
import { spaced } from './rail.js'
import { finish } from './slices.js'

const NODE_NEAR = 3, ROAD_NEAR = 4, HOUSE_NEAR = 2, POINT_NEAR = 2, LANE_NEAR = 2
// (how far either side of its middle a road can be taken: anywhere on it, its sides too)
export const halfOf = seg => (TYPES[seg.type]?.w ?? 6) / 2 + 1.5
// (a bend reaches this far along the road each way at least, and this many times how far it was pulled)
const BEND_MIN = 15, BEND_K = 2.5, STEP = 2

export const editsOf = (board, table = EDITS) => ({ roads: table[board]?.roads ?? [], houses: table[board]?.houses ?? [], lanes: table[board]?.lanes ?? [] })

// the node nearest p within r
export function nodeNear(N, p, r = NODE_NEAR) {
  let best = null, bd = r
  for (const nd of Object.values(N.nodes)) { const d = Math.hypot(nd.x - p[0], nd.z - p[1]); if (d < bd) { bd = d; best = nd } }
  return best
}
// how far along the line P its point k is
function alongTo(P, k) {
  let s = 0
  for (let i = 1; i <= k; i++) { const dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1]; s += Math.sqrt(dx * dx + dz * dz) }
  return s
}
// the segment passing nearest p within r (a number, or seg → number): { seg, s (how far along it), d }; only seg's,
// given one
export function roadNear(N, p, r = ROAD_NEAR, only = null) {
  let best = null
  for (const seg of only ? [only] : Object.values(N.segs)) {
    const rr = typeof r === 'function' ? r(seg) : r
    if (!(rr > 0)) continue
    const P = seg.pts
    // (Math.hypot only for a piece that may be near enough, by its squared distance with a hair to spare for rounding)
    // (the pieces that pass nowhere near told by the box round each: it is asked once for every edit, of the whole map)
    let most = Math.min(rr, best?.d ?? Infinity), near = most * most * (1 + 1e-9), m = most + 1e-6
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i]
      if ((a[0] < p[0] - m && b[0] < p[0] - m) || (a[0] > p[0] + m && b[0] > p[0] + m) || (a[1] < p[1] - m && b[1] < p[1] - m) || (a[1] > p[1] + m && b[1] > p[1] + m)) continue
      const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz, l = Math.sqrt(l2)
      const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2)) : 0
      const ex = a[0] + dx * t - p[0], ez = a[1] + dz * t - p[1]
      if (ex * ex + ez * ez <= near) {
        const d = Math.hypot(ex, ez)
        if (d < most) { best = { seg, s: alongTo(P, i - 1) + l * t, d }; most = d; near = d * d * (1 + 1e-9); m = d + 1e-6 }
      }
    }
  }
  return best
}

// Pulls segment seg's point s along it by (dx, dz): every point within reach moved by a smooth share of it (all of it
// at s, none at the reach's ends), and none at the segment's own ends, which stay with their nodes. Points are added
// every STEP over the stretch it bends, so a long straight with two points curves too. Returns the reach.
// reach: a number, or [back, ahead] (how far it reaches towards the start and towards the end)
// (dy: its height changed too)
export function bendSeg(seg, s, dx, dz, reach = Math.max(BEND_MIN, Math.hypot(dx, dz) * BEND_K), dy = 0) {
  const [back, ahead] = Array.isArray(reach) ? reach : [reach, reach], far = Math.max(back, ahead)
  const P = seg.pts, out = [P[0]]
  let at = 0
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1])
    // (more points where the bend reaches)
    if (at + l > s - back && at < s + ahead && l > STEP) {
      const n = Math.ceil(l / STEP)
      for (let k = 1; k < n; k++) { const t = k / n; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (a[2] ?? 0) + ((b[2] ?? 0) - (a[2] ?? 0)) * t]) }
    }
    out.push(b)
    at += l
  }
  const total = at, along = [0]
  // (how far along each point is, before any moves)
  for (let i = 1; i < out.length; i++) along.push(along[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]))
  for (let i = 1; i < out.length - 1; i++) {
    const si = along[i], f = si < s ? (s - si) / back : (si - s) / ahead
    if (!(f < 1)) continue
    // (eased to nothing at the reach's ends, and at the segment's own ends)
    const end = Math.min(1, Math.min(si, total - si) / Math.min(far * .5, total / 4))
    const w = (1 + Math.cos(Math.PI * f)) / 2 * end * end * (3 - 2 * end)
    out[i] = [out[i][0] + dx * w, out[i][1] + dz * w, (out[i][2] ?? 0) + dy * w]
  }
  seg.pts = out
  return far
}

// ----- the angle a road ends at -----
// how far out from a road's end its handle is, and how far along the road a turn of a radians is eased out over
export const ANGLE_OUT = 12
const turnReach = a => 30 + 30 * Math.abs(a), TURN_MIN = 5
// the way the line P leaves its end (atA: its first point's, else its last's): radians, atan2(dz, dx)
export function endHeading(P, atA) {
  const Q = atA ? P : [...P].reverse(), e = Q[0], o = Q.find(p => gap(p, e) > 1.5) ?? Q.at(-1)
  return Math.atan2(o[1] - e[1], o[0] - e[0])
}
// the line P turned by a where it ends, about that end, so it leaves it a radians round, and bends back to where it ran:
// every point turned by a share of it, eased so the bend back is a third as sharp. far: how much of it may be changed.
export function turnEnd(P, atA, a, far = Infinity) {
  const Q = atA ? P : [...P].reverse(), e = Q[0], total = lenOf(Q), R = Math.min(far, total, turnReach(a))
  const out = [e]
  let at = 0
  for (let i = 1; i < Q.length; i++) {
    const p = Q[i - 1], q = Q[i], l = gap(p, q), n = at < R ? Math.max(1, Math.ceil(l / STEP)) : 1
    for (let k = 1; k <= n; k++) {
      const t = k / n, s = at + l * t, g = k === n ? q : [0, 1, 2].slice(0, q.length).map(c => p[c] + (q[c] - p[c]) * t)
      if (s >= R) { out.push(g); continue }
      const w = a * (1 - s / R) ** 2, c = Math.cos(w), d = Math.sin(w), x = g[0] - e[0], z = g[1] - e[1]
      out.push([e[0] + x * c - z * d, e[1] + x * d + z * c, ...g.slice(2)])
    }
    at += l
  }
  return atA ? out : out.reverse()
}
// the ends that turn with segment seg's at node nid: [{ seg, atA, far }], the other's too where the road runs
// straight on through the node, so it gets no kink; null for the motorway, a ramp's end beside it, and a stub
// (all: the segments at the node, when known)
export function turnsWith(N, seg, nid, all = segsAt(N, nid)) {
  const free = (s, atA) => { const f = freeOf(s), L = f && lenOf(s.pts); return f && L > TURN_MIN && (atA ? f[0] < .01 : L - f[1] < .01) ? { seg: s, atA, far: atA ? f[1] : L - f[0] } : null }
  const me = free(seg, seg.a === nid)
  if (!me || N.nodes[nid].kind === 'merge') return null
  // (the one it runs straight on in, within about 20 degrees)
  const h = endHeading(seg.pts, me.atA), off = s => Math.cos(h - endHeading(s.pts, s.a === nid)) + 1
  const on = all.filter(s => s !== seg && s.a !== s.b && off(s) < .06).sort((p, q) => off(p) - off(q))[0]
  if (!on) return [me]
  const other = free(on, on.a === nid)
  return other && [me, other]
}
function turnRoad(N, e) {
  const nd = nodeNear(N, e.end), mine = nd && segsAt(N, nd.id).map(s => roadNear(N, e.at, halfOf, s)).filter(Boolean).sort((p, q) => p.d - q.d)[0]?.seg
  const ends = mine && Number.isFinite(e.a) && turnsWith(N, mine, nd.id)
  if (!ends) return null
  for (const { seg, atA, far } of ends) {
    const before = pointsOn(N, seg).map(p => [p.k, seg.id, p.s])
    seg.pts = turnEnd(seg.pts, atA, e.a, far)
    seg.pushed = true
    keepPoints(N, [seg.id], before)
  }
  return { changed: ends.map(o => o.seg.id), nodes: [...new Set(ends.flatMap(o => [o.seg.a, o.seg.b]))] }
}

// ----- the points put on roads (N.points: [x, z] each, kept on its road as the roads change) -----
const pointsOf = N => (N.points ??= [])
// where each point on seg is along it, by distance: [{ k (its index in N.points), s }]
export function pointsOn(N, seg) {
  const out = []
  pointsOf(N).forEach((q, k) => { const h = roadNear(N, q, POINT_NEAR, seg); if (h) out.push({ k, s: h.s }) })
  return out.sort((a, b) => a.s - b.s)
}
// the point on segment seg's line s along it
export function pointAlong(seg, s) {
  const P = seg.pts
  let at = 0
  for (let i = 1; i < P.length; i++) {
    const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])
    if (at + l >= s || i === P.length - 1) { const t = l ? Math.max(0, Math.min(1, (s - at) / l)) : 0; return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t] }
    at += l
  }
  return [P[0][0], P[0][1]]
}
// the points on the segments changed put back on their roads, where they now run
function keepPoints(N, ids, before) {
  for (const [k, sid, s] of before) if (ids.includes(sid) && N.segs[sid]) pointsOf(N)[k] = pointAlong(N.segs[sid], s)
}

// how much of segment seg may be changed, [from, to] along it: all of it, but on a ramp only what lies past its lane
// beside the motorway (its points there carry the lane's edges as a fourth); null for a motorway
export function freeOf(seg) {
  if (seg.type === 'motorvag') return null
  // (from either end, as far as the lane runs without a break)
  const P = seg.pts, n = P.length, step = i => Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])
  let lo = 0, hi = lenOf(seg.pts)
  for (let i = 1; i < n && P[i - 1][3] && P[i][3]; i++) lo += step(i)
  for (let i = n - 1; i > 0 && P[i][3] && P[i - 1][3]; i--) hi -= step(i)
  return hi - lo > 2 ? [lo, hi] : null
}
// a reach ([back, ahead] of s along seg) kept to what may be changed; null where s itself may not
export function reachIn(seg, s, reach) {
  const f = freeOf(seg)
  return f && s > f[0] + 1 && s < f[1] - 1 ? [Math.min(reach[0], s - f[0]), Math.min(reach[1], f[1] - s)] : null
}
// the road at `at` lifted by dy (the 'lift' edit): the junction there with its roads eased to it, else the road alone.
// LIFT_K: over how many times the lift it is eased out, so a bridge's ways up are never steeper than about 1 in 6
const LIFT_MIN = 20, LIFT_K = 10
function liftRoad(N, e) {
  const far = Math.max(LIFT_MIN, Math.abs(e.dy) * LIFT_K), nd = nodeNear(N, e.at)
  if (nd) {
    const segs = segsAt(N, nd.id)
    if (!segs.length || nd.kind === 'merge' || segs.some(s => !freeOf(s))) return null
    nd.y = (nd.y ?? 0) + e.dy
    for (const seg of segs) for (const atA of [true, false]) {
      if ((atA ? seg.a : seg.b) !== nd.id) continue
      const [lo, hi] = freeOf(seg), L = lenOf(seg.pts), r = Math.min(far, atA ? hi : L - lo), P = seg.pts
      let s = 0
      P.forEach((p, i) => {
        if (i) s += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1])
        const f = (atA ? s : L - s) / r
        if (f < 1) p[2] = (p[2] ?? 0) + e.dy * (1 + Math.cos(Math.PI * f)) / 2
      })
    }
    return { changed: segs.map(s => s.id), nodes: [nd.id] }
  }
  const hit = roadNear(N, e.at, halfOf)
  if (hit?.seg.type === 'motorvag') return liftMotorway(N, hit, e)
  const reach = hit && reachIn(hit.seg, hit.s, [far, far])
  if (!reach) return null
  bendSeg(hit.seg, hit.s, 0, 0, reach, e.dy)
  return { changed: [hit.seg.id], nodes: [] }
}

// The motorway raised by e.dy round s: level with that for flat either side, eased out over far more. The lanes its ramps
// run along it on stay level with it, and each ramp is eased from there to its own height
const M_FAR = 16
function liftMotorway(N, { seg, s }, e) {
  const flat = e.flat ?? 0, far = e.far ?? Math.max(40, Math.abs(e.dy) * M_FAR)
  const f = at => { const d = (Math.abs(at - s) - flat) / far; return d <= 0 ? 1 : d < 1 ? (1 + Math.cos(Math.PI * d)) / 2 : 0 }
  const L = lenOf(seg.pts)
  if (s - flat - far < 0 || s + flat + far > L) return null
  let at = 0
  const line = seg.pts.map(p => [...p]), changed = [seg.id], nodes = []
  seg.pts.forEach((p, i) => { if (i) at += gap(p, line[i - 1]); p[2] += e.dy * f(at) })
  for (const r of Object.values(N.segs)) {
    const m = r.type === 'ramp' && [r.a, r.b].find(id => N.nodes[id].kind === 'merge')
    if (!m || nearestOn(line, r.pts[r.a === m ? 0 : r.pts.length - 1]).d > TYPES.motorvag.w) continue
    const P = r.a === m ? r.pts : [...r.pts].reverse(), up = p => e.dy * f(nearestOn(line, p).s), len = lenOf(r.pts)
    let d = 0, k = P.findIndex(p => !p[3])
    if (k < 1) k = 1
    const dy = up(P[k - 1]), out = Math.min(len * .9, Math.max(LIFT_MIN, Math.abs(dy) * LIFT_K))
    if (!P.slice(0, k).some(p => Math.abs(up(p)) > .01)) continue
    let lane = 0
    P.forEach((p, i) => {
      if (i) d += gap(p, P[i - 1])
      if (i < k) { lane = d; const v = up(p); p[2] += v; p[3]?.forEach(q => { q[2] += v }) }
      else { const t = (d - lane) / Math.min(out, len - lane); if (t < 1) p[2] += dy * (1 + Math.cos(Math.PI * t)) / 2 }
    })
    N.nodes[m].y = P[0][2]
    changed.push(r.id); nodes.push(m)
  }
  return { changed, nodes }
}

// a road built as drawn (the 'build' edit). An end drawn onto a road (on: [the first, the last]; a ramp's always) is
// joined to it though it lies a little off by now: roads are eased, and edited, between the drawing and the next load
const JOINS = [undefined, 1.5, 3, 5, 7]
function buildJoined(N, e, env) {
  const env1 = { ...env, free: true, under: !!e.under, over: !!e.over }, off = [e.at, e.to].map(p => { const m = e.type === 'ramp' && motorwayAt(N, p, TYPES.motorvag.w / 2 + 3); return m ? gap(p, m.at) : Infinity })
  // (a ramp has one end on the motorway, the nearer: the other may lie under the motorway's bridge, on the road there)
  const met = off.map((d, i) => e.type === 'ramp' ? d > off[1 - i] || d === Infinity : !!e.on?.[i])
  const open = s => !s.node && !s.seg
  for (const r of JOINS) {
    const [a, b] = [e.at, e.to].map((p, i) => snapAt(N, p, met[i] ? r : undefined))
    if ((met[0] && open(a)) || (met[1] && open(b))) continue
    try {
      const c = buildRoad(N, e.type, a, b, e.via ?? null, env1, e.street ?? null)
      for (const s of [a, b]) if (N.nodes[s.node]?.kind === 'ring') fromRing(N, c.segs, N.nodes[s.node])
      return c
    } catch (err) { if (!(err instanceof RoadError)) throw err }
  }
  return buildRoad(N, e.type, snapAt(N, e.at), snapAt(N, e.to), e.via ?? null, env1, e.street ?? null)
}

// a new road's piece at a roundabout: from just inside its edge, not from its middle (as lots.js layRingArm lays its arms)
function fromRing(N, ids, nd) {
  const ro = nd.ring.ro - 1.5
  for (const id of ids) {
    const s = N.segs[id]
    if (!s || (s.a !== nd.id && s.b !== nd.id)) continue
    const P = s.a === nd.id ? s.pts : [...s.pts].reverse(), k = P.findIndex(p => Math.hypot(p[0] - nd.x, p[1] - nd.z) > ro)
    if (k < 1) continue
    const p = P[k], d = Math.hypot(p[0] - nd.x, p[1] - nd.z), cut = [[nd.x + (p[0] - nd.x) / d * ro, nd.z + (p[1] - nd.z) / d * ro, nd.y ?? p[2]], ...P.slice(k)]
    s.pts = s.a === nd.id ? cut : cut.reverse()
  }
}
// The road (or roundabout) that p, the end of a road w wide, lies against though not on its middle, as snapAt gives it, or
// null: an end left there is meant to join it. not: a piece it is not to be
export function besideRoad(N, p, w, not = null) {
  const ring = Object.values(N.nodes).find(n => n.kind === 'ring' && Math.hypot(n.x - p[0], n.z - p[1]) < n.ring.ro + w / 2 + 1)
  if (ring) return { node: ring.id, at: [ring.x, ring.z] }
  const hit = roadNear(N, p, s => s === not || TYPES[s.type].kind !== 'road' ? 0 : halfOf(s) + w / 2 + 1)
  if (!hit) return null
  const q = pointAlong(hit.seg, hit.s), nd = [hit.seg.a, hit.seg.b].map(id => N.nodes[id]).find(n => n && n.kind !== 'ring' && Math.hypot(n.x - q[0], n.z - q[1]) < 3)
  return nd ? { node: nd.id, at: [nd.x, nd.z] } : { seg: hit.seg.id, at: [q[0], q[1]] }
}

// The heights of the road from `at` to `to` laid on one even slope between those there now (the 'even' edit), over the
// pieces of the same street between them; a ramp's from its lane beside the motorway to its other end, leaving the lane
// the way it goes there
function even(N, { at, to }) {
  const hit = roadNear(N, at, halfOf)
  if (!hit) return null
  if (hit.seg.type === 'ramp' && !to) {
    const P = N.nodes[hit.seg.a].kind === 'merge' ? hit.seg.pts : [...hit.seg.pts].reverse(), k = P.findLastIndex(p => p[3])
    if (k < 1) return null
    const S = P.map((_, i) => lenTo(P, i) - lenTo(P, k)), L = S[P.length - 1], y0 = P[k][2], y1 = P[P.length - 1][2], m1 = (y1 - y0) / L
    const m0 = Math.max(-.12, Math.min(.12, (P[k][2] - P[k - 1][2]) / (S[k] - S[k - 1] || 1)))
    P.forEach((p, i) => { if (i <= k) return; const s = S[i], t = Math.min(1, s / 24); p[2] = y0 + m1 * s + (m0 - m1) * s * (1 - t) ** 2 })
    return { changed: [hit.seg.id], nodes: [] }
  }
  const end = to && roadNear(N, to, halfOf)
  if (!end) return null
  // (the pieces of the street from one to the other, the fewest)
  let way = null
  const next = [[hit.seg]], seen = new Set([hit.seg.id])
  while (next.length && !way) {
    const path = next.shift(), last = path[path.length - 1]
    if (last === end.seg) { way = path; break }
    for (const nid of [last.a, last.b]) for (const s of segsAt(N, nid)) if (s.street === hit.seg.street && !seen.has(s.id)) { seen.add(s.id); next.push([...path, s]) }
  }
  if (!way) return null
  // (each piece's points in the order of the way)
  const lines = way.map((s, i) => { const other = way[i + 1] ?? way[i - 1]; const on = other && [other.a, other.b].includes(way[i + 1] ? s.a : s.b); return on || (!other && hit.s > end.s) ? [...s.pts].reverse() : s.pts })
  const all = lines.flat(), d = p => q => Math.hypot(p[0] - q[0], p[1] - q[1]), near = p => { const f = d(p); return all.reduce((b, q, i) => f(q) < f(all[b]) ? i : b, 0) }
  const i0 = near(at), i1 = near(to), S = [0]
  for (let i = 1; i < all.length; i++) S.push(S[i - 1] + gap(all[i], all[i - 1]))
  if (i1 <= i0) return null
  const y0 = all[i0][2], y1 = all[i1][2]
  for (let i = i0; i <= i1; i++) all[i][2] = y0 + (y1 - y0) * (S[i] - S[i0]) / (S[i1] - S[i0] || 1)
  const nodes = []
  for (const s of way) for (const [nid, p] of [[s.a, s.pts[0]], [s.b, s.pts[s.pts.length - 1]]]) {
    if (!all.slice(i0, i1 + 1).includes(p) || nodes.includes(nid)) continue
    const by = p[2] - N.nodes[nid].y
    N.nodes[nid].y = p[2]; nodes.push(nid)
    for (const o of segsAt(N, nid)) if (!way.includes(o)) { const Q = o.a === nid ? o.pts : [...o.pts].reverse(), L = lenOf(o.pts), out = Math.min(20, L); Q.forEach((q, i) => { const s = lenTo(Q, i); if (s < out && !q[3]) q[2] += by * (1 + Math.cos(Math.PI * s / out)) / 2 }) }
  }
  return { changed: way.map(s => s.id), nodes }
}

// The road that ends at the junction at `at`, where two ramps begin, split in two there (the 'fork' edit): each ramp starts
// beside the road's middle, in its own lane, the way the road runs, and comes over to its own line within FORK. The
// ramps' own first points lie beside the node then (roadgeom.js nodeShape draws nothing between them)
const FORK = 16, FORK_OUT = 1.65
function fork(N, at) {
  const nd = nodeNear(N, at, 2), segs = nd ? segsAt(N, nd.id) : [], ramps = segs.filter(s => s.type === 'ramp'), road = segs.find(s => s.type !== 'ramp')
  if (segs.length !== 3 || ramps.length !== 2 || ramps.some(s => lenOf(s.pts) <= FORK + 1)) return null
  const R = fromNode(road, nd.id), q = pointAlongLine(R, 4), l = gap([nd.x, nd.z], q) || 1, d = [(nd.x - q[0]) / l, (nd.z - q[1]) / l], n = [-d[1], d[0]]
  const out = s => { const p = pointAlongLine(fromNode(s, nd.id), FORK); return (p[0] - nd.x) * n[0] + (p[1] - nd.z) * n[1] }
  ramps.sort((a, b) => out(a) - out(b)).forEach((s, i) => {
    const P = fromNode(s, nd.id), side = i ? FORK_OUT : -FORK_OUT, k = P.findIndex((p, j) => lenTo(P, j) > FORK)
    const start = [nd.x + n[0] * side, nd.z + n[1] * side, nd.y], on = [start[0] + d[0] * 3, start[1] + d[1] * 3, pointAlongLine(P, 3)[2]]
    const line = [...curveThrough([start, on, P[k].slice(0, 3)], [start[0] - d[0], start[1] - d[1], nd.y], P[k + 1].slice(0, 3)), ...P.slice(k + 1)]
    s.pts = s.a === nd.id ? line : line.reverse()
  })
  nd.fork = true
  return { changed: segs.map(s => s.id), nodes: [nd.id] }
}
const lenTo = (P, j) => { let s = 0; for (let i = 1; i <= j; i++) s += gap(P[i], P[i - 1]); return s }
const pointAlongLine = (P, s) => { let at = 0; for (let i = 1; i < P.length; i++) { const l = gap(P[i], P[i - 1]); if (at + l >= s) { const t = (s - at) / l; return P[i].slice(0, 3).map((v, c) => P[i - 1][c] + (v - P[i - 1][c]) * t) } at += l } return P[P.length - 1] }

// one road edit on network N: what it changed ({ changed: [segment ids], nodes: [node ids] }), or null if it found
// nothing where it was made (env: what a new road is planned in, roadgraph.js planRoad)
export function applyRoadEdit(N, e, env = {}) {
  if (e.op === 'build') {
    try {
      const c = buildJoined(N, e, env)
      for (const id of c.segs) N.segs[id].built = true
      // (a road's end that it joined is an end no more: a junction is drawn there)
      const met = [...new Set(c.segs.flatMap(id => [N.segs[id].a, N.segs[id].b]))].filter(id => N.nodes[id]?.kind === 'end' && Object.values(N.segs).filter(s => s.a === id || s.b === id).length > 1)
      for (const id of met) N.nodes[id].kind = 'plain'
      if (met.length) c.nodes = [...new Set([...(c.nodes ?? []), ...met])]
      if (e.pts) for (const p of e.via ?? []) {
        const hit = roadNear(N, p, s => c.segs.includes(s.id) ? 2 : 0)
        if (hit && reachIn(hit.seg, hit.s, [9, 9])) pointsOf(N).push(pointAlong(hit.seg, hit.s))
      }
      return { ...c, changed: c.changed ?? [] }
    } catch (err) { if (err instanceof RoadError) return null; throw err }
  }
  if (e.op === 'fork') return fork(N, e.at)
  if (e.op === 'even') return even(N, e)
  if (e.op === 'corner') {
    const nd = nodeNear(N, e.at)
    if (!nd || !Number.isInteger(e.i) || !(e.f > 0)) return null
    nd.tune ??= { round: 1, corners: {} }
    nd.tune.corners = { ...nd.tune.corners, [e.i]: e.f }
    return { changed: [], nodes: [nd.id] }
  }
  if (e.op === 'type') {
    const hit = roadNear(N, e.at, halfOf), T = TYPES[e.type]
    if (!hit || T?.kind !== 'road' || TYPES[hit.seg.type].kind !== 'road') return null
    const segs = e.all && hit.seg.street ? Object.values(N.segs).filter(s => s.street === hit.seg.street && s.type === hit.seg.type) : [hit.seg]
    for (const s of segs) { s.type = e.type; delete s.w }
    return { changed: segs.map(s => s.id), nodes: [...new Set(segs.flatMap(s => [s.a, s.b]))] }
  }
  if (e.op === 'point') {
    const hit = roadNear(N, e.at, halfOf)
    if (!hit) return null
    pointsOf(N).push(pointAlong(hit.seg, hit.s))
    return { changed: [], nodes: [] }
  }
  if (e.op === 'straight') {
    // (the road under at laid straight between its two ends, its points spread evenly along it; no handles on it)
    const hit = roadNear(N, e.at, halfOf)
    if (!hit) return null
    const P = hit.seg.pts, a = P[0], b = P.at(-1), n = P.length
    for (let i = 1; i < n - 1; i++) { const t = i / (n - 1); for (let c = 0; c < a.length; c++) if (typeof a[c] === 'number' && typeof b[c] === 'number') P[i][c] = a[c] + (b[c] - a[c]) * t }
    hit.seg.pushed = true
    return { changed: [hit.seg.id], nodes: [] }
  }
  if (e.op === 'round') {
    const nd = nodeNear(N, e.at), segs = nd && Object.values(N.segs).filter(s => s.a === nd.id || s.b === nd.id)
    if (!segs || segs.length !== 2 || segs[0] === segs[1] || !(e.r > 0) || !roundBend(nd, segs, e.r)) return null
    segs.forEach(s => { s.pushed = true })
    nd.edited = true
    return { changed: segs.map(s => s.id), nodes: [nd.id] }
  }
  if (e.op === 'gone') {
    const hit = roadNear(N, e.at, halfOf)
    if (!hit) return null
    const { nodes } = bulldoze(N, hit.seg.id)
    return { changed: [], nodes: nodes.filter(id => !weld(N, id)) }
  }
  if (e.op === 'lift') return liftRoad(N, e)
  if (e.op === 'angle') return turnRoad(N, e)
  if (e.op === 'remove') {
    const hit = roadNear(N, e.at, halfOf)
    return hit && hit.seg.type !== 'motorvag' ? bulldoze(N, hit.seg.id) : null
  }
  if (e.op === 'merge') return mergeNodes(N, e)
  if (e.op === 'join') return joinRoad(N, e)
  if (e.op === 'lay') {
    const hit = roadNear(N, e.at, halfOf)
    if (!hit || !(e.pts?.length > 1)) return null
    laySeg(N, hit.seg, e.pts)
    return { changed: [hit.seg.id], nodes: [hit.seg.a, hit.seg.b] }
  }
  if (e.op === 'ramp') return layRamp(N, e)
  const dx = e.to[0] - e.at[0], dz = e.to[1] - e.at[1]
  if (e.op === 'move') {
    const nd = nodeNear(N, e.at)
    if (!nd) return null
    const ids = Object.values(N.segs).filter(s => s.a === nd.id || s.b === nd.id).map(s => s.id)
    // (the points on its roads kept where they are along them)
    const before = ids.flatMap(id => pointsOn(N, N.segs[id]).map(p => [p.k, id, p.s]))
    moveNode(N, nd, dx, dz)
    nd.edited = true
    keepPoints(N, ids, before)
    return { changed: ids, nodes: [nd.id] }
  }
  if (e.op === 'bend') {
    const hit = roadNear(N, e.at, halfOf)
    if (!hit) return null
    const seg = hit.seg, pts = pointsOn(N, seg), total = lenOf(seg.pts)
    // (a point taken is dragged itself; the bend reaches to the points either side of it, or the road's ends)
    const mine = pts.find(p => Math.abs(p.s - hit.s) < POINT_NEAR)
    const s = mine ? mine.s : hit.s
    const prev = pts.filter(p => p.s < s - POINT_NEAR).at(-1)?.s ?? 0, next = pts.find(p => p.s > s + POINT_NEAR)?.s ?? total
    const free = Math.max(BEND_MIN, Math.hypot(dx, dz) * BEND_K)
    const reach = reachIn(seg, s, pts.length ? [Math.max(1, s - prev), Math.max(1, next - s)] : [free, free])
    if (!reach) return null
    const before = pts.filter(p => p !== mine).map(p => [p.k, seg.id, p.s])
    bendSeg(seg, s, dx, dz, reach)
    seg.pushed = true
    // (the others stay where they were along it, the one dragged where it went)
    const after = before.map(([k, id, s0]) => [k, id, s0 + (lenOf(seg.pts) - total) * (s0 > s ? 1 : 0)])
    keepPoints(N, [seg.id], after)
    const to = mine && roadNear(N, [pointsOf(N)[mine.k][0] + dx, pointsOf(N)[mine.k][1] + dz], 99, seg)
    if (to) pointsOf(N)[mine.k] = pointAlong(seg, to.s)
    return { changed: [seg.id], nodes: [seg.a, seg.b] }
  }
  return null
}
// ----- roads laid anew -----
const gap = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1])
export { curveThrough }
// the point (height too) s along the line P
const at3 = (P, s) => {
  for (let i = 1; i < P.length; i++) {
    const l = gap(P[i], P[i - 1])
    if (s <= l || i === P.length - 1) { const t = l ? Math.max(0, Math.min(1, s / l)) : 0; return [0, 1, 2].map(c => (P[i - 1][c] ?? 0) + ((P[i][c] ?? 0) - (P[i - 1][c] ?? 0)) * t) }
    s -= l
  }
}
// heights for the points of pts that have none: spread by the distance along between those that do (the first and last do)
function fillHeights(pts) {
  const s = [0]
  for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + gap(pts[i], pts[i - 1]))
  for (let a = 0; a < pts.length - 1;) {
    let b = a + 1
    while (pts[b][2] == null) b++
    for (let i = a + 1; i < b; i++) pts[i][2] = pts[a][2] + (pts[b][2] - pts[a][2]) * (s[i] - s[a]) / (s[b] - s[a] || 1)
    a = b
  }
  return pts
}
// segment seg relaid through pts (the 'lay' edit, above). NEAR_END: how near a road's end the first or last point means
// the end itself; the curve joins what is left of the old road the way that ran there (LEAD of it either side)
const NEAR_END = 4, LEAD = 5
function laySeg(N, seg, pts) {
  const L = lenOf(seg.pts), old = seg.pts
  const on = p => nearestOn(old, p).s
  let Q = pts.map(p => [...p])
  if (on(Q[0]) > on(Q.at(-1))) Q.reverse()
  const ends = [N.nodes[seg.a], N.nodes[seg.b]].map(nd => [nd.x, nd.z, nd.y ?? 0])
  const from = gap(Q[0], ends[0]) < NEAR_END ? 0 : on(Q[0]), to = gap(Q.at(-1), ends[1]) < NEAR_END ? L : on(Q.at(-1))
  if (from === 0) Q[0] = ends[0]; else Q[0][2] ??= at3(old, from)[2]
  if (to === L) Q[Q.length - 1] = ends[1]; else Q.at(-1)[2] ??= at3(old, to)[2]
  // (heights not given: the old road's as far along it, so it follows the ground as that did)
  const given = Q.some((p, i) => i && i < Q.length - 1 && p[2] != null)
  if (given) fillHeights(Q)
  else Q.forEach((p, i) => { if (i && i < Q.length - 1) p[2] = at3(old, on(p))[2] })
  const curve = curveThrough(Q, from > 0 ? at3(old, Math.max(0, from - LEAD)) : null, to < L ? at3(old, Math.min(L, to + LEAD)) : null)
  const keep = (a, b) => { let s = 0; return old.filter((p, i) => { if (i) s += gap(p, old[i - 1]); return s >= a && s <= b }) }
  seg.pts = [...(from > 0 ? keep(0, from - LAY_STEP / 2) : []), ...curve, ...(to < L ? keep(to + LAY_STEP / 2, L) : [])]
  seg.pushed = true
}
// two roads of one street and type that meet alone at node nid made one, the node gone; whether they were
function weld(N, nid) {
  const segs = segsAt(N, nid)
  if (N.nodes[nid]?.kind !== 'plain' || segs.length !== 2) return false
  const [s, t] = segs
  if (s === t || s.type !== t.type || s.street !== t.street || s.a === s.b || t.a === t.b) return false
  const P = s.b === nid ? s.pts : [...s.pts].reverse(), Q = t.a === nid ? t.pts : [...t.pts].reverse()
  const a = s.b === nid ? s.a : s.b, b = t.a === nid ? t.b : t.a
  Object.assign(s, { a, b, pts: [...P, ...Q.slice(1)] })
  delete N.segs[t.id]; delete N.nodes[nid]
  return true
}
const RING_MIN = 40
function mergeNodes(N, e) {
  const nd = nodeNear(N, e.at), to = nodeNear(N, e.into)
  if (!nd || !to || nd === to) return null
  // (a short piece between them goes; a road that runs from the one round to the other is closed to a ring, in two pieces)
  for (const s of segsAt(N, nd.id)) if (s.a === to.id || s.b === to.id) { if (lenOf(s.pts) > RING_MIN) splitSeg(N, s.id, pointAlongLine(s.pts, lenOf(s.pts) / 2)); else delete N.segs[s.id] }
  moveNode(N, nd, to.x - nd.x, to.z - nd.z)
  const mine = segsAt(N, nd.id)
  for (const s of mine) {
    if (s.a === nd.id) { s.a = to.id; s.pts[0] = [to.x, to.z, to.y ?? 0] }
    if (s.b === nd.id) { s.b = to.id; s.pts[s.pts.length - 1] = [to.x, to.z, to.y ?? 0] }
    s.pushed = true
  }
  delete N.nodes[nd.id]
  to.from ??= [to.x, to.z]
  return { changed: segsAt(N, to.id).map(s => s.id), nodes: [to.id] }
}
function joinRoad(N, e) {
  const hit = roadNear(N, e.at, halfOf), nd = nodeNear(N, e.end)
  if (!hit || !nd || (hit.seg.a !== nd.id && hit.seg.b !== nd.id)) return null
  const seg = hit.seg, on = roadNear(N, e.to, s => s === seg ? 0 : halfOf(s))
  if (!on) return null
  // (a road that already ends right beside the other: not on its own end)
  const by = nodeNear(N, e.to), node = by && by !== nd ? by : splitSeg(N, on.seg.id, e.to), first = seg.a === nd.id, P = seg.pts
  // (its end drawn to the new node, eased as a moved node's: on a node of its own meanwhile, so the others stay)
  const own = { id: nd.id, x: nd.x, z: nd.z }
  moveNode({ segs: { [seg.id]: seg } }, own, node.x - nd.x, node.z - nd.z)
  P[first ? 0 : P.length - 1] = [node.x, node.z, node.y ?? 0]
  seg[first ? 'a' : 'b'] = node.id
  seg.pushed = true
  node.from ??= [node.x, node.z]
  const left = segsAt(N, nd.id).length ? [nd.id] : []
  if (!left.length) delete N.nodes[nd.id]
  return { changed: segsAt(N, node.id).map(s => s.id), nodes: [node.id, ...left.filter(id => !weld(N, id))] }
}
function layRamp(N, e) {
  const hit = roadNear(N, e.at, halfOf), m = motorwayAt(N, e.from, 12)
  if (!hit || hit.seg.type !== 'ramp' || !m) return null
  const MG = rampMerge(N, { seg: m.seg.id, at: m.at }, e.pts[0]), old = hit.seg, street = old.street
  const road = !MG.error && roadNear(N, e.to, seg => seg === old || seg.type === 'motorvag' ? 0 : halfOf(seg))
  if (!road) return null
  const { nodes } = bulldoze(N, old.id)
  nodes.forEach(id => weld(N, id))
  // (the junction where it meets the road: one there already, else the road split; found again, for the welding above)
  const far = nodeNear(N, e.to) ?? splitSeg(N, roadNear(N, e.to, halfOf).seg.id, e.to)
  const lane = MG.line.slice(0, MG.lane), last = lane.at(-1)
  const Q = fillHeights([[last[0], last[1], last[2]], ...e.pts.map(p => [...p]), [far.x, far.z, far.y ?? 0]])
  const curve = curveThrough(Q, lane.at(-4).slice(0, 3))
  const id = 'n' + ++N.seq.n, [x, z, y] = lane[0]
  N.nodes[id] = { id, x, z, y, kind: 'merge' }
  const sid = 's' + ++N.seq.s
  N.segs[sid] = { ...old, id: sid, a: id, b: far.id, pts: [...lane, ...curve.slice(1)], dir: MG.exit ? 1 : -1, pushed: true }
  ;(N.marks ??= []).push(...MG.marks.map(k => ({ ...k, street: k.street ?? street, by: street })))
  return { changed: [sid, m.seg.id], nodes: [far.id] }
}

// a bend where two roads meet end to end at node nd (segs, its only two) rounded: each road cut r along it from the
// bend, and a curve laid between the cuts (a quadratic through the old corner, so it leaves either road along it), its
// first half on the one road and the other on the other, the node moved to its middle. Whether there was room (each
// road longer than 1.5 r).
const ROUND_STEP = 2
function roundBend(nd, segs, r) {
  // (each road's points from the bend out)
  const outs = segs.map(s => s.a === nd.id ? s.pts : [...s.pts].reverse())
  if (outs.some(P => lenOf(P) < r * 1.5)) return false
  const cuts = outs.map(P => {
    let at = 0
    for (let i = 1; i < P.length; i++) {
      const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])
      if (at + l >= r) { const t = (r - at) / l; return { i, p: P[i - 1].map((v, c) => typeof v === 'number' ? v + (P[i][c] - v) * t : v) } }
      at += l
    }
  })
  const C = outs[0][0], A = cuts[0].p, B = cuts[1].p
  const steps = Math.max(2, Math.ceil(r * 2 / ROUND_STEP)), half = Math.ceil(steps / 2)
  const q = t => A.map((v, c) => typeof v === 'number' ? (1 - t) * (1 - t) * v + 2 * (1 - t) * t * C[c] + t * t * B[c] : v)
  const curve = Array.from({ length: steps + 1 }, (_, k) => q(k / steps))
  const mid = curve[half]
  // (road 0 from the bend's middle out: the curve back to A, then its own points past the cut; road 1 likewise)
  const out0 = [...curve.slice(0, half + 1).reverse(), ...outs[0].slice(cuts[0].i)]
  const out1 = [...curve.slice(half), ...outs[1].slice(cuts[1].i)]
  ;[out0, out1].forEach((P, k) => { const s = segs[k]; s.pts = s.a === nd.id ? P : P.reverse() })
  nd.from ??= [nd.x, nd.z]
  nd.x = mid[0]; nd.z = mid[1]
  return true
}

// a point taken off again (undoing an 'point' edit live): the one nearest p
export function dropPoint(N, p) {
  const P = pointsOf(N)
  let best = -1, bd = POINT_NEAR * 2
  P.forEach((q, k) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; best = k } })
  if (best >= 0) P.splice(best, 1)
  return best >= 0
}

// every road edit of a board on N, in order: the ones not found
export function editNet(...of) { return finish(editNetSteps(...of)) }
// (the same a piece at a time: slices.js)
export function* editNetSteps(N, board, table = EDITS) {
  const missed = []
  for (const e of editsOf(board, table).roads) { if (!late(e) && !applyRoadEdit(N, e)) missed.push(e); yield }
  return missed
}
// What is wrong with a road drawn along line (its points close together or not), w wide, where Östbanan goes: null, or that the railway is
// out in the open there (railD(x, z): how far it is, 99 over a tunnel)
export const acrossRail = (line, w, railD) => spaced(line, 1).some(p => railD(p[0], p[1]) < w / 2 + 6) ? 'Järnvägen går där: dra vägen över en av tunnlarna.' : null
const late = e => e.op === 'remove' || e.op === 'build' || e.late === true
// the roads taken away and the new ones built, once the lots' roads are laid but before the streets are remembered whole
// (roadgraph.js keepWhole), so the vehicles take the new ones; and what was done to the new ones, in order: the ones not
// found
// (missed: those editNet found nothing for, tried again first: a lot's road, lots.js, was not there yet)
export function lateRoads(...of) { return finish(lateRoadsSteps(...of)) }
// (the same a piece at a time: slices.js)
export function* lateRoadsSteps(N, board, table = EDITS, env = {}, missed = []) {
  const lost = []
  for (const e of [...missed, ...editsOf(board, table).roads.filter(e => late(e) && !e.last)]) { if (!applyRoadEdit(N, e, env)) lost.push(e); yield }
  return lost
}
// the heights set with the mouse (last: true), once every road is graded (junctiongrade.js levelJunctions: before it, it evened them
// out again), as they were set: the ones not found
export const lastRoads = (N, board, table = EDITS) => editsOf(board, table).roads.filter(e => e.last && !applyRoadEdit(N, e))
// ----- an edit taken back exactly -----
// the network as text, piece by piece, to tell what a change did to it (netDiff) and to put it back (putBack)
export const netSnap = N => ({ segs: textOf(N.segs), nodes: textOf(N.nodes), marks: JSON.stringify(N.marks ?? null), points: JSON.stringify(N.points ?? null) })
const textOf = o => new Map(Object.entries(o).map(([id, v]) => [id, JSON.stringify(v)]))
// what differs between network N and its snapshot was: { change (as roadgraph.js's changes: segs new, changed, removed,
// nodes), back (what putBack needs: the pieces as they were, null for what was not there) }
export function netDiff(N, was) {
  const now = netSnap(N), back = { segs: {}, nodes: {}, marks: was.marks, points: was.points }, segs = [], changed = [], removed = [], nodes = new Set()
  for (const [id, t] of now.segs) if (was.segs.get(id) !== t) { back.segs[id] = was.segs.get(id) ?? null; (was.segs.has(id) ? changed : segs).push(id) }
  for (const [id, t] of was.segs) if (!now.segs.has(id)) { back.segs[id] = t; removed.push(id); const s = JSON.parse(t); nodes.add(s.a); nodes.add(s.b) }
  for (const id of [...segs, ...changed]) { nodes.add(N.segs[id].a); nodes.add(N.segs[id].b) }
  for (const [id, t] of now.nodes) if (was.nodes.get(id) !== t) { back.nodes[id] = was.nodes.get(id) ?? null; nodes.add(id) }
  for (const [id, t] of was.nodes) if (!now.nodes.has(id)) back.nodes[id] = t
  return { change: { segs, changed, removed, nodes: [...nodes].filter(id => N.nodes[id]) }, back }
}
// N as it was before the change back is of; returns the change that is
export function putBack(N, back) {
  const was = netSnap(N)
  for (const k of ['segs', 'nodes']) for (const [id, t] of Object.entries(back[k])) { if (t == null) delete N[k][id]; else N[k][id] = JSON.parse(t) }
  for (const k of ['marks', 'points']) { const v = JSON.parse(back[k]); if (v) N[k] = v; else delete N[k] }
  return netDiff(N, was).change
}

// the house nearest p within r in a list of houses ({ x, z }): its index, or -1
export function houseNear(houses, p, r = HOUSE_NEAR) {
  let best = -1, bd = r
  houses.forEach((h, i) => { const d = Math.hypot(h.x - p[0], h.z - p[1]); if (d < bd) { bd = d; best = i } })
  return best
}

// a board's house edits on its file's house list (hlist: board.js rows, [kind, x, z, w, d, h, a, …]), in place: the
// edits not found
export function editHouses(hlist, board, table = EDITS) {
  const missed = [], at = hlist.map(r => ({ x: r[1], z: r[2] }))
  for (const e of editsOf(board, table).houses) {
    if (e.id || e.add || e.old) continue
    const i = houseNear(at, e.at)
    if (i < 0) { missed.push(e); continue }
    const r = hlist[i]
    if (e.gone) { r.gone = true; at[i] = { x: NaN, z: NaN }; continue }
    if (e.to) { r.from ??= [r[1], r[2]]; r[1] = e.to[0]; r[2] = e.to[1]; at[i] = { x: e.to[0], z: e.to[1] } }
    if (Number.isFinite(e.a)) r[6] = e.a
    if (e.s > 0) { for (const k of [3, 4, 5]) r[k] *= e.s; if (r[9] > 0) r[9] *= e.s }
    r.edited = true
  }
  for (let i = hlist.length - 1; i >= 0; i--) if (hlist[i].gone) hlist.splice(i, 1)
  return missed
}

// a small road's points P with the one at arc length s pulled by (dx, dz): its end moved, the rest eased after it, where
// s is near an end (to join it to another road); else bent as a road is
const LANE_END = 4
export function bendLane(P, s, dx, dz) {
  const L = lenOf(P), first = s < Math.min(LANE_END, L / 2), last = !first && s > L - Math.min(LANE_END, L / 2)
  if (!first && !last) { const seg = { pts: P.map(p => [p[0], p[1], 0]) }; bendSeg(seg, s, dx, dz); return seg.pts.map(p => [p[0], p[1]]) }
  const far = Math.min(L, Math.max(10, Math.hypot(dx, dz) * BEND_K))
  let at = 0
  return P.map((p, i) => {
    if (i) at += gap(p, P[i - 1])
    const f = (first ? at : L - at) / far, w = f < 1 ? (1 + Math.cos(Math.PI * f)) / 2 : 0
    return [p[0] + dx * w, p[1] + dz * w]
  })
}
// the small road passing nearest p within r: { i (its index), s (how far along it), q (the point on it) }, or null
export function laneNear(lanes, p, r = 3) {
  let best = null, bd = r
  lanes.forEach((l, i) => { const o = nearestOn(l.pts, p); if (o.d < bd) { bd = o.d; best = { i, s: o.s, q: [o.q[0], o.q[1]] } } })
  return best
}

// a board's lane edits on its small roads (lanes.js laneList), in place: the edits not found
export function editLanes(...of) { return finish(editLanesSteps(...of)) }
// (the same a piece at a time: slices.js)
export function* editLanesSteps(lanes, board, table = EDITS) {
  const missed = []
  for (const e of editsOf(board, table).lanes) {
    yield
    if (e.add) { const kind = KIND[e.kind]; lanes.push({ kind, w: KINDS[kind].w, pts: e.pts.map(p => [p[0], p[1]]) }); continue }
    let i = -1, bd = LANE_NEAR
    lanes.forEach((l, k) => { if (farFrom(l.pts, e.at, bd)) return; const d = nearestOn(l.pts, e.at).d; if (d < bd) { bd = d; i = k } })
    if (i < 0) { missed.push(e); continue }
    const l = lanes[i]
    if (e.gone) { lanes.splice(i, 1); continue }
    if (e.pts) l.pts = e.pts.map(p => [p[0], p[1]])
    if (e.kind) { l.kind = KIND[e.kind]; l.w = KINDS[l.kind].w }
    if (e.cut) {
      const [a, b] = e.cut.map(p => nearestOn(l.pts, p).s).sort((x, y) => x - y), L = lenOf(l.pts), P = l.pts
      const along = [0]
      for (let k = 1; k < P.length; k++) along.push(along[k - 1] + gap(P[k], P[k - 1]))
      const part = (s0, s1) => [pointAlong(l, s0), ...P.filter((_, k) => along[k] > s0 + .05 && along[k] < s1 - .05), pointAlong(l, s1)]
      const parts = [[0, a], [b, L]].filter(([s0, s1]) => s1 - s0 > 1).map(([s0, s1]) => ({ ...l, pts: part(s0, s1) }))
      lanes.splice(i, 1, ...parts)
    }
  }
  return missed
}

// two tables of edits, one after the other (the file's, then the ones made since and kept in the browser)
export const joinEdits = (a = {}, b = {}) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => [k, {
  roads: [...(a[k]?.roads ?? []), ...(b[k]?.roads ?? [])], houses: [...(a[k]?.houses ?? []), ...(b[k]?.houses ?? [])],
  lanes: [...(a[k]?.lanes ?? []), ...(b[k]?.lanes ?? [])] }]))
