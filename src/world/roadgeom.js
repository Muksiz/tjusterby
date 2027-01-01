// The shapes of the road network (roadgraph.js): what roadmesh.js draws and land.js lays the ground to. No three.js.
//
// At a junction every segment is trimmed back from the node's middle, far enough that its edges clear the segments
// beside it, and the node's own asphalt fills the space between: from each segment's last row round a rounded corner
// to the next one's (as Cities: Skylines builds its intersections from the segments that meet at a node). Two segments
// alone at a node meet in one shared row, square to the way through; a dead end just stops; a roundabout's ring and a
// turning circle cover the end of the roads that come into them.
//
// Where two segments of the same width run on through a junction in line (a T, or a crossroads), they are one road
// through it, untrimmed, its markings carried on, and each other road (an arm) is trimmed back to that road's edge and
// joins it in two rounded corners: the asphalt of the node is only the arm's mouth. Two segments alone at a node bend
// in one mitred row.
//
// nodeShape(N, nid): { trims: { [segment id]: how far from the node it is trimmed }, rows: { [segment id]: its end row
// there [left, right] (left and right of the way out of the node), each [x, z, y] }, fills: the node's asphalt, pieces
// { c: [x, z, y], pts: [[x, z, y], ...] } each a fan from c round pts (none where there is none), outline: all of
// them as one ring (or null), corners: the rounded corners' curves { from, to, pts } (where the edge lines go), gaps:
// where a road through it is open to an arm { seg, a, b, ref } (its edge line broken from a to b on ref's side),
// y: its middle's height }
// segShape(N, sid, shapes): the segment's samples { x, z, y, rx, rz, s } from one trim to the other, each with its
// row of edges, the end rows the nodes' own.
import { clamp, lerp } from './geo.js'
import { TYPES, segsAt, fromNode, lenOf, pointAt, dist, unit, nearestOn, widthAlong } from './roadgraph.js'

export const MAX_TRIM = 22
const STEP = 1.5
// whether node nid is a junction: a roundabout, or three roads or more
const isJunctionAt = (N, nid) => { const n = N.nodes[nid]; return !!n && ((n.kind === 'ring' && !!n.ring) || segsAt(N, nid).length >= 3) }
// A kerb corner's bends (pts [x, z, ...] along it): its tightest radius, from each step's turn, and its sharpest single
// kink, in degrees (scripts/junctionplot.js reports them; a corner tighter than TIGHT is widened, WIDEN)
export function bends(pts) {
  let r = Infinity, kink = 0
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1]
    const ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - b[0], vz = c[1] - b[1], lu = Math.hypot(ux, uz), lv = Math.hypot(vx, vz)
    if (lu < 1e-4 || lv < 1e-4) continue
    const t = Math.acos(clamp((ux * vx + uz * vz) / lu / lv, -1, 1))
    kink = Math.max(kink, t * 180 / Math.PI)
    if (t > 1e-3) r = Math.min(r, (lu + lv) / 2 / t)
  }
  return { r, kink }
}
// the tightest radius of any of corners
const tightest = corners => Math.min(Infinity, ...corners.map(c => bends(c.pts).r))
// a kerb corner tighter than this is too sharp to look right (or for a truck's rear wheels): its junction is widened, its
// corners reaching further round by each of WIDEN in turn (no further than the last: else the junction grows too wide)
export const TIGHT = 2.5
const WIDEN = [1, 1.25, 1.5, 1.8]
// What a widened corner may not make worse (each counted): running more than CUT into the carriageway of a road it joins
// (curving back across a slip road's lane), or leaving or meeting a road at more than SLANT degrees (a cusp): [cuts,
// slants]. A widening with more of either is not taken.
const CUT = 1, SLANT = 30
function flaws(N, corners) {
  const ang = (u, v) => Math.acos(clamp(Math.abs(u[0] * v[0] + u[1] * v[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]) || 1), 0, 1)) * 180 / Math.PI
  const along = (sg, p) => { const r = nearestOn(sg.pts, p), a = sg.pts[r.i], b = sg.pts[r.i + 1] ?? a; return [b[0] - a[0], b[1] - a[1]] }
  const n = [0, 0]
  for (const c of corners) {
    const sf = N.segs[c.from], st = N.segs[c.to], p = c.pts, k = p.length
    if (!sf || !st || k < 3) continue
    let worst = 0
    for (const q of p.slice(1, -1)) for (const sg of [sf, st]) worst = Math.min(worst, nearestOn(sg.pts, q).d - (sg.w ?? TYPES[sg.type].w) / 2)
    if (worst < -CUT) n[0]++
    if (Math.max(ang([p[1][0] - p[0][0], p[1][1] - p[0][1]], along(sf, p[0])), ang([p[k - 1][0] - p[k - 2][0], p[k - 1][1] - p[k - 2][1]], along(st, p[k - 1]))) > SLANT) n[1]++
  }
  return n
}
const worse = (f, base) => f[0] > base[0] || f[1] > base[1]
// the steps a kerb corner's curve is drawn in (a tight one turns through as much as 150°)
const UNDER = .4                 // how far a mouth's asphalt runs in under the road it opens on
const CORNER_STEPS = 16
// how far a kerb corner reaches round between two roads, by the road types that meet there (the larger of the two): a
// truck's turn (corners.js TURN_R round its lane line) keeps on the asphalt round a country road's or a ramp's, a
// street's in town is tighter
export const CURB = { vag: 7, ramp: 7, motorvag: 8, grus: 5, sten: 4, gata: 5 }
// a ramp where it meets an ordinary road: a small corner, not the wide sweep of a road into a road
export const RAMP_CURB = 1
export const curbOf = (...segs) => segs.some(s => s.type === 'ramp') && segs.some(s => s.type !== 'ramp') && !segs.some(s => s.type === 'motorvag') ? RAMP_CURB : Math.max(...segs.map(s => CURB[s.type] ?? CURB.vag))
// a junction's own tuning (junctiontune.js, set in the junction editor): `round` scales how far all its kerb corners
// reach round, `corners[i]` its i-th corner's (in the order of the shape's corners) on top of that
export const reachOf = (nd, i) => (nd.tune?.round ?? 1) * (i == null ? 1 : nd.tune?.corners?.[i] ?? 1)
// (a segment may carry a width of its own, `w`)
const half = seg => (seg.w ?? TYPES[seg.type]?.w ?? 5) / 2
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

