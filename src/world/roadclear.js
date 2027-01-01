// Roads kept clear of the motorway beside them. The import has a few roads that run alongside the E18 at its own level
// closer than their widths allow (Helsingforsvägen from K105, its asphalt over the motorway's for 50 units before it
// dips under it): each such stretch is pushed out sideways until the two asphalts are GAP apart (room for both their
// shoulders), the push eased out along the road over EASE either side, its ends (junctions) where they were. Where a road
// crosses the motorway (at an angle, or at another level: a bridge) it is left alone. Run on the import's network
// before anything reads it (index.js, scripts/lib/mainmap.js, with junctiontune.js tuneNet). No DOM, no three.js.
import { TYPES, farFrom, nearestOn } from './roadgraph.js'
import { moveNode } from './junctiontune.js'
import { finish } from './slices.js'

export const GAP = 6           // between the two asphalts' edges: a strip of ground, and
                               // a strip of grass between
export const JUNCTION_GAP = 14  // a junction's further: its kerb corners flare out past its roads' edges
const JUNCTION_EASE = 60       // a moved junction's roads bent along with it over this much of each (junctiontune.js moveNode)
const EASE = 30                // the push eased out over this much of the road either side of where it is needed
const PARALLEL = .8            // running alongside: the cosine of the angle between the two ways at least this
const LEVEL = 3                // at the same level: heights no further apart than this (a bridge is further)

const SWING = 5                // nor where it crosses the motorway in less than this many times the push along it (it
                               // must come back in to pass under or over it there: pushed out, it would hook back)

const half = s => (s.w ?? TYPES[s.type]?.w ?? 5) / 2
// how far along polyline P (at: the distance along it of each point) it crosses any of the polylines M (in plan)
function crossings(P, at, M) {
  const out = []
  for (const m of M) {
    const Q = m.pts
    for (let i = 0; i + 1 < P.length; i++) {
      const a = P[i], b = P[i + 1], ux = b[0] - a[0], uz = b[1] - a[1]
      for (let j = 0; j + 1 < Q.length; j++) {
        const c = Q[j], d = Q[j + 1]
        if (Math.max(a[0], b[0]) < Math.min(c[0], d[0]) || Math.min(a[0], b[0]) > Math.max(c[0], d[0]) ||
          Math.max(a[1], b[1]) < Math.min(c[1], d[1]) || Math.min(a[1], b[1]) > Math.max(c[1], d[1])) continue
        const vx = d[0] - c[0], vz = d[1] - c[1], den = ux * vz - uz * vx
        if (!den) continue
        const t = ((c[0] - a[0]) * vz - (c[1] - a[1]) * vx) / den, u = ((c[0] - a[0]) * uz - (c[1] - a[1]) * ux) / den
        if (t >= 0 && t <= 1 && u >= 0 && u <= 1) out.push(at[i] + (at[i + 1] - at[i]) * t)
      }
    }
  }
  return out
}
// how much and which way the point i of segment s must move to be clear of the motorway segments M (boxes: boxOf each):
// [dx, dz] or null
const boxOf = m => {
  const b = [Infinity, -Infinity, Infinity, -Infinity]
  for (const p of m.pts) { b[0] = Math.min(b[0], p[0]); b[1] = Math.max(b[1], p[0]); b[2] = Math.min(b[2], p[1]); b[3] = Math.max(b[3], p[1]) }
  return b
}
function pushAt(s, i, M, boxes) {
  const p = s.pts[i], q = s.pts[Math.min(s.pts.length - 1, i + 1)], r = s.pts[Math.max(0, i - 1)]
  const v = [q[0] - r[0], q[1] - r[1]], lv = Math.hypot(v[0], v[1]) || 1
  let out = null
  for (let j = 0; j < M.length; j++) {
    const m = M[j], need = half(m) + half(s) + GAP, box = boxes[j]
    // (most roads are nowhere near the motorway)
    if (p[0] < box[0] - need || p[0] > box[1] + need || p[1] < box[2] - need || p[1] > box[3] + need) continue
    if (farFrom(m.pts, p, need)) continue
    const o = nearestOn(m.pts, p)
    if (o.d >= need || o.d < 1e-3) continue
    const a = m.pts[o.i], b = m.pts[o.i + 1] ?? a, u = [b[0] - a[0], b[1] - a[1]], lu = Math.hypot(u[0], u[1]) || 1
    if (Math.abs(u[0] * v[0] + u[1] * v[1]) / (lu * lv) < PARALLEL) continue
    const y = (a[2] ?? 0) + ((b[2] ?? 0) - (a[2] ?? 0)) * o.u
    if (Math.abs((p[2] ?? 0) - y) > LEVEL) continue
    const k = (need - o.d) / o.d, d = [(p[0] - o.q[0]) * k, (p[1] - o.q[1]) * k]
    if (!out || Math.hypot(...d) > Math.hypot(...out)) out = d
  }
  return out
}

