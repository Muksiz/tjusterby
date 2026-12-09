// The road network of a board: the map's road lines shaped into roads that run smoothly and meet cleanly, then given
// heights. No three.js and no DOM: land.js calls it, infra.js draws what it returns, the vehicles drive on it.
//
// shapeRoads(M) works in 2D, in this order:
//   1. every line is sampled (centripetal Catmull-Rom, which makes no loops at the simplified OSM corners) and eased
//      (ease) until no bend is tighter than its kind's RADIUS, so no road folds over itself;
//   2. the ends are tidied: ends close together meet in one point, an end that runs past a road is cut where it
//      crosses it, one that runs on top of a road is trimmed, one that stops on the motorway goes on under it to the
//      next road, and one just short of a road is carried on to it;
//   3. roads alongside the E18 keep clear of it;
//   4. junctions, every one a T (makeJunctions): one road runs through; every other road leaves its line far enough
//      out for a gentle curve and arrives on a short straight stub at the through road's edge, square to it or a
//      little skewed; a road that crosses becomes two such arms (a point marked .gap is not drawn across). Where only
//      road ends meet, the two that line up best become one smooth curve through the junction. Two ends that meet
//      alone are joined the same way, with no junction;
//   5. eased again, with the junctions pinned (p.pin);
//   6. the Kullo interchange (M.interchange): four ramps, each leaving the Sköldvik road at a T and running into a
//      merge lane beside the E18 that narrows into its outer lane;
//   7. what the map draws at each junction mouth (mouths): the rounded corners, and the gaps in the edge lines.
// levelRoads(net, yAt) then gives every point a height p.y: yAt along the road, smoothed, flat across it; arms meet the
// through road at its own height, and the ramps' merge lanes lie at the E18's. net.yOn(id, x, z) is the height of
// road id at (x, z) (its centre line's, nearest point): what the vehicles drive on.
//
// A road is { id, kind: 'e18' | 'road' | 'ramp', w, line }; a point of a line is [x, z] with, maybe, .gap (not drawn
// from here to the next), .pin, .y, .edge ([[x, z, y], [x, z, y]]: this row's left and right edge, instead of the
// default ±w/2 square to the line) and .e18k (a merge lane point beside E18 point k).
import { BOARD, clamp, lerp, smooth, sampleCurve, clipToBoard, crossings, dLine } from './geo.js'

const STEP = 1.5
// the tightest bend of each kind (centre line radius, map units)
export const RADIUS = { e18: 40, road: 10, ramp: 12 }
// the radius a junction's corners are rounded to (for a road 5 wide), and the straight stub an arm arrives on
const FILLET = 3.2, STUB = 6
// how far an arm may arrive skewed from square to the through road (radians)
const SKEW = .38
// out from the E18's middle: the outer lane's middle, where a merge lane ends (vehicles drive on in it)
export const RAMP_END = 4

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const unit = (x, z) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l] }
const right = d => [-d[1], d[0]] // to the right of travel, as infra.js's samples (rx, rz)
const add = (a, d, k = 1) => [a[0] + d[0] * k, a[1] + d[1] * k]
const rot = (d, a) => [d[0] * Math.cos(a) - d[1] * Math.sin(a), d[0] * Math.sin(a) + d[1] * Math.cos(a)]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1]
const onBoard = ([x, z], m = 3) => x > BOARD.x0 + m && x < BOARD.x1 - m && z > BOARD.z0 + m && z < BOARD.z1 - m
const nearestIdx = (line, p, max = Infinity) => { let bi = -1, bd = max; line.forEach((q, i) => { const d = dist(q, p); if (d < bd) { bd = d; bi = i } }); return bi }
// the direction of travel at l[k], in the order of the line
const dirAt = (l, k) => { const a = l[Math.max(0, k - 2)], b = l[Math.min(l.length - 1, k + 2)]; return unit(b[0] - a[0], b[1] - a[1]) }

// ---------- curves ----------
// evenly spaced points along a polyline (every `step` units), the last point kept
function resample(P, step = STEP) {
  const out = [[P[0][0], P[0][1]]]
  let need = step
  for (let i = 1; i < P.length; i++) {
    let a = P[i - 1], d = dist(a, P[i])
    while (d >= need) {
      const p = [lerp(a[0], P[i][0], need / d), lerp(a[1], P[i][1], need / d)]
      out.push(p); a = p; d = dist(a, P[i]); need = step
    }
    need -= d
  }
  const last = P[P.length - 1]
  if (dist(out[out.length - 1], last) > step * .35) out.push([last[0], last[1]])
  else out[out.length - 1] = [last[0], last[1]]
  return out
}
// centripetal Catmull-Rom through the points (no cusps or loops where the points bunch up), evenly resampled
function curve(pts) {
  const P = pts.filter((p, i) => !i || dist(p, pts[i - 1]) > .05), n = P.length
  if (n < 2) return P.map(p => [p[0], p[1]])
  const out = []
  for (let i = 0; i < n - 1; i++) {
    const p1 = P[i], p2 = P[i + 1]
    const p0 = i ? P[i - 1] : add(p1, [p1[0] - p2[0], p1[1] - p2[1]]), p3 = i < n - 2 ? P[i + 2] : add(p2, [p2[0] - p1[0], p2[1] - p1[1]])
    const t01 = Math.sqrt(dist(p0, p1)), t12 = Math.sqrt(dist(p1, p2)), t23 = Math.sqrt(dist(p2, p3))
    const m1 = [0, 1].map(c => (p2[c] - p1[c]) + t12 * ((p1[c] - p0[c]) / t01 - (p2[c] - p0[c]) / (t01 + t12)))
    const m2 = [0, 1].map(c => (p2[c] - p1[c]) + t12 * ((p3[c] - p2[c]) / t23 - (p3[c] - p1[c]) / (t12 + t23)))
    const m = Math.max(2, Math.ceil(dist(p1, p2) / .5))
    for (let k = 0; k < m; k++) {
      const t = k / m, t2 = t * t, t3 = t2 * t
      const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2
      out.push([0, 1].map(c => h00 * p1[c] + h10 * m1[c] + h01 * p2[c] + h11 * m2[c]))
    }
  }
  out.push([P[n - 1][0], P[n - 1][1]])
  return resample(out)
}
// a cubic Bézier from a to b (control points c1, c2), about every STEP units, both ends included
function cubic(a, c1, c2, b) {
  const len = dist(a, c1) + dist(c1, c2) + dist(c2, b), m = Math.max(4, Math.ceil(len / STEP)), out = []
  for (let k = 0; k <= m; k++) {
    const u = k / m, v = 1 - u, A = v * v * v, B = 3 * v * v * u, C = 3 * v * u * u, D = u * u * u
    out.push([A * a[0] + B * c1[0] + C * c2[0] + D * b[0], A * a[1] + B * c1[1] + C * c2[1] + D * b[1]])
  }
  return out
}
// the sharpest bend along P: 1 / radius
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
// Ease a line until no bend is tighter than R: every point that bends too sharply moves halfway towards the middle
// of its neighbours, over and over (the bend spreads out along the road until it fits). The ends, pinned points and
// the stretch across a junction (.gap) stay where they are.
function ease(P, R) {
  const k = 1 / R
  for (let it = 0; it < 800; it++) {
    let moved = 0
    for (let i = 1; i < P.length - 1; i++) {
      const a = P[i - 1], b = P[i], c = P[i + 1]
      if (b.pin || a.gap || b.gap) continue
      const ux = b[0] - a[0], uz = b[1] - a[1], vx = c[0] - b[0], vz = c[1] - b[1], la = Math.hypot(ux, uz), lb = Math.hypot(vx, vz)
      if (la < 1e-6 || lb < 1e-6) continue
      const th = Math.acos(clamp((ux * vx + uz * vz) / (la * lb), -1, 1))
      if (th <= k * (la + lb) / 2 * 1.02) continue
      b[0] += ((a[0] + c[0]) / 2 - b[0]) * .5; b[1] += ((a[1] + c[1]) / 2 - b[1]) * .5
      moved++
    }
    if (!moved) break
  }
}

