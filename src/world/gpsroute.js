// The way the GPS in the player's car shows (drawn by story/gps.js): along the roads from wherever the car is to where the
// player is going, by the same planner as the trucks' (ways.js), so on the big roads where there are any. No DOM, no
// three.js (tests/gps.test.js).
import { nearOn, pointOn } from './ways.js'

const { hypot, atan2, cos, sin, abs, PI } = Math
// ON: so near its line, the car is on the way; LOST: so far from it the player is off to see the world, and there is no GPS until
// the car is within BACK of it again; THERE: so near the place, one has arrived, and no way is shown until one is LEFT from it;
// THINK: how often a way is looked for where there was none (s)
export const ON = 11, LOST = 110, BACK = 70, THERE = 32, LEFT = 120, THINK = .5
// what a unit of motorway counts for against one of road, where a way off it is chosen
const FAST = .6

// a street's own points from s0 to s1, backwards if s1 is the lesser
export function stretch(r, s0, s1) {
  const a = Math.min(s0, s1), b = Math.max(s0, s1), out = [pointOn(r, a)]
  for (let i = 0; i < r.line.length; i++) if (r.s[i] > a + .01 && r.s[i] < b - .01) out.push([r.line[i][0], r.line[i][1]])
  out.push(pointOn(r, b))
  return s1 < s0 ? out.reverse() : out
}
// round a roundabout from p to q, as one drives on the right: against the clock seen from above (z is south)
export function round({ at: [x, z], ro, ri }, p, q) {
  const r = (ro + ri) / 2, from = atan2(p[1] - z, p[0] - x)
  let span = (from - atan2(q[1] - z, q[0] - x)) % (2 * PI); if (span < 0) span += 2 * PI
  const n = Math.max(2, Math.ceil(span * 4))
  return Array.from({ length: n + 1 }, (_, i) => [x + cos(from - span * i / n) * r, z + sin(from - span * i / n) * r])
}

// a street's points from where it leaves a roundabout (ring: its graph node): one that runs on through it starts at its middle
function outside(node, pts) {
  if (!node) return pts
  const { at: [x, z], ro } = node.ring, k = pts.findIndex(p => hypot(p[0] - x, p[1] - z) >= ro)
  if (k < 1) return pts
  const a = pts[k - 1], b = pts[k], da = hypot(a[0] - x, a[1] - z), db = hypot(b[0] - x, b[1] - z), u = (ro - da) / (db - da || 1)
  return [[a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], ...pts.slice(k)]
}

