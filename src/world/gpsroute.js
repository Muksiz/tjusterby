// The way the GPS in the player's car shows (drawn by story/gps.js): along the roads from wherever the car is to where the
// player is going, by the same planner as the trucks' (ways.js), so on the big roads where there are any. No DOM, no
// three.js (tests/gps.test.js).
import { nearOn, pointOn } from './ways.js'

const { hypot, atan2, cos, sin, abs, PI } = Math
// ON: so near its line, the car is on the way; NEW: so far from it the nearest road spot must be before the way is worked
// out again (so that the line doesn't jump about while the car is off in the fields beside it); THINK: how often a car off
// the way is looked at (s); THERE: so near, there is nothing left to show
export const ON = 11, NEW = 30, THINK = .5, THERE = 22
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

// ways: ways.js planner; motorway: motorway.js motorwayOf. Returns { step(dt, car, to), plan(car, to) }
export function createGuide({ ways, motorway = { lines: [], ramps: [] } }) {
  const roads = new Map(ways.roads.map(r => [r.id, r])), ramps = motorway.ramps.map(r => ({ r, line: r.pts, s: measure(r.pts) }))
  const line = legs => {
    const parts = legs.map(l => l.hop ? hop(l.hop) : l.ring ? null : stretch(roads.get(l.id), l.s0, l.s1))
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
  function plan(car, to, a = start(car)) {
    const b = goal?.x === to.x && goal.z === to.z ? goal.on ??= ways.snap(to.x, to.z) : ways.snap(to.x, to.z), pts = b && a?.way(b)
    return pts?.length > 1 ? wayOf(pts, to) : null
  }
  let now = null, goal = null, think = 0, seenX = NaN, seenZ = NaN
  const view = { pts: null, s: null, from: 0, at: [0, 0], off: false }
  return {
    plan,
    // dt seconds on, the car { x, z, h } on its way to { x, z }. Returns what is left of the way: { pts, s, from: how far along
    // it the car is, at: that spot on the road, off: the car isn't on the road there }, or null: nothing to show
    step(dt, car, to) {
      think -= dt
      if (!to || hypot(to.x - car.x, to.z - car.z) < THERE) { goal = now = null; return null }
      const other = !goal || goal.x !== to.x || goal.z !== to.z
      if (other) { goal = { x: to.x, z: to.z }; now = plan(car, to); think = THINK; seenX = car.x; seenZ = car.z }
      let q = now && nearOn(now, car.x, car.z)
      // (one standing still off the way has been looked at already)
      if (!(q?.d <= ON) && think <= 0 && !(hypot(car.x - seenX, car.z - seenZ) < 2)) {
        think = THINK; seenX = car.x; seenZ = car.z
        const a = start(car)
        if (a && (!now || nearOn(now, ...a.p).d > NEW || a.d < ON)) { const next = plan(car, to, a); if (next) { now = next; q = nearOn(now, car.x, car.z) } }
      }
      if (!now) return null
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