// the segments at a node in order round it (anticlockwise seen from above, by angle), each with its way out (d); not one that
// isn't built yet (seg.off: roads.js setBuilt), so the road it will leave runs past as if it weren't there
function around(N, nid) {
  const nd = N.nodes[nid]
  return segsAt(N, nid).filter(s => !s.off).map(seg => {
    // (a segment that starts and ends at this node, a loop, is taken at its start only)
    const d = outDir(seg, nid)
    return { seg, d, h: half(seg), a: Math.atan2(d[1], d[0]) }
  }).sort((p, q) => p.a - q.a || (p.seg.id < q.seg.id ? -1 : 1)).map(o => ({ ...o, nd }))
}

export function nodeShape(N, nid) {
  const nd = N.nodes[nid], list = around(N, nid), out = { trims: {}, rows: {}, outline: null, fills: [], corners: [], gaps: [], y: nd.y, kind: nd.kind }
  for (const o of list) out.trims[o.seg.id] = 0
  const k = list.length
  // a dead end, a roundabout, a turning circle, a merge lane's end or the way off the board: nothing to trim
  if (k < 2 || nd.kind !== 'plain') {
    for (const o of list) out.rows[o.seg.id] = rowAt(o.seg, nid, 0)
    return out
  }
  // (a road that ends in two ramps, each carrying straight on from its own half: mapedit.js fork. Nothing between them)
  if (nd.fork) {
    for (const o of list) out.rows[o.seg.id] = rowAt(o.seg, nid, 0)
    return out
  }
  // the road through: the two of the same width nearest in line (a bend of up to 52°, 63° when they are alone)
  let thru = null
  for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) {
    const p = list[i], q = list[j], ang = Math.acos(clamp(-(p.d[0] * q.d[0] + p.d[1] * q.d[1]), -1, 1))
    if (Math.abs(p.h - q.h) > .01 || ang > (k === 2 ? 1.1 : .9)) continue
    // (of two nearly as straight: the wider, then the one that was there first, the map's own)
    const rank = p.h * 10 + (p.seg.base && q.seg.base ? 1 : 0)
    if (!thru || (Math.abs(ang - thru.ang) < .05 ? rank > thru.rank : ang < thru.ang)) thru = { p, q, ang, rank }
  }
  // At a tight fork like Box, two mouths on one side of the through road would
  // overlap. Fill the whole junction once, measuring the bearings beyond the bend.
  if (k >= 5 && list.some((o, i) => Math.cos(o.a - list[(i + 1) % k].a) > .94)) {
    thru = null
    for (const o of list) {
      const [x, z] = pointAt(fromNode(o.seg, nid), 10)
      o.d = unit(x - nd.x, z - nd.z)
      o.a = Math.atan2(o.d[1], o.d[0])
    }
    list.sort((a, b) => a.a - b.a)
  }
  if (thru) return throughShape(out, nd, list, thru, N)
  // (widened where a corner comes out too tight, as throughShape's arms are: the best of WIDEN tried kept, of those no
  // worse by flaws)
  if (list.some((o, i) => curbOf(o.seg, list[(i + 1) % k].seg) === RAMP_CURB)) { plainShape(out, nd, list, 1); return out }
  let best = null, base = null
  for (const boost of WIDEN) {
    plainShape(out, nd, list, boost)
    const r = tightest(out.corners), f = flaws(N, out.corners)
    if (boost === 1) base = f
    else if (worse(f, base)) continue
    if (!best || r > best.r + 1e-6) best = { r, boost }
    if (r >= TIGHT) break
  }
  if (best.r < TIGHT && best.boost !== WIDEN[WIDEN.length - 1]) plainShape(out, nd, list, best.boost)
  return out
}