// ---------- ends ----------
// Make road ends meet the roads they join. The simplified OSM lines often stop near another road's end (all such
// ends meet in one point, as at the Kungsporten roundabout), run a little past the road they meet (cut them where
// they cross it), or stop just short of it (carry them on to it). Ends at the board edge stay where they are.
// Everything is worked out on the original lines, so the order of the roads doesn't matter.
function tidyEnds(roads) {
  const inside = p => onBoard(p, 2)
  // each end with its line running towards it (the end is last); keep: how many points stay, to: the new end
  const ends = []
  for (const r of roads) for (const atStart of [true, false]) {
    const line = atStart ? r.line.slice().reverse() : r.line
    if (inside(line.at(-1)) && !line.at(-1).ring) ends.push({ r, atStart, line, end: line.at(-1), keep: line.length, to: null })
  }
  // ends close to each other meet halfway
  for (const e of ends) {
    if (e.to) continue
    const group = ends.filter(f => f.r !== e.r && !f.to && dist(f.end, e.end) < 6)
    if (!group.length) continue
    group.push(e)
    const c = [group.reduce((s, f) => s + f.end[0], 0) / group.length, group.reduce((s, f) => s + f.end[1], 0) / group.length]
    for (const f of group) f.to = c
  }
  for (const e of ends) {
    if (e.to) continue
    // does the last 10 units cross another road? then the road ends there (at the crossing farthest from the end,
    // so the whole stub goes)
    const { line } = e
    let k = line.length - 1, len = 0
    while (k > 0 && len < 10) { len += dist(line[k], line[k - 1]); k-- }
    for (const o of roads) {
      if (o === e.r) continue
      for (let j = k + 1; j < line.length; j++) {
        const [p] = crossings([line[j - 1], line[j]], o.line)
        if (p && j < e.keep) { e.keep = j; e.to = p }
      }
    }
    if (e.to) continue
    // otherwise carried on to the nearest point of a road just ahead
    let best = 6
    for (const o of roads) {
      if (o === e.r) continue
      for (const q of o.line) { const d = dist(q, e.end); if (d > .3 && d < best) { best = d; e.to = q.slice() } }
    }
  }
  for (const r of roads) {
    const [s, t] = [true, false].map(atStart => ends.find(e => e.r === r && e.atStart === atStart && e.to))
    // keep counts points from the far end of the line, so: drop the first n - s.keep and the last n - t.keep
    const n = r.line.length, line = r.line.slice(s ? n - s.keep : 0, t ? t.keep : n)
    if (s) line.unshift([...s.to])
    if (t) line.push([...t.to])
    r.line = line
  }
}
// points every STEP from p to q, q included, p not
const stretch = (p, q) => { const n = Math.max(1, Math.ceil(dist(p, q) / STEP)); return Array.from({ length: n }, (_, k) => [lerp(p[0], q[0], (k + 1) / n), lerp(p[1], q[1], (k + 1) / n)]) }

function settleEnds(roads) {
  const e18 = roads.find(r => r.kind === 'e18')
  const local = roads.filter(r => r.kind === 'road')
  // a road whose end runs on top of another road (Tolkisvägen over the start of Emsalövägen) stops where it joins it
  const nearOther = (r, p, d) => roads.some(o => o !== r && o.line.some(q => Math.abs(q[0] - p[0]) < d && dist(q, p) < d))
  for (const r of local) for (const end of [0, 1]) {
    const P = r.line
    if ((end ? P[P.length - 1] : P[0]).ring) continue
    for (let k = 0; k < 40 && P.length > 10 && nearOther(r, end ? P[P.length - 1] : P[0], 2.5) && nearOther(r, end ? P[P.length - 4] : P[3], 2.5); k++) end ? P.pop() : P.shift()
  }
  // a road that stops on the motorway (OSM ends it at its interchange) goes on under it, the way it was heading, to
  // the next road (Lappträskvägen into Lovisa)
  if (e18) for (const r of local) for (const end of [0, 1]) {
    const P = r.line, p = end ? P[P.length - 1] : P[0]
    if (p.ring || !onBoard(p) || dLine(p[0], p[1], e18.line) > e18.w / 2 + 3) continue
    if (local.some(o => o !== r && dLine(p[0], p[1], o.line) < o.w / 2 + 2)) continue
    const q = end ? P[Math.max(0, P.length - 5)] : P[Math.min(P.length - 1, 4)], d = unit(p[0] - q[0], p[1] - q[1])
    let hit = null, hd = 45
    for (const o of local) if (o !== r) for (const c of crossings([p, add(p, d, 45)], o.line)) { const dd = dist(p, c); if (dd < hd) { hd = dd; hit = c } }
    if (!hit) continue
    const more = stretch(p, hit)
    if (end) P.push(...more); else P.unshift(...more.reverse())
  }
  // a road that ends close to another one is carried on to meet it (to the edge of the E18, the middle of others)
  for (const r of local) for (const end of [0, 1]) {
    const P = r.line, p = end ? P[P.length - 1] : P[0]
    if (p.ring || !onBoard(p)) continue
    let best = null, bd = 14
    for (const o of roads) if (o !== r && o.kind !== 'ramp') for (const q of o.line) { const d = dist(q, p); if (d < bd) { bd = d; best = { o, q } } }
    if (!best) continue
    let t = best.q
    if (best.o.kind === 'e18') { const off = best.o.w / 2 - .4, l = dist(p, t) || 1; t = [t[0] + (p[0] - t[0]) / l * off, t[1] + (p[1] - t[1]) / l * off] }
    const d = dist(t, p)
    if (d < .3) continue
    // a small gap: move the end itself (an extra segment that short could point backwards and fold the road)
    if (d < 2.5) { P[end ? P.length - 1 : 0] = [t[0], t[1]]; continue }
    const more = stretch(p, t)
    if (end) P.push(...more); else P.unshift(...more.reverse())
  }
}

