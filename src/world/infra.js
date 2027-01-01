// The vehicles' route builder (routeKit) and the dump trucks' dirt roads (dirtWorks), on the map's streets; Östbanan
// (double track, built progressively), its bridges, catenary and signs (buildRail, buildTrack).
import { finish } from './slices.js'
import * as THREE from 'three/webgpu'
import { uniform, uniformArray, renderGroup, If, Loop, Discard, vec2, dot, abs, positionWorld } from 'three/tsl'
import { standardMat } from './material.js'
import { rng, sampleCurve, clipToBoard, slicePolyline, Path, lerp, smooth, clamp } from './geo.js'
import { part, merge, box, MAT, mesh, instanced } from './kit.js'
import { samplesOf, extrude, runsOf, clear, bridges } from './roadmesh.js'
import { BAY, haulEnd, tipEnd, TIP_R } from './land.js'
import { kmh, VEHICLE_MAX } from './speeds.js'
import { roundCorners } from './corners.js'
import { WIRE, WIRE_ARM, RAIL_K as K, TRACK } from './rail.js'
import { PITCH } from '../assets/vehicles/train.js'
import { FOOTBRIDGE, STATIONS } from './railway.js'
import { laneBy, nearIsle } from './islands.js'

function ballastTexture() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128
  const g = cv.getContext('2d'), r = rng(12)
  g.fillStyle = '#8a8378'; g.fillRect(0, 0, 128, 128)
  for (let i = 0; i < 1600; i++) { g.fillStyle = r.pick(['#6f695f', '#a19a8e', '#7d766b', '#5f5a52', '#b0a99c']); g.fillRect(r() * 128, r() * 128, r.range(1, 3), r.range(1, 3)) }
  const t = new THREE.CanvasTexture(cv)
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace
  return t
}