// a junction with no road through it: each segment trimmed back to its corners, `boost` times as far round as they reach
function plainShape(out, nd, list, boost) {
  const nid = nd.id, k = list.length
  for (const o of list) out.trims[o.seg.id] = 0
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
    const fi = pr.straight ? 0 : curbOf(pr.o.seg, pr.q.seg) * boost * reachOf(nd, pairs.indexOf(pr))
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
    const small = !pr.straight && pr.span < Math.PI * .75 && curbOf(pr.o.seg, pr.q.seg) === RAMP_CURB, own = (o, t) => small ? Math.min(out.trims[o.seg.id], t + RAMP_CURB) : out.trims[o.seg.id]
    const to = own(pr.o, pr.ti), tq = own(pr.q, pr.tq)
    // (a ramp's small corner stands where the two edges meet; from there the kerb follows each road's edge out)
    const before = edgeFrom(pr.o.seg, nid, to, out.trims[pr.o.seg.id], 1).reverse(), after = edgeFrom(pr.q.seg, nid, tq, out.trims[pr.q.seg.id], 0)
    const oL = out.rows[pr.o.seg.id][0], oR = small ? rowAt(pr.o.seg, nid, to)[1] : out.rows[pr.o.seg.id][1], qL = small ? rowAt(pr.q.seg, nid, tq)[0] : out.rows[pr.q.seg.id][0]
    ring.push(oL, ...before, oR)
    const di = outDir(pr.o.seg, nid, to), dq = outDir(pr.q.seg, nid, tq)
    const m = pr.straight ? null : meet([oR[0], oR[1]], di, [qL[0], qL[1]], dq)
    // (a cubic, its control points on the two edges back towards the node: the kerb leaves o's edge and runs into q's
    // along them. Where the edges meet behind both ends, at the meeting point's distance (a quadratic's one control point
    // there), each no further back than the other end lies along its edge; where they do not, a round curve's. Two roads
    // in line: straight across)
    let A = null, B = null
    if (!pr.straight) {
      const bo = [-di[0], -di[1]], bq = [-dq[0], -dq[1]], span = Math.hypot(qL[0] - oR[0], qL[1] - oR[1])
      const footQ = (qL[0] - oR[0]) * bo[0] + (qL[1] - oR[1]) * bo[1], footO = (oR[0] - qL[0]) * bq[0] + (oR[1] - qL[1]) * bq[1]
      let k1 = span * .5, k2 = span * .5
      if (m && m[0] < 0 && m[1] < 0) { k1 = Math.min(-m[0], Math.max(footQ, 0)); k2 = Math.min(-m[1], Math.max(footO, 0)) }
      k1 = footQ > 0 ? Math.max(k1, span * .4) : 0; k2 = footO > 0 ? Math.max(k2, span * .4) : 0
      A = [oR[0] + bo[0] * k1 * 2 / 3, oR[1] + bo[1] * k1 * 2 / 3]; B = [qL[0] + bq[0] * k2 * 2 / 3, qL[1] + bq[1] * k2 * 2 / 3]
      // A bend can put a control point outside the two rays of this fan,
      // folding the corner back across its own triangles. Pull it inside.
      if (k >= 5) {
        const area = (a, b) => cross2([a[0] - C[0], a[1] - C[1]], [b[0] - C[0], b[1] - C[1]])
        for (let i = 0; i < 8 && (area(oR, A) < 0 || area(A, B) < 0 || area(B, qL) < 0); i++) {
          for (const j of [0, 1]) { A[j] = lerp(A[j], (oR[j] + qL[j]) / 2, .5); B[j] = lerp(B[j], (oR[j] + qL[j]) / 2, .5) }
        }
      }
    }
    const curve = []
    for (let s = 1; s < CORNER_STEPS; s++) {
      const t = s / CORNER_STEPS, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t
      const x = A ? a * oR[0] + b * A[0] + c * B[0] + d * qL[0] : lerp(oR[0], qL[0], t)
      const z = A ? a * oR[1] + b * A[1] + c * B[1] + d * qL[1] : lerp(oR[1], qL[1], t)
      curve.push([x, z, lerp(oR[2], qL[2], t)])
    }
    ring.push(...curve, ...(after.length ? [qL, ...after.slice(0, -1)] : []))
    corners.push({ from: pr.o.seg.id, to: pr.q.seg.id, pts: [...before, oR, ...curve, qL, ...after], straight: pr.straight })
  })
  out.outline = ring
  out.corners = corners
  out.fills = [{ c: [nd.x, nd.z, nd.y], pts: ring }]
  return out
}