// roads that run alongside the E18 keep clear of it (the old Helsinki road by Blinkon ran on top of it), except
// where they cross it: pushed out to a gap, then smoothed so they bend away gently
function keepClear(roads) {
  const e = roads.find(r => r.kind === 'e18')
  if (!e) return
  const el = e.line, clearD = 11.5
  const nearE = p => { let bi = 0, bd = 1e9; for (let i = 0; i < el.length; i++) { const q = el[i]; if (Math.abs(q[0] - p[0]) > bd) continue; const d = dist(q, p); if (d < bd) { bd = d; bi = i } } return [el[bi], bd] }
  for (const r of roads) {
    if (r.kind !== 'road') continue
    // near a crossing a road is left where it is; the push eases in from 30 to 38 units off (a sudden one bent a notch
    // into the old Helsinki road where it runs beside the E18 towards its crossing west of Kungsporten)
    const cross = crossings(el, r.line), dC = p => Math.min(1e9, ...cross.map(c => dist(c, p)))
    const free = p => dC(p) >= 30, clear = p => clearD * smooth(30, 38, dC(p))
    if (!r.line.some(p => free(p) && nearE(p)[1] < clear(p))) continue
    for (let it = 0; it < 5; it++) {
      const moved = new Set()
      r.line.forEach((p, i) => {
        if (!free(p)) return
        const [q, d] = nearE(p), c = clear(p)
        if (d >= c) return
        const l = dist(p, q) || 1
        p[0] = q[0] + (p[0] - q[0]) / l * c; p[1] = q[1] + (p[1] - q[1]) / l * c
        moved.add(i)
      })
      if (!moved.size) break
      // smooth the stretch around what moved (after the last push too, or its edges are left as notches)
      const lo = Math.max(1, Math.min(...moved) - 12), hi = Math.min(r.line.length - 2, Math.max(...moved) + 12)
      for (let k = 0; k < 4; k++) for (let i = lo; i <= hi; i++) {
        const a = r.line[i - 1], b = r.line[i + 1], p = r.line[i]
        p[0] = (a[0] + 2 * p[0] + b[0]) / 4; p[1] = (a[1] + 2 * p[1] + b[1]) / 4
      }
    }
  }
}

// ---------- junctions ----------
function makeJunctions(roads, M) {
  const local = roads.filter(r => r.kind === 'road'), junctions = [], joins = []
  const riverPts = M.RIVER_DEFS.map(r => sampleCurve(r.pts, 3))
  // a junction wants dry ground under it, never a river bridge
  const onBridge = p => riverPts.some(R => dLine(p[0], p[1], R) < 12)
  const dry = (lines, p) => {
    if (!onBridge(p)) return p
    let best = p, bd = 30
    for (const l of lines) for (const q of l) { const d = dist(q, p); if (d < bd && riverPts.every(R => dLine(q[0], q[1], R) > 15)) { bd = d; best = q } }
    return best
  }
  const pinNear = (l, p, r) => { for (const q of l) if (dist(q, p) < r) q.pin = true }
  // the road ordered towards one of its ends (the end last) and back
  const view = (r, start) => start ? r.line.slice().reverse() : r.line.slice()
  const put = (r, start, A) => { r.line = start ? A.reverse() : A }

  // Two road ends become one smooth road through p: each leaves its line about rc before p, and a Bézier joins the
  // two, leaving each the way it was heading. They now end in the same place (J), at the curve's point nearest p.
  const joinEnds = (a, b, p, rc = 11) => {
    const A = view(a.r, a.start), B = view(b.r, b.start)
    let ka = A.length - 1; while (ka > 2 && dist(A[ka], p) < rc) ka--
    let kb = B.length - 1; while (kb > 2 && dist(B[kb], p) < rc) kb--
    const Ka = A[ka], Kb = B[kb], da = dirAt(A, ka), db = dirAt(B, kb), h = dist(Ka, Kb) * .4
    const bez = cubic(Ka, add(Ka, da, h), add(Kb, db, h), Kb)
    const m = clamp(nearestIdx(bez, p), 1, bez.length - 2), J = bez[m]
    put(a.r, a.start, [...A.slice(0, ka + 1), ...bez.slice(1, m + 1)])
    put(b.r, b.start, [...B.slice(0, kb + 1), ...bez.slice(m, -1).reverse().map(q => [q[0], q[1]])])
    pinNear(a.r.line, J, 8); pinNear(b.r.line, J, 8)
    // one height where they meet, and one row of edges, so the two ribbons meet without a seam (levelRoads)
    joins.push({ ends: [{ r: a.r, start: a.start }, { r: b.r, start: b.start }], t: unit(bez[m + 1][0] - bez[m - 1][0], bez[m + 1][1] - bez[m - 1][1]) })
    return [J[0], J[1]]
  }
  // How an arm arrives at the through road at F (tangent t, width tw): A is the arm ordered towards the junction.
  // It leaves its line at K, far enough out (and clear of the through road) for a gentle curve to the start of a
  // straight stub (S) that arrives at the through road's edge (E), square or up to `skew` off square, aimed at F.
  // Tries further and further out until the curve is no tighter than a road may be.
  // (side: a point on the side of the through road the arm must leave from, where the gentlest curve would be the other)
  const attach = (A, F, t, tw, w, skew, thrLines, sidePt = null) => {
    const n = right(t), want = sidePt && (Math.sign(dot([sidePt[0] - F[0], sidePt[1] - F[1]], n)) || 1)
    let best = null
    for (let D = tw / 2 + 10; D <= tw / 2 + 50; D += 4) {
      let k = A.length - 1
      while (k > 1 && (dist(A[k], F) < D || thrLines.some(l => dLine(A[k][0], A[k][1], l) < tw / 2 + w / 2 + 5))) k--
      const K = A[k], side = Math.sign(dot([K[0] - F[0], K[1] - F[1]], n)) || 1, into = [-n[0] * side, -n[1] * side]
      let phi = 0
      if (skew) { const c = unit(F[0] - K[0], F[1] - K[1]); phi = clamp(Math.atan2(into[0] * c[1] - into[1] * c[0], dot(into, c)), -skew, skew) }
      const arr = rot(into, phi), E = add(F, arr, -tw / 2 / Math.cos(phi)), S = add(E, arr, -STUB)
      const h = dist(K, S) * .4, bez = cubic(K, add(K, dirAt(A, k), h), add(S, arr, -h), S)
      const bend = maxBend([A[Math.max(0, k - 1)], ...bez]) + (want && side !== want ? 1e3 : 0)
      if (!best || bend < best.bend) best = { k, bez, E, S, arr, phi, side, bend }
      if (bend < 1 / (RADIUS.road * .9) || k <= 1) break
    }
    const { k, bez, S, arr, phi, side } = best, Sp = bez[bez.length - 1], st = stretch(S, best.E), Ep = st[st.length - 1]
    for (const q of [Sp, ...st]) q.pin = true
    return { k, path: [...bez.slice(1), ...st], E: Ep, S: Sp, arr, phi, side, n }
  }

  const cands = []
  for (const r of local) for (const p of [r.line[0], r.line[r.line.length - 1]]) if (onBoard(p) && !p.ring) cands.push([p[0], p[1]])
  for (let i = 0; i < local.length; i++) for (let j = i + 1; j < local.length; j++) cands.push(...crossings(local[i].line, local[j].line))
  // (none at a roundabout: its roads end at its ring)
  const atRing = p => (M.roundabouts ?? []).some(rb => dist(p, rb.at) < rb.ro + 8)
  const done = []
  for (let p of cands) {
    if (atRing(p)) continue
    if (done.some(q => dist(q, p) < 10)) continue
    const arms = []
    for (const r of local) {
      const bi = nearestIdx(r.line, p, r.w / 2 + 1.5)
      if (bi >= 0) arms.push({ r, bi, through: bi > 3 && bi < r.line.length - 4, start: bi <= 3 })
    }
    const count = arms.reduce((a, b) => a + (b.through ? 2 : 1), 0)
    const thrA = arms.filter(a => a.through).sort((a, b) => b.r.w - a.r.w)[0]
    if (count < 2 || (thrA && count < 3)) continue
    let thr, F, t, tw, pair = []
    if (!thrA) {
      // only ends meet here: the two that line up best run through as one curve (one road in two pieces always does)
      const away = a => { const l = a.r.line, q = a.start ? l[Math.min(l.length - 1, a.bi + 6)] : l[Math.max(0, a.bi - 6)]; return unit(q[0] - p[0], q[1] - p[1]) }
      let bd = 9
      for (let i = 0; i < arms.length; i++) for (let j = i + 1; j < arms.length; j++) {
        const one = M.oneRoad.some(([u, v]) => (arms[i].r.id === u && arms[j].r.id === v) || (arms[i].r.id === v && arms[j].r.id === u))
        const d = dot(away(arms[i]), away(arms[j])) - (one ? 3 : 0)
        if (d < bd) { bd = d; pair = [arms[i], arms[j]] }
      }
      p = dry(pair.map(a => a.r.line), p)
      F = joinEnds(pair[0], pair[1], p)
      done.push(F)
      if (count === 2) continue
      const l = pair[0].r.line, fi = nearestIdx(l, F)
      thr = pair.map(a => a.r); t = dirAt(l, fi); tw = Math.max(...thr.map(r => r.w))
    } else {
      const l = thrA.r.line
      const fi = nearestIdx(l, dry([l], p))
      F = [l[fi][0], l[fi][1]]; t = dirAt(l, fi); thr = [thrA.r]; tw = thrA.r.w
      pinNear(l, F, 14)
      done.push(F)
    }
    const thrLines = thr.map(r => r.line)
    const jn = { x: F[0], z: F[1], tw, thr: thr.map(r => r.id), branches: [] }
    const branch = (r, a) => ({ x: F[0], z: F[1], t, n: a.n, side: a.side, id: thr[0].id, thr: thr.map(o => o.id), tw, w: r.w, arm: r.id, E: a.E, S: a.S, arr: a.arr, phi: a.phi })
    for (const a of arms) {
      if (thr.includes(a.r)) continue
      const r = a.r, l = r.line
      if (!a.through) {
        const A = view(r, a.start), at = attach(A, F, t, tw, r.w, SKEW, thrLines, M.armSide?.[r.id])
        put(r, a.start, [...A.slice(0, at.k + 1), ...at.path])
        jn.branches.push(branch(r, at))
      } else {
        // a crossing road: an arm from each side, square to the through road so they line up, not drawn across it
        const A = l.slice(0, a.bi + 1), B = l.slice(a.bi).reverse()
        const pa = attach(A, F, t, tw, r.w, 0, thrLines), pb = attach(B, F, t, tw, r.w, 0, thrLines)
        if (pa.side === pb.side) continue
        pa.E.gap = true
        r.line = [...A.slice(0, pa.k + 1), ...pa.path, ...pb.path.reverse(), ...l.slice(l.length - 1 - pb.k)]
        jn.branches.push(branch(r, pa), branch(r, pb))
      }
    }
    junctions.push(jn)
  }
  return { junctions, joins }
}

