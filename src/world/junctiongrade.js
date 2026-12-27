// Roads graded, junctions levelled. The map's roads come with the heights of the ground they were laid on, so a road
// that meets another on a hillside came into the junction at 15 % and more, and a slip road that climbs from the
// motorway to a bridge's end did it in a kink of 30 % beside a flat run; the junction's asphalt (roadgeom.js nodeShape:
// a fan from its middle out to each road's end row) tilted and creased between them, and a truck went up a wall.
//
// Here every road but the motorway is graded between the points it must keep: its two ends (the nodes' heights), a
// merge lane's rows beside the motorway, and any point over or under another road (a bridge, an underpass). Between
// two of them its slope is held to FLAT across a junction's platform (out past its kerb corners, platformOf) and to
// STEEP elsewhere, by a rate limit run forward then back (so the road keeps its own heights wherever they are gentler
// than that); where the two points are too far apart in height for those limits, the climb is spread over the stretch
// in proportion to them (evenly, the further beyond them) rather than piled into a kink. Where a limit set in, the bend
// is eased over a few units; more points are put in near junctions, where the platform's edge bends the road. Run on the network before it is read into streets
// (roads.js buildRoads, scripts/lib/mainmap.js). No DOM, no three.js.
import { segsAt, fromNode, pointAt, nearestOn, lenOf, TYPES } from './roadgraph.js'
import { curbOf, MAX_TRIM } from './roadgeom.js'
import { FLARE_REACH } from './ringflare.js'

export const FLAT = .015        // the steepest a road runs across a junction's platform
export const STEEP = .08        // the steepest a road runs elsewhere, where its heights allow
const STEP = 2                  // points put in at least this often near a junction
const CLEAR = 1.5               // a road this much over or under another one there crosses it: kept as it is

const lerp = (a, b, t) => a + (b - a) * t
const half = seg => (seg.w ?? TYPES[seg.type]?.w ?? 5) / 2
// where pieces a-b and c-d cross in plan: [t along a-b, u along c-d], or null
const cross = (a, b, c, d) => {
  const rx = b[0] - a[0], rz = b[1] - a[1], sx = d[0] - c[0], sz = d[1] - c[1], den = rx * sz - rz * sx
  if (Math.abs(den) < 1e-9) return null
  const qx = c[0] - a[0], qz = c[1] - a[1], t = (qx * sz - qz * sx) / den, u = (qx * rz - qz * rx) / den
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [t, u] : null
}

// whether a node is a junction to level: a roundabout, or three roads or more meeting
export const isJunction = (N, nd) => !!nd && ((nd.kind === 'ring' && !!nd.ring) || (nd.kind === 'plain' && segsAt(N, nd.id).length >= 3))

// how far out a junction's platform reaches along its roads: a little past where its asphalt ends on the furthest of
// them, its kerb corners included (roadgeom.js nodeShape trims a road back further the sharper it meets the next one;
// estimated here from the angles, which is quicker); a roundabout's: past its ring and the flares of its mouths
export function platformOf(N, nd) {
  if (nd.kind === 'ring' && nd.ring) return nd.ring.ro + FLARE_REACH + 2
  const arms = segsAt(N, nd.id).map(seg => {
    const P = fromNode(seg, nd.id), q = pointAt(P, Math.min(4, lenOf(P)))
    return { a: Math.atan2(q[1] - nd.z, q[0] - nd.x), h: half(seg), seg }
  }).sort((p, q) => p.a - q.a)
  let R = 0
  for (let i = 0; i < arms.length; i++) {
    const p = arms[i], q = arms[(i + 1) % arms.length]
    let th = q.a - p.a
    if (th <= 0) th += 2 * Math.PI
    const h = Math.max(p.h, q.h), curb = curbOf(p.seg, q.seg)
    R = Math.max(R, th >= Math.PI * .85 ? h + curb : Math.min(MAX_TRIM, h / Math.tan(th / 2) + curb))
  }
  return R + 3
}

// Grades every road of network N in place (not the motorway's); returns how many it changed.
export function levelJunctions(N) {
  // (read with an index of each node's roads, roadgraph.js segsAt, unless it has one)
  if (N.at) return grade(N)
  N.at = new Map()
  for (const seg of Object.values(N.segs)) for (const nid of new Set([seg.a, seg.b])) { if (!N.at.has(nid)) N.at.set(nid, []); N.at.get(nid).push(seg) }
  try { return grade(N) } finally { delete N.at }
}