// A node with a road through it (thru: { p, q, ang }): p and q meet in one row at the middle, mitred where they bend,
// and every other segment is an arm, trimmed to where its edges meet the through road's edge, with a rounded corner each
// side and its mouth the node's asphalt
function throughShape(out, nd, list, { p, q, ang }, N) {
  const C = [nd.x, nd.z], t = unit(q.d[0] - p.d[0], q.d[1] - p.d[1]), h = p.h, m = h / Math.cos(ang / 2)
  for (const o of [p, q]) {
    const n = right(o === q ? t : [-t[0], -t[1]])
    out.rows[o.seg.id] = [[C[0] - n[0] * m, C[1] - n[1] * m, nd.y], [C[0] + n[0] * m, C[1] + n[1] * m, nd.y]]
  }
  const arms = list.filter(o => o !== p && o !== q)
  if (!arms.length) return out
  const nT = right(t), ring = []
  // one arm's corners and mouth, its corners reaching `boost` times as far round as they would (WIDEN)
  const armShape = (o, boost) => {
    // the side of the through road the arm is on, and that side's edge of each of its two segments (X): from the node
    // along X's way out, h out to that side
    const side = Math.sign(o.d[0] * nT[0] + o.d[1] * nT[1]) || 1, nS = [nT[0] * side, nT[1] * side]
    const edgeOf = X => { const n = right(X.d), k = Math.sign(n[0] * nS[0] + n[1] * nS[1]) || 1; return { X, n: [n[0] * k, n[1] * k], k } }
    const edges = [edgeOf(p), edgeOf(q)]
    // the arm's two edges (sg -1 its left, 1 its right of the way out): where each first leaves the through road, on
    // whichever segment's edge it meets ahead of the node (u along the arm, v along that segment)
    const r = right(o.d), hits = [-1, 1].map(sg => {
      const A = [C[0] + r[0] * o.h * sg, C[1] + r[1] * o.h * sg]
      // (the corner on that side goes round onto the segment that runs away from the arm on that side: for an arm that
      // leaves at a slant, its edges meet the through road's on the same side of the node, and the wide side's corner
      // belongs on the other segment, not hooked back onto the near one)
      let best = null
      const away = e => e.X.d[0] * r[0] * sg + e.X.d[1] * r[1] * sg > 0
      for (const e of edges) {
        const E = [C[0] + e.n[0] * h, C[1] + e.n[1] * h], mm = meet(A, o.d, E, e.X.d)
        if (!mm) continue
        const cand = { sg, e, u: mm[0], v: mm[1] }
        const rank = c => (away(c.e) ? 2 : 0) + (c.v >= -.01 ? 1 : 0)
        if (!best || rank(cand) > rank(best) || (rank(cand) === rank(best) && cand.u < best.u)) best = cand
      }
      return best ?? { sg, e: edges[1], u: 0, v: 0 }
    })
    // (each corner's reach its own, tuned: reachOf; the arm trimmed for the farther of its two)
    const reach = [0, 1].map(j => curbOf(o.seg, p.seg, q.seg) * boost * reachOf(nd, out.corners.length + j)), fi = Math.max(...reach)
    const trim = Math.min(Math.max(0, ...hits.map(x => x.u)) + fi, MAX_TRIM, Math.max(.5, lenOf(o.seg.pts) / 2 - .5))
    out.trims[o.seg.id] = trim
    const row = out.rows[o.seg.id] = rowAt(o.seg, nd.id, trim)
    // each corner: from the through road's edge, fi further out along its segment than where the arm's edge meets it
    // (on the segment's own line, so a road that bends at the node is followed), round to the arm's edge at its trim;
    // its control point where the two edges meet
    // (a point on segment X's edge on the arm's side, s along it from the node, and the way the edge runs there)
    // (the segment's line from the node, run on into the next where it ends at a mere joint in the road, a plain node
    // with no other road: a short segment there would else stop the corner short, and squash it into a sharp turn)
    const lineOf = X => X.line ??= (() => {
      const P = fromNode(X.seg, nd.id), far = X.seg.a === nd.id ? X.seg.b : X.seg.a, fn = N.nodes[far], next = segsAt(N, far)
      if (fn?.kind !== 'plain' || next.length !== 2 || lenOf(P) > MAX_TRIM + 12) return P
      const on = next.find(sg => sg !== X.seg)
      if (!on || on.type !== X.seg.type) return P
      X.next = on
      return [...P, ...fromNode(on, far).slice(1)]
    })()
    const dirOn = (XP, at) => { const L = lenOf(XP), a = pointAt(XP, Math.min(at, L)), b = pointAt(XP, Math.min(at + 3, L)); return unit(b[0] - a[0], b[1] - a[1]) }
    const edgeAt = (X, n, sP) => {
      const XP = lineOf(X), c0 = pointAt(XP, sP), dP = dirOn(XP, Math.max(0, sP - 1.5))
      const nP = right(dP), kP = Math.sign(nP[0] * n[0] + nP[1] * n[1]) || 1
      return { P: [c0[0] + nP[0] * kP * h, c0[1] + nP[1] * kP * h, c0[2]], dP }
    }
    const corner = (x, fi) => {
      const { X, n } = x.e, v = Math.max(0, x.v)
      // (a through segment that ends at another junction close by is shared with it: the corner keeps to this node's
      // half of it, else the two junctions' corners run into each other on it, K196 and K245 14.5 apart on Tolkisvägen)
      const far = X.seg.a === nd.id ? X.seg.b : X.seg.a, shared = isJunctionAt(N, far) ? Math.max(lenOf(X.seg.pts) / 2, v + .5) : Infinity
      // (a ramp's small corner stands where the edges meet on its own side: from there its kerb follows the ramp's edge
      // out to the trim, which a slanting ramp's other side needs further out; else that side was one wide sweep)
      const small = curbOf(o.seg, p.seg, q.seg) === RAMP_CURB, to = small ? Math.min(trim, Math.max(0, x.u) + fi) : trim, sd = x.sg < 0 ? 0 : 1
      const Q = to < trim ? rowAt(o.seg, nd.id, to)[sd] : row[sd], qd = outDir(o.seg, nd.id, Math.max(0, to - 1.5)), end = Math.min(lenOf(lineOf(X)) - .5, shared), own = Math.min(lenOf(X.seg.pts) - .5, shared)
      let sP = Math.min(v + fi, end), { P, dP } = edgeAt(X, n, sP)
      // (the control point where the through road's edge, as it runs at P, meets the arm's edge: on a road that curves
      // away from the node a straight line from the node would put it off the asphalt, and the corner would spike out.
      // Where they meet further out than the arm's first direction said (a slip road leaving at a slant and curving
      // away), P goes out to fi past that too: else the curve ran back towards the node from P before it turned out
      // along the arm, a hook in the kerb and its line)
      let mk = null
      for (let k = 0; k < 3; k++) {
        mk = meet(P, [-dP[0], -dP[1]], Q, [-qd[0], -qd[1]])
        // (pushed out no further than the segment's own end: the joint's run-on is only so the first place is not cut short)
        if (!mk || mk[1] <= 0 || mk[0] >= fi - .1 || sP >= Math.max(own, Math.min(v + fi, end))) break
        sP = Math.min(sP + fi - mk[0], Math.max(own, Math.min(v + fi, end)))
        ;({ P, dP } = edgeAt(X, n, sP))
      }
      x.sP = sP
      // (a cubic: its first control point on the through road's edge as it runs at P, its second on the arm's edge as it
      // runs at Q, so the kerb leaves the one and runs into the other along them, never at an angle. Where the two edges
      // meet (mk) they are where a quadratic's one control point would be, at the meeting point; each no further than the
      // other end lies along its edge, so the curve never runs back towards the node along either road (a slip road
      // that curves away, K247: the arm's edge run back from Q met the through road's behind Q). Where the edges do not
      // meet ahead of both, a round curve's)
      const pts = [P], back = [-dP[0], -dP[1]], fq = [-qd[0], -qd[1]]
      const footQ = (Q[0] - P[0]) * back[0] + (Q[1] - P[1]) * back[1], footP = (P[0] - Q[0]) * fq[0] + (P[1] - Q[1]) * fq[1]
      const span = Math.hypot(Q[0] - P[0], Q[1] - P[1])
      let k1, k2
      if (mk && mk[0] > 0 && mk[1] > 0) { k1 = Math.min(mk[0], Math.max(footQ, 0)); k2 = Math.min(mk[1], Math.max(footP, 0)) }
      else k1 = k2 = span * .5
      // (at least a good share of the span, so the curve turns evenly, not all at its ends; none where the other end
      // lies ahead along the edge, not back towards the node, as at a wedge's nose: there any would hook back)
      k1 = footQ > 0 ? Math.max(k1, span * .4) : 0; k2 = footP > 0 ? Math.max(k2, span * .4) : 0
      const A = [P[0] + back[0] * k1 * 2 / 3, P[1] + back[1] * k1 * 2 / 3], B = [Q[0] + fq[0] * k2 * 2 / 3, Q[1] + fq[1] * k2 * 2 / 3]
      for (let s = 1; s < CORNER_STEPS; s++) {
        const f = s / CORNER_STEPS, g = 1 - f, a = g * g * g, b = 3 * g * g * f, c = 3 * g * f * f, d = f * f * f
        pts.push([a * P[0] + b * A[0] + c * B[0] + d * Q[0], a * P[1] + b * A[1] + c * B[1] + d * Q[1], lerp(P[2], Q[2], f)])
      }
      pts.push(Q, ...edgeFrom(o.seg, nd.id, to, trim, sd))
      return pts
    }
    const [cl, cr] = [corner(hits[0], reach[0]), corner(hits[1], reach[1])]
    // (left corner: from the through road to the arm; right: from the arm back to the through road)
    out.corners.push({ from: hits[0].e.X.seg.id, to: o.seg.id, pts: cl }, { from: o.seg.id, to: hits[1].e.X.seg.id, pts: [...cr].reverse() })
    // the mouth: round both corners, and back along the through road's edge (by its mitre corner on this side, where
    // the corners are on its two segments); fanned from a point on the arm's middle line, which sees all of it
    // (along the edge itself, every 1.5 units: a road that curves there would leave a straight line between the two
    // corners off its asphalt, a spike of the mouth's asphalt out over the verge. And UNDER in under that road, which is
    // drawn over it: edge to edge a hairline of ground showed between them where the road bends, K7)
    const tuck = p => [p[0] - nS[0] * UNDER, p[1] - nS[1] * UNDER, p[2]]
    const along = (x, from, to) => {
      const out = [], k = Math.max(1, Math.ceil(Math.abs(to - from) / 1.5))
      for (let i = 1; i < k; i++) out.push(tuck(edgeAt(x.e.X, x.e.n, from + (to - from) * i / k).P))
      return out
    }
    const [hl, hr] = hits, pts = [...cl, ...[...cr].reverse()]
    if (hl.e.X !== hr.e.X) pts.push(...along(hr, hr.sP, 0), tuck([C[0] + nS[0] * m, C[1] + nS[1] * m, nd.y]), ...along(hl, 0, hl.sP))
    else pts.push(...along(hr, hr.sP, hl.sP))
    const c = [C[0] + o.d[0] * trim * .5, C[1] + o.d[1] * trim * .5, nd.y]
    out.fills.push({ c, pts })
    ring.push(...pts)
    // the through road's edge line is open across the mouth (on both its segments: each keeps its own part)
    const a = cl[0], b = cr[0]
    // (and on the segment a corner runs on into past a joint: lineOf)
    for (const e of edges) for (const sg of [e.X.seg, e.X.next].filter(Boolean)) out.gaps.push({ seg: sg.id, a: [a[0], a[1]], b: [b[0], b[1]], ref: [C[0] + e.n[0] * (h + 3) + e.X.d[0] * 3, C[1] + e.n[1] * (h + 3) + e.X.d[1] * 3], arm: o.seg.id })
  }
  // (an arm whose corner comes out tighter than TIGHT is widened: its corners reach further round, up to WIDEN's last;
  // the best of those tried kept, of those no worse by flaws)
  for (const o of arms) {
    // (a ramp's corners stay small)
    if (curbOf(o.seg, p.seg, q.seg) === RAMP_CURB) { armShape(o, 1); continue }
    const save = [out.corners.length, out.fills.length, out.gaps.length, ring.length], back = () => { out.corners.length = save[0]; out.fills.length = save[1]; out.gaps.length = save[2]; ring.length = save[3] }
    let best = null, base = null
    for (const boost of WIDEN) {
      armShape(o, boost)
      const mine = out.corners.slice(save[0]), r = tightest(mine), f = flaws(N, mine)
      if (boost === 1) base = f
      if (boost === 1 || !worse(f, base)) {
        if (!best || r > best.r + 1e-6) best = { r, boost }
        if (r >= TIGHT) break
      }
      back()
    }
    if (best.r < TIGHT) armShape(o, best.boost)
  }
  out.outline = ring
  return out
}

