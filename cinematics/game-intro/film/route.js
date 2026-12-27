// The intro film's drive (cinematics/game-intro/film/): the 745's way from Hindhår along Kungsvägen, right onto
// Tjusterbyvägen, right onto Storkärrsvägen and into the farm's drive (world/homestead.js), as one smoothed line on the
// map's road network; how fast it goes along it (slower through the turns, to a stop on the drive), in which gear, and
// when it shifts. No DOM, no three.js: tests/film.test.js drives it on the real map.
import { HOMESTEAD } from '../../../src/world/homestead.js'
import { MAP_SIGNS } from '../../../src/world/data.js'

// the legs: each street, from where on it to where (map units, [x, z]); each leg starts where the one before ends
export const LEGS = [
  { street: 'Kungsvägen', from: [503, 247], to: [958, 413] },
  // (the turn onto it a sharp one, back the way it came: cut through the middle of the junction, and taken faster than
  // the tyres hold, the tail out: slipAt)
  { street: 'Tjusterbyvägen', from: [958, 413], to: [941, 529], turn: { back: 15, on: 13, via: [[946.9, 410.4], [950, 418.2]], grip: 6.5, slide: { from: -5, kick: 0, lead: 4, even: 13, take: 18, flick: .1, hold: .42, on: 19, done: 34 } } },
  // (and the turn onto it tight round the inside corner, close to its kerb)
  { street: 'Storkärrsvägen', from: [941, 529], to: [886.5, 534.5], turn: { back: 14, on: 15, via: [[936.6, 518.5], [937, 522], [936.4, 524.9], [934.6, 527], [932.8, 528.8], [929.5, 529.5]] } },
  // (the drive in to the farm, lots.js: it stops on it, short of the lot)
  { street: 'Storkärrs gård', from: [886.5, 534.5], to: [HOMESTEAD.drive.end[0] + 1.6, HOMESTEAD.drive.end[1] - 4.6] },
]
// how far apart the line's points are, and how wide the corners are rounded
const STEP = .5, ROUND = 2.5
// speeds (units a second): on a road, on the gravel, through a corner (by its curvature), and how hard it speeds up and
// slows down
export const SPEED = { road: 14, gravel: 7.5, grip: 2.2, accel: 2.1, brake: 3.2 }
// each gear's speed (units a second) at the engine's top revs: the revs are the road speed times the gear's ratio, so
// they climb in each gear and fall at each upshift. The engine's revolutions (a minute) at idle and at the top, where
// it shifts up and down (a lazy old diesel's: early), and how long a shift takes, the clutch down
export const GEARS = [5, 9.5, 14.5, 22]
export const RPM = { idle: 750, top: 3900, limit: 4300, up: 2600, down: 1100, shift: .45 }

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