// ---------- roundabouts ----------
// Each road that meets a roundabout (rb: { at, ro, ri, arms, reach }, from the map) leaves its line some way out (reach,
// beyond the ring: 12 unless the map says) and runs straight for the middle on its last few units, ending under the ring
// (marked .ring, so no end handling or junction touches it; pinned). An arm that starts closer in than that is straight
// all the way, and a road between two roundabouts (both its ends at one) is a straight link from ring to ring.
// infra.js draws the ring over the ends; traffic goes round it (trafficGraph).
const RING_IN = 1.5 // how far under the ring a road ends
function ringArms(roads, rb, all) {
  const C = rb.at, ends = []
  for (const id of rb.arms) {
    // (reach: how far out from the ring an arm is bent round to meet it; a map can give one arm its own, rb.reaches)
    const reach = rb.reaches?.[id] ?? rb.reach ?? 12
    const r = roads.find(o => o.id === id)
    if (!r) continue
    const start = dist(r.line[0], C) < dist(r.line[r.line.length - 1], C), A = start ? r.line.slice().reverse() : r.line.slice()
    ends.push({ id, start })
    // a link: from the other roundabout's ring to this one's
    const other = all.find(o => o !== rb && o.arms.includes(id))
    if (other) {
      const d = unit(other.at[0] - C[0], other.at[1] - C[1]), a = add(other.at, d, -(other.ro - RING_IN)), b = add(C, d, rb.ro - RING_IN)
      const line = [a, ...stretch(a, b)]
      for (const q of line) q.pin = true
      line[0].ring = line[line.length - 1].ring = true
      r.line = start ? line.reverse() : line
      continue
    }
    // a short arm: straight from its far end, which stays where it is too (marked like a ring's end: the way in to a
    // car park, too close to the other roads round the roundabout for the end handling to leave it alone)
    if (dist(A[0], C) < rb.ro + reach + 2) {
      const d = unit(A[0][0] - C[0], A[0][1] - C[1]), E = add(C, d, rb.ro - RING_IN), line = [[A[0][0], A[0][1]], ...stretch(A[0], E)]
      for (const q of line) q.pin = true
      line[0].ring = line[line.length - 1].ring = true
      r.line = start ? line.reverse() : line
      continue
    }
    let k = A.length - 1
    while (k > 1 && dist(A[k], C) < rb.ro + reach) k--
    const K = A[k], d = unit(K[0] - C[0], K[1] - C[1]), S = add(C, d, rb.ro + 5), E = add(C, d, rb.ro - RING_IN)
    const h = dist(K, S) * .4, bez = cubic(K, add(K, dirAt(A, k), h), add(S, d, h), S)
    const stub = stretch(S, E)
    for (const q of [...bez.slice(-3), ...stub]) q.pin = true
    stub[stub.length - 1].ring = true
    const line = [...A.slice(0, k + 1), ...bez.slice(1), ...stub]
    r.line = start ? line.reverse() : line
  }
  return { ...rb, ends }
}

