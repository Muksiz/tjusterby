// The shapes of the road network (roadgraph.js): what roadmesh.js draws and land.js lays the ground to. No three.js.
//
// At a junction every segment is trimmed back from the node's middle, far enough that its edges clear the segments
// beside it, and the node's own asphalt fills the space between: from each segment's last row round a rounded corner
// to the next one's (as Cities: Skylines builds its intersections from the segments that meet at a node). Two segments
// alone at a node meet in one shared row, square to the way through; a dead end just stops; a roundabout's ring and a
// turning circle cover the end of the roads that come into them.
//
// nodeShape(N, nid): { trims: { [segment id]: how far from the node it is trimmed }, rows: { [segment id]: its end row
// there [left, right] (left and right of the way out of the node), each [x, z, y] }, outline: the node's asphalt as a
// ring of points [x, z, y] round it (none where there is none), corners: the rounded corners' curves (where the edge
// lines go), y: its middle's height }
// segShape(N, sid, shapes): the segment's samples { x, z, y, rx, rz, s } from one trim to the other, each with its
// row of edges, the end rows the nodes' own.
import { clamp, lerp } from './geo.js'
import { TYPES, segsAt, fromNode, lenOf, pointAt, dist, unit } from './roadgraph.js'

const FILLET = 2.6, MAX_TRIM = 22, STEP = 1.5
const half = seg => (TYPES[seg.type]?.w ?? 5) / 2
const right = d => [-d[1], d[0]] // to the right of travel (as infra.js's rx, rz)
const cross2 = (a, b) => a[0] * b[1] - a[1] * b[0]

// the direction a segment leaves node nid, near it (over its first few units)
function outDir(seg, nid, at = 0) {
  const P = fromNode(seg, nid), L = lenOf(P), a = pointAt(P, Math.min(at, L)), b = pointAt(P, Math.min(at + 3, L))
  return unit(b[0] - a[0], b[1] - a[1])
}
// where two lines p + d * t and q + e * u meet: [t, u], or null if they run (nearly) parallel
function meet(p, d, q, e) {
  const den = cross2(d, e)
  if (Math.abs(den) < 1e-6) return null
  const w = [q[0] - p[0], q[1] - p[1]]
  return [cross2(w, e) / den, cross2(w, d) / den]
}

// the segments at a node in order round it (anticlockwise seen from above, by angle), each with its way out (d)
function around(N, nid) {
  const nd = N.nodes[nid]
  return segsAt(N, nid).map(seg => {
    // (a segment that starts and ends at this node, a loop, is taken at its start only)
    const d = outDir(seg, nid)
    return { seg, d, h: half(seg), a: Math.atan2(d[1], d[0]) }
  }).sort((p, q) => p.a - q.a || (p.seg.id < q.seg.id ? -1 : 1)).map(o => ({ ...o, nd }))
}