// the street's segments as a graph, and the way along them from the point nearest `from` to the point nearest `to`:
// [[x, z, y], …] (the segments' points, the road's surface height), or null when the street has no such way
export function streetPath(N, street, from, to) {
  const segs = Object.values(N.segs).filter(s => s.street === street)
  if (!segs.length) return null
  const near = p => {
    let best = null
    for (const s of segs) s.pts.forEach((q, i) => { const d = dist(q, p); if (!best || d < best.d) best = { s, i, d } })
    return best
  }
  const A = near(from), B = near(to)
  if (A.s === B.s) return A.i <= B.i ? A.s.pts.slice(A.i, B.i + 1) : A.s.pts.slice(B.i, A.i + 1).reverse()
  // (Dijkstra over the street's nodes, from both ends of A's segment, to either end of B's)
  const len = s => s.pts.slice(1).reduce((t, p, i) => t + dist(p, s.pts[i]), 0)
  const part = (s, i, toEnd) => toEnd ? s.pts.slice(i) : s.pts.slice(0, i + 1).reverse()
  const dists = new Map(), prev = new Map(), open = []
  for (const end of [A.s.a, A.s.b]) {
    const way = part(A.s, A.i, end === A.s.b), d = way.slice(1).reduce((t, p, i) => t + dist(p, way[i]), 0)
    if (!dists.has(end) || d < dists.get(end)) { dists.set(end, d); prev.set(end, { way }); open.push(end) }
  }
  while (open.length) {
    open.sort((a, b) => dists.get(a) - dists.get(b))
    const n = open.shift()
    for (const s of segs) {
      if (s === A.s || (s.a !== n && s.b !== n)) continue
      const m = s.a === n ? s.b : s.a, d = dists.get(n) + len(s)
      if (!dists.has(m) || d < dists.get(m)) { dists.set(m, d); prev.set(m, { from: n, s }); if (!open.includes(m)) open.push(m) }
    }
  }
  let best = null
  for (const end of [B.s.a, B.s.b]) {
    if (!dists.has(end)) continue
    const tail = end === B.s.a ? B.s.pts.slice(0, B.i + 1) : B.s.pts.slice(B.i).reverse(), d = dists.get(end) + tail.slice(1).reduce((t, p, i) => t + dist(p, tail[i]), 0)
    if (!best || d < best.d) best = { end, tail, d }
  }
  if (!best) return null
  // (walked back from B's end to A)
  const pieces = [best.tail]
  for (let n = best.end; ;) {
    const p = prev.get(n)
    if (p.way) { pieces.push(p.way); break }
    pieces.push(p.s.b === n ? p.s.pts : [...p.s.pts].reverse())
    n = p.from
  }
  const out = []
  for (const piece of pieces.reverse()) for (const q of piece) if (!out.length || dist(out[out.length - 1], q) > .05) out.push(q)
  return out
}

// A leg's `turn`: the corner onto it cut, as a driver takes a sharp one, across the middle of the junction rather
// than round the roads' middle lines: the last `back` units of the leg before and the first `on` of this one left out,
// and in their place a smooth line from the one to the other through the points `via` ([[x, z], …]), leaving and
// joining the roads along their headings (each piece's pull `pull` times its length: more, rounder)
function cutTurn(raw, p, { back, on, via = [], pull = 1 }) {
  const trim = (pts, l) => {
    let d = 0, i = pts.length - 1
    while (i > 1 && d < l) { d += dist(pts[i], pts[i - 1]); i-- }
    return pts.slice(0, i + 1)
  }
  const A = trim(raw, back), B = trim([...p].reverse(), on).reverse()
  const a = A[A.length - 1], a0 = A[Math.max(0, A.length - 4)], b = B[0], b1 = B[Math.min(B.length - 1, 3)]
  const unit = (u, v) => { const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [(v[0] - u[0]) / l, (v[1] - u[1]) / l] }
  // (the points the line goes through, each with its heading)
  const K = [a, ...via, b], H = K.map((q, i) => i === 0 ? unit(a0, a) : i === K.length - 1 ? unit(b, b1) : unit(K[i - 1], K[i + 1]))
  const ya = a[2], yb = b[2] ?? 0, total = K.slice(1).reduce((t, q, i) => t + dist(q, K[i]), 0)
  const mid = []
  let run = 0
  for (let i = 0; i < K.length - 1; i++) {
    const P0 = K[i], P1 = K[i + 1], l = dist(P0, P1), m = pull * l, n = Math.max(4, Math.ceil(l * 3))
    for (let k = i ? 0 : 1; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t, h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2
      const x = h00 * P0[0] + h10 * H[i][0] * m + h01 * P1[0] + h11 * H[i + 1][0] * m
      const z = h00 * P0[1] + h10 * H[i][1] * m + h01 * P1[1] + h11 * H[i + 1][1] * m
      mid.push([x, z, ya + (yb - ya) * (run + t * l) / total, a[3]])
    }
    run += l
  }
  raw.length = 0
  raw.push(...A)
  return { pts: [...mid, ...B], from: [a[0], a[1]], to: [b[0], b[1]] }
}