// ---------- the Kullo interchange: four ramps between the Sköldvik road and the E18 ----------
// The E18 runs on the ground and the Sköldvik road crosses it on a bridge (the map's roadOver). The ramps follow lines
// traced from the real one (X: { road, ramps }, KULLO_RAMPS in data.js), for right-hand traffic: ramp1 on to the E18
// towards Borgå and ramp2 off it from Helsingfors on the depot side (both by one mouth: ramp2 forks off ramp1's stub),
// ramp4 on to it towards Helsingfors on the far side, and ramp3 off it from Borgå, which runs along the E18 under the
// bridge and loops round to the Sköldvik road just short of ramp4. Each leaves the road at a T on a short straight stub,
// follows its traced line, and ends in a merge lane beside the E18: first alongside it at its full width, its inner
// edge on the E18's edge, then narrowing to nothing while the traffic in it moves over into the outer lane.
// The map can have several (M.interchange, one or a list: { road, ramps, order, on, taper, along }, or { ring, from, ... }
// for ramps that are arms of a roundabout, M.roundabouts[ring], instead of leaving a road at a T: Kungsporten's west
// side). on: the ramps that go on to the E18 (the rest come off it); taper and along: the merge lane's length; clear:
// how far on from its stub a ramp's traced line is taken up (a short one: less)
function interchange(roads, junctions, X, rbs) {
  const rb = X.ring != null ? rbs[X.ring] : null, r2 = rb ? null : roads.find(r => r.id === X.road), e = roads.find(r => r.kind === 'e18')
  if ((!r2 && !rb) || !e || !X.ramps) return []
  const el = e.line, w = 4.6, TAPER = X.taper ?? 22, ALONG = X.along ?? 8, CLEAR = X.clear ?? 6
  // the nearest point of a line: q, its distance, index k, tangent t and normal n there
  const near = (line, p) => {
    let best = null
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1
      const u = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2, 0, 1), q = [a[0] + dx * u, a[1] + dz * u], d = dist(p, q)
      if (!best || d < best.d) { const t = unit(dx, dz); best = { q, d, k: u < .5 ? i - 1 : i, t, n: right(t) } }
    }
    return best
  }
  const ramps = []
  // the line of a ramp from its head (at the road, ending at S0, heading out) along the traced points P to its merge
  // lane beside the E18 (atStart: a traced point still too close to the road to use)
  const rampLine = (P, head, S0, out, atStart) => {
    // the traced line, from where it is clear of the stub
    let a = 0
    while (a < P.length - 3 && atStart(P[a])) a++
    // (and far enough on from the stub's end, ahead of it, for an easy curve between: no tight bend after the stub
    // where the traced line heads off at an angle)
    while (a < P.length - 3 && (dist(P[a], S0) < CLEAR * 2 || dot([P[a][0] - S0[0], P[a][1] - S0[1]], out) < CLEAR)) a++
    // and on along the E18 from where it ends, far enough for the whole merge lane (TAPER + ALONG) beside it
    // (the traced points that already lie closer to the E18 than the lane beside it left out, and the run beside it
    // starting a few units on, so the line eases into it)
    let Pt = P.slice(a)
    while (Pt.length > 4 && near(el, Pt[Pt.length - 1]).d < e.w / 2 + w / 2 + 1.5) Pt = Pt.slice(0, -1)
    const T0 = Pt[Pt.length - 1], NT = near(el, T0), kT = NT.k, kP = near(el, Pt[Pt.length - 3]).k, st = kT >= kP ? 1 : -1
    const sT = dot([T0[0] - NT.q[0], T0[1] - NT.q[1]], NT.n) >= 0 ? 1 : -1, run = []
    for (let k = kT + st * 5, l = 0; k >= 0 && k < el.length && l < TAPER + ALONG; k += st) {
      l += dist(el[k], el[k - st])
      run.push(add(el[k], right(dirAt(el, k)), sT * (e.w / 2 + w / 2)))
    }
    const rest = curve([...Pt, ...run]), R0 = rest[0], tR = unit(rest[2][0] - R0[0], rest[2][1] - R0[1]), h = dist(S0, R0) * .4
    const line = [...head, ...cubic(S0, add(S0, out, h), add(R0, tR, -h), R0).slice(1, -1), ...rest]
    // the merge lane at its end
    const ls = [0]
    for (let k = 1; k < line.length; k++) ls.push(ls[k - 1] + dist(line[k], line[k - 1]))
    const total = ls[ls.length - 1], t0 = total - TAPER
    line.forEach((p, k) => {
      if (ls[k] < t0 - ALONG) return
      const N = near(el, p), sB = Math.sign(dot([p[0] - N.q[0], p[1] - N.q[1]], N.n)) || 1
      const at = o => [N.q[0] + N.n[0] * sB * o, N.q[1] + N.n[1] * sB * o], along = e.w / 2 + w / 2
      if (ls[k] < t0) { const q = at(lerp(Math.max(N.d, along), along, smooth(t0 - ALONG, t0, ls[k]))); p[0] = q[0]; p[1] = q[1]; p.pin = true; return }
      const u = (ls[k] - t0) / TAPER, q = at(lerp(along, RAMP_END, smooth(.3, 1, u)))
      p[0] = q[0]; p[1] = q[1]; p.pin = true; p.e18k = N.k
      p.edgeAt = [at(e.w / 2), at(lerp(e.w / 2 + w, e.w / 2, smooth(.4, 1, u)))] // inner, outer
    })
    return line
  }
  // a ramp that is an arm of the roundabout rb: straight out of its ring (as ringArms), then the traced line
  const ringRamp = (id, P) => {
    const C = rb.at, d = unit(P[0][0] - C[0], P[0][1] - C[1]), E = add(C, d, rb.ro - RING_IN), S0 = add(C, d, rb.ro + 5)
    const head = [E, ...stretch(E, S0)]
    for (const q of head) q.pin = true
    E.ring = true
    rb.arms = [...rb.arms, id]; rb.ends.push({ id, start: true })
    const line = rampLine(P, head, S0, d, q => dist(q, C) < rb.ro + 5 + CLEAR)
    const r = { id, kind: 'ramp', w, line, A: E, B: line[line.length - 1], E, S0, side: 0, on: (X.on ?? []).includes(id), from: X.from }
    roads.push(r)
    return r
  }
  for (const id of X.order ?? Object.keys(X.ramps)) {
    const P = X.ramps[id]
    if (!P) continue
    if (rb) { ramps.push(ringRamp(id, P)); continue }
    const A = near(r2.line, P[0]), side = Math.sign(dot([P[3][0] - A.q[0], P[3][1] - A.q[1]], A.n)) || 1, into = [-A.n[0] * side, -A.n[1] * side]
    // the stub leaves the road square, or up to SKEW off it towards where the traced line heads (as an arm arrives)
    const T = P.find(q => dist(q, A.q) > 6) ?? P[P.length - 1], c = unit(A.q[0] - T[0], A.q[1] - T[1])
    const phi = clamp(Math.atan2(into[0] * c[1] - into[1] * c[0], dot(into, c)), -SKEW, SKEW), arr = rot(into, phi), out = [-arr[0], -arr[1]]
    // one mouth for two ramps that leave the road at the same place (ramp2 forks off ramp1 at the end of its stub)
    const fork = ramps.find(o => o.side === side && dist(o.A, A.q) < 5)
    const E = fork ? fork.E : add(A.q, out, r2.w / 2 / Math.cos(phi)), S0 = fork ? fork.S0 : add(E, out, STUB + 3)
    const head = fork ? [S0] : [E, ...stretch(E, S0)]
    for (const q of head) q.pin = true
    const line = rampLine(P, head, S0, out, q => near(r2.line, q).d < r2.w / 2 + STUB + 6)
    const r = { id, kind: 'ramp', w, line, A: A.q, B: line[line.length - 1], E, S0, side, on: (X.on ?? ['ramp1', 'ramp4']).includes(id), from: r2.id, fork: fork?.id }
    ramps.push(r); roads.push(r)
    if (!fork) {
      const Sp = head[head.findIndex(q => dist(q, E) >= STUB - .01)]
      junctions.push({ x: A.q[0], z: A.q[1], tw: r2.w, thr: [r2.id], branches: [{ x: A.q[0], z: A.q[1], t: A.t, n: A.n, side, id: r2.id, thr: [r2.id], tw: r2.w, w, arm: id, E, S: Sp, arr, phi }] })
    }
  }
  return ramps
}