export function nodeShape(N, nid) {
  const nd = N.nodes[nid], list = around(N, nid), out = { trims: {}, rows: {}, outline: null, corners: [], y: nd.y, kind: nd.kind }
  for (const o of list) out.trims[o.seg.id] = 0
  const k = list.length
  // a dead end, a roundabout, a turning circle, a merge lane's end or the way off the board: nothing to trim
  if (k < 2 || nd.kind !== 'plain') {
    for (const o of list) out.rows[o.seg.id] = rowAt(o.seg, nid, 0)
    return out
  }
  // two of the same width nearly in line: one shared row, square to the way through, no asphalt of the node's own
  if (k === 2) {
    const [p, q] = list, ang = Math.acos(clamp(-(p.d[0] * q.d[0] + p.d[1] * q.d[1]), -1, 1))
    if (ang < .5 && Math.abs(p.h - q.h) < .01) {
      const t = unit(q.d[0] - p.d[0], q.d[1] - p.d[1]) // the way through, from p's side to q's
      for (const o of [p, q]) {
        const dd = o === q ? t : [-t[0], -t[1]], n = right(dd), h = o.h, c = [nd.x, nd.z]
        out.rows[o.seg.id] = [[c[0] - n[0] * h, c[1] - n[1] * h, nd.y], [c[0] + n[0] * h, c[1] + n[1] * h, nd.y]]
      }
      return out
    }
  }
  // each pair of neighbours round the node (i, then j anticlockwise): where i's edge on j's side meets j's edge on i's
  // side; each segment is trimmed back to beyond the farther of its two corners, and a little more for the curve
  const C = [nd.x, nd.z]
  const pairs = list.map((o, i) => {
    const q = list[(i + 1) % k]
    let span = q.a - o.a
    if (span <= 0) span += Math.PI * 2
    // i's left edge (anticlockwise side: towards q) and q's right edge (towards i)
    const ni = [-o.d[1], o.d[0]], nq = [q.d[1], -q.d[0]]
    // (anticlockwise from d, seen from above with z down the screen: the normal (-dz, dx) is to the left of the way out)
    const pi = [C[0] + ni[0] * o.h, C[1] + ni[1] * o.h], pq = [C[0] + nq[0] * q.h, C[1] + nq[1] * q.h]
    let ti = 0, tq = 0, straight = span > Math.PI * .92
    if (!straight) {
      const m = meet(pi, o.d, pq, q.d)
      if (m && m[0] > -1 && m[1] > -1) { ti = Math.max(0, m[0]); tq = Math.max(0, m[1]) } else straight = true
    }
    return { o, q, ti, tq, straight, span }
  })
  for (const pr of pairs) {
    const fi = pr.straight ? 0 : FILLET * (1 + .15 * Math.max(pr.o.h, pr.q.h) / 2.5)
    out.trims[pr.o.seg.id] = Math.max(out.trims[pr.o.seg.id], pr.ti + fi)
    out.trims[pr.q.seg.id] = Math.max(out.trims[pr.q.seg.id], pr.tq + fi)
  }
  // a width that changes from one segment to the next (two in line): a short taper between them
  if (k === 2 && pairs.every(p => p.straight)) for (const o of list) out.trims[o.seg.id] = Math.max(out.trims[o.seg.id], 1.5 + 2 * Math.abs(list[0].h - list[1].h))
  // never more than the segment can give (it keeps at least a unit in the middle, its other end's trim aside)
  for (const o of list) out.trims[o.seg.id] = Math.min(out.trims[o.seg.id], MAX_TRIM, Math.max(.5, lenOf(o.seg.pts) / 2 - .5))
  for (const o of list) out.rows[o.seg.id] = rowAt(o.seg, nid, out.trims[o.seg.id])
  // the outline: round the node, each segment's end row (right then left of its way out), and from its left edge round
  // to the next one's right edge a curve (a quadratic Bézier, its control point where the two edges meet)
  const ring = [], corners = []
  // (each pair: from o's right edge, the side towards q, to q's left edge)
  pairs.forEach(pr => {
    const [oL, oR] = out.rows[pr.o.seg.id], [qL] = out.rows[pr.q.seg.id]
    ring.push(oL, oR)
    const di = outDir(pr.o.seg, nid, out.trims[pr.o.seg.id]), dq = outDir(pr.q.seg, nid, out.trims[pr.q.seg.id])
    const m = pr.straight ? null : meet([oR[0], oR[1]], di, [qL[0], qL[1]], dq)
    const K = m && m[0] < 0 && m[1] < 0 ? [oR[0] + di[0] * m[0], oR[1] + di[1] * m[0]] : null
    const curve = []
    for (let s = 1; s < 10; s++) {
      const t = s / 10, u = 1 - t
      const x = K ? u * u * oR[0] + 2 * u * t * K[0] + t * t * qL[0] : lerp(oR[0], qL[0], t)
      const z = K ? u * u * oR[1] + 2 * u * t * K[1] + t * t * qL[1] : lerp(oR[1], qL[1], t)
      curve.push([x, z, lerp(oR[2], qL[2], t)])
    }
    ring.push(...curve)
    corners.push({ from: pr.o.seg.id, to: pr.q.seg.id, pts: [oR, ...curve, qL], straight: pr.straight })
  })
  out.outline = ring
  out.corners = corners
  return out
}