// the whole drive: LEGS joined (a sharp corner cut: cutTurn), resampled every STEP and its corners rounded (a moving
// average over ROUND each way, the ends kept). Returns { pts: [{ x, y, z, s, hx, hz, curve, gravel }], len, cuts } or
// null if a leg is missing (cuts: [{ from: [x, z], back }], where each cut corner leaves the road and how far short of
// the junction)
export function filmRoute(N, legs = LEGS) {
  const raw = [], cuts = []
  for (const leg of legs) {
    let p = streetPath(N, leg.street, leg.from, leg.to)
    if (!p) return null
    const gravel = Object.values(N.segs).some(s => s.street === leg.street && s.type === 'grus')
    p = p.map(q => [q[0], q[1], q[2] ?? 0, gravel])
    // (where each cut corner leaves the road, and how far short of the junction that is)
    if (leg.turn && raw.length) { const c = cutTurn(raw, p, leg.turn); p = c.pts; cuts.push({ from: c.from, to: c.to, back: leg.turn.back, grip: leg.turn.grip, slide: leg.turn.slide }) }
    for (const q of p) if (!raw.length || dist(raw[raw.length - 1], q) > .05) raw.push([q[0], q[1], q[2] ?? 0, q[3] ?? gravel])
  }
  // resampled every STEP
  const even = [raw[0]]
  let carry = 0
  for (let i = 1; i < raw.length; i++) {
    const a = raw[i - 1], b = raw[i], l = dist(a, b)
    for (let u = STEP - carry; u <= l; u += STEP) { const t = u / l; even.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, b[3]]) }
    carry = (carry + l) % STEP
  }
  // the corners rounded
  const k = Math.round(ROUND / STEP), n = even.length
  const sm = even.map((p, i) => {
    const w = Math.min(k, i, n - 1 - i)
    if (!w) return p
    let x = 0, z = 0, y = 0
    for (let j = i - w; j <= i + w; j++) { x += even[j][0]; z += even[j][1]; y += even[j][2] }
    return [x / (2 * w + 1), z / (2 * w + 1), y / (2 * w + 1), p[3]]
  })
  let s = 0
  const pts = sm.map((p, i) => {
    if (i) s += dist(p, sm[i - 1])
    const a = sm[Math.max(0, i - 2)], b = sm[Math.min(n - 1, i + 2)], l = dist(a, b) || 1
    return { x: p[0], z: p[1], y: p[2], s, hx: (b[0] - a[0]) / l, hz: (b[1] - a[1]) / l, gravel: p[3], curve: 0 }
  })
  // curvature: the turn of the heading over about 4 units
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 4)], b = pts[Math.min(n - 1, i + 4)], ds = (b.s - a.s) || 1
    pts[i].curve = Math.abs(Math.atan2(a.hx * b.hz - a.hz * b.hx, a.hx * b.hx + a.hz * b.hz)) / ds
  }
  // (where along the route each cut corner is, and the grip it is taken with, the bends next to it too)
  for (const c of cuts) {
    c.s0 = sNear({ pts }, c.from); c.s1 = sNear({ pts }, c.to)
    if (c.grip) for (const p of pts) if (p.s > c.s0 - 34 && p.s < c.s1 + 30) p.grip = c.grip
  }
  return { pts, len: s, cuts }
}