function grade(N) {
  // (every road's pieces on a grid, to see where one that is graded crosses over or under another: a point within a road's width of
  // the crossing is kept, found on the heights as they came, before any road is moved)
  const C = 8, grid = new Map(), key = (i, j) => i * 65536 + j
  const cells = (a, b, f) => {
    for (let i = Math.floor(Math.min(a[0], b[0]) / C); i <= Math.floor(Math.max(a[0], b[0]) / C); i++)
      for (let j = Math.floor(Math.min(a[1], b[1]) / C); j <= Math.floor(Math.max(a[1], b[1]) / C); j++) f(key(i, j))
  }
  const segs = Object.values(N.segs)
  for (const seg of segs) for (let i = 1; i < seg.pts.length; i++) {
    const piece = [seg, seg.pts[i - 1], seg.pts[i]]
    cells(piece[1], piece[2], k => { if (!grid.has(k)) grid.set(k, []); grid.get(k).push(piece) })
  }
  const kept = new Map(segs.map(s => [s, new Set()]))
  for (const seg of segs) for (let i = 1; seg.type !== 'motorvag' && i < seg.pts.length; i++) {
    const a = seg.pts[i - 1], b = seg.pts[i]
    cells(a, b, k => {
      for (const [other, c, d] of grid.get(k)) {
        if (Math.max(c[0], d[0]) < Math.min(a[0], b[0]) || Math.min(c[0], d[0]) > Math.max(a[0], b[0]) ||
          Math.max(c[1], d[1]) < Math.min(a[1], b[1]) || Math.min(c[1], d[1]) > Math.max(a[1], b[1])) continue
        if (other === seg || other.a === seg.a || other.a === seg.b || other.b === seg.a || other.b === seg.b) continue
        const t = cross(a, b, c, d)
        if (!t || Math.abs(lerp(a[2], b[2], t[0]) - lerp(c[2], d[2], t[1])) <= CLEAR) continue
        const x = lerp(a[0], b[0], t[0]), z = lerp(a[1], b[1], t[0]), r = half(seg) + half(other) + 2
        for (const p of seg.pts) if (Math.hypot(p[0] - x, p[1] - z) < r) kept.get(seg).add(p)
        // (and the crossing's nearest points at least, however far apart they are)
        kept.get(seg).add(a).add(b)
      }
    })
  }
  // (each junction's platform, worked out once)
  const R = new Map(), platform = nd => { if (!isJunction(N, nd)) return 0; if (!R.has(nd.id)) R.set(nd.id, platformOf(N, nd)); return R.get(nd.id) }
  let changed = 0
  for (const seg of Object.values(N.segs)) {
    if (seg.type === 'motorvag' || seg.a === seg.b || seg.pts.length < 2) continue
    if (gradeSeg(seg, platform(N.nodes[seg.a]), platform(N.nodes[seg.b]), kept.get(seg))) changed++
  }
  changed += rampSeams(N) + rampMouths(N, kept)
  return changed
}

// Where a ramp joins another (roadgraph.js joinRamp) the two lie side by side for a good way before they are one: there
// the one that joins is level with the one that runs through, whatever its own grade had it at (a step ran along the seam
// between them), then eased back to its own over at least SEAM_EASE, longer where the two differ more. In place;
// returns how many it changed.
const SEAM = .8, SEAM_EASE = 20, SEAM_K = 22
export function rampSeams(N) {
  let changed = 0
  for (const nd of Object.values(N.nodes)) {
    if (nd.kind !== 'plain') continue
    const at = segsAt(N, nd.id)
    if (at.length !== 3 || at.some(s => s.type !== 'ramp')) continue
    const arm = at.find(s => at.filter(o => o.street === s.street).length === 1), on = at.filter(s => s !== arm)
    if (!arm || on[0].street !== on[1].street) continue
    const P = fromNode(arm, nd.id), L = lenOf(P), reach = TYPES.ramp.w + SEAM
    let d = 0, last = 0, by = 0
    const rows = P.map((p, i) => {
      if (i) d += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1])
      const near = on.map(seg => ({ seg, ...nearestOn(seg.pts, p) })).sort((a, b) => a.d - b.d)[0]
      return { d, gap: near.d, y: pointAt(near.seg.pts, near.s)[2] }
    })
    let k = 0
    while (k < P.length - 1 && !P[k][3] && rows[k].gap < reach) { last = rows[k].d; by = rows[k].y - P[k][2]; k++ }
    const ease = Math.min(L - last, Math.max(SEAM_EASE, Math.abs(by) * SEAM_K))
    const to = P.map((p, i) => i < k ? rows[i].y : p[3] || ease <= 0 || rows[i].d >= last + ease ? p[2] : p[2] + by * (1 + Math.cos(Math.PI * (rows[i].d - last) / ease)) / 2)
    if (to.every((y, i) => Math.abs(y - P[i][2]) < 1e-4)) continue
    P.forEach((p, i) => { p[2] = to[i] })
    changed++
  }
  return changed
}