// The route builder (buildRoads, and the map: src/world/fleet.js): a vehicle route as a Path through pieces of
// the map's streets (out: each street's line, by id), roundabouts, car parks and tracks off the road, with the lanes the
// vehicles keep to and the indicators and slow stretches the trips need
export function routeKit(L, out) {
  const track = (a, b) => {
    const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4))
    return Array.from({ length: n + 1 }, (_, i) => [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)])
  }
  // The join of two road pieces in a route (pts from j on are the second's): where it turns by more than a little, the
  // points within FILLET of the corner either side (no more than half of either piece) give way to a curve through it,
  // a quadratic Bézier with the corner as its control point. Only between roads, ramps and haul tracks (ROUND): the E18's lanes are
  // laid out already, and rings and lots have their own shapes
  const FILLET = 6, ROUND = { has: id => id === 'field' || (id in out && id !== 'e18') || id.startsWith('ramp') }
  const fillet = (pts, lane, ids, j) => {
    const C = pts[j - 1], N = pts[j]
    if (Math.hypot(N[0] - C[0], N[1] - C[1]) > 4) return
    // back along the first piece, on along the second, each as far as r (and the index there)
    const walk = (from, step, stop, r) => {
      let d = 0, i = from
      while (i + step !== stop && pts[i + step] && ids[i + step] === ids[from] && d + Math.hypot(pts[i + step][0] - pts[i][0], pts[i + step][1] - pts[i][1]) <= r) { d += Math.hypot(pts[i + step][0] - pts[i][0], pts[i + step][1] - pts[i][1]); i += step }
      return [i, d]
    }
    const lenOf = (from, step) => { let d = 0, i = from; while (pts[i + step] && ids[i + step] === ids[from]) { d += Math.hypot(pts[i + step][0] - pts[i][0], pts[i + step][1] - pts[i][1]); i += step } return d }
    // (wider round a sharp turn: by up to half again as it turns back on itself, so the truck keeps to its lane through it)
    const turnCos = (() => { const P0 = pts[Math.max(0, j - 3)], P2 = pts[Math.min(pts.length - 1, j + 2)], ux = C[0] - P0[0], uz = C[1] - P0[1], vx = P2[0] - N[0], vz = P2[1] - N[1]; return (ux * vx + uz * vz) / ((Math.hypot(ux, uz) * Math.hypot(vx, vz)) || 1) })()
    const r = Math.min(FILLET * (1 + .5 * Math.max(0, -turnCos)), lenOf(j - 1, -1) / 2, lenOf(j, 1) / 2)
    if (r < 1.5) return
    const [a] = walk(j - 1, -1, -1, r), [b] = walk(j, 1, pts.length, r)
    const A = pts[a], B = pts[b]
    const u = [C[0] - A[0], C[1] - A[1]], v = [B[0] - C[0], B[1] - C[1]], lu = Math.hypot(...u), lv = Math.hypot(...v)
    const cos = (u[0] * v[0] + u[1] * v[1]) / (lu * lv)
    if (lu < .5 || lv < .5 || cos > .985) return
    // (round a hairpin, or a short tight curve, the lane closes in towards the middle at its apex: offset further than
    // the curve's radius there, it would loop)
    // (only past 120°: at an ordinary sharp corner it keeps its lane, not swinging in across the middle of the road)
    const rho = Math.min(lu, lv) * (1 + cos) * .5, keep = Math.min(clamp((cos + 1) / .5, 0, 1), rho / (Math.max(Math.abs(lane[a]), Math.abs(lane[b])) + .4))
    const m = Math.max(3, Math.ceil((lu + lv) / 1)), arc = [], aLane = [], aIds = []
    for (let i = 1; i < m; i++) {
      const t = i / m, w0 = (1 - t) * (1 - t), w1 = 2 * t * (1 - t), w2 = t * t
      arc.push([w0 * A[0] + w1 * C[0] + w2 * B[0], w0 * A[1] + w1 * C[1] + w2 * B[1]])
      aLane.push(lerp(lane[a], lane[b], t) * (1 - (1 - keep) * Math.sin(Math.PI * t))); aIds.push(t < .5 ? ids[a] : ids[b])
    }
    pts.splice(a + 1, b - a - 1, ...arc); lane.splice(a + 1, b - a - 1, ...aLane); ids.splice(a + 1, b - a - 1, ...aIds)
  }
  const LAID = new Set(['e18', 'ring']), JOIN = 2.5
  const laneOf = (P, lane) => s => {
    const i = P.index(s), j = Math.min(i + 1, P.n - 1), d = P.s[j] - P.s[i]
    return d > 0 ? lerp(lane[i], lane[j], clamp((s - P.s[i]) / d, 0, 1)) : lane[i]
  }
  // the lane a road's traffic keeps to (roadgraph.js TYPES: the cars drive it in traffic.js): a piece given the ordinary
  // road lane (ROAD_LANE) drives its own road's, so the fleets share one line with the cars wherever they go
  const ROAD_LANE = 1.3, laneOn = (id, ln) => {
    if (ln !== ROAD_LANE) return ln
    const r = L.net?.graph?.roads?.[id], w = r?.lane ?? ln
    // (and swings out round a traffic island with them: islands.js)
    return r?.isles ? p => laneBy(r.isles, w, p[0], p[1]) : w
  }
  // a road's points with more of them past its traffic islands, where the lane swings out
  const pastIsles = (id, P) => {
    const isles = L.net?.graph?.roads?.[id]?.isles
    return !isles ? P : P.flatMap((p, i) => {
      const q = P[i + 1], n = q ? Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.2) : 1
      if (n < 2 || !nearIsle(isles, p, q)) return [p]
      return [p, ...Array.from({ length: n - 1 }, (_, k) => { const f = (k + 1) / n, m = [lerp(p[0], q[0], f), lerp(p[1], q[1], f)]; if (p.y != null && q.y != null) m.y = lerp(p.y, q.y, f); return m })]
    })
  }
  const route = (pieces) => {
    const pts = [], lane = [], ids = [], laidPts = new Set(), keptPts = new Set()
    // ln: the lane offset (or a function of the point: the buses into a stop's bay and out); from / to: a lane to ease in
    // from at the piece's start, or out to at its end
    for (const [id, a, b, ln0, from, to] of pieces) {
      const ln = id === 'e18' ? ln0 : laneOn(id, ln0)
      // 'field': a straight haul track from a to b, off the roads (to a building site)
      // a.pts: explicit points
      let P = a?.pts ?? (id === 'field' ? track(a, b) : pastIsles(id, a ? slicePolyline(out[id], a, b) : out[id]))
      // where one road's piece runs on past the start of the next (into a junction, beyond the other road's middle),
      // cut it back, and the next's start likewise, so the turn doesn't double back on itself in a little loop
      if (pts.length > 1 && P.length > 1) {
        const back = (p, q, r) => (q[0] - p[0]) * (r[0] - q[0]) + (q[1] - p[1]) * (r[1] - q[1]) < 0
        while (pts.length > 2 && back(pts.at(-2), pts.at(-1), P[0])) { pts.pop(); lane.pop(); ids.pop() }
        let k = 0
        while (k < P.length - 2 && back(pts.at(-1), P[k], P[k + 1])) k++
        if (k) P = P.slice(k)
      }
      const n = P.length
      const lanes = P.map((p, i) => {
        let v = typeof ln === 'function' ? ln(p) : ln
        if (from != null) v = lerp(from, v, smooth(0, 14, i))
        if (to != null) v = lerp(to, v, smooth(0, 14, n - 1 - i))
        return v
      })
      // (on the E18 the lane counts from its middle, out to a ramp's merge lane: laid out in it here, so a ramp's end
      // joins it where it is, not by way of the middle, a jump back and forth the truck would loop round)
      if (id === 'e18') P = P.map((p, i) => {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, v = lanes[i]
        const q = [p[0] - (b[1] - a[1]) / l * v, p[1] + (b[0] - a[0]) / l * v]
        if (p.y != null) q.y = p.y
        return q
      })
      // (where a road's piece meets one laid out in its lane already, a roundabout's ring or the E18: the road's points
      // whose place in the lane lies behind the laid piece's end, or within JOIN of it, cut, on whichever side the road
      // is. Its middle line starts a lane to the side, so else the truck's way doubles back across to the middle and
      // out again, and it crawls over the ground while its clock runs on: the speed a follower sees drops and leaps)
      const laidAt = k => LAID.has(ids[k]) || laidPts.has(pts[k]), laidHere = LAID.has(id) || !!a?.laid
      const lanePt = (Q, k, v) => {
        const p = Q[k], q = Q[Math.min(Q.length - 1, k + 1)], o = Q[Math.max(0, k - 1)], dx = q[0] - o[0], dz = q[1] - o[1], l = Math.hypot(dx, dz) || 1
        return [p[0] - dz / l * v, p[1] + dx / l * v, dx / l, dz / l]
      }
      if (pts.length > 1 && P.length > 2 && laidAt(pts.length - 1) && !laidHere && id !== 'e18') {
        const e = pts.at(-1)
        let k = 0
        while (k < P.length - 2) { const [x, z, ux, uz] = lanePt(P, k, lanes[k]); if ((x - e[0]) * ux + (z - e[1]) * uz >= JOIN) break; k++ }
        if (k) { P = P.slice(k); lanes.splice(0, k) }
      } else if (pts.length > 2 && P.length > 1 && laidHere && !laidAt(pts.length - 1) && ids.at(-1) !== 'e18') {
        const e = P[0]
        while (pts.length > 2 && !laidAt(pts.length - 2)) {
          const [x, z, ux, uz] = lanePt(pts, pts.length - 1, lane.at(-1))
          if ((e[0] - x) * ux + (e[1] - z) * uz >= JOIN) break
          pts.pop(); lane.pop(); ids.pop()
        }
      }
      // (a turn from one road onto another: rounded, so the truck swings round a curve, not about a corner)
      const j0 = pts.length
      P.forEach((p, i) => { pts.push(p); lane.push(id === 'e18' ? 0 : lanes[i]); ids.push(id); if (a?.laid) laidPts.add(p); if (a?.keep) keptPts.add(p) })
      if (j0 > 1 && ROUND.has(ids[j0 - 1]) && ROUND.has(id)) fillet(pts, lane, ids, j0)
    }
    // (the corners still too sharp to steer round, the roads' own bends, the ways on to and off a roundabout's ring and
    // a car park's included: corners.js; not on the E18, points laid where they are or kept as drawn (a.keep: Snigel's
    // forecourt, its ways in and out drawn apart), nor the turning loops)
    roundCorners(pts, lane, ids, i => ids[i] !== 'e18' && !laidPts.has(pts[i]) && !keptPts.has(pts[i]) && ids[i] !== 'loopin' && ids[i] !== 'loopout', { off: L.roadD })
    // (two pieces meeting at the same point: one point there, not two with lanes of their own, which would step the lane
    // sideways in no distance at all, a truck's front axle jerked across it; a point laid or kept as drawn stays)
    for (let i = pts.length - 1; i > 0; i--) {
      if (Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) > 1e-6) continue
      const k = laidPts.has(pts[i]) || keptPts.has(pts[i]) ? i - 1 : i
      pts.splice(k, 1); lane.splice(k, 1); ids.splice(k, 1)
    }
    // smooth lane changes at the joins, but not into or out of the E18 or a roundabout (LAID), or a piece of explicit
    // points marked laid (a.laid: they start in the road's lane, the bus station's way in): their lanes are laid out in
    // the points already (lane 0), so blending them with a road's would swing a truck across the carriageway
    const laid = i => LAID.has(ids[i]) || laidPts.has(pts[i])
    // (weighted less towards the window's ends: a point coming into it or leaving it, or left out of it where a laid
    // way begins, moves the lane only a little, so the lane has no step there for a truck to jolt sideways at)
    const sm = lane.map((_, i) => {
      let s = 0, n = 0
      for (let k = -6; k <= 6; k++) { const v = lane[i + k], w = 7 - Math.abs(k); if (v !== undefined && (ids[i + k] === ids[i] || (!laid(i) && !laid(i + k)))) { s += v * w; n += w } }
      return s / n
    })
    // each piece at its own road's height (the trucks climb the ramp onto the E18 viaduct at Kullo)
    const path = new Path(pts, null)
    for (let i = 0; i < pts.length; i++) path.y[i] = ids[i] === 'field' ? L.height(pts[i][0], pts[i][1]) + .1 : pts[i].y ?? L.roadY(pts[i][0], pts[i][1], ids[i])
    // ('lot': on the asphalt of a car park, pts carry their y)
    path.lane = sm
    // (the lane drawn straight from one point's to the next's: where a road's lane meets a roundabout's laid-out way, no
    // step sideways)
    path.laneAt = laneOf(path, sm)
    path.ids = ids
    // (along the motorway: where the blockade stops it, vehicles.js)
    path.e18 = ids.includes('e18')
    return path
  }
  // Roundabouts: a road that ends in one, cut where it reaches the ring, running towards it. from: a point on the road, on
  // the side of the ring that is meant, for a road that goes in and on out the other side (without it a truck coming by
  // the one arm was led to the other's end, straight over the island)
  const toRing = (rb, id, from) => {
    const [cx, cz] = rb.at, d = p => Math.hypot(p[0] - cx, p[1] - cz), l = out[id]
    const near = f => l.reduce((b, p, i) => f(p) < f(l[b]) ? i : b, 0), mid = near(d), at = from ? near(p => Math.hypot(p[0] - from[0], p[1] - from[1])) : mid
    const P = (at === mid ? d(l[0]) < d(l.at(-1)) : at > mid) ? l.slice(mid).reverse() : l.slice(0, mid + 1)
    const k = P.findIndex(p => d(p) < rb.ro + 1.5)
    return k < 0 ? P : P.slice(0, Math.max(1, k))
  }
  // (the background traffic drives on L.net.graph: traffic.js)
  // Turning loops off the road (L.loops: Lovisa's rubbish trucks at Valkom): the way into one from its
  // road to its stop, and out from the stop back to the road (pieces for route: 'loopin', 'loopout'), on the ground, or
  // the road's height where they are on it. And for the paths that use them: P.blink, where a vehicle shows its indicators
  // ([s0, s1, side], -1 left, 1 right: into a loop on the left a left turn, out of it a right; the other way round for one
  // on the right), P.giveWay, where they give way (vehicles.js: turning out of a loop onto the road, and across it into
  // one on the left), and P.cost (slowIn): slower in the loops
  const loopY = (lp, P) => P.map(p => {
    const g = Math.max(L.height(p[0], p[1]), L.groundY ? L.groundY(p[0], p[1]) : -Infinity) + .2
    return Object.assign([p[0], p[1]], { y: L.roadD(p[0], p[1]) < .3 ? Math.max(L.roadY(p[0], p[1], lp.id), g - .05) : g })
  })
  const loopIn = lp => ['loopin', { pts: loopY(lp, lp.inn) }, null, 1.3], loopOut = lp => ['loopout', { pts: loopY(lp, lp.out) }, null, 1.3]
  const loopWays = (P, from, to) => {
    const o1 = from ? P.s[P.ids.lastIndexOf('loopout')] : null, i0 = to ? P.s[P.ids.indexOf('loopin')] : null
    P.blink = [...(from ? [[o1 - 14, o1 + 6, from.left ? 1 : -1]] : []), ...(to ? [[i0 - 26, i0 + 9, to.left ? -1 : 1]] : [])]
    P.giveWay = [...(from ? [[o1 - 10, ...from.Q]] : []), ...(to?.left ? [[i0 - 1, ...to.Q]] : [])]
    return slowIn(P, 3)
  }
  // slow in the loops: there they cover a unit of the way in k times as long (P.cost: the clock's length of the way,
  // and inv: how far along it is at a clock length), easing to and from that over 14 units
  const slowIn = (P, k) => {
    const at = []; for (let i = 0; i < P.n; i++) if (P.ids[i] === 'loopin' || P.ids[i] === 'loopout') at.push(P.s[i])
    if (!at.length) return P
    const c = new Float32Array(P.n)
    for (let i = 1, j = 0; i < P.n; i++) {
      while (j < at.length - 1 && at[j + 1] <= P.s[i]) j++
      const d = Math.min(...[at[j], at[j + 1]].filter(q => q != null).map(q => Math.abs(q - P.s[i])))
      c[i] = c[i - 1] + (P.s[i] - P.s[i - 1]) * (1 + (k - 1) * (1 - smooth(0, 14, d)))
    }
    P.cost = {
      len: c[P.n - 1],
      inv: x => { let lo = 0, hi = P.n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] <= x) lo = m; else hi = m } return P.s[lo] + (P.s[hi] - P.s[lo]) * clamp((x - c[lo]) / ((c[hi] - c[lo]) || 1), 0, 1) },
    }
    return P
  }
  // a bus line's stops (at: the points on the road it stops beside, in order): P.stops, where it stands and for how long
  // (BUS_DWELL seconds), slower for BUS_SLOW units either side, and slow in a car park ('lot') and round a roundabout;
  // P.blink, its indicators (right into the bay, left out of it); and P.pull, where it pulls out of a bay (with its
  // indicator on: the cars coming up behind it stop and let it out, vehicles.js)
  const BUS_DWELL = 5, BUS_SLOW = 26, BUS_V = kmh(VEHICLE_MAX.buss)
  const busWays = (P, at) => {
    const near = q => { let bi = 0, bd = 1e9; for (let i = 0; i < P.n; i++) { const d = Math.hypot(P.x[i] - q[0], P.z[i] - q[1]); if (d < bd) { bd = d; bi = i } } return P.s[bi] }
    const ss = at.map(near), span = BAY.L + BAY.T
    P.blink = ss.flatMap(s => [[s - span - 6, s - .3, 1], [s + .01, s + span - 4, -1]])
    P.pull = ss.map(s => [s, s + span - 4])
    // the clock: slower near each stop and in a car park (k times as long a unit, easing over BUS_SLOW), and standing at it;
    // and no faster than the street's limit lets it (speeds.js: whichever is slower)
    const limit = L.speedLimit, own = new Set(['ring', 'lot', 'loopin', 'loopout', 'field'])
    const slow = []; for (let i = 0; i < P.n; i++) if (P.ids[i] === 'lot') slow.push(P.s[i])
    const c = new Float32Array(P.n), k = 3.5
    for (let i = 1; i < P.n; i++) {
      const d = P.ids[i] === 'ring' ? 10 : Math.min(...ss.map(s => Math.abs(s - P.s[i])), ...slow.map(s => Math.abs(s - P.s[i])))
      const lim = !limit || own.has(P.ids[i]) ? 1 : Math.max(1, VEHICLE_MAX.buss / limit(P.ids[i], P.x[i], P.z[i]))
      c[i] = c[i - 1] + (P.s[i] - P.s[i - 1]) * Math.max(lim, 1 + (k - 1) * (1 - smooth(0, BUS_SLOW, d)))
    }
    const base = x => { let lo = 0, hi = P.n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] <= x) lo = m; else hi = m } return P.s[lo] + (P.s[hi] - P.s[lo]) * clamp((x - c[lo]) / ((c[hi] - c[lo]) || 1), 0, 1) }
    const cAt = s => { let i = 0; while (i < P.n - 1 && P.s[i + 1] <= s) i++; return c[i] + (c[Math.min(P.n - 1, i + 1)] - c[i]) * clamp((s - P.s[i]) / ((P.s[i + 1] - P.s[i]) || 1), 0, 1) }
    const D = BUS_DWELL * BUS_V, starts = ss.map((s, j) => cAt(s) + j * D)
    P.stops = ss
    P.cost = {
      len: c[P.n - 1] + ss.length * D,
      inv: x => { for (let j = 0; j < ss.length; j++) { if (x < starts[j]) return base(x - j * D); if (x <= starts[j] + D) return ss[j] } return base(x - ss.length * D) },
      // seconds left standing at a stop, at clock x (0 when not at one), and which stop
      left: x => { for (let j = 0; j < ss.length; j++) if (x >= starts[j] && x <= starts[j] + D) return [(starts[j] + D - x) / BUS_V, j]; return null },
    }
    return P
  }
  // round a roundabout's ring (rb) from road a's end to road b's, anticlockwise seen from above (the angle falls), as the
  // cars go: a piece for route. From a road's end back to the same one: all the way round, to turn back
  const LANE = 1.3
  const ringWay = rb => {
    const [cx, cz] = rb.at, rl = (rb.ro + rb.ri) / 2, ang = p => Math.atan2(p[1] - cz, p[0] - cx), ry = rb.y ?? L.height(cx, cz)
    return (a, b) => {
      // (a and b, where the roads meet the ring, are on their middles: in and out in the lane on the right, LANE out
      // from it, so the way in and the way out of an arm keep apart, and the roads' own lanes run straight on into them)
      const side = (p, dx, dz) => { const l = Math.hypot(dx, dz) || 1; return [p[0] - dz / l * LANE, p[1] + dx / l * LANE] }
      a = side(a, cx - a[0], cz - a[1]); b = side(b, b[0] - cx, b[1] - cz)
      const aIn = ang(a), aOut = ang(b)
      let span = (aIn - aOut) % (Math.PI * 2); if (span < 0) span += Math.PI * 2; if (span < .5) span += Math.PI * 2
      const n = Math.ceil(span * 3), arc = Array.from({ length: n + 1 }, (_, i) => { const t = aIn - .3 - (span - .6) * i / n; return [cx + Math.cos(t) * rl, cz + Math.sin(t) * rl] })
      return ['ring', { pts: sampleCurve([a, ...arc, b], 1).map(p => Object.assign(p, { y: ry })) }, null, 0]
    }
  }
  const reversed = Q => {
    const pts = []; for (let i = Q.n - 1; i >= 0; i--) pts.push([Q.x[i], Q.z[i]])
    const P = new Path(pts, null), lane = Array.from(Q.lane).reverse()
    for (let i = 0; i < Q.n; i++) P.y[i] = Q.y[Q.n - 1 - i]
    P.lane = lane; P.laneAt = laneOf(P, lane); P.ids = [...Q.ids].reverse()
    return P
  }
  return { track, laneOf, route, toRing, loopY, loopIn, loopOut, loopWays, slowIn, busWays, ringWay, reversed, ROAD_LANE }
}