// How far the car's tail is out at arc length s, in the corners taken with a `slide`: { slip, hang, loose }. slip: the angle
// (radians) the car points further round than the way it is going, positive with its nose to the right. From a little
// before the clutch kick (slideAt: where it begins to show) the car points where the road goes `lead` units further on, that evened out over `even` units each way:
// so it starts coming round gently before the corner, fastest in the middle of it, and slows into the new direction, one
// smooth swing; it hangs on by `hold` out of the corner, the car already going straight, and comes in over the `on` units
// after it; then a small `flick` the other way as it catches, and straight again. hang (0–1): how far that has taken
// over from the rear axle just trailing the front one. loose (0–1): how far the rear wheels have let go and spin
export function slipAt(R, s) {
  const ease = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * u * (u * (6 * u - 15) + 10) }
  for (const c of R.cuts ?? []) if (c.slide) {
    const { from, lead, even, flick, take, hold, on, done } = c.slide, a = c.s0 + from, x = s - c.s1
    if (s <= a || x >= done) continue
    const p = routeAt(R, s), i = routeAt(R, c.s0), o = routeAt(R, c.s1), side = Math.sign(i.hx * o.hz - i.hz * o.hx) || 1
    // (the headings ahead against the one here, averaged under a bell)
    let t = 0, w = 0
    for (let k = -8; k <= 8; k++) {
      const g = Math.exp(-((k / 4) ** 2)), r = routeAt(R, s + lead + even * k / 8)
      t += g * Math.atan2(p.hx * r.hz - p.hz * r.hx, p.hx * r.hx + p.hz * r.hz); w += g
    }
    const hang = ease(a, a + take, s) * (1 - ease(on * .6, done, x))
    return { slip: hang * t / w + side * (hold * ease(-8, 7, x) * (1 - ease(6, on, x)) - flick * ease(on * .6, on * 1.15, x) * (1 - ease(on * 1.15, done, x))), hang, loose: ease(a, a + take * .8, s) * (1 - ease(on * .4, on * .68, x)) }
  }
  return { slip: 0, hang: 0, loose: 0 }
}

// Where, on the way out of the slide, the spinning rear wheels run the engine up against its limiter, as arc lengths:
// { from (the revs start climbing), at (they hit it), to (the tyres grip and pull them down) }. null without a slide
export function limiterAt(R) {
  const c = R.cuts?.find(c => c.slide)
  return c ? { from: c.s1 - 7, at: c.s1, to: c.s1 + 8 } : null
}

// Where the slide is started, as an arc length: the clutch, down with the revs up, dropped. null without a slide
export function slideAt(R) {
  const c = R.cuts?.find(c => c.slide)
  return c ? c.s0 + c.slide.kick : null
}

// where on the route at arc length s: { x, y, z, hx, hz, grade, gravel } (grade: the rise a unit along)
export function routeAt(R, s) {
  const P = R.pts, n = P.length
  s = Math.max(0, Math.min(R.len, s))
  let lo = 0, hi = n - 1
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P[m].s <= s) lo = m; else hi = m }
  const a = P[lo], b = P[hi], t = b.s > a.s ? (s - a.s) / (b.s - a.s) : 0, lerp = (u, v) => u + (v - u) * t
  const hx = lerp(a.hx, b.hx), hz = lerp(a.hz, b.hz), l = Math.hypot(hx, hz) || 1
  return { x: lerp(a.x, b.x), y: lerp(a.y, b.y), z: lerp(a.z, b.z), hx: hx / l, hz: hz / l, grade: b.s > a.s ? (b.y - a.y) / (b.s - a.s) : 0, gravel: a.gravel }
}

// the arc length on R nearest the point [x, z]
export function sNear(R, p) {
  let best = 0, bd = Infinity
  for (const q of R.pts) { const d = Math.hypot(q.x - p[0], q.z - p[1]); if (d < bd) { bd = d; best = q.s } }
  return best
}