// Where a ramp leaves an ordinary road the two lie side by side at first too, and its own grade had it well under a road
// that climbs to a bridge there: the asphalt between them was a step (over 2 up in less than 1, on Sköldviksvägen). While
// it lies beside the road it is no more than MOUTH under the road's height, less nearer the node, and what that moved it by is
// then spread evenly over the way on, down to its lane beside the motorway or to where it crosses another road (kept:
// each road's points there, grade's). In place; returns how many it changed. (One that climbs
// away from its road is left as it was drawn, K108: any more height kept back there makes its bridge steeper.)
const MOUTH = .35
export function rampMouths(N, kept = null) {
  let changed = 0
  for (const nd of Object.values(N.nodes)) {
    if (nd.kind !== 'plain') continue
    const at = segsAt(N, nd.id), on = at.filter(s => s.type !== 'ramp' && s.type !== 'motorvag')
    if (on.length < 2) continue
    for (const arm of at) {
      if (arm.type !== 'ramp' || arm.a === arm.b) continue
      const P = fromNode(arm, nd.id), s = [0], y = P.map(p => p[2]), moved = P.map(() => false), fixed = p => !!p[3] || !!kept?.get(arm)?.has(p)
      for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
      let k = 1, by = 0
      for (; k < P.length - 1 && !fixed(P[k]); k++) {
        const near = on.map(seg => ({ seg, ...nearestOn(seg.pts, P[k]) })).sort((a, b) => a.d - b.d)[0], reach = half(near.seg) + half(arm) + SEAM
        if (near.d >= reach) break
        const road = pointAt(near.seg.pts, near.s)[2], most = MOUTH * near.d / reach
        y[k] = Math.max(road - most, P[k][2])
        by = y[k] - P[k][2]
        moved[k] = Math.abs(by) > 1e-4
      }
      if (!moved.some(Boolean)) continue
      let m = k
      while (m < P.length - 1 && !fixed(P[m])) m++
      const ease = Math.min(s[m] - s[k - 1], Math.max(SEAM_EASE, Math.abs(by) * SEAM_K))
      for (let i = k; i < m && s[i] < s[k - 1] + ease; i++) { y[i] += by * (1 - (s[i] - s[k - 1]) / ease); moved[i] = true }
      const g = soften(y.slice(0, m + 1), s, moved)
      for (let i = 1; i < m; i++) P[i][2] = g[i]
      changed++
    }
  }
  return changed
}

// heights f at distances s averaged over up to EASE either way (a tent, narrower near the two ends, which are kept: so
// a steady slope stays as it is), where one within EASE was moved (moved[i])
const EASE = 4
function soften(f, s, moved) {
  const m = f.length - 1, g = f.slice()
  for (let i = 1; i < m; i++) {
    let near = false
    for (let j = i; j >= 0 && s[i] - s[j] < EASE && !near; j--) near = moved[j]
    for (let j = i + 1; j <= m && s[j] - s[i] < EASE && !near; j++) near = moved[j]
    if (!near) continue
    const r = Math.min(EASE, s[i] - s[0], s[m] - s[i])
    let sum = 0, wt = 0
    for (let j = i; j >= 0 && s[i] - s[j] < r; j--) { const w = r - (s[i] - s[j]); sum += w * f[j]; wt += w }
    for (let j = i + 1; j <= m && s[j] - s[i] < r; j++) { const w = r - (s[j] - s[i]); sum += w * f[j]; wt += w }
    if (wt) g[i] = sum / wt
  }
  return g
}

// heights f at distances s averaged over up to EVEN either way between the points kept (fixed), each counting for the
// stretch of road it stands for; narrower near a kept point, so the road still runs into it
const EVEN = 14
function even(f, s, fixed) {
  const m = f.length - 1, g = f.slice(), stretch = i => (s[Math.min(m, i + 1)] - s[Math.max(0, i - 1)]) / 2
  let a = 0
  for (let i = 1; i < m; i++) {
    if (fixed[i]) { a = i; continue }
    let b = i
    while (!fixed[b]) b++
    const r = Math.min(EVEN, s[i] - s[a], s[b] - s[i])
    let sum = 0, wt = 0
    for (let j = i; j >= a && s[i] - s[j] < r; j--) { const w = (r - (s[i] - s[j])) * stretch(j); sum += w * f[j]; wt += w }
    for (let j = i + 1; j <= b && s[j] - s[i] < r; j++) { const w = (r - (s[j] - s[i])) * stretch(j); sum += w * f[j]; wt += w }
    if (wt) g[i] = sum / wt
  }
  return g
}