// segment seg's edge (side 0 left, 1 right of the way out of node nid) from just past `from` out to `to`, a point every
// 1.5 or so, the last one at `to`; none where that is no way at all
function edgeFrom(seg, nid, from, to, side) {
  const n = to - from > .05 ? Math.ceil((to - from) / 1.5) : 0
  return Array.from({ length: n }, (_, i) => rowAt(seg, nid, i === n - 1 ? to : from + (to - from) * (i + 1) / n)[side])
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
    for (let k = 1; k < n; k++) {
      const f = k / n, q = [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]
      // (between two points of a merge lane, its rows too: a row of its own on every sample, or the edges zigzag)
      if (a[3] && b[3]) q.push([0, 1].map(e => [0, 1, 2].map(c => lerp(a[3][e][c], b[3][e][c], f))))
      fine.push(q)
    }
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
  // (a paved road's dead end narrowed to the small road that carries on from it, roadends.js: its rows drawn in towards
  // its middle. A dirt road's are its own, roadmesh.js drawSeg)
  const wide = seg.type === 'vag' ? widthAlong(N, seg) : null
  if (wide?.thin.some(Boolean)) for (const p of S) {
    const k = wide(p.s + s0) / TYPES[seg.type].w
    if (k < 1) p.row = p.row.map(q => [p.x + (q[0] - p.x) * k, q[1], p.z + (q[2] - p.z) * k])
  }
  // (a mitred end row reaches further along on its outer side: the samples it reaches past are left out, or the edge
  // folds back on itself)
  const prune = (from, step) => {
    const e = S[from], k = from + step * 2
    if (!S[k]) return
    const d = unit(S[k].x - e.x, S[k].z - e.z), reach = Math.max(...e.row.map(q => (q[0] - e.x) * d[0] + (q[2] - e.z) * d[1]))
    while (S.length > 3) {
      const i = from === 0 ? 1 : S.length - 2, p = S[i]
      if ((p.x - e.x) * d[0] + (p.z - e.z) * d[1] > reach + .3) break
      S.splice(i, 1)
      if (from) from = S.length - 1
    }
  }
  prune(0, 1); prune(S.length - 1, -1)
  return { seg, S, s0, s1, len: S[S.length - 1].s }
}