// How the car goes along R, sampled every dt seconds from a standing start: the fastest it can within the speed limits
// (SPEED: on the road or the gravel, through corners by their curvature, from rest at the start, to rest at the end),
// speeding up and slowing down no harder than SPEED says. Returns { t: [...], s: [...], v: [...], dur, at(t) }:
// at(t) is { s, v } at time t (clamped)
export function drive(R, dt = 1 / 30) {
  const P = R.pts, n = P.length, cap = P.map(p => Math.min(p.gravel ? SPEED.gravel : SPEED.road, Math.sqrt((p.grip ?? SPEED.grip) / Math.max(1e-4, p.curve))))
  cap[0] = 0; cap[n - 1] = 0
  // (backwards: no faster than it can still slow down from in time for what is ahead)
  for (let i = n - 2; i >= 0; i--) cap[i] = Math.min(cap[i], Math.sqrt(cap[i + 1] ** 2 + 2 * SPEED.brake * (P[i + 1].s - P[i].s)))
  // (forwards: no faster than it can have got up to)
  const v = cap.slice()
  for (let i = 1; i < n; i++) v[i] = Math.min(cap[i], Math.sqrt(v[i - 1] ** 2 + 2 * SPEED.accel * (P[i].s - P[i - 1].s)))
  // the time at each point (v = 0 at the start: a small creep so it moves off)
  const T = [0]
  for (let i = 1; i < n; i++) T.push(T[i - 1] + (P[i].s - P[i - 1].s) / Math.max(.4, (v[i] + v[i - 1]) / 2))
  const ts = [], ss = [], vs = []
  for (let t = 0, i = 0; t <= T[n - 1]; t += dt) {
    while (i < n - 2 && T[i + 1] < t) i++
    const u = Math.min(1, (t - T[i]) / ((T[i + 1] - T[i]) || 1))
    ts.push(t); ss.push(P[i].s + (P[i + 1].s - P[i].s) * u); vs.push(v[i] + (v[i + 1] - v[i]) * u)
  }
  const dur = T[n - 1]
  const at = t => {
    const k = Math.max(0, Math.min(ts.length - 1, t / dt)), i = Math.floor(k), j = Math.min(ts.length - 1, i + 1), u = k - i
    return { s: ss[i] + (ss[j] - ss[i]) * u, v: vs[i] + (vs[j] - vs[i]) * u }
  }
  return { t: ts, s: ss, v: vs, dur, at }
}

// The gearbox over a drive D: the gear at each sample (up once the revs pass RPM.up, down once they fall under
// RPM.down), the shifts' times ([{ t, from, to }]), and the engine's revolutions at time t (rpm(t)): the road speed
// through the gear's ratio, never under idle; through a shift the revs fall (or rise) from the old gear's to the new's
const revs = (v, g) => Math.max(RPM.idle, v / GEARS[g] * RPM.top)
export function gearbox(D) {
  const gear = [], shifts = []
  let g = 0
  for (let i = 0; i < D.t.length; i++) {
    const v = D.v[i]
    if (g < GEARS.length - 1 && revs(v, g) > RPM.up) { shifts.push({ t: D.t[i], from: g + 1, to: g + 2 }); g++ }
    else if (g > 0 && revs(v, g) < RPM.down && revs(v, g - 1) < RPM.up * .95) { shifts.push({ t: D.t[i], from: g + 1, to: g }); g-- }
    gear.push(g)
  }
  const dt = D.t[1] - D.t[0] || 1 / 30
  const gearAt = t => gear[Math.max(0, Math.min(gear.length - 1, Math.round(t / dt)))]
  const rpm = t => {
    const { v } = D.at(t), r = revs(v, gearAt(t))
    for (const s of shifts) if (t >= s.t && t < s.t + RPM.shift) {
      const u = (t - s.t) / RPM.shift, from = revs(v, s.from - 1)
      // (the clutch down: the revs drop a little past where they are going, then pick up in the new gear)
      return from + (r - from) * Math.min(1, u * 1.6) - 180 * Math.sin(Math.PI * u)
    }
    return r
  }
  return { gear, shifts, gearAt, rpm }
}

// the time (on drive D) when the car is at arc length s
export function timeAt(D, s) {
  let lo = 0, hi = D.s.length - 1
  if (s <= D.s[0]) return 0
  if (s >= D.s[hi]) return D.t[hi]
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (D.s[m] <= s) lo = m; else hi = m }
  return D.t[lo] + (D.t[hi] - D.t[lo]) * (s - D.s[lo]) / ((D.s[hi] - D.s[lo]) || 1)
}

