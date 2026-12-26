// The road network of a board as nodes and segments, in the spirit of Cities: Skylines. No three.js and no DOM: land.js
// builds it, roadmesh.js draws it, roadtool.js changes it, traffic.js drives on the streets it is read into.
//
// A segment runs between two nodes along a line of points [x, z, y] (the first and last at its nodes; at a roundabout
// at the ring's edge). Its type (TYPES) says how wide it is and how it is drawn. A node where three or more segments
// meet is a junction (roadgeom.js works out its asphalt from the segments); two make a join, one a dead end. A node can
// also be a roundabout (ring), a turning circle (turn), the end of a merge lane beside the motorway (merge), or a road's
// way off the board (edge).
//
// Today's roads come from the map's import (public/map/<board>/roads.json, already a network): each keeps its name as
// the street of its segments, so the vehicles' routes, the car parks, the traffic lights and the Hax road find them. The player's changes are a list of actions (build, upgrade, bulldoze),
// replayed on that network every time the board is built (replay), and applied live while playing.
//
// streets(net): the segments read back into whole roads (one per street, split where it is cut), and trafficGraph
// the network as the cars see it.
import { BOARD, clamp, lerp, smooth, crossings } from './geo.js'
import { islandsOf } from './islands.js'

// ---------- road types: each its own look (roadmesh.js) ----------
// w: width; kind: how the traffic and the old code see it ('road', 'e18' for a motorway, 'ramp'); lane: how far out
// from the middle the cars drive; park (a street with parking lanes): its pavement's and parking lane's widths and a
// bay's length
export const TYPES = {
  grus: { name: 'Grusväg', w: 4.8, kind: 'road', lane: 1.25, radius: 10 },
  sten: { name: 'Kullerstensgata', w: 7.6, kind: 'road', lane: 1.95, radius: 10 },
  vag: { name: 'Landsväg', w: 7, kind: 'road', lane: 1.85, radius: 10 },
  // (park: a parking lane each side between the pavement and the traffic: parkingBays)
  gata: { name: 'Stadsgata', w: 18, kind: 'road', lane: 4.1, radius: 12, park: { pave: 1.1, lane: 2.4, bay: 5.6 } },
  // (two lanes each way: everyone keeps to the right one, lane, where the ramps' tips are; fast: the left one, for
  // overtaking, vehicles.js)
  motorvag: { name: 'Motorväg', w: 14.8, kind: 'e18', lane: 5.3, fast: 2.15, radius: 40 },
  // (one lane, as wide as one of the motorway's)
  ramp: { name: 'Ramp', w: 3.7, kind: 'ramp', lane: 0, radius: 12 },
}
export const TYPE_ORDER = ['grus', 'sten', 'vag', 'gata', 'motorvag', 'ramp']

export class RoadError extends Error {}
const fail = msg => { throw new RoadError(msg) }

// ---------- small geometry ----------
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
export const unit = (x, z) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l] }
export const lenOf = P => { let s = 0; for (let i = 1; i < P.length; i++) s += dist(P[i - 1], P[i]); return s }
// the nearest point of a line to p: { q, i (its segment's first point), u, d, s (along the line) }
// (called for hundreds of thousands of points while the map is built: nothing allocated on the way, and the pieces
// told apart by their squared distances: the slow Math.hypot only for the answer, and for two so alike (within SAME)
// that rounding could decide)
export const SAME = 1e-9
const pieceLen = (P, i) => { const dx = P[i + 1][0] - P[i][0], dz = P[i + 1][1] - P[i][1]; return Math.sqrt(dx * dx + dz * dz) }
export function nearestOn(P, p) {
  const x = p[0], z = p[1], n = P.length - 1
  if (n < 1) return { q: P[0], i: 0, u: 0, d: dist(p, P[0]), s: 0 }
  let near = Infinity, bi = -1, bu = 0, bx = 0, bz = 0
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[i + 1], ax = a[0], az = a[1], dx = b[0] - ax, dz = b[1] - az, l2 = dx * dx + dz * dz
    const t = (x - ax) * dx + (z - az) * dz, u = t > 0 ? t < l2 ? t / l2 : 1 : 0, qx = ax + dx * u, qz = az + dz * u
    const ex = x - qx, ez = z - qz, e2 = ex * ex + ez * ez
    if (bi < 0 || e2 < near * (1 - SAME) || (e2 <= near * (1 + SAME) && Math.hypot(ex, ez) < Math.hypot(x - bx, z - bz))) {
      bi = i; bu = u; bx = qx; bz = qz; near = e2
    }
  }
  // (how far along it is, only now that it is known which piece)
  let s = 0
  for (let i = 0; i < bi; i++) s += pieceLen(P, i)
  s += pieceLen(P, bi) * bu
  return { q: [bx, bz], i: bi, u: bu, d: Math.hypot(x - bx, z - bz), s }
}
// whether no piece of a line comes within r of p, told by the box round each: quicker than nearestOn, for the many lines
// that are nowhere near (false says only that one may)
export function farFrom(P, p, r) {
  if (P.length < 2) return false
  const x0 = p[0] - r, x1 = p[0] + r, z0 = p[1] - r, z1 = p[1] + r
  let ax = P[0][0], az = P[0][1]
  for (let i = 1; i < P.length; i++) {
    const bx = P[i][0], bz = P[i][1]
    if (!((ax < x0 && bx < x0) || (ax > x1 && bx > x1) || (az < z0 && bz < z0) || (az > z1 && bz > z1))) return false
    ax = bx; az = bz
  }
  return true
}
// the point of a line at arc length s, with its height: [x, z, y]
export function pointAt(P, s) {
  let acc = 0
  for (let i = 1; i < P.length; i++) {
    const l = dist(P[i - 1], P[i])
    if (acc + l >= s || i === P.length - 1) {
      const u = l ? clamp((s - acc) / l, 0, 1) : 0, a = P[i - 1], b = P[i]
      return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2] ?? 0, b[2] ?? 0, u)]
    }
    acc += l
  }
  return [...P[0]]
}
// the parking bays along a segment of a type with parking lanes (TYPES[type].park): one every bay's length down each
// side, in the parking lane's middle, none within PARK_CLEAR of either end (the junction's corners, a dead end). Each is
// { x, z, y, a, side, s }: a, the way the traffic beside it goes (as rotation.y; traffic keeps right, side 1 is on the
// right going along the line), s its middle's arc length. [] for a type without parking
export const PARK_CLEAR = 10
export function parkingBays(pts, type) {
  const T = TYPES[type], P = T?.park
  if (!P) return []
  const L = lenOf(pts), off = T.w / 2 - P.pave - P.lane / 2, out = []
  const n = Math.floor((L - 2 * PARK_CLEAR) / P.bay)
  if (n < 1) return out
  const s0 = (L - n * P.bay) / 2
  for (let k = 0; k < n; k++) {
    const s = s0 + (k + .5) * P.bay, p = pointAt(pts, s), a = pointAt(pts, Math.max(0, s - 1)), b = pointAt(pts, Math.min(L, s + 1))
    const [tx, tz] = unit(b[0] - a[0], b[1] - a[1])
    for (const side of [1, -1]) out.push({ x: p[0] - tz * off * side, z: p[1] + tx * off * side, y: p[2], a: -Math.atan2(tz * side, tx * side), side, s })
  }
  return out
}
// a line cut at arc length s: [up to s, from s], the point at s in both
function cutLine(P, s) {
  let acc = 0
  for (let i = 1; i < P.length; i++) {
    const l = dist(P[i - 1], P[i])
    if (acc + l >= s) {
      const u = l ? clamp((s - acc) / l, 0, 1) : 0, a = P[i - 1], b = P[i], q = [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2] ?? 0, b[2] ?? 0, u)]
      const A = P.slice(0, i).map(p => [...p]), B = P.slice(i).map(p => [...p])
      if (dist(A[A.length - 1], q) > .05) A.push(q); else A[A.length - 1] = [...q]
      if (dist(B[0], q) > .05) B.unshift([...q]); else B[0] = [...q]
      return [A, B]
    }
    acc += l
  }
  return [P.map(p => [...p]), [[...P[P.length - 1]]]]
}
// evenly spaced points along a line (every `step`), its ends kept
function resample(P, step = 1.5) {
  const L = lenOf(P), n = Math.max(1, Math.round(L / step)), out = []
  for (let k = 0; k <= n; k++) out.push(pointAt(P, L * k / n))
  out[0] = [...P[0]]; out[n] = [...P[P.length - 1]]
  return out
}
const onBoard = ([x, z], m = 0) => x > BOARD.x0 + m && x < BOARD.x1 - m && z > BOARD.z0 + m && z < BOARD.z1 - m