// The dump trucks' dirt roads (buildRoads, and the map: src/world/fleet.js): a haul track to each building
// site in HAULS (shown from when its project is bought: haulRoads), and a tip site at each of TIPS, its spur, turning
// patch and pile (grey gravel while a väglag's order is driven: tips)
// the airport's project once which its earthworks are over: no dirt roads, digs or dump trucks there any more
export const AIR_DONE = 'p_air3'
// the haul roads and digs shown (of ids, by project), done: the projects bought: each once its own is, for as long as
// the trucks are at it (working(id): vehicles.js atJob), as what it builds stands then and the earth is cleared away; the
// airport's stages are one site, whose earth stays from one to the next until AIR_DONE
export const haulsShown = (ids, done, working = () => true) => ids.filter(id => done.includes(id) && (id.startsWith('p_air') ? !done.includes(AIR_DONE) : working(id)))
export function dirtWorks(...of) { return finish(dirtWorksSteps(...of)) }
// (the same a piece at a time: slices.js)
export function* dirtWorksSteps(L, group, HAULS, TIPS, stopSpurs = []) {
  // their haul tracks off the road ('field' pieces): a dirt road laid on the ground from where it leaves the road to the
  // site, with two ruts (shown from when its project is bought: haulRoads)
  const dirtMat = standardMat({ color: 0x8b7553, roughness: 1, polygonOffset: true, polygonOffsetFactor: -.5, polygonOffsetUnits: -.5 })
  const rutMat = standardMat({ color: 0x6c5a3f, roughness: 1, polygonOffset: true, polygonOffsetFactor: -.8, polygonOffsetUnits: -.8 })
  // (the ground's highest round (x, z): the terrain's triangles lie over the heights between its vertices, so a thing laid
  // on the ground at a point's own height dips under it nearby)
  const gndMax = (x, z, d = .8) => Math.max(...[[0, 0], [d, 0], [-d, 0], [0, d], [0, -d], [d * .7, d * .7], [-d * .7, -d * .7], [d * .7, -d * .7], [-d * .7, d * .7]].map(([u, v]) => Math.max(L.height(x + u, z + v), L.groundY ? L.groundY(x + u, z + v) : -Infinity)))
  // (the height of the road nearest (x, z))
  const roadNearY = (x, z) => { let d = 9, y = null; for (const r of L.roads) for (const p of r.line) { const e = Math.hypot(p[0] - x, p[1] - z); if (e < d && p[2] != null) { d = e; y = p[2] } } return y }
  // (patch: the dig's round of earth at its end, { x, z, R }; else R 11 round the end)
  const dirtRoad = (a, b, patch = null) => {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2), pts = Array.from({ length: n + 1 }, (_, i) => [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]).filter(p => L.roadD(p[0], p[1]) > -1), g = new THREE.Group()
    if (pts.length < 2) return g
    // (across it in a few strips, each vertex over the ground's highest near it, its edges tucked in under the grass. Where
    // it leaves the road it is level with that and widens into its edge on both sides, as a lane's mouth does)
    const FLARE = 4, along = pts.map((p, i) => i ? Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]) : 0), wide = s => 1 + .75 * Math.max(0, 1 - s / FLARE) ** 2
    const roadTop = L.roadD(...pts[0]) < 1.5 ? roadNearY(pts[0][0], pts[0][1]) : null
    const band = (v0, v1, lift, mat, edge = false) => {
      const pos = [], idx = [], cols = Math.max(1, Math.ceil((v1 - v0) / 1.3)) + (edge ? 2 : 0), W = cols + 1
      pts.forEach((p, i) => {
        const q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)], l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1, r = [-(q[1] - o[1]) / l, (q[0] - o[0]) / l], k = wide(along[i]), t = roadTop == null ? 0 : Math.max(0, 1 - along[i] / 5)
        for (let c = 0; c <= cols; c++) {
          const out = edge && (c === 0 || c === cols), v = (edge ? out ? (c ? v1 + .5 : v0 - .5) : lerp(v0, v1, (c - 1) / (cols - 2)) : lerp(v0, v1, c / cols)) * (edge ? k : 1), x = p[0] + r[0] * v, z = p[1] + r[1] * v
          const y = out ? L.height(x, z) - .25 : gndMax(x, z, .6) + lift
          pos.push(x, out ? y : lerp(y, Math.max(L.height(x, z) + lift, roadTop - .04 + (lift - .07)), t * t * (3 - 2 * t)), z)
        }
        if (i) for (let c = 0; c < cols; c++) { const k = W * i + c, j = k - W; idx.push(j, j + 1, k, k, j + 1, k + 1) }
      })
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals()
      const m = new THREE.Mesh(geo, mat); m.receiveShadow = true
      return m
    }
    g.add(band(-2.6, 2.6, .07, dirtMat, true), band(-1.35, -.8, .09, rutMat), band(.8, 1.35, .09, rutMat))
    // (and at its end the dig: a patch of bare earth where the trucks turn round and are loaded, the excavator beside)
    {
      // (in rings, each vertex over the ground's highest near it, so the ground never shows through between them)
      const [ex, ez] = patch ? [patch.x, patch.z] : pts.at(-1), R = patch?.R ?? TIP_R, N = 28, RINGS = 6, pos = [ex, gndMax(ex, ez, .6) + .06, ez], idx = []
      for (let r = 1; r <= RINGS; r++) for (let k = 0; k < N; k++) {
        const a = k / N * Math.PI * 2, rr = R * (1 + .12 * Math.sin(a * 3 + 1.3)) * r / RINGS, x = ex + Math.cos(a) * rr, z = ez + Math.sin(a) * rr
        pos.push(x, r === RINGS ? L.height(x, z) - .3 : gndMax(x, z, .6) + .06, z)
      }
      for (let k = 0; k < N; k++) idx.push(0, 1 + (k + 1) % N, 1 + k)
      for (let r = 1; r < RINGS; r++) for (let k = 0; k < N; k++) {
        const a0 = 1 + (r - 1) * N + k, a1 = 1 + (r - 1) * N + (k + 1) % N, b0 = a0 + N, b1 = a1 + N
        idx.push(a0, a1, b0, a1, b1, b0)
      }
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals()
      const m = new THREE.Mesh(geo, dirtMat); m.receiveShadow = true; g.add(m)
    }
    g.visible = false; group.add(g)
    return g
  }
  // (one dirt road for the projects that share a track: shown once any of them is bought)
  const haulG = new Map(), hauls = {}
  for (const [id, h] of Object.entries(HAULS)) {
    const key = JSON.stringify(h)
    if (!haulG.has(key)) { yield; haulG.set(key, dirtRoad(h[0], haulEnd(h))) }
    hauls[id] = haulG.get(key)
  }
  // the tip sites (TIPS): a dirt spur to a turning patch, and the pile beyond it, brown earth, or grey gravel while a
  // väglag's order is being driven (tips)
  const earthMat = standardMat({ color: 0x7a6448, roughness: 1, flatShading: true })
  const gravelMat = standardMat({ color: 0x9a9894, roughness: 1, flatShading: true })
  const piles = []
  for (const { 0: a, 1: b, paved } of Object.values(TIPS)) {
    yield
    const g = dirtRoad(a, tipEnd([a, b])), d = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]
    g.visible = true
    // the turning patch: a round of dirt where the spur ends (threePoint swings about 3 either side)
    // (in rings, laid over the ground like the spur)
    const e = tipEnd([a, b]), pc = [e[0] + u[0] * 2, e[1] + u[1] * 2], pg = new THREE.BufferGeometry()
    {
      const pos = [], idx = [], RINGS = 5, SEG = 28
      pos.push(pc[0], gndMax(pc[0], pc[1], .6) + .06, pc[1])
      for (let k = 1; k <= RINGS; k++) for (let j = 0; j < SEG; j++) {
        const t = j / SEG * Math.PI * 2, x = pc[0] + Math.cos(t) * 6 * k / RINGS, z = pc[1] + Math.sin(t) * 6 * k / RINGS
        pos.push(x, gndMax(x, z, .6) + .065, z)
      }
      for (let j = 0; j < SEG; j++) idx.push(0, 1 + (j + 1) % SEG, 1 + j)
      for (let k = 1; k < RINGS; k++) for (let j = 0; j < SEG; j++) {
        const a0 = 1 + (k - 1) * SEG + j, a1 = 1 + (k - 1) * SEG + (j + 1) % SEG, b0 = a0 + SEG, b1 = a1 + SEG
        idx.push(a0, a1, b0, a1, b1, b0)
      }
      pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pg.setIndex(idx); pg.computeVertexNormals()
      // (facing up whichever way round the triangles came out)
      if (pg.attributes.normal.getY(0) < 0) { const ix = pg.index.array; for (let t = 0; t < ix.length; t += 3) [ix[t + 1], ix[t + 2]] = [ix[t + 2], ix[t + 1]]; pg.computeVertexNormals() }
    }
    const patch = new THREE.Mesh(pg, dirtMat); patch.receiveShadow = true; g.add(patch)
    // the pile: a lumpy flattened mound and two smaller beside it
    const pile = new THREE.Group()
    for (const [ox, oz, r, h] of [[0, 0, 3, 1.7], [1.8, -1.6, 1.8, 1], [-1.9, 1.2, 1.6, .8]]) {
      const geo = new THREE.SphereGeometry(r, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2), pos = geo.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const k = 1 + .12 * Math.sin(pos.getX(i) * 2.1 + pos.getZ(i) * 1.7)
        pos.setXYZ(i, pos.getX(i) * k, pos.getY(i) * h / r * k, pos.getZ(i) * k)
      }
      geo.computeVertexNormals()
      const m = new THREE.Mesh(geo, earthMat); m.position.set(ox, 0, oz); m.castShadow = m.receiveShadow = true; pile.add(m)
    }
    // (in a yard, on its own paving: the pile alone: industry.js yardTips)
    if (paved) g.clear()
    pile.position.set(b[0], Math.min(...[[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].map(([x, z]) => L.height(b[0] + x, b[1] + z))) - .15, b[1]); pile.rotation.y = Math.atan2(u[0], u[1])
    g.add(pile)
    piles.push(pile)
  }
  // the spurs to the winter round's other stops (stopSpurs: [where it leaves the road, where the truck stands, its patch
  // (fleet.js pitPatch), if any]): the snow tip on the river bank, the snow piles, the gravel pits, each to a patch of
  // bare earth (sites.js stopSite draws what stands there)
  const snowRoads = []
  for (const [a, e, patch] of stopSpurs) { yield; const g = dirtRoad(a, e, patch); g.visible = true; snowRoads.push(g) }
  return {
    dirtRoad, piles, snowRoads,
    tips(grey) { for (const p of piles) p.traverse(m => { if (m.isMesh) m.material = grey ? gravelMat : earthMat }) },
    // (each shown while its project is being built: haulsShown; the airport's all gone once its terminal stands, AIR_DONE: its dirt roads and
    // its digs, the earthworks over)
    haulRoads(done, working) {
      for (const g of haulG.values()) g.visible = false
      for (const id of haulsShown(Object.keys(hauls), done, working)) hauls[id].visible = true
    },
  }
}