// a point beside the route at arc length s: `back` along it (ahead of s if positive), `side` to the left of it, `up`
// over the road: [x, y, z]
export function beside(R, s, back = 0, side = 0, up = 0) {
  const p = routeAt(R, s)
  return [p.x + p.hx * back + p.hz * side, p.y + up, p.z + p.hz * back - p.hx * side]
}

// Tjusterby's sign by the turn (data.js MAP_SIGNS), and the turn's shot: the camera on the far verge of Kungsvägen,
// SIGN_CAM short of the junction and SIGN_SIDE out to the side away from the sign, a little up; the sign held in frame
// while the car comes past and turns, and LINGER seconds more on it once the car has gone
export const TJ_SIGN = MAP_SIGNS.find(s => s[0].startsWith('Tjusterby'))
const SIGN_CAM = 20, SIGN_SIDE = 4.5, LINGER = 2.1
function signShot(R, D, sJ) {
  // (where the camera stands: SIGN_CAM short of the junction, measured on the road, before the corner was cut)
  const c = R.cuts?.[0], sCam = c ? sNear(R, c.from) - (SIGN_CAM - c.back) : sJ - SIGN_CAM
  const [, x, z] = TJ_SIGN, p = routeAt(R, sCam)
  // (the side of the road away from the sign)
  const sx = x - p.x, sz = z - p.z, side = (p.hz * sx - p.hx * sz) > 0 ? -1 : 1
  const cam = beside(R, sCam, 0, side * SIGN_SIDE, 1.4)
  const t0 = timeAt(D, sCam - 26), gone = timeAt(D, sJ + 20)
  return { name: 'turn1', time: [t0, gone + LINGER], cam, sign: { x, z, up: 1.7, gone: gone - t0 } }
}

// where along the drive the first shot's camera stands
const HINDHAR_CAM = 212
// a still camera's point to look at: on the road at s, `up` over it ({ x, z, up }, the height over the ground there)
const lookAt = (R, s, up) => { const p = routeAt(R, s); return { x: p.x, z: p.z, up } }

// the breakdown: this far short of where it stops, the engine goes (the bang, the smoke), and it rolls to a stop
export const BREAK_SHORT = 5.5
// how long the film holds on the car after it has stopped, smoking, before it cuts to the game
export const HOLD = 3

// The shots, in order, each a stretch of the drive D shown without a cut ([from, to] in the drive's time) and its
// camera: fixed (cam: [x, y, z], looking at the car, or still, at `look`: lookAt) or a chase (dist behind and above, phi from straight up, swung
// `swing` to the right of straight behind: past a quarter turn either way, ahead of the car looking back at it). The drive between shots is cut. The last runs on HOLD past the stop.
export function filmShots(R, D) {
  const sJ1 = sNear(R, LEGS[0].to), sJ2 = sNear(R, LEGS[1].to), sJ3 = sNear(R, LEGS[2].to)
  const span = (a, b) => [timeAt(D, a), timeAt(D, b)]
  return [
    // out of Hindhår along Kungsvägen, already going: a camera low at the road's edge (nothing stands on a road to hide
    // it), still, looking back up the road, the car coming towards it, its lights in the snow; cut as it reaches the
    // camera
    { name: 'hindhar', time: span(150, HINDHAR_CAM - 2.5), cam: beside(R, HINDHAR_CAM, 0, -3.2, 1.5), look: lookAt(R, HINDHAR_CAM - 27, 1) },
    // further along, from behind
    { name: 'kungsvagen', time: span(sJ1 - 190, sJ1 - 130), chase: { dist: 11, phi: 1.3, swing: .35 } },
    // right onto Tjusterbyvägen: from the verge of Kungsvägen across from Tjusterby's small sign in the corner, the car
    // going past between the camera and the sign and round the corner, then the sign alone a while (signShot)
    signShot(R, D, sJ1),
    // right onto Storkärrsvägen, from ahead of the car, low, off its front left corner, going with it: its front and
    // left side and its front wheels steering through the turn (the outside of it, so nothing comes between)
    { name: 'turn2', time: span(sJ2 - 24, sJ2 + 18), chase: { dist: 8.4, phi: 1.36, swing: -2.45 } },
    // the last bit along Storkärrsvägen and into the drive, the farm ahead, until it stops, and the smoke
    { name: 'farm', time: [timeAt(D, sJ3 - 32), D.dur + HOLD], chase: { dist: 12, phi: 1.24, swing: -.2 } },
  ]
}