// ---------- the network ----------
export function cloneNet(N) { return JSON.parse(JSON.stringify(N)) }
// Record the map's own streets before player actions are replayed: every segment keeps its kind on upgrade (seg.keep),
// and each street is saved whole (N.whole) so bulldozing part or all of it leaves a ghost for the routes and lookups
// (streetNet: cut, street, gaps).
export function keepWhole(N) {
  for (const s of Object.values(N.segs)) s.keep = true
  N.whole = Object.fromEntries(streets(N).map(s => [s.id, {
    w: s.w, kind: s.kind, len: lenOf(s.line),
    line: s.line.map(p => [+p[0].toFixed(3), +p[1].toFixed(3), +(p.y ?? 0).toFixed(3)]),
  }]))
  return N
}
function addNode(N, x, z, y, props = {}) {
  const id = 'n' + ++N.seq.n
  N.nodes[id] = { id, x, z, y, kind: 'plain', ...props }
  return N.nodes[id]
}
function addSeg(N, type, a, b, pts, props = {}) {
  const id = 's' + ++N.seq.s
  N.segs[id] = { id, type, a, b, pts, street: null, ...props }
  return N.segs[id]
}
// (a network with an index, `N.at`: node id -> its segments, is read from that)
export const segsAt = (N, nid) => N.at ? N.at.get(nid) ?? [] : Object.values(N.segs).filter(s => s.a === nid || s.b === nid)
export const degree = (N, nid) => segsAt(N, nid).length
// does segment sid end at the board's edge at its end a (0) or b (1)? a node marked 'edge' that no other segment goes on
// from: where one does (the E18 by Kreppelby, a short piece on past it to the frame) the road goes on there, and drawing
// both on past it (roadmesh.js drawSeg) laid two decks over each other at an angle
export const openEdge = (N, sid, end) => { const nid = end ? N.segs[sid].b : N.segs[sid].a; return N.nodes[nid]?.kind === 'edge' && degree(N, nid) === 1 }
// the way out of node nid along segment s: its points from that node on
export const fromNode = (s, nid) => s.a === nid ? s.pts : [...s.pts].reverse()
// a node at (x, z), if there is one within r
export function nodeNear(N, p, r = .6) {
  let best = null, bd = r
  for (const n of Object.values(N.nodes)) { const d = Math.hypot(n.x - p[0], n.z - p[1]); if (d < bd) { bd = d; best = n } }
  return best
}
// the segment nearest p, within r: { seg, q, s, d }
export function segNear(N, p, r = 1) {
  let best = null
  for (const seg of Object.values(N.segs)) {
    if (farFrom(seg.pts, p, r)) continue
    const o = nearestOn(seg.pts, p)
    if (o.d < r && (!best || o.d < best.d)) best = { seg, q: [o.q[0], o.q[1]], s: o.s, d: o.d }
  }
  return best
}

// Split segment sid at arc length s (or the point nearest p): a new node there, and the segment in two, both with its
// type, street and flags. Returns the node.
export function splitSeg(N, sid, at) {
  const seg = N.segs[sid], s = typeof at === 'number' ? at : nearestOn(seg.pts, at).s
  const [A, B] = cutLine(seg.pts, s), q = A[A.length - 1]
  const node = addNode(N, q[0], q[1], q[2])
  const { id, a, b, pts, ...rest } = seg
  delete N.segs[sid]
  // (the merge lane's rows, by point: they stay with the part they are in)
  addSeg(N, seg.type, a, node.id, A, { ...rest })
  addSeg(N, seg.type, node.id, b, B, { ...rest })
  return node
}

// ---------- streets: the segments read back into whole roads ----------
// Each street's segments chained end to end through the nodes, as one line (its points [x, z] with .y, the road's
// height there; and .w, the width there). A street that is cut (a segment bulldozed out of it) becomes several: the
// longest keeps its name, the others are name.2, name.3. A new road built on from the end of another new one (at a node
// of two) is one street with it. Ramps are streets too (the old interchange's code finds them by name).
// How wide segment seg is, s along it: its type's width, but a dirt road's dead end that a small road carries on from
// (its node's thin: that road's width, roadends.js) narrows to that over its last THIN, a paved country road's over THIN_TAR
export const THIN = 12, THIN_TAR = 9
export const thinOver = type => type === 'grus' ? THIN : type === 'vag' ? THIN_TAR : 0
export function widthAlong(N, seg) {
  const w = TYPES[seg.type]?.w ?? 5, len = lenOf(seg.pts), over = thinOver(seg.type)
  const [a, b] = [seg.a, seg.b].map(id => over && N.nodes[id]?.thin && segsAt(N, id).length === 1 ? N.nodes[id].thin : 0)
  const near = (thin, d) => thin ? lerp(thin, w, smooth(0, Math.min(over, len * (a && b ? .5 : .8)), d)) : w
  return Object.assign(s => a || b ? Math.min(near(a, s), near(b, len - s)) : w, { len, thin: [a, b] })
}

export function streets(N) {
  const segs = Object.values(N.segs), used = new Set(), out = []
  const kindOf = s => TYPES[s.type]?.kind ?? 'road'
  // the segment that carries on from seg at node nid, if one does
  const next = (seg, nid) => {
    const others = segsAt(N, nid).filter(o => o !== seg && !used.has(o.id) && kindOf(o) === kindOf(seg))
    const same = others.filter(o => o.street === seg.street)
    if (same.length === 1) return same[0]
    // (two new roads end to end, alone at a node)
    if (!same.length && others.length === 1 && degree(N, nid) === 2 && !seg.base && !others[0].base && N.nodes[nid].kind === 'plain') return others[0]
    return null
  }
  for (const s0 of segs) {
    if (used.has(s0.id)) continue
    used.add(s0.id)
    // back to where the chain starts, then forward
    const chain = [{ seg: s0, rev: false }]
    let head = s0, hn = s0.a
    for (let g; (g = next(head, hn)); ) { used.add(g.id); const rev = g.a === hn; chain.unshift({ seg: g, rev }); hn = rev ? g.b : g.a; head = g }
    let tail = s0, tn = s0.b
    for (let g; (g = next(tail, tn)); ) { used.add(g.id); const rev = g.b === tn; chain.push({ seg: g, rev }); tn = rev ? g.a : g.b; tail = g }
    // (a loop: it starts and ends at the same node)
    const line = []
    for (const { seg, rev } of chain) {
      const P = rev ? [...seg.pts].reverse() : seg.pts, at = widthAlong(N, seg)
      let s = 0
      P.forEach((p, i) => {
        if (i) s += dist(p, P[i - 1])
        const w = at(rev ? at.len - s : s)
        if (line.length && !i) return
        line.push(Object.assign([p[0], p[1]], { y: p[2], w, seg: seg.id, ...(p[3] && { edge: p[3] }) }))
      })
    }
    const first = chain[0], last = chain[chain.length - 1]
    out.push({
      name: s0.street ?? s0.id, kind: kindOf(s0), w: Math.max(...chain.map(c => TYPES[c.seg.type]?.w ?? 5)),
      segs: chain.map(c => c.seg.id), rev: chain.map(c => c.rev), line,
      a: first.rev ? first.seg.b : first.seg.a, b: last.rev ? last.seg.a : last.seg.b,
    })
  }
  // names: the longest piece of a street keeps it
  const byName = new Map()
  for (const s of out) { if (!byName.has(s.name)) byName.set(s.name, []); byName.get(s.name).push(s) }
  for (const [name, list] of byName) {
    list.sort((a, b) => lenOf(b.line) - lenOf(a.line) || (a.segs[0] < b.segs[0] ? -1 : 1))
    list.forEach((s, i) => { s.id = i ? `${name}.${i + 1}` : name })
  }
  return out.sort((a, b) => (a.id < b.id ? -1 : 1))
}

// ---------- building, upgrading and bulldozing ----------
// env: what the board is like, from land.js:
//   ground(x, z): the height a road on the ground has there; water(x, z): whether there is water there;
//   rail(x, z): how far the railway is; blocked(x, z, w): why nothing can be built there (a house, a site), or null
const MAX_WATER = 70, MIN_SEG = 8, MIN_ANGLE = .45, SNAP = .6
// a ramp's merge lane beside the motorway: how long its taper and the run beside it are, how far out from the
// motorway's middle its tip lies, and how steeply a ramp may leave the motorway
const LANE_MIN = 16, TAPER = 22, ALONG = 10, RAMP_TIP = TYPES.motorvag.lane

