// Rounding a route's sharp corners (infra.js route): a truck or bus can't turn about a point, so where the line it
// drives (its middle line, the lane beside it) bends tighter than a radius it can steer, the stretch round the corner
// gives way to a circular arc between straight legs along the ways in and out. Road bends drawn from the map's
// polylines (a hairpin's corner is one point), the joins of a turn's pieces and a car park's square corners all go this
// way. Pure geometry on arrays, no three.js.

// the radius a vehicle's lane line keeps to at least: on the roads and tracks, and in a car park or yard, where they
// creep round (and the corners are tighter)
export const TURN_R = 5, LOT_R = 3
// how far back and on a corner's arc may reach along the ways in and out, at most
export const CORNER_REACH = 14

const hyp = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])

// the radius of pts' line at i, from the points w back and w on along it (Infinity on the straight)
export function radiusAt(pts, i, w = 2) {
  const a = walkTo(pts, i, -1, w), b = walkTo(pts, i, 1, w)
  if (a === i || b === i) return Infinity
  const ux = pts[i][0] - pts[a][0], uz = pts[i][1] - pts[a][1], vx = pts[b][0] - pts[i][0], vz = pts[b][1] - pts[i][1]
  const lu = Math.hypot(ux, uz), lv = Math.hypot(vx, vz)
  if (lu < 1e-6 || lv < 1e-6) return Infinity
  const th = Math.acos(Math.max(-1, Math.min(1, (ux * vx + uz * vz) / (lu * lv))))
  return th < 1e-4 ? Infinity : (lu + lv) / 2 / th
}

// the index d along pts from i, going step (1 or -1) (the last one there is, at an end)
function walkTo(pts, i, step, d) {
  let s = 0, j = i
  while (pts[j + step] && s < d) { s += hyp(pts[j], pts[j + step]); j += step }
  return j
}

// the direction of the line at index i (from the point before it to it, or from it to the next at the start)
const dirAt = (pts, i) => {
  const p = pts[Math.max(0, i - 1)], q = pts[Math.max(1, i)], l = hyp(p, q) || 1
  return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]
}

// the arc for a corner (between pts[a] and pts[b], the ways in and out meeting at C, L back from it on each), with the
// lane, piece and height of each new point from the old line's by how far along it is: { line, nl, ni }
function arcOf(pts, lane, ids, { a, b, C, L, R, tA, tB }) {
  const T1 = [C[0] - tA[0] * L, C[1] - tA[1] * L], T2 = [C[0] + tB[0] * L, C[1] + tB[1] * L]
  const side = Math.sign(tA[0] * tB[1] - tA[1] * tB[0]), nA = [-tA[1] * side, tA[0] * side], O = [T1[0] + nA[0] * R, T1[1] + nA[1] * R]
  const a0 = Math.atan2(T1[1] - O[1], T1[0] - O[0]), a1 = Math.atan2(T2[1] - O[1], T2[0] - O[0])
  let sweep = a1 - a0; while (sweep > Math.PI) sweep -= 2 * Math.PI; while (sweep < -Math.PI) sweep += 2 * Math.PI
  const line = []
  const leg = (p, q) => { const m = Math.max(1, Math.ceil(hyp(p, q))); for (let k = 1; k <= m; k++) line.push([p[0] + (q[0] - p[0]) * k / m, p[1] + (q[1] - p[1]) * k / m]) }
  leg(pts[a], T1)
  const m = Math.max(2, Math.ceil(Math.abs(sweep) * R / .75))
  for (let k = 1; k <= m; k++) { const g = a0 + sweep * k / m; line.push([O[0] + Math.cos(g) * R, O[1] + Math.sin(g) * R]) }
  leg(T2, pts[b])
  line.pop()
  const total = line.reduce((t, p, k) => t + hyp(k ? line[k - 1] : pts[a], p), 0) + hyp(line.at(-1) ?? pts[a], pts[b])
  const ya = pts[a].y, yb = pts[b].y, nl = [], ni = []
  let acc = 0
  line.forEach((p, k) => {
    acc += hyp(k ? line[k - 1] : pts[a], p)
    const f = acc / total
    nl.push(lane[a] + (lane[b] - lane[a]) * f); ni.push(f < .5 ? ids[a] : ids[b])
    if (ya != null && yb != null) p.y = ya + (yb - ya) * f
  })
  return { line, nl, ni }
}

// how far off the asphalt the lane line beside points pts[i0..i1] (lanes ln) comes at worst (off(x, z): how far a point
// is off a road's edge), the lane to the left of the way along as infra.js's Path.side puts it
function offBy(pts, ln, i0, i1, off, onRoad = () => true) {
  let worst = 0
  for (let i = i0; i <= i1; i++) {
    if (!onRoad(i)) continue
    const p = pts[Math.max(0, i - 2)], q = pts[Math.min(pts.length - 1, i + 2)], l = hyp(p, q) || 1
    const x = pts[i][0] - (q[1] - p[1]) / l * ln[i], z = pts[i][1] + (q[0] - p[0]) / l * ln[i]
    worst = Math.max(worst, off(x, z))
  }
  return worst
}