// The car's wheels along R, as a car's go: the front axle's middle on the line, the rear axle's trailing it a wheelbase
// `wb` behind (each step pulled straight towards where the front is now, so it cuts inside a corner), sampled every
// `ds` from the start (the car standing straight on the line there). Returns { ds, at: [{ s, fx, fz, rx, rz, hx, hz,
// steer, slip }] }: the axles' middles, the car's heading (rear to front) and the front wheels' angle off it (radians, to the
// left positive; never past MAX_STEER)
export const MAX_STEER = .7
export function wheelTracks(R, wb, ds = .25) {
  const out = [], p0 = routeAt(R, 0)
  let rx = p0.x - p0.hx * wb, rz = p0.z - p0.hz * wb
  for (let s = 0; s <= R.len + 1e-6; s += ds) {
    // (in small steps between the samples, so the trail is smooth)
    for (let k = 1; k <= 4; k++) {
      const q = routeAt(R, Math.max(0, s - ds + ds * k / 4)), dx = q.x - rx, dz = q.z - rz, l = Math.hypot(dx, dz) || 1
      rx = q.x - dx / l * wb; rz = q.z - dz / l * wb
    }
    const p = routeAt(R, s), gx = (p.x - rx) / wb, gz = (p.z - rz) / wb
    // (sliding: the car turned about its front axle, its tail out, against the way it is going: slipAt. The front
    // wheels still point that way, so they are turned into the slide)
    const { slip, hang } = slipAt(R, s), turn = hang * Math.atan2(gx * p.hz - gz * p.hx, gx * p.hx + gz * p.hz) + slip
    const c = Math.cos(turn), sn = Math.sin(turn), hx = gx * c - gz * sn, hz = gz * c + gx * sn
    // (the line's heading at the front against the car's: the angle the front wheels are turned to the left; the map's
    // z is south, so the left of heading (hx, hz) is (hz, -hx))
    const steer = Math.max(-MAX_STEER, Math.min(MAX_STEER, Math.atan2(p.hx * hz - p.hz * hx, p.hx * hx + p.hz * hz)))
    out.push({ s, fx: p.x, fz: p.z, rx: p.x - hx * wb, rz: p.z - hz * wb, hx, hz, steer, slip })
  }
  return { ds, at: out }
}

// A surface's bumps and dips at half their size: heights h sampled every ds along a wheel's way, against their own
// average over `span` each way; the result follows the surface's shape but only half as far from its average
export function halfBumps(h, ds, span = 1.5) {
  const k = Math.max(1, Math.round(span / ds)), n = h.length, out = []
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - k), b = Math.min(n - 1, i + k)
    let t = 0
    for (let j = a; j <= b; j++) t += h[j]
    out[i] = (t / (b - a + 1) + h[i]) / 2
  }
  return out
}

// The intro as it is now: the shot at Tjusterby's sign alone, fading to black, then BLACK seconds of it with the engine
// going away, and the game. (filmShots has the whole drive; the trailer still uses it.)
export const BLACK = 1.4
export const introShots = (R, D) => filmShots(R, D).filter(s => s.name === 'turn1')