// A ramp that starts or ends on the motorway (sn, on a motorway segment) and leads to far: it never meets the motorway
// in a junction, it runs beside it as a lane (Cities: Skylines' way). From the point it snapped to, the lane widens out
// of the motorway's edge over TAPER, runs on beside it for ALONG, and then curves away to far. Which way along the
// motorway it runs is the way far lies; whether it is an exit or an entrance is the traffic on that side (right-hand
// traffic): a ramp that leaves the way the traffic beside it goes is an exit, one that comes in from behind it an
// entrance. Wherever far is, the ramp takes that shape (its lane the way far lies along the motorway); one that would
// have to turn back to reach it is too sharp. { line: from the motorway to far, each lane point with its row
// [left, right] as a 4th, lane: how many points the lane is, exit, mseg, marks } or { error }
// via: the points the ramp is drawn through between the two (the map editor's): the lane beside the motorway then only as
// long as there is room for before the first of them, and the rest a curve through them all
// Whether ramp seg's traffic (seg.dir) runs towards the motorway, an entrance: down its way to a merge node, through
// the other ramps on it
function towards(N, seg, seen = new Set()) {
  const end = seg.dir < 0 ? seg.a : seg.b
  if (N.nodes[end].kind === 'merge') return true
  seen.add(seg.id)
  const on = segsAt(N, end).find(s => s.type === 'ramp' && !seen.has(s.id) && (s.dir < 0 ? s.b : s.a) === end)
  return !!on && towards(N, on, seen)
}
// A ramp from its road at `far` through the points via to a place on another ramp (sn), which it joins side by side, the
// way that one's traffic goes: { line, dir (seg.dir), joined }. last: the join is the line's last point, else its first
const SLIDE = 13, SLIDE_OFF = 2.1
function joinRamp(N, sn, far, via, last) {
  const seg = N.segs[sn.seg], P = seg.pts, s = nearestOn(P, sn.at).s, on = towards(N, seg), end = far.node ? [N.nodes[far.node].x, N.nodes[far.node].z] : far.at
  // (the way back up the other ramp from the join, against the traffic for an entrance: the new one lies beside it there)
  const back = (seg.dir < 0 ? 1 : -1) * (on ? 1 : -1), J = pointAt(P, s), d = dirAt(P, s), k = pointAt(P, Math.max(0, Math.min(lenOf(P), s + back * SLIDE)))
  const from = via.at(-1) ?? end, n = [-d[1], d[0]], side = Math.sign((from[0] - J[0]) * n[0] + (from[1] - J[1]) * n[1]) || 1
  const beside = [k[0] + n[0] * side * SLIDE_OFF, k[1] + n[1] * side * SLIDE_OFF], keep = via.filter(p => dist(p, J) > SLIDE + 5)
  const line = curveThrough([end, ...keep, beside, J].map(p => [p[0], p[1]]), null, [J[0] - d[0] * back, J[1] - d[1] * back])
  return { line: last ? line : line.reverse(), joined: true, dir: on === !!last ? 1 : -1 }
}
export function rampMerge(N, sn, far, via = null) {
  const seg = N.segs[sn.seg], M = seg.pts, LM = lenOf(M), s0 = nearestOn(M, sn.at).s
  const dM = dirAt(M, s0), Q = pointAt(M, s0), n = [-dM[1], dM[0]]
  const end = far
  if (via) far = via[0]
  const v = unit(far[0] - Q[0], far[1] - Q[1]), sg = Math.sign((far[0] - Q[0]) * n[0] + (far[1] - Q[1]) * n[1]) || 1
  const along = Math.sign(v[0] * dM[0] + v[1] * dM[1]) || 1, exit = along === sg
  const mw = TYPES[seg.type].w / 2, w = TYPES.ramp.w, off = mw + w / 2, ahead = Math.abs((far[0] - Q[0]) * dM[0] + (far[1] - Q[1]) * dM[1]), aside = Math.max(0, Math.abs((far[0] - Q[0]) * n[0] + (far[1] - Q[1]) * n[1]) - off), run = via ? Math.max(LANE_MIN, Math.min(TAPER + ALONG, ahead - 4 - aside * 1.2)) : TAPER + ALONG, taper = Math.min(TAPER, run * .7)
  if (s0 + along * run < 2 || s0 + along * run > LM - 2) return { error: 'För nära motorvägens ände.' }
  if (via && ahead < LANE_MIN + 2) return { error: 'Klicka nästa punkt längre fram längs motorvägen.' }
  if (!via && dist(Q, far) < run + 12) return { error: 'Rampen är för kort.' }
  // (far ahead of the lane's end, along the motorway, or the curve away has to turn back)
  if (!via && ((far[0] - Q[0]) * dM[0] + (far[1] - Q[1]) * dM[1]) * along < run + 6) return { error: 'Dra rampen längre längs med motorvägen.' }
  const lane = []
  for (let t = 0; t <= run + .01; t += 1.5) {
    const s = s0 + along * t, c = pointAt(M, s), d = dirAt(M, s), r = [-d[1] * sg, d[0] * sg], u = Math.min(1, t / taper)
    const o = lerp(RAMP_TIP, off, smooth(0, .88, u)), at = k => [c[0] + r[0] * k, c[1] + r[1] * k, c[2]]
    const inner = at(mw), outer = at(lerp(mw, mw + w, smooth(0, .8, u)))
    // (left and right of the lane's own way, along * d: the outer edge is on its right when sg and along agree)
    lane.push([...at(o), sg * along > 0 ? [inner, outer] : [outer, inner]])
  }
  // then away to far: a curve leaving the lane's end the way it runs
  const R = lane[lane.length - 1], dR = dirAt(M, s0 + along * run), tR = [dR[0] * along, dR[1] * along], h = dist(R, far) * .45
  const rest = pathLine([R[0] + tR[0] * 1.5, R[1] + tR[1] * 1.5], far, [R[0] + tR[0] * h, R[1] + tR[1] * h])
  const line = [...lane, ...(via ? curveThrough([R, ...via, end].map(p => [p[0], p[1]]), lane[lane.length - 2].slice(0, 2)).slice(1) : rest)]
  // the motorway's edge line dashed beside the lane; the lane's own edge on the motorway's side left off (told by where it
  // is at the lane's end: at its tip the lane's middle lies in the motorway, its inner edge on the far side of that)
  const ref = (k, o) => [lane[k][0] + n[0] * sg * o, lane[k][1] + n[1] * sg * o]
  const inn = k => { const r = lane[k][3]; return sg * along > 0 ? r[0] : r[1] }
  const marks = [
    { street: seg.street, what: 'dash', from: inn(0).slice(0, 2), to: inn(lane.length - 1).slice(0, 2), ref: ref(0, w) },
    { what: 'edge', from: lane[0].slice(0, 2), to: lane[lane.length - 1].slice(0, 2), ref: inn(lane.length - 1).slice(0, 2) },
  ]
  return { line, lane: lane.length, exit, mseg: seg.id, marks, y: Q[2] }
}

// does a ramp's line, from point `from` (its merge lane's end) to arc length `upTo`, come so near another road (not
// the motorway) that their asphalt would touch?
function rampTooClose(N, line, from, upTo) {
  const xs = line.map(p => p[0]), zs = line.map(p => p[1]), pad = TYPES.ramp.w / 2 + TYPES.gata.w / 2 + 1
  const box = [Math.min(...xs) - pad, Math.min(...zs) - pad, Math.max(...xs) + pad, Math.max(...zs) + pad]
  const near = Object.values(N.segs).filter(seg => TYPES[seg.type]?.kind !== 'e18' && seg.pts.some(q => q[0] > box[0] && q[0] < box[2] && q[1] > box[1] && q[1] < box[3]))
  let s = 0
  for (let i = 1; i < line.length; i++) {
    s += dist(line[i], line[i - 1])
    if (i < from) continue
    if (s > upTo) break
    for (const seg of near) if (nearestOn(seg.pts, line[i]).d < (TYPES.ramp.w + TYPES[seg.type].w) / 2 + .3) return true
  }
  return false
}