// pts, lane, ids: a route's points, the lane offset at each and the piece each is on (changed in place). ok(i): may the
// point at i be moved (not on the E18, a roundabout's laid-out way, or points laid where they are). off(x, z), if
// given: how far a point is off the asphalt; on the roads (not a haul track's 'field' nor a car park, where the ground
// is the way) a corner is rounded no further off it than its lane line already was. Returns how many corners it
// rounded.
export function roundCorners(pts, lane, ids, ok, { turnR = TURN_R, lotR = LOT_R, reach = CORNER_REACH, lot = id => id === 'lot', off = null, offOk = id => id === 'field' || id === 'lot' } = {}) {
  let rounded = 0
  for (let i = 1; i < pts.length - 1; i++) {
    if (!ok(i)) continue
    const need = (lot(ids[i]) ? lotR : turnR) + Math.abs(lane[i] ?? 0)
    const r0 = radiusAt(pts, i)
    if (r0 >= need) continue
    // (the legs grow until an arc between them is wide enough, or they reach as far as they may; then the widest of
    // those arcs that keeps on the asphalt)
    const cands = []
    for (let d = 2; d <= reach; d += .5) {
      const a = walkTo(pts, i, -1, d), b = walkTo(pts, i, 1, d)
      if (a === b || a === i || b === i) continue
      let fine = true
      for (let k = a; k <= b && fine; k++) fine = ok(k)
      if (!fine) break
      const tA = dirAt(pts, a), tB = dirAt(pts, Math.min(b + 1, pts.length - 1)), cos = tA[0] * tB[0] + tA[1] * tB[1]
      const th = Math.acos(Math.max(-1, Math.min(1, cos)))
      // (a hairpin, turning back on itself: no corner between the ways in and out to round)
      if (th > 2.6 || th < .05) break
      // where the ways in and out meet
      const A = pts[a], B = pts[b], den = tA[0] * tB[1] - tA[1] * tB[0]
      if (Math.abs(den) < 1e-6) break
      const t = ((B[0] - A[0]) * tB[1] - (B[1] - A[1]) * tB[0]) / den, C = [A[0] + tA[0] * t, A[1] + tA[1] * t]
      // (C behind A or past B: the line wanders between them, not one corner)
      if (t <= 0 || (C[0] - B[0]) * tB[0] + (C[1] - B[1]) * tB[1] > 0) continue
      const L = Math.min(hyp(A, C), hyp(C, B)), R = L / Math.tan(th / 2)
      if (R <= r0 * 1.05) continue
      cands.push({ a, b, C, L, R, tA, tB })
      if (R >= need) break
    }
    let best = null
    for (let n = cands.length - 1; n >= 0 && !best; n--) {
      const c = cands[n], { a, b } = c
      let road = !!off
      if (road) { road = false; for (let k = a; k <= b && !road; k++) road = !offOk(ids[k]) }
      if (!road) { best = c; break }
      // (only where the road was: an arc on to a haul track may leave the asphalt where the track does)
      const arc = arcOf(pts, lane, ids, c), was = offBy(pts, lane, a, b, off, k => !offOk(ids[k]))
      const P = [pts[a - 1] ?? pts[a], pts[a], ...arc.line, pts[b], pts[b + 1] ?? pts[b]], Ln = [lane[a], lane[a], ...arc.nl, lane[b], lane[b]]
      const Id = [ids[a], ids[a], ...arc.ni, ids[b], ids[b]]
      if (offBy(P, Ln, 1, P.length - 2, off, k => !offOk(Id[k])) <= Math.max(.3, was + .1)) best = { ...c, arc }
    }
    if (!best) continue
    const { line, nl, ni } = best.arc ?? arcOf(pts, lane, ids, best), { a, b } = best
    pts.splice(a + 1, b - a - 1, ...line); lane.splice(a + 1, b - a - 1, ...nl); ids.splice(a + 1, b - a - 1, ...ni)
    rounded++
    i = a + line.length
  }
  return rounded
}

// The line a route is driven along (its lane beside its middle: Path.side with P.laneAt), as few points as keep its
// shape: walked every STEP, a point kept where it has turned TURN_EPS since the last one kept, or gone TRACE_MAX on
// (debugview.js draws it; drawn every few units it cut the roundabouts' corners into polygons). [[x, y, z], ...]
const STEP = .5, TURN_EPS = .05, TRACE_MAX = 8
export function traceLine(P) {
  const q = [0, 0, 0], at = s => { const ln = P.laneAt ? P.laneAt(s) : 0; if (ln) P.side(s, ln, q); else P.at(s, q); return [q[0], q[1], q[2]] }
  const out = [at(0)], dist = (a, b) => Math.hypot(b[0] - a[0], b[2] - a[2])
  // (from the last point kept, A, the way to each point walked to, against the way to the first: kept the step before
  // it strays)
  let A = out[0], prev = A, h0 = null
  for (let s = STEP; ; s += STEP) {
    const end = s >= P.len, p = at(Math.min(s, P.len)), h = Math.atan2(p[2] - A[2], p[0] - A[0])
    if (h0 == null) h0 = h
    let d = Math.abs(h - h0); if (d > Math.PI) d = 2 * Math.PI - d
    if ((d > TURN_EPS || dist(A, p) > TRACE_MAX) && prev !== A) { out.push(prev); A = prev; h0 = Math.atan2(p[2] - A[2], p[0] - A[0]) }
    if (end) { out.push(p); return out }
    prev = p
  }
}