// one road graded: Ra, Rb its platforms at its ends a and b (0 where they are no junction), kept its crossings' points
function gradeSeg(seg, Ra, Rb, kept) {
  const P0 = seg.pts, s0 = [0]
  for (let i = 1; i < P0.length; i++) s0.push(s0[i - 1] + Math.hypot(P0[i][0] - P0[i - 1][0], P0[i][1] - P0[i - 1][1]))
  const L = s0.at(-1)
  if (L < 1) return false
  // (more points near a junction, where the platform's edge bends the road)
  const near = d => (Ra && d < Ra + 20) || (Rb && d > L - Rb - 20)
  const P = [P0[0]]
  for (let i = 1; i < P0.length; i++) {
    const a = P0[i - 1], b = P0[i], gap = s0[i] - s0[i - 1]
    if (gap > STEP && (near(s0[i - 1]) || near(s0[i])) && !a[3] && !b[3] && !kept.has(a) && !kept.has(b)) {
      const k = Math.ceil(gap / STEP)
      for (let j = 1; j < k; j++) { const f = j / k; P.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]) }
    }
    P.push(b)
  }
  const n = P.length, s = [0]
  for (let i = 1; i < n; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
  // (the slope it may have on the stretch before point i: gentle on a junction's platform; a short road between two
  // junctions takes whichever end's platform reaches)
  const cap = i => { const m = (s[i] + s[i - 1]) / 2; return (Ra && m < Ra) || (Rb && m > L - Rb) ? FLAT : STEEP }
  // the points it keeps: its ends, a merge lane's rows, and where it crosses another road
  const fixed = P.map((p, i) => i === 0 || i === n - 1 || !!p[3] || kept.has(p))
  // (the whole road's heights evened out first: the map's follow every bump of the ground they were drawn on)
  const y = even(P.map(p => p[2]), s, fixed)
  let changed = P.length !== P0.length || y.some((v, i) => Math.abs(v - P[i][2]) > 1e-4)
  for (let a = 0; a < n - 1;) {
    let b = a + 1
    while (!fixed[b]) b++
    if (b > a + 1) {
      // (the most it may climb between them at those slopes; where the two are further apart in height than that, the
      // climb spread by them, steady across a platform and steady beyond it, steeper than they allow)
      let room = 0
      for (let i = a + 1; i <= b; i++) room += cap(i) * (s[i] - s[i - 1])
      const f = y.slice(a, b + 1), m = f.length - 1
      const k = Math.abs(y[b] - y[a]) / (room || 1)
      if (k >= 1) {
        // (the further beyond them, the more evenly: at three times what they allow, the same slope all the way, the
        // steepest it then has as low as it can be)
        const w = i => lerp(cap(i), STEEP, Math.min(1, (k - 1) / 2)) * (s[i] - s[i - 1])
        let all = 0, acc = 0
        for (let i = a + 1; i <= b; i++) all += w(i)
        for (let i = 1; i < m; i++) { acc += w(a + i); f[i] = lerp(y[a], y[b], all ? acc / all : i / m) }
      } else {
        // (else its own heights kept within those slopes of either end: a rate limit forward, then back)
        const step = (i, j) => cap(Math.max(i, j)) * Math.abs(s[i] - s[j])
        for (let i = 1; i < m; i++) { const c = step(a + i, a + i - 1); f[i] = Math.min(f[i - 1] + c, Math.max(f[i - 1] - c, f[i])) }
        for (let i = m - 1; i > 0; i--) { const c = step(a + i + 1, a + i); f[i] = Math.min(f[i + 1] + c, Math.max(f[i + 1] - c, f[i])) }
      }
      // (and where a limit set in, the bend eased over a few units)
      const g = soften(f, s.slice(a, b + 1), f.map((v, i) => Math.abs(v - y[a + i]) > 1e-4))
      for (let i = 1; i < m; i++) if (Math.abs(g[i] - y[a + i]) > 1e-4) { y[a + i] = g[i]; changed = true }
    }
    a = b
  }
  if (!changed) return false
  P.forEach((p, i) => { p[2] = y[i] })
  seg.pts = P
  return true
}