export const LAY_STEP = 1.5
// a smooth curve through the points P ([x, z, …], every number carried along), a point every LAY_STEP: a centripetal
// Catmull-Rom spline (no loop or overshoot between points close together), leaving the first the way `before` runs to it
// and reaching the last the way it runs on to `after` (none given: straight on)
export function curveThrough(P, before = null, after = null) {
  const n = P.length, ext = (a, b) => a.map((v, c) => 2 * v - b[c])
  const Q = [before ?? ext(P[0], P[1]), ...P, after ?? ext(P[n - 1], P[n - 2])], out = [[...P[0]]]
  for (let i = 1; i < n; i++) {
    const [p0, p1, p2, p3] = [Q[i - 1], Q[i], Q[i + 1], Q[i + 2]]
    const t1 = Math.sqrt(dist(p0, p1)) || 1, t2 = t1 + (Math.sqrt(dist(p1, p2)) || 1), t3 = t2 + (Math.sqrt(dist(p2, p3)) || 1)
    const k = Math.max(1, Math.round(dist(p1, p2) / LAY_STEP))
    for (let j = 1; j <= k; j++) {
      const t = t1 + (t2 - t1) * j / k, mix = (a, b, ta, tb) => a.map((v, c) => (v * (tb - t) + b[c] * (t - ta)) / (tb - ta))
      const a1 = mix(p0, p1, 0, t1), a2 = mix(p1, p2, t1, t2), a3 = mix(p2, p3, t2, t3)
      out.push(j === k ? [...p2] : mix(mix(a1, a2, 0, t2), mix(a2, a3, t1, t3), t1, t2))
    }
  }
  return out
}