// ---------- junction mouths ----------
// For each branch: the corners where the arm meets the through road, rounded (a fillet of radius R from the arm's
// edge at T1 to the through road's edge at T2, round O), the patch of asphalt that fills them (drawn under both roads,
// so it also covers the seam between them), and where the edge lines stop. The arm's last row of points (E) is laid
// along the through road's edge.
// The corners are worked out as if the through road ran straight along its tangent at F, then bent to follow it (bend:
// a point u along the tangent and v out from it goes u along the road and v out from it there).
function mouths(junctions, roads) {
  const out = [], breaks = [], byId = Object.fromEntries(roads.map(r => [r.id, r]))
  for (const J of junctions) for (const b of J.branches) {
    const F = [b.x, b.z], n = right(b.t)
    // the through road as one line through F (where only ends meet, its two pieces end to end)
    let P = byId[b.thr[0]].line
    if (b.thr.length > 1) {
      const [A, B] = b.thr.map(id => byId[id].line)
      P = [...(dist(A[0], F) < dist(A[A.length - 1], F) ? A.slice().reverse() : A), ...(dist(B[0], F) < dist(B[B.length - 1], F) ? B : B.slice().reverse()).slice(1)]
    }
    const i0 = nearestIdx(P, F), fwd = dot([P[Math.min(P.length - 1, i0 + 1)][0] - P[Math.max(0, i0 - 1)][0], P[Math.min(P.length - 1, i0 + 1)][1] - P[Math.max(0, i0 - 1)][1]], b.t) >= 0 ? 1 : -1
    const bend = p => {
      const u = dot([p[0] - F[0], p[1] - F[1]], b.t), v = dot([p[0] - F[0], p[1] - F[1]], n), step = fwd * Math.sign(u)
      let i = i0, q = P[i0], left = Math.abs(u)
      while (left > 0 && i + step >= 0 && i + step < P.length) {
        const d = dist(P[i], P[i + step])
        if (d >= left) { q = [lerp(P[i][0], P[i + step][0], left / d), lerp(P[i][1], P[i + step][1], left / d)]; left = 0; break }
        left -= d; i += step; q = P[i]
      }
      const tq = dirAt(P, i), nq = right(tq), sg = dot(nq, n) < 0 ? -1 : 1
      // fully on the through road's edge, not at all a few units up the arm
      const k = 1 - smooth(b.tw / 2 + .5, b.tw / 2 + 3.5, Math.abs(v)), bx = q[0] + nq[0] * v * sg, bz = q[1] + nq[1] * v * sg
      return [lerp(p[0], bx, k), lerp(p[1], bz, k)]
    }
    const hw = b.w / 2, into = b.arr, back = [-into[0], -into[1]], E = b.E, stub = dist(b.S, E), cs = 1 / Math.cos(b.phi)
    const corners = [-1, 1].map(j => {
      const C = add(E, b.t, j * hw * cs), u2 = [b.t[0] * j, b.t[1] * j]
      const A = Math.acos(clamp(dot(back, u2), -1, 1)), tanH = Math.tan(A / 2)
      const R = Math.min(FILLET * b.w / 5, (stub - 2) * tanH), dt = R / tanH
      const T1 = add(C, back, dt), T2 = add(C, u2, dt), O = add(C, unit(back[0] + u2[0], back[1] + u2[1]), R / Math.sin(A / 2))
      const a1 = Math.atan2(T1[1] - O[1], T1[0] - O[0]), a2 = Math.atan2(T2[1] - O[1], T2[0] - O[0]), da = Math.atan2(Math.sin(a2 - a1), Math.cos(a2 - a1))
      const arc = rad => Array.from({ length: 9 }, (_, k) => bend([O[0] + Math.cos(a1 + da * k / 8) * rad, O[1] + Math.sin(a1 + da * k / 8) * rad]))
      return { j, C, T1, T2, u2, R, arc }
    })
    // the arm's last row along the through road's edge, tucked a little under it so no crack shows (heights in
    // levelRoads)
    E.edge = corners.map(c => [...bend(add(c.C, into, .25)), 0])
    // the asphalt in each rounded corner: a fan from just inside the corner, round the fillet, tucked a little under
    // the arm and the through road at its ends
    const [L, Rr] = corners
    const fans = corners.map(c => {
      const inArm = [-c.u2[0], -c.u2[1]]
      return [bend(add(add(c.C, into, .4), inArm, .4)), bend(add(c.T1, inArm, .35)), ...c.arc(c.R), bend(add(c.T2, into, .35))]
    })
    // the edge lines go round the corners (.3 in from the edge, as along the roads)
    const lines = corners.map(c => c.arc(c.R + .3))
    out.push({ b, fans, lines, corners: corners.map(c => c.C), reach: hw * cs + Math.max(...corners.map(c => c.R)) })
    // the through road's edge line breaks across the mouth; the arm's edge lines stop where the corners begin, and
    // its centre line before the stub
    for (const id of b.thr) breaks.push({ id, what: 'edge', from: bend(L.T2), to: bend(Rr.T2), ref: E, loose: b.thr.length > 1, arm: b.arm })
    for (const c of corners) breaks.push({ id: b.arm, what: 'edge', from: c.T1, to: add(c.C, into, 3), ref: c.T1 })
    breaks.push({ id: b.arm, what: 'centre', from: add(b.S, back, 1.5), to: add(E, into, .5) })
  }
  // two arms that leave a road on the same side so close that their corners meet (the Kullo ramps): no line painted
  // round the corners that face each other (the road's edge line is broken across both mouths)
  for (let a = 0; a < out.length; a++) for (let c = a + 1; c < out.length; c++) {
    const A = out[a], B = out[c]
    if (A.b.thr[0] !== B.b.thr[0] || A.b.side !== B.b.side || dist(A.b.E, B.b.E) > A.reach + B.reach) continue
    const facing = (M, o) => M.corners.reduce((bi, C, i) => dist(C, o.b.E) < dist(M.corners[bi], o.b.E) ? i : bi, 0)
    A.lines[facing(A, B)] = null; B.lines[facing(B, A)] = null
  }
  for (const m of out) { m.lines = m.lines.filter(Boolean); delete m.corners }
  return { mouths: out, breaks }
}