// Stretches of the import's roads replaced by one smooth curve, where the import winds round for no reason: from the end
// of segment `street` at the node at `at` to its point nearest `to`, leaving the first along its own way (out units of
// it) and coming in along it (in), its height down to the far end's by halfway (it passes under the motorway there).
export const REROUTES = [
  // Karleby gårds väg from K100: the import loops it round under the E18's bridge and back; straight under instead
  { at: [904.5, 782.1], street: 'Karleby gårds väg', to: [930.5, 813.7], out: 18, in: 14 },
]
const STEP = 1.5               // the new curve's points this far apart (as the import's)
const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)

// Applies REROUTES (list) to network N. Returns { gone, made }: the points of the stretches replaced, and of the curves
// put in their place ([x, z]), for strandedLanes.
export function reroute(N, list = REROUTES) {
  const gone = [], made = []
  for (const r of list) {
    const nd = Object.values(N.nodes).find(n => Math.hypot(n.x - r.at[0], n.z - r.at[1]) < 3)
    const seg = nd && Object.values(N.segs).find(sg => sg.street === r.street && (sg.a === nd.id || sg.b === nd.id))
    if (!seg) continue
    const P = seg.a === nd.id ? seg.pts : [...seg.pts].reverse()
    let j = 1, bd = Infinity
    P.forEach((p, i) => { const d = Math.hypot(p[0] - r.to[0], p[1] - r.to[1]); if (d < bd) { bd = d; j = i } })
    if (j < 2 || j > P.length - 3) continue
    const unit = (a, b) => { const v = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l] }
    const p0 = P[0], p3 = P[j], d0 = unit(p0, P[Math.min(3, j)]), d3 = unit(P[j - 1], P[j + 1])
    const c1 = [p0[0] + d0[0] * r.out, p0[1] + d0[1] * r.out], c2 = [p3[0] - d3[0] * r.in, p3[1] - d3[1] * r.in]
    const at = t => { const u = 1 - t; return [0, 1].map(k => u * u * u * p0[k] + 3 * u * u * t * c1[k] + 3 * u * t * t * c2[k] + t * t * t * p3[k]) }
    // (its length, for evenly spaced points)
    let len = 0, prev = p0
    for (let k = 1; k <= 64; k++) { const q = at(k / 64); len += Math.hypot(q[0] - prev[0], q[1] - prev[1]); prev = q }
    const n = Math.max(2, Math.round(len / STEP)), y0 = p0[2] ?? 0, y1 = p3[2] ?? 0
    const curve = []
    for (let k = 1; k < n; k++) { const t = k / n, q = at(t); curve.push([q[0], q[1], y1 + (y0 - y1) * (1 - smooth(t / .5))]) }
    for (let i = 1; i < j; i++) gone.push([P[i][0], P[i][1]])
    made.push(...curve.map(q => [q[0], q[1]]))
    const pts = [P[0], ...curve, ...P.slice(j)]
    seg.pts = seg.a === nd.id ? pts : pts.reverse()
  }
  return { gone, made }
}

// The lanes (lanes.js laneList's) an end of which met a stretch reroute took away and that no longer meet the road: the
// drive to a house by the loop at K100. NEAR: how near an end must be to meet a road.
const NEAR = 3
export function strandedLanes(lanes, { gone, made }) {
  const near = (p, Q) => Q.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < NEAR)
  return lanes.filter(l => [l.pts[0], l.pts.at(-1)].some(p => near(p, gone) && !near(p, made)))
}