// ---------- Östbanan ----------
// the ballast's outline, and a rail's o out from the middle (at the scale the railway is drawn: rail.js RAIL_K)
const BALLAST = [[-5.9, -.9], [-4.3, 0], [4.3, 0], [5.9, -.9]].map(q => q.map(v => v * K))
const railAt = o => [[o - .13 * K, .2 * K], [o - .13 * K, .5 * K], [o + .13 * K, .5 * K], [o + .13 * K, .2 * K]]
export function buildRail(L, scene) { return finish(railSteps(L, scene)) }
// (the same a part at a time: slices.js)
export function* railSteps(L, scene) {
  const line = L.map.railLine ?? clipToBoard(sampleCurve(L.map.RAIL, 1.5), 0)
  const S = samplesOf(line, L.railY)
  const group = new THREE.Group()
  group.visible = false
  const parts = []
  yield
  const ballast = new THREE.Mesh(extrude(S, BALLAST, 8), clear(standardMat({ map: ballastTexture(), roughness: 1 })))
  ballast.receiveShadow = true
  parts.push(ballast)
  const steel = clear(standardMat({ color: 0x8a8f93, metalness: .8, roughness: .3 }))
  for (const t of [-TRACK, TRACK]) for (const o of [-.8 * K, .8 * K]) {
    const m = new THREE.Mesh(extrude(S, railAt(t + o)), steel)
    parts.push(m)
    yield
  }
  // a grassy shoulder down to the ground where the track runs a little above it (up to where it climbs onto a viaduct),
  // BW out from the middle (wider on an embankment: the map's, L.map.railBankW)
  const ground = (p, o) => L.height(p.x + p.rx * o, p.z + p.rz * o), BW = L.map.railBankW ?? 8.5
  const shoulder = new THREE.Mesh(extrude(S, [[-5.6 * K, -.6 * K], [-BW, 0], [BW, 0], [5.6 * K, -.6 * K]], 8,
    (p, o) => Math.abs(o) < 6 * K ? 0 : p.y - L.height(p.x, p.z) > 1.7 ? -.6 * K : Math.min(-.6 * K, ground(p, o) - .25 - p.y)), clear(standardMat({ color: 0x93ad62, roughness: 1 })))
  shoulder.receiveShadow = true
  // none beside a viaduct's deck, nor down in a cutting or the tunnel: there it is folded away to nothing
  {
    const P = shoulder.geometry.attributes.position, np = 4
    const off = S.map(p => p.y - L.height(p.x, p.z) > 1.4 || (L.tunnelAt && (() => { const t = L.tunnelAt(p.x, p.z); return !!t && t.d < 3 && L.tunnelDrop(t.s) > .3 })()))
    S.forEach((p, i) => {
      if (!off.slice(Math.max(0, i - 3), i + 4).some(Boolean)) return
      for (const [a, b] of [[1, 0], [2, 3]]) P.setXYZ(i * np + a, P.getX(i * np + b), P.getY(i * np + b), P.getZ(i * np + b))
    })
    P.needsUpdate = true
    shoulder.geometry.computeVertexNormals()
  }
  // (none where the ground itself is shaped to the line: railway.js)
  if (!L.map.railLine) parts.push(shoulder)
  parts.forEach(p => group.add(p))
  yield
  bridges(L, S, 5.2 * K, group)
  yield
  // sleepers
  const sl = []
  for (let k = 0; k < S.length; k++) for (const t of [-TRACK, TRACK]) {
    const p = S[k]
    sl.push({ x: p.x + p.rx * t, y: p.y + .02, z: p.z + p.rz * t, ry: -Math.atan2(p.rz, p.rx), sx: 2.6 * K, sy: .22 * K, sz: .55 * K })
  }
  const sleepers = instanced(box(1, 1, 1), clear(standardMat({ color: 0x5b4a3c, roughness: 1 })), sl, { shadow: false })
  group.add(sleepers)
  // catenary masts with cantilevers over both tracks: the arm WIRE_ARM over the track's base, its hangers down to the
  // contact wire (WIRE)
  const A = WIRE_ARM
  yield
  const mastGeo = merge([
    part(box(.4, A + .6, .4), 0x8d9396, { z: 6.4 }), part(box(.3, .3, 10.6), 0x8d9396, { y: A, z: 1.2 }),
    part(box(.18, A - WIRE + .1, .18), 0x5a5f62, { y: WIRE - .05, z: -2.4 }), part(box(.18, A - WIRE + .1, .18), 0x5a5f62, { y: WIRE - .05, z: 2.4 }),
  ]).scale(K, K, K)
  const masts = [], mastIdx = []
  // (nor one in a station's footbridge: a little further on)
  const over = L.tunnel ? Object.values(STATIONS).map(q => S.reduce((b, p) => Math.hypot(p.x - q.at[0], p.z - q.at[1]) < Math.hypot(b.x - q.at[0], b.z - q.at[1]) ? p : b).s + q.side * FOOTBRIDGE) : []
  for (let at = 6; at < S.length; at += 17) {
    let k = at
    while (k < S.length - 1 && over.some(s => Math.abs(S[k].s - s) < 2.5)) k++
    const p = S[k]
    // no mast on a road, under a bridge or in the way of one: the wires run on under the bridge on their own
    if ([-6.4, -3.2, 0, 3.2, 6.4].some(o => L.roadD(p.x + p.rx * o * K, p.z + p.rz * o * K) < 6)) continue
    // nor up on a viaduct, where its foot would hang beside the deck, nor down a cutting or in the tunnel
    if (p.y - L.height(p.x, p.z) > 1.4 || p.y < L.height(p.x, p.z) - 1.5) continue
    masts.push({ x: p.x, y: p.y - .6 * K, z: p.z, ry: -Math.atan2(-p.rx, p.rz) })
    mastIdx.push(k)
  }
  const mastMesh = instanced(mastGeo, MAT.vc, masts)
  group.add(mastMesh)
  const wires = []
  for (const t of [-TRACK, TRACK]) {
    yield
    // (down the cuttings to the tunnel's mouths, where they go into the headwall, and none in the tunnel)
    const vis = S.map(p => { const t = L.tunnelAt?.(p.x, p.z); return !(t && t.d < 2 && L.inTunnel(t.s)) }), pts = [], segK = []
    for (let k = 1; k < S.length; k++) if (vis[k - 1] || vis[k]) {
      for (const p of [S[k - 1], S[k]]) pts.push(new THREE.Vector3(p.x + p.rx * t, p.y + WIRE * K, p.z + p.rz * t))
      segK.push(k)
    }
    const g = new THREE.BufferGeometry().setFromPoints(pts)
    const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x2a2d2f }))
    l.userData.count = n => { let c = 0; while (c < segK.length && segK[c] <= n) c++; return c * 2 }
    group.add(l); wires.push(l)
  }
  // cut off at the map's edges as the roads are: the ballast's end closed
  for (const p of [S[0], S.at(-1)]) {
    const at = (o, y) => [p.x + p.rx * o, p.y + y, p.z + p.rz * o], Q = BALLAST.map(q => at(...q))
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap(k => Q[k]), 3)); g.computeVertexNormals()
    group.add(new THREE.Mesh(g, standardMat({ color: 0x8d857a, roughness: 1, side: THREE.DoubleSide })))
  }
  // the tunnels (L.tunnel): at each mouth a concrete headwall with two black holes,
  // between two short concrete walls that hold the slope over it (the ground is cut down to the line with sloping banks: railway.js). Once
  // Östbanan is built the terrain's shader leaves a hole between the walls (attachTerrain), and a floor closes it
  const tun = L.tunnel ? S.map(p => { const t = L.tunnelAt(p.x, p.z); return t && t.d < 2 ? t : null }) : []
  const cutting = k => !!tun[k] && !L.inTunnel(tun[k].s) && L.tunnelDrop(tun[k].s) > .02
  const CW = 4.4 // the walls' inner faces, out from the middle
  const runsK = runsOf(0, S.length, cutting).map(([a, b]) => [Math.max(0, a - 1), Math.min(S.length, b + 1)])
  const groundAt = (p, o) => L.height(p.x + p.rx * o, p.z + p.rz * o)
  for (const [a, b] of runsK) {
    const R = S.slice(a, b)
    // each wall: inner face from below the floor up to a little over the ground, and an outer face back down, closed at both ends
    for (const side of [-1, 1]) {
      const pos = [], idx = []
      R.forEach((p, i) => {
        // (the highest of it half way to the next points too: the ground is drawn straight between its own, a little over the slope's foot)
        const by = [p, ...[R[i - 1], R[i + 1]].filter(Boolean).map(q => ({ x: (p.x + q.x) / 2, z: (p.z + q.z) / 2, rx: p.rx, rz: p.rz }))]
        const top = Math.max(...by.flatMap(q => [CW, CW + .4, CW + .9].map(o => groundAt(q, side * o)))) + .3, bot = p.y - .9
        for (const [o, y] of [[CW, bot], [CW, top], [CW + .5, top], [CW + .5, bot]]) pos.push(p.x + p.rx * side * o, y, p.z + p.rz * side * o)
        if (i) for (let k = 0; k < 3; k++) { const q = (i - 1) * 4 + k, r = i * 4 + k; idx.push(q, r, q + 1, q + 1, r, r + 1) }
      })
      for (const q of [0, (R.length - 1) * 4]) idx.push(q, q + 1, q + 2, q, q + 2, q + 3)
      // (every corner its own, so that its edges stay sharp)
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(idx.flatMap(k => pos.slice(k * 3, k * 3 + 3)), 3)); g.computeVertexNormals()
      const m = new THREE.Mesh(g, standardMat({ color: 0xaaa69d, roughness: .85, side: THREE.DoubleSide }))
      m.castShadow = m.receiveShadow = true
      group.add(m)
    }
    // the floor between the walls, under the ballast
    const floor = new THREE.Mesh(extrude(R, [[-CW - .05, -.62], [CW + .05, -.62]]), standardMat({ color: 0x8f877a, roughness: 1, side: THREE.DoubleSide }))
    floor.receiveShadow = true
    group.add(floor)
  }
  if (L.tunnel) for (const [k, back] of runsOf(0, S.length, k => !!tun[k] && L.inTunnel(tun[k].s)).flatMap(([a, b]) => [[a, 1], [b - 1, -1]])) {
    const p = S[k], y0 = p.y - 1, H = Math.max(p.y + 7.6 * K, groundAt(p, 0), groundAt(p, CW + .5), groundAt(p, -CW - .5)) + .45 - y0
    const W = (CW + .5) * 2, hole = t => part(box(4.5 * K, 6.6 * K, .3), 0x161514, { x: t, y: 1 - .6 * K, z: back * .7 })
    const g = mesh(merge([part(box(W, H, 1.2), 0xa9a59c), part(box(W + .4, .35, 1.6), 0x8d8a82, { y: H }), hole(-TRACK), hole(TRACK)]))
    g.position.set(p.x, y0, p.z); g.rotation.y = Math.atan2(-p.rz, p.rx)
    group.add(g)
  }
  // the terrain: a hole over each cutting (oriented rectangles, a few per cutting so they follow its curve)
  let dig = null, dug = false
  const attachTerrain = terrain => {
    if (!L.tunnel) return
    const rects = []
    for (const [a, b] of runsK) {
      // on to the mouth's middle (runsK: one sample further each way): the headwall closes the end
      // (and at the end out in the open a little short of the walls', or the floor showed past them)
      const open = k => (k === a || k === b - 1) && !(tun[k] && L.inTunnel(tun[k].s)), between = (p, q) => ({ x: p.x + (q.x - p.x) * .6, z: p.z + (q.z - p.z) * .6 })
      for (let i = a; i < b - 1; i += 11) {
        const j = Math.min(b - 1, i + 12), A = open(i) ? between(S[i], S[i + 1]) : S[i], B = open(j) ? between(S[j], S[j - 1]) : S[j], l = Math.hypot(B.x - A.x, B.z - A.z)
        rects.push(new THREE.Vector4((A.x + B.x) / 2, (A.z + B.z) / 2, (B.x - A.x) / l, (B.z - A.z) / l), new THREE.Vector4(l / 2, CW + .05, 0, 0))
      }
    }
    const N = rects.length / 2, uCut = uniform(0).setGroup(renderGroup), uCutR = uniformArray(rects, 'vec4').setGroup(renderGroup)
    const m = terrain.material
    m.fx.cut = {
      key: 'cut' + N,
      discard() {
        If(uCut.greaterThan(0.5), () => {
          Loop(N, ({ i }) => {
            const a = uCutR.element(i.mul(2)), b = uCutR.element(i.mul(2).add(1))
            const d = positionWorld.xz.sub(a.xy)
            If(abs(dot(d, a.zw)).lessThan(b.x).and(abs(dot(d, vec2(a.w.negate(), a.z))).lessThan(b.y)), () => {
              Discard()
            })
          })
        })
      },
    }
    m.needsUpdate = true
    // where the line's ground goes down below the sea's level: a mask over it as wide as its banks are, drawn after everything solid
    // and before the water (and the ice in winter), keeps the sea sheet out of it (it writes depth only)
    const mask = new THREE.Group(), lowest = p => Math.min(...[0, CW, 5.6].map(o => groundAt(p, o)))
    for (const [a, b] of runsOf(0, S.length, k => !(tun[k] && L.inTunnel(tun[k].s)) && lowest(S[k]) < .2)) {
      const R = S.slice(Math.max(0, a - 1), Math.min(S.length, b + 1)), wet = (p, o) => !!L.isWater?.(p.x + p.rx * o, p.z + p.rz * o)
      // (as far out as it lies low, but not out over a brook or the sea)
      const wide = (p, sd) => { let o = 5; while (o < 30 && groundAt(p, sd * (o + 1)) < .2 && !wet(p, sd * (o + 1))) o++; return sd * (o + 1) }
      if (R.length < 2) continue
      const g = new THREE.BufferGeometry(), at = (p, o) => [p.x + p.rx * o, .12, p.z + p.rz * o]
      g.setAttribute('position', new THREE.Float32BufferAttribute(R.flatMap(p => [...at(p, wide(p, -1)), ...at(p, wide(p, 1))]), 3))
      g.setIndex(R.slice(1).flatMap((_, k) => [2 * k, 2 * k + 1, 2 * k + 2, 2 * k + 1, 2 * k + 3, 2 * k + 2]))
      const mm = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }))
      mm.renderOrder = .9
      mask.add(mm)
    }
    terrain.parent.add(mask)
    dig = on => { if (on === dug) return; dug = on; uCut.value = on ? 1 : 0 }
    dig(progress >= 1)
  }
  // survey stakes before it is built
  const stakes = []
  for (let k = 0; k < S.length; k += 12) { const p = S[k]; stakes.push({ x: p.x, y: L.height(p.x, p.z), z: p.z }) }
  const stakeMesh = instanced(merge([part(box(.4, 2.6, .4), 0xf4f1ea), part(box(.45, .6, .45), 0xd63f2e, { y: 2.2 })]), MAT.vc, stakes, { shadow: false })
  stakeMesh.visible = false
  scene.add(stakeMesh)
  scene.add(group)

  const path = new Path(line, L.railY)
  // (a car leaves the map once its middle is this far in from an end: vehicles.js)
  const portalS = S[0].s + 7 + PITCH * K / 2
  let progress = 0
  const setProgress = p => {
    progress = p
    const n = Math.floor(p * (S.length - 1))
    for (const m of parts) {
      const c = n * m.geometry.userData.perSample
      m.geometry.setDrawRange(0, c)
      m.visible = c > 0
    }
    sleepers.count = Math.min(sl.length, n * 2)
    sleepers.visible = sleepers.count > 0
    mastMesh.count = mastIdx.filter(k => k <= n).length
    mastMesh.visible = mastMesh.count > 0
    for (const w of wires) {
      const c = w.userData.count(n)
      w.geometry.setDrawRange(0, c)
      w.visible = c > 0
    }
    group.children.forEach(c => { if (!parts.includes(c) && c !== sleepers && c !== mastMesh && !wires.includes(c)) c.visible = p >= 1 })
  }
  return {
    path, portalS, S,
    plan(on) { stakeMesh.visible = on && progress === 0 },
    show(p) { group.visible = p > 0; setProgress(p); if (p > 0) stakeMesh.visible = false; dig?.(p >= 1) },
    attachTerrain,
    frontAt(p) { return S[Math.floor(p * (S.length - 1))] },
  }
}