// the line a road takes from a to b: straight, or curved through via (a quadratic Bézier), every 1.5 units
// (via: a point the curve bends towards, or a list of points it runs through)
export function pathLine(a, b, via = null) {
  if (Array.isArray(via?.[0])) return resample(curveThrough([a, ...via, b].map(p => [p[0], p[1], 0])))
  if (!via) return resample([[a[0], a[1], 0], [b[0], b[1], 0]])
  const out = [], n = Math.max(8, Math.ceil((dist(a, via) + dist(via, b)) / .5))
  for (let k = 0; k <= n; k++) {
    const t = k / n, u = 1 - t
    out.push([u * u * a[0] + 2 * u * t * via[0] + t * t * b[0], u * u * a[1] + 2 * u * t * via[1] + t * t * b[1], 0])
  }
  return resample(out)
}
// what (x, z) snaps to: a node (within r), a point on a segment (within r), or nothing
export function snapAt(N, p, r = SNAP) {
  const n = nodeNear(N, p, r)
  if (n) return { node: n.id, at: [n.x, n.z] }
  const s = segNear(N, p, r)
  if (s) return { seg: s.seg.id, at: s.q }
  return { at: [p[0], p[1]] }
}
// the sharpest bend along a line (1 / radius)
function maxBend(P) {
  let m = 0
  for (let i = 1; i < P.length - 1; i++) {
    const a = P[i - 1], b = P[i], c = P[i + 1], la = dist(a, b), lb = dist(b, c)
    if (la < 1e-6 || lb < 1e-6) continue
    const th = Math.acos(clamp(((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) / (la * lb), -1, 1))
    m = Math.max(m, th / ((la + lb) / 2))
  }
  return m
}
// the way a line leaves point P (its first ~4 units)
const leaving = P => { const q = pointAt(P, Math.min(4, lenOf(P) / 2)); return unit(q[0] - P[0][0], q[1] - P[0][1]) }
const angle = (u, v) => Math.acos(clamp(u[0] * v[0] + u[1] * v[1], -1, 1))

// Plan a road of type from a to b (each a snap: { node } | { seg, at } | { at }), straight or curved through via. Checks
// it, and works out where it meets the network: { line, ends: [snap, snap], cross: [{ seg, s, sNew, over }], error }.
// over: it goes over that road on a bridge (a road and the motorway), instead of meeting it in a junction.
export function planRoad(N, type, a, b, via, env = {}) {
  const T = TYPES[type]
  if (!T) return { error: 'Okänd vägtyp.' }
  const A = a.node ? [N.nodes[a.node].x, N.nodes[a.node].z] : a.at, B = b.node ? [N.nodes[b.node].x, N.nodes[b.node].z] : b.at
  let free = null, line = pathLine(A, B, via), out = { line, ends: [a, b], cross: [], error: null }
  const err = m => { out.error = m; return out }
  // a ramp onto the motorway: its line beside it from there (rampMerge), its ends turned so the motorway's is first
  const onMotorway = sn => sn.seg && TYPES[N.segs[sn.seg]?.type]?.kind === 'e18'
  // (or it joins another ramp on its way there, drawn through points in the map editor: joinRamp)
  const onRamp = sn => env.free && sn.seg && N.segs[sn.seg]?.type === 'ramp', joins = T.kind === 'ramp' && !onMotorway(a) && !onMotorway(b) && (onRamp(a) ? 0 : onRamp(b) ? 1 : null)
  if (T.kind === 'ramp' && joins === null) return err('En ramp börjar på motorvägen.')
  if (joins === 0 || joins === 1) {
    free = via?.length && Array.isArray(via[0]) ? via : []
    Object.assign(out, joinRamp(N, joins ? b : a, joins ? a : b, joins ? free : [...free].reverse(), joins))
    line = out.line
  } else
  if (T.kind === 'ramp') {
    if (onMotorway(a) && onMotorway(b)) return err('En ramp går mellan motorvägen och en annan väg.')
    const [m, o] = onMotorway(a) ? [a, b] : [b, a], far = o.node ? [N.nodes[o.node].x, N.nodes[o.node].z] : o.at
    // (drawn through points: as they were clicked, over whatever it crosses on a bridge)
    free = via?.length ? (Array.isArray(via[0]) ? via : null) : null
    if (free && m !== a) free = [...free].reverse()
    const R = rampMerge(N, m, far, free)
    if (R.error) return err(R.error)
    line = out.line = R.line
    out.ends = [a, b] = [m, o]
    out.merge = R
  }
  const L = lenOf(line)
  if (L < MIN_SEG) return err('Vägen är för kort.')
  if (!onBoard(A, 2) || !onBoard(B, 2)) return err('Vägen går utanför kartan.')
  if (a.node && b.node && a.node === b.node) return err('Vägen måste gå någonstans.')
  // (env.free: the map editor, any curve the road itself has room in)
  if (maxBend(line) > 1 / (free || env.free ? T.w / 2 + .3 : T.radius * .8)) return err(out.merge && !free ? 'Dra rampen längre längs med motorvägen.' : 'Kurvan är för skarp för den vägtypen.')
  // on the board, off the railway, clear of houses; across water only on a short bridge
  // (near an end on the network the road is still on that road's asphalt: a junction by a level crossing is fine)
  let wet = 0, s = 0
  const onNet = s => (s < (out.merge ? TAPER + ALONG : 0) + T.w + 4 && (a.node || a.seg)) || (L - s < T.w + 4 && (b.node || b.seg))
  for (let i = 0; i < line.length; i++) {
    const p = line[i]
    if (i) s += dist(p, line[i - 1])
    if (!onBoard(p, 2)) return err('Vägen går utanför kartan.')
    if (env.rail && env.rail(p[0], p[1]) < 2.5 + T.w / 2 && !onNet(s)) return err('Järnvägen är i vägen.')
    if (env.water?.(p[0], p[1]) && i) wet += dist(p, line[i - 1])
    if (env.blocked) { const why = env.blocked(p[0], p[1], T.w); if (why) return err(why) }
    // (a merge lane clear of other ramps beside the motorway)
    if (out.merge && i < out.merge.lane && i > 4) { const o = segNear(N, p, T.w * .9); if (o && o.seg.id !== out.merge.mseg) return err('En annan väg är i vägen.') }
  }
  if (wet > MAX_WATER) return err('För långt över vatten för en bro.')
  // a ramp's curve away from the motorway clear of the other roads beside it (it can't cross them, and one running
  // along it would lie on its asphalt), up to the last few units before its far end, where it meets its road
  if (out.merge && !free && rampTooClose(N, line, out.merge.lane, L - T.w - 8)) return err('En annan väg är i vägen.')
  // the network it meets: where it crosses a segment (not one it starts or ends on), and the angles at its ends
  const endSeg = new Set([a.seg, b.seg].filter(Boolean)), endNodes = new Set([a.node, b.node].filter(Boolean))
  const sOn = q => nearestOn(line, q).s
  for (const seg of Object.values(N.segs)) {
    if (endSeg.has(seg.id) && !(free && seg.id === out.merge?.mseg)) continue
    const seen = []
    for (const c of crossings(line, seg.pts)) {
      const sNew = sOn(c), sOld = nearestOn(seg.pts, c).s
      // (one crossing found twice: on a point both lines' pieces share, or where a line doubles back a little)
      if (seen.some(q => Math.abs(q - sNew) < 3)) continue
      seen.push(sNew)
      // (at an end it starts or stops on: that is the snap, not a crossing)
      if (free && out.merge && sNew < out.merge.lane * 1.5 + 2) continue
      if ((sNew < 1 && (a.node || a.seg)) || (sNew > L - 1 && (b.node || b.seg))) continue
      if ((endNodes.has(seg.a) && sOld < 1) || (endNodes.has(seg.b) && sOld > lenOf(seg.pts) - 1)) continue
      const K = TYPES[seg.type]?.kind, over = !!free || !!env.over || (K === 'e18') !== (T.kind === 'e18') || (T.kind === 'e18' && K === 'e18')
      if (!free && !env.over && (K === 'ramp' || T.kind === 'ramp')) return err('Vägen kan inte korsa en ramp.')
      if (T.kind === 'e18' && K === 'e18') return err('Två motorvägar kan inte korsa varandra.')
      if (!over) {
        const dn = Math.min(dist(c, seg.pts[0]), dist(c, seg.pts[seg.pts.length - 1]))
        if (dn < MIN_SEG && N.nodes[dist(c, seg.pts[0]) < dist(c, seg.pts[seg.pts.length - 1]) ? seg.a : seg.b].kind !== 'edge') return err('För nära en annan korsning.')
        const ang = angle(unit(...dirAt(line, sNew)), unit(...dirAt(seg.pts, sOld)))
        if (ang < MIN_ANGLE || ang > Math.PI - MIN_ANGLE) return err('Vägarna möts i för spetsig vinkel.')
      }
      out.cross.push({ seg: seg.id, s: sOld, sNew, at: [c[0], c[1]], over })
    }
  }
  out.cross.sort((p, q) => p.sNew - q.sNew)
  // the pieces between junctions long enough
  const stops = [0, ...out.cross.filter(c => !c.over).map(c => c.sNew), L]
  for (let i = 1; i < stops.length; i++) if (stops[i] - stops[i - 1] < MIN_SEG) return err('För korta bitar mellan korsningarna.')
  // the angles where it meets a node or a segment
  for (const [end, sn] of [[0, a], [1, b]]) {
    if (end === 0 && out.merge) continue
    // the motorway meets only ramps (beside it) and other motorways
    const meets = sn.node ? segsAt(N, sn.node).map(s => TYPES[s.type].kind) : sn.seg ? [TYPES[N.segs[sn.seg].type].kind] : []
    if (T.kind !== 'e18' && meets.includes('e18')) return err(T.kind === 'ramp' ? 'Dra rampen från en punkt längs med motorvägen.' : 'Bara en ramp kan ansluta till motorvägen.')
    if (T.kind === 'e18' && meets.some(k => k !== 'e18')) return err('En motorväg kan bara fortsätta i en annan motorväg.')
    const out0 = end ? leaving([...line].reverse()) : leaving(line)
    // (one ramp slides into another)
    if (out.joined && end === joins) continue
    const others = sn.node ? segsAt(N, sn.node).map(s => leaving(fromNode(s, sn.node))) : sn.seg ? (() => { const seg = N.segs[sn.seg], s = nearestOn(seg.pts, sn.at).s, d = dirAt(seg.pts, s); return [d, [-d[0], -d[1]]] })() : []
    if (others.some(d => angle(d, out0) < MIN_ANGLE)) return err('Vägarna möts i för spetsig vinkel.')
    if (sn.node) {
      const nd = N.nodes[sn.node]
      if (nd.kind === 'merge' || nd.kind === 'edge') return err('Där kan ingen väg ansluta.')
      if (nd.kind === 'turn') return err('Vändplanen är i vägen.')
      if (segsAt(N, sn.node).length >= 6) return err('Korsningen är full.')
    }
    if (sn.seg) {
      const K = TYPES[N.segs[sn.seg].type]?.kind
      if (K === 'ramp' && T.kind !== 'ramp') return err('En väg kan inte ansluta mitt på en ramp.')
      const seg = N.segs[sn.seg], s = nearestOn(seg.pts, sn.at).s
      if (s < MIN_SEG || s > lenOf(seg.pts) - MIN_SEG) return err('För nära en annan korsning.')
    }
  }
  return out
}
// the direction of a line at arc length s
function dirAt(P, s) {
  const a = pointAt(P, Math.max(0, s - 1.5)), b = pointAt(P, Math.min(lenOf(P), s + 1.5))
  return unit(b[0] - a[0], b[1] - a[1])
}

// how high a culvert's road lies over the stream's level
const CULVERT_LIFT = .6
// a stream, not a river or a lake: there is land within half of `width` of (x, z)
function narrowWater(water, x, z, width) {
  for (let k = 0; k < 16; k++) {
    const a = k / 16 * Math.PI * 2
    if (!water(x + Math.cos(a) * width / 2, z + Math.sin(a) * width / 2)) return true
  }
  return false
}

// The heights along a new road (line: [x, z] every 1.5 units), from its two ends' heights (y0, y1, or null: the
// ground's): on the ground, smoothed; over water on a bridge; over the roads it crosses on a bridge (over: [s, y of the
// road under]); eased to the ends' heights.
// how high over the ground a road is that another one drawn there goes under
const HEADROOM = 4.6
export function heightsOf(line, env, y0, y1, over = []) {
  const n = line.length, s = [0]
  for (let i = 1; i < n; i++) s.push(s[i - 1] + dist(line[i], line[i - 1]))
  const L = s[n - 1], g = line.map(p => env.ground ? env.ground(p[0], p[1]) : 0)
  // a bridge over water: its deck well over the water, ramping down at about 1 in 7
  const lift = Array.from({ length: n }, () => -Infinity)
  const bump = (sc, top, flat) => { for (let i = 0; i < n; i++) lift[i] = Math.max(lift[i], top - Math.max(0, Math.abs(s[i] - sc) - flat) / 7) }
  // (env.waterY: the water's level, one for the whole board or waterY(x, z) where it differs, as on the map)
  const wy = (x, z) => typeof env.waterY === 'function' ? env.waterY(x, z) : env.waterY ?? .55
  // (env.culvert: water narrower than that is crossed low, on a culvert, not on a bridge; the map's build sets it,
  // so that a stream by a junction does not lift the junction)
  for (let i = 0; i < n; i++) if (env.water?.(line[i][0], line[i][1])) {
    const [x, z] = line[i]
    if (env.culvert && narrowWater(env.water, x, z, env.culvert)) bump(s[i], wy(x, z) + CULVERT_LIFT, 1)
    else bump(s[i], wy(x, z) + 3.6, 2)
  }
  for (const [sc, y] of over) bump(sc, y + 6.8, 6)
  const raw = g.map((v, i) => Math.max(v, lift[i]))
  // smoothed along the road
  const SIG = 4.5, y = raw.map((_, i) => {
    let a = 0, w = 0
    for (let k = 0; k < n; k++) { const d = s[k] - s[i]; if (Math.abs(d) > SIG * 2.5) continue; const wk = Math.exp(-d * d / (2 * SIG * SIG)); a += raw[k] * wk; w += wk }
    return a / w
  })
  // (never under a bridge's own height where it has to clear something)
  for (let i = 0; i < n; i++) if (lift[i] > g[i]) y[i] = Math.max(y[i], lift[i] - .2)
  // the ends at their nodes' heights, eased over 14 units
  for (let i = 0; i < n; i++) {
    if (y0 != null) y[i] = lerp(y[i], y0, 1 - smooth(0, 14, s[i]))
    if (y1 != null) y[i] = lerp(y[i], y1, 1 - smooth(0, 14, L - s[i]))
  }
  return y
}

// Build a road of type from a to b (snaps, as planRoad), straight or through via. Splits the segments it meets into
// junctions, and adds its own segments between them, all of street `street` (a new one when not given). Returns
// { segs: the new segments' ids, nodes: the nodes it touched, removed: the segments split (gone) }, or throws a RoadError.
export function buildRoad(N, type, a, b, via = null, env = {}, street = null) {
  const P = planRoad(N, type, a, b, via, env)
  if (P.error) fail(P.error)
  const MG = P.merge
  const removed = [], touched = new Set()
  // (the roads it goes over on a bridge: where, and how high they are there)
  // (env.under: not over one that is itself on a bridge there with room below it)
  const over = P.cross.filter(c => c.over).map(c => [c.sNew, pointAt(N.segs[c.seg].pts, c.s)[2], c.at]).filter(([, y, at]) => !(env.under && env.ground && y - env.ground(at[0], at[1]) > HEADROOM))
  // the junctions on the way: the segments crossed (not on a bridge) split there
  const junctions = []
  for (const c of P.cross) {
    if (c.over) continue
    // (an earlier split may have cut this segment: find the piece the crossing is on now)
    const hit = segNear(N, c.at, .3)
    if (!hit) continue
    removed.push(hit.seg.id)
    const node = splitSeg(N, hit.seg.id, hit.s)
    touched.add(node.id)
    junctions.push({ sNew: c.sNew, node })
  }
  // the two ends: a node, a segment split there, or a new dead end
  const L = lenOf(P.line)
  const endAt = (sn, s) => {
    // (a ramp's end beside the motorway: a merge node of its own, the motorway left whole)
    if (MG && s === 0) return { pending: [P.line[0][0], P.line[0][1]], y: MG.y }
    if (sn.node) { touched.add(sn.node); return N.nodes[sn.node] }
    if (sn.seg) {
      const hit = segNear(N, sn.at, .5)
      if (!hit) fail('Vägen den skulle ansluta till finns inte längre.')
      removed.push(hit.seg.id)
      const node = splitSeg(N, hit.seg.id, hit.s)
      touched.add(node.id)
      return node
    }
    const p = pointAt(P.line, s)
    return { pending: [p[0], p[1]] }
  }
  let A = endAt(P.ends[0], 0), B = endAt(P.ends[1], L)
  // heights: the ends' nodes', bridges over what it crosses on the way
  const ys = heightsOf(P.line, env, A.pending ? A.y ?? null : A.y, B.pending ? null : B.y, over)
  const line = P.line.map((p, i) => [p[0], p[1], ys[i]])
  if (MG) {
    // the lane level with the motorway beside it, the ramp eased away from it over 14 units
    const sl = [0]
    for (let i = 1; i < line.length; i++) sl.push(sl[i - 1] + dist(line[i], line[i - 1]))
    const k = MG.lane - 1, yEnd = P.line[k][2]
    line.forEach((p, i) => {
      if (i <= k) { p[2] = P.line[i][2]; p.push(P.line[i][3].map(q => [q[0], q[1], p[2]])) }
      else p[2] = lerp(p[2], yEnd, 1 - smooth(0, 14, sl[i] - sl[k]))
    })
  }
  if (A.pending) A = addNode(N, A.pending[0], A.pending[1], line[0][2], MG ? { kind: 'merge' } : {})
  if (B.pending) B = addNode(N, B.pending[0], B.pending[1], line[line.length - 1][2])
  touched.add(A.id); touched.add(B.id)
  // the junctions on the way at the new road's height there (the crossed road meets it level)
  for (const j of junctions) {
    const y = pointAt(line, j.sNew)[2], nd = j.node
    nd.y = y
    // the crossed road eased to that height round the junction
    for (const sg of segsAt(N, nd.id)) easeEnd(sg, nd, y)
  }
  // a road ending on a segment: the junction at that segment's height, the new road eased to it (done: ys)
  street ??= 'v' + ++N.seq.v
  const cuts = [{ s: 0, node: A }, ...junctions.map(j => ({ s: j.sNew, node: j.node })), { s: L, node: B }]
  const segs = []
  for (let i = 1; i < cuts.length; i++) {
    const s0 = cuts[i - 1].s, s1 = cuts[i].s
    const pts = line.filter(p => { const sk = nearestOn(line, p).s; return sk > s0 + .4 && sk < s1 - .4 }).map(p => [...p])
    const na = cuts[i - 1].node, nb = cuts[i].node
    pts.unshift(MG && i === 1 ? [...line[0]] : [na.x, na.z, na.y]); pts.push([nb.x, nb.z, nb.y])
    // (a ramp's way: 1 along its points, -1 against them; from the motorway, an exit runs along them)
    segs.push(addSeg(N, type, na.id, nb.id, pts, { street, ...(MG && { dir: MG.exit ? 1 : -1 }), ...(P.joined && { dir: P.dir }) }).id)
  }
  if (MG) (N.marks ??= []).push(...MG.marks.map(m => ({ ...m, street: m.street ?? street, by: street })))
  // (the motorway beside a new ramp drawn again: its edge line dashed, its guard rail open)
  if (MG) return { segs, nodes: [...touched], removed, street, changed: N.segs[MG.mseg] ? [MG.mseg] : [] }
  return { segs, nodes: [...touched], removed, street }
}
// the points of segment seg near node nd eased to height y over 14 units
function easeEnd(seg, nd, y) {
  const P = fromNode(seg, nd.id)
  let s = 0
  P.forEach((p, i) => { if (i) s += dist(p, P[i - 1]); p[2] = lerp(p[2], y, 1 - smooth(0, 14, s)) })
}

// Bulldoze segment sid, any road, the ones the game's vehicles need (keep) too: their vehicles still drive the street as
// it was whole (streetNet: street), and are not drawn over the part that is gone (gaps). Its nodes go with it when
// nothing else meets there. Returns { removed: [sid], nodes: the nodes left that it touched }.
export function bulldoze(N, sid) {
  const seg = N.segs[sid]
  if (!seg) fail('Den vägen finns inte.')
  if (TYPES[seg.type].kind === 'e18' && Object.values(N.nodes).some(n => n.kind === 'merge' && nearestOn(seg.pts, [n.x, n.z]).d < TYPES[seg.type].w)) fail('En ramp ansluter här. Riv rampen först.')
  delete N.segs[sid]
  // (a ramp gone from beside the motorway: its markings with it)
  // (and the motorway beside it drawn again, its rail closed)
  let changed = []
  const mg = [seg.a, seg.b].map(nid => N.nodes[nid]).find(n => n?.kind === 'merge')
  if (N.marks && seg.type === 'ramp' && mg) {
    N.marks = N.marks.filter(m => m.by !== seg.street)
    const m = motorwayAt(N, [mg.x, mg.z], 12)
    if (m) changed = [m.seg.id]
  }
  const nodes = []
  for (const nid of [seg.a, seg.b]) {
    if (!N.nodes[nid]) continue
    if (!degree(N, nid)) delete N.nodes[nid]
    else nodes.push(nid)
  }
  return { removed: [sid], nodes, changed }
}
// the motorway segment nearest p, within r of its middle line: { seg, at } (where a ramp can start), or null
export function motorwayAt(N, p, r) {
  let best = null
  for (const seg of Object.values(N.segs)) {
    if (TYPES[seg.type]?.kind !== 'e18') continue
    if (farFrom(seg.pts, p, r)) continue
    const o = nearestOn(seg.pts, p)
    if (o.d < r && (!best || o.d < best.d)) best = { seg, at: [o.q[0], o.q[1]], d: o.d }
  }
  return best
}

// Rebuild segment sid as type (an upgrade, or a downgrade). The motorway stays a motorway and a road the vehicles need
// keeps its kind (a road stays a road); a ramp stays a ramp. Returns { changed: [sid], nodes }.
export function upgrade(N, sid, type) {
  const seg = N.segs[sid]
  if (!seg) fail('Den vägen finns inte.')
  if (!TYPES[type]) fail('Okänd vägtyp.')
  if (seg.type === type) fail('Vägen är redan en ' + TYPES[type].name.toLowerCase() + '.')
  const k0 = TYPES[seg.type].kind, k1 = TYPES[type].kind
  if (k0 === 'ramp' || k1 === 'ramp') fail('En ramp kan inte byggas om till en annan väg.')
  if (seg.keep && k0 !== k1) fail(k0 === 'e18' ? 'E18 förblir en motorväg.' : 'Fordonen kör på den vägen: den kan bli en annan sorts väg, men inte en motorväg.')
  // a motorway meets no road in a junction: one with a junction can't become one
  if (k1 === 'e18' && [seg.a, seg.b].some(nid => degree(N, nid) > 2)) fail('En motorväg kan inte ha korsningar. Riv korsningen först.')
  if (k1 === 'e18' && [seg.a, seg.b].some(nid => segsAt(N, nid).some(o => o !== seg && TYPES[o.type].kind !== 'e18'))) fail('En motorväg kan bara fortsätta i en annan motorväg.')
  if (k0 === 'e18' && [seg.a, seg.b].some(nid => segsAt(N, nid).some(o => o !== seg && TYPES[o.type].kind === 'e18'))) fail('Motorvägen kan inte brytas av med en annan väg.')
  seg.type = type
  return { changed: [sid], nodes: [seg.a, seg.b] }
}

// ---------- the player's actions ----------
// Each action as it is saved: { op: 'build', type, a: [x, z], b: [x, z], via? } (its ends where they snapped), or
// { op: 'upgrade', at: [x, z], type } / { op: 'bulldoze', at: [x, z] } (a point on the segment's middle). Applied to N
// as it is (a RoadError if it no longer fits); returns what changed (as buildRoad, bulldoze, upgrade).
export function applyAction(N, act, env = {}) {
  if (act.op === 'build') return buildRoad(N, act.type, snapAt(N, act.a), snapAt(N, act.b), act.via ?? null, env, act.street ?? null)
  const hit = segNear(N, act.at, 1)
  if (!hit) fail('Vägen finns inte längre.')
  if (act.op === 'bulldoze') return bulldoze(N, hit.seg.id)
  if (act.op === 'upgrade') return upgrade(N, hit.seg.id, act.type)
  fail('Okänd åtgärd.')
}
// every action in turn (those that no longer fit are skipped): { ok: the ones applied, skipped }
export function replay(N, actions = [], env = {}) {
  const ok = [], skipped = []
  for (const act of actions) {
    try { applyAction(N, act, { ...env, blocked: null }); ok.push(act) } catch (e) { if (e instanceof RoadError) skipped.push(act); else throw e }
  }
  return { ok, skipped }
}
// the saved actions, checked: a list of well-formed ones
export function readActions(raw) {
  if (!Array.isArray(raw)) return []
  const pt = p => Array.isArray(p) && p.length >= 2 && p.every(Number.isFinite)
  return raw.filter(a => a && ((a.op === 'build' && TYPES[a.type] && pt(a.a) && pt(a.b) && (a.via == null || pt(a.via))) ||
    (a.op === 'upgrade' && TYPES[a.type] && pt(a.at)) || (a.op === 'bulldoze' && pt(a.at))))
}
// a point on segment sid's middle (what upgrade and bulldoze actions are saved by)
export function segMid(N, sid) { const P = N.segs[sid].pts, q = pointAt(P, lenOf(P) / 2); return [+q[0].toFixed(3), +q[1].toFixed(3)] }

// ---------- the network as the traffic sees it ----------
// From the streets (streets(N)): nodes where streets meet ({ p, m: [{ id, s, end }], ring }), and each street's
// { id, kind, lane, line, s, len, stops, ends }, an end being 'node', 'edge' or 'dead'. Ramps are left out (they belong
// to the lorries). Also gives net.yOn / surfaceY / project / surfaceNear on the streets, and the turning circles.
export function streetNet(N, list = streets(N)) {
  const roads = list.map(st => {
    const line = st.line, s = [0]
    for (let i = 1; i < line.length; i++) s.push(s[i - 1] + dist(line[i], line[i - 1]))
    return { ...st, s, len: s[s.length - 1] }
  })
  const byId = Object.fromEntries(roads.map(r => [r.id, r]))
  for (const r of roads) index(r)
  // the map's streets that are not whole any more (a part or all of it bulldozed): cut, and each as it was whole (a
  // ghost: what street(id) gives for it, and what the lookups by id use for one that is gone altogether)
  const cut = new Set(), ghosts = {}
  for (const [id, wh] of Object.entries(N.whole ?? {})) {
    const r = byId[id]
    if (r && (N.whole[id + '.2'] || !byId[id + '.2']) && Math.abs(r.len - wh.len) < 1) continue
    cut.add(id)
    const line = wh.line.map(p => Object.assign([p[0], p[1]], { y: p[2] })), s = [0]
    for (let i = 1; i < line.length; i++) s.push(s[i - 1] + dist(line[i], line[i - 1]))
    ghosts[id] = { id, kind: wh.kind, w: wh.w, line, s, len: s[s.length - 1], ghost: true }
    index(ghosts[id])
  }
  const any = id => byId[id] ?? ghosts[id]
  const yOn = (r, x, z) => { const { i, u } = project(r, x, z), l = r.line; return lerp(l[i].y, l[Math.min(i + 1, l.length - 1)].y, u) }
  const net = {
    roads: roads.map(r => r),
    cut,
    // a street by id as the game's own things lay themselves out on it: the map street whole (its ghost when it is cut)
    street: id => ghosts[id] ?? byId[id],
    // where a cut street's ghost runs with no road under it: points every 2 units, [x, z] (gapAt: is (x, z) near one?)
    gaps: [],
    gapAt: () => false,
    yOn: (id, x, z) => yOn(any(id), x, z),
    project: (id, x, z) => project(any(id), x, z),
    surfaceY: (id, x, z) => { const r = any(id), q = project(r, x, z); return surfaceOn(r, q.i, q.u, x, z) },
    // ... where the nearest point of its line is already known: segment i, u along it (traffic.js stretch: its lane
    // points, each beside a point of the line)
    surfaceAt: (id, i, u, x, z) => surfaceOn(any(id), i, u, x, z),
  }
  // the road's surface at (x, z), its line's nearest point segment i, u along it (a line point with an edge, p.edge
  // [a, b] with heights: the height along that where (x, z) falls on it)
  function surfaceOn(r, i, u, x, z) {
    const l = r.line, j = Math.min(i + 1, l.length - 1)
    const at = p => {
      if (!p.edge) return p.y
      const [a, b] = p.edge, dx = b[0] - a[0], dz = b[1] - a[1]
      return lerp(a[2], b[2], clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1))
    }
    return lerp(at(l[i]), at(l[j]), u)
  }
  net.surfaceNear = (ids, x, z) => {
    let y = 0, w = 0
    for (const id of ids) {
      const r = any(id), d = Math.max(0, project(r, x, z).d - r.w / 2), k = 1 / (d * d + .01)
      y += net.surfaceY(id, x, z) * k; w += k
    }
    return y / w
  }
  // the turning circles: { id, end, at, r, dir, y }
  net.turnarounds = []
  for (const r of roads) for (const end of [0, 1]) {
    const nd = N.nodes[end ? r.b : r.a]
    if (nd?.kind === 'turn') net.turnarounds.push({ id: r.id, end: [nd.x, nd.z], at: nd.turn.at, r: nd.turn.r, dir: nd.turn.dir, y: nd.y })
  }
  // the traffic graph: at each network node, the streets there; a node a street only runs through is none. The ramps are
  // in it, one way each (oneway: the way along its line traffic may drive it, 1 or -1), each meeting the motorway at its
  // merge end: a node of the merge node's own, where the ramp ends and the motorway runs through (side: the motorway's
  // road there and the way its traffic on that side drives, right-hand traffic; wayOk keeps to these)
  const car = roads
  const members = new Map()
  for (const r of car) {
    // the street's nodes along it: its two ends, and every node between its segments
    const at = [], seen = new Set()
    let k = 0
    for (let c = 0; c < r.segs.length; c++) {
      const seg = N.segs[r.segs[c]], [n0, n1] = r.rev[c] ? [seg.b, seg.a] : [seg.a, seg.b]
      const i0 = k
      while (k < r.line.length - 1 && r.line[k + 1].seg === seg.id) k++
      if (!seen.has(n0 + ':' + i0)) { at.push({ nid: n0, i: i0 }); seen.add(n0 + ':' + i0) }
      at.push({ nid: n1, i: k }); seen.add(n1 + ':' + k)
    }
    for (const { nid, i } of at) {
      const end = i === 0 ? 0 : i === r.line.length - 1 ? 1 : null
      if (!members.has(nid)) members.set(nid, [])
      members.get(nid).push({ id: r.id, s: end === 0 ? 0 : end === 1 ? r.len : r.s[i], end })
    }
  }
  // (each ramp's merge end on the motorway beside it: the nearest motorway street, at the point of it beside the tip)
  const sides = new Map(), oneway = {}
  const e18s = car.filter(r => r.kind === 'e18')
  for (const r of car) {
    if (r.kind !== 'ramp') continue
    const seg = N.segs[r.segs[0]], mEnd = N.nodes[r.a]?.kind === 'merge' ? 0 : N.nodes[r.b]?.kind === 'merge' ? 1 : null
    if (!seg.dir) continue
    // (one that joins another ramp, or that another one joins: its pieces' way)
    oneway[r.id] = (seg.dir > 0 ? 1 : -1) * (r.rev[0] ? -1 : 1)
    if (mEnd == null) continue
    // (seg.dir 1: driven away from its merge node, an exit; -1 towards it. Its points run from seg.a, the street's line
    // along them unless reversed)
    const nidM = mEnd ? r.b : r.a
    if (r.segs.length === 1) oneway[r.id] = (seg.a === nidM ? 1 : -1) * (seg.dir > 0 ? 1 : -1) * (r.rev[0] ? -1 : 1)
    const tip = mEnd ? r.line[r.line.length - 1] : r.line[0]
    let best = null
    for (const e of e18s) { const q = project(e, tip[0], tip[1]); if (!best || q.d < best.q.d) best = { e, q } }
    if (!best || best.q.d > 12) continue
    const { e, q } = best, l = e.line, j = Math.min(q.i + 1, l.length - 1)
    const s = e.s[q.i] + (e.s[j] - e.s[q.i]) * q.u, tx = l[j][0] - l[q.i][0], tz = l[j][1] - l[q.i][1]
    // (right-hand traffic: the side right of the motorway's line drives along it, dir 1)
    const right = (tip[0] - l[q.i][0]) * -tz + (tip[1] - l[q.i][1]) * tx > 0
    if (!members.has(nidM)) continue
    members.get(nidM).push({ id: e.id, s, end: s < .5 ? 0 : s > e.len - .5 ? 1 : null })
    sides.set(nidM, { id: e.id, dir: right ? 1 : -1 })
  }
  const nodes = []
  for (const [nid, ms] of members) {
    const nd = N.nodes[nid]
    if (nd.kind === 'ring') { nodes.push({ p: [nd.x, nd.z], m: ms, ring: { at: [nd.x, nd.z], ro: nd.ring.ro, ri: nd.ring.ri, y: nd.y, arms: ms.map(m => m.id) }, nid }); continue }
    if (ms.length < 2) continue
    nodes.push({ p: [nd.x, nd.z], m: ms, nid, ...(sides.has(nid) && { side: sides.get(nid) }) })
  }
  const ends = {}
  for (const r of car) ends[r.id] = [0, 1].map(end => {
    const nd = N.nodes[end ? r.b : r.a]
    if (nodes.some(n => n.m.some(m => m.id === r.id && m.end === end))) return 'node'
    const p = end ? r.line[r.line.length - 1] : r.line[0]
    return nd?.kind === 'edge' || !onBoard(p, 2) ? 'edge' : 'dead'
  })
  // the gaps: a ghost's points with no street within its half width (and a little) of them
  if (cut.size) {
    const cells = new Map(), C = 8, key = (i, j) => i * 8192 + j
    for (const g of Object.values(ghosts)) {
      for (let s = 0; s <= g.len; s += 2) {
        const p = pointAt(g.line.map(q => [q[0], q[1], q.y]), s)
        if (roads.some(r => { const m = r.w / 2 + 1.5, b = r.box; return p[0] > b[0] - m && p[0] < b[2] + m && p[1] > b[1] - m && p[1] < b[3] + m && project(r, p[0], p[1]).d < m })) continue
        net.gaps.push([p[0], p[1]])
        const k = key(Math.floor(p[0] / C), Math.floor(p[1] / C))
        if (!cells.has(k)) cells.set(k, [])
        cells.get(k).push(p)
      }
    }
    net.gapAt = (x, z, r = 3) => {
      for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++) for (let j = Math.floor((z - r) / C); j <= Math.floor((z + r) / C); j++)
        for (const p of cells.get(key(i, j)) ?? []) if (Math.hypot(p[0] - x, p[1] - z) < r) return true
      return false
    }
  }
  net.graph = { nodes, roads: {} }
  // (isles: the traffic islands on a road, islands.js, which its lanes swing out round)
  const islands = islandsOf(N)
  for (const r of car) {
    const stops = []
    for (const node of nodes) for (const m of node.m) if (m.id === r.id) stops.push({ s: m.s, node })
    const isles = islands.filter(i => r.segs.includes(i.seg))
    net.graph.roads[r.id] = { id: r.id, ...(isles.length && { isles }), kind: r.kind, lane: Math.max(...r.segs.map(id => TYPES[N.segs[id].type].lane)), line: r.line, s: r.s, len: r.len, stops: stops.sort((a, b) => a.s - b.s), ends: ends[r.id], ...(oneway[r.id] && { oneway: oneway[r.id] }) }
  }
  // Roads for the cars only, never drawn (gateways.js: the ways in to car parks through a street's kerb), each off a street
  // part way along it to a dead end of its own. Not in net.roads, the drawn ones
  net.addWays = list => {
    for (const w of list) {
      if (byId[w.id]) continue
      // (the street its line starts on, as it is now: the player may have cut or built on it)
      const [x, z] = w.line[0], hit = roads.filter(r => r.kind === 'road').map(r => ({ r, q: project(r, x, z) })).reduce((a, b) => !a || b.q.d < a.q.d ? b : a, null)
      if (!hit || hit.q.d > 1) continue
      const on = net.graph.roads[hit.r.id], at = on.s[hit.q.i] + ((on.s[hit.q.i + 1] ?? on.len) - on.s[hit.q.i]) * hit.q.u, s = [0]
      for (let i = 1; i < w.line.length; i++) s.push(s[i - 1] + dist(w.line[i], w.line[i - 1]))
      const r = byId[w.id] = { id: w.id, kind: 'road', w: w.w, line: w.line, s, len: s.at(-1), way: true }
      index(r)
      const node = { p: [w.line[0][0], w.line[0][1]], m: [{ id: on.id, s: at, end: null }, { id: w.id, s: 0, end: 0 }], way: w.id }
      nodes.push(node)
      on.stops.push({ s: at, node }); on.stops.sort((a, b) => a.s - b.s)
      net.graph.roads[w.id] = { id: w.id, kind: 'road', lane: w.lane, line: w.line, s, len: r.len, stops: [{ s: 0, node }], ends: ['node', 'dead'], way: true }
    }
  }
  net.addWays(N.ways ?? [])
  return net
}

