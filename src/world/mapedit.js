// The map editor's changes to the main map (the junction editor's Vägar and Hus modes, src/junctionedit.js,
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
//            junction editor's corner tuning, roadgeom.js reachOf).
// A road is its middle line: its two sides are drawn from it at its width (roadgeom.js), so they stay parallel
// whichever is dragged.
// - houses: { at, to?, a?, gone? }: the house standing at `at` moved to `to`, turned to `a` (radians), or taken away.
// Points are [x, z]. An edit that finds nothing is skipped and reported.
import EDITS from './mapedits.json'
import { moveNode } from './junctiontune.js'
import { TYPES } from './roadgraph.js'

const NODE_NEAR = 3, ROAD_NEAR = 4, HOUSE_NEAR = 2, POINT_NEAR = 2
// (how far either side of its middle a road can be taken: anywhere on it, its sides too)
export const halfOf = seg => (TYPES[seg.type]?.w ?? 6) / 2 + 1.5
// (a bend reaches this far along the road each way at least, and this many times how far it was pulled)
const BEND_MIN = 15, BEND_K = 2.5, STEP = 2

export const editsOf = (board, table = EDITS) => ({ roads: table[board]?.roads ?? [], houses: table[board]?.houses ?? [] })

// the node nearest p within r
export function nodeNear(N, p, r = NODE_NEAR) {
  let best = null, bd = r
  for (const nd of Object.values(N.nodes)) { const d = Math.hypot(nd.x - p[0], nd.z - p[1]); if (d < bd) { bd = d; best = nd } }
  return best
}
// the segment passing nearest p within r (a number, or seg → number): { seg, s (how far along it), d }; only seg's,
// given one
export function roadNear(N, p, r = ROAD_NEAR, only = null) {
  let best = null
  for (const seg of only ? [only] : Object.values(N.segs)) {
    const rr = typeof r === 'function' ? r(seg) : r
    const P = seg.pts
    let s = 0
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz, l = Math.sqrt(l2)
      const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2)) : 0
      const d = Math.hypot(a[0] + dx * t - p[0], a[1] + dz * t - p[1])
      if (d < rr && d < (best?.d ?? Infinity)) best = { seg, s: s + l * t, d }
      s += l
    }
  }
  return best
}

// Pulls segment seg's point s along it by (dx, dz): every point within reach moved by a smooth share of it (all of it
// at s, none at the reach's ends), and none at the segment's own ends, which stay with their nodes. Points are added
// every STEP over the stretch it bends, so a long straight with two points curves too. Returns the reach.
// reach: a number, or [back, ahead] (how far it reaches towards the start and towards the end)
export function bendSeg(seg, s, dx, dz, reach = Math.max(BEND_MIN, Math.hypot(dx, dz) * BEND_K)) {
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
    out[i] = [out[i][0] + dx * w, out[i][1] + dz * w, out[i][2] ?? 0]
  }
  seg.pts = out
  return far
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
const lenOf = seg => { let l = 0; for (let i = 1; i < seg.pts.length; i++) l += Math.hypot(seg.pts[i][0] - seg.pts[i - 1][0], seg.pts[i][1] - seg.pts[i - 1][1]); return l }

// one road edit on network N: what it changed ({ changed: [segment ids], nodes: [node ids] }), or null if it found
// nothing where it was made
export function applyRoadEdit(N, e) {
  if (e.op === 'corner') {
    const nd = nodeNear(N, e.at)
    if (!nd || !Number.isInteger(e.i) || !(e.f > 0)) return null
    nd.tune ??= { round: 1, corners: {} }
    nd.tune.corners = { ...nd.tune.corners, [e.i]: e.f }
    return { changed: [], nodes: [nd.id] }
  }
  if (e.op === 'point') {
    const hit = roadNear(N, e.at, halfOf)
    if (!hit) return null
    pointsOf(N).push(pointAlong(hit.seg, hit.s))
    return { changed: [], nodes: [] }
  }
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
    const seg = hit.seg, pts = pointsOn(N, seg), total = lenOf(seg)
    // (a point taken is dragged itself; the bend reaches to the points either side of it, or the road's ends)
    const mine = pts.find(p => Math.abs(p.s - hit.s) < POINT_NEAR)
    const s = mine ? mine.s : hit.s
    const prev = pts.filter(p => p.s < s - POINT_NEAR).at(-1)?.s ?? 0, next = pts.find(p => p.s > s + POINT_NEAR)?.s ?? total
    const free = Math.max(BEND_MIN, Math.hypot(dx, dz) * BEND_K)
    const reach = pts.length ? [Math.max(1, s - prev), Math.max(1, next - s)] : [free, free]
    const before = pts.filter(p => p !== mine).map(p => [p.k, seg.id, p.s])
    bendSeg(seg, s, dx, dz, reach)
    seg.pushed = true
    // (the others stay where they were along it, the one dragged where it went)
    const after = before.map(([k, id, s0]) => [k, id, s0 + (lenOf(seg) - total) * (s0 > s ? 1 : 0)])
    keepPoints(N, [seg.id], after)
    if (mine) pointsOf(N)[mine.k] = pointAlong(seg, roadNear(N, [pointsOf(N)[mine.k][0] + dx, pointsOf(N)[mine.k][1] + dz], 99, seg).s)
    return { changed: [seg.id], nodes: [seg.a, seg.b] }
  }
  return null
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
export function editNet(N, board, table = EDITS) {
  const missed = []
  for (const e of editsOf(board, table).roads) if (!applyRoadEdit(N, e)) missed.push(e)
  return missed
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
    const i = houseNear(at, e.at)
    if (i < 0) { missed.push(e); continue }
    const r = hlist[i]
    if (e.gone) { r.gone = true; at[i] = { x: NaN, z: NaN }; continue }
    if (e.to) { r[1] = e.to[0]; r[2] = e.to[1]; at[i] = { x: e.to[0], z: e.to[1] } }
    if (Number.isFinite(e.a)) r[6] = e.a
    r.edited = true
  }
  for (let i = hlist.length - 1; i >= 0; i--) if (hlist[i].gone) hlist.splice(i, 1)
  return missed
}

// two tables of edits, one after the other (the file's, then the ones made since and kept in the browser)
export const joinEdits = (a = {}, b = {}) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => [k, {
  roads: [...(a[k]?.roads ?? []), ...(b[k]?.roads ?? [])], houses: [...(a[k]?.houses ?? []), ...(b[k]?.houses ?? [])] }]))