// Pushes every road (not the motorway, nor its ramps) clear of the motorway where it runs alongside it too close, as
// above, but for where it crosses the motorway soon after (SWING). Returns the ids of the junctions and segments moved.
export function clearOfMotorway(...of) { return finish(clearOfMotorwaySteps(...of)) }
// (the same a piece at a time: slices.js)
export function* clearOfMotorwaySteps(N) {
  const M = Object.values(N.segs).filter(s => s.type === 'motorvag'), moved = []
  if (!M.length) return moved
  // first the junctions themselves (K105, where Helsingforsvägen leaves the E18's side): one too close to the motorway at
  // its level is moved straight out from it, its roads bent along (junctiontune.js moveNode); then the roads between
  const segsAt = {}
  for (const s of Object.values(N.segs)) for (const id of [s.a, s.b]) (segsAt[id] ??= []).push(s)
  let n = 0
  for (const nd of Object.values(N.nodes)) {
    if (++n % 64 === 0) yield
    const own = segsAt[nd.id] ?? []
    if (nd.kind === 'ring' || !own.length || own.some(s => s.type === 'motorvag' || s.type === 'ramp')) continue
    const p = [nd.x, nd.z], w = Math.max(...own.map(half))
    let push = null
    for (const m of M) {
      const o = nearestOn(m.pts, p), need = half(m) + w + JUNCTION_GAP
      if (o.d >= need || o.d < 1e-3) continue
      const a = m.pts[o.i], b = m.pts[o.i + 1] ?? a, y = (a[2] ?? 0) + ((b[2] ?? 0) - (a[2] ?? 0)) * o.u
      if (Math.abs((nd.y ?? 0) - y) > LEVEL) continue
      const k = (need - o.d) / o.d, d = [(p[0] - o.q[0]) * k, (p[1] - o.q[1]) * k]
      if (!push || Math.hypot(...d) > Math.hypot(...push)) push = d
    }
    if (push) { moveNode(N, nd, push[0], push[1], JUNCTION_EASE); moved.push(nd.id) }
  }
  const boxes = M.map(boxOf)
  for (const s of Object.values(N.segs)) {
    if (s.type === 'motorvag' || s.type === 'ramp' || s.pts.length < 3) continue
    if (++n % 32 === 0) yield
    // (twice: one push out from the nearest point may leave it a little short where the motorway bends)
    let any = false
    for (let pass = 0; pass < 2; pass++) {
      const P = s.pts, n = P.length, at = new Float64Array(n)
      for (let i = 1; i < n; i++) at[i] = at[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])
      const need = []
      for (let i = 1; i < n - 1; i++) { const d = pushAt(s, i, M, boxes); if (d) need.push({ i, d }) }
      if (need.length) {
        const cross = crossings(P, at, M)
        for (let k = need.length - 1; k >= 0; k--) {
          const { i, d } = need[k]
          if (cross.some(x => Math.abs(at[i] - x) < SWING * Math.hypot(d[0], d[1]))) need.splice(k, 1)
        }
      }
      if (!need.length) break
      any = true
      // (each point moved by the largest of the pushes near it, eased by how far along the road it lies from them; the
      // ends stay)
      const shift = P.map((_, i) => {
        if (i === 0 || i === n - 1) return null
        let best = null, bm = 0
        for (const { i: j, d } of need) {
          const f = Math.max(0, 1 - Math.abs(at[i] - at[j]) / EASE), w = f * f * (3 - 2 * f), m = Math.hypot(d[0], d[1]) * w
          if (m > bm) { bm = m; best = [d[0] * w, d[1] * w] }
        }
        // (no more than the ends allow: drawn in towards each end over EASE, so the road leaves its junction as it was)
        const e = Math.min(at[i], at[n - 1] - at[i]) / EASE, k = e >= 1 ? 1 : e * e * (3 - 2 * e)
        return best && [best[0] * k, best[1] * k]
      })
      shift.forEach((d, i) => { if (d) { P[i][0] += d[0]; P[i][1] += d[1] } })
    }
    if (any) { moved.push(s.id); s.pushed = true }
  }
  return moved
}