// segment seg's row (its left and right edge, left and right of the way out of node nid) at `trim` from that node
function rowAt(seg, nid, trim) {
  const P = fromNode(seg, nid), L = lenOf(P), c = pointAt(P, Math.min(trim, L))
  // a merge lane's own row, where the segment ends at one
  const end = trim < .01 ? P[0] : null
  if (end?.[3]) {
    const [a, b] = end[3], d = outDir(seg, nid, 0), n = right(d)
    // [left, right] of the way out: the one further along n is on the right
    const ra = (a[0] - c[0]) * n[0] + (a[1] - c[1]) * n[1]
    return ra < 0 ? [a, b].map(q => [q[0], q[1], q[2]]) : [b, a].map(q => [q[0], q[1], q[2]])
  }
  const d = outDir(seg, nid, Math.max(0, Math.min(trim, L) - 1.5)), n = right(d), h = half(seg)
  return [[c[0] - n[0] * h, c[1] - n[1] * h, c[2]], [c[0] + n[0] * h, c[1] + n[1] * h, c[2]]]
}

// every node's shape
export function shapesOf(N) {
  const out = {}
  for (const nid of Object.keys(N.nodes)) out[nid] = nodeShape(N, nid)
  return out
}

// Segment sid from its trim at a to its trim at b: samples { x, z, y, rx, rz, s } about every 1.5 units (its own points
// kept), each with its row [[x, y, z] left, [x, y, z] right] (as roadmesh.js wants them: y up), the end rows the
// nodes' (so the asphalt meets theirs without a seam) and a merge lane's rows its own.
export function segShape(N, sid, shapes) {
  const seg = N.segs[sid], P = seg.pts, L = lenOf(P)
  const ta = shapes[seg.a]?.trims[sid] ?? 0, tb = shapes[seg.b]?.trims[sid] ?? 0
  const s0 = Math.min(ta, L / 2 - .25), s1 = Math.max(L - tb, L / 2 + .25)
  // the points from s0 to s1: the line's own between, and the two cut points (an untrimmed end its own point, which may
  // carry a merge lane's row)
  const pts = [s0 < .01 ? P[0] : pointAt(P, s0)]
  let acc = 0
  for (let i = 0; i < P.length; i++) {
    if (i) acc += dist(P[i - 1], P[i])
    if (acc > s0 + .3 && acc < s1 - .3) pts.push(P[i])
  }
  pts.push(s1 > L - .01 ? P[P.length - 1] : pointAt(P, s1))
  // (long straight pieces split, so the rows follow the ground and the lines bend with the road)
  const fine = [pts[0]]
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], n = Math.ceil(dist(a, b) / STEP)
    for (let k = 1; k < n; k++) fine.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n), lerp(a[2], b[2], k / n)])
    fine.push(b)
  }
  const h = half(seg), S = []
  let s = 0
  fine.forEach((p, i) => {
    const a = fine[Math.max(0, i - 1)], b = fine[Math.min(fine.length - 1, i + 1)], d = unit(b[0] - a[0], b[1] - a[1])
    if (i) s += dist(p, fine[i - 1])
    const rx = -d[1], rz = d[0]
    const row = p[3] ? p[3].map(q => [q[0], q[2], q[1]]) : [[p[0] - rx * h, p[2], p[1] - rz * h], [p[0] + rx * h, p[2], p[1] + rz * h]]
    S.push({ x: p[0], z: p[1], y: p[2], rx, rz, s, row })
  })
  // the end rows: the nodes' (their left and right are of the way out of the node: from b's end, the other way round)
  const ra = shapes[seg.a]?.rows[sid], rb = shapes[seg.b]?.rows[sid]
  const flip = r => [[r[1][0], r[1][2], r[1][1]], [r[0][0], r[0][2], r[0][1]]], keep = r => r.map(q => [q[0], q[2], q[1]])
  // (from a, the way out of a is the segment's own way: left and right as they are)
  if (ra && !P[0][3]) S[0].row = keep(ra)
  if (rb && !P[P.length - 1][3]) S[S.length - 1].row = flip(rb)
  return { seg, S, s0, s1, len: S[S.length - 1].s }
}

// the asphalt of a node as triangles: a fan from its middle round its outline ([[x, z, y] x 3], ...)
export function nodeTriangles(shape, nd) {
  const O = shape.outline
  if (!O || O.length < 3) return []
  const c = [nd.x, nd.z, shape.y], out = []
  for (let i = 0; i < O.length; i++) out.push([c, O[i], O[(i + 1) % O.length]])
  return out
}