// May a vehicle at graph node node, come along road from ({ id, dir }: dir 1 the way its line runs; null where it
// starts there), go on along road to ({ id, dir })? Not the wrong way down a one-way road (a ramp: R[id].oneway), and
// where a ramp meets the motorway (node.side) off it and on to it only on its own side, with that side's traffic
export function wayOk(R, node, from, to) {
  const o = R[to.id]?.oneway
  if (o && to.dir !== o) return false
  const sd = node?.side
  if (sd && from) {
    if (to.id === sd.id && from.id !== sd.id) return to.dir === sd.dir
    if (from.id === sd.id && to.id !== sd.id) return from.dir === sd.dir
  }
  return true
}

// the nearest point of a street's line to (x, z): { i (the segment's first point), u (along it), d }, by a grid
function project(r, x, z) {
  const grid = r.grid, C = 12, ci = Math.floor(x / C), cj = Math.floor(z / C), l = r.line
  let bi = 0, bu = 0, bd = 1e18
  const test = i => {
    const a = l[i], b = l[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], ll = dx * dx + dz * dz
    const u = ll ? clamp(((x - a[0]) * dx + (z - a[1]) * dz) / ll, 0, 1) : 0, d = (x - a[0] - u * dx) ** 2 + (z - a[1] - u * dz) ** 2
    if (d < bd) { bd = d; bi = i; bu = u }
  }
  for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) for (const s of grid.get(i * 4096 + j) ?? []) test(s)
  if (bd === 1e18) for (let i = 0; i < l.length - 1; i++) test(i)
  return { i: bi, u: bu, d: Math.sqrt(bd) }
}
function index(r) {
  const C = 12, grid = new Map(), l = r.line
  for (let i = 0; i < l.length - 1; i++) {
    const a = l[i], b = l[i + 1]
    for (let cj = Math.floor(Math.min(a[1], b[1]) / C); cj <= Math.floor(Math.max(a[1], b[1]) / C); cj++)
      for (let ci = Math.floor(Math.min(a[0], b[0]) / C); ci <= Math.floor(Math.max(a[0], b[0]) / C); ci++) {
        const k = ci * 4096 + cj
        if (!grid.has(k)) grid.set(k, [])
        grid.get(k).push(i)
      }
  }
  r.grid = grid
  r.box = [Math.min(...l.map(p => p[0])), Math.min(...l.map(p => p[1])), Math.max(...l.map(p => p[0])), Math.max(...l.map(p => p[1]))]
}

// the player's saved actions, by board id ({ main, lovisa }), set before the world is built (index.js: opts.roads)
let actions = {}
export function setRoadActions(a) { actions = a && typeof a === 'object' ? a : {} }
export const actionsOf = id => readActions(actions[id])