// ---------- the network ----------
// M: a map definition (see MAIN in land.js): E18, ROADS, EXTRA, oneRoad, RIVER_DEFS, interchange, roundabouts
export function shapeRoads(M) {
  const roads = [
    { id: 'e18', kind: 'e18', w: 11, pts: M.E18 },
    ...Object.entries(M.ROADS).map(([id, pts]) => ({ id, kind: 'road', w: 5, pts })),
    // roads built by the player in a kind of their own (roadplan.js: applyPlan), each { id, kind, w, pts }
    ...(M.EXTRA ?? []).map(({ id, kind, w, pts }) => ({ id, kind, w, pts })),
  ].map(({ pts, ...r }) => ({ ...r, line: clipToBoard(curve(pts), -4) }))
  for (const r of roads) ease(r.line, RADIUS[r.kind])
  const roundabouts = (M.roundabouts ?? []).map((rb, _, all) => ringArms(roads, rb, all))
  tidyEnds(roads)
  settleEnds(roads)
  keepClear(roads)
  const { junctions, joins } = makeJunctions(roads, M)
  for (const r of roads) if (r.kind === 'road') ease(r.line, RADIUS.road)
  const ramps = [M.interchange ?? []].flat().flatMap(X => X ? interchange(roads, junctions, X, roundabouts) : [])
  const { mouths: mo, breaks } = mouths(junctions, roads)
  // the merge lanes: the E18's edge line is dashed beside them, and the lane has none on its E18 side
  for (const r of ramps) {
    const m = r.line.filter(p => p.e18k != null), a = m[0], b = m[m.length - 1]
    breaks.push({ id: 'e18', what: 'dash', from: a.edgeAt[0], to: b.edgeAt[0], ref: a.edgeAt[0] })
    breaks.push({ id: r.id, what: 'edge', from: a, to: b, ref: a.edgeAt[0] })
  }
  return { roads, junctions, joins, ramps, roundabouts, rampEnd: RAMP_END, e18Line: roads.find(r => r.kind === 'e18').line, mouths: mo, breaks }
}

// ---------- heights ----------
// the nearest point of a line to (x, z): { i (the segment's first point), u (along it), d }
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
}

// yAt(x, z, road): the height a road would have there on its own (land.js: the ground, lifted over the railway, the
// E18 up on its viaducts). Gives every point of every road its height (p.y) and the mouths theirs.
export function levelRoads(net, yAt) {
  const { roads, junctions, joins, mouths: mo } = net
  const byId = Object.fromEntries(roads.map(r => [r.id, r]))
  for (const r of roads) {
    r.s = [0]
    for (let i = 1; i < r.line.length; i++) r.s.push(r.s[i - 1] + dist(r.line[i], r.line[i - 1]))
    index(r)
  }
  const yOn = (r, x, z) => { const { i, u } = project(r, x, z), l = r.line; return lerp(l[i].y, l[Math.min(i + 1, l.length - 1)].y, u) }
  // along each road: the height it wants, smoothed over a few units, so it doesn't follow every bump of the ground
  const SIG = 4.5
  for (const r of roads) if (r.kind !== 'ramp') {
    const l = r.line, s = r.s, raw = l.map(p => yAt(p[0], p[1], r))
    for (let i = 0; i < l.length; i++) {
      let a = 0, wsum = 0
      for (let k = i; k >= 0 && s[i] - s[k] < SIG * 2.5; k--) { const w = Math.exp(-((s[i] - s[k]) ** 2) / (2 * SIG * SIG)); a += raw[k] * w; wsum += w }
      for (let k = i + 1; k < l.length && s[k] - s[i] < SIG * 2.5; k++) { const w = Math.exp(-((s[k] - s[i]) ** 2) / (2 * SIG * SIG)); a += raw[k] * w; wsum += w }
      l[i].y = a / wsum
    }
  }
  // two road ends that meet alone: one height where they meet
  const blend = (r, k0, y, len) => { for (let i = 0; i < r.line.length; i++) { const d = Math.abs(r.s[i] - r.s[k0]); if (d < len) r.line[i].y = lerp(r.line[i].y, y, 1 - smooth(0, len, d)) } }
  for (const { ends, t } of joins) {
    const ks = ends.map(e => e.start ? 0 : e.r.line.length - 1), y = (ends[0].r.line[ks[0]].y + ends[1].r.line[ks[1]].y) / 2
    ends.forEach((e, i) => {
      blend(e.r, ks[i], y, 10)
      // the same last row for both: square to the curve through J, [left, right] of each road's own direction
      const l = e.r.line, p = l[ks[i]], n = right(t), hw = e.r.w / 2, rows = [[p[0] - n[0] * hw, p[1] - n[1] * hw, y], [p[0] + n[0] * hw, p[1] + n[1] * hw, y]]
      p.edge = dot(dirAt(l, ks[i]), t) > 0 ? rows : rows.reverse()
    })
  }
  // the ramps: from the Sköldvik road's height to the E18's, and level with the E18 along the merge lane
  const e18 = roads.find(r => r.kind === 'e18')
  for (const r of roads) if (r.kind === 'ramp') {
    const l = r.line, m0 = l.findIndex(p => p.e18k != null), yM = e18.line[l[m0].e18k].y
    const F = r.fork && byId[r.fork], y0 = F ? F.line.find(p => dist(p, l[0]) < .01)?.y ?? yOn(F, ...l[0]) : yOn(byId[r.from], ...r.A)
    // (a forked ramp a hair under the one it forks off, where the two overlap)
    l.forEach((p, i) => { p.y = (p.e18k != null ? e18.line[p.e18k].y : lerp(y0, yM, smooth(0, 1, r.s[i] / r.s[m0]))) - (F ? .012 : 0) })
    for (const p of l) if (p.edgeAt) {
      // left and right of travel: which of the inner and outer edge is which
      const k = l.indexOf(p), d = dirAt(l, k), [inner, outer] = p.edgeAt, rt = dot([outer[0] - inner[0], outer[1] - inner[1]], right(d)) > 0
      p.edge = (rt ? [inner, outer] : [outer, inner]).map(q => [q[0], q[1], p.y])
    }
  }
  // a roundabout lies level: its roads' ends at one height, the ring's (rb.y)
  for (const rb of net.roundabouts ?? []) {
    const ends = rb.ends.map(e => ({ r: byId[e.id], k: e.start ? 0 : byId[e.id].line.length - 1 }))
    rb.y = ends.reduce((a, e) => a + e.r.line[e.k].y, 0) / ends.length
    for (const e of ends) blend(e.r, e.k, rb.y, 14)
  }
  // every arm meets the through road at the through road's own height (worked out first, from the roads as they were).
  // yThr: the through road's height at p (where only ends meet, the through road is two roads: the nearer one's)
  const nearThr = (b, p) => b.thr.map(id => byId[id]).reduce((a, r) => !a || project(r, ...p).d < project(a, ...p).d ? r : a, null)
  const yThr = (b, p) => yOn(nearThr(b, p), p[0], p[1])
  const fixes = junctions.flatMap(J => J.branches.map(b => ({ b, y: yThr(b, [b.x, b.z]) })))
  for (const { b, y } of fixes) { const r = byId[b.arm]; blend(r, r.line.indexOf(b.E), y, 16) }
  for (const { b } of fixes) {
    const A = byId[b.arm], l = A.line, k0 = l.indexOf(b.E), d = dirAt(l, k0), [a, c] = b.E.edge
    // the stub tilts, a little more each row, to the through road's slope (on a steep road a flat stub would meet it
    // with a twist): its edges at the height the through road's surface has there
    for (let i = 0; i < l.length; i++) {
      const p = l[i], dd = Math.abs(A.s[i] - A.s[k0]), k = 1 - smooth(0, STUB + 2, dd)
      if (i === k0 || k <= 0 || p.edge || dot([p[0] - b.E[0], p[1] - b.E[1]], b.arr) > 0) continue
      const n = right(dirAt(l, i)), hw = A.w / 2
      p.edge = [-1, 1].map(sg => { const q = [p[0] + n[0] * hw * sg, p[1] + n[1] * hw * sg]; return [q[0], q[1], lerp(p.y, yThr(b, q), k)] })
    }
    for (const q of b.E.edge) q[2] = yThr(b, q) - .02
    // [left, right] of the arm's direction of travel
    if (dot([c[0] - a[0], c[1] - a[1]], right(d)) < 0) b.E.edge.reverse()
  }
  net.yOn = (id, x, z) => yOn(byId[id], x, z)
  net.project = (id, x, z) => project(byId[id], x, z)
  // the surface of road id at (x, z), across it too (where a row's edges lie at heights of their own, as an arm's stub
  // tilted to the road it meets)
  net.surfaceY = (id, x, z) => {
    const r = byId[id], { i, u } = project(r, x, z), l = r.line, j = Math.min(i + 1, l.length - 1)
    const at = p => {
      if (!p.edge) return p.y
      const [a, b] = p.edge, dx = b[0] - a[0], dz = b[1] - a[1]
      return lerp(a[2], b[2], clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1))
    }
    return lerp(at(l[i]), at(l[j]), u)
  }
  // the mouths: each point on the road surfaces round it, not the ground. Along the through road's edge its surface
  // (carried on across the corner, as the arm's stub is tilted to it), eased over to the arm's own surface (its tilted
  // stub included, net.surfaceY) up the arm. land.js calls it again once the roads' heights are final (net.mouthHeights)
  const yMouth = (b, p) => {
    const T = nearThr(b, p), dT = project(T, ...p).d, k = 1 - smooth(b.tw / 2 + .3, b.tw / 2 + 4, dT)
    return lerp(net.surfaceY(b.arm, ...p), yOn(T, ...p), k)
  }
  net.mouthHeights = () => {
    for (const m of mo) {
      m.fans = m.fans.map(F => F.map(p => [p[0], p[1], yMouth(m.b, p)]))
      m.lines = m.lines.map(L => L.map(p => [p[0], p[1], yMouth(m.b, p)]))
    }
  }
  net.mouthHeights()
  // where roads meet: the surface of the one (x, z) is on, blended near the edges as the mouths are
  net.surfaceNear = (ids, x, z) => {
    let y = 0, w = 0
    for (const id of ids) {
      const d = Math.max(0, project(byId[id], x, z).d - byId[id].w / 2), k = 1 / (d * d + .01)
      y += net.surfaceY(id, x, z) * k; w += k
    }
    return y / w
  }
  net.graph = trafficGraph(net)
}