// ways: ways.js planner; motorway: motorway.js motorwayOf. Returns { step(dt, car, to), plan(car, to) }
export function createGuide({ ways, motorway = { lines: [], ramps: [] } }) {
  const roads = new Map(ways.roads.map(r => [r.id, r])), ramps = motorway.ramps.map(r => ({ r, line: r.pts, s: measure(r.pts) }))
  const line = legs => {
    const parts = legs.map((l, i) => l.hop ? hop(l.hop) : l.ring ? null : outside(legs[i + 1]?.ring, outside(legs[i - 1]?.ring, stretch(roads.get(l.id), l.s0, l.s1)).reverse()).reverse())
    legs.forEach((l, i) => { if (l.ring) parts[i] = parts[i - 1] && parts[i + 1] ? round(l.ring.ring, parts[i - 1].at(-1), parts[i + 1][0]) : [] })
    return parts.flat()
  }
  const hop = ({ a, b, M, s0, s1 }) => [...(a.foot ? a.pts : []), ...stretch(M, s0, s1), ...(b.foot ? b.pts : [])]
  // on from s along the motorway, the way dir goes: by the exit that makes the whole way shortest
  function off(M, s, dir, b) {
    let best = null, least = Infinity
    for (const r of motorway.ramps) {
      if (r.on || r.M !== M || r.dir !== dir || (r.m - s) * dir < 0) continue
      const legs = ways.way(r.foot, b)
      if (!legs) continue
      const pts = [...stretch(M, s, r.m), ...r.pts, ...line(legs)], cost = measure(pts).at(-1) - (1 - FAST) * abs(r.m - s)
      if (cost < least) { least = cost; best = pts }
    }
    return best
  }
  // the road the car is on or nearest to: { d, p, way(b) → the points on from there }
  function start({ x, z, h }) {
    const street = ways.snap(x, z), fx = cos(h), fz = -sin(h)
    let here = street && { d: street.d, p: street.p, way: b => { const legs = ways.way(street, b); return legs && [street.p, ...line(legs)] } }
    // (on the motorway or a ramp only when going along it: streets cross over and under it)
    const along = (r, s) => { const a = pointOn(r, Math.max(0, s - 2)), b = pointOn(r, s + 2), l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return ((b[0] - a[0]) * fx + (b[1] - a[1]) * fz) / l }
    for (const { r, line: L, s } of ramps) {
      const R = { line: L, s, len: s.at(-1) }, q = nearOn(R, x, z)
      if (q.d > 6 || q.d > (here?.d ?? Infinity) || along(R, q.s) < .5) continue
      here = { d: q.d, p: q.p, way: b => { const rest = stretch(R, q.s, R.len), legs = r.on ? null : ways.way(r.foot, b), on = r.on ? off(r.M, r.m, r.dir, b) : legs && line(legs); return on && [...rest, ...on] } }
    }
    for (const M of motorway.lines) {
      const q = nearOn(M, x, z), k = along(M, q.s)
      if (q.d > ON || abs(k) < .7 || (here && here.d < 2)) continue
      here = { d: q.d, p: q.p, way: b => off(M, q.s, Math.sign(k), b) }
    }
    return here
  }
  // the whole way from the car: { pts, s: how far along it each point is, to } or null where there is none
  function plan(car, to) {
    const a = start(car), b = goal?.x === to.x && goal.z === to.z ? goal.on ??= ways.snap(to.x, to.z) : ways.snap(to.x, to.z), pts = b && a?.way(b)
    return pts?.length > 1 ? wayOf(pts, to) : null
  }
  let now = null, goal = null, there = false, lost = false, think = 0, seenX = NaN, seenZ = NaN
  const view = { pts: null, s: null, from: 0, at: [0, 0], off: false, lost: false }
  return {
    plan,
    // dt seconds on, the car { x, z, h } on its way to { x, z } (null: nowhere). The way is worked out once for each goal and stays,
    // whatever the car does. Returns { pts: the way or null for none to show, s, from: how far along it the car is, at: that spot
    // on the road, off: the car isn't on the road there, lost: so far off that no GPS is to be seen }
    step(dt, car, to) {
      think -= dt
      view.pts = null; view.lost = false
      if (!to) return view
      const find = () => { think = THINK; seenX = car.x; seenZ = car.z; now = plan(car, to) }
      if (goal?.x !== to.x || goal.z !== to.z) { goal = { x: to.x, z: to.z }; there = lost = false; find() }
      there = hypot(to.x - car.x, to.z - car.z) < (there ? LEFT : THERE)
      if (there) return view
      // (one standing still has been looked at already)
      if (!now && think <= 0 && hypot(car.x - seenX, car.z - seenZ) > 2) find()
      if (!now) return view
      const q = nearOn(now, car.x, car.z)
      view.lost = lost = q.d > (lost ? BACK : LOST)
      view.pts = now.pts; view.s = now.s; view.from = q.s; view.at = q.p; view.off = q.d > ON
      return view
    },
  }
}

const measure = P => { const s = [0]; for (let i = 1; i < P.length; i++) s.push(s[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return s }
// (points on top of each other left out)
function wayOf(all, to) {
  const pts = all.filter((p, i) => !i || hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > .05), s = measure(pts)
  return { pts, line: pts, s, len: s.at(-1), to }
}