// The asphalt of a node as triangles ([[x, z, y] x 3], ...): each fill a fan from its middle round its outline, or, where
// the middle does not see all of the outline (a long kerb corner curving away down a sharp wedge: a fan laid asphalt
// out over the grass outside the kerb there), a fan as far as it sees and the rest cut into triangles of its own.
export function nodeTriangles(shape) {
  return (shape?.fills ?? []).flatMap(f => fillTriangles(f))
}
// how high a junction's asphalt lies at (x, z) (null outside it)
export function fillY(shape, x, z) {
  for (const [a, b, c] of nodeTriangles(shape)) {
    const p = [x, z], w = area2(a, b, c), u = area2(p, b, c) / w, v = area2(a, p, c) / w
    if (u >= 0 && v >= 0 && u + v <= 1) return u * a[2] + v * b[2] + (1 - u - v) * c[2]
  }
  return null
}
const area2 = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
// (how much of a fan's triangles may lie the wrong way round, a rounding's worth, units²)
const FOLD = .02
const made = new WeakMap()
export function fillTriangles(f) {
  let out = made.get(f)
  if (out) return out
  const { c, pts } = f, fan = pts.map((p, i) => [c, p, pts[(i + 1) % pts.length]])
  const signed = fan.map(t => area2(...t)), hand = Math.sign(signed.reduce((a, b) => a + b, 0)) || 1
  out = signed.reduce((a, v) => a + Math.max(0, -v * hand), 0) / 2 < FOLD ? fan : loopsOf(pts).flatMap(loop => seenFrom(c, loop) ?? cutEars(loop))
  made.set(f, out)
  return out
}
// an outline that crosses itself (a kerb that runs in over the road's edge and out again) cut at each crossing into loops
// that don't
function loopsOf(pts) {
  const n = pts.length
  for (let i = 0; i < n - 2; i++) for (let j = i + 2; j < n; j++) {
    if (!i && j === n - 1) continue
    const a = pts[i], b = pts[i + 1], c = pts[j], d = pts[(j + 1) % n], m = meet(a, [b[0] - a[0], b[1] - a[1]], c, [d[0] - c[0], d[1] - c[1]])
    if (!m || m[0] <= 1e-6 || m[0] >= 1 - 1e-6 || m[1] <= 1e-6 || m[1] >= 1 - 1e-6) continue
    const X = [0, 1, 2].map(k => lerp(a[k], b[k], m[0]))
    return [...loopsOf([X, ...pts.slice(i + 1, j + 1)]), ...loopsOf([...pts.slice(0, i + 1), X, ...pts.slice(j + 1)])]
  }
  return [pts]
}
// a simple outline's triangles: a fan from c, a place inside it, to the points c sees, and what lies out of its sight
// behind the line between two of them cut into ears. null where that doesn't come out as the outline (c outside it)
function seenFrom(c, pts) {
  const n = pts.length, area = T => T.reduce((s, t) => s + Math.abs(area2(...t)), 0), whole = Math.abs(pts.reduce((s, p, i) => s + cross2(p, pts[(i + 1) % n]), 0))
  const hidden = p => pts.some((a, i) => {
    const b = pts[(i + 1) % n]
    if (a === p || b === p) return false
    const m = meet(c, [p[0] - c[0], p[1] - c[1]], a, [b[0] - a[0], b[1] - a[1]])
    return m && m[0] > 1e-9 && m[0] < 1 - 1e-9 && m[1] >= -1e-9 && m[1] <= 1 + 1e-9
  })
  const seen = pts.map((p, i) => i).filter(i => !hidden(pts[i])), out = []
  if (seen.length < 3) return null
  seen.forEach((i, k) => {
    const j = seen[(k + 1) % seen.length], steps = (j - i + n) % n
    out.push([c, pts[i], pts[j]])
    if (steps > 1) out.push(...cutEars(Array.from({ length: steps + 1 }, (_, q) => pts[(i + q) % n])))
  })
  return Math.abs(area(out) - whole) < .02 ? out : null
}
// a simple outline's triangles, the roundest ear cut first each time
function cutEars(pts) {
  const P = pts.filter((p, i) => dist(p, pts[(i + 1) % pts.length]) > 1e-4), out = []
  const hand = Math.sign(P.reduce((s, p, i) => s + cross2(p, P[(i + 1) % P.length]), 0)) || 1
  if (P.length < 3) return out
  const holds = (a, b, c, p) => p !== a && p !== b && p !== c && area2(a, b, p) * hand > 1e-9 && area2(b, c, p) * hand > 1e-9 && area2(c, a, p) * hand > 1e-9
  while (P.length > 3) {
    let best = -1, bq = -1
    // (only a corner that turns the other way can lie inside an ear)
    const dents = P.filter((p, i) => area2(P[(i + P.length - 1) % P.length], p, P[(i + 1) % P.length]) * hand < 0)
    for (let i = 0; i < P.length; i++) {
      const a = P[(i + P.length - 1) % P.length], b = P[i], c = P[(i + 1) % P.length], A = area2(a, b, c) * hand
      if (A < -1e-9) continue
      // (its shape: 1 at best, 0 for a sliver)
      const q = Math.max(0, A) / (dist(a, b) ** 2 + dist(b, c) ** 2 + dist(c, a) ** 2)
      if (q > bq && !dents.some(p => holds(a, b, c, p))) { best = i; bq = q }
    }
    if (best < 0) return out
    out.push([P[(best + P.length - 1) % P.length], P[best], P[(best + 1) % P.length]])
    P.splice(best, 1)
  }
  out.push(P)
  return out
}