// ---------- the network as traffic sees it ----------
// Where a car can go from one road to another (traffic.js drives on it). nodes: each a point p and the roads that
// meet there, { id, s, end }: s along the road, end 0 or 1 if the road starts or ends there, null if it runs through;
// at a roundabout, ring: the roundabout.
// roads[id]: { len, stops (its nodes in order of s, as { s, node }), ends: [at its start, at its end] }, an end
// being 'node', 'edge' (off the board: traffic comes and goes only there) or 'dead' (it turns round). The ramps are left
// out: they belong to the lorries.
function trafficGraph(net) {
  const roads = net.roads.filter(r => r.kind !== 'ramp'), byId = Object.fromEntries(roads.map(r => [r.id, r]))
  const len = r => r.s[r.s.length - 1]
  const sAt = (r, p) => { const { i, u } = project(r, p[0], p[1]); return lerp(r.s[i], r.s[Math.min(i + 1, r.s.length - 1)], u) }
  const member = (r, s) => {
    const L = len(r), end = s < 3 ? 0 : s > L - 3 ? 1 : null
    return { id: r.id, s: end === 0 ? 0 : end === 1 ? L : s, end }
  }
  const nodes = []
  const addNode = (p, ms) => {
    let n = nodes.find(n => dist(n.p, p) < 5)
    if (!n) nodes.push(n = { p: [p[0], p[1]], m: [] })
    for (const m of ms) if (!n.m.some(o => o.id === m.id && o.end === m.end && Math.abs(o.s - m.s) < 8)) n.m.push(m)
    return n
  }
  // the junctions: the through road (or its two pieces) at F, and each arm where it arrives (a crossing road through
  // the middle, between its two arms)
  for (const J of net.junctions) {
    const ms = J.thr.filter(id => byId[id]).map(id => member(byId[id], sAt(byId[id], [J.x, J.z])))
    const arms = {}
    for (const b of J.branches) if (byId[b.arm]) (arms[b.arm] ??= []).push(sAt(byId[b.arm], b.E))
    for (const [id, ss] of Object.entries(arms)) ms.push(member(byId[id], ss.reduce((a, b) => a + b) / ss.length))
    addNode([J.x, J.z], ms)
  }
  // two ends that meet alone, end to end
  for (const j of net.joins) {
    const [a] = j.ends, l = a.r.line, p = a.start ? l[0] : l[l.length - 1]
    addNode(p, j.ends.filter(e => byId[e.r.id]).map(e => member(e.r, e.start ? 0 : len(e.r))))
  }
  // the roundabouts: one node each (ring: the roundabout), the cars going round it from one of its roads to another
  for (const rb of net.roundabouts ?? []) {
    const ms = rb.ends.filter(e => byId[e.id]).map(e => member(byId[e.id], e.start ? 0 : len(byId[e.id])))
    if (ms.length) addNode(rb.at, ms).ring = rb
  }
  // an end left over: off the board, at another road (its edge: the motorway's, say), or nowhere
  const has = (id, end) => nodes.some(n => n.m.some(m => m.id === id && m.end === end))
  const ends = {}
  for (const r of roads) ends[r.id] = [0, 1].map(end => {
    const p = end ? r.line[r.line.length - 1] : r.line[0]
    if (has(r.id, end)) return 'node'
    if (!onBoard(p, 2)) return 'edge'
    let best = null
    for (const o of roads) {
      if (o === r) continue
      const { d } = project(o, p[0], p[1])
      if (d < o.w / 2 + 3 && (!best || d < best.d)) best = { o, d }
    }
    if (!best) return 'dead'
    addNode(p, [member(r, end ? len(r) : 0), member(best.o, sAt(best.o, p))])
    return 'node'
  })
  const out = { nodes: nodes.filter(n => n.m.length > 1), roads: {} }
  for (const r of roads) {
    const stops = []
    for (const node of out.nodes) for (const m of node.m) if (m.id === r.id) stops.push({ s: m.s, node })
    out.roads[r.id] = { id: r.id, kind: r.kind, line: r.line, s: r.s, len: len(r), stops: stops.sort((a, b) => a.s - b.s), ends: ends[r.id] }
  }
  return out
}