// ---------- an old single track (Lovisa's freight line to Lahti and the harbour): no wires, always there ----------
export function buildTrack(L, scene, line) {
  const S = samplesOf(line, L.railY)
  const group = new THREE.Group()
  const ballast = new THREE.Mesh(extrude(S, [[-3.2, -.6], [-2.2, 0], [2.2, 0], [3.2, -.6]].map(q => q.map(v => v * K)), 8), clear(standardMat({ map: ballastTexture(), roughness: 1, color: 0xb8ac98 })))
  ballast.receiveShadow = true
  group.add(ballast)
  const steel = clear(standardMat({ color: 0x7a6f66, metalness: .6, roughness: .5 }))
  for (const o of [-.8 * K, .8 * K]) group.add(new THREE.Mesh(extrude(S, railAt(o)), steel))
  bridges(L, S, 3 * K, group)
  const sl = S.map(p => ({ x: p.x, y: p.y + .02, z: p.z, ry: -Math.atan2(p.rz, p.rx), sx: 2.6 * K, sy: .22 * K, sz: .55 * K }))
  group.add(instanced(box(1, 1, 1), clear(standardMat({ color: 0x4f4034, roughness: 1 })), sl, { shadow: false }))
  scene.add(group)
  return { path: new Path(line, L.railY), group }
}
