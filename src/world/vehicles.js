// The systems that drive the vehicles: tractors, trucks, buses, trains, cars, the plane. The models are in src/assets/vehicles/.
import { finish } from './slices.js'
import * as THREE from 'three/webgpu'
import { instancedBufferAttribute } from 'three/tsl'
import { standardMat } from './material.js'
import { rng, clamp, smooth, lerp, Path } from './geo.js'
import { bareMat, bareOf, MAT } from './kit.js'
import { fromRunway, SITES, KUNGS_MEET, SNIGEL_MEET, oldAt } from './land.js'
import { traffic, BOX as JBOX } from './traffic.js'
import { pointOn } from './ways.js'
import { TYPES } from './roadgraph.js'
import { MAP_CAP, STRESS_MAX } from '../tycoon/caps.js'
import { buildLights } from './lights.js'
import { moverTakes, carTakes, oncomingMutual, ONCOMING, nextLight, linkClear, SHORT_LINK, bendWait } from './signal.js'
import { TONE, OLD_SHARE, parkFade } from './beam.js'
import { MODELS as BASE_MODELS } from '../assets/vehicles/models.js'
import { reversing } from '../assets/vehicles/parts.js'
import { KINGPIN, TRAILER_AXLE, CAB_AXLES, hitch } from '../assets/vehicles/tanker.js'
import { DECK_X, DECK_Y, RAMP_FOOT } from '../assets/vehicles/lavett.js'
import { turnsCached, blinkSide } from './blinker.js'
import { amberGlow, flareTex, noPick, beamMat, lampMat, headlights, beamPair, beamNight, beamInstanced, beamRows, beamRowsDone, BEAM_L, BEAM_LIFT } from '../assets/vehicles/lights.js'
import { carStreaks, carStreakMat } from './glints.js'
import { wet } from './seasons.js'
import { trainKinds, trainLength, freightKind, carOffsets, PITCH, HALF } from '../assets/vehicles/train.js'
import { ROAD_MODELS, roadModel, parkedModel, carModel, LAMP_SETS, lampSet } from '../assets/vehicles/car.js'
import { cruiserBody, cruiserRoof, cruiserRest, CRUISER_PAINT, cruiserLamps, AMBER_AT, TAIL_AT, HEAD_AT, cruiserAmber, cruiserTail, CRUISER_BEAM } from '../assets/vehicles/cruiser.js'
import { raggCar } from '../assets/vehicles/raggare.js'
import { geometryTops, modelTops } from './vehicletops.js'
import { airliner } from '../assets/vehicles/airliner.js'
import { RAIL_K, TRACK } from './rail.js'
import { kmh, VEHICLE_MAX, villeSpeed, winterCap, dumperGear, dumperLoad, dumperCap } from './speeds.js'
import { rowPlan } from './game.js'
import { KERB, keepOff } from './roundabouts.js'
import { tendedFields, inside as inField, roomOn, ROW_GAP } from './cropplan.js'
import { header } from '../assets/vehicles/header.js'
import { SIZES } from './walk.js'

// articulate(o, on): steer an articulated truck (o.userData.trailer: a tractor and its semi-trailer) by its axles (or a
// rigid one with o.userData.axles, the bus, by them: dragAxles), o
// just posed on a path at s (on: { P, s, dir, m }, m: the lane it is in, as poseOnPath's offset is multiplied: -1 out in
// the other lane, overtaking). Its front axle (CAB_AXLES[0] ahead of its origin) runs in the lane; its rear axle is
// dragged after it, the wheelbase behind (a tractrix: it heads for the front axle wherever that has gone), and the
// tractor points from the one to the other; the trailer's axle (TRAILER_AXLE behind the kingpin) is dragged after the
// kingpin the same way. So on a bend the rear wheels cut inside it and the trailer swings out and lags behind, as a
// real semi-trailer does (the axles: userData.rig, world x and z). Past a path's ends the front axle is where poseOnPath
// put it. Where o was put down somewhere new (bought, back on the board, a jump along the path) the axles start in line
// behind it. Off a path (on null: the three-point turn at Snigel, whose arcs are too tight for a semi) it stays as
// posed, the trailer straight behind the cab. The trailer never folds past FOLD (46°: further, its tank would
// swing over the back of the cab; in the tightest turns, out of the bays at Kullo, its axle slides instead)
const FOLD = .8, _ta = [0, 0, 0]
export function articulate(o, on = null) {
  const tr = o.userData.trailer
  if (!tr) {
    // (a rigid one with its axles, the bus: the front axle in the lane, its axle's way ahead of s; past the path's ends
    // ahead of the pose)
    const ax = o.userData.axles
    if (!ax) return
    if (!on) { o.userData.rig = null; return }
    const FA = ax[0] * (o.base ?? 1), sf = on.s + on.dir * FA
    if (sf >= 0 && sf <= on.P.len) { on.P.side(sf, on.P.laneAt(sf) * on.dir * (on.m ?? 1), _ta); dragAxles(o, [_ta[0], _ta[2]]) }
    else dragAxles(o, [o.position.x + Math.cos(o.rotation.y) * FA, o.position.z - Math.sin(o.rotation.y) * FA])
    return
  }
  if (!on) { o.userData.rig = null; tr.rotation.y = 0; return }
  const k = o.base ?? 1, KP = KINGPIN * k, L = -(tr.userData.axle ?? TRAILER_AXLE) * k, FA = CAB_AXLES[0] * k, RA = CAB_AXLES[1] * k, WB = FA - RA
  let yaw = o.rotation.y, fx = Math.cos(yaw), fz = -Math.sin(yaw)
  // the front axle: in the lane, FA ahead of s (or where the pose put it, past the path's end)
  const sf = on.s + on.dir * FA
  let F
  if (sf >= 0 && sf <= on.P.len) { on.P.side(sf, on.P.laneAt(sf) * on.dir * (on.m ?? 1), _ta); F = [_ta[0], _ta[2]] }
  else F = [o.position.x + fx * FA, o.position.z + fz * FA]
  let rig = o.userData.rig
  if (!rig || Math.hypot(F[0] - rig.F[0], F[1] - rig.F[1]) > 8 * k) {
    // (in line behind it, along the pose's heading)
    const R = [F[0] - fx * WB, F[1] - fz * WB], H = [R[0] - fx * (RA - KP), R[1] - fz * (RA - KP)]
    rig = o.userData.rig = { F, R, T: [H[0] - fx * L, H[1] - fz * L] }
  }
  // the rear axle dragged after the front one, the tractor along them, its rear axle RA ahead of its origin
  const R = rig.R, dx = F[0] - R[0], dz = F[1] - R[1], d = Math.hypot(dx, dz) || 1
  R[0] = F[0] - dx / d * WB; R[1] = F[1] - dz / d * WB; rig.F = F
  yaw = Math.atan2(-dz, dx); fx = Math.cos(yaw); fz = -Math.sin(yaw)
  o.rotation.y = yaw
  o.position.x = R[0] - fx * RA; o.position.z = R[1] - fz * RA
  // the trailer's axle dragged after the kingpin
  const hx = o.position.x + fx * KP, hz = o.position.z + fz * KP, T = rig.T
  const tx = hx - T[0], tz = hz - T[1], td = Math.hypot(tx, tz) || 1
  let rel = Math.atan2(-tz / td, tx / td) - yaw
  rel = Math.atan2(Math.sin(rel), Math.cos(rel))
  if (Math.abs(rel) > FOLD) rel = Math.sign(rel) * FOLD
  const ty = yaw + rel
  T[0] = hx - Math.cos(ty) * L; T[1] = hz + Math.sin(ty) * L
  tr.rotation.y = rel
}
// dragAxles(o, F): steer a rigid truck (o.userData.axles: x of its front axle and of the axis its rear wheels turn about,
// in its own frame) by them: its front axle at F (world x, z), its rear axis dragged after it, the wheelbase behind (a
// tractrix, as articulate's tractor), and the truck along them; so on a bend its back cuts inside. Where it was put down
// somewhere new (the front axle jumped, or the rig cleared: o.userData.rig = null after a turn off the path) the rear
// axis starts in line behind it, along its pose's heading
export function dragAxles(o, F) {
  const ax = o.userData.axles
  if (!ax) return
  const k = o.base ?? 1, FA = ax[0] * k, RA = ax[1] * k, WB = FA - RA
  let rig = o.userData.rig
  if (!rig || Math.hypot(F[0] - rig.F[0], F[1] - rig.F[1]) > 8 * k) {
    const fx = Math.cos(o.rotation.y), fz = -Math.sin(o.rotation.y)
    rig = o.userData.rig = { F, R: [F[0] - fx * WB, F[1] - fz * WB] }
  }
  const R = rig.R, dx = F[0] - R[0], dz = F[1] - R[1], d = Math.hypot(dx, dz) || 1
  R[0] = F[0] - dx / d * WB; R[1] = F[1] - dz / d * WB; rig.F = F
  const yaw = Math.atan2(-dz, dx)
  o.rotation.y = yaw; o.position.x = R[0] - Math.cos(yaw) * RA; o.position.z = R[1] + Math.sin(yaw) * RA
}
// the high beams flashed: on and off twice a second while v.flash counts down
export const flashOf = v => v.flash > 0 && (v.flash % .5) < .25 ? 1 : 0

// A truck or bus whose way through a junction is held by a car standing at its stop line, for a red light or its turn
// there (the car's stop line lies in the big one's sweep round the corner): that car won't move for it, and once its
// green comes it waits for the big one in the junction, each for the other for good (Nya Borgåvägen's light at
// Boxvägen). After SWEEP_PATIENT s of that the big one swings past it (drives through it: ghost, as givesUp). sweep
// counts in v.sweep and says when; rs is v's reason, by what holds it (a car has no obj)
export const SWEEP_PATIENT = 6
const atStopLine = b => !!b && !b.obj && b.v < .5 && (!!b.lit || !!b.why?.startsWith('j:'))
export function sweep(v, rs, by, dt) {
  v.sweep = rs === 'path' && atStopLine(by) ? (v.sweep || 0) + dt : 0
  if (v.sweep <= SWEEP_PATIENT) return false
  v.sweep = 0
  return true
}

// sizes on the board: the road cars (and Ville's) at CAR_SIZE, the trucks, dump trucks, buses, the low-loader, the
// excavator and the tractors at BIG_SIZE of the models' own (a little smaller beside the cars than true to scale, so the
// trucks' mirrors stay inside a lane). Each model is scaled as a whole (o.base, the scale it has when fully there: the
// fade in and out multiply it), so its own parts (trailer, tipper, lamps) keep their places on it
export const CAR_SIZE = .9, BIG_SIZE = .7
// a truck or bus waits at a red light this much further back than a car's stop line (lights.js stop, traffic.js BOX), so
// one turning in from the road across can swing round its front (they cut the corner more than a car). (Not the cars as
// well: stress-tested, their queues then spill back into the junctions behind on the old Helsinki road)
const LIGHT_BACK = 2.5
// the player's vehicles' collision boxes: [half length, half width] as the models are drawn (unscaled; all at BIG_SIZE
// on the map), the cab and body, not the mirrors (vehicles.js movers, pathClear, the cars)
export const BOX = { lastbil: [6.9, 1.75], naste: [6.9, 1.75], buss: [7, 1.6], dumper: [6.1, 1.75], sopbil: [6, 1.6], trailer: [5.6, 1.7], hax: [5.2, 1.5], ville: [1.93, .9] }
// a bus at a stop: how long it indicates before it leaves (s), and how far a car must reach past its tail to count as
// beside it rather than behind (see shuttle)
const BUS_BLINK = 1.3, BUS_BESIDE = 1.5
const sized = (o, k) => { o.base = k; o.scale.setScalar(k); return o }
// a parked or passing road car's heights (carride.js), by its model (ROAD_MODELS), and its box: the same as the traffic's
const roadCarTops = []
export const roadTops = mi => roadCarTops[mi] ??= geometryTops([ROAD_MODELS[mi].M.paint, ROAD_MODELS[mi].M.parked], 2.3, .95, CAR_SIZE)
export const parkedBox = it => { const k = it.s ?? 1, T = roadTops(parkedModel(it)), f = k / CAR_SIZE; return { half: 2.3 * k, hw: .95 * k, tops: { y: T.y.map(v => v * f), back: T.back * f, front: T.front * f } } }
// the models as sized on the board (the assets' own, BASE_MODELS, stay at their own size)
export const MODELS = { ...BASE_MODELS }
for (const k of ['traktor', 'lastbil', 'dumper', 'dragbil', 'lavett', 'digger', 'buss']) { const f = MODELS[k]; MODELS[k] = (...a) => sized(f(...a), BIG_SIZE) }
// (the rubbish truck: added by lovisa.js, sized here, when Lovisa is built: the main game never loads it)
export const addModel = (k, f) => { MODELS[k] = (...a) => sized(f(...a), BIG_SIZE) }
{ const f = MODELS.tagCar; MODELS.tagCar = (...a) => sized(f(...a), RAIL_K) }
{ const f = MODELS.ville; MODELS.ville = (...a) => sized(f(...a), CAR_SIZE) }
const baseOf = o => o.base ?? 1

// trapezoid speed profile: distance covered after time t over a leg of length D
function legTime(D, V, A) { const ta = V / A; return D > V * ta ? D / V + ta : 2 * Math.sqrt(D / A) }
function legPos(D, V, A, t) {
  const T = legTime(D, V, A), ta = Math.min(V / A, T / 2), vm = A * ta
  if (t <= 0) return 0
  if (t >= T) return D
  if (t < ta) return .5 * A * t * t
  if (t > T - ta) return D - .5 * A * (T - t) ** 2
  return .5 * A * ta * ta + vm * (t - ta)
}

const _p = [0, 0, 0], _q = [0, 0, 0], _cd = [0, 0]
// put obj between two points on a path at s±wb/2, offset sideways
// a train car's bogies turned to the track under each, at ±its half (tagCar's userData.half; the car itself posed between
// them: poseOnPath over 2 * half)
const _b = [0, 0, 0], _c = [0, 0, 0]
export const trainOffsets = kinds => carOffsets(kinds).map(v => v * RAIL_K)
export function bogiesOn(o, P, sc, off, dir) {
  const B = o.userData.bogies, h = (o.userData.half ?? HALF) * baseOf(o)
  if (!B) return
  for (let i = 0; i < 2; i++) {
    const s = sc + dir * (i ? -h : h)
    P.side(s - dir, off, _b); P.side(s + dir, off, _c)
    B[i].rotation.y = -Math.atan2(_c[2] - _b[2], _c[0] - _b[0]) - o.rotation.y
  }
}

export function poseOnPath(obj, path, s, off, wb, dir) {
  path.side(s - dir * wb / 2, off, _p); path.side(s + dir * wb / 2, off, _q)
  obj.position.set((_p[0] + _q[0]) / 2, (_p[1] + _q[1]) / 2, (_p[2] + _q[2]) / 2)
  const dx = _q[0] - _p[0], dy = _q[1] - _p[1], dz = _q[2] - _p[2]
  obj.rotation.set(0, -Math.atan2(dz, dx), Math.atan2(dy, Math.hypot(dx, dz)))
}

// A three-point turn from pose A to pose B ({ x, y, z, yaw }; B facing back the way A faces, somewhere beside it): forward
// round to one side, back, and forward round again to face the other way, each a circular arc (radii R1, R2, R3 solved
// for so it ends on B), with a pause at each change of gear. Returns { T, at(t) -> { x, z, yaw, f } } or null if B is
// not a turn round from A or the turn would take arcs too tight or too wide
const H1 = 1.05, H2 = 2, TP_V = 3.6, TP_PAUSE = .6
const D1 = [Math.sin(H1), 1 - Math.cos(H1)], D2 = [Math.sin(H1) - Math.sin(H2), Math.cos(H2) - Math.cos(H1)], D3 = [-Math.sin(H2), 1 + Math.cos(H2)]
export function threePoint(A, B) {
  if (Math.cos(B.yaw - A.yaw) > -.8) return null
  const fx = Math.cos(A.yaw), fz = -Math.sin(A.yaw), lx = -Math.sin(A.yaw), lz = -Math.cos(A.yaw) // forward, and left
  const dx = B.x - A.x, dz = B.z - A.z, X = dx * fx + dz * fz, Wl = dx * lx + dz * lz
  const sg = Wl < 0 ? -1 : 1, W = Math.abs(Wl) // (round to the right: mirrored)
  const det = D2[0] * D3[1] - D2[1] * D3[0]
  for (const R1 of [6, 5, 7, 4.5, 8, 4]) {
    const bx = X - R1 * D1[0], bz = W - R1 * D1[1]
    const R2 = (bx * D3[1] - bz * D3[0]) / det, R3 = (D2[0] * bz - D2[1] * bx) / det
    if (!(R2 > 3 && R3 > 3 && R2 < 16 && R3 < 16)) continue
    // each leg: its radius, the headings it turns between, which way it drives, and when it starts
    const legs = [[R1, 0, H1, 1], [R2, H1, H2, -1], [R3, H2, Math.PI, 1]], starts = [], P0 = [[0, 0]]
    let T = 0
    legs.forEach(([R, h0, h1, g], k) => {
      starts.push(T); T += R * (h1 - h0) / TP_V + (k < 2 ? TP_PAUSE : 0)
      const p = P0[k], d = [g * R * (Math.sin(h1) - Math.sin(h0)), g * R * (Math.cos(h0) - Math.cos(h1))]
      P0.push([p[0] + d[0], p[1] + d[1]])
    })
    const at = t => {
      let k = t >= starts[2] ? 2 : t >= starts[1] ? 1 : 0
      const [R, h0, h1, g] = legs[k], dur = R * (h1 - h0) / TP_V
      const u = smooth(0, 1, clamp((t - starts[k]) / dur, 0, 1)), h = h0 + (h1 - h0) * u
      const lxp = P0[k][0] + g * R * (Math.sin(h) - Math.sin(h0)), lzp = P0[k][1] + g * R * (Math.cos(h0) - Math.cos(h))
      return { x: A.x + lxp * fx + sg * lzp * lx, z: A.z + lxp * fz + sg * lzp * lz, yaw: A.yaw + sg * h, f: clamp(t / T, 0, 1), back: g < 0 }
    }
    return { T, at }
  }
  return null
}

// bendCost(P): slower round bends, by the clock (P.cost, as infra.js slowIn: the clock's length of the way, and inv: how far
// along it is at a clock length), for a shuttle's path that has no cost of its own: a unit of the way takes up to 2.5
// times as long where the road turns, easing in before the bend and out after it, so a long truck doesn't whip round a
// roundabout at full speed. rate(P, s), if given: the share of its speed it goes at s as well (vehicles' paceAt), which
// replaces any cost of the path's own but a bus line's. The speed this gives changes no faster than a laden truck pulls
// away (BC_UP, m/s²) or brakes (BC_DOWN) at top speed top (units a second): never in a step from one unit to the next,
// as at a new speed limit, which a follower sees as the truck surging and stalling
const _bc0 = [0, 0], _bc1 = [0, 0], BC_UP = 1, BC_DOWN = 1.6
function bendCost(P, rate = null, top = kmh(VEHICLE_MAX.lastbil)) {
  if (P.bent || P.cost?.left || (P.cost && !rate)) return P
  P.bent = true
  const n = P.n, k = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const a = P.dir(P.s[i] - 5, 3, _bc0), b = P.dir(P.s[i] + 5, 3, _bc1)
    k[i] = 1 / clamp(1 - Math.acos(clamp(a[0] * b[0] + a[1] * b[1], -1, 1)) * .5, .4, 1)
  }
  // (u[i]: the share of top speed it goes from point i - 1 to i: the slowest bend within 16 units, less so further off,
  // nothing at 16, and the rate there)
  const u = new Float32Array(n)
  for (let i = 1, lo = 0, hi = 0; i < n; i++) {
    while (P.s[i] - P.s[lo] > 16) lo++
    while (hi < n - 1 && P.s[hi + 1] - P.s[i] <= 16) hi++
    let m = 1
    for (let j = lo; j <= hi; j++) m = Math.max(m, 1 + (k[j] - 1) * (1 - Math.abs(P.s[j] - P.s[i]) / 16))
    u[i] = Math.max(.05, (rate ? rate(P, (P.s[i] + P.s[i - 1]) / 2) : 1) / m)
  }
  u[0] = u[1] ?? 1
  // (no faster than it can pull away to, nor than it can brake down from: the squared share changes by at most
  // 2 a ds / top², a in units a second²)
  const up = 2 * BC_UP / 1.35 / (top * top), down = 2 * BC_DOWN / 1.35 / (top * top)
  for (let i = 1; i < n; i++) u[i] = Math.min(u[i], Math.sqrt(u[i - 1] * u[i - 1] + up * (P.s[i] - P.s[i - 1])))
  for (let i = n - 2; i >= 1; i--) u[i] = Math.min(u[i], Math.sqrt(u[i + 1] * u[i + 1] + down * (P.s[i + 1] - P.s[i])))
  const c = new Float32Array(n)
  for (let i = 1; i < n; i++) c[i] = c[i - 1] + (P.s[i] - P.s[i - 1]) / u[i]
  P.cost = {
    len: c[n - 1],
    inv: x => { let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] <= x) lo = m; else hi = m } return P.s[lo] + (P.s[hi] - P.s[lo]) * clamp((x - c[lo]) / ((c[hi] - c[lo]) || 1), 0, 1) },
  }
  return P
}

// a single leg from pose A to pose B along a smooth curve (a cubic through their headings), forward or reversing (back):
// { T, at(t) } like threePoint's, for the dump trucks' dock at Box Schakt (roam's dock)
export function legTo(A, B, back = false) {
  const g = back ? -1 : 1, dA = [Math.cos(A.yaw) * g, -Math.sin(A.yaw) * g], dB = [Math.cos(B.yaw) * g, -Math.sin(B.yaw) * g]
  const k = Math.hypot(B.x - A.x, B.z - A.z) * .45, P1 = [A.x + dA[0] * k, A.z + dA[1] * k], P2 = [B.x - dB[0] * k, B.z - dB[1] * k]
  const N = 48, pts = [], len = [0]
  for (let i = 0; i <= N; i++) {
    const u = i / N, a = (1 - u) ** 3, b = 3 * u * (1 - u) ** 2, c = 3 * u * u * (1 - u), d = u ** 3
    pts.push([a * A.x + b * P1[0] + c * P2[0] + d * B.x, a * A.z + b * P1[1] + c * P2[1] + d * B.z])
    if (i) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  }
  const T = len[N] / TP_V + .4, yawAt = i => { const p = pts[Math.max(0, i - 1)], q = pts[Math.min(N, i + 1)]; return Math.atan2(-(q[1] - p[1]) * g, (q[0] - p[0]) * g) }
  const yaws = pts.map((_, i) => i === 0 ? A.yaw : i === N ? B.yaw : yawAt(i))
  for (let i = 1; i <= N; i++) yaws[i] = yaws[i - 1] + Math.atan2(Math.sin(yaws[i] - yaws[i - 1]), Math.cos(yaws[i] - yaws[i - 1]))
  return {
    T, back,
    at(t) {
      const want = smooth(0, 1, clamp(t / T, 0, 1)) * len[N]
      let i = 0; while (i < N - 1 && len[i + 1] < want) i++
      const f = clamp((want - len[i]) / ((len[i + 1] - len[i]) || 1), 0, 1)
      return { x: lerp(pts[i][0], pts[i + 1][0], f), z: lerp(pts[i][1], pts[i + 1][1], f), yaw: lerp(yaws[i], yaws[i + 1], f), f: clamp(t / T, 0, 1), back }
    },
  }
}

const GOLD = .6180339887
export function buildVehicles(...of) { return finish(vehicleSteps(...of)) }
// (the same a part at a time: slices.js)
export function* vehicleSteps(L, scene, infra, rail, emit, hooks) {
  // the gravel road out to Hax (its potholes; paved with p_haxvag): the board's r12, or the map's own (L.map.haxRoad)
  const HAX_ROAD = L.map.haxRoad ?? 'r12'
  // winter's cap on everyone's speed, km/h and units a second (weather)
  let capKmh = Infinity, capU = Infinity, winterNow = 0, fallNow = 0, weathered = false
  // the snow on the roads that the ploughs clear (roadsnow.js, from winter.js; null: none)
  let roadSnow = null
  const _pa = [0, 0, 0], _pb = [0, 0, 0]
  const root = new THREE.Group()
  scene.add(root)
  const all = [] // pickable { obj, kind }
  const lights = buildLights(L, root)
  // the world clock (update's t): a vehicle grows in over its first moments after it is bought (userData.born)
  let worldT = 0
  // debug mode's stress test: the fleets drawn up to stress times their cap (MAP_CAP), and as many times the road cars
  let stress = 1
  // ----- keeping out of each other's way -----
  // movers: the player's vehicles on the roads this frame (where they were last drawn), for the cars and each other.
  // clearAhead(o, half, self): how much room there is in front of o (its half length half) before the nearest thing in
  // its way: one of those, or a car, going its way or across it (not coming the other way); and block: what that is
  const movers = []
  // the traffic lights' junction boxes (lights.js, signal.js): is anyone in light's box now (its all-red waits for the
  // box to clear), and is there room past it on P for something half long going dir (if not, it waits at the stop line
  // on green too, rather than stand in the box when the other way gets green)
  const inBox = (light, x, z) => Math.hypot(x - light.x, z - light.z) < light.stop - .5
  const lightLoad = []
  function boxBusy(light) {
    // (at lights run as one with others close by, not a truck or bus held there itself, waiting for room past it, nor a
    // car stopped a while behind another: what holds it waits at the next light, on the same clock, so holding the
    // all-red for it would hold everyone, it too. At a light on its own the all-red waits for it as for anyone)
    // Nor, at any light, a car standing still for a red light (it stops short of its way into the junction, so it is not
    // crossing it): where another junction is close by its stop line can lie in the box, and the all-red held for it would wait for it while it waits for its green (Alexandersgatan's light, with
    // Fredsgatan's junction a few units off)
    const grouped = light.group.length > 1
    for (const m of movers) if (!(grouped && m.ref?.why)) for (const k of [-.9, 0, .9]) if (inBox(light, m.x + m.hx * m.half * k, m.z + m.hz * m.half * k)) return true
    // (only the cars near it: the grid made at the start of the frame, gridCars, of every car on the road; one in the box
    // has its middle or its back within the box's radius, so within that and half a car)
    for (const j of nearCars(light.x, light.z, light.stop + CAR_L)) { const c = cars[j]; if (c.P && shown(c) && !(c.wait > 0) && !(c.ghost > 0) && !(grouped && c.held > 1 && (c.why === 'car' || c.why === 'mover')) && !(c.why === 'light' && c.v < .5) && (inBox(light, c.x, c.z) || inBox(light, c.x - c.hx * CAR_L / 2, c.z - c.hz * CAR_L / 2))) return true }
    return false
  }
  // (a truck or bus half long, going dir past the light X on its path's lights Xs: how far back of the car's stop line
  // it waits, LIGHT_BACK, but not on a short stretch from the light before, where it would stand in that one's box; and
  // may it go through X on green, not when it would have to stop for the next light short of X's box: signal.js)
  const lightBack = (Xs, X, dir, half) => { const prev = nextLight(Xs, X, -dir); return prev && prev.room < SHORT_LINK * 2 * half ? 0 : LIGHT_BACK }
  const linkFree = (Xs, X, dir, half) => {
    const next = nextLight(Xs, X, dir)
    if (linkClear(next, 2 * half, next && lights.state(next.X.light, next.X.phase(dir)) !== 'g')) return true
    roomBy = null; return false
  }
  // (roomBy: what takes the room, for debug mode. Only what goes its way, or across it, counts: signal.js moverTakes)
  let roomBy = null
  const roomPast = (P, X, dir, half, self) => roomFrom(P, X.s + dir * X.light.stop, dir, half, self)
  // (the same past any point s0 on P: past a roundabout's way out, ringYield)
  function roomFrom(P, s0, dir, half, self) {
    roomBy = null
    for (let u = 1; u <= 2 * half + 4; u += 2) {
      const s = s0 + dir * u
      if (s < 0 || s > P.len) break
      // (fx, fz: its way of travel there)
      const i = P.index(s), x = P.x[i], z = P.z[i]
      const j = Math.min(P.n - 1, Math.max(0, i + dir)), tl = Math.hypot(P.x[j] - x, P.z[j] - z) || 1, fx = (P.x[j] - x) / tl, fz = (P.z[j] - z) / tl
      for (const mi of nearMovers(x, z, moverHalf + moverHw + 1)) { const m = movers[mi]; if (m.ref !== self && moverTakes(x, z, fx, fz, m)) { roomBy = m.ref; return false } }
      for (const ci of nearCars(x, z, 2)) { const c = cars[ci]; if (c.P && shown(c) && !(c.wait > 0) && !(c.ghost > 0) && c.v < 1.5 && carTakes(x, z, fx, fz, c, 1.8)) { roomBy = c; return false } }
    }
    return true
  }
  // (debug mode's log, src/devtools/debuglog.js: who gave up waiting and drove through (ghost), who took the way (boss); index.js
  // drains it)
  const dbgEvents = []
  let dbgOn = false
  const dbgEv = (type, x) => { if (dbgOn && dbgEvents.length < 500) dbgEvents.push([type, x]) }
  let block = null
  const ahead = (x, y, z, fx, fz, half, px, py, pz, hx, hz, h, reach, lat = 2.3) => {
    const dx = px - x, dz = pz - z, along = dx * fx + dz * fz
    if (along <= 0 || along > reach + h + half || Math.abs(dx * fz - dz * fx) > lat || Math.abs(py - y) > 2.5 || hx * fx + hz * fz < -.3) return Infinity
    return along - h - half
  }
  // besideBusy(o, self, back, front): is anything going o's way beside it, within its lane or the next (a bus in a
  // bay: the lane it pulls out into), from back behind its middle to front ahead of it?
  const besideIn = (x, y, z, fx, fz, px, py, pz, hx, hz, back, front) => {
    const dx = px - x, dz = pz - z, along = dx * fx + dz * fz
    return along > -back && along < front && Math.abs(dx * fz - dz * fx) < 5.4 && Math.abs(py - y) < 2.5 && hx * fx + hz * fz > .5
  }
  function besideBusy(o, self, back, front) {
    const x = o.position.x, y = o.position.y, z = o.position.z, fx = Math.cos(o.rotation.y), fz = -Math.sin(o.rotation.y)
    for (const m of movers) if (m.ref !== self && besideIn(x, y, z, fx, fz, m.x, m.y, m.z, m.hx, m.hz, back + m.half, front + m.half)) return true
    // (the cars from the grid, gridCars: those beside it are within its reach back or ahead and 5.4 to the side)
    for (const j of nearCars(x, z, Math.max(back, front) + CAR_L / 2 + 6)) { const c = cars[j]; if (c.P && c.wait <= 0 && !(c.ghost > 0) && shown(c) && besideIn(x, y, z, fx, fz, c.x, c.y, c.z, c.hx, c.hz, back + CAR_L / 2, front + CAR_L / 2)) return true }
    return false
  }
  // how far (x, z) is from m's body: a line from its back to its front (half: its half length), a little in from each end
  // (rectD: from its collision box, the rectangle it covers, half long and hw wide either side, 0 inside it)
  const rectD = (x, z, m, half = m.half, hw = m.hw) => {
    const dx = x - m.x, dz = z - m.z, u = Math.abs(dx * m.hx + dz * m.hz) - half, w = Math.abs(-dx * m.hz + dz * m.hx) - hw
    return Math.hypot(Math.max(0, u), Math.max(0, w))
  }
  const bodyD = (x, z, mx, mz, hx, hz, half) => {
    const t = clamp((x - mx) * hx + (z - mz) * hz, -(half - .5), half - .5)
    return Math.hypot(x - mx - hx * t, z - mz - hz * t)
  }
  // two big ones meeting in a bend, each held up by the other (heldBy, last frame), coming towards each other (fx fz:
  // self's way there; oncomingMutual in signal.js): they are passing, not queueing, and only the corners of their long
  // boxes swing across the middle of the bend. Then only the other's middle line in self's lane holds it (bodyD), not
  // any corner of its box (without this both stood for good)
  const meets = (u, self, fx, fz) => !!self && oncomingMutual(self, u.ref, u.hx * fx + u.hz * fz)
  // A grid of things on the map by cell, CELL across, for looking only at those near a point instead of at all of them:
  // add(i, x, z) each one's index in its list, in the list's order; near(x, z, r) the indices of those in the cells
  // within r of (x, z) either way (every one within r, and some further), in the list's order (so the first of two
  // equally near still wins, as when going through the whole list). One list for its answers, reused: not to be asked
  // again while going through it
  const CELL = 43, byIndex = (a, b) => a - b
  const cellKey = (x, z) => Math.floor(x / CELL) * 65536 + Math.floor(z / CELL)
  function grid() {
    // (used: the cells with something in them, so that clearing them doesn't go through every cell there ever was)
    const cells = new Map(), used = [], out = []
    return {
      clear() { for (let i = 0; i < used.length; i++) used[i].length = 0; used.length = 0 },
      add(i, x, z) {
        const k = cellKey(x, z)
        let L_ = cells.get(k)
        if (!L_) cells.set(k, L_ = [])
        if (!L_.length) used.push(L_)
        L_.push(i)
      },
      move(i, x, z, toX, toZ) {
        const key = cellKey(x, z)
        if (key === cellKey(toX, toZ)) return
        const list = cells.get(key), at = list?.indexOf(i) ?? -1
        // near() sorts by index, so removal can swap in the last entry.
        if (at >= 0) { list[at] = list[list.length - 1]; list.pop() }
        this.add(i, toX, toZ)
      },
      near(x, z, r) {
        out.length = 0
        const i1 = Math.floor((x + r) / CELL), j0 = Math.floor((z - r) / CELL), j1 = Math.floor((z + r) / CELL)
        for (let a = Math.floor((x - r) / CELL); a <= i1; a++) for (let b = j0; b <= j1; b++) { const L_ = cells.get(a * 65536 + b); if (L_) for (const j of L_) out.push(j) }
        return out.length > 1 ? out.sort(byIndex) : out
      },
    }
  }
  // the cars on the road (c.P, not waiting off it), made at the start of each frame, and each moved
  // on in it as it drives (updateCars); and the player's vehicles, movers, made with them (moverHalf, moverHw: the longest and widest of them)
  const carGrid = grid(), moverGrid = grid()
  let moverHalf = 0, moverHw = 0
  function gridCars() {
    carGrid.clear()
    for (let j = 0; j < cars.length; j++) { const o = cars[j]; if (o.P && !(o.wait > 0)) carGrid.add(j, o.x, o.z) }
  }
  function gridMovers() {
    moverGrid.clear(); moverHalf = moverHw = 0
    for (let j = 0; j < movers.length; j++) { const m = movers[j]; moverGrid.add(j, m.x, m.z); moverHalf = Math.max(moverHalf, m.half); moverHw = Math.max(moverHw, m.hw) }
  }
  const nearCars = (x, z, r = CELL) => carGrid.near(x, z, r)
  const nearMovers = (x, z, r) => moverGrid.near(x, z, r)
  // the room ahead of a mover along its own way (P from s, dir its way, in its lane at m times the lane: overtaking, -1),
  // to anything whose body is on it: round a roundabout or a bend too, where clearAhead's straight look misses things.
  // Returns the gap; pathBy: what is there
  let pathBy = null
  const _pw = [0, 0], _pcm = [], _pcc = []
  function pathClear(P, s, dir, half, self, reach = 24, m = 1) {
    let best = Infinity; pathBy = null
    const hw = self?.hw ?? 1.2
    // (what could be near any point it looks at, found once: every point lies within half + reach of where it is, and
    // a lane or two to the side; then each point takes those of them near it, in the same order as a look of its own)
    P.at(clamp(s, 0, P.len), _pc)
    const cx = _pc[0], cz = _pc[2], far = half + reach + 12
    _pcm.length = 0; _pcc.length = 0
    for (const ui of nearMovers(cx, cz, far + (moverHalf + 3) * 1.5)) _pcm.push(ui)
    for (const j of nearCars(cx, cz, far + 8)) _pcc.push(j)
    for (let k = half + 1; k <= half + reach; k += 1.5) {
      const sk = s + dir * k
      if (sk < 0 || sk > P.len) break
      P.side(sk, P.laneAt(sk) * dir * m, _pc)
      const x = _pc[0], y = _pc[1], z = _pc[2], g = k - half - 1
      // (the way it goes there: something facing it counts only right in its lane, not one beside it, waiting by the lane
      // beside to come into a roundabout, unless it is out passing in this lane)
      const w = P.dir(sk, 2, _pw), wx = w[0] * dir, wz = w[1] * dir
      for (const ui of _pcm) {
        const u = movers[ui]
        if (u.ref === self || Math.abs(u.x - x) > u.half + 3 || Math.abs(u.z - z) > u.half + 3 || Math.abs(u.y - y) > 2.5) continue
        if (meets(u, self, wx, wz)) { if (bodyD(x, z, u.x, u.z, u.hx, u.hz, u.half) < hw + .2) { best = g; pathBy = u.ref; break } continue }
        // (its collision box against ours, a nose as wide as we are, hw; one in the lane beside, going our way or the
        // other, is just clear of it)
        const facing = u.hx * wx + u.hz * wz < -.3 && !(u.ref?.ov > .3)
        if (rectD(x, z, u) < hw + (facing ? -.15 : -.05)) { best = g; pathBy = u.ref; break }
      }
      if (best < Infinity) break
      for (const j of _pcc) {
        const c = cars[j]
        if (!c.P || c.wait > 0 || c.ghost > 0 || !shown(c) || Math.abs(c.x - x) > 5 || Math.abs(c.z - z) > 5 || Math.abs(c.y - y) > 2.5) continue
        if (rectD(x, z, c, CAR_L / 2, CAR_HW) < hw + (c.hx * wx + c.hz * wz < -.3 ? -.15 : -.05)) { best = g; pathBy = c; break }
      }
      if (best < Infinity) break
    }
    return best
  }
  // anything in the other lane ahead along P (s on, dir its way, for len), whichever way it goes: no overtaking then
  function otherLaneBusy(P, s, dir, len, self) {
    for (let k = 0; k <= len; k += 3) {
      const sk = s + dir * k
      if (sk < 0 || sk > P.len) break
      P.side(sk, -P.laneAt(sk) * dir, _pc)
      const x = _pc[0], z = _pc[2]
      for (const u of movers) if (u.ref !== self && Math.abs(u.x - x) < u.half + 3 && Math.abs(u.z - z) < u.half + 3 && bodyD(x, z, u.x, u.z, u.hx, u.hz, u.half) < 2.4) return true
      for (const j of nearCars(x, z)) { const c = cars[j]; if (c.P && shown(c) && !(c.ghost > 0) && Math.abs(c.x - x) < 5 && Math.abs(c.z - z) < 5 && bodyD(x, z, c.x, c.z, c.hx, c.hz, CAR_L / 2) < 2.4) return true }
    }
    return false
  }
  // how fast the player's trucks go at s along P, as a share of their top speed (92 km/h, speeds.js): the street's
  // limit, slow in car parks, across fields, in loops and round roundabouts, and near Kungsporten, Kullo åkeri, Box
  // Schakt, Biltema and Snigel (pacedAt: the same, smoothed over a few units either side)
  const SLOW = 36 / VEHICLE_MAX.lastbil, NEAR = 40 / VEHICLE_MAX.lastbil // (36 and 40 km/h)
  const SLOW_IDS = new Set(['lot', 'field', 'loopin', 'loopout', 'ring']), SLOW_NEAR = [[SITES.kungsporten, 45], [SITES.depot, 45], [SITES.schakt, 40], [SITES.biltema, 32], [SITES.snigel, 32]]
  const limitOf = L.speedLimit ?? (id => id === 'e18' || id.startsWith('ramp') ? 120 : 80)
  const paceAt = (P, s) => {
    const id = P.ids?.[P.index(clamp(s, 0, P.len))] ?? ''
    P.at(clamp(s, 0, P.len), _pc)
    let f = SLOW_IDS.has(id) ? SLOW : Math.min(1, limitOf(id, _pc[0], _pc[2]) / VEHICLE_MAX.lastbil)
    for (const [[x, z], r] of SLOW_NEAR) { const d = Math.hypot(_pc[0] - x, _pc[2] - z); if (d < r) f = Math.min(f, lerp(NEAR, f, smooth(r * .4, r, d))) }
    return f
  }
  const pacedAt = (P, s) => (paceAt(P, s - 6) + paceAt(P, s) + paceAt(P, s + 6)) / 3
  function clearAhead(o, half, self, reach = 26) {
    const x = o.position.x, y = o.position.y, z = o.position.z, fx = Math.cos(o.rotation.y), fz = -Math.sin(o.rotation.y)
    let best = Infinity; block = null
    // (only those near enough to be ahead of it: ahead counts nothing further than reach and both their lengths and the
    // widest lat)
    for (const mi of nearMovers(x, z, reach + half + moverHalf + 5)) {
      const m = movers[mi]
      // (nor one waiting for self: its straight look sees one pointed at it that its way out turns away from, as a tanker
      // leaving Snigel's lot at one waiting to turn in; pathClear still stops it for anything really on its way)
      if (m.ref === self || (self && m.ref?.heldBy === self)) continue
      // (a bus pulling out of a bay ahead, indicating: the trucks behind in the lane beside stop for it too)
      const lat = m.ref?.yieldOut ? 4.8 : 2.3
      // (its middle, and its back end: on a bend a long one's middle can be out of line while its back is right ahead)
      const g = Math.min(ahead(x, y, z, fx, fz, half, m.x, m.y, m.z, m.hx, m.hz, m.half, reach, lat),
        ahead(x, y, z, fx, fz, half, m.x - m.hx * (m.half - 1), m.y, m.z - m.hz * (m.half - 1), m.hx, m.hz, 1, reach, lat))
      if (g < best) { best = g; block = m.ref }
    }
    for (const ci of nearCars(x, z, reach + half + CAR_L / 2 + 3)) {
      const c = cars[ci]
      if (!c.P || c.wait > 0 || c.ghost > 0 || !shown(c)) continue
      const g = ahead(x, y, z, fx, fz, half, c.x, c.y, c.z, c.hx, c.hz, CAR_L / 2, reach)
      if (g < best) { best = g; block = c }
    }
    return best
  }
  // ----- overtaking, and the high beams -----
  // A truck held up behind a car (a slow one, not one held for good reason) for LATE seconds, or behind its timetable
  // (late), flashes its high beams at it (v.flash) and, where the road ahead is its own (no E18, ramps, tracks, lights)
  // and about straight, with nothing coming the other way for PASS_LOOK, pulls out into the other lane and passes: v.ov
  // eases from 0 (its lane) to 1 (the other: passLane), and back once what it passed is behind it. Cars coming the other way
  // stop for one out in their lane (the movers in updateCars). Ville (reckless) goes at once, round bends, and looks less far.
  const LATE = 3, PASS_LOOK = 130, _pd0 = [0, 0], _pd1 = [0, 0], _pc = [0, 0, 0]
  let nightK = 0
  // the road's height d ahead of a vehicle at s along P going dir, for its beam (headlights: laid on the road), at night
  const _gf = [0, 0, 0]
  const groundOf = (P, s, dir) => nightK > .05 && P ? (d => P.at(s + dir * d, _gf)[1]) : null
  const isCar = b => !!b && b.kind != null && b.vf != null
  // what is coming the other way within reach, in either lane in front of o: [distance, the car or mover's ref]
  function oncoming(o, reach, self) {
    const x = o.position.x, y = o.position.y, z = o.position.z, fx = Math.cos(o.rotation.y), fz = -Math.sin(o.rotation.y)
    let best = Infinity, by = null
    const test = (px, py, pz, hx, hz, ref) => {
      const dx = px - x, dz = pz - z, along = dx * fx + dz * fz
      if (along > 0 && along < reach && along < best && Math.abs(dx * fz - dz * fx) < 5.5 && Math.abs(py - y) < 3 && hx * fx + hz * fz < -.5) { best = along; by = ref }
    }
    for (const m of movers) if (m.ref !== self) test(m.x, m.y, m.z, m.hx, m.hz, m.ref)
    // (the cars on the road near enough, from the grid, in list order: within reach ahead and 5.5 to the side)
    for (const j of nearCars(x, z, reach + 6)) { const c = cars[j]; if (c.P && shown(c) && !(c.ghost > 0)) test(c.x, c.y, c.z, c.hx, c.hz, c) }
    return [best, by]
  }
  // is P, from s on for len (dir its way), an ordinary road of its own, about straight (bendy: any bend) and without lights?
  function passable(P, s, dir, len, bendy = false) {
    const id = P.ids?.[P.index(s)]
    if (!id || id === 'e18' || id === 'field' || id === 'lot' || id.startsWith('ramp') || Math.abs(P.laneAt(s)) > 2) return false
    for (let k = 4; k <= len; k += 4) { const sk = s + dir * k; if (sk < 0 || sk > P.len || P.ids[P.index(sk)] !== id) return false }
    if (!bendy) {
      const a = P.dir(s, 3, _pd0)
      for (const k of [len / 2, len]) { const b = P.dir(s + dir * k, 3, _pd1); if (a[0] * b[0] + a[1] * b[1] < .94) return false }
    }
    // (nor lights for a good way on: one out passing never comes to a red light in the other lane)
    // (Ville, bendy, doesn't stop at them anyway: past the queue at a red one too)
    if (!bendy) for (const X of lights.onPath(P)) { const d = (X.s - s) * dir; if (d > -12 && d < len + 140) return false }
    return true
  }
  // each frame for vehicle v (object o on P at s going dir, half its half length), held back to follow (0..1) by `by`:
  // late, whether it is behind its timetable. Returns the follow to use (1 while it is out passing: the car it passes is
  // beside it, not in its way). hooks.onClose(v, other): Ville out passing with something coming close at him
  function passStep(v, o, P, s, dir, half, by, follow, dt, late = false, reckless = false) {
    const fx = Math.cos(o.rotation.y), fz = -Math.sin(o.rotation.y)
    if (v.flash > 0) v.flash -= dt
    if (v.ovOn) {
      const pb = v.ovBy, [on, who] = oncoming(o, 14 + half, v)
      if (reckless && on < 6 + half && !v.ovClose) { v.ovClose = true; onClose?.(v, who) }
      // past it (or it is gone): back into its lane, now clear ahead of what it passed
      const bp = pb?.obj ? pb.obj.position : pb, gone = !pb || (pb.obj ? !pb.obj.visible : !pb.P || !shown(pb))
      const behind = gone || (o.position.x - bp.x) * fx + (o.position.z - bp.z) * fz > half + (pb.obj ? 5.6 * BIG_SIZE : CAR_L / 2) + (reckless ? 1 : 3)
      // (not reckless: something coming in the other lane before it is alongside what it is passing: back in behind it)
      const back = !reckless && !gone && (o.position.x - bp.x) * fx + (o.position.z - bp.z) * fz < -(half + (pb.obj ? 5.6 : CAR_L / 2) - 1) && otherLaneBusy(P, s, dir, 45 + half, v)
      if (behind || back || (v.ovT += dt) > 10) { v.ovOn = false; v.ovBy = null }
      else {
        // (another car going its way, out in the lane it is in: behind that)
        return Math.min(1, clamp((clearAheadIn(o, half, v) - 3) / 8, 0, 1))
      }
    } else if ((isCar(by) || (reckless && by?.obj)) && follow < .9) {
      v.stuckT = (v.stuckT || 0) + dt
      const want = reckless ? v.stuckT > .4 : v.stuckT > LATE || (late && v.stuckT > 1)
      if (want && !(v.flash > 0) && !v.flashed) { v.flash = reckless ? 1 : 1.5; v.flashed = true }
      if (want && !(v.flash > 0) && passable(P, s, dir, reckless ? 30 : 60, reckless) && oncoming(o, reckless ? 45 : PASS_LOOK, v)[0] === Infinity && (reckless || !otherLaneBusy(P, s, dir, PASS_LOOK, v))) {
        Object.assign(v, { ovOn: true, ovBy: by, ovT: 0, ovClose: false, stuckT: 0, flashed: false })
        return 1
      }
    } else { v.stuckT = 0; v.flashed = false }
    return follow
  }
  // the room ahead of o in the lane it has pulled out into: only what is going its way there (the cars it passes are not)
  function clearAheadIn(o, half, self) {
    const x = o.position.x, y = o.position.y, z = o.position.z, fx = Math.cos(o.rotation.y), fz = -Math.sin(o.rotation.y)
    let best = Infinity
    for (const m of movers) if (m.ref !== self) best = Math.min(best, ahead(x, y, z, fx, fz, half, m.x, m.y, m.z, m.hx, m.hz, m.half, 20, 1.6))
    // (ahead counts nothing further than 20, its half and a car's: those from the grid)
    for (const j of nearCars(x, z, 20 + half + CAR_L / 2 + 3)) { const c = cars[j]; if (c.P && c.wait <= 0 && !(c.ghost > 0) && shown(c)) best = Math.min(best, ahead(x, y, z, fx, fz, half, c.x, c.y, c.z, c.hx, c.hz, CAR_L / 2, 20, 1.6)) }
    return best
  }
  // ease v.ov towards out (1) or in (0) over about a second and a half; the lane offset to pose it at is lane * passLane(v)
  const passLane = (v, dt) => { v.ov = clamp((v.ov || 0) + (v.ovOn ? 1 : -1) * dt / 1.4, 0, 1); return 1 - 2 * smooth(0, 1, v.ov) }
  let onClose = null
  // held for good reason (a red light, the blockade, a turn at Snigel to wait for, or behind one that is): nobody
  // gives up waiting behind it and drives through
  // Each keeps root (held itself for good reason) and heldBy (what it waits behind); legit follows heldBy to a root, so
  // a ring of vehicles each waiting behind the next (round a roundabout) never counts as held for good reason and
  // gives up in time
  const legit = b => { for (let i = 0; b && i < 12; i++) { if (b.root) return true; b = b.heldBy } return false }
  // Nobody drives through anybody to get on: a vehicle waits its turn in the queue. Only a true deadlock (stuck: a ring of
  // vehicles each waiting behind the next, back round to itself) is broken, by one of them driving through after PATIENT
  // seconds; any other wait that isn't for good reason (behind a car waiting for a junction) only after STUCK_LONG
  const PATIENT = 10, STUCK_LONG = 45
  const inCycle = x => { let b = x.heldBy; for (let i = 0; b && i < 16; i++) { if (b === x) return true; b = b.heldBy } return false }
  const givesUp = (x, t) => t > STUCK_LONG || (t > PATIENT && inCycle(x))
  const sweepStep = (v, rs, by, dt) => { if (sweep(v, rs, by, dt)) { v.ghost = 3; dbgEv('ghost', v) } }
  // ----- the E18's two lanes each way -----
  // Everyone keeps to the right lane (roadgraph.js TYPES.motorvag.lane), where the ramps join it; the trucks and buses
  // stay there. A car held up behind something slower (well under its own speed, with it close ahead) for PASS_WAIT
  // seconds, with the E18 going on far enough yet to get past it at the speeds they go (passRoom; at least PASS_REACH,
  // at most PASS_SCAN: one hardly faster stays behind) and the left lane clear behind and ahead, indicates left
  // (PASS_BLINK seconds), moves out over PASS_MOVE seconds (c.ov 0..1; c.lx, its offset from its own way: PASS_OFF out)
  // and passes; back in, indicating right, once the right lane is clear beside it and ahead (or, short of where it leaves
  // the E18, as soon as there is room). Its look ahead (c.ahead) runs in the lane it is in, so it follows what is there.
  const PASS_OFF = TYPES.motorvag.fast - TYPES.motorvag.lane, PASS_WAIT = .6, PASS_REACH = 160, PASS_SCAN = 600, PASS_BLINK = .8, PASS_MOVE = 2.2
  // (a mover ahead: as fast as a truck goes, at most)
  const MOVER_V = kmh(VEHICLE_MAX.lastbil)
  // the way a car going v needs to get from free behind one going lv to well ahead of it, and back in (Infinity: never)
  const passRoom = (free, v, lv) => v - lv < .5 ? Infinity : (free + 2 * CAR_L + 14) * v / (v - lv) + v * PASS_MOVE
  // is anything going c's way in the lane off from its own way (0 its own, PASS_OFF the left), from back behind it to front
  // ahead (one behind closing faster than it from further back)?
  function laneBusy(c, off, back, front) {
    const rx = -c.hz, rz = c.hx, lat0 = off - (c.lx || 0), r = Math.max(back, front) + 12
    for (const j of nearCars(c.x, c.z, r)) {
      const o = cars[j]
      if (o === c || !o.P || !shown(o) || o.wait > 0 || o.ghost > 0 || o.hx * c.hx + o.hz * c.hz < .5) continue
      const dx = o.x - c.x, dz = o.z - c.z, along = dx * c.hx + dz * c.hz
      // (on the same level: not on a bridge over it or under it, allowing for the E18's climb over the way between them)
      if (Math.abs(dx * rx + dz * rz - lat0) > 1.7 || Math.abs(o.y - c.y) > 2.5 + Math.abs(along) * .12) continue
      if (along > -(back + Math.max(0, o.v - c.v) * 3) && along < front) return true
    }
    for (const mi of nearMovers(c.x, c.z, r + 10)) {
      const m = movers[mi]
      if (m.hx * c.hx + m.hz * c.hz < .5) continue
      const dx = m.x - c.x, dz = m.z - c.z, along = dx * c.hx + dz * c.hz
      if (Math.abs(dx * rx + dz * rz - lat0) > m.hw + 1 || Math.abs(m.y - c.y) > 3 + Math.abs(along) * .12) continue
      if (along > -(back + m.half) && along < front + m.half) return true
    }
    return false
  }
  // how far on along its way c stays on the E18 (from s, up to max)
  function e18Left(c, max = PASS_REACH) {
    const P = c.P
    let d = 0
    while (d < max) { const s = c.s + d + 10; if (s > P.len || !P.onE18[P.index(s)]) break; d += 10 }
    return d
  }
  // each look (updateCars): out to pass, or back in. k: its point on its way, want: the speed it would go, held: the
  // speed it would go without what is ahead of it, free: the room to that
  function laneStep(c, k, by, free, held, dt) {
    if (c.lane === 2 || (!c.P.onE18[k] && !c.lane)) return roadPass(c, k, by, free, held, dt)
    if (!c.P.onE18[k]) { if (c.lane) { c.lane = 0; c.bl = 1; c.blT = 0 } c.slowT = 0; return }
    if (!c.lane) {
      if (c.ov > 0) return
      // (by is cars.length while it waits for a junction: nobody there to go round)
      if (by === cars.length) { c.slowT = 0; return }
      const lv = by >= 0 ? cars[by].v : c.mbV ?? MOVER_V
      const slow = (by >= 0 && by < cars.length || by === -2) && free < 30 && held - c.v > 1.5 && lv < held - 1
      c.slowT = slow ? (c.slowT || 0) + dt : 0
      if (c.slowT > PASS_WAIT) {
        const need = Math.max(PASS_REACH, passRoom(free, held, lv))
        if (need <= PASS_SCAN && e18Left(c, need) >= need && !laneBusy(c, PASS_OFF, CAR_L + 12, 26)) { c.lane = 1; c.passOff = PASS_OFF; c.bl = -1; c.blT = 0; c.slowT = 0 }
      }
      return
    }
    const left = e18Left(c)
    // (moving out, and the left lane fills behind it: back in)
    if (c.ov < 1) { if (c.ov < .5 && laneBusy(c, PASS_OFF, CAR_L + 6, 8)) { c.lane = 0; c.bl = 1; c.blT = PASS_BLINK } return }
    const near = left < 60
    // (back in ahead of what it passed with a time gap's room, or, short of its way off, ahead of it at all)
    if (near ? left < 20 || !laneBusy(c, 0, CAR_L / 2 + 2, CAR_L + 4) : !laneBusy(c, 0, CAR_L + 6, Math.max(30, CAR_L + 4 + c.v * .8))) { c.lane = 0; c.bl = 1; c.blT = 0 }
  }
  // each frame: its indicator's clock, and out or in towards its lane (after PASS_BLINK of indicating), and its offset
  function laneEase(c, dt) {
    if (!c.lane && !c.ov) { if (c.bl && (c.blT = (c.blT || 0) + dt) > 1.5) c.bl = 0; c.lx = 0; return }
    c.blT = (c.blT || 0) + dt
    if (c.blT > PASS_BLINK || !c.lane) c.ov = clamp((c.ov || 0) + (c.lane ? 1 : -1) * dt / PASS_MOVE, 0, 1)
    c.lx = (c.passOff ?? PASS_OFF) * smooth(0, 1, c.ov)
  }
  // a car's lane state, cleared (on a new way from an edge, or gone)
  const _ld = [0, 0]
  const laneReset = c => { c.lane = 0; c.ov = 0; c.lx = 0; c.bl = 0; c.slowT = 0; c.passTry = 0 }
  // ----- passing on an ordinary road, in the other lane (c.lane 2) -----
  // A car held up ROAD_WAIT s behind something going well under its own speed (ROAD_SLOWER), on an ordinary road both
  // ways (its tour's pass: not round a turn, a roundabout, in a car park, on a one-way street or the motorway), pulls out
  // into the oncoming lane (c.passOff, from pass) if it can see far enough: the road about straight and still one it may
  // pass on, with no junction on it (never across one), for the room the pass takes (passRoom, at most ROAD_SCAN; at
  // least ROAD_MIN, a long stretch), and nothing coming the
  // other way within that and as far again (what is coming closes as fast as it goes). It looks again each ROAD_TRY s.
  // It goes back in as on the E18; with something coming close, or the stretch it may pass on ending, as soon as its own
  // lane is clear beside it, and back behind what it was passing if it isn't level with it yet. Cars coming the other way
  // stop for one out in their lane
  const ROAD_WAIT = 1.5, ROAD_SLOWER = kmh(12), ROAD_SCAN = 320, ROAD_MIN = 150, ROAD_TRY = .5
  // can c, at point k of its way, pass on the next len? (the stretch, its junctions, its bends; then what is coming)
  function roadClear(c, len) {
    const P = c.P, s0 = c.s
    for (let d = 0; d <= len; d += 4) { const s = s0 + d; if (s > P.len || !P.pass[P.index(s)]) return false }
    for (const N of P.nodes) if (N.sOut > s0 - 2 && N.sIn < s0 + len + 12) return false
    const a = P.dir(s0, 3, _pd0)
    for (const d of [len / 3, len * 2 / 3, len]) { const b = P.dir(s0 + d, 3, _pd1); if (a[0] * b[0] + a[1] * b[1] < .96) return false }
    return comingAt(c, 2 * len + 20) === Infinity
  }
  // how far ahead of c, along its way, the nearest car or truck coming the other way is (in either lane: within 6 of
  // its way at about that distance along it, heading against it there)
  const _cw = [0, 0, 0], _cd = [0, 0]
  function comingAt(c, reach) {
    let best = Infinity
    const P = c.P
    const test = (x, y, z, hx, hz) => {
      const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz)
      if (d > reach + 6 || d > best + 6) return
      const q = P.at(Math.min(P.len, c.s + d), _cw), w = P.dir(Math.min(P.len, c.s + d), 3, _cd)
      if (Math.hypot(x - q[0], z - q[2]) < 6 && Math.abs(y - q[1]) < 3 && hx * w[0] + hz * w[1] < -.5 && dx * c.hx + dz * c.hz > 0) best = Math.min(best, d)
    }
    for (const j of nearCars(c.x, c.z, reach + 6)) { const o = cars[j]; if (o !== c && o.P && shown(o) && !(o.ghost > 0) && o.wait <= 0) test(o.x, o.y, o.z, o.hx, o.hz) }
    for (const mi of nearMovers(c.x, c.z, reach + 12)) { const m = movers[mi]; test(m.x, m.y, m.z, m.hx, m.hz) }
    return best
  }
  function roadPass(c, k, by, free, held, dt) {
    const P = c.P
    if (!c.lane) {
      if (c.ov > 0 || !P.pass) return
      const lv = by >= 0 && by < cars.length ? cars[by].v : by === -2 ? c.mbV ?? 0 : 0
      const slow = (by >= 0 && by < cars.length || by === -2) && free < 25 && lv > 2 && held - lv > ROAD_SLOWER && held - c.v > 1.5
      c.slowT = slow ? (c.slowT || 0) + dt : 0
      if (c.slowT > ROAD_WAIT && P.pass[k] && !((c.passTry -= dt) > 0)) {
        c.passTry = ROAD_TRY
        const need = passRoom(free, held, lv)
        if (need <= ROAD_SCAN && roadClear(c, Math.max(need, ROAD_MIN)) && !laneBusy(c, -P.pass[k], CAR_L + 12, 26)) { c.lane = 2; c.passOff = -P.pass[k]; c.bl = -1; c.blT = 0; c.slowT = 0 }
      }
      return
    }
    // (out passing: back in once its lane is clear ahead with a time gap's room; sooner, as soon as it is clear beside
    // it, with something coming, or the stretch ending)
    let room = 0
    while (room < 60) { const s = c.s + room + 8; if (s > P.len || !P.pass[P.index(s)]) break; room += 8 }
    const coming = comingAt(c, Math.max(60, c.v * 4))
    if (c.ov < 1) { if (c.ov < .7 && (coming < Infinity || room < 60 || laneBusy(c, c.passOff, CAR_L + 6, 8))) { c.lane = 0; c.bl = 1; c.blT = PASS_BLINK } return }
    const hurry = coming < Infinity || room < 60
    if (hurry ? !laneBusy(c, 0, CAR_L / 2 + 2, CAR_L + 4) : !laneBusy(c, 0, CAR_L + 6, Math.max(30, CAR_L + 4 + c.v * .8))) { c.lane = 0; c.bl = 1; c.blT = 0 }
  }

  // ----- roundabouts: give way to the traffic on the ring -----
  // The fleets' paths round a roundabout are their 'ring' pieces (infra.js ringWay). Before each (on its way in, either way
  // along the path) a vehicle stops at the give-way line, the ring's outer edge, while anything on the ring is coming up to
  // where it joins it, or is there (ringYield: the share of its speed it may run at)
  // (RINGS: the roundabouts, from the road graph; read again when the roads change, retraffic)
  const ringsNow = () => (L.net?.graph?.nodes ?? []).filter(n => n.ring).map(({ ring: g }) => ({ C: g.at, ro: g.ro, ri: g.ri, rl: (g.ro + g.ri) / 2 }))
  let RINGS = ringsNow()
  const RING_ARM = .2
  // The dump trucks' paths are driven out and back the same way, but a roundabout only one way round: back (dir -1) over a
  // path's 'ring' pieces a truck goes on round the ring the same way, the rest of the way round from where it came
  // onto it out to where it left it (P.rback: each piece's s span, its ring, the angle at its far end, how far round
  // it goes out, span, and back; ringK: how much faster its clock runs there, so it keeps its pace)
  // (not a way home of its own, P.hem: that one is laid out the right way round for the trip back)
  const rbacks = P => {
    if (P.rback && P.rbackGen === roadGen) return P.rback
    P.rback = []; P.rbackGen = roadGen
    if (P.isHem) return P.rback
    for (let i = 0; i < P.n; i++) {
      if (P.ids?.[i] !== 'ring' || (i > 0 && P.ids[i - 1] === 'ring')) continue
      let j = i; while (j < P.n - 1 && P.ids[j + 1] === 'ring') j++
      const rb = RINGS.find(q => Math.hypot(P.x[i] - q.C[0], P.z[i] - q.C[1]) < q.ro + 6)
      if (!rb || j - i < 2) continue
      const ang = k => Math.atan2(P.z[k] - rb.C[1], P.x[k] - rb.C[0])
      // (how far round it goes out: summed, the way it goes)
      let span = 0
      for (let k = i + 1; k <= j; k++) span += Math.atan2(Math.sin(ang(k) - ang(k - 1)), Math.cos(ang(k) - ang(k - 1)))
      // (on by the far arm's way in and off by the near one's way out, RING_ARM round from the lanes the path runs in)
      const way = Math.sign(span) || -1, back = Math.PI * 2 - Math.abs(span) - 2 * RING_ARM
      // (nearly all the way round going out: next to nothing left of the ring to come back by)
      if (back < .2) continue
      P.rback.push({ a: P.s[i], b: P.s[j], rb, tB: ang(j) + way * RING_ARM, way, back, k: Math.abs(span) / back, y: P.y[i] })
    }
    return P.rback
  }
  const rbackAt = (P, s) => { for (const q of rbacks(P)) if (s > q.a && s < q.b) return q; return null }
  // (from the ring's edge in to its middle over 6 units, and out again)
  const _r0 = [0, 0], _r1 = [0, 0]
  function backAt(q, u, out) {
    const { C, ro, rl } = q.rb, t = q.tB + q.way * q.back * (1 - u), e = 1 - Math.min(1, Math.min(u, 1 - u) * q.back * rl / 6), r = rl + (ro - rl) * e * e
    out[0] = C[0] + Math.cos(t) * r; out[1] = C[1] + Math.sin(t) * r
  }
  // put o where it is on such a ring, coming back at s; false when it isn't on one there
  function poseBack(o, P, s) {
    const q = rbackAt(P, s)
    if (!q) return false
    // (u: 1 at the piece's far end, where it comes back onto the ring, 0 where it leaves it; heading for a little further on)
    const u = (s - q.a) / (q.b - q.a), u0 = Math.min(u, .98)
    backAt(q, u0, _r0); backAt(q, u0 - .02, _r1)
    o.rotation.set(0, Math.atan2(_r0[1] - _r1[1], _r1[0] - _r0[0]), 0)
    if (u > u0) backAt(q, u, _r0)
    o.position.set(_r0[0], q.y, _r0[1])
    return true
  }
  function ringRuns(P) {
    if (P.rings && P.ringGen === roadGen) return P.rings
    P.rings = []; P.ringGen = roadGen
    if (!RINGS.length || !P.ids) return P.rings
    const d = (i, rb) => Math.hypot(P.x[i] - rb.C[0], P.z[i] - rb.C[1])
    for (let i = 0; i < P.n; i++) {
      if (P.ids[i] !== 'ring' || (i > 0 && P.ids[i - 1] === 'ring')) continue
      let j = i; while (j < P.n - 1 && P.ids[j + 1] === 'ring') j++
      const rb = RINGS.find(rb => d(i, rb) < rb.ro + 6)
      if (!rb) continue
      // (joining: where the way first reaches the ring's middle, and the stop line short of the ring's edge, each way)
      let eA = i; while (eA < j && Math.abs(d(eA, rb) - rb.rl) > .8) eA++
      let eB = j; while (eB > i && Math.abs(d(eB, rb) - rb.rl) > .8) eB--
      let sA = i; while (sA > 0 && d(sA, rb) < rb.ro + .5) sA--
      let sB = j; while (sB < P.n - 1 && d(sB, rb) < rb.ro + .5) sB++
      P.rings.push({ rb, A: { stop: P.s[sA], E: [P.x[eA], P.z[eA]] }, B: { stop: P.s[sB], E: [P.x[eB], P.z[eB]] } })
    }
    return P.rings
  }
  // is anything on rb's ring at E, or coming round to it?
  function ringBusy(rb, E, self) {
    const on = (x, z) => Math.abs(Math.hypot(x - rb.C[0], z - rb.C[1]) - rb.rl) < (rb.ro - rb.ri) / 2 + 1.2
    const near = (x, z, hx, hz, moving) => {
      const dx = E[0] - x, dz = E[1] - z, dE = Math.hypot(dx, dz)
      return dE < 4.5 || (moving && dE < 18 && dx * hx + dz * hz > .3 * dE)
    }
    // (near counts none further than 18 from E: the cars from the grid)
    for (const j of nearCars(E[0], E[1], 19)) { const c = cars[j]; if (c.P && c.wait <= 0 && !(c.ghost > 0) && shown(c) && on(c.x, c.z) && near(c.x, c.z, c.hx, c.hz, c.v > .5)) return true }
    for (const u of movers) if (u.ref !== self && on(u.x, u.z) && near(u.x, u.z, u.hx, u.hz, true)) return true
    return false
  }
  // Nor does it go on to the ring with no room for it past its way out (out: the stop line there, roomFrom): it would
  // stop on the ring, those behind it on the ring too, and a full ring stops every way in, its own way out included (the
  // buses and tankers locked the Kungsporten ring so, each 'ahead' of the next). ringBy: what takes that room
  let ringBy = null
  function ringYield(P, s, dir, half, self) {
    let g = 1
    ringBy = null
    for (const R of ringRuns(P)) {
      const W = dir > 0 ? R.A : R.B, out = dir > 0 ? R.B : R.A, d = (W.stop - s) * dir - half
      if (d < -1.5 || d > 24) continue
      if (ringBusy(R.rb, W.E, self) || (!roomFrom(P, out.stop + dir * RING_CLEAR, dir, half, self) && (ringBy = roomBy))) g = Math.min(g, clamp((d - .3) / 10, 0, 1))
    }
    return g
  }
  // ----- right of way at junctions and merges (road law) -----
  // The junctions (JN: the road graph's nodes, not roundabouts, where three or more ways meet; at traffic lights the
  // lights say who goes instead) have a main road, the
  // one running through (m.end null), and side roads ending at it. Whoever is on a side road gives way to the main
  // road's traffic coming up to it, and a car turning across the main road's other lane to the traffic coming the other
  // way; otherwise to whoever comes from the right. Buses always have right of way, and so does a big vehicle that has
  // waited long enough (BIG_PATIENT; jNext.go). A big vehicle coming up to a junction says so (v.jNext: the node, how far
  // off, d, whether it is on a side road, whether it goes now), for the cars. And off a ramp onto the E18 a big vehicle
  // slows down and waits for the E18's traffic to pass (mergeYield). Stuck for long (STALL) one goes anyway, for BOSS
  // seconds: through a red light if it must, the others giving way to it
  // (JN is made again when the roads change: retraffic)
  const junctionsNow = () => new Set((L.net.graph?.nodes ?? []).filter(N => !N.ring && !N.side && N.m.reduce((a, m) => a + (m.end === null ? 2 : 1), 0) >= 3))
  let JN = junctionsNow(), roadGen = 0
  const majorAt = (N, id) => { const m = N.m.find(q => q.id === id); return !m || m.end === null || !N.m.some(q => q.end === null) }
  const BIG_PATIENT = 6, STALL = 30, BOSS = 8
  // where P passes the junctions: { N, s, idB, idA: the road before it and after it along P }, cached on P
  function jPasses(P) {
    if (P.jp && P.jpGen === roadGen) return P.jp
    P.jp = []; P.jpGen = roadGen
    if (!P.ids) return P.jp
    for (const N of JN) {
      // (within the cars' box of it, JBOX.road, as traffic.js reads their passes: a tight turn cuts its corner further from
      // the middle than a straight through; measured to each piece of the path, not only its points)
      let sJ = -1, bd = JBOX.road
      const flush = () => { if (sJ < 0) return; P.jp.push({ N, s: sJ, idB: P.ids[P.index(Math.max(0, sJ - 8))], idA: P.ids[P.index(Math.min(P.len, sJ + 8))] }); sJ = -1; bd = JBOX.road }
      for (let i = 0; i < P.n; i++) {
        let d = Math.hypot(P.x[i] - N.p[0], P.z[i] - N.p[1]), sd = P.s[i]
        if (i) {
          const ax = P.x[i - 1], az = P.z[i - 1], dx = P.x[i] - ax, dz = P.z[i] - az, ll = dx * dx + dz * dz
          const t = ll ? clamp(((N.p[0] - ax) * dx + (N.p[1] - az) * dz) / ll, 0, 1) : 0, dp = Math.hypot(ax + dx * t - N.p[0], az + dz * t - N.p[1])
          if (dp < d) { d = dp; sd = lerp(P.s[i - 1], P.s[i], t) }
        }
        // (not from the motorway: it goes over or under them)
        if (d < bd && P.ids[i] !== 'e18') { bd = d; sJ = sd } else if (sJ >= 0 && d > JBOX.road + 4) flush()
      }
      flush()
    }
    return P.jp
  }
  // the road a car comes in to its pass J by
  const carIn = (c, J) => c.P.rid[c.P.index(Math.max(0, J.sIn - 2))]
  // a big vehicle v at s along P (dir its way, half its half length, spd its speed): how fast it may go for the junction
  // ahead (1: on), and v.jNext for the cars
  function junctionYield(v, P, s, dir, half, spd, dt) {
    let J = null, d = Infinity
    // (not at traffic lights: those say who goes)
    for (const X of jPasses(P)) { const e = (X.s - s) * dir - half; if (e > -2 * half - 6 && e < 26 && e < d && !lights.at(X.N)) { d = e; J = X } }
    if (!J) { v.jNext = null; v.jw = 0; return 1 }
    const bus = v.obj?.userData.kind === 'buss', minor = !majorAt(J.N, dir > 0 ? J.idB : J.idA)
    if (v.jNext?.N !== J.N) v.jw = 0
    // (toBox: from its front to the junction's box, JBOX.road from the middle; in the box already, it goes on)
    const toBox = d - JBOX.road
    const go = bus || v.boss > 0 || (v.jNext?.N === J.N && v.jNext.go) || toBox < -2
    // (big: held by another big vehicle in it, which no amount of waiting (BIG_PATIENT) gets it past; only stallStep's
    // STALL, if the two are stuck on each other)
    let hold = false, big = false
    if (!go && d < 22) {
      // (another big vehicle that has said it goes through first, or is in it: one at a time, unless it is ahead going
      // its own way, which it follows: clearAhead keeps the gap)
      const fx = Math.cos(v.obj.rotation.y), fz = -Math.sin(v.obj.rotation.y)
      for (const m of movers) {
        const u = m.ref, jn = u?.jNext
        if (!jn || u === v || u.stuck || jn.N !== J.N || !jn.go || m.hx * fx + m.hz * fz > .8) continue
        hold = big = true; break
      }
      // (a car in it, or one on the main road coming up to it when we are on a side road)
      const inIt = claims.get(J.N)
      if (inIt?.size) for (const [c] of inIt) if (c.v > .3 || minor) { hold = true; break }
      // (the cars no more than 30 along their way from its box: within that, the widest box and a car of its middle)
      if (!hold && minor) for (const j of nearCars(J.N.p[0], J.N.p[1], 30 + JBOX.e18 + CAR_L)) {
        const c = cars[j]
        if (!c.P || c.wait > 0 || c.ghost > 0 || !shown(c)) continue
        const K = c.P.nodes[nextOpen(c)]
        if (K?.node !== J.N) continue
        const to = K.sIn - c.s
        if (to > 0 && to < 30 && to / Math.max(c.v, 2) < 3.2 && majorAt(J.N, carIn(c, K))) { hold = true; break }
      }
    }
    if (hold) v.jw = (v.jw || 0) + dt
    const goes = go || (!hold && d < 10) || (!big && v.jw > BIG_PATIENT)
    // nor into it, bus or not, with no room past it for the whole of it: it would stand in the box, and the junction's
    // other ways with it (a queue of buses for the bus station back across Industrivägen, K119). It waits with its
    // front short of the box (JBOX.road from the middle, traffic.js) while that is still ahead of it; in it, it goes on
    // (d is from its front)
    const full = !(v.boss > 0) && toBox > -.5 && toBox < 22 && !roomFrom(P, J.s + dir * JBOX.road, dir, half, v)
    v.jNext = { N: J.N, d, eta: Math.max(0, d) / Math.max(spd, 3), minor, bus, go: goes && !full }
    if (full) return clamp((toBox - .3) / 10, 0, 1)
    // (waiting: with its front short of the box, not out in the middle of it)
    return hold && !goes ? clamp((toBox - .3) / 10, 0, 1) : 1
  }
  // off a ramp onto the E18 (P's pieces, ramp to e18 the way it drives): slow down and wait while the E18's traffic is
  // coming up to where it joins (up to BIG_PATIENT; then it goes, and they make room). It waits MERGE_STAND short of the
  // ramp's tip, clear of the right lane: the ramp's merge lane runs beside the carriageway and narrows into that lane over
  // the last 14 or so, and at the tip the cars in the lane stood behind it
  const MERGE_STAND = 12
  function mergeYield(v, P, s, dir, half, dt) {
    if (!P.ids || v.boss > 0) return 1
    if (!P.merges) {
      P.merges = []
      for (let i = 1; i < P.n; i++) {
        if (P.ids[i - 1].startsWith('ramp') && P.ids[i] === 'e18') P.merges.push({ s: P.s[i], dir: 1 })
        if (P.ids[i - 1] === 'e18' && P.ids[i].startsWith('ramp')) P.merges.push({ s: P.s[i - 1], dir: -1 })
        // (off a ramp onto a street: to whatever is on it)
        const ramp = k => P.ids[k].startsWith('ramp'), road = k => P.ids[k] !== 'e18' && !ramp(k)
        if (ramp(i - 1) && road(i)) P.merges.push({ s: P.s[i], dir: 1, road: true })
        if (road(i - 1) && ramp(i)) P.merges.push({ s: P.s[i - 1], dir: -1, road: true })
      }
    }
    let g = 1
    for (const M of P.merges) {
      if (M.dir !== dir) continue
      const d = (M.s - s) * dir - half - (M.road ? 0 : MERGE_STAND)
      if (d < -1 || d > 30) continue
      const q = P.at(M.s), w = P.dir(M.s, 3, _pw), wx = w[0] * dir, wz = w[1] * dir
      const fx = Math.cos(v.obj.rotation.y), fz = -Math.sin(v.obj.rotation.y)
      // (the cars from the grid: within 18 of the merge; or on the motorway (any car there, those off its ramps too) 7
      // beside it, from 15 past it (one just past it, in the way: it would creep out into the lane behind that one and
      // stand there) to as far back as it comes in 3 s (a truck gets going slowly: one closer would brake hard behind it)
      const nb = nearCars(q[0], q[2], M.road ? 19 : 125)
      const busy = M.road ? nb.some(j => { const c = cars[j]; return c.P && c.wait <= 0 && !(c.ghost > 0) && shown(c) && c.v > .5 && c.hx * fx + c.hz * fz < .7 && Math.hypot(c.x - q[0], c.z - q[2]) < 18 && Math.abs(c.y - q[1]) < 3 && (q[0] - c.x) * c.hx + (q[2] - c.z) * c.hz > -1 })
        : nb.some(j => { const c = cars[j]; return c.P && c.P.onE18[c.P.index(c.s)] && c.wait <= 0 && !(c.ghost > 0) && shown(c) && c.hx * wx + c.hz * wz > .7 && (() => {
          const dx = q[0] - c.x, dz = q[2] - c.z, along = dx * c.hx + dz * c.hz
          return along > -15 && along < 20 + c.v * 3 && Math.abs(dx * c.hz - dz * c.hx) < 7 && Math.abs(q[1] - c.y) < 3
        })() })
      if (busy) { v.mw = (v.mw || 0) + dt; if (v.mw < BIG_PATIENT) g = Math.min(g, clamp((d - .3) / 12, 0, 1)) } else v.mw = 0
    }
    return g
  }
  // A bend too tight for two big vehicles to meet in (signal.js bendWait): one coming up to it waits short of it while
  // another comes the other way through it, up to BEND_PATIENT s (then it goes, and stallStep still holds). bendBy: what
  // the last one held at a bend waits for (its heldBy, so a wait that loops back to it is seen)
  const BEND_PATIENT = 25
  let bendN = 0, bendBy = null
  const bendRank = v => v.bendRank ??= ++bendN
  function bendYield(v, P, s, dir, half, dt) {
    bendBy = null
    if (v.boss > 0 || v.ov > .05) return 1
    const w = bendWait(P, s, dir, half, movers, v, bendRank)
    if (!w) { v.bw = 0; return 1 }
    bendBy = w.by
    v.bw = (v.bw || 0) + dt
    return v.bw < BEND_PATIENT ? clamp((w.d - .3) / 10, 0, 1) : 1
  }
  // stuck this long whatever the reason (f: how fast it may go): it goes anyway for BOSS seconds. Not at a traffic
  // light (rs 'light') or waiting for room past one ('box'): those clear by themselves, and a boss would run the red
  const stallStep = (v, f, dt, rs) => {
    if (v.boss > 0) { v.boss -= dt; return }
    if (rs === 'light' || rs === 'box' || rs === 'blockade') return
    v.stall = f < .05 ? (v.stall || 0) + dt : 0
    if (v.stall > STALL) { v.boss = BOSS; v.stall = 0; dbgEv('boss', v) }
  }
  // how far the player's vehicles stop short of the one in front, bumper to bumper
  const KEEP = 2.5
  // calm: reduced motion (no bursts of dust)
  let calm = false
  // (the last frame's dt: how long the player's vehicles took to move as far as they did then, for their speed, mover)
  let moverDt = 0

  // ----- the E18 blockade: traffic queues up behind it -----
  // gate: { x, z } of the blockade while it stands, else null. Every vehicle keeps a clock of its own (tc):
  // a held vehicle's clock stops, and once the road is open it runs a little fast until it is back on time,
  // so the queue spreads out again without anyone overtaking anyone.
  let gate = null
  const gateS = new Map()
  const sOnPath = path => {
    if (!gate || !path.e18) return null
    const key = path.id ?? path
    if (!gateS.has(key)) {
      let bi = 0, bd = 1e9
      for (let i = 0; i < path.n; i++) { const d = Math.hypot(path.x[i] - gate.x, path.z[i] - gate.z); if (d < bd) { bd = d; bi = i } }
      gateS.set(key, bd < 14 ? path.s[bi] : null)
    }
    return gateS.get(key)
  }
  // items: { s, sN, dir } now and where they would go this frame; sets hold on those that must wait
  function queue(path, items, stop, gap) {
    const sB = sOnPath(path)
    if (sB == null) return
    for (const dir of [1, -1]) {
      const q = items.filter(it => it.dir === dir && (sB - it.s) * dir > -1 && (sB - it.s) * dir < 700).sort((a, b) => (sB - a.s) * dir - (sB - b.s) * dir)
      let min = stop
      for (const it of q) {
        const d = (sB - it.s) * dir, dN = (sB - it.sN) * dir
        // one that was already past the stop line when the tractors came drives on
        if (dN < min && d >= min - 1.5) it.hold = true
        min = Math.max(stop, (it.hold ? d : dN) + gap)
      }
    }
  }
  // (a clock that has been held runs a little fast until it is back on time: at most 10 % over, so a truck after a red
  // light doesn't race off; it only shifts the timetable, the game's income doesn't come from the map)
  const catchUp = (tc, t, dt) => Math.min(t, tc + dt * (1 + clamp((t - tc) * .01, 0, .1)))

  // ----- road fleets that shuttle back and forth -----
  // back: a different way home (the trucks leave the E18 by an off-ramp); without it they drive back the same way
  // path and back may be lists, one for each vehicle in turn (Kullo åkeri's tankers: a bay each). park: how long each
  // stands at home (the start of path) before it sets off, if not dwell; half: half its length. A back path with
  // `unload` (seconds) starts where its path ends, turned round: there the vehicle unloads (its hose out, userData.hose)
  // and makes a three-point turn onto it. A path with `zone` (s) and its back with `zoneEnd` mark a place one vehicle at
  // a time (a petrol station's forecourt): the next waits at zone until the one in it has left by zoneEnd. zoneRoom (1 if
  // not given): how many may be in it at once (the next ones in follow the one ahead up to the stop).
  // Each keeps a clock of its own (see the blockade), which runs slow while it waits behind something in its way or at a
  // red light (lights.js), and fast again afterwards until it is back on time
  function turnRound(P, B, wb) {
    const pose = (Q, s) => { poseOnPath(dummyT, Q, s, Q.laneAt(s), wb, 1); return { x: dummyT.position.x, y: dummyT.position.y, z: dummyT.position.z, yaw: dummyT.rotation.y } }
    const A = pose(P, P.len), Bp = pose(B, 0), tp = threePoint(A, Bp)
    return tp && Object.assign(tp, { A, B: Bp })
  }
  const dummyT = new THREE.Object3D(); dummyT.rotation.order = 'YZX'
  // ease(v, f, dt): the clock rate (or speed factor) f a vehicle may run at, eased: it brakes hard but not in a single
  // frame when what's in its way is close (f under .3), steadily when it is still some way off (a car cutting in ahead,
  // well clear: else it reads as a jolt to whoever follows it), and pulls away gently (v.fs), so it doesn't lurch when
  // something comes into view or goes
  const easeF = (v, f, dt) => { const p = v.fs ?? f; return v.fs = f < p ? Math.max(f, p - dt * (f < .3 ? 5 : 1.5)) : Math.min(f, p + dt * .8) }
  // how far along two paths from the same place are one and the same
  const sameWay = (P, Q) => {
    let i = 0
    while (i < P.n && i < Q.n && Math.abs(P.x[i] - Q.x[i]) < .05 && Math.abs(P.z[i] - Q.z[i]) < .05) i++
    return i ? P.s[i - 1] : 0
  }
  // where on way P (x, z) is nearest: { s, d }, and the vehicle of a fleet farthest from there
  const PUT_REACH = 24, _np = [0, 0, 0]
  const nearestOn = (P, x, z) => { let s = 0, d = Infinity; for (let u = 0; u <= P.len; u += 3) { P.at(u, _np); const e = Math.hypot(_np[0] - x, _np[2] - z); if (e < d) { d = e; s = u } } return { s, d } }
  const farthest = (list, x, z) => list.reduce((a, v) => { const d = Math.hypot(v.obj.position.x - x, v.obj.position.z - z); return !v.stuck && d > a.d ? { v, d } : a }, { v: null, d: -1 }).v
  function shuttle(kind, path, make, { speed, dwell, wb, max, park = dwell, half = 5, pace = false }, back = null) {
    // (the models' lengths, at the size they are drawn at: all of them BIG_SIZE)
    wb *= BIG_SIZE; half = (BOX[kind]?.[0] ?? half) * BIG_SIZE
    const list = [], paths = [].concat(path).map(P => pace ? bendCost(P, pacedAt, speed) : P), backs = back ? [].concat(back).map(P => pace ? bendCost(P, pacedAt, speed) : P) : null
    // (its own clock, running slower while winter caps its speed below its top speed: rate)
    let lastT = null, rawT = null, ownT = 0
    const A = .08
    const ease = u => u < A ? u * u / (2 * A) / (1 - A) : u > 1 - A ? 1 - (1 - u) ** 2 / (2 * A) / (1 - A) : (u - A / 2) / (1 - A)
    // a path's length by the clock (P.cost: slower in places, as the rubbish trucks in their turning loop, or standing at a bus stop on the way), and where along it
    // a vehicle is u of the way through by the clock
    const vlen = Q => Q.cost?.len ?? Q.len, sOf = (Q, u) => Q.cost ? Q.cost.inv(u * Q.cost.len) : u * Q.len
    // how long a leg takes: pulling away and slowing down (ease) take their time too, so between them it goes at speed, no faster
    const legT = Q => vlen(Q) / speed / (1 - A)
    return {
      kind, list,
      set(n) {
        n = Math.min(n, max * stress)
        while (list.length < n) {
          const i = list.length, obj = make(i), P = bendCost(paths[i % paths.length]), B = backs && bendCost(backs[i % backs.length])
          // (the far end: dwell, or unloading and turning round)
          const tp = B?.unload ? turnRound(P, B, wb) : null, d1 = B?.unload ? B.unload + (tp?.T ?? 0) : dwell
          const T = legT(P) + park, T1 = B ? legT(B) + d1 : legT(P) + dwell
          Object.assign(obj.userData, { kind, born: worldT })
          root.add(bareOf(obj)); all.push(obj)
          list.push({ obj, P, B, T, T1, d1, tp, off: ((i * GOLD) % 1) * (T + T1), leg: -1, line: i % paths.length })
        }
        while (list.length > n) { const v = list.pop(); root.remove(v.obj); all.splice(all.indexOf(v.obj), 1) }
      },
      // (developer mode: back to the start of its round, standing at home, the depot or the bus station, as if its clock
      // had just come round; a bus on to the next line, newLine)
      sendHome(obj, newLine = false) {
        const v = list.find(u => u.obj === obj)
        if (!v || v.stuck) return false
        if (newLine && paths.length > 1) {
          v.line = (v.line + 1) % paths.length
          const P = bendCost(paths[v.line]), B = backs && bendCost(backs[v.line % backs.length])
          v.tp = B?.unload ? turnRound(P, B, wb) : null; v.d1 = B?.unload ? B.unload + (v.tp?.T ?? 0) : dwell
          Object.assign(v, { P, B, T: legT(P) + park, T1: B ? legT(B) + v.d1 : legT(P) + dwell })
        }
        const w = (v.T + v.T1) || 1
        v.tc ??= lastT ?? 0
        v.off = ((-v.tc % w) + w) % w
        Object.assign(v, { ghost: 2, slow: 0, ov: 0, ovOn: false, outOf: null, leg: -1, atStop: undefined, heldBy: null })
        return true
      },
      // other ways to the same places (round a road block, or back to the old ones): path and back as at the start. Each vehicle
      // takes its new way as soon as it is where the two are still the same (swapWays), else the next time it sets off
      reroute(path, back) {
        ;[].concat(path).forEach((P, i) => { if (paths[i]) paths[i] = pace ? bendCost(P, pacedAt, speed) : P })
        if (backs && back) [].concat(back).forEach((P, i) => { if (backs[i]) backs[i] = pace ? bendCost(P, pacedAt, speed) : P })
        for (const v of list) v.newWay = true
      },
      // one of them put down on the road at (x, z), to drive on from there: the newest when it has only just come, else the one
      // farthest from there (they are all out already). Returns its model, or null off their ways
      place(x, z, fresh) {
        const v = fresh ? list.at(-1) : farthest(list, x, z)
        if (!v) return null
        // (any of its kind's ways, out or back: a bus may change its line)
        let best = null
        paths.forEach((P, i) => { for (const [leg, Q] of [[0, P], [1, backs?.[i % backs.length]]]) { const q = Q && nearestOn(Q, x, z); if (q && (!best || q.d < best.d)) best = { ...q, leg, i } } })
        if (!best || best.d > PUT_REACH) return null
        const P = bendCost(paths[best.i]), B = backs && bendCost(backs[best.i % backs.length])
        v.line = best.i; v.tp = B?.unload ? turnRound(P, B, wb) : null; v.d1 = B?.unload ? B.unload + (v.tp?.T ?? 0) : dwell
        Object.assign(v, { P, B, T: legT(P) + park, T1: B ? legT(B) + v.d1 : legT(P) + dwell })
        // (the clock at which it is s along that leg, by halves: s grows with it)
        const Q = best.leg && B ? B : P, d = best.leg ? v.d1 : park, TL = best.leg ? v.T1 : v.T
        let a = 0, b = 1
        for (let k = 0; k < 30; k++) { const u = (a + b) / 2; if (sOf(Q, ease(u)) < best.s) a = u; else b = u }
        const w = (v.T + v.T1) || 1, tau = (best.leg ? v.T : 0) + d + (TL - d) * a
        v.tc = lastT ?? 0
        v.off = ((tau - v.tc) % w + w) % w
        Object.assign(v, { ghost: 2, slow: 0, ov: 0, ovOn: false, outOf: null, leg: -1, atStop: undefined, heldBy: null, stuck: false })
        return v.obj
      },
      update(t, still) {
        if (rawT == null) ownT = t
        ownT += Math.max(0, t - (rawT ?? t)) * Math.min(1, capKmh / (VEHICLE_MAX[kind] ?? VEHICLE_MAX.bil)); rawT = t; t = ownT
        const dt = Math.max(0, t - (lastT ?? t)); lastT = t
        // where v is at clock tc: { s, dir, leg, P, moving }, and while it is turning round at the far end, turn (seconds
        // into the turn), or unload (true while it unloads)
        const sAt = (v, tc) => {
          const { T, T1, P: path, B: back } = v, w = (T + T1) || 1
          const tau = still ? v.off : (tc + v.off) % w, leg = tau < T ? 0 : 1, tl = leg ? tau - T : tau, TL = leg ? T1 : T, d = leg ? v.d1 : park
          const u = ease(clamp((tl - d) / (TL - d), 0, 1)), moving = tl > d && tl < TL
          if (back) {
            if (leg && tl < v.d1 && back.unload) return tl < back.unload ? { s: path.len, dir: 1, leg: 0, P: path, unload: tl > .8 && tl < back.unload - .8 } : { s: 0, dir: 1, leg, P: back, turn: tl - back.unload }
            // (standing at a stop on the way, P.cost.left: the buses)
            const Q = leg ? back : path, at = tl >= d && Q.cost?.left?.(u * Q.cost.len)
            return { s: sOf(Q, u), dir: 1, leg, P: Q, moving, wait: tl < d ? d - tl : at ? at[0] : 0, stop: at ? at[1] : null }
          }
          return { s: sOf(path, leg ? 1 - u : u), dir: leg ? -1 : 1, leg, P: path, moving, wait: tl < d ? d - tl : 0 }
        }
        // (a vehicle whose ways have changed: where it is on them stays, and its clock is set by the new ones' lengths)
        const swapWays = v => {
          const c = sAt(v, v.tc), P = bendCost(paths[v.line]), B = backs && bendCost(backs[v.line % backs.length])
          if (c.turn != null || c.unload || (c.stop != null && c.wait > 0)) return
          // (the way it is on now: only from before the two part. The other one: at any time)
          const now = c.P === v.B ? B : P, old = c.P, canNow = now === old || (c.dir > 0 && c.s < sameWay(old, now) - 2 * half)
          const P1 = old === v.P && !canNow ? v.P : P, B1 = old === v.B && !canNow ? v.B : B, to = old === v.B ? B1 : P1
          v.newWay = !canNow
          if (P1 === v.P && B1 === v.B) return
          const T = legT(P1) + park, T1 = B1 ? legT(B1) + v.d1 : legT(P1) + dwell, d = c.leg ? v.d1 : park, TL = c.leg ? T1 : T
          const w0 = v.T + v.T1, tau0 = (v.tc + v.off) % w0
          let tl
          if (to === old || !c.moving) tl = c.leg ? tau0 - v.T : tau0
          else { let a = 0, b = 1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (sOf(to, ease(m)) < c.s) a = m; else b = m } tl = d + (a + b) / 2 * (TL - d) }
          const w = T + T1, tau = (c.leg ? T : 0) + tl
          v.off = (((tau - v.tc) % w) + w) % w
          Object.assign(v, { P: P1, B: B1, T, T1, jNext: null })
        }
        const items = []
        for (const v of list) {
          if (v.stuck) continue
          v.tc ??= t
          if (v.newWay && !still) swapWays(v)
          const tcN = catchUp(v.tc, t, dt), a = sAt(v, v.tc), b = sAt(v, tcN)
          v.cur = a
          items.push({ v, tcN, s: a.s, sN: a.P === b.P ? b.s : a.s, dir: a.dir, P: a.P, moving: a.moving, leg: a.leg, hold: false })
        }
        if (gate && !still) for (const P of new Set(items.map(it => it.P))) queue(P, items.filter(it => it.P === P), 16, wb + 4)
        // in a one-at-a-time place: on its way in past zone, or not yet out past zoneEnd on the way back
        const inZone = u => { const c = u.cur; return !!c && (c.P.zone != null && c.s >= c.P.zone || c.P.zoneEnd != null && c.s <= c.P.zoneEnd) }
        for (const it of items) {
          const v = it.v
          // how fast its clock may run: slower as it closes on something in its way, a red light or a place taken
          // (rs: why it is held, for debug mode: the reason codes in src/devtools/debug.js)
          let f = 1, why = false, by = null, rs = null
          if (!it.moving) v.jNext = null
          if (it.moving && !still) {
            // (out passing, it goes through rather than stop in the other lane: passable keeps that from happening)
            if (!(v.ov > .05) && !(v.boss > 0)) { const Xs = lights.onPath(it.P); for (const X of Xs) {
              const d = (X.s - it.dir * (X.light.stop + lightBack(Xs, X, it.dir, half) + half) - it.s) * it.dir
              if (d > -1 && d < 45 && lights.stop(X.light, X.phase(it.dir), d, v)) { const g = clamp((d - .3) / 16, 0, 1); if (g < f) { f = g; why = true; rs = 'light' } }
              else if (d > -1 && d < 30 && (!roomPast(it.P, X, it.dir, half, v) || !linkFree(Xs, X, it.dir, half))) { const g = clamp((d - .3) / 16, 0, 1); if (g < f) { f = g; why = true; rs = 'box'; by = roomBy } }
            } }
            // giving way (P.giveWay: [s, x, z], where they turn out of a loop or across the road into one): it
            // waits before s while a car is coming within 16 of (x, z), not one going its own way (behind it)
            const fx = Math.cos(v.obj.rotation.y), fz = -Math.sin(v.obj.rotation.y)
            for (const [gs, gx, gz] of it.P.giveWay ?? []) {
              const d = gs - it.s
              if (d > -1 && d < 18 && nearCars(gx, gz, 17).some(j => { const c = cars[j]; return c.P && shown(c) && !(c.ghost > 0) && c.v > .5 && c.hx * fx + c.hz * fz < .7 && Math.hypot(c.x - gx, c.z - gz) < 16 && (gx - c.x) * c.hx + (gz - c.z) * c.hz > -1 })) { const g = clamp((d - .3) / 12, 0, 1); if (g < f) { f = g; why = true; rs = 'giveway' } }
            }
            if (it.P.zone != null) {
              const d = it.P.zone - it.s
              if (d > -1 && d < 40 && list.filter(u => u !== v && inZone(u)).length >= (it.P.zoneRoom ?? 1)) { const g = clamp((d - .3) / 14, 0, 1); if (g < f) { f = g; why = true; rs = 'zone' } }
            }
            // (at a roundabout: giving way to the ring; at a junction and off a ramp, to whoever has right of way)
            if (!(v.ov > .05)) { const g = ringYield(it.P, it.s, it.dir, half, v); if (g < f) { f = g; why = true; rs = 'ring'; by = ringBy } }
            { const gj = junctionYield(v, it.P, it.s, it.dir, half, speed, dt), gm = mergeYield(v, it.P, it.s, it.dir, half, dt), g = Math.min(gj, gm); if (g < f) { f = g; why = true; rs = gm < gj ? 'merge' : 'junction' } }
            { const g = bendYield(v, it.P, it.s, it.dir, half, dt); if (g < f) { f = g; why = true; rs = 'bend'; by = bendBy } }
            if (!(v.ghost > 0)) {
              const g = clamp((clearAhead(v.obj, half, v) - KEEP) / 10, 0, 1)
              if (g < f) { f = g; why = false; by = block; rs = 'ahead' }
              const g2 = clamp((pathClear(it.P, it.s, it.dir, half, v, 24, v.ov > .5 ? -1 : 1) - KEEP) / 10, 0, 1)
              if (g2 < f) { f = g2; why = false; by = pathBy; rs = 'path' }
            }
            // a bus at a stop pulls out only once the lane beside it and just ahead is clear (not what is behind it: the
            // traffic coming up stops for it, yieldOut, and so does the next bus pulling in), else it waits at the stop (v.outOf: the stop it has decided to leave; from
            // then on it has right of way, yieldOut, and the traffic further back stops for it). Pulling out it still
            // waits for anything right beside it. "Behind" is anything not overlapping it by BUS_BESIDE: a car that has
            // stopped behind it, its nose by its tail, waiting for it, never holds it (else each waits for the other).
            // It indicates BUS_BLINK seconds before it leaves
            const c = v.cur
            if (it.P.pull && c && !(v.ghost > 0)) {
              const key = c.stop != null ? c.leg * 10 + c.stop : null, pulling = it.P.pull.some(([a, b]) => c.s >= a && c.s <= b)
              if (key != null && c.wait > 0 && c.wait < BUS_BLINK && v.outOf !== key) {
                if (besideBusy(v.obj, v, half - BUS_BESIDE, half + 8)) { f = 0; why = true; rs = 'busout' } else v.outOf = key
              } else if (pulling && besideBusy(v.obj, v, half - BUS_BESIDE, half + 1.5)) { f = 0; rs = 'busout' }
              else if (key == null && !pulling) v.outOf = null
            }
          }
          // (stuck behind a slow car: the high beams, and past it where it can; late: behind its timetable)
          if (it.moving && !still && !why && !it.hold && !(v.ghost > 0) && v.cur && !it.P.pull) f = passStep(v, v.obj, it.P, it.s, it.dir, half, by, f, dt, t - v.tc > 2)
          v.root = it.hold || (f < .3 && why); v.heldBy = f < .3 && by ? by : null
          v.why = !it.moving || still ? null : it.hold ? 'queue' : f < .3 ? rs : null
          v.wt = v.why ? (v.wt || 0) + dt : 0
          v.legit = v.root || legit(v.heldBy)
          // (waiting behind something that isn't held for good reason: after a while, drive on through it)
          v.slow = f < .05 && !v.legit ? (v.slow || 0) + dt : 0
          if (givesUp(v, v.slow)) { v.ghost = 3; v.slow = 0; dbgEv('ghost', v) }
          if (it.moving && !still) sweepStep(v, rs, by, dt)
          if (v.ghost > 0) v.ghost -= dt
          if (it.moving && !still) stallStep(v, f, dt, rs)
          // (held up itself, at a red light or in a queue: the cars need not give way to it yet)
          if (v.jNext) v.jNext.held = !it.moving || f < .3
          if (!it.hold) v.tc += (it.tcN - v.tc) * easeF(v, f, still ? 0 : dt)
          const st = sAt(v, v.tc), { s, dir, leg, P } = st
          // (its reversing lights lit on the legs of a turn it backs along)
          let backing = false
          if (st.turn != null && v.tp) {
            const q = v.tp.at(st.turn), o = v.obj
            o.position.set(q.x, Math.max(lerp(v.tp.A.y, v.tp.B.y, q.f), L.height(q.x, q.z) + .1), q.z)
            o.rotation.set(0, q.yaw, 0)
            backing = !!q.back
          }
          reversing(v.obj, backing)
          const m = passLane(v, still ? 0 : dt)
          if (st.turn == null || !v.tp) poseOnPath(v.obj, P, s, P.laneAt(s) * dir * m, wb, dir)
          headlights(v.obj, nightK, flashOf(v), 0, st.turn == null ? groundOf(P, s, dir) : null)
          articulate(v.obj, st.turn != null && v.tp ? null : { P, s, dir, m })
          if (v.obj.userData.hose) v.obj.userData.hose.visible = !!st.unload
          if (v.obj.userData.shut) v.obj.userData.shut.visible = !st.unload
          // indicators (the buses): where the route says (P.blink), and left in the last moments at a stop, pulling out
          // A bus pulling out of a bay with its indicator on (the last moments at the stop, then P.pull) has right of way:
          // the cars and trucks coming up behind it stop and let it out (yieldOut; see the cars and the movers), from the
          // moment it indicates, so that in a queue a gap opens beside it as the one alongside moves on
          if (v.obj.userData.blink) {
            const atStop = st.stop != null && st.wait > 0
            let side = atStop && st.wait < BUS_BLINK ? -1 : 0
            if (!atStop) for (const [a, b, sd] of P.blink ?? []) if (s >= a && s <= b) side = sd
            v.obj.userData.blink(side, t); v.busSide = side
            v.yieldOut = atStop ? st.wait < BUS_BLINK : (P.pull ?? []).some(([a, b]) => s >= a && s <= b)
          }
          // the trucks' and buses' side marker lamps: amber, those on one side blinking coming up to a turn that way (blinker.js),
          // and where the route says (P.blink: into and out of the rubbish trucks' loops)
          if (v.obj.userData.markers) {
            // (a bus: its own indicators', as above)
            let side = v.obj.userData.blink ? v.busSide ?? 0 : 0
            if (st.turn == null && !v.obj.userData.blink) {
              if (dir > 0) for (const [a, b, sd] of P.blink ?? []) if (s >= a && s <= b) side = sd
              side ||= blinkSide(turnsCached(P), s, dir)
            }
            v.blinkSide = side; v.obj.userData.markers(side, t)
          }
          const age = t - v.obj.userData.born
          // (at the edge of the board, on the way off it or back on: out of sight)
          const edge = (P.edgeOut ? smooth(0, wb + 2, P.len - s) : 1) * (P.edgeIn ? smooth(0, wb + 2, s) : 1)
          v.obj.scale.setScalar((age < .6 ? smooth(0, .6, age) : 1) * edge * baseOf(v.obj))
          // (the money for a trip: where it turns round, or for a line with stops, at each stop and where it turns round)
          if (P.stops) { const k = st.stop != null ? leg * 10 + st.stop : st.unload != null || (leg === (P.edgeOut ? 0 : 1) && st.wait > 0 && st.s === 0) ? 99 : null; if (k != null && v.atStop !== k && v.atStop !== undefined && !still) hooks.onTrip(kind, v.obj.position); v.atStop = k }
          else if (v.leg !== -1 && v.leg !== leg && !still) hooks.onTrip(kind, v.obj.position)
          v.leg = leg
        }
      },
    }
  }
  // ----- a fleet that goes somewhere different every trip -----
  // paths: { name: Path } that all start at the same place (home). Each vehicle drives out along one, turns round at
  // the end (a loop over the verge), tips its load, drives back, loads up and picks another at random. It slows down near
  // either end, on bends and behind another one. Home holds one at a time (loading): the next waits HOLD out until it is
  // free. coffee: one path per parking bay at Biltema; in 'break' mode each drives there (turning back to where its way
  // branches off if it must) and parks, and back to work afterwards. yard: likewise, bays at home, for 'tired' (without
  // them they stop where they are); from those they go home to load up before they set off.
  // onHome(v): called each time one is home. loading(): the one being loaded, { obj, f } (f: 0 to 1 through LOADING)
  // (DH: a dump truck's half length as drawn; GAP: how far apart two of them stop, centre to centre, KEEP bumper to
  // bumper from anything else)
  const DH = BOX.dumper[0] * BIG_SIZE, SPRAY = .25, PULL = 2.5, PULL_T = 2, TURN = 2.4, TIP = 3, LOADING = 6, GAP = 2 * DH + 4.4, HOLD = 19, TIPQ = 26, SITE_LOAD = 7
  function roam(kind, paths, make, { speed, dwell, wb, max, onHome, coffee = [], yard = [], kit: withKit = false, dock = null, gear: withGear = false, snow = {}, legs = {} }) {
    wb *= BIG_SIZE
    const list = [], all_ = Object.values(paths), snowAll = Object.values(snow)
    // the dock (Box Schakt's): coming home, a truck turns off to the right dock.s from home into the dock (dockStage 1),
    // stands there (2) until home is free, and reverses from it under the loader (3). One in the dock at a time: the next
    // waits at the turn-off
    const dockPose = dock && { x: dock.at[0], y: L.height(dock.at[0], dock.at[1]) + .1, z: dock.at[1], yaw: Math.atan2(-dock.dir[1], dock.dir[0]) }
    const poseOf = o => ({ x: o.position.x, y: o.position.y, z: o.position.z, yaw: o.rotation.y })
    // (home is taken: one being loaded, reversing in, or just leaving)
    const homeBusy = v => list.some(u => u !== v && !u.stuck && (u.dockStage === 3 || (!u.dockStage && !u.parked && !u.P.rest && !u.P.leg && (u.s === 0 || (u.dir > 0 && u.s < 13)))))
    let jobP = null, jobT = 0, mode = 'work', loading = null, stopLoads = []
    // one at a time at a tip (where a path ends): the next waits short of it (v.tipQ, at qOf(P).q) until none is
    // turning in, tipping, turning round or on its way out there, and queued ones go in the order they came (v.qAt).
    // Where the path ends along a short dirt spur off the road, they wait on the road before the turn-off, so one never
    // starts to turn in while another is in the spur (one lane), and one coming out must be clear of the turn-off
    const ends = new Map(), _e = [0, 0, 0], quays = new Map()
    let qN = 0
    const endOf = P => { if (!ends.has(P)) { P.side(P.len, 0, _e); ends.set(P, [_e[0], _e[2]]) } return ends.get(P) }
    const starts = new Map(), startOf = P => { if (!starts.has(P)) { P.side(0, 0, _e); starts.set(P, [_e[0], _e[2]]) } return starts.get(P) }
    // (how far along a leg it still holds the stop it set off from: out of its spur and clear of the turn-off)
    const Q0 = P => { let i = 0; while (i < P.n - 1 && P.ids?.[i] === 'field') i++; return Math.min(P.s[i] + DH + 3, 40) }
    const qOf = P => {
      if (!quays.has(P)) {
        let i = P.n - 1; while (i > 0 && P.ids[i - 1] === 'field') i--
        const spur = P.len - P.s[i], short = spur > .5 && spur < 40
        const q = short ? Math.min(P.len - TIPQ, P.s[i] - 12) : P.len - TIPQ
        quays.set(P, { q, inn: P.len - q, out: Math.max(18, short ? spur + DH + 3 : 0) })
      }
      return quays.get(P)
    }
    const tipBusy = v => {
      const e = endOf(v.P)
      return list.some(u => {
        if (u === v || u.stuck || u.parked || u.P.rest || u.P.coffee) return false
        // (turned round onto its next leg there, tipping or being loaded, or on its way out along the spur)
        if (u.P.leg && u.s < Q0(u.P)) { const g = startOf(u.P); if (Math.hypot(g[0] - e[0], g[1] - e[1]) < 20) return true }
        const f = endOf(u.P), left = u.P.len - u.s, Q = qOf(u.P)
        if (Math.hypot(f[0] - e[0], f[1] - e[1]) > 20) return false
        if (u.tipQ) return u.qAt < (v.qAt ?? Infinity)
        return u.dir > 0 ? left < Q.inn + .5 : left < Q.out
      })
    }
    const restFor = m => m === 'break' ? coffee : m === 'tired' ? yard : null
    // each truck has a tip of its own (v.home, an index into paths: the one fewest have when it is bought) and drives
    // only there, but to a building site while there is a job and room there for one more (P.room: out to it or at it).
    // A path with a way home of its own (P.hem: on the E18 and its one-way ramps) is driven out and P.hem back; P.hem
    // runs from home to the same end, so the trip back along it (dir -1) is the way home the right way round
    const homeOf = () => { const n = all_.map((_, k) => list.filter(u => u.home === k).length); return n.indexOf(Math.min(...n)) }
    const atSite = (v, P) => list.filter(u => u !== v && !u.stuck && (u.P === P || u.pending === P) && (u.dir > 0 || P.len - u.s < 30)).length
    const pick = v => jobP && atSite(v, jobP) < (jobP.room ?? 2) ? jobP : all_[v?.home ?? 0]
    // ----- the winter round (legs: fleet.js routes.legs, from one stop to the next) -----
    // In winter, with the gear on and work to do, a truck out with gravel from the yard to its tip (its path, tipKey) goes
    // on from there instead of home: to a snow pile ('pile:'), loaded with snow there; to the snow tip ('snow:', snowAll),
    // where it tips it into the river; then for gravel to the nearer, by the way back to its tip, of the yard (its snow
    // tip's path back, home) and a gravel pit ('pit:'), and from a pit on to its tip. A building site with room, the
    // coffee or the season's end send it home from its tip or the snow tip instead. At each stop it turns round onto its
    // next leg and tips or is loaded there (v.fillKind: the loader there fills it, stopLoads) before it sets off
    const legList = Object.values(legs), legOf = (A, B) => legs[A + ">" + B]
    const stopOf = P => P.leg ? P.to : P.tipKey ? 'tip:' + P.tipKey : P.snowTip ? 'snow:' + P.snowTip : null
    const homeTip = v => all_[v.home ?? 0]?.tipKey
    const roundOn = () => withGear && legList.length > 0 && snowAll.length > 0 && dumperGear(winterNow) && mode === 'work' && !jobP
    const bestLeg = (from, via, last) => {
      let best = null
      for (const L1 of legList) {
        if (L1.from !== from || !L1.to.startsWith(via)) continue
        const L2 = last(L1.to), d = L1.len + (L2?.len ?? Infinity)
        if (L2 && (!best || d < best.d)) best = { P: L1, d }
      }
      return best
    }
    // where a truck at the end of P goes next: { P, s, dir } and what it does there ('tip' or a load kind), or null (as
    // before: back along its own path)
    function nextStop(v, P) {
      const at = stopOf(P), home = homeTip(v)
      if (!at || !home) return null
      const t = at.split(':')[0]
      if (t === 'tip') {
        if (roundOn()) { const b = bestLeg(at, 'pile:', pile => legList.find(Q => Q.from === pile && Q.to.startsWith('snow:'))); if (b) return { P: b.P, s: 0, dir: 1, act: 'tip' } }
        // (summer or home time: from a leg, home along its own tip's path)
        const H = all_[v.home ?? 0], Q = H.hem ?? H
        return P.leg ? { P: Q, s: Q.len, dir: -1, act: 'tip' } : null
      }
      if (t === 'pile') { const Q = legList.find(Q => Q.from === at && Q.to.startsWith('snow:')); if (Q) return { P: Q, s: 0, dir: 1, act: 'snow' } }
      if (t === 'snow') {
        const back = snowAll.find(Q => 'snow:' + Q.snowTip === at)
        const yard = back && { P: back, s: back.len, dir: -1, act: 'tip', d: back.len + all_[v.home ?? 0].len }
        const pit = roundOn() && bestLeg(at, "pit:", p => legOf(p, "tip:" + home))
        if (pit && (!yard || pit.d < yard.d)) return { P: pit.P, s: 0, dir: 1, act: 'tip' }
        return yard
      }
      if (t === "pit") { const Q = legOf(at, "tip:" + home); if (Q) return { P: Q, s: 0, dir: 1, act: dumperLoad(1, false) } }
      return null
    }
    // how far two paths from home run together
    const shared = new Map()
    const prefix = (P, Q) => {
      if (P === Q) return P.len
      let m = shared.get(P); if (!m) shared.set(P, m = new Map())
      if (!m.has(Q)) {
        let s = 0
        for (let i = 0; i < Q.n && Q.s[i] <= P.len; i++) { P.at(Q.s[i], _p); if (Math.hypot(_p[0] - Q.x[i], _p[2] - Q.z[i]) > 2.5) break; s = Q.s[i] }
        m.set(Q, s)
      }
      return m.get(Q)
    }
    const dummy = new THREE.Object3D(); dummy.rotation.order = 'YZX'
    // (coming back over a roundabout: rbacks above)
    for (const P of all_) if (P.hem) P.hem.isHem = true
    // (other ways to the same tips, in the same order, for the trips from now on: shuttle's reroute)
    const newWays = Ps => Object.values(Ps).forEach((P, k) => { if (!all_[k]) return; if (P.hem) P.hem.isHem = true; all_[k] = P })
    const ringK = (P, s, dir) => { if (dir > 0) return 1; const q = rbackAt(P, s); return q ? q.k : 1 }
    // (off: further out to the side of its lane than that, pulled over onto the verge)
    const target = (P, s, dir, m = 1, off = 0) => {
      if (dir < 0 && poseBack(dummy, P, s)) return dummy
      poseOnPath(dummy, P, s, (P.laneAt(s) * m + off) * dir, wb, dir); return dummy
    }
    const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
    // a turn: from where it is now to (P2, s2, dir2): round to face the other way, a three-point turn (threePoint);
    // else (no room for one, or not that much of a turn) a swing round, or reversing out of a bay (back)
    function turn(v, P2, s2, dir2, back = false) {
      if (v.fresh) { v.P = P2; v.s = s2; v.dir = dir2; return } // not on the map yet: no turn to show
      const o = v.obj, B = target(P2, s2, dir2)
      const A = { x: o.position.x, y: o.position.y, z: o.position.z, yaw: o.rotation.y }
      // (out of a bay, P2.backOut: reversing round to the left into the lane in front of it, and forward from there onto
      // its way out)
      const bo = back && P2.backOut
      if (bo && s2 > bo.s) {
        const T = target(P2, bo.s, dir2), Bb = { x: T.position.x, y: T.position.y, z: T.position.z, yaw: T.rotation.y }
        const C = { x: bo.via[0], y: Bb.y, z: bo.via[1], yaw: Math.atan2(-(Bb.z - bo.via[1]), Bb.x - bo.via[0]) }
        const t1 = legTo(A, C, true), t2 = legTo(C, Bb), TT = t1.T + t2.T
        const tp = { T: TT, at: t => { const q = t < t1.T ? t1.at(t) : t2.at(t - t1.T); q.f = clamp(t / TT, 0, 1); return q } }
        v.turn = { A, B: Bb, t: 0, T: TT, tp }; v.P = P2; v.s = bo.s; v.dir = dir2
        return
      }
      const Bp = { x: B.position.x, y: B.position.y, z: B.position.z, yaw: B.rotation.y }
      const tp = !back && threePoint(A, Bp)
      if (tp) v.turn = { A, B: Bp, t: 0, T: tp.T, tp }
      else {
        const lx = -Math.sin(A.yaw), lz = -Math.cos(A.yaw) // the truck's left
        let d = wrap(B.rotation.y - A.yaw)
        const left = (B.position.x - A.x) * lx + (B.position.z - A.z) * lz >= 0
        if (Math.abs(d) > 2.6) d = left ? Math.abs(d) : -Math.abs(d) // a U-turn: round towards the other lane
        v.turn = { A, B: { ...Bp, yaw: A.yaw + d }, t: 0, T: TURN, bulge: (back ? -5 : 4) * Math.abs(d) / Math.PI }
      }
      v.P = P2; v.s = s2; v.dir = dir2
    }
    // send v along Q: straight on if it is on the part Q shares with its path, else back to where Q branches off. Never
    // round in the middle of the road: one on its way out drives on to the end of its way and turns there as it would
    // anyway (P.rest: out of its bay, reversing), and one on its way home on the part they share goes home first
    // (v.viaHome) and out along Q from there
    function reroute(v, Q) {
      const sh = prefix(v.P, Q)
      v.parked = false; v.wait = 0; v.pending = null; v.viaHome = false
      if (v.tip) { v.tip = false; v.obj.userData.tipTo(0) }
      v.fillKind = null
      if (v.s <= sh + .5 && v.dir > 0) v.P = Q
      else { v.pending = Q; v.viaHome = v.dir < 0 && v.s <= sh + .5; if (v.dir > 0 && v.P.rest) turn(v, v.P, v.s, -1, true) }
    }
    // winter gear (dumperGear): fitted at home (v.gear), off again wherever it is when winter ends (thaw), and the loads it
    // takes (dumperLoad; or kind, at a stop of the winter round: gravel there too once winter is over)
    const refit = v => { const w = withGear && dumperGear(winterNow); if (v.gear !== w) { v.gear = w; v.obj.userData.gear?.(w) } }
    const thaw = v => { if (!v.gear || dumperGear(winterNow)) return; refit(v); if (v.obj.userData.load?.visible) v.obj.userData.loadKind?.(null) }
    const fill = (v, site, kind) => {
      const ud = v.obj.userData
      ud.loadKind?.(!withGear || !dumperGear(winterNow) ? null : kind !== undefined ? kind : dumperLoad(winterNow, site))
      ud.load.visible = true
    }
    // home: where to next (the kit: home with it, or off with it to the site, or to fetch it)
    function homeNext(v) {
      let Q = v.pending || pick(v); v.pending = null; v.viaHome = false
      if (kit?.v === v && kit.phase === 'home') endKit()
      else if (kit && !kit.v && mode === 'work' && !Q.rest) {
        if (kit.phase === 'wait' && Q === kit.P) Object.assign(kit, { v, phase: 'out', t: 0, born: worldT })
        else if (kit.phase === 'call') { Q = kit.P; Object.assign(kit, { v, phase: 'fetch', t: 0 }) }
      }
      // (as the tractor while it works for the kit, out and home again; else the dump truck)
      useRig(v, kit?.v === v)
      return Q
    }
    // home (reversed in under the loader): tip what it brought from a building site onto the heap, then load up, unless
    // it is off to a building site next (v.empty: out empty, the excavator there loads it)
    function backHome(v) {
      onHome?.(v)
      refit(v)
      const Q = homeNext(v)
      v.empty = !!Q.job; v.tip = v.obj.userData.load.visible
      v.wait = v.tip ? TIP : v.empty ? 1 : LOADING
      return Q
    }
    const bay = (v, R) => R.find(Q => !list.some(u => u !== v && (u.P === Q || u.pending === Q))) || R[0]
    // ----- the kit (withKit: Box Schakt's): an excavator on a low-loader for a building site -----
    // When a job starts (job), the first truck to set out for the site goes as Box Schakt's Skaanja tractor unit (its own
    // model, v.rig, in place of the dump truck's until it is home again), towing the low-loader (lavett.js) with an
    // excavator on it ('out'). At the end of the way it drops the trailer beside it, swung round to face home ('drop'),
    // the ramps go down and the excavator drives off them to work beside the site ('unload', 'work'), and the ramps come
    // up. When the job is over ('call') the next truck to set out goes there, as the tractor ('fetch'); while it turns
    // round, the ramps go down and the excavator drives back up onto the trailer ('load'), and on its way home the
    // tractor stops in front of the trailer, hitches it ('hitch') and tows it home ('home'), where the excavator is back
    // in the yard (kitAway: one machine fewer there in the meantime)
    const HITCH = KINGPIN * BIG_SIZE, KIT_WB = 7 * BIG_SIZE, PARK_OUT = 4.4, HITCH_T = 2.5, RAMP_T = 1.2, UNLOAD_T = 6 + RAMP_T, LOAD_T = 7
    let kit = null, trailer = null, dig = null
    const kitPose = o => ({ x: o.position.x, y: o.position.y, z: o.position.z, yaw: o.rotation.y, rz: o.rotation.z })
    const setPose = (o, q) => { o.position.set(q.x, q.y, q.z); o.rotation.set(0, q.yaw, q.rz || 0) }
    const onPath = (P, s, off, dir) => { poseOnPath(dummy, P, clamp(s, 0, P.len), off, KIT_WB, dir); return kitPose(dummy) }
    const groundY = (x, z) => L.height(x, z) + .1
    // a point of the trailer, in its own frame, in the world, and its heading there (hitched or not)
    const onTrailer = (x, y) => {
      trailer.updateMatrixWorld(true)
      const p = trailer.localToWorld(_kv.set(x, y, 0)), q = trailer.localToWorld(_kw.set(x + 1, y, 0))
      return { x: p.x, y: p.y, z: p.z, yaw: Math.atan2(-(q.z - p.z), q.x - p.x), rz: Math.atan2(q.y - p.y, Math.hypot(q.x - p.x, q.z - p.z)) }
    }
    const onDeck = () => onTrailer(DECK_X, DECK_Y)
    const yawTo = (a, b) => Math.atan2(-(b.z - a.z), b.x - a.x)
    // the tractor a truck goes as while it works for the kit (v.rig), in its place on the road (rigStep), or back to the
    // dump truck (null)
    const rigs = new Map()
    const useRig = (v, on) => {
      if (on && !v.rig) { v.rig = MODELS.dragbil(list.indexOf(v)); v.rig.userData.kind = kind; root.add(bareOf(v.rig)); rigs.set(v.rig, v) }
      else if (!on && v.rig) { if (v.rig.userData.trailer) hitch(v.rig, null, root); root.remove(v.rig); rigs.delete(v.rig); v.rig = null; v.obj.visible = true }
    }
    function rigStep(v, nightK, t) {
      const o = v.obj, g = v.rig
      o.visible = false
      g.position.copy(o.position); g.rotation.copy(o.rotation)
      articulate(g, v.turn || !v.P ? null : { P: v.P, s: v.s, dir: v.dir, m: v.ovOn ? -1 : 1 })
      headlights(g, nightK, flashOf(v), 0, !v.turn ? groundOf(v.P, v.s, v.dir) : null)
      g.userData.markers?.(v.blinkSide, t)
    }
    function startKit(P) {
      if (!withKit) return
      if (kit && kit.P === P && kit.phase !== 'wait') { kit.over = false; if (kit.phase === 'call') kit.phase = 'work'; return } // (the next stage at the same site)
      if (!trailer) { trailer = MODELS.lavett(); dig = MODELS.digger(); root.add(bareOf(trailer), bareOf(dig)) }
      trailer.visible = dig.visible = false
      // the trailer beside the way (its kingpin; the deck and the ramps behind it, towards the way's end), on the side with
      // room (no road, rail or water there), and the excavator further out
      const sPark = Math.max(HITCH + 2, P.len - 15), clear = q => L.railD(q.x, q.z) > 6 && L.roadD(q.x, q.z) > 1.2 && !L.isWater(q.x, q.z)
      const spots = side => ({ side, park: onPath(P, sPark, side * (P.laneAt(sPark) + PARK_OUT), -1), work: onPath(P, P.len - 3, side * (P.laneAt(P.len - 3) + PARK_OUT + 5), 1) })
      const at = [spots(1), spots(-1)].find(q => clear(q.park) && clear(q.work)) ?? spots(1)
      kit = { P, phase: 'wait', t: 0, sPark, sHitch: sPark - HITCH, ramp: 0, ...at }
    }
    const endKit = () => {
      if (kit?.v?.rig?.userData.trailer) hitch(kit.v.rig, null, root)
      if (trailer) trailer.visible = dig.visible = false
      kit = null
    }
    function kitStep(dt, t) {
      // (trucks gone while they went as the tractor: their tractor with them)
      for (const [g, u] of rigs) if (!list.includes(u)) { if (g.userData.trailer) hitch(g, null, root); root.remove(g); rigs.delete(g) }
      if (!kit || kit.phase === 'wait') return
      const K = kit, v = K.v
      // (its truck sent elsewhere on the way out to fetch it, to coffee or home: another is called)
      if (K.phase === 'fetch' && v && list.includes(v) && !v.stuck && !v.turn && v.P !== K.P) { useRig(v, false); K.v = null; K.phase = 'call'; return }
      // (its truck gone, or sent elsewhere while towing: the kit is back at the yard. Its way home may be another, P.hem)
      if (v && (!list.includes(v) || v.stuck || ((K.phase === 'out' || K.phase === 'home') && v.P !== K.P && !(K.phase === 'home' && v.P === K.P.hem) && !v.turn))) { if (v.rig) useRig(v, false); endKit(); return }
      K.t += dt
      trailer.visible = dig.visible = true
      dig.scale.setScalar(baseOf(dig))
      // (towed: on its tractor, swung by it)
      if ((K.phase === 'out' || K.phase === 'home') && v.rig && v.rig.userData.trailer !== trailer) hitch(v.rig, trailer)
      const ud = dig.userData, work = () => { ud.upper.rotation.y = Math.sin(t * .7) * .9; ud.pose(.15 + Math.sin(t * 1.7) * .3, .9 + Math.sin(t * 1.3) * .45, 1 + Math.sin(t * 1.7 + 1) * .6) }
      // (its marker lamps lit, and its indicators with its tractor's while towed)
      if (v?.rig?.userData.trailer !== trailer) trailer.userData.markers?.(null, t)
      // the ramps: down while the excavator drives off or on, else up
      K.ramp = clamp(K.ramp + ((K.phase === 'unload' && K.t < UNLOAD_T - .4) || K.phase === 'load' ? 1 : -1) * dt / RAMP_T, 0, 1)
      trailer.userData.ramp?.(smooth(0, 1, K.ramp))
      if (K.phase === 'drop') {
        // swung round beside the way while the truck turns, nose towards its side and round
        const f = smooth(0, 1, K.t / K.T), A = K.from, B = K.park, c = Math.cos(Math.PI * f), sn = Math.sin(Math.PI * f)
        const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2, x = mx + (A.x - mx) * c + Math.cos(A.yaw) * sn * 4, z = mz + (A.z - mz) * c - Math.sin(A.yaw) * sn * 4
        let d = wrap(B.yaw - A.yaw); if (Math.abs(d) > 2.6) d = -K.side * Math.abs(d)
        setPose(trailer, { x, y: Math.max(lerp(A.y, B.y, f), groundY(x, z)), z, yaw: A.yaw + d * f, rz: 0 })
        if (K.t >= K.T) {
          setPose(trailer, B); K.phase = 'unload'; K.t = 0; K.v = null; K.deck = onDeck()
          const r = onTrailer(RAMP_FOOT, 0); K.ramp_ = { x: r.x, y: groundY(r.x, r.z), z: r.z }
        }
      }
      if (K.phase === 'out' || K.phase === 'drop' || K.phase === 'home' || K.phase === 'hitch' || K.phase === 'loaded') { setPose(dig, onDeck()); ud.upper.rotation.y = 0; ud.boom.rotation.z = .5 }
      else if (K.phase === 'unload' || K.phase === 'load') {
        // off the back of the trailer down the ramps (once they are down) and to work beside the site, or back up onto it
        const D = K.deck, R = K.ramp_, W = K.work, u = K.t - (K.phase === 'unload' ? RAMP_T : 0), yRW = yawTo(R, W), yWR = yawTo(W, R), U = UNLOAD_T - RAMP_T
        let q
        if (K.phase === 'unload') {
          if (u < 0) q = D
          else if (u < 2.2) { const f = smooth(0, 1, u / 2.2); q = { x: lerp(D.x, R.x, f), y: lerp(D.y, R.y, f), z: lerp(D.z, R.z, f), yaw: D.yaw } }
          else if (u < 3.2) q = { ...R, yaw: D.yaw + wrap(yRW - D.yaw) * smooth(2.2, 3.2, u) }
          else { const f = smooth(3.2, U, u), x = lerp(R.x, W.x, f), z = lerp(R.z, W.z, f); q = { x, y: groundY(x, z), z, yaw: yRW + wrap(W.yaw - yRW) * smooth(U - .6, U, u) } }
          if (u >= U) { K.phase = 'work'; K.t = 0 }
        } else {
          if (u < 1) q = { ...W, y: groundY(W.x, W.z), yaw: W.yaw + wrap(yWR - W.yaw) * smooth(0, 1, u) }
          else if (u < 3.8) { const f = smooth(1, 3.8, u), x = lerp(W.x, R.x, f), z = lerp(W.z, R.z, f); q = { x, y: groundY(x, z), z, yaw: yWR } }
          else if (u < 4.8) q = { ...R, yaw: yWR + wrap(D.yaw - yWR) * smooth(3.8, 4.8, u) }
          else { const f = smooth(4.8, LOAD_T, u); q = { x: lerp(R.x, D.x, f), y: lerp(R.y, D.y, f), z: lerp(R.z, D.z, f), yaw: D.yaw } }
          if (u >= LOAD_T) { K.phase = 'loaded'; K.t = 0 }
        }
        setPose(dig, q); ud.upper.rotation.y *= .9; ud.boom.rotation.z = lerp(ud.boom.rotation.z, .5, .1)
      } else if (K.phase === 'work' || K.phase === 'call' || K.phase === 'fetch') {
        work()
        if (K.phase === 'work' && K.over) K.phase = 'call'
      }
      // the tractor come to fetch it: it stops in front of the trailer on its way home (until the excavator is on), then
      // the trailer is hitched behind it
      // (both ways end at the site: the place is as far from the end of the one it takes home)
      const sHitch = v ? K.sHitch + v.P.len - K.P.len : 0
      if ((K.phase === 'load' || K.phase === 'loaded') && v && v.dir < 0 && !v.turn && v.s <= sHitch + .3) {
        v.s = sHitch; v.wait = Math.max(v.wait, .2)
        if (K.phase === 'loaded') { K.phase = 'hitch'; K.t = 0; K.from = kitPose(trailer); v.wait = HITCH_T + .2 }
      }
      if (K.phase === 'hitch') {
        // (backed onto: the trailer's kingpin to the tractor's fifth wheel, straight behind it)
        const A = K.from, g = v.rig ?? v.obj
        g.updateMatrixWorld(true)
        const p = g.localToWorld(_kv.set(KINGPIN, 0, 0)), B = { x: p.x, y: p.y, z: p.z, yaw: g.rotation.y, rz: g.rotation.z }, f = smooth(0, 1, K.t / HITCH_T)
        setPose(trailer, { x: lerp(A.x, B.x, f), y: lerp(A.y, B.y, f), z: lerp(A.z, B.z, f), yaw: A.yaw + wrap(B.yaw - A.yaw) * f, rz: B.rz * f })
        if (K.t >= HITCH_T) { K.phase = 'home'; K.t = 0; if (v.rig) hitch(v.rig, trailer) }
      }
    }
    return {
      kind, list, reroute: newWays,
      loading: () => loading,
      // the ones being loaded at a stop of the winter round, [{ obj, f, at }] (at: the stop; sites.js: its loader)
      stopLoads: () => stopLoads,
      // job(P, secs): every trip goes along P for that long (a building site), then back to random ones
      job(P, secs) { jobP = P; jobT = secs; startKit(P) },
      // a building site's job over now, if it is still on (the airport's once its terminal goes up): the trucks back to their
      // trips as at the end of its time
      endJob(P) { if (jobP && jobP === P) jobT = 0 },
      // whether a building site is still worked at: its job on, the excavator or its trailer there, or a truck on its way
      // there or back
      atJob: P => !!P && (jobP === P || kit?.P === P || list.some(v => v.P === P || (!!P.hem && v.P === P.hem))),
      // the excavator is away at a building site (Box Schakt's yard shows one machine fewer); the trailer, while out
      kitAway: () => !!kit && kit.phase !== 'wait',
      // (the kit as it is, for the tests: its phase, the truck working for it, the ramps 0 up to 1 down)
      kitState: () => kit && { phase: kit.phase, v: kit.v, ramp: kit.ramp, trailer, dig },
      trailer: () => kit && kit.phase !== 'wait' && trailer?.visible ? trailer : null,
      // back to work: one at a time out of the car park, the bay nearest the road first
      mode(m) {
        const R = restFor(mode)
        if (m === 'work' && R) for (const v of list) v.leave = v.parked ? Math.max(0, R.indexOf(v.P)) * 2.5 : 0
        mode = m
      },
      // (developer mode: put it back on its way home, a little short of it (past the dock's turn-off, where there is
      // one), empty and done with whatever it was doing; it drives in and loads up as after any trip)
      sendHome(obj) {
        const v = list.find(u => u.obj === obj)
        if (!v || v.stuck) return false
        if (kit?.v === v) endKit()
        useRig(v, false)
        const P = all_[v.home] ?? all_[0], Q = P.hem ?? P
        if (v.tip) v.obj.userData.tipTo(0)
        v.obj.userData.load.visible = false
        Object.assign(v, {
          P: Q, dir: -1, s: Math.min(Q.len * .5, (dock ? dock.s : 0) + 16), turn: null, wait: 0, tip: false, tipQ: false, qAt: undefined,
          site: false, fillKind: null, empty: false, parked: false, pending: null, dockStage: 0, leave: 0, ghost: 3, slow: 0, ov: 0, ovOn: false, heldBy: null, fresh: false,
        })
        return true
      },
      // one put down on the road at (x, z), as the shuttles' place: out along the way there that fewest have, its tip from now on
      place(x, z, fresh) {
        const v = fresh ? list.at(-1) : farthest(list.filter(u => !kit || kit.v !== u), x, z)
        if (!v) return null
        const near = all_.map((P, k) => ({ k, ...nearestOn(P, x, z) })), d = Math.min(...near.map(q => q.d))
        if (d > PUT_REACH) return null
        const on = near.filter(q => q.d < d + 2), has = q => list.filter(u => u !== v && u.home === q.k).length
        const q = on.reduce((a, b) => has(b) < has(a) ? b : a), P = all_[q.k]
        useRig(v, false)
        v.obj.userData.tipTo(0); fill(v, false)
        Object.assign(v, {
          P, home: q.k, dir: 1, s: clamp(q.s, .5, P.len - 1), turn: null, wait: 0, tip: false, tipQ: false, qAt: undefined,
          site: false, fillKind: null, empty: false, parked: false, pending: null, viaHome: false, dockStage: 0, leave: 0, ghost: 3, slow: 0, ov: 0, ovOn: false, heldBy: null, fresh: false, stuck: false,
        })
        return v.obj
      },
      // (the map loaded in winter: the gear on at once, wherever they are, not at their next time home; a load on
      // board then the season's. A season that turns in play waits for the yard: refit in backHome)
      regear() {
        for (const v of list) {
          refit(v)
          const ud = v.obj.userData
          if (ud.load.visible && ud.carries !== 'snow') ud.loadKind?.(withGear ? dumperLoad(winterNow, false) : null)
        }
      },
      set(n) {
        n = Math.min(n, max * stress)
        while (list.length < n) {
          const obj = make(list.length), home = homeOf(), P = jobP || all_[home], dir = Math.random() < .5 ? 1 : -1, Q = dir < 0 && P.hem ? P.hem : P
          Object.assign(obj.userData, { kind, born: worldT })
          root.add(bareOf(obj)); all.push(obj)
          list.push({ obj, P: Q, home, s: Math.random() * Q.len, dir, wait: 0, fresh: true })
          refit(list.at(-1))
        }
        while (list.length > n) { const v = list.pop(); root.remove(v.obj); all.splice(all.indexOf(v.obj), 1) }
      },
      update(t, still, dt) {
        // the job is over: back to the usual trips (the ones on their way to the site still go and get their load)
        if (jobP && !still && (jobT -= dt) <= 0) {
          jobP = null
          if (kit?.phase === 'wait') endKit(); else if (kit) kit.over = true
        }
        const k = 1 - Math.exp(-dt * 10)
        loading = null; stopLoads = []
        list.forEach(v => {
          thaw(v)
          if (v.stuck) return
          const o = v.obj, ud = o.userData
          const age = t - ud.born
          if (v.parked || v.turn || v.wait > 0) v.jNext = null
          o.scale.setScalar((age < .6 ? smooth(0, .6, age) : 1) * baseOf(o))
          const R = restFor(mode)
          if (!still && !(mode === 'tired' && !yard.length)) {
            // where to: coffee in the break (or a bay at home when tired), back to work after it
            if (!v.turn && !v.dockStage) {
              if (R?.length && !R.includes(v.P) && !R.includes(v.pending)) reroute(v, bay(v, R))
              else if (mode === 'work' && (v.P.rest || v.pending?.rest) && !((v.leave -= dt) > 0)) reroute(v, pick(v))
            }
            // at home and turning in to be loaded, or loading
            if (v.s === 0 && v.dir > 0 && !v.tip && !v.empty && !v.P.leg && (v.turn || v.wait > 0)) loading = { obj: o, f: v.turn ? 0 : clamp(1 - v.wait / LOADING, 0, 1) }
            if (v.dockStage === 3) loading = { obj: o, f: 0 }
            if (v.turn) {
              if ((v.turn.t += dt) >= v.turn.T) {
                v.turn = null
                if (v.dockStage === 1) v.dockStage = 2
                // (reversed in under the loader: home, loading)
                else if (v.dockStage === 3) { v.dockStage = 0; v.P = backHome(v); v.s = 0; v.dir = 1 }
              }
            } else if (v.dockStage === 2) {
              if (!homeBusy(v)) {
                const B = target(all_[0], 0, 1), Bp = { x: B.position.x, y: B.position.y, z: B.position.z, yaw: B.rotation.y }, tp = legTo(dockPose, Bp, true)
                v.turn = { A: dockPose, B: Bp, t: 0, T: tp.T, tp }; v.dockStage = 3
              }
            } else if (v.wait > 0) {
              v.wait -= dt
              if (v.tip) {
                const f = 1 - v.wait / TIP
                ud.tipTo(Math.sin(Math.PI * clamp(f, 0, 1)))
                if (f > .4 && ud.load.visible) {
                  ud.load.visible = false
                  const bx = o.position.x - Math.cos(o.rotation.y) * 6, bz = o.position.z + Math.sin(o.rotation.y) * 6
                  if (!calm) emit.burst(bx, o.position.y + 1, bz, 14, { color: ud.carries === 'snow' ? 0xf4f8fc : 0x9a8a6a, size: 1.6, grow: 3, life: 1.1, rise: 3, speed: 6, alpha: .85 })
                }
                if (v.wait <= 0) { v.tip = false; ud.tipTo(0); if (v.s === 0 && v.dir > 0 && !v.empty && !v.P.leg) v.wait = LOADING }
              } else if (v.fillKind !== null && v.fillKind !== undefined) {
                // (at a snow pile or a gravel pit: the loader there fills it, a bucketful at a time: stopLoads)
                stopLoads.push({ obj: o, f: clamp(1 - v.wait / SITE_LOAD, 0, 1), at: v.P.from, snow: v.fillKind === 'snow' })
                if (v.wait < SITE_LOAD * .5 && !ud.load.visible) fill(v, false, v.fillKind)
                if (v.wait <= 0) v.fillKind = null
              } else if (v.site) {
                // (at a building site: the excavator fills it, a bucketful at a time)
                if (v.wait < SITE_LOAD * .5 && !ud.load.visible) {
                  fill(v, true)
                  if (!calm) emit.burst(o.position.x - Math.cos(o.rotation.y) * 2, o.position.y + 3, o.position.z + Math.sin(o.rotation.y) * 2, 10, { color: 0x8a7556, size: 1.4, grow: 2.5, life: 1, rise: 2, speed: 4, alpha: .8 })
                }
                if (v.wait <= 0) v.site = false
              } else if (v.s === 0 && v.dir > 0 && !v.empty && !v.P.leg && v.wait < LOADING * .55 && !ud.load.visible) fill(v, false)
            } else if (!v.parked) {
              const P = v.P, ends = Math.min(v.s, P.len - v.s)
              // slower on bends: how much the road turns over the next 12 units
              const d0 = P.dir(v.s, 3, _d0), d1 = P.dir(v.s + v.dir * 12, 3, _d1)
              const bend = Math.acos(clamp(d0[0] * d1[0] + d0[1] * d1[1], -1, 1))
              // and behind another truck going the same way
              const fx = Math.cos(o.rotation.y), fz = -Math.sin(o.rotation.y)
              let follow = 1, why = false, by = null, rs = null
              for (const u of list) {
                if (u === v || u.parked) continue
                const dx = u.obj.position.x - o.position.x, dz = u.obj.position.z - o.position.z
                const along = dx * fx + dz * fz, lat = Math.abs(dx * fz - dz * fx)
                if (along > 0 && along < GAP + 8 && lat < 2.4 && Math.cos(u.obj.rotation.y - o.rotation.y) > .3) { const g = clamp((along - GAP) / 8, 0, 1); if (g < follow) { follow = g; why = false; by = u; rs = 'ahead' } }
              }
              // or anything else in its way (a car, a bus), and at a red light
              if (!(v.ghost > 0)) {
                const g = clamp((clearAhead(o, DH, v, 20) - KEEP) / 8, 0, 1); if (g < follow) { follow = g; why = false; by = block; rs = 'ahead' }
                const g2 = clamp((pathClear(P, v.s, v.dir, DH, v, 22, v.ov > .5 ? -1 : 1) - KEEP) / 8, 0, 1); if (g2 < follow) { follow = g2; why = false; by = pathBy; rs = 'path' }
              }
              // (out passing it goes through a red light rather than stop in the other lane)
              if (!(v.ov > .05) && !(v.boss > 0)) { const Xs = lights.onPath(P); for (const X of Xs) {
                const d = (X.s - v.dir * (X.light.stop + lightBack(Xs, X, v.dir, DH) + DH) - v.s) * v.dir
                if (d > -1 && d < 40 && lights.stop(X.light, X.phase(v.dir), d, v)) { const g = clamp((d - .3) / 14, 0, 1); if (g < follow) { follow = g; why = true; rs = 'light' } }
                else if (d > -1 && d < 30 && (!roomPast(P, X, v.dir, DH, v) || !linkFree(Xs, X, v.dir, DH))) { const g = clamp((d - .3) / 14, 0, 1); if (g < follow) { follow = g; why = true; rs = 'box'; by = roomBy } }
              } }
              // (the blockade on the E18: stopped short of the tractors, or behind the queue there)
              { const gs = sOnPath(P), d = gs == null ? -1 : (gs - v.s) * v.dir - DH; if (d > -1 && d < 34) { const g = clamp((d - 10) / 20, 0, 1); if (g < follow) { follow = g; why = true; rs = 'blockade' } } }
              { const g = ringYield(P, v.s, v.dir, DH, v); if (g < follow) { follow = g; why = true; rs = 'ring'; by = ringBy } }
              { const gj = junctionYield(v, P, v.s, v.dir, DH, speed, dt), gm = mergeYield(v, P, v.s, v.dir, DH, dt), g = Math.min(gj, gm); if (g < follow) { follow = g; why = true; rs = gm < gj ? 'merge' : 'junction' } }
              { const g = bendYield(v, P, v.s, v.dir, DH, dt); if (g < follow) { follow = g; why = true; rs = 'bend'; by = bendBy } }
              if (!why && !(v.ghost > 0) && !P.rest && !P.coffee) follow = passStep(v, o, P, v.s, v.dir, DH, by, follow, dt)
              stallStep(v, follow, dt, rs)
              if (v.jNext) v.jNext.held = follow < .3
              v.root = follow < .3 && why; v.heldBy = follow < .3 && (!why || rs === 'box' || rs === 'ring' || rs === 'bend') ? by : null
              v.why = follow < .3 ? rs : null
              v.legit = v.root || legit(v.heldBy)
              v.slow = follow < .05 && !v.legit ? (v.slow || 0) + dt : 0
              if (givesUp(v, v.slow)) { v.ghost = 3; v.slow = 0; dbgEv('ghost', v) }
              sweepStep(v, rs, by, dt)
              if (v.ghost > 0) v.ghost -= dt
              // (a little quicker to and from the coffee, but never faster than the trucks on the E18; slow near the ends
              // of a trip, a building site or the yard, and in the places paceAt says)
              const hurry = mode === 'break' || P.coffee ? 1.25 : 1
              // (the slowest of these, not all of them at once: together they had it crawl into a yard at a tenth of its pace)
              const slowK = Math.min(clamp(ends / 26, .3, 1), clamp(1 - bend * .45, .4, 1), pacedAt(P, v.s))
              const ds = v.dir * speed * dt * ringK(P, v.s, v.dir) * Math.min(1, hurry * slowK) * easeF(v, follow, dt) * Math.min(1, (withGear ? dumperCap(winterNow, fallNow, v.gear) : capKmh) / VEHICLE_MAX.dumper)
              // home is taken: wait HOLD out until it is free. With a dock: at its turn-off, turn into it if it is free,
              // else wait there
              const docks = dock && v.dir < 0 && !P.rest && !P.yard && kit?.v !== v
              if (docks && v.s > dock.s - .01 && v.s + ds <= dock.s) {
                v.s = dock.s
                if (!list.some(u => u !== v && (u.dockStage === 1 || u.dockStage === 2))) {
                  const A = poseOf(o), tp = legTo(A, dockPose)
                  v.turn = { A, B: dockPose, t: 0, T: tp.T, tp }; v.dockStage = 1
                }
              } else {
                const held = !docks && v.dir < 0 && v.s > HOLD - .01 && v.s + ds < HOLD && list.some(u => u !== v && !u.stuck && !u.parked && !u.P.leg && u.s < HOLD - 7)
                // (the tip is taken: wait short of it (qOf) with the hazards on until it is free)
                const qEnd = qOf(P).q
                v.tipQ = v.dir > 0 && !P.rest && !P.coffee && qEnd > 10 && v.s <= qEnd + .01 && v.s + ds > qEnd && tipBusy(v)
                if (v.tipQ) v.qAt ??= qN++; else if (v.s > qEnd + .01 || v.dir < 0) v.qAt = undefined
                v.s = held ? HOLD : v.tipQ ? qEnd : v.s + ds
                if (held) v.why = 'home'; else if (v.tipQ) v.why = 'tipq'
                v.wt = v.why ? (v.wt || 0) + dt : 0
                if (v.tipQ) { v.root = v.legit = true; v.slow = 0 }
              }
              // (from a bay at home back to work: on home first, to load up)
              if (v.pending && v.dir < 0 && !v.viaHome && !(P.yard && !v.pending.rest) && v.s <= prefix(P, v.pending)) { v.P = v.pending; v.pending = null; v.dir = 1 }
              else if (v.dir > 0 && v.s >= P.len) {
                v.s = P.len
                if (P.rest) v.parked = true
                else {
                  hooks.onTrip(kind, o.position)
                  // (a stop of the winter round: round onto the next leg, and tip or be loaded there)
                  // (on round; off the round (not 'work'), each stop's next leads home. Somewhere else to go that is
                  // not a bay (back to work, from on its way to one): the round is that work)
                  const nx = !P.job && nextStop(v, P)
                  if (nx && v.pending && !v.pending.rest) { v.pending = null; v.viaHome = false }
                  if (nx) {
                    turn(v, nx.P, nx.s, nx.dir)
                    v.tip = nx.act === 'tip' && ud.load.visible
                    v.wait = v.tip ? TIP : nx.act === 'tip' ? dwell * .3 : SITE_LOAD
                    if (nx.act !== 'tip') v.fillKind = nx.act
                  } else { turn(v, P.hem ?? P, (P.hem ?? P).len, -1); v.wait = ud.load.visible ? TIP : dwell * .3; v.tip = ud.load.visible }
                  // (at a building site, out empty: the excavator there loads it, once it is off its trailer)
                  if (P.job && !v.tip && !(kit?.v === v && kit.phase === 'fetch')) { v.site = true; v.wait = SITE_LOAD + (kit?.v === v && kit.phase === 'out' ? UNLOAD_T : 0) }
                  // (towing the kit: it drops the trailer as it turns; come to fetch it: the excavator drives on)
                  if (kit?.v === v && kit.phase === 'out') { if (v.rig) hitch(v.rig, null, root); Object.assign(kit, { phase: 'drop', t: 0, T: v.turn?.T ?? TURN, from: kitPose(trailer) }) }
                  else if (kit?.v === v && kit.phase === 'fetch') Object.assign(kit, { phase: 'load', t: 0 })
                }
              } else if (v.dir < 0 && v.s <= 0) {
                turn(v, backHome(v), 0, 1)
              }
            }
          }
          // the pose: along a turn, else easing towards its place on the path
          const tn = v.turn
          // (off the path, along a turn or in the dock: its axles start afresh behind it when it is back on the path)
          if (tn || v.dockStage === 2) ud.rig = null
          // (its reversing lights lit while it backs: a turn's legs backwards, a swing round backwards (bulge < 0))
          const q = tn?.tp ? tn.tp.at(tn.t) : null
          reversing(o, q ? !!q.back : !!tn && tn.bulge < 0)
          if (q) {
            o.position.set(q.x, Math.max(lerp(tn.A.y, tn.B.y, q.f), L.height(q.x, q.z) + .1), q.z)
            o.rotation.set(0, q.yaw, 0)
          } else if (tn) {
            const f = smooth(0, 1, tn.t / tn.T), c = Math.cos(Math.PI * f), sn = Math.sin(Math.PI * f)
            const mx = (tn.A.x + tn.B.x) / 2, mz = (tn.A.z + tn.B.z) / 2
            const fx = Math.cos(tn.A.yaw), fz = -Math.sin(tn.A.yaw)
            const x = mx + (tn.A.x - mx) * c + fx * sn * tn.bulge, z = mz + (tn.A.z - mz) * c + fz * sn * tn.bulge
            o.position.set(x, Math.max(lerp(tn.A.y, tn.B.y, f), L.height(x, z) + .1), z)
            o.rotation.set(0, tn.A.yaw + (tn.B.yaw - tn.A.yaw) * f, 0)
          } else if (v.dockStage === 2) {
            o.position.set(dockPose.x, dockPose.y, dockPose.z); o.rotation.set(0, dockPose.yaw, 0)
          } else {
            // (queued for a tip on the road: pulled over onto the verge, so the traffic behind it can get by)
            v.pull = clamp((v.pull || 0) + (v.tipQ && v.P.ids[v.P.index(v.s)] !== 'field' ? 1 : -1) * (still ? 1 : dt / PULL_T), 0, 1)
            const T = target(v.P, v.s, v.dir, passLane(v, still ? 0 : dt), PULL * smooth(0, 1, v.pull))
            if (v.fresh) { o.position.copy(T.position); o.rotation.copy(T.rotation); v.fresh = false }
            else {
              o.position.lerp(T.position, k)
              o.rotation.set(0, o.rotation.y + wrap(T.rotation.y - o.rotation.y) * k, lerp(o.rotation.z, T.rotation.z, k))
            }
            // steered by its axles: the front one where the pose puts it in its lane, its axle's way ahead of it (past the
            // path's ends, ahead of the pose); the rear axis dragged after it
            if (ud.axles) {
              const sf = v.s + v.dir * ud.axles[0] * baseOf(o), fx = Math.cos(o.rotation.y), fz = -Math.sin(o.rotation.y)
              let F
              if (sf >= 0 && sf <= v.P.len) { const Q = target(v.P, sf, v.dir, passLane(v, 0), PULL * smooth(0, 1, v.pull)); F = [Q.position.x, Q.position.z] }
              else F = [o.position.x + fx * ud.axles[0] * baseOf(o), o.position.z + fz * ud.axles[0] * baseOf(o)]
              dragAxles(o, F)
            }
          }
          headlights(o, nightK, flashOf(v), 0, !tn && v.dockStage !== 2 ? groundOf(v.P, v.s, v.dir) : null)
          // (winter gear on the road, going at a pace: the plough throws snow off to the right and the spreader scatters
          // salt and sand behind it, a puff every SPRAY seconds)
          const vs = v.ls === undefined || still ? 0 : Math.abs(v.s - v.ls) / Math.max(dt, 1e-3)
          v.ls = v.s
          // (ploughing: on the road with the blade down, its beacon flashing, the snow cleared where it passes; held up in
          // traffic it keeps flashing, and goes on from where it stopped)
          const ploughing = !!v.gear && !tn && !v.parked && !!v.P && v.P.ids?.[v.P.index(v.s)] !== 'field'
          // (its lane, the lane's width, along the stretch the blade went since last time: the other lane is left for
          // the way back or another truck)
          if (ploughing && roadSnow && !still) {
            const sb = clamp(v.s + v.dir * DH * .5, 0, v.P.len), ln = v.P.laneAt ? v.P.laneAt(sb) : 1.3
            const s0 = v.plS != null && v.plP === v.P && Math.abs(v.plS - sb) < 30 ? v.plS : sb
            v.P.side(s0, ln * v.dir, _pa); v.P.side(sb, ln * v.dir, _pb)
            roadSnow.ploughLane(_pa[0], _pa[2], _pb[0], _pb[2], _pa[1], _pb[1])
            v.plS = sb; v.plP = v.P
          } else v.plS = null
          if (v.gear && !calm && !tn && vs > 2 && vs < 60 && v.P.ids?.[v.P.index(v.s)] !== 'field' && (v.spray = (v.spray ?? 0) - dt) <= 0) {
            v.spray = SPRAY
            const c = Math.cos(o.rotation.y), sn = Math.sin(o.rotation.y), y = o.position.y
            emit.burst(o.position.x + c * DH + sn * 2, y + .6, o.position.z - sn * DH + c * 2, 3, { color: 0xf4f8fc, size: 1.2, grow: 2, life: .8, rise: 2, speed: 5, alpha: .8 })
            emit.burst(o.position.x - c * DH, y + .8, o.position.z + sn * DH, 2, { color: 0xd8d4cc, size: .6, life: .5, rise: .5, speed: 4, alpha: .7 })
          }
          // (hazards on while it turns round at the tip loaded, and while it tips; else its indicators coming up to a turn,
          // none parked in the yard; the marker lamps stay lit)
          const haz = !still && !!(v.tip || v.tipQ || (!!v.turn && ud.load.visible && v.s > 0))
          ud.hazard?.(haz, t, ploughing)
          v.blinkSide = haz ? 2 : v.parked ? null : tn || v.dockStage || !v.P ? 0 : blinkSide(turnsCached(v.P), v.s, v.dir)
          ud.markers?.(v.blinkSide, t)
          if (v.rig) rigStep(v, nightK, t)
        })
        if (!still) kitStep(dt, t)
      },
    }
  }
  const _d0 = [0, 0], _d1 = [0, 0], _kv = new THREE.Vector3(), _kw = new THREE.Vector3()
  // a fleet with no route on this map (Lovisa has no depot, Box Schakt or bus line): never drives
  const idle = kind => ({ kind, list: [], set() {}, place: () => null, update() {}, job() {}, atJob: () => false, mode() {}, loading: () => null, kitAway: () => false, trailer: () => null })
  const trucks = infra.routes.lastbil ? shuttle('lastbil', infra.routes.lastbil, i => MODELS.lastbil(i), { speed: kmh(VEHICLE_MAX.lastbil), dwell: 3, park: 14, wb: 7, max: MAP_CAP.lastbil, pace: true }, infra.routes.lastbilHem) : idle('lastbil')
  // Näste's own tankers (the same model as the player's): one a bay of the refinery's truck terminal (fleet.js routes.naste), always out, loading at
  // their bay (park) and off the board with gasoline and diesel through the refinery's gate
  const naste = infra.routes.naste ? shuttle('naste', infra.routes.naste, i => MODELS.lastbil(i), { speed: kmh(VEHICLE_MAX.naste), dwell: 3, park: 40, wb: 7, max: infra.routes.naste.length, pace: true }, infra.routes.nasteHem) : idle('naste')
  naste.set(infra.routes.naste?.length ?? 0)
  // Box Schakt's dump trucks. jok: which of them (by purchase order) carry Jokerit's sticker; once Jokerit is bankrupt
  // (bust) they keep it until they are next back at the yard. destroy(i): Pedro sabotages truck i: it leaves the fleet
  // at once (game.js has already taken it off the count, and moved the later ones up), burns where it stands for
  // WRECK seconds and is gone.
  let jokBust = false
  const WRECK = 14, wrecks = []
  const dumpers = infra.routes.dumpers ? roam('dumper', infra.routes.dumpers, i => MODELS.dumper(i), {
    speed: kmh(VEHICLE_MAX.dumper), dwell: 5, wb: 6, max: MAP_CAP.dumper, coffee: infra.routes.coffee, yard: infra.routes.yard, kit: true, dock: infra.routes.dock, gear: true, snow: infra.routes.snowTips, legs: infra.routes.legs,
    // back at the yard: Jokerit's sticker comes off once the club is gone
    onHome(v) { if (jokBust && v.obj.userData.jokerit) v.obj.userData.setSponsor(false) },
  }) : idle('dumper')
  dumpers.sponsors = (jok, bust) => {
    jokBust = !!bust
    dumpers.list.forEach((v, i) => {
      const ud = v.obj.userData
      if (!v.sponsored) { v.sponsored = true; ud.setSponsor(jok.includes(i) && !bust) }
      else if (!bust && jok.includes(i) && !ud.jokerit) ud.setSponsor(true)
    })
  }
  const charred = standardMat({ color: 0x2a2624, roughness: 1 })
  dumpers.destroy = i => {
    const v = dumpers.list[i]
    if (!v) return null
    dumpers.list.splice(i, 1); all.splice(all.indexOf(v.obj), 1)
    const o = v.obj
    // (out as the tractor for the excavator's trailer: the truck itself is what burns. kitStep takes its tractor away)
    o.visible = true; v.rig = null
    // pushed onto the verge, out of the other trucks' way
    o.position.x += Math.sin(o.rotation.y) * 6; o.position.z += Math.cos(o.rotation.y) * 6; o.position.y -= .3
    const { x, y, z } = o.position
    if (o.userData.beam) { o.remove(...o.userData.beam, ...o.userData.flare); o.userData.beam = null } // (no lights on a wreck)
    o.traverse(m => { if (m.isMesh) m.material = charred })
    o.rotation.z += .12
    emit.burst(x, y + 2, z, 26, { color: 0xff8a2a, size: 2.4, grow: 5, life: 1.2, rise: 8, speed: 12, bright: true, alpha: 1 })
    const fire = emit.add({ x, y: y + 3, z, rate: 10, size: 2, grow: 3, life: .9, color: 0xff9a3a, rise: 6, drift: 1, alpha: .9, bright: true, on: true })
    const smoke = emit.add({ x, y: y + 4, z, rate: 6, size: 3, grow: 12, life: 3.5, color: 0x3a3532, rise: 5, drift: 2, alpha: .6, on: true })
    wrecks.push({ o, fire, smoke, t: 0 })
    return o
  }
  const updateWrecks = dt => {
    for (let k = wrecks.length - 1; k >= 0; k--) {
      const w = wrecks[k]
      w.t += dt
      if (w.t > WRECK * .6) w.fire.on = false
      if (w.t > WRECK) { emit.remove(w.fire); emit.remove(w.smoke); root.remove(w.o); wrecks.splice(k, 1) }
    }
  }
  // Lovisa's rubbish trucks: in from Borgå to tip at Valkom (infra.routes.sopbil); a while off the board between trips
  const sopbil = infra.routes.sopbil ? shuttle('sopbil', infra.routes.sopbil, () => MODELS.sopbil(), { speed: kmh(VEHICLE_MAX.sopbil), dwell: 0, park: 12, wb: 6.6, max: MAP_CAP.sopbil, pace: true }, infra.routes.sopbilHem) : idle('sopbil')
  const buses = infra.routes.buss ? shuttle('buss', infra.routes.buss, () => MODELS.buss(), { speed: kmh(VEHICLE_MAX.buss), dwell: 3, park: 6, wb: 6.6, max: infra.routes.buss.length }, infra.routes.bussHem) : idle('buss')

  // ----- tractors working the fields around Tjusterby (or round the map's home) -----
  // each up and down its own field in rows, turning on the headland at each end (game.js fieldRows), at TRACTOR_V,
  // cutting its crop with the header on its front (cropplan.js, crops.js)
  const TRACTOR_V = kmh(15)
  // (L.tended grows as the player puts tractors on other fields, index.js tend: the first `base` are tilled from the start)
  const tilled = L.tended ?? tendedFields(L.fields, L.map.home), base = L.tendedBase ?? tilled.length, rounds = []
  const roundOn = k => rounds[k] ??= { f: tilled[k].f, P: new Path([...tilled[k].P, tilled[k].P[0]], null) }
  const nearestS = (P, x, z) => { let s = 0, best = Infinity; for (let u = 0; u < P.len; u += 2) { P.at(u, _tp); const d = (_tp[0] - x) ** 2 + (_tp[2] - z) ** 2; if (d < best) { best = d; s = u } } return s }
  const tractors = []
  let turbo = false
  const _tp = [0, 0, 0], _td = [0, 0]
  const tractorFleet = {
    // for the crops: how far each has driven since the game began, and where each started ({ s0: where on its round the field's first
    // place is, from: how far they had driven as the one in each place started, null for none there }). A field's places are evenly
    // far apart on its round, as many as it has room for (cropplan.js roomOn)
    // (starts: by field, null where no tractor works)
    round: 0, starts: [],
    // spots: where the player has put them down ({ x, z, id }, any number of them), each on a field of L.tended; the rest of the n
    // work the first fields that are free
    set(n, spots = []) {
      const want = [], on = k => want.filter(w => w.k === k).length
      for (const p of spots.slice(0, n)) { const k = tilled.findIndex(q => inField(q.f, p.x, p.z)); if (k >= 0 && on(k) < roomOn(tilled[k].f)) want.push({ k, p, id: p.id ?? null }) }
      for (let k = 0, left = Math.min(n - want.length, MAP_CAP.traktor * stress); k < base && left > 0; k++) if (!on(k)) { want.push({ k, p: null, id: null }); left-- }
      for (let i = tractors.length - 1; i >= 0; i--) {
        const v = tractors[i]
        if (want.some(w => w.k === v.k && w.id === v.id)) continue
        tractors.splice(i, 1); root.remove(v.obj); all.splice(all.indexOf(v.obj), 1)
        const st = this.starts[v.k], from = st.from.with(v.place, null)
        this.starts[v.k] = from.some(x => x != null) ? { s0: st.s0, from } : null
      }
      while (this.starts.length && !this.starts.at(-1)) this.starts.pop()
      for (const { k, p, id } of want) {
        if (tractors.some(v => v.k === k && v.id === id)) continue
        const { f, P } = roundOn(k), st = this.starts[k], room = roomOn(f), obj = MODELS.traktor()
        Object.assign(obj.userData, { kind: 'traktor', born: worldT })
        const tool = header(), reel = tool.userData.reel
        tool.scale.z = rowPlan(f).g / ROW_GAP
        obj.add(tool)
        root.add(bareOf(obj)); all.push(obj)
        // (one put down starts where it was put; those there from the start have been round their fields already)
        const wrap = s => (s % P.len + P.len) % P.len, put = p && worldT >= 1 ? wrap(nearestS(P, p.x, p.z) - worldT * TRACTOR_V) : null
        // (the others on the field keep going: this one takes the free place nearest to where it was put)
        const first = st?.s0 ?? put ?? ((k * GOLD) % 1) * P.len, at = j => wrap(first + j * P.len / room), off = j => { const d = Math.abs(at(j) - put); return Math.min(d, P.len - d) }
        let place = -1
        for (let j = 0; j < room; j++) if (st?.from[j] == null && (place < 0 || put != null && off(j) < off(place))) place = j
        const s0 = at(place)
        obj.userData.thing = p?.id ?? null
        tractors.push({ obj, P, tool, reel, s0, k, id, place, puff: 0 })
        while (this.starts.length < k) this.starts.push(null)
        this.starts[k] = { s0: first, from: (st?.from ?? Array(room).fill(null)).with(place, worldT < 1 ? -P.len : worldT * TRACTOR_V) }
      }
    },
    update(t, still, dt) {
      this.round = still ? 0 : t * TRACTOR_V
      for (const v of tractors) {
        if (v.stuck) continue
        const P = v.P, s = (v.s0 + this.round) % P.len
        // (nothing to cut in winter)
        v.tool.visible = winterNow < .5
        v.reel.rotation.z = -this.round * .9 % (Math.PI * 2)
        P.at(s, _tp); const d = P.dir(s, 1.5, _td), x = _tp[0], z = _tp[2]
        const fx = d[0] * 1.6, fz = d[1] * 1.6
        const yf = L.height(x + fx, z + fz), yr = L.height(x - fx, z - fz)
        v.obj.position.set(x, (yf + yr) / 2, z)
        v.obj.rotation.set(0, -Math.atan2(d[1], d[0]), Math.atan2(yf - yr, 3.2))
        const age = t - v.obj.userData.born
        v.obj.scale.setScalar((age < .6 ? smooth(0, .6, age) : 1) * baseOf(v.obj))
        headlights(v.obj, nightK, 0, 0, nightK > .05 ? (gd => L.height(x + d[0] * gd, z + d[1] * gd)) : null)
        if (!still && (v.puff -= dt) < 0) {
          v.puff = turbo ? .25 : .9
          emit.puff(x + fx * .8, v.obj.position.y + 4.2, z + fz * .8, { size: turbo ? 2.4 : 1.4, grow: 5, life: 1.6, color: turbo ? 0x555555 : 0x9a9a9a, rise: 3 })
        }
      }
    },
    setTurbo(on) { turbo = on },
  }

  // ----- background traffic (instanced) -----
  // Each car drives a tour of its own (traffic.js): through the junctions, round at dead ends, and on and off the board
  // only at its edge. It keeps its distance from whatever is ahead of it in its lane (another car, the blockade), slows
  // for bends, and at night some of the cars are left out: they fade out, or in, where they are.
  const closed = infra.closed ?? new Set(), r = rng(99), cars = []
  // the villagers' road blocks (setBlocks): where on the streets, for the tours (traffic.js bars), and the crowd on the road
  // as one of the movers, across it, for everything that drives to stop short of
  const bars = [], crowds = []
  const barAt = (P, i) => bars.some(b => b.id === P.rid[i] && Math.abs(P.x[i] - b.x) + Math.abs(P.z[i] - b.z) < 6)
  // (the bays taken in a car park: by the cars bound for each or standing in it, not yet backing out)
  const taken = lot => {
    const m = new Map()
    for (const c of cars) { const pk = c.P?.park; if (pk?.lot === lot && c.parkP !== c.P) m.set(pk.bay, (m.get(pk.bay) ?? 0) + 1) }
    return m
  }
  // (the map's road cars could drive trips, weighing the small streets CAR_SMALL times (traffic.js trips). Off for
  // now, CAR_TRIPS: issue #190's benchmark found that sending the cars along the main roads overloads the side
  // junctions on Västra Mannerheimleden, from about 3% of vehicle time held up to over 20%; on again once they can
  // take it)
  const CAR_SMALL = 1.5, CAR_TRIPS = false
  const TRIPS = { ...(CAR_TRIPS && L.roadWeight ? { weight: id => L.roadWeight(id) > 1 ? CAR_SMALL : 1, trips: true } : {}), limit: L.speedLimit, bars }
  yield
  let TR = traffic(L.net, closed, L.map.parks, taken, L.map.works ?? [], TRIPS)
  yield
  {
    // (a map may ask for fewer: carEvery, a car each so many units of street, none on a street shorter; the simplified
    // map has nine times the streets)
    const every = L.map.carEvery, perRoad = o => every ? Math.round(o.len / every / 2) * 2 : Math.ceil(Math.max(2, o.len / 200) / 2) * 2
    const road = Object.values(L.net.graph.roads).filter(o => o.kind !== 'e18').reduce((a, o) => a + perRoad(o), 0)
    const e18 = L.net.graph.roads.e18 || every && Object.values(L.net.graph.roads).some(o => o.kind === 'e18') ? 14 : 0
    for (let i = 0; i < e18 + road; i++) cars.push({ kind: i < e18 ? 'e18' : 'road', vf: .9 + r() * .2, k: 0, v: 0, s: 0, P: null, fade: 0, on: false, x: 0, y: 0, z: 0, hx: 1, hz: 0, wait: 0, ghost: 0, ni: 0, mine: [], by: -1, hid: false, td: 0, slot: -1, think: true, tP: null, freeS: 1e9, ahead: null, abox: null })
  }
  // The raggare (RAGG_KINDS, a car each, main board only): idle until a meetup (meetStep), when each drives in from an
  // edge of the board to Kungsporten by the shortest way (TR.toLot), cruising slowly (vf), parks in a meet bay of its own
  // (KUNGS_MEET) for the meetup, and leaves the nearest way. They are cars like the others (out at night too, k 0), each
  // drawn as a model of its own (c.model, raggCar) in place of its instance
  const RAGG_KINDS = L.map.id === 'main' ? ['yank', 'golf', 'volvo', 'lada', 'corolla'] : []
  for (const kind of RAGG_KINDS) cars.push({ kind: 'road', ragg: kind, vf: .62 + r() * .1, k: 0, v: 0, s: 0, P: null, meetP: null, fade: 0, on: false, x: 0, y: 0, z: 0, hx: 1, hz: 0, wait: 0, ghost: 0, ni: 0, mine: [], by: -1, hid: false, td: 0, slot: -1, think: true, tP: null, freeS: 1e9, ahead: null, abox: null })
  // The commuters: a car for each staff bay of a car park (lot.staff, kept out of lot.free) and one more, each driving
  // in from home to work by day (TR.toLot, into a staff bay that is free), standing there WORK_T s and driving home
  // again, where it stays HOME_T s. Home is for now the nearest edge of the board (toLot's way out); once the map has
  // yards, see docs/architecture/traffic.md. They don't set off at night (nightK), and are out at night
  // too (k 0), so a car parked at work stays there.
  const WORK_T = [240, 480], HOME_T = [40, 120]
  const rc = rng(103)
  for (const lot of L.map.parks ?? []) for (let k = 0; k <= (lot.staff?.length ?? -1); k++) {
    cars.push({ kind: 'road', job: lot, vf: .9 + rc() * .2, k: 0, v: 0, s: 0, P: null, fade: 0, on: false, x: 0, y: 0, z: 0, hx: 1, hz: 0, wait: 2 + cars.length % 7 * 6 + rc() * 4, ghost: 0, ni: 0, mine: [], by: -1, hid: false, td: 0, slot: -1, think: true, tP: null, freeS: 1e9, ahead: null, abox: null })
  }
  // debug mode's stress test: STRESS_MAX - 1 more of each road car, each on the road only while stress is at least its
  // spare (2, 3, …); off the board otherwise
  {
    const base = cars.filter(c => !c.ragg && !c.job)
    for (let sp = 2; sp <= STRESS_MAX; sp++) for (const c of base) cars.push({ kind: c.kind, spare: sp, vf: .9 + rc() * .2, k: 0, v: 0, s: 0, P: null, fade: 0, on: false, x: 0, y: 0, z: 0, hx: 1, hz: 0, wait: 0, ghost: 0, ni: 0, mine: [], by: -1, hid: false, td: 0, slot: -1, think: true, tP: null, freeS: 1e9, ahead: null, abox: null })
  }
  // at night only the cars with k below the night's share drive (see updateCars)
  const rk = rng(101)
  for (const c of cars) c.k = c.ragg || c.job ? 0 : c.spare ? rc() : rk()
  // a share of them are old cars, with warm lamps (TONE); the raggare's are all old
  const ro = rng(102)
  for (const c of cars) c.old = !!c.ragg || (c.spare || c.job ? rc() : ro()) < OLD_SHARE
  // The models (car.js ROAD_MODELS): the old cars, with warm halogen lamps, the Oktania or the Baris, the modern ones,
  // with white LEDs, the Bassat, the Busaru or the Baris (c.mi, picked once: roadModel; c.li its front lamps, lampSet). Each model's paint (tinted per car), rest (in its own colours)
  // and tail lamps stand on one matrix buffer of its own, holding only the cars of that model that are on show, one after
  // another (packCars): what isn't there costs the GPU nothing. The beams and the wet streaks stand on one buffer for all
  // (carBeam's), a place for each car, at zero while it is off the road
  const rm = rng(103)
  for (const c of cars) { c.mi = roadModel(c.old, c.spare || c.job ? rc() : rm()); c.li = c.ragg ? 0 : lampSet(c.mi, c.old) }
  const ZERO = new THREE.Matrix4().makeScale(0, 0, 0)
  const BLINK_HZ = 1.5, BLINK_MAT = standardMat({ color: 0xffa020, emissive: 0xff8a00, emissiveIntensity: 3, roughness: .4, side: THREE.DoubleSide })
  // (packed: as many as shown; at least one, at zero, so its shaders are ready before the first car)
  const packed = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); m.setMatrixAt(0, ZERO); m.count = 1; m.frustumCulled = false; m.userData.dynamic = true; return m }
  const MODS = ROAD_MODELS.map(({ M }, mi) => {
    const n = cars.filter(c => c.mi === mi && !c.ragg).length
    const paint = packed(M.paint, bareMat(MAT.vcShiny), n), rest = packed(M.rest, bareMat(MAT.vcCar), n), rear = packed(M.lamps.rear, MAT.red, n)
    rest.instanceMatrix = rear.instanceMatrix = paint.instanceMatrix
    paint.castShadow = true; rest.castShadow = false
    paint.setColorAt(0, new THREE.Color())
    // its indicators (the right's; mirrored for the left), while lit
    const blink = packed(M.blink, BLINK_MAT, n)
    blink.raycast = noPick
    // (who: the car in each place, for its paint)
    return { M, paint, rest, rear, blink, n: 0, lit: 0, who: [], front: M.head.x, lamp: [M.head.x, M.head.y] }
  })
  yield
  const modOf = c => MODS[c.mi]
  // the front lamps: each model's, warm for the old cars and white for the modern ones (car.js LAMP_SETS), each car in
  // one and hidden in the others, and each dimmed to parking lights (a car standing in its bay, c.pk past half: PARK)
  const NM = LAMP_SETS.length
  const carLampMs = [false, true].flatMap(park => LAMP_SETS.map(([mi, old], li) => packed(ROAD_MODELS[mi].M.lamps.front, lampMat(old, park), cars.filter(c => c.li === li).length)))
  const lampN = carLampMs.map(() => 0)
  // (the beams: as the Bassat's lamps lie, near enough for all)
  const HEAD = carModel(false).head
  const carBeamMat = beamMat(), carBeam = new THREE.InstancedMesh(beamInstanced(beamPair(HEAD.x, HEAD.z), carBeamMat, cars.length), carBeamMat, cars.length); carBeam.raycast = noPick; carBeam.visible = false; carBeam.frustumCulled = false
  // a car's beam: its tone, put out as it parks (additive: darker is dimmer)
  const _tone = new THREE.Color(), beamTone = c => _tone.set(c.old ? TONE.old.beam : TONE.modern.beam).multiplyScalar(1 - (c.pk || 0))
  yield
  const palette = [0xc8312a, 0xf4f4f2, 0x2f6fb3, 0x1d1f21, 0x9aa3a8, 0xe4b45c, 0x3d7a4d, 0x7a2f5a, 0xdfe4e6]
  cars.forEach((c, i) => { c.col = new THREE.Color((c.spare || c.job ? rc : r).pick(palette)); carBeam.setColorAt(i, beamTone(c)) })
  carBeam.userData.dynamic = true
  // their lights' streaks on a wet road at night (glints.js), standing where the cars do
  const carWet = new THREE.InstancedMesh(carStreaks(), carStreakMat(), cars.length)
  carWet.instanceMatrix = carBeam.instanceMatrix; carWet.visible = false; carWet.frustumCulled = false
  carWet.userData.dynamic = true; carWet.raycast = noPick
  root.add(...MODS.flatMap(m => [m.paint, m.rest, m.rear, m.blink]), ...carLampMs, carBeam, carWet)
  // the cars on show, from the beams' buffer into their models' (dark(x, z): not where the map is black, unseen.js)
  const copyCar = (to, n, from, i, side = 1) => {
    const a = to.instanceMatrix.array, b = from.instanceMatrix.array
    for (let k = 0, p = n * 16, q = i * 16; k < 16; k++) a[p + k] = b[q + k]
    if (side < 0) for (let k = 8; k < 11; k++) a[n * 16 + k] = -a[n * 16 + k] // (mirrored across the car)
  }
  // (still none of them: nothing to send)
  const filled = (mesh, n) => { if (!n && mesh.userData.none) return; mesh.userData.none = !n; if (!n) mesh.setMatrixAt(0, ZERO); mesh.count = n || 1; mesh.instanceMatrix.needsUpdate = true }
  function packCars() {
    for (const m of MODS) m.n = m.lit = 0
    lampN.fill(0)
    const at = carBeam.instanceMatrix.array
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i]
      if (c.hid || c.model || L.dark?.(c.x, c.z)) continue
      // (not there yet, or gone: at no size)
      if (!at[i * 16] && !at[i * 16 + 2]) continue
      const m = modOf(c), n = m.n++, l = (c.pk > .5 ? NM : 0) + c.li
      copyCar(m.paint, n, carBeam, i)
      if (m.who[n] !== c) { m.who[n] = c; m.paint.setColorAt(n, c.col); m.paint.instanceColor.needsUpdate = true }
      copyCar(carLampMs[l], lampN[l]++, carBeam, i)
      if (c.blOn) copyCar(m.blink, m.lit++, carBeam, i, c.blOn)
    }
    for (const m of MODS) { filled(m.paint, m.n); m.rest.count = m.rear.count = m.paint.count; filled(m.blink, m.lit) }
    carLampMs.forEach((l, k) => filled(l, lampN[k]))
  }
  for (const c of cars) if (c.ragg) { c.model = raggCar(c.ragg, r); c.model.visible = false; root.add(bareOf(c.model)) }
  yield
  const dummy = new THREE.Object3D(); dummy.rotation.order = 'YZX'
  const CAR_L = 4.6 * CAR_SIZE, CAR_HW = .95 * CAR_SIZE, CAR_ACC = 6, DEC = 14, FOLLOW_B = 4
  // a car on show, or coming: one that is going (at night) counts until it is half gone
  const shown = c => c.on || c.fade > .5
  // is anyone (shown or coming, or just anyone at all) within d of (x, z)?
  const crowded = (x, z, d, self, all = false) => cars.some(o => o !== self && o.P && !(o.wait > 0) && (all || o.fade > 0 || o.on) && Math.hypot(o.x - x, o.z - z) < d)
  // a commuter's way to work: by day, from an edge into a free staff bay of its car park for WORK_T s, and home again (null
  // at night, or with every staff bay taken: it waits at home)
  const toWork = c => {
    if (nightK > .4) return null
    const lot = c.job, busy = taken(lot), bay = lot.staff.find(b => !busy.get(b))
    if (bay == null) return null
    const P = TR.toLot(lot, bay, WORK_T[0] + r() * (WORK_T[1] - WORK_T[0]), r)
    if (P) P.job = true
    return P
  }
  // the board starts with the cars spread along the roads, none on top of another
  for (const c of cars) {
    if (c.ragg || c.job || c.spare) continue
    yield
    for (let k = 0; k < 12; k++) {
      c.P = TR.anywhere(c.kind, r) ?? TR.fromEdge(c.kind, r)
      if (!c.P) break
      const p = c.P.at(0)
      c.x = p[0]; c.y = p[1]; c.z = p[2]
      if (!crowded(c.x, c.z, 12, c, true)) break
    }
    c.v = c.P ? Math.min(c.P.vcap[0] * c.vf, capU) : 0
  }
  // the blockade on a tour: how far along it the cars stop (on the E18 near the gate), cached per tour
  let gateGen = 0
  const gateOn = P => {
    if (P.gateGen === gateGen) return P.gateS
    P.gateGen = gateGen; P.gateS = null
    if (!gate) return null
    let bd = 14
    for (let i = 0; i < P.n; i++) if (P.onE18[i]) { const d = Math.hypot(P.x[i] - gate.x, P.z[i] - gate.z); if (d < bd) { bd = d; P.gateS = P.s[i] } }
    return P.gateS
  }
  const STOP = 15
  // Junctions: a car about to drive into one claims it, if nobody is in it who would get in its way (anyone, but for
  // cars going straight on along the same road), and otherwise waits short of it. It only claims it with nobody in its
  // lane between it and the junction (free: how far it can go), so one that has waits for nobody. Returns how far it
  // may go now. Cars not on show (at night) and ones driving through others (ghost) neither claim nor wait.
  // A car that has waited a while goes next: nobody else may claim the junction until it has (prio).
  const claims = new Map() // node -> the cars in it, each with its pass { thru }
  const prio = new Map() // node -> the car that has waited longest, once that is over PATIENCE
  const PATIENCE = 1.5, CAR_PATIENT = 10
  // (mine: the passes a car has claimed, in order; claims: node -> Map(car -> its pass there))
  const drop = (c, J) => { claims.get(J.node)?.delete(c); c.mine = c.mine.filter(K => K !== J) }
  const take = (c, J) => { if (!claims.has(J.node)) claims.set(J.node, new Map()); claims.get(J.node).set(c, J); c.mine.push(J) }
  // (does it still wait for its turn there? Not one towed, faded out for the night, or driving through)
  const waitsAt = (f, node) => !!f?.P && !f.stuck && !(f.wait > 0) && !(f.ghost > 0) && shown(f) && f.P.nodes[nextOpen(f)]?.node === node
  const release = c => { for (const J of c.mine) claims.get(J.node)?.delete(c); c.mine = [] }
  // the next junction on c's tour it has not claimed (one it has may be followed by another close behind)
  const nextOpen = c => { const N = c.P.nodes; let k = c.ni; while (k < N.length && (c.s > N[k].sOut || c.mine.includes(N[k]))) k++; return k }
  // At a roundabout a car coming in (c, by pass J) gives way to every car that will pass its way in before leaving the
  // ring and would be there before c is well on to it (whether on the ring or still coming in itself), and to any
  // right at its way in; and to those going out by its own road, close by: they swing across its way in. The cars on
  // the ring keep their distance from each other as on any road.
  const TAU = Math.PI * 2, mod = a => ((a % TAU) + TAU) % TAU
  const ringClash = (c, J) => (o, K) => {
    const rb = J.node.ring, rl = (rb.ro + rb.ri) / 2, mine = Math.abs(mod(K.aOut - J.aIn + 1) - 1) < .7
    if (o.s > K.sB) return mine && o.s < K.sB + 7 // (on its way out)
    let d, reach // how far o has to go to c's way in, and whether it gets there
    if (o.s < K.sA) {
      const u = mod(K.aIn - J.aIn)
      if (u < .15) return false // (the same way in: behind or ahead of c in its lane)
      d = K.sA - o.s + Math.min(u, mod(K.aIn - K.aOut)) * rl; reach = u <= mod(K.aIn - K.aOut) || mine
    } else {
      const th = Math.atan2(o.z - rb.at[1], o.x - rb.at[0]), u = mod(th - J.aIn)
      if (u > TAU - .3) return true
      d = u * rl; reach = u <= mod(th - K.aOut) || (mine && u < 1.2)
    }
    return reach && d / Math.max(o.v, 5) < (J.sA - c.s) / Math.max(c.v, 3) + 2.2
  }
  // (no room just past its way out of the ring, J.sB, for c: a car standing there or a truck or bus in the way. It
  // would stop on the ring, and the ring, full, stops every way in: so it waits at the give-way line instead)
  const _e = [0, 0, 0]
  // (sB is on the ring's middle line: from there out over its edge and a car's length and a gap beyond, and RING_CLEAR
  // more: one stopped right at the edge would stand in the way of those going on round, a truck's swing especially)
  // (one crawling there, slower than EXIT_CRAWL, counts as standing: a queue that still rolls stops a moment later)
  const RING_CLEAR = 2.5, EXIT_CRAWL = 4
  function exitFull(c, J) {
    // (and a car's room more for each one already on the ring for the same way out: they get there first)
    let ahead = 0
    for (const [o, K] of claims.get(J.node) ?? []) if (o !== c && K.aOut != null && Math.abs(mod(K.aOut - J.aOut + 1) - 1) < .3) ahead++
    const rb = J.node.ring, reach = rb.ro - (rb.ro + rb.ri) / 2 + CAR_L + RING_CLEAR + 4 + ahead * (CAR_L + 2)
    for (let u = 1; u <= reach; u += 1.5) {
      const s = J.sB + u
      if (s > c.P.len) break
      c.P.at(s, _e); c.P.at(s + 1, _q)
      const x = _e[0], z = _e[2], nl = Math.hypot(_q[0] - x, _q[2] - z) || 1, fx = (_q[0] - x) / nl, fz = (_q[2] - z) / nl
      for (const j of nearCars(x, z, 2)) { const o = cars[j]; if (o !== c && o.P && o.wait <= 0 && !(o.ghost > 0) && shown(o) && o.v < EXIT_CRAWL && carTakes(x, z, fx, fz, o, 1.6) && Math.abs(o.y - _e[1]) < 2) return true }
      for (const m of movers) if (Math.abs(m.x - x) < m.half + 2 && Math.abs(m.z - z) < m.half + 2 && rectD(x, z, m) < CAR_HW && m.hx * fx + m.hz * fz > ONCOMING) return true
    }
    return false
  }
  const ringBlocked = (c, J) => [...(claims.get(J.node) ?? [])].some(([o, K]) => o !== c && ringClash(c, J)(o, K)) || (committed.get(J.node) ?? []).some(([o, K]) => o !== c && ringClash(c, J)(o, K))
  // Is the motorway's lane clear for c to merge into by pass J? Nobody in it beside its way in (from a car's length
  // behind the point where it joins the lane to a car's length and a gap ahead), nor coming up to it sooner than c gets
  // there and MERGE_GAP s after (cars and the big vehicles alike)
  const MERGE_PATIENT = 12, MERGE_GAP = 2.5, MERGE_HURRY = .8, MERGE_LOOK = 90, MERGE_JOIN = 20
  // (how far along its own path, P from s going dir, a vehicle is from q: from back behind it to reach ahead of it, or
  // null if its path does not come within a lane's half width of q there. Along the path, not as the crow flies: the
  // E18 bends, and 90 back a car in the lane is 7 off a straight line from the merge)
  const _mq = [0, 0, 0]
  function alongTo(P, s, dir, qx, qy, qz, back, reach) {
    let best = null, bd = 1.6
    for (let d = -back; d <= reach; d += 1.5) {
      const t = s + d * dir
      if (t < 0 || t > P.len) continue
      P.at(t, _mq)
      const e = Math.hypot(_mq[0] - qx, _mq[2] - qz)
      if (e < bd && Math.abs(_mq[1] - qy) < 3) { bd = e; best = d }
    }
    return best
  }
  // (the points along its way where it comes into the lane, from just short of the end of the ramp's node to MERGE_JOIN
  // past it: off some ramps a tour is not in the lane until well past it)
  const _mp = []
  function mergeClear(c, J, gap = MERGE_GAP) {
    const mid = Math.min(c.P.len, J.sOut + 4), w = c.P.dir(mid, 3, _pw), wx = w[0], wz = w[1]
    _mp.length = 0
    for (let ds = -4; ds <= MERGE_JOIN; ds += 6) {
      const s = Math.min(c.P.len, J.sOut + ds)
      c.P.at(s, _e); _mp.push({ x: _e[0], y: _e[1], z: _e[2], t: Math.max(0, s - c.s) / Math.max(c.v, 6) })
    }
    const q0 = _mp[0]
    // (one in the lane at a point it joins at, or coming up to it, there before this car has got going in it and
    // MERGE_GAP s after: d from its middle to the point, len its half length. One past it is ahead of this car, going its
    // way)
    const blocks = (P, s, dir, v, len) => {
      for (const q of _mp) {
        const d = alongTo(P, s, dir, q.x, q.y, q.z, len + CAR_L / 2 + 1, Math.min(MERGE_LOOK, (q.t + gap) * Math.max(v, 1) + CAR_L * 2))
        if (d != null && (d <= len || (d - len) / Math.max(v, 1) < q.t + gap)) return true
      }
      return false
    }
    // (not one behind it on its own way, queued on the ramp after it: that one waits for it)
    const behind = (x, y, z) => alongTo(c.P, c.s, -1, x, y, z, 0, 40) != null
    for (const j of nearCars(q0.x, q0.z, MERGE_LOOK)) {
      const o = cars[j]
      if (o === c || !o.P || o.wait > 0 || o.ghost > 0 || !shown(o) || o.hx * wx + o.hz * wz < 0) continue
      if (blocks(o.P, o.s, 1, o.v, CAR_L / 2) && !behind(o.x, o.y, o.z)) return false
    }
    for (const m of movers) {
      const u = m.ref
      if (Math.hypot(m.x - q0.x, m.z - q0.z) > MERGE_LOOK || m.hx * wx + m.hz * wz < 0) continue
      // (where it is: a shuttle's u.cur, a roaming one's own P, s, dir)
      const at = u?.cur ?? u
      if (at?.P && blocks(at.P, at.s, at.dir ?? 1, 15, m.half) && !behind(m.x, m.y, m.z)) return false
    }
    return true
  }
  function junction(c, free, dt) {
    const N = c.P.nodes
    c.lit = false; c.jwhy = null
    while (c.ni < N.length && c.s > N[c.ni].sOut) { drop(c, N[c.ni]); c.ni++ }
    if (!shown(c) || c.ghost > 0) { release(c); return 1e9 }
    // a roundabout's way in, claimed, is looked at again until the car is over the give-way line: while it can still
    // stop there it gives way to anyone come since
    // (and, its way out full by now, it stays off the ring: exitFull)
    for (const K of c.mine) if (K.sL != null && c.s < K.sL && K.sL - c.s > c.v * c.v / (2 * DEC) + .5 && (ringBlocked(c, K) || exitFull(c, K))) { drop(c, K); break }
    const k = nextOpen(c), J = N[k]
    if (!J) return 1e9
    // (at a roundabout it decides at its give-way line, as late as it can stop there)
    const to = (J.sL ?? J.sIn) - c.s
    if (to > (J.sL != null ? 3 : 10) + c.v * c.v / (2 * DEC * .6)) { c.jw = 0; return 1e9 }
    const inIt = claims.get(J.node) ?? new Map(), first = prio.get(J.node)
    // (already in it: on through, never stop there)
    if (to < 0) { take(c, J); return 1e9 }
    // off a ramp on to the motorway (J.merge): no junction, the motorway's traffic never stops for it. It goes once the
    // lane it merges into is clear (mergeClear), or when it can no longer stop short of its end, or after MERGE_PATIENT
    if (J.merge) {
      // (out of patience it still wants MERGE_HURRY s: the lane's cars never stop for it, so a gap comes)
      if (to < c.v * c.v / (2 * DEC) + .3 || mergeClear(c, J, c.jw > MERGE_PATIENT ? MERGE_HURRY : MERGE_GAP)) { take(c, J); c.jw = 0; return 1e9 }
      c.jwhy = 'merge'; c.jw = (c.jw || 0) + dt
      return to - 1.5
    }
    // traffic lights: stop at red (and at amber if it can), by the way it comes in (the road it is on short of it)
    const lt = lights.at(J.node)
    if (lt && lights.stop(lt, lt.phaseOf(c.P.rid[c.P.index(Math.max(0, J.sIn - 2))]), to - c.v * c.v / (2 * DEC) + 7, c)) { c.lit = true; c.jw = 0; return to - 1.5 }
    // right of way (see junctionYield), at a junction that is not a roundabout, while it can still stop short of it:
    // a bus, a big vehicle that goes, or is in it, or is on the main road when this car is on a side road; then the
    // cars on the main road (from a side road), the ones coming the other way going straight on (turning across their
    // lane), and the ones from the right (up to CAR_PATIENT, then it goes); and no further than it can get out of it:
    // with room for it past it, never to stand in it
    if (J.aIn == null && JN.has(J.node) && to > c.v * c.v / (2 * DEC) + .3) {
      const waitHere = why => { c.jwhy = why; c.jw = (c.jw || 0) + dt; return to - 1.5 }
      const nx = J.node.p[0], nz = J.node.p[1], myMinor = !majorAt(J.node, carIn(c, J)), myD = Math.hypot(c.x - nx, c.z - nz)
      // (with traffic lights, the lights say who goes: only the room past it counts)
      if (!lt) for (const m of movers) {
        const jn = m.ref?.jNext
        if (!jn || jn.N !== J.node || jn.d > 22) continue
        // (not one behind it on its own road, going its way: that one waits for the car)
        if (m.hx * c.hx + m.hz * c.hz > .8 && Math.hypot(m.x - nx, m.z - nz) > myD) continue
        if (jn.d < 0 || (!jn.held && (jn.bus || (jn.go && jn.d < 12) || (myMinor && !jn.minor)))) return waitHere('big')
      }
      // (the others no more than 30 along their way from its box, which is no more than BOX.e18 from its middle: within
      // that and a car's length of the middle as the crow flies)
      if (!lt && !(c.jw > CAR_PATIENT)) for (const j of nearCars(nx, nz, 30 + JBOX.e18 + CAR_L)) {
        const o = cars[j]
        if (o === c || !o.P || o.wait > 0 || o.ghost > 0 || !shown(o)) continue
        const K = o.P.nodes[nextOpen(o)]
        if (K?.node !== J.node) continue
        const oto = K.sIn - o.s
        if (oto <= 0 || oto > 30 || oto / Math.max(o.v, 2) > 3.2 || (J.thru && K.thru === J.thru)) continue
        const oMinor = !majorAt(J.node, carIn(o, K))
        if (myMinor && !oMinor) return waitHere('main')
        if (myMinor !== oMinor) continue
        if (o.hx * c.hx + o.hz * c.hz < -.7) { if (!J.thru && K.thru) return waitHere('oncoming'); continue }
        const right = (o.x - c.x) * -c.hz + (o.z - c.z) * c.hx
        if (right > 2 && Math.abs(o.hx * c.hx + o.hz * c.hz) < .6) return waitHere('right')
      }
      const k0 = Math.ceil(J.sOut - c.s), k1 = k0 + Math.ceil(CAR_L + 2)
      if (k0 > 0 && k1 <= AHEAD) for (let k = k0; k <= k1; k++) {
        const a = c.ahead, q = k * 3, x = a[q], z = a[q + 2]
        // (its way there, fx fz: one coming the other way is in the other lane and takes no room, signal.js carTakes)
        // (the last point has none after it: the way there from the one before)
        const e = k < AHEAD ? q : q - 3, ex = a[e + 3] - a[e], ez = a[e + 5] - a[e + 2], nl = Math.hypot(ex, ez), fx = nl > 1e-3 ? ex / nl : c.hx, fz = nl > 1e-3 ? ez / nl : c.hz
        for (const j of nearCars(x, z, 2)) { const o = cars[j]; if (o !== c && o.P && o.wait <= 0 && !(o.ghost > 0) && shown(o) && o.v < 1.5 && carTakes(x, z, fx, fz, o, 1.6) && Math.abs(o.y - a[q + 1]) < 2) { c.jwhy = 'box'; return to - 1.5 } }
        // (and at traffic lights a truck or a bus there, standing or not: the box must be clear when the light turns)
        if (lt) for (const m of movers) { if (moverTakes(x, z, fx, fz, m) && Math.abs(m.y - a[q + 1]) < 3) { c.jwhy = 'box'; return to - 1.5 } }
        for (const m of movers) if (Math.abs(m.x - x) < m.half + 2 && Math.abs(m.z - z) < m.half + 2 && rectD(x, z, m) < CAR_HW) { c.jwhy = 'box'; return to - 1.5 }
      }
    }
    // (a roundabout: not on to the ring with no room past its way out of it)
    if (J.aIn != null && J.sB != null && exitFull(c, J)) { c.jwhy = 'exit'; return to - 1.5 }
    // (debug mode: waiting here is for the ring, or for its turn in the junction)
    c.jwhy = J.aIn != null ? 'ring' : 'turn'
    // (the cars too close to it to stop count as in it)
    const clashes = J.aIn != null ? ringClash(c, J) : (o, K) => !(J.thru && K.thru === J.thru)
    const clash = [...inIt].some(([o, K]) => o !== c && clashes(o, K)) || (committed.get(J.node) ?? []).some(([o, K]) => o !== c && clashes(o, K))
    // (the next junction on its way so close that its box starts before this one's has room for a car after it, two
    // junctions 15 apart: to the car they are one junction. It goes into the first only with its turn in the second as
    // well, and takes both at once. Else one car stands in the first's box waiting for the second while another stands
    // in the second's waiting for the first, each holding the claim the other needs, for good)
    const J2 = c.P.nodes[k + 1]
    const pair = J.aIn == null && J2 && J2.aIn == null && !lt && !lights.at(J2.node) && J2.sIn < J.sOut + CAR_L && !c.mine.includes(J2)
    const clash2 = pair && J2.node !== J.node && [[...(claims.get(J2.node) ?? [])], committed.get(J2.node) ?? []].some(L => L.some(([o, K]) => o !== c && !(J2.thru && K.thru === J2.thru)))
    // (only with nobody in its lane before it: one in a queue waits behind the car ahead, claiming nothing; at a
    // roundabout's give-way line it may, since it is looked at again until it is over it)
    const clear = free > to - 1 || J.sL != null
    if (!clash && !clash2 && clear && (first === c || !waitsAt(first, J.node))) {
      take(c, J); if (pair) take(c, J2)
      c.jw = 0
      prio.delete(J.node)
      return 1e9
    }
    // waiting (only one that is next in its lane counts)
    if (clear) {
      c.jw = (c.jw || 0) + dt
      if (c.jw > PATIENCE && (!waitsAt(first, J.node) || (first.jw || 0) < c.jw)) prio.set(J.node, c)
    }
    return to - 1.5
  }
  // share: how many of the cars are out (1 by day, fewer at night)
  const AHEAD = 40, _q = [0, 0, 0], _g = [0, 0, 0] // (further than a car on the motorway needs to stop)
  // (how often a car away from the camera's focus looks round itself: updateCars; the focus, setFocus: where the camera
  // looks and how far round it every car looks every frame, squared; 0, none)
  const THINK_HZ = 30
  let THINK = 1 / THINK_HZ, focusX = 0, focusZ = 0, focusR2 = 0
  let clock = 0
  // the cars that could no longer stop short of the junction ahead of them, which they have not claimed: node -> [car, pass]
  const committed = new Map()
  // the raggare's meetups at Kungsporten or Snigel (MEETS, either at random), every MEET_EVERY s (once the last has gone
  // home): they set off from the edges of the board a few seconds apart and stand in the meet bays for MEET_T s
  // (hooks.onMeet(place): the news)
  const MEET_EVERY = [200, 420], MEET_T = [70, 110]
  let meetT = 60 + r() * 90
  let meetNews = null
  // (a map with its own lots on its own roads gives them: L.map.meets)
  const MEETS = L.map.meets ?? [['kungsporten', KUNGS_MEET], ['snigel', SNIGEL_MEET]]
  function meetStep(dt) {
    // (none where neither car park has a road the cars can take)
    if (!RAGG_KINDS.length || !MEETS.length) return
    const rs = cars.filter(c => c.ragg)
    // (the news once the first of them has parked)
    if (meetNews && rs.some(c => c.P?.park && c.s > c.P.park.s - 1)) { hooks.onMeet?.(meetNews); meetNews = null }
    if ((meetT -= dt) > 0) return
    if (rs.some(c => c.P || c.meetP)) { meetT = 20; return }
    meetT = MEET_EVERY[0] + r() * (MEET_EVERY[1] - MEET_EVERY[0])
    const T = MEET_T[0] + r() * (MEET_T[1] - MEET_T[0])
    let n = 0
    const [place, M] = MEETS[Math.floor(r() * MEETS.length)]
    rs.forEach((c, k) => {
      const P = TR.toLot(M, M.bays[k % M.bays.length], T, r)
      if (P) { c.meetP = P; c.wait = .5 + k * 2.5 + r() * 2; c.on = true; n++ }
    })
    meetNews = n > 0 ? place : null
  }
  // the queues, for the trips' costs (traffic.js congest): every CONGEST_EVERY s, each car standing in a queue up to the
  // junction ahead of it (within CONGEST_REACH of it), by the road and the way it comes in on
  const CONGEST_EVERY = 3, CONGEST_REACH = 80
  let congestT = 0
  const _queued = []
  function reportQueues() {
    _queued.length = 0
    for (const c of cars) {
      if (!c.P?.rdir || c.wait > 0 || c.ghost > 0 || c.stuck || !shown(c) || c.v > 1.5 || !c.why || c.why === 'park' || c.why === 'blockade') continue
      const J = c.P.nodes[nextOpen(c)]
      if (!J || J.sIn - c.s > CONGEST_REACH) continue
      const i = c.P.index(Math.max(0, J.sIn - 1))
      _queued.push([c.P.rid[i], J.node, c.P.rdir[i]])
    }
    if (TR.congest?.(_queued, congestT)) replans++
  }
  let replans = 0
  function updateCars(dt, share, still) {
    clock += dt
    if (!still) meetStep(dt)
    if (!still && (congestT += dt) >= CONGEST_EVERY) { reportQueues(); congestT = 0 }
    committed.clear()
    for (const c of cars) {
      if (!c.P || c.wait > 0 || c.stuck || c.ghost > 0 || !shown(c)) continue
      const J = c.P.nodes[nextOpen(c)], to = J && (J.sL ?? J.sIn) - c.s
      // (one standing still can stop: two standing in one lane, each 'committed', would each wait for the other)
      if (J && c.v > .5 && to >= 0 && to < c.v * c.v / (2 * DEC) + 1) { if (!committed.has(J.node)) committed.set(J.node, []); committed.get(J.node).push([c, J]) }
    }
    // roads closed or opened: a car whose tour runs on to a closed road turns off another way (from a straight stretch,
    // not in a junction; one already on a closed road fades out, below)
    for (const c of cars) {
      if (c.cgen === closed.gen || !c.P || c.wait > 0) continue
      const P = c.P, k = P.index(c.s), id = P.rid[k]
      let ahead = false
      for (let i = k; i < P.n && !ahead; i++) ahead = closed.has(P.rid[i]) || (bars.length > 0 && barAt(P, i))
      if (!ahead || closed.has(id)) { c.cgen = closed.gen; continue }
      if (P.nodes.some(J => c.s > J.sIn - 2 && c.s < J.sOut + 2)) continue
      const R = L.net.graph.roads[id], q = R && L.net.project(id, c.x, c.z)
      if (!q || q.d > 3) continue
      const t = [R.line[q.i + 1][0] - R.line[q.i][0], R.line[q.i + 1][1] - R.line[q.i][1]]
      const N = TR.from(id, R.s[q.i] + q.u * Math.hypot(...t), t[0] * c.hx + t[1] * c.hz > 0 ? 1 : -1, r)
      if (N) { release(c); c.P = N; c.s = 0; c.ni = 0 }
      c.cgen = closed.gen
    }
    // the way ahead of each car, a point every unit
    // (and the box round those points, c.abox: x0 z0 x1 z1, so a car or mover nowhere near it is passed over before
    // looking along the points)
    // Thinking: a car away from where the camera looks (focus, setFocus) looks round itself, at the cars, trucks and
    // junctions ahead, THINK_HZ times a second, each at its own moment (c.slot; c.td, the time since it last looked); between
    // its looks it drives on as it chose, never faster than lets it stop short of where its way was last seen to end
    // (c.freeS), as if what is there stood still. Near the focus, with none set (tests, scripts) or with a frame as
    // long as a look's interval, every car looks every frame, as before.
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i]
      if (!c.P || c.wait > 0) continue
      // (its looks in slots of THINK on the clock, each car's slots set off by a share of one of its own, so they look
      // spread over the frames: also when many came on the road at once, or a car looked out of turn on a new tour)
      const slot = Math.floor(clock / THINK + i * .618 % 1), dx = c.x - focusX, dz = c.z - focusZ
      c.td = (c.td ?? 0) + dt
      c.think = !focusR2 || slot !== c.slot || c.tP !== c.P || dx * dx + dz * dz < focusR2
      if (!c.think) continue
      c.slot = slot
      c.ahead ??= new Float32Array(AHEAD * 3 + 3)
      c.abox ??= new Float32Array(4)
      const a = c.P.fill(c.s, AHEAD, c.ahead)
      // (out in the left lane, or on its way there: the points in the lane it is in)
      if (c.lx) for (let k = 0; k <= AHEAD; k++) { const d = c.P.dir(c.s + k, 3, _ld), q = k * 3; a[q] += -d[1] * c.lx; a[q + 2] += d[0] * c.lx }
      let x0 = a[3], z0 = a[5], x1 = x0, z1 = z0
      for (let q = 6; q <= AHEAD * 3; q += 3) { const x = a[q], z = a[q + 2]; if (x < x0) x0 = x; else if (x > x1) x1 = x; if (z < z0) z0 = z; else if (z > z1) z1 = z }
      c.abox[0] = x0; c.abox[1] = z0; c.abox[2] = x1; c.abox[3] = z1
    }
    // then how fast each may go: as fast as the road allows, and no faster than lets it stop behind whatever is in its
    // way ahead (another car on the stretch it is about to drive, unless coming the other way)
    for (let i = 0; i < cars.length; i++) {
      const c = cars[i]
      // (a wreck, after Ville: it stands where it was hit for a while, then is towed away)
      if (c.wreck > 0 && !still && (c.wreck -= dt) <= 0) { c.stuck = false; c.root = false; c.v = 0; release(c); c.wait = 1 + r(); c.fade = 0 }
      if (c.stuck || !c.P || c.wait > 0 || still) continue
      if (!c.think) {
        // (between its looks: the speed it chose, capped by the room left to where its way was seen to end)
        const room = c.freeS - c.s, k = c.P.index(c.s)
        c.v = clamp(Math.min(c.P.vcap[k] * c.vf, capU, Math.sqrt(2 * DEC * .6 * Math.max(0, room - .8)), Math.max(0, room - .8) / .6), c.v - DEC * dt, c.v + CAR_ACC * dt)
        continue
      }
      // (tdt: the time since it last looked, for its clocks; dt itself for its speed, which changes every frame)
      const tdt = focusR2 ? c.td : dt
      c.td = 0; c.tP = c.P
      let free = 1e9, by = -1
      if (c.ghost > 0) c.ghost -= tdt
      else for (const j of nearCars(c.x, c.z)) {
        const o = cars[j]
        if (j === i || !o.P || !shown(o) || o.wait > 0) continue
        // (one coming the other way only while one of them is out passing, in the other's lane)
        if (Math.abs(o.x - c.x) > AHEAD + 3 || Math.abs(o.z - c.z) > AHEAD + 3 || (o.hx * c.hx + o.hz * c.hz < -.3 && !(o.lane === 2 && o.ov > .3) && !(c.lane === 2 && c.ov > .3))) continue
        // (not within 1.6 of any point ahead: outside the box round them, with room to spare for rounding)
        const ab = c.abox
        if (o.x < ab[0] - 1.7 || o.x > ab[2] + 1.7 || o.z < ab[1] - 1.7 || o.z > ab[3] + 1.7) continue
        // (on the same level: not on a bridge over the way, or under it)
        let along = -1
        for (let k = 1; k <= AHEAD; k++) {
          const a = c.ahead, q = k * 3
          const dx = a[q] - o.x, dz = a[q + 2] - o.z
          if (dx * dx + dz * dz < 2.56 && Math.abs(a[q + 1] - o.y) < 2) { along = k; break } // (within 1.6)
        }
        if (along < 0) continue
        // two that would wait for each other (crossing paths): the one numbered first goes
        if (o.by === i && j > i) continue
        if (along - CAR_L < free) { free = along - CAR_L; by = j }
      }
      const carFree = free
      // the player's trucks, buses and taxis (movers), likewise
      let mb = null, mbV = 0
      if (!(c.ghost > 0)) for (const mi of nearMovers(c.x, c.z, AHEAD + 8)) {
        const m = movers[mi]
        // (one coming the other way out in this lane, passing: it stops for that too)
        if (Math.abs(m.x - c.x) > AHEAD + 8 || Math.abs(m.z - c.z) > AHEAD + 8 || (m.hx * c.hx + m.hz * c.hz < -.3 && !(m.ref?.ov > .3) && !(c.lane === 2 && c.ov > .3))) continue
        // (a bus pulling out of a bay ahead, indicating: a car behind it in the lane beside stops for it too)
        // (its collision box against the car's: a car as wide as it is, CAR_HW, just clear of it in the lane beside; a bus
        // pulling out of a bay takes the lane beside it too)
        const yieldTo = m.ref?.yieldOut && (m.x - c.x) * m.hx + (m.z - c.z) * m.hz > m.half + CAR_L / 2 - .5, reach = yieldTo ? 3.6 : CAR_HW + .05
        // (the points looked at below are those within m.half + reach + m.hw of it: none, outside the box round them)
        const mr = m.half + reach + m.hw + .1, mb_ = c.abox
        if (m.x < mb_[0] - mr || m.x > mb_[2] + mr || m.z < mb_[1] - mr || m.z > mb_[3] + mr) continue
        // (anywhere along its body, not just its middle: a long truck across the way, round a roundabout, at a tip)
        let along = -1
        for (let k = 1; k <= AHEAD; k++) {
          const a = c.ahead, q = k * 3
          if (Math.abs(a[q] - m.x) > m.half + reach + m.hw || Math.abs(a[q + 2] - m.z) > m.half + reach + m.hw || Math.abs(a[q + 1] - m.y) >= 2.5) continue
          if (rectD(a[q], a[q + 2], m) < reach) { along = k; break }
        }
        if (along >= 0 && along - CAR_L / 2 - 1 < free) { free = along - CAR_L / 2 - 1; by = -2; mb = m.ref; mbV = m.hx * c.hx + m.hz * c.hz > .7 ? m.v : 0; c.mbV = mbV }
      }
      const gs = gate && gateOn(c.P)
      // held up by the blockade, or by a car that is (so nobody in the queue gives up and drives through: see held)
      c.heldBy = by >= 0 ? cars[by] : by === -2 ? mb : null
      c.gated = legit(c.heldBy)
      let atGate = false
      if (gs != null && c.s < gs - STOP + 1.5 && gs - STOP - c.s < free) { free = gs - STOP - c.s; by = -1; c.gated = atGate = true; c.heldBy = null }
      const jf = junction(c, free, tdt)
      if (jf < free) { free = jf; by = cars.length; c.heldBy = null } // (waiting for the junction)
      c.root = atGate || c.lit
      c.by = by
      // (why it is held, for debug mode: the reason codes in src/devtools/debug.js)
      c.why = atGate ? 'blockade' : by === cars.length ? (c.lit ? 'light' : 'j:' + (c.jwhy ?? 'turn')) : by >= 0 ? 'car' : by === -2 ? 'mover' : null
      // parking (a tour into a car park, P.park): it stops in its bay and stands there T seconds (c.pt), then backs out
      const pk = c.P.park
      if (pk && c.parkP !== c.P) {
        if (c.s < pk.s - 1) c.pt = 0
        else if (c.v < .4) { c.pt = (c.pt || 0) + tdt; if (c.pt > pk.T) { c.parkP = c.P; c.pt = 0 } }
        free = Math.min(free, pk.s - c.s + .8)
        // (standing in its bay, or at the pumps, for good reason: those behind wait for it)
        if (c.s > pk.s - 1) { c.root = true; c.why = 'park' }
      }
      // (a car ahead that is moving, and nearer than anything else it stops for: down to its speed gently, FOLLOW_B, from far enough back to end up its time gap behind
      // it, rather than closing up at speed and braking hard at the last: on the E18 a car a little faster than the one
      // ahead, or one that has just merged in front of it)
      // (and with one moving ahead, its stopping distance counts, as does the gap opening up behind one going faster than
      // this car: close behind one that has just pulled in at speed it eases off, not stops)
      // (a truck or bus ahead going its way, likewise, at the speed it was seen going)
      const leadV = by >= 0 && by < cars.length && free >= carFree ? cars[by].v : by === -2 ? mbV : 0, moving = leadV > 2
      // (no harder than twice FOLLOW_B for it, either, as one comes into its sight: the stopping distance and the time gap
      // below are what keep it clear)
      const vFollow = moving ? Math.max(c.v - 2 * FOLLOW_B * dt, Math.sqrt(leadV * leadV + 2 * FOLLOW_B * Math.max(0, free - .8 - .6 * leadV))) : Infinity
      const room = Math.max(0, free - .8), vStop = Math.sqrt(2 * DEC * .6 * room + (moving ? leadV * leadV : 0))
      const vGap = moving && free > 1.5 ? Math.max(room / .6, Math.min(leadV, c.v)) : room / .6
      const k = c.P.index(c.s), want = Math.min(c.P.vcap[k] * c.vf, capU, vFollow, vStop, vGap)
      c.v = clamp(want, c.v - DEC * dt, c.v + CAR_ACC * dt)
      laneStep(c, k, by, free, Math.min(c.P.vcap[k] * c.vf, capU), tdt)
      c.freeS = c.s + free
      c.wt = c.v < .5 && c.why ? (c.wt || 0) + tdt : 0
      // held up this long by someone (or for a junction), not the blockade: drive on through (nobody waits for ever)
      c.held = c.v < .3 && by !== -1 && !c.gated && !c.lit ? (c.held || 0) + tdt : 0
      if (pk && c.parkP !== c.P && c.s > pk.s - 1) c.held = 0
      if (givesUp(c, c.held)) { c.ghost = 2; c.held = 0; dbgEv('ghost', c) }
    }
    // (one already hidden is not written again: c.hid)
    let gP = null, gS = 0
    const groundAhead = gd => gP.at(gS + gd, _g)[1]
    const hide = (c, i) => { c.blOn = 0; if (c.hid) { if (c.model) c.model.visible = false; return } c.hid = true; dummy.scale.setScalar(0); dummy.updateMatrix(); carBeam.setMatrixAt(i, dummy.matrix); if (c.model) c.model.visible = false }
    cars.forEach((c, i) => {
      if (c.stuck) return
      if (!c.P && !c.meetP && !(c.wait > 0)) return hide(c, i)
      // off the board: a new car comes on at an edge, as soon as there is room (a raggare on its way to a meetup: its tour;
      // a commuter: to work, by day; a stress test's spare: only while the test wants it)
      if (c.wait > 0 && (c.wait -= dt) <= 0) {
        if (c.spare > stress) { c.wait = 0; c.P = null; return hide(c, i) }
        const P = c.meetP ?? (c.job ? toWork(c) : TR.fromEdge(c.kind, r)), p = P?.at(0)
        if (P && !crowded(p[0], p[2], 14, c)) { c.P = P; c.meetP = null; c.s = 0; c.ni = 0; c.v = Math.min(P.vcap[0] * c.vf, capU); c.x = p[0]; c.y = p[1]; c.z = p[2]; laneReset(c) }
        else c.wait = c.job && !P ? 5 : .5
      }
      if (!c.P) return hide(c, i)
      if (c.wait <= 0 && !still) {
        if (c.hitT > .25) c.v = 0
        c.s += c.v * dt
        const P = c.P
        if (P.next && c.s > P.len - 2) { release(c); c.P = TR.next(P, r); c.s -= P.len - 4; c.ni = 0; if (!c.P) { c.P = P; c.fade = 0; c.wait = .5 + r() } }
        else if (!P.next && c.s >= P.len) { release(c); c.fade = 0; if (c.ragg) { c.P = null; c.wait = 0; return hide(c, i) } c.wait = P.job ? HOME_T[0] + r() * (HOME_T[1] - HOME_T[0]) : .2 + r() * 1.5 }
      }
      // day and night: a car comes or goes where it is, if there is room for it there (and not in a junction)
      const want = c.k < share && !(c.spare > stress)
      if (want !== c.on && (!want || still || (!crowded(c.x, c.z, 7, c) && !c.P.nodes.some(J => c.s > J.sIn - 3 && c.s < J.sOut + 3)))) c.on = want
      c.fade = still ? +c.on : clamp(c.fade + (c.on ? dt : -dt) * 2.5, 0, 1)
      if (c.wait > 0) c.fade = 0
      // (a spare the stress test no longer wants: gone once it has faded out)
      if (c.spare > stress && !c.on && c.fade === 0) { release(c); c.P = null; c.wait = 0; return hide(c, i) }
      const P = c.P, s = clamp(c.s, 0, P.len)
      // parking lights: dimmed while it stands in its bay (c.pk; its beam's tint follows it)
      const pkd = !!P.park && c.parkP !== P && c.s > P.park.s - 1 && c.v < .4, pk0 = c.pk || 0
      c.pk = still ? +pkd : parkFade(pk0, pkd, dt)
      if (c.pk !== pk0) { carBeam.setColorAt(i, beamTone(c)); carBeam.instanceColor.needsUpdate = true }
      let d, laid = true
      if (P.rev && s > P.rev[0] - 3 && s < P.rev[1] + 3) {
        laid = false
        // in and out of a parking bay: it stops dead at each end of backing out (P.rev), where the way turns back on
        // itself, so its heading comes from its own stretch of the way (and turned round while it backs)
        const [a, b] = P.rev, back = s >= a && s <= b, lo = s < a ? -1e9 : back ? a : b, hi = s < a ? a : back ? b : 1e9
        d = P.dir(clamp(s, lo + 1.3, hi - 1.3), 1.2, _cd)
        if (back) { d[0] = -d[0]; d[1] = -d[1] }
        P.at(s, _q); dummy.position.set(_q[0], _q[1], _q[2]); dummy.rotation.set(0, Math.atan2(-d[1], d[0]), 0)
      } else { if (!still) laneEase(c, dt); poseOnPath(dummy, P, s, c.lx || 0, 2.6, 1); d = P.dir(s, 1.5, _cd) }
      // a road closed under it (cut off: infra.cutRoad): the car fades out where it is, and a new one comes on at an edge
      const ri = P.rid[P.index(s)]
      if (c.wait <= 0 && closed.has(ri)) { c.gone = (c.gone || 0) + dt * 2.5; if (c.gone >= 1) { release(c); c.wait = .5 + r() * 2; c.gone = 0 } }
      else c.gone = 0
      const size = (c.wait > 0 ? 0 : c.fade * (1 - (c.gone || 0))) * (P.edgeIn ? smooth(0, 6, s) : 1) * (P.edgeOut ? smooth(0, 6, P.len - s) : 1)
      dummy.scale.setScalar(size * CAR_SIZE)
      c.y = dummy.position.y
      // rattling along the unpaved Hax road
      if (!hx.paved && ri === HAX_ROAD && !still) { const w = clock + i * 1.7; dummy.position.y += Math.abs(Math.sin(w * 13)) * .22; dummy.rotation.z += Math.sin(w * 9) * .06; dummy.rotation.x += Math.sin(w * 11) * .04 }
      // jolt and physical knockback when struck by the player's car
      if (c.hitT > 0 || c.hitOx || c.hitOz || c.hitYaw) {
        if (!still) {
          c.hitT = Math.max(0, (c.hitT || 0) - dt)
          const drag = Math.exp(-dt * 4.5)
          c.hitVx = (c.hitVx || 0) * drag
          c.hitVz = (c.hitVz || 0) * drag
          c.hitYawV = (c.hitYawV || 0) * Math.exp(-dt * 4)
          c.hitOx = (c.hitOx || 0) + c.hitVx * dt
          c.hitOz = (c.hitOz || 0) + c.hitVz * dt
          c.hitYaw = (c.hitYaw || 0) + c.hitYawV * dt
          if (c.hitT <= 0) {
            const back = Math.exp(-dt * 2.5)
            c.hitOx *= back; c.hitOz *= back; c.hitYaw *= back
            if (Math.abs(c.hitOx) < .01 && Math.abs(c.hitOz) < .01 && Math.abs(c.hitYaw) < .005) {
              c.hitOx = c.hitOz = c.hitYaw = c.hitVx = c.hitVz = c.hitYawV = 0
            }
          }
        }
        const k = (c.hitT || 0) * (c.hitForce || .5)
        const sh = Math.sin((c.hitT || 0) * 26) * k
        // (not up on a roundabout's island: roundabouts.js)
        for (const q of RINGS) keepOff(c, dummy.position.x, dummy.position.z, q.C, q.ri - KERB.in + CAR_L / 2)
        dummy.position.x += (c.hitOx || 0)
        dummy.position.z += (c.hitOz || 0)
        dummy.position.y += Math.abs(sh) * .18
        dummy.rotation.y += (c.hitYaw || 0)
        dummy.rotation.x += sh * .15
        dummy.rotation.z += sh * .12
        // Keep the solid box on the drawn car, including the return to its lane.
        carGrid.move(i, c.x, c.z, dummy.position.x, dummy.position.z)
        c.y = dummy.position.y
        c.hx = Math.cos(dummy.rotation.y); c.hz = -Math.sin(dummy.rotation.y)
      } else {
        c.hx = d[0]; c.hz = d[1]
      }
      c.x = dummy.position.x; c.z = dummy.position.z; c.rise = Math.tan(dummy.rotation.z)
      // (a raggare: its own model where its instance would be)
      // (its beam laid on the road ahead along its way, at night: beam.js beamGround)
      // (one function for every car, gP and gS set for this one: used at once, not kept)
      gP = P; gS = s
      const ground = laid && nightK > .05 && size > 0 ? groundAhead : null
      if (c.model) { const m = c.model; m.visible = size > 0; m.position.copy(dummy.position); m.rotation.copy(dummy.rotation); m.scale.copy(dummy.scale); dummy.scale.setScalar(0); headlights(m, nightK, 0, c.pk, ground) }
      dummy.updateMatrix()
      const mod = modOf(c)
      if (nightK > .05) beamRows(carBeam, i, dummy.matrix.elements, mod.front + .2, BEAM_L, BEAM_LIFT, mod.lamp, ground)
      carBeam.setMatrixAt(i, dummy.matrix); c.hid = false
      // its indicators: a lane change's, else a turn's or a ramp's ahead (blinker.js), lit half of each beat
      const side = size > 0 && laid ? c.bl || blinkSide(turnsCached(P), s, 1) : 0
      c.blOn = side && (clock * BLINK_HZ + i * .13) % 1 < .5 ? side : 0
    })
    packCars()
    carBeam.instanceMatrix.needsUpdate = true
    beamNight(carBeam, nightK)
    if (nightK > .05) beamRowsDone(carBeam)
    carWet.material.opacity = nightK * wet.value * .7
    carWet.visible = carWet.material.opacity > .02
  }

  yield
  // ----- trains on Östbanan -----
  const trains = []
  // (cut off at the map's edges, where the track is: they slide out and in there)
  const onMap = new THREE.ClippingGroup(), ends = rail?.path ? [rail.path.at(0), rail.path.at(rail.path.len)].map(q => q[0]).sort((a, b) => a - b) : null
  onMap.clipShadows = true
  if (ends) onMap.clippingPlanes = [new THREE.Plane(new THREE.Vector3(1, 0, 0), -ends[0]), new THREE.Plane(new THREE.Vector3(-1, 0, 0), ends[1])]
  root.add(onMap)
  // (CAR: the cars' middles apart, coupled: train.js PITCH)
  const CAR = PITCH * RAIL_K, V = 38, ACC = 7, HID = 7
  let stops = [] // arc lengths of the platform centres: Borgå, and Tjusterby C once it exists
  // (a timetable for each length of train, so each stops with its middle at the platforms)
  const schedules = new Map(), sched = n => { let S = schedules.get(n); if (!S) schedules.set(n, S = makeSchedule(n)); return S }
  function makeSchedule(nCars) {
    const P = rail.path, Lr = P.len, ps = rail.portalS, len = nCars * CAR
    const start = ps - HID - 1, end = Lr - ps + HID + len + 1
    const legs = [] // each { from, to, T } or { wait }
    const run = (a, b) => legs.push({ from: a, to: b, T: legTime(Math.abs(b - a), V, ACC) })
    const wait = (T, at, event) => legs.push({ wait: T, at, event })
    // eastbound, the front leads; arc length refers to the front of the train
    const east = stops.toSorted((a, b) => a - b)
    let at = start
    for (const s of east) { run(at, s + len / 2); wait(5, s + len / 2, 'station'); at = s + len / 2 }
    run(at, end)
    wait(2.5, end, 'east')
    // westbound
    const startW = Lr - start, endW = Lr - end
    at = startW
    for (const s of east.toReversed()) { run(at, s - len / 2); wait(5, s - len / 2, 'station'); at = s - len / 2 }
    run(at, endW)
    wait(2.5, endW, 'west')
    let T = 0
    for (const l of legs) { l.t0 = T; T += l.wait ?? l.T }
    return { legs, T, len, nCars, half: legs.length / 2 }
  }
  function trainState(S, tt) {
    const tau = ((tt % S.T) + S.T) % S.T
    for (let i = 0; i < S.legs.length; i++) {
      const l = S.legs[i]
      if (tau < l.t0 + (l.wait ?? l.T)) {
        const east = i < S.half
        if (l.wait !== undefined) return { s: l.at, east, leg: i }
        const d = legPos(Math.abs(l.to - l.from), V, ACC, tau - l.t0)
        return { s: l.from + Math.sign(l.to - l.from) * d, east, leg: i }
      }
    }
    return { s: 0, east: true, leg: 0 }
  }
  // the trains' destinations on their displays: west Helsingfors, east the line's far end (Lovisa, Kotka once the fast
  // train runs: setEast); a freight train's EJ I TRAFIK (not in service)
  let eastName = 'LOVISA'
  let lastTrainT = 0
  const trainFleet = {
    setEast(name) { if (name === eastName) return; eastName = name; for (const tr of trains) tr.dest = null },
    // n trains, each trainLength(i) cars long (or all nCars)
    set(n, nCars = null) {
      n = Math.min(n, MAP_CAP.tag)
      while (trains.length < n) {
        const i = trains.length, cars = [], len = nCars ?? trainLength(i)
        // (the Lok, cars with a pantograph and plain ones by turns, the Bak, drawn facing back)
        for (const [k, kind] of trainKinds(len).entries()) {
          const o = MODELS.tagCar(kind, k === 0)
          Object.assign(o.userData, { kind: 'tag', train: i })
          onMap.add(bareOf(o)); all.push(o); cars.push(o)
        }
        trains.push({ cars, at: trainOffsets(cars.map(o => o.userData.look)), off: ((i * GOLD) % 1) * sched(len).T, leg: -1 })
      }
      while (trains.length > n) { const tr = trains.pop(); tr.cars.forEach(o => { onMap.remove(o); all.splice(all.indexOf(o), 1) }) }
    },
    // Neste's contracts: the first n trains run as freight (their Lok pulling freight cars) on the same timetable
    setFreight(n) {
      trains.forEach((tr, i) => {
        const f = i < n
        if (!!tr.freight === f) return
        tr.freight = f
        tr.cars.forEach((o, k) => {
          // (its Lok pulling a freight car with a pantograph and freight wagons: train.js freightKind)
          o.userData.setLook(f ? freightKind(k) ?? o.userData.carKind : o.userData.carKind)
          o.userData.kind = f ? 'gods' : 'tag'
        })
        // (coupled at the freight cars' own blocks)
        tr.at = trainOffsets(tr.cars.map(o => o.userData.look))
      })
    },
    // one put down on the track at (x, z), as the shuttles' place: its Lok there, on its way
    place(x, z, fresh) {
      const far = tr => Math.hypot(tr.cars[0].position.x - x, tr.cars[0].position.z - z), tr = fresh ? trains.at(-1) : trains.reduce((a, b) => !a || far(b) > far(a) ? b : a, null)
      if (!tr) return null
      const q = nearestOn(rail.path, x, z), S = sched(tr.cars.length)
      if (q.d > PUT_REACH) return null
      let tau = 0, best = Infinity
      for (let u = 0; u < S.T; u += .5) { const st = trainState(S, u), d = Math.abs(st.s - q.s) + (st.east ? 0 : .01); if (d < best) { best = d; tau = u } }
      tr.off = tau - lastTrainT; tr.leg = -1
      return tr.cars[0]
    },
    setStops(s) { if (s.join() === stops.join()) return; stops = s; schedules.clear() },
    update(t, still) {
      lastTrainT = t
      if (!trains.length) return
      const P = rail.path, Lr = P.len, ps = rail.portalS
      for (const tr of trains) {
        const S = sched(tr.cars.length), st = trainState(S, still ? tr.off + 12 : t + tr.off)
        const dir = st.east ? 1 : -1, off = TRACK * dir
        // (its displays: changed only when its destination does)
        const dest = tr.freight ? 'EJ I TRAFIK' : st.east ? eastName : 'HELSINGFORS'
        if (tr.dest !== dest) { tr.dest = dest; for (const o of tr.cars) o.userData.route?.(dest) }
        tr.cars.forEach((o, k) => {
          const sc = st.s - dir * tr.at[k]
          o.visible = sc > ps - HID && sc < Lr - ps + HID
          if (o.visible) { poseOnPath(o, P, sc, off, 2 * o.userData.half * RAIL_K, dir); bogiesOn(o, P, sc, off, dir) }
          if (k === 0) headlights(o, nightK, 0, 0, o.visible ? groundOf(P, sc, dir) : null)
        })
        if (tr.leg !== st.leg && tr.leg !== -1 && !still) {
          const l = S.legs[st.leg]
          if (l.wait !== undefined && l.event === 'station') hooks.onTrip('tag', tr.cars[1].position)
          else if (l.wait !== undefined) { const q = P.at(l.event === 'east' ? Lr - ps : ps); hooks.onTrip('tag', { x: q[0], y: q[1] + 6, z: q[2] }) }
        }
        tr.leg = st.leg
      }
    },
  }

  // ----- the plane -----
  let plane = null
  function buildPlaneRoute() {
    const g = L.airH + 2.3
    const R = (u, alt, v = 0) => { const [x, z] = fromRunway(u, v); return [x, g + alt, z] }
    // (the circuit round the board: its points given on the old board, oldAt puts them on the map shown)
    const W = (x, alt, z) => { const [a, b] = oldAt(x, z); return [a, g + alt, b] }
    // [point, speed]
    const K = [
      [R(-86, 0), 3], [R(-60, 0), 14], [R(0, 0), 34], [R(40, 0), 42], [R(90, 6), 46], [R(170, 22), 48],
      [W(500, 50, 70), 50], [W(660, 66, 220), 52], [W(720, 74, 420), 54], [W(600, 72, 650), 54], [W(380, 70, 760), 54],
      [W(140, 66, 700), 54], [W(-20, 60, 520), 52], [W(-90, 54, 260), 50], [R(-330, 44), 46], [R(-230, 26), 40], [R(-150, 10), 36],
      [R(-95, 1.5), 32], [R(-70, 0), 28], [R(-20, 0), 16], [R(30, 0), 8], [R(51, 0, 5), 6], [R(46, 0, 16), 6],
      [R(20, 0, 20), 7], [R(-60, 0, 20), 7], [R(-86, 0, 15), 5], [R(-95, 0, 5), 4],
    ].map(k => Array.isArray(k[0]) ? k : [k, 50])
    const curve = new THREE.CatmullRomCurve3(K.map(([p]) => new THREE.Vector3(...p)), true, 'centripetal')
    const N = 3000, pts = curve.getSpacedPoints(N)
    // speed per sample: from the nearest control point, smoothed
    const ctrlIdx = K.map(([p]) => { let bi = 0, bd = 1e18; pts.forEach((q, i) => { const d = q.distanceToSquared(new THREE.Vector3(...p)); if (d < bd) { bd = d; bi = i } }); return bi })
    const spd = new Float32Array(N + 1)
    for (let c = 0; c < K.length; c++) {
      const i0 = ctrlIdx[c], i1 = c + 1 < K.length ? ctrlIdx[c + 1] : N, v0 = K[c][1], v1 = K[(c + 1) % K.length][1]
      for (let i = i0; i <= i1 && i <= N; i++) spd[i] = lerp(v0, v1, i1 > i0 ? (i - i0) / (i1 - i0) : 0)
    }
    const time = new Float32Array(N + 1)
    for (let i = 1; i <= N; i++) time[i] = time[i - 1] + pts[i].distanceTo(pts[i - 1]) / Math.max(2, (spd[i] + spd[i - 1]) / 2)
    return { pts, time, T: time[N] + 3, N }
  }
  const planeFleet = {
    show(on) {
      if (on && !plane) {
        // (the airliner stands on its wheels: hung 2.3 under the route, which runs that high over the runway)
        const obj = new THREE.Group(), ship = airliner()
        ship.position.y = -2.3; obj.add(ship)
        obj.userData = { kind: 'flyg' }
        root.add(bareOf(obj)); all.push(obj)
        plane = { obj, ship, route: buildPlaneRoute(), yaw: 0, t0: null, gear: 1 }
      }
      if (!on && plane) { root.remove(plane.obj); all.splice(all.indexOf(plane.obj), 1); plane = null }
    },
    // seconds since the start of the current take-off roll
    update(t, still) {
      if (!plane) return
      const R = plane.route
      if (plane.t0 === null) plane.t0 = t
      let tau = still ? R.time[Math.floor(R.N * .3)] : (t - plane.t0) % R.T
      tau = Math.min(tau, R.time[R.N])
      let lo = 0, hi = R.N
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (R.time[m] <= tau) lo = m; else hi = m }
      const a = R.pts[lo], b = R.pts[Math.min(R.N, lo + 1)], f = (tau - R.time[lo]) / Math.max(1e-6, R.time[hi] - R.time[lo])
      plane.obj.position.lerpVectors(a, b, clamp(f, 0, 1))
      const c = R.pts[Math.min(R.N, lo + 8)], d = R.pts[Math.max(0, lo - 8)]
      const dx = c.x - d.x, dy = c.y - d.y, dz = c.z - d.z
      const yaw = -Math.atan2(dz, dx)
      let dyaw = yaw - plane.yaw
      while (dyaw > Math.PI) dyaw -= Math.PI * 2
      while (dyaw < -Math.PI) dyaw += Math.PI * 2
      plane.yaw = yaw
      const h = plane.obj.position.y - (L.airH + 2.3), air = h > 1
      plane.bank = lerp(plane.bank || 0, air ? clamp(-dyaw * 22, -.6, .6) : 0, .08)
      plane.obj.rotation.set(plane.bank, yaw, Math.atan2(dy, Math.hypot(dx, dz)))
      // its gear: folded away once it has climbed clear, down again low on the approach (about four seconds either way);
      // its landing lights on while it is low, taking off, landing or taxiing; strobes and beacons always (its engines run)
      const dt = still ? 0 : Math.min(.1, Math.max(0, t - (plane.tPrev ?? t))); plane.tPrev = t
      plane.gear = clamp(plane.gear + (h < 12 ? dt : -dt) / 4, 0, 1)
      plane.ship.userData.gearDown(plane.gear)
      plane.ship.userData.lights(t, { running: true, landing: h < 25 }, nightK)
    },
    get obj() { return plane?.obj },
  }

  // ----- the gravel run to Hax (go): a dump truck out along routes.hax at the pace of the other trucks, a little quicker or slower
  // so as to be there in about `dur` seconds, bouncing on the unpaved Hax road; it tips its load there and drives home. Each run
  // has a truck of its own (runs): the one before may still be on its way home (obj: the latest).
  // break(): it breaks down where it is (returns its position), smokes, and is towed away after BROKEN seconds
  const BROKEN = 20, HAX_TIP = 5, HAX_V = 10.6
  const hx = { runs: [], P: infra.routes.hax, now: null, paved: false }
  const haxI = hx.P ? hx.P.ids.indexOf(HAX_ROAD) : -1
  const haxGone = r => { if (r.smoke) emit.remove(r.smoke); Object.assign(r, { leg: null, smoke: null, broke: 0 }); r.obj.visible = false; r.obj.userData.gapHid = false }
  const hax = {
    go(dur) {
      if (!hx.P) return
      let r = hx.runs.find(r => !r.leg)
      if (!r) {
        const obj = MODELS.dumper(); obj.userData.setSponsor?.(false)
        Object.assign(obj.userData, { kind: 'dumper', born: -10 })
        root.add(bareOf(obj)); all.push(obj); hx.runs.push(r = { obj })
      }
      Object.assign(r, { leg: 'out', s: 0, v: 0, left: dur, wait: 0, broke: 0, ghost: 0, slow: 0 })
      r.obj.userData.load.visible = true; r.obj.userData.tipTo(0); r.obj.visible = true; r.obj.userData.gapHid = false
      hx.now = r
    },
    break() {
      const r = hx.now, P = hx.P
      if (!r || r.leg !== 'out' || r.broke) return null
      r.broke = BROKEN
      // (on the Hax road, wherever the traffic has let it get to)
      r.s = Math.max(r.s, haxI < 0 ? 0 : lerp(P.s[haxI], P.len, .3))
      poseOnPath(r.obj, P, r.s, P.laneAt(r.s), 6, 1)
      const { x, y, z } = r.obj.position
      emit.burst(x, y + 1, z, 16, { color: 0x6a6158, size: 2, grow: 4, life: 1, rise: 4, speed: 8, alpha: .8 })
      r.smoke = emit.add({ x, y: y + 3, z, rate: 5, size: 2.4, grow: 9, life: 3, color: 0x57524c, rise: 4, drift: 1.5, alpha: .55, on: true })
      r.obj.rotation.z += .14; r.obj.position.y -= .35
      return r.obj.position
    },
    pave(on) { hx.paved = !!on },
    get runs() { return hx.runs },
    update(t, dt, still) { for (const r of hx.runs) if (r.leg) this.step(r, t, dt, still) },
    step(r, t, dt, still) {
      const o = r.obj, P = hx.P, ud = o.userData, DH = BOX.hax[0]
      if (r.broke) { if (!still && (r.broke -= dt) <= 0) haxGone(r); return }
      if (still) return
      r.left -= dt
      if (r.leg === 'tip') {
        const f = 1 - (r.wait -= dt) / HAX_TIP
        ud.tipTo(Math.sin(Math.PI * clamp(f, 0, 1)))
        if (f > .4 && ud.load.visible) { ud.load.visible = false; if (!calm) emit.burst(o.position.x, o.position.y + 1, o.position.z, 14, { color: 0x9a8a6a, size: 1.6, grow: 3, life: 1.1, rise: 3, speed: 6, alpha: .85 }) }
        if (r.wait <= 0) { ud.tipTo(0); r.leg = 'home'; r.v = 0 }
        return
      }
      const dir = r.leg === 'out' ? 1 : -1, ends = Math.min(r.s, P.len - r.s)
      let follow = 1
      if (r.ghost > 0) r.ghost -= dt; else follow = clamp((clearAhead(o, DH, r, 20) - 2) / 8, 0, 1)
      for (const X of lights.onPath(P)) {
        const d = (X.s - dir * (X.light.stop + DH) - r.s) * dir
        if (d > -1 && d < 40 && lights.stop(X.light, X.phase(dir), d, r)) follow = Math.min(follow, clamp((d - .3) / 14, 0, 1))
      }
      r.slow = follow < .05 ? r.slow + dt : 0
      if (r.slow > PATIENT * 2) { r.ghost = 3; r.slow = 0 }
      const a = P.dir(r.s, 3, _pd0), b = P.dir(clamp(r.s + dir * 10, 0, P.len), 3, _pd1), bend = Math.acos(clamp(a[0] * b[0] + a[1] * b[1], -1, 1))
      const late = dir > 0 ? clamp((P.len - r.s) / Math.max(1, r.left) / HAX_V, .85, 1.2) : 1
      const want = kmh(VEHICLE_MAX.dumper) * Math.min(1, pacedAt(P, r.s) * late) * Math.min(clamp(ends / 26, .3, 1), clamp(1 - bend * .5, .35, 1)) * follow
      r.v = want > r.v ? Math.min(want, r.v + 3 * dt) : Math.max(want, r.v - 12 * dt)
      r.s = clamp(r.s + dir * r.v * dt, 0, P.len)
      if (dir > 0 || !poseBack(o, P, r.s)) poseOnPath(o, P, r.s, P.laneAt(r.s) * dir, 6, dir)
      headlights(o, nightK, 0, 0, groundOf(P, r.s, dir))
      // the potholes: the faster, the worse
      if (!hx.paved && P.ids[P.index(r.s)] === HAX_ROAD) {
        const k = Math.min(1, r.v / 9)
        o.position.y += Math.abs(Math.sin(r.s * 1.1)) * .3 * k
        o.rotation.z += Math.sin(r.s * .7) * .06 * k; o.rotation.x += Math.sin(r.s * .9) * .05 * k
      }
      if (dir > 0 && r.s >= P.len) { r.leg = 'tip'; r.wait = HAX_TIP } else if (dir < 0 && r.s <= 0) haxGone(r)
    },
    get obj() { return hx.now?.obj ?? null },
  }

  // ----- Ville's taxi to Gupittaa (set(left, total): seconds left of his trip, null when he is home): out along
  // routes.ville.out and off the board on the E18 to the west, and back in along routes.ville.back once half the trip
  // has gone. The game's trip is over by its own clock: on the map he takes the time the way takes him (a trip that
  // begins before he is home waits for him), as fast as villeSpeed lets him
  const vl = { R: infra.routes.ville, obj: null, end: 0, total: 1, go: false, back: false, v: 0 }
  const ville = {
    set(left, total) {
      if (!vl.R) return
      const now = performance.now() / 1000
      if (left == null) { vl.end = 0; return }
      if (!vl.obj) {
        vl.obj = MODELS.ville(); vl.obj.visible = false
        Object.assign(vl.obj.userData, { kind: 'ville', born: -10 })
        root.add(bareOf(vl.obj)); all.push(vl.obj)
      }
      if (!vl.end || Math.abs(vl.end - now - left) > 1) {
        // (a game loaded while he is on his way home: only the way back)
        if (left > total / 2) vl.go = true; else if (!vl.leg) vl.back = true
        vl.end = now + left; vl.total = total
      }
    },
    // reckless: held up behind what is in his way, he flashes and overtakes at once (passStep)
    update(still, dt) {
      const o = vl.obj
      if (!o) return
      const left = vl.end ? vl.end - performance.now() / 1000 : 0
      if (still) { vl.leg = null; vl.go = vl.back = false }
      else if (!vl.leg && vl.back) { if (left <= vl.total / 2) Object.assign(vl, { leg: 'back', back: false, s: 0, v: kmh(VEHICLE_MAX.ville) * .6, crashed: false }) }
      else if (!vl.leg && vl.go) Object.assign(vl, { leg: 'out', go: false, back: true, s: 0, v: 0, crashed: false })
      o.visible = !!vl.leg
      if (!vl.leg) return
      const out = vl.leg === 'out', P = out ? vl.R.out : vl.R.back
      o.userData.out = out
      let follow = 1, by = null
      if (vl.ghost > 0) vl.ghost -= dt
      else { follow = clamp((clearAhead(o, 2.4, vl, 18) - 1.5) / 7, 0, 1); by = block }
      follow = passStep(vl, o, P, vl.s, 1, 2.4, by, follow, dt, true, true)
      vl.slow = follow < .05 ? (vl.slow || 0) + dt : 0
      if (vl.slow > PATIENT) { vl.ghost = 3; vl.slow = 0 }
      // (his own speed: the street's, the bend's, and slowing down for home)
      const a = P.dir(vl.s, 3, _pd0), b = P.dir(Math.min(P.len, vl.s + 9), 3, _pd1), bend = Math.acos(clamp(a[0] * b[0] + a[1] * b[1], -1, 1))
      P.at(vl.s, _pc)
      let want = kmh(villeSpeed(limitOf(P.ids[P.index(vl.s)], _pc[0], _pc[2]))) * clamp(1 - bend * .6, .25, 1)
      if (!out) want = Math.min(want, Math.max(2, Math.sqrt(2 * 8 * (P.len - vl.s))))
      vl.v = want > vl.v ? Math.min(want, vl.v + 9 * dt) : Math.max(want, vl.v - 25 * dt)
      vl.s = Math.min(P.len, vl.s + vl.v * dt * follow)
      poseOnPath(o, P, vl.s, P.laneAt(vl.s) * passLane(vl, dt), 3, 1)
      o.scale.setScalar(clamp((out ? P.len - vl.s : vl.s) / 8, 0, 1) * baseOf(o))
      headlights(o, nightK, flashOf(vl), 0, groundOf(P, vl.s, 1))
      if (vl.s >= P.len) vl.leg = null
    },
  }
  // something coming close at Ville while he is out passing: now and then (VILLE_CRASH, once a leg at most) it is a car,
  // and it ends in the ditch. Not Ville: his Pösö is indestructible, and so is he (hooks.onVilleCrash: the game's toll)
  const VILLE_CRASH = .12
  onClose = (v, who) => {
    if (v !== vl || vl.crashed || !isCar(who) || Math.random() > VILLE_CRASH) return
    vl.crashed = true
    Object.assign(who, { stuck: true, wreck: 9, v: 0, root: true })
    const x = (who.x + vl.obj.position.x) / 2, y = who.y + 1, z = (who.z + vl.obj.position.z) / 2
    if (!calm) {
      emit.burst(x, y, z, 18, { color: 0xffe0a0, size: 1.2, life: .6, rise: 4, speed: 12, bright: true, alpha: 1 })
      emit.burst(who.x, y, who.z, 14, { color: 0x6b6b6b, size: 2.2, grow: 4, life: 2.4, rise: 4, speed: 3, alpha: .7 })
    }
    hooks.onVilleCrash?.(vl.obj.position)
  }

  // ----- Kreppelby's night cruise (go): a long chain of old cars nose to tail round routes.cruise for `dur` seconds,
  // amber flashers going front and back and headlights flashing with them, taking over Jackarbyvägen; some sit low and hop on their springs. Drawn as instanced meshes;
  // each car is an invisible box (kind 'cruise') that picking and following use, posed on the path, and the instances
  // copy its matrix. The flashers are glow sprites too, so they read from far away. Built on the first cruise.
  const CRUISE_GAP = 10, CRUISE_V = 7
  const cr = { v: 0, P: infra.routes.cruise, list: [], t0: 0, dur: 0, meshes: [], glow: null, amber: null, head: null }
  const cruiseBuild = () => {
    const N = Math.floor(cr.P.lap / CRUISE_GAP)
    const proxyGeo = new THREE.BoxGeometry(5.6, 1.8, 2.2).translate(0, .9, 0), proxyMat = new THREE.MeshBasicMaterial({ visible: false })
    for (let i = 0; i < N; i++) {
      const o = new THREE.Mesh(proxyGeo, proxyMat); o.rotation.order = 'YZX'; o.scale.setScalar(CAR_SIZE)
      o.userData.kind = 'cruise'; o.visible = false
      root.add(o); all.push(o); cr.list.push(o)
    }
    cr.amber = [0, 1].map(() => standardMat({ color: 0xffa020, emissive: 0xff8a00, emissiveIntensity: 0, roughness: .4 }))
    // the headlights flash with them: each beat its own lamp (lit for the night between flashes, as MAT.lamp)
    cr.head = [0, 1].map(() => MAT.lamp.clone())
    const inst = (geo, mat, n, shadow) => {
      const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = shadow; m.visible = false
      root.add(m); cr.meshes.push(m); return m
    }
    // (a roof in its own paint only if the model has one: cruiserRoof)
    const body = inst(cruiserBody, bareMat(MAT.vcShiny), N, true), roof = cruiserRoof && inst(cruiserRoof, bareMat(MAT.vcShiny), N, true)
    const c = new THREE.Color()
    for (let i = 0; i < N; i++) {
      const [b, r] = CRUISER_PAINT[(i * 7) % CRUISER_PAINT.length]
      body.setColorAt(i, c.set(b)); roof?.setColorAt(i, c.set(r))
    }
    // every other car on the other beat (k: i % 2): its ambers front and back and its headlights; the inner tail lights
    // just lit
    const half = k => k ? Math.floor(N / 2) : Math.ceil(N / 2), beats = f => [0, 1].map(k => f(k, half(k)))
    cr.parts = { all: [body, roof, inst(cruiserRest, bareMat(MAT.vcCar), N, true), inst(cruiserTail.steady, MAT.red, N)],
      beat: [beats((k, n) => inst(cruiserAmber, cr.amber[k], n)), beats((k, n) => inst(cruiserTail.flash, cr.amber[k], n)), beats((k, n) => inst(cruiserLamps.front, cr.head[k], n))] }
    const crBeamMat = beamMat(TONE.old.beam); cr.beam = inst(beamInstanced(beamPair(CRUISER_BEAM.front, CRUISER_BEAM.z), crBeamMat, N), crBeamMat, N); cr.beam.raycast = noPick; cr.parts.all.push(cr.beam)
    // the glow: a sprite at each side's flashers, front (AMBER_AT) and back (TAIL_AT), and at the headlights (HEAD_AT,
    // white), additive, in two sets that blink in turn
    cr.glow = [[AMBER_AT, amberGlow(), 5.5], [TAIL_AT, amberGlow(), 5.5], [HEAD_AT, flareTex(), 4.5]].flatMap(([at, tex, size]) => [0, 1].map(k => {
      const n = half(k) * at.length
      const posAttr = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)
      const mat = new THREE.PointsNodeMaterial({
        map: tex, size, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0,
      })
      if (at === HEAD_AT) mat.color.set(TONE.old.beam)
      mat.positionNode = instancedBufferAttribute(posAttr)
      mat.userData.noSnow = true
      const pts = new THREE.Sprite(mat)
      pts.count = n
      pts.frustumCulled = false; pts.visible = false; pts.userData.noSnow = true; root.add(pts); cr.meshes.push(pts)
      return { at, k, pts, pos: posAttr }
    }))
  }
  const _v = new THREE.Vector3()
  const cruise = {
    list: cr.list,
    go(dur) {
      if (!cr.P) return
      if (!cr.list.length) cruiseBuild()
      cr.t0 = performance.now() / 1000; cr.dur = dur
      for (const o of [...cr.list, ...cr.meshes]) { o.visible = true; o.userData.gapHid = false }
    },
    get on() { return cr.dur > 0 },
    update(t, still) {
      if (!cr.dur) return
      const tt = performance.now() / 1000 - cr.t0
      if (tt >= cr.dur) { cr.dur = 0; for (const o of [...cr.list, ...cr.meshes]) { o.visible = false; o.userData.gapHid = false } return }
      const N = cr.list.length, { all: whole, beat: perBeat } = cr.parts
      const gaps = L.net.gaps?.length > 0
      cr.list.forEach((o, i) => {
        // the second lap of the doubled ring: room for the wheelbase on both sides (see routes.cruise)
        const s = 6 + ((i / N) * cr.P.lap + (still ? 0 : CRUISE_V * tt)) % cr.P.lap
        poseOnPath(o, cr.P, s, 0, 3.3, 1)
        if (i % 4 === 1 && !still) { const h = Math.max(0, Math.sin(t * 5 + i)); o.position.y += h * .45; o.rotation.z += h * .06 }
        const onGap = gaps && L.net.gapAt(o.position.x, o.position.z)
        o.scale.setScalar(onGap ? 0 : CAR_SIZE)
        o.updateMatrix()
        for (const m of whole) m?.setMatrixAt(i, o.matrix)
        const k = i % 2, j = i >> 1
        for (const pair of perBeat) pair[k].setMatrixAt(j, o.matrix)
        for (const g of cr.glow) if (g.k === k) g.at.forEach(([x, y, z], q) => {
          if (onGap) g.pos.setXYZ(j * g.at.length + q, 0, -999, 0)
          else { _v.set(x, y, z).applyMatrix4(o.matrix); g.pos.setXYZ(j * g.at.length + q, _v.x, _v.y, _v.z) }
        })
      })
      for (const m of [...whole, ...perBeat.flat()]) if (m) m.instanceMatrix.needsUpdate = true
      beamNight(cr.beam, nightK)
      for (const g of cr.glow) g.pos.needsUpdate = true
      // hazard flashers, about 1.5 a second, the two sets in turn; the headlights flash with them, brighter than lit
      // (MAT.lamp's night glow between flashes)
      const on = still ? 1 : (Math.sin(tt * 9.4) > 0 ? 1 : 0), beat = [on, still ? 1 : 1 - on]
      beat.forEach((v, k) => { cr.amber[k].emissiveIntensity = v * 4; cr.head[k].emissiveIntensity = v ? 5 : MAT.lamp.emissiveIntensity })
      for (const g of cr.glow) g.pts.material.opacity = beat[g.k] * (g.at === HEAD_AT ? .8 : .95)
    },
  }

  // a road vehicle over a gap the player bulldozed out of a map street (L.net.gaps: its route still runs the street as it
  // was whole) is not drawn there, and is again once it is past it (or the gap is built over); trains and planes are not
  // on the roads
  function hideOnGaps() {
    const gaps = L.net.gaps?.length > 0
    for (const o of all) {
      const k = o.userData.kind
      if (k === 'tag' || k === 'flyg') continue
      const on = gaps && L.net.gapAt(o.position.x, o.position.z)
      if (on && o.visible) { o.visible = false; o.userData.gapHid = true }
      else if (!on && o.userData.gapHid) { o.visible = true; o.userData.gapHid = false }
    }
  }

  // the road network changed (the road tool): the traffic graph again, and each car whose tour runs on a street that
  // changed (gone: its ids) picks a new one from where it is, or fades out if its road is gone
  function retraffic(gone = []) {
    L.speedLimit?.refresh?.()
    TR = traffic(L.net, closed, L.map.parks, taken, L.map.works ?? [], TRIPS)
    RINGS = ringsNow(); JN = junctionsNow(); roadGen++
    const G = new Set(gone)
    for (const c of cars) {
      if (!c.P || c.ragg || c.wait > 0 || !c.P.rid?.some(id => G.has(id) || !L.net.graph.roads[id])) continue
      const id = c.P.rid[c.P.index(c.s)], R = L.net.graph.roads[id], q = R && L.net.project(id, c.x, c.z)
      let N = null
      if (q && q.d < 3) {
        const t = [R.line[q.i + 1][0] - R.line[q.i][0], R.line[q.i + 1][1] - R.line[q.i][1]]
        N = TR.from(id, R.s[q.i] + q.u * Math.hypot(...t), t[0] * c.hx + t[1] * c.hz > 0 ? 1 : -1, r)
      }
      release(c)
      if (N) { c.P = N; c.s = 0; c.ni = 0 } else if (TR.fromEdge(c.kind, r)) { c.fade = 0; c.wait = .5 + r() * 2 } else { c.P = null; c.fade = 0 }
    }
  }

  // the collision boxes, for the developer mode (showBoxes): a rectangle each, its outline a little above the road
  const BOX_MAX = 400, boxPos = new Float32Array(BOX_MAX * 24), boxCol = new Float32Array(BOX_MAX * 24)
  const boxGeo = new THREE.BufferGeometry()
  boxGeo.setAttribute('position', new THREE.BufferAttribute(boxPos, 3)); boxGeo.setAttribute('color', new THREE.BufferAttribute(boxCol, 3))
  const boxLines = new THREE.LineSegments(boxGeo, new THREE.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true }))
  boxLines.visible = false; boxLines.frustumCulled = false; boxLines.renderOrder = 10; boxLines.raycast = noPick
  root.add(boxLines)
  const _bc = new THREE.Color()
  let boxesOn = false
  // (written straight into the buffers, no arrays made: it runs every frame in debug mode, for every car)
  const _bx = new Float32Array(8)
  let n = 0
  function put(x, y, z, hx, hz, half, hw, col) {
    if (n >= BOX_MAX) return
    _bc.setHex(col)
    const ux = hx * half, uz = hz * half, wx = -hz * hw, wz = hx * hw, yy = y + .25
    _bx[0] = x + ux + wx; _bx[1] = z + uz + wz; _bx[2] = x + ux - wx; _bx[3] = z + uz - wz
    _bx[4] = x - ux - wx; _bx[5] = z - uz - wz; _bx[6] = x - ux + wx; _bx[7] = z - uz + wz
    for (let e = 0; e < 4; e++) {
      const a = e * 2, b = ((e + 1) % 4) * 2, i = (n * 8 + e * 2) * 3
      boxPos[i] = _bx[a]; boxPos[i + 1] = yy; boxPos[i + 2] = _bx[a + 1]
      boxPos[i + 3] = _bx[b]; boxPos[i + 4] = yy; boxPos[i + 5] = _bx[b + 1]
      boxCol[i] = boxCol[i + 3] = _bc.r; boxCol[i + 1] = boxCol[i + 4] = _bc.g; boxCol[i + 2] = boxCol[i + 5] = _bc.b
    }
    n++
  }
  function drawBoxes() {
    n = 0
    for (const m of movers) put(m.x, m.y, m.z, m.hx, m.hz, m.half, m.hw, m.ref?.ghost > 0 ? 0xff3030 : m.ref?.boss > 0 || (m.ref?.jNext && !m.ref.jNext.go && m.ref.jNext.d < 22) ? 0xff40ff : 0xffa020)
    for (const c of cars) if (c.P && c.wait <= 0 && shown(c)) put(c.x, c.y, c.z, c.hx, c.hz, CAR_L / 2, CAR_HW, c.ghost > 0 ? 0xff3030 : 0x30e0ff)
    boxLines.visible = boxesOn && n > 0
    if (n > 0) {
      boxGeo.setDrawRange(0, n * 8)
      boxGeo.attributes.position.needsUpdate = true; boxGeo.attributes.color.needsUpdate = true
    }
  }
  // ---------- debug mode (src/devtools/debug.js; world index.js, debugview.js) ----------
  // what one vehicle is doing: one of the player's fleets (by its model) or a background car (by its stand-in in
  // index.js, userData.car). { kind, name, state, why, wt (s held), goal, roads (the roads ahead, in order), way: { P, s,
  // dir } (where it is on its path, for drawing the rest of it), ghost, boss }; null if it is not on the road
  // debug mode's summoned vehicles (debugSummon): n of a kind at once on ways through a junction from each of its arms
  // to each other (infra.junctionRoutes), out and back the way they came, each lot a fleet of its own (shuttle) that the
  // rest give way to and keep clear of as they do the player's, until debugUnsummon
  const summoned = []
  const SUMMON = { lastbil: { wb: 7 }, buss: { wb: 6.6 }, dumper: { wb: 6 }, sopbil: { wb: 6.6 } }
  const FLEETS = () => [trucks, naste, buses, dumpers, sopbil, ...summoned].filter(F => F?.list)
  const roadsAhead = (P, s, dir, ids) => {
    const out = []
    if (!ids) return out
    for (let i = P.index(s); i >= 0 && i < P.n && out.length < 8; i += dir) {
      const id = ids[i]
      if (id && id !== out.at(-1) && /^(r\d|e18|ramp|ring)/.test(id)) out.push(id)
    }
    return out
  }
  function carGoal(c) {
    const P = c.P
    if (P.park) return `${c.ragg ? 'Raggarträff: ' : 'Parkerar: '}${P.park.lot?.name ?? 'en parkering'}`
    if (P.edgeOut) return `Av kartan via ${P.rid?.[P.n - 1] ?? 'kanten'}`
    return P.next ? `Vidare på ${P.next.id}` : 'Vänder'
  }
  // ids for the log and the readout: TANK-n, BUS-n, DUMP-n, SOP-n (the place in its fleet), BIL-n / RAGG-n (the place
  // in the car pool); anything else by its kind
  const PREFIX = { lastbil: 'TANK', naste: 'NASTE', buss: 'BUS', dumper: 'DUMP', sopbil: 'SOP' }
  function idOf(x) {
    if (!x) return null
    const ci = cars.indexOf(x)
    if (ci >= 0) return `${x.ragg ? 'RAGG' : 'BIL'}-${ci + 1}`
    for (const F of FLEETS()) { const i = F.list.indexOf(x); if (i >= 0) return `${PREFIX[F.kind] ?? F.kind}-${i + 1}` }
    return x.obj?.userData.kind ?? x.userData?.kind ?? null
  }
  function carInfo(c) {
    if (!c.P || c.wait > 0 || c.stuck || !shown(c)) return null
    const N = c.P.nodes?.[c.ni]
    return {
      id: idOf(c), kind: 'bil', name: c.ragg ? 'Raggarbil' : c.kind === 'e18' ? 'Bil på E18' : 'Bil', speed: c.v,
      state: c.P.park && c.s > c.P.park.s - 1 && c.v < .4 ? 'parked' : c.v < .5 ? 'held' : 'moving',
      why: c.v < .5 ? c.why : null, wt: c.wt || 0, goal: carGoal(c), roads: roadsAhead(c.P, c.s, 1, c.P.rid),
      route: c.P.tourId ? `TOUR-${c.P.tourId}` : null, next: N && N.sIn - c.s < 60 ? N.node : null, by: c.v < .5 ? idOf(c.heldBy) : null,
      x: c.x, y: c.y, z: c.z, way: { P: c.P, s: c.s, dir: 1 }, ghost: c.ghost > 0, boss: false,
    }
  }
  function fleetInfo(F, v) {
    const obj = v.obj, shuttle = !!v.cur, P = shuttle ? v.cur.P : v.P, s = shuttle ? v.cur.s : v.s, dir = shuttle ? v.cur.dir : v.dir
    if (!P) return null
    const state = v.stuck ? 'stuck' : shuttle
      ? v.cur.turn != null ? 'turn' : v.cur.unload ? 'unload' : !v.cur.moving ? (v.cur.stop != null ? 'stop' : 'dwell') : 'moving'
      : v.parked ? 'parked' : v.turn ? 'turn' : v.tip ? 'tip' : v.site ? 'site' : v.wait > 0 ? 'load' : 'moving'
    return {
      id: idOf(v), kind: F.kind, name: { lastbil: 'Tankbil', naste: 'Nästes tankbil', buss: 'Buss', dumper: obj.userData.jokerit ? 'Jokerits dumper' : 'Dumper', sopbil: 'Sopbil' }[F.kind] ?? F.kind,
      state, why: state === 'moving' ? v.why ?? null : null, wt: v.wt || 0, speed: obj.userData.mv ?? 0,
      goal: (dir > 0 ? P.goal : P.goalBack ?? P.goal) ?? null, roads: roadsAhead(P, s, dir, P.ids),
      // (a path driven back along itself: the same route, ':tillbaka')
      route: P.routeId ? P.routeId + (dir < 0 ? ':tillbaka' : '') : null,
      next: v.jNext?.N ?? null, by: v.why ? idOf(v.heldBy) : null,
      x: obj.position.x, y: obj.position.y, z: obj.position.z, way: { P, s, dir }, ghost: v.ghost > 0, boss: v.boss > 0,
    }
  }
  function debugInfo(obj) {
    const c = obj?.userData.car
    if (c) return carInfo(c)
    for (const F of FLEETS()) {
      const v = F.list.find(v => v.obj === obj)
      if (v) return fleetInfo(F, v)
    }
    return obj?.userData.kind ? { id: obj.userData.kind, kind: obj.userData.kind, name: obj.userData.kind, state: 'moving', why: null, wt: 0, goal: null, roads: [], way: null } : null
  }
  // every vehicle held up right now, and why: [x, y, z, reason code, id, by (the id of what holds it up)] (the marks
  // over them in debug mode, after debug.js settleRows)
  function debugHeld() {
    const out = []
    for (const F of FLEETS()) for (const v of F.list) if (v.why && !v.stuck && v.obj.visible) out.push([v.obj.position.x, v.obj.position.y, v.obj.position.z, v.why, idOf(v), idOf(v.heldBy)])
    for (const c of cars) if (c.P && c.wait <= 0 && !c.stuck && shown(c) && c.v < .5 && c.why) out.push([c.x, c.y, c.z, c.why, idOf(c), idOf(c.heldBy)])
    return out
  }
  // every vehicle on the road (all: also those not held), as debugInfo says, without its way: for the log
  function debugList(all = false) {
    const out = []
    for (const F of FLEETS()) for (const v of F.list) if (!v.stuck && v.obj.visible && (all || v.why)) { const i = fleetInfo(F, v); if (i) out.push(i) }
    for (const c of cars) if (all || (c.v < .5 && c.why)) { const i = carInfo(c); if (i && (all || i.why)) out.push(i) }
    return out
  }
  // the log's events since last asked: [type, id, info]
  function debugEvents() {
    const out = dbgEvents.map(([type, x]) => {
      const i = cars.includes(x) ? carInfo(x) : (() => { for (const F of FLEETS()) if (F.list.includes(x)) return fleetInfo(F, x) })()
      return [type, idOf(x), i]
    })
    dbgEvents.length = 0
    return out
  }
  // the background cars on the road (for picking one in debug mode)
  const carsOn = () => cars.filter(c => c.P && c.wait <= 0 && !c.stuck && shown(c))
  // solid vehicle queries for first-person walking and driving (reused pool: zero GC per frame)
  const playerRef = { player: true }
  let playerCars = []
  const nvPool = []
  let tractorV = 0
  // how high one of them is along it (carride.js), for somebody on foot (walk.js): measured the first time it is asked for
  const topsSeen = new WeakMap()
  function topsOf(b) {
    const o = b.obj
    if (!o) return b.ref?.mi === undefined ? null : roadTops(b.ref.mi)
    let T = topsSeen.get(o)
    if (T === undefined) {
      if (cr.list.includes(o)) T = geometryTops([cruiserBody, cruiserRoof, cruiserRest], CAR_L / 2 / CAR_SIZE, CAR_HW / CAR_SIZE, CAR_SIZE)
      else { const k = o === b.ref?.model ? CAR_SIZE : baseOf(o); T = modelTops(o, b.half / k, b.hw / k, k) }
      topsSeen.set(o, T)
    }
    return T
  }
  // (tall: those this far over and under y too: what is heard, not only what is in the way)
  function nearVehicles(x, z, y, r, out, tall = 2.6) {
    let n = 0
    const add = (bx, by, bz, hx, hz, half, hw, vx, vz, mass, kind, ref, obj, rise) => {
      if (Math.abs(by - y) >= tall) return
      const reach = r + half + 1.5
      if (Math.abs(bx - x) > reach || Math.abs(bz - z) > reach) return
      let b = nvPool[n]
      if (!b) b = nvPool[n] = { x: 0, y: 0, z: 0, hx: 1, hz: 0, half: 0, hw: 0, vx: 0, vz: 0, mass: 1, kind: 'car', ref: null, obj: null, rise: 0, topsOf }
      n++
      b.obj = obj; b.rise = rise
      b.x = bx; b.y = by; b.z = bz; b.hx = hx; b.hz = hz; b.half = half; b.hw = hw
      b.vx = vx; b.vz = vz; b.mass = mass; b.kind = kind; b.ref = ref
      out.push(b)
    }
    for (const j of nearCars(x, z, r + CAR_L + 2)) {
      const c = cars[j]
      if (c.P && c.wait <= 0 && c.fade > .2 && shown(c)) add(c.x, c.y, c.z, c.hx, c.hz, CAR_L / 2, CAR_HW, c.hx * c.v, c.hz * c.v, 1, 'car', c, c.model ?? null, c.rise ?? 0)
    }
    for (const mi of nearMovers(x, z, r + moverHalf + 3)) {
      const m = movers[mi]
      if (m.ref !== playerRef && !m.ref?.crowd) add(m.x, m.y, m.z, m.hx, m.hz, m.half, m.hw, m.hx * m.v, m.hz * m.v, m.half > 3 ? 4.5 : 1, 'mover', m.ref, m.obj, m.rise)
    }
    if (cr.dur > 0) for (let i = 0; i < cr.list.length; i++) {
      const o = cr.list[i]
      if (o.visible) add(o.position.x, o.position.y, o.position.z, Math.cos(o.rotation.y), -Math.sin(o.rotation.y), CAR_L / 2, CAR_HW, Math.cos(o.rotation.y) * cr.v, -Math.sin(o.rotation.y) * cr.v, 1.2, 'car', o, o, Math.tan(o.rotation.z))
    }
    for (let i = 0; i < tractors.length; i++) {
      const o = tractors[i].obj
      if (o.visible) add(o.position.x, o.position.y, o.position.z, Math.cos(o.rotation.y), -Math.sin(o.rotation.y), 2.2 * BIG_SIZE, 1.1 * BIG_SIZE, Math.cos(o.rotation.y) * tractorV, -Math.sin(o.rotation.y) * tractorV, 2.2, 'mover', tractors[i], o, Math.tan(o.rotation.z))
    }
    for (let i = 0; i < wrecks.length; i++) {
      const o = wrecks[i].o
      add(o.position.x, o.position.y, o.position.z, Math.cos(o.rotation.y), -Math.sin(o.rotation.y), 3.6, 1.4, 0, 0, 5, 'mover', wrecks[i], o, 0)
    }
    return out
  }
  function hitVehicle(obs, nx, nz, closingKmh) {
    if (obs.kind !== 'car' || !obs.ref?.P) return
    const c = obs.ref
    const force = Math.min(1.4, closingKmh / 65)
    c.v = Math.max(0, c.v * .12)
    c.hitT = Math.min(2.4, Math.max(c.hitT || 0, .55 + closingKmh / 48))
    c.hitForce = Math.min(1, Math.max(c.hitForce || 0, closingKmh / 75))
    // Knock the struck car away along the impact direction and spin it out
    const pushV = Math.min(14, force * 9.5)
    c.hitVx = (c.hitVx || 0) - nx * pushV
    c.hitVz = (c.hitVz || 0) - nz * pushV
    const side = (-nx * (-c.hz) + (-nz) * c.hx)
    c.hitYawV = Math.max(-4.5, Math.min(4.5, (c.hitYawV || 0) + (side || 1) * force * 2.2))
  }
  return {
    retraffic, nearVehicles, hitVehicle, setPlayerCars(list) { playerCars = list },
    // (everything they draw: the intro film hides it, film.js)
    root,
    all, cars, trucks, naste, buses, dumpers, sopbil, hax, cruise, ville, tractors: tractorFleet, trains: trainFleet, plane: planeFleet,
    debugInfo, debugHeld, debugList, debugEvents, carsOn, idOf,
    // (the traffic lights, for probing their clocks from a script: lights.js)
    debugLights: () => lights,
    // (the player's vehicles as the cars see them, with the speed each was seen going: tests)
    debugMovers: () => movers,
    lightsAt: node => !!lights.at(node),
    lightsList: () => lights.list.map(l => ({ x: Math.round(l.x), z: Math.round(l.z), thru: l.thru, main: [...l.main], side: [...new Set(l.node.m.map(m => m.id))].filter(id => !l.main.has(id)), s0: lights.state(l, 0), s1: lights.state(l, 1), skip: l.skip, held: +l.sig.held.toFixed(1), want: l.group[0].want ? l.group[0].want.map(v => +v.toFixed(1)) : null })),
    // a lit junction's lights now (debug mode): its through road, and the state of each phase ('g', 'y', 'r'), and how
    // long its all-red has been held for a busy box
    lightState(node) { const l = lights.at(node); return l ? { thru: l.thru, main: lights.state(l, 0), other: lights.state(l, 1), held: l.sig.held, want: l.group[0].want ?? null } : null },
    debugLog(on) { dbgOn = !!on; if (!on) dbgEvents.length = 0 },
    // debug mode's stress test: k times the fleets' caps and the road cars (1: as in normal play). The fleets take it at
    // their next set(n) (world.setStress draws the world again); the spare cars come on from the edges over a few seconds
    setStress(k) {
      stress = clamp(Math.round(k) || 1, 1, STRESS_MAX)
      for (const c of cars) if (c.spare && c.spare <= stress && !c.P && !(c.wait > 0)) c.wait = .5 + r() * 8
    },
    // debug mode's queue scenario (scripts, window.__world.debugQueue): n background cars standing nose to tail on road
    // id, from the stop line of the junction it shares with road toward back along it, up to n or the whole road short of
    // its other end (r9 from K8 back to the K1 roundabout: the traffic coming round the ring for r9 then queues there). Each drives on
    // from there on a tour of its own. Returns the cars' ids; debugQueueLeft(ids) how many of them have not yet passed that junction
    debugQueue(id, toward, n = 20) {
      const G = L.net.graph, R = G?.roads[id]
      const node = G?.nodes.find(nd => !nd.ring && nd.m.some(m => m.id === id) && nd.m.some(m => m.id === toward))
      if (!R || !node) return []
      const m = node.m.find(m => m.id === id), dir = m.s > R.len / 2 ? 1 : -1, lt = lights.at(node)
      const gap = CAR_L + 1.6, s0 = m.s - dir * ((lt?.stop ?? 6) + 1)
      const out = []
      for (const c of cars) {
        if (out.length >= n) break
        if (c.stuck || c.ragg || c.job || c.meetP || c.spare > stress || !c.P) continue
        // (past the road's start: on back round the ring, the cars that went into it)
        // (not up into the junction at its other end, the ring: a queue on purpose, not one standing in the ring)
        const s = s0 - dir * out.length * gap
        const P = (dir > 0 ? s >= 12 && s <= R.len : s >= 0 && s <= R.len - 12) ? TR.from(id, s, dir, r) : null
        if (!P) break
        release(c); c.P = P; c.s = 0; c.ni = 0; c.v = 0; c.wait = 0; c.ghost = 0; c.held = 0; c.jw = 0; c.parkP = null; laneReset(c)
        c.on = true; c.fade = 1; c.qNode = node
        const p = P.at(0); c.x = p[0]; c.y = p[1]; c.z = p[2]
        out.push(c)
      }
      return out.map(c => cars.indexOf(c))
    },
    // debug mode: n vehicles of kind (lastbil, buss, dumper, sopbil) summoned to the junction node (a graph node), on
    // ways from each of its arms through it to each other (infra.junctionRoutes); background cars (kind 'bil') come up
    // each arm towards it in a queue instead, each on a tour of its own from there. Returns how many came
    debugSummon(kind, node, n = 10) {
      if (kind === 'bil') {
        const arms = []
        for (const m of node?.m ?? []) for (const dir of m.end == null ? [1, -1] : [m.end === 0 ? 1 : -1]) arms.push([m.id, m.s, -dir])
        if (!arms.length) return 0
        // (dir: the way towards the junction; each car CAR_L + 3 behind the one before it on its arm, from 14 out)
        const list = Array.from({ length: n }, (_, k) => { const [id, s, dir] = arms[k % arms.length], back = 14 + Math.floor(k / arms.length) * (CAR_L + 3); return [id, s - dir * back, dir, null] })
        return this.debugScene(list, false).filter(i => i >= 0).length
      }
      const opt = SUMMON[kind], paths = opt && infra.junctionRoutes?.(node)
      if (!paths?.length) return 0
      const F = shuttle(kind, paths, i => MODELS[kind](i), { speed: kmh(VEHICLE_MAX[kind] ?? VEHICLE_MAX.lastbil), dwell: 2, park: 2, wb: opt.wb, max: 1e3, pace: true })
      F.set(n)
      // (one on each path at once; the next lot 4 s behind them: their clocks 4 s short of coming round to the start)
      F.list.forEach((v, i) => { const w = v.T + v.T1, b = Math.floor(i / paths.length); v.off = ((w - b * 4) % w + w) % w; v.tc = null })
      summoned.push(F)
      return F.list.length
    },
    // ... and all of them gone again
    // the queues' costs on the trips' ways (traffic.js congest): { delays, planned, replans }
    debugQueues: () => ({ delays: TR.delays ?? new Map(), planned: TR.planned ?? new Map(), replans }),
    debugUnsummon() { for (const F of summoned) F.set(0); summoned.length = 0 },
    get summonedCount() { return summoned.reduce((a, F) => a + F.list.length, 0) },
    // a scenario of a few cars on their own (tests, scripts): every background car off the road (only), and then each
    // one asked for put on road id at s going dir, on a tour to the graph node goal (its nid, or the node nearest a
    // point [x, z]: a dead end's has no nid; or null), turning on to the roads via in order. Returns their indices
    debugScene(list, only = true) {
      const G = L.net.graph
      if (only) for (const c of cars) { release(c); c.P = null; c.wait = 1e9 }
      // (the cars off the road first, then the ones on it furthest from the first car's place)
      const p0 = list[0] && G.roads[list[0][0]] ? pointOn(G.roads[list[0][0]], list[0][1]) : [0, 0]
      const free = cars.filter(c => !c.stuck && !c.ragg && !c.job && !c.meetP && !c.spare && (only || !c.P || c.wait <= 0)).sort((a, b) => (!!a.P - !!b.P) || Math.hypot(b.x - p0[0], b.z - p0[1]) - Math.hypot(a.x - p0[0], a.z - p0[1]))
      return list.map(([id, s, dir, goal, via], k) => {
        const to = goal == null ? null : Array.isArray(goal) ? G.nodes.reduce((a, n) => Math.hypot(n.p[0] - goal[0], n.p[1] - goal[1]) < Math.hypot(a.p[0] - goal[0], a.p[1] - goal[1]) ? n : a) : G.nodes.find(n => n.nid === goal)
        const c = free[k], P = c && TR.from(id, s, dir, r, to, via)
        if (!P) return -1
        release(c); c.P = P; c.s = 0; c.ni = 0; c.v = 0; c.wait = 0; c.ghost = 0; c.held = 0; c.jw = 0; c.parkP = null; laneReset(c)
        c.on = true; c.fade = 1
        const p = P.at(0); c.x = p[0]; c.y = p[1]; c.z = p[2]
        return cars.indexOf(c)
      })
    },
    // (and the state of each of them: for the scenario's scripts)
    debugClaims(x, z) { const out = []; for (const [n, m] of claims) if (Math.hypot(n.p[0] - x, n.p[1] - z) < 30) for (const [o, K] of m) out.push({ i: cars.indexOf(o), x: Math.round(o.x), z: Math.round(o.z), v: +o.v.toFixed(1), why: o.why, jwhy: o.jwhy, lit: o.lit, held: +(o.held || 0).toFixed(0), thru: K.thru ?? null, ghost: o.ghost > 0, shown: shown(o) }); for (const [n, a] of committed) if (Math.hypot(n.p[0] - x, n.p[1] - z) < 30) for (const [o] of a) out.push({ com: cars.indexOf(o), x: Math.round(o.x), z: Math.round(o.z), v: +o.v.toFixed(1) }); for (const [n, f] of prio) if (Math.hypot(n.p[0] - x, n.p[1] - z) < 30) out.push({ prio: cars.indexOf(f) }); return out },
    debugQueueState: ids => ids.map(i => { const c = cars[i]; return c && { i, s: +c.s.toFixed(1), v: +c.v.toFixed(1), why: c.why ?? null, jwhy: c.jwhy ?? null, lit: !!c.lit, held: +(c.held || 0).toFixed(1), ghost: c.ghost > 0, x: Math.round(c.x), z: Math.round(c.z) } }),
    debugQueueLeft(ids) { return ids.filter(i => { const c = cars[i]; if (!c?.P || c.qNode == null) return false; const J = c.P.nodes.find(J => J.node === c.qNode); if (J && c.s < J.sOut) return true; c.qNode = null; return false }).length },
    // developer mode (world index.js, shift-click): one of the player's trucks back to its depot, a bus to the bus station
    // and on to another line, to clear a jam. Returns what it did ('depot', 'station') or null
    sendHome(obj) {
      if (buses.sendHome?.(obj, true)) return 'station'
      for (const F of [trucks, dumpers, sopbil]) if (F.sendHome?.(obj)) return 'depot'
      return null
    },
    // night: 0 by day, 1 at night; it thins out the background traffic
    // winter's speed cap (speeds.js winterCap: k, winter's strength, and fall, how hard it snows)
    weather(k, fall = 0) {
      capKmh = winterCap(k, fall); capU = kmh(capKmh); winterNow = k; fallNow = fall
      // (the first weather, as the map loads: the dump trucks were made before it, in summer's kit)
      if (!weathered) { weathered = true; dumpers?.regear?.() }
    },
    // the snow on the roads for the ploughs to clear (winter.js roadSnow; null: none)
    setRoadSnow(f) { roadSnow = f ?? null },
    get cap() { return capKmh },
    update(t, dt, still, night = 0) {
        calm = still; worldT = t; cr.v = still ? 0 : CRUISE_V; tractorV = still ? 0 : TRACTOR_V
      gridCars()
      // (where the player's vehicles were last drawn: for the cars and each other to keep clear of)
      movers.length = 0
      // (half: its model's half length, at the size it is drawn at, o.base)
      // (each one's collision box, BOX: its half length and half width as drawn, unscaled; ref.hw: its half width in the
      // world, for its own look ahead)
      const mover = (o, [half, hw], ref) => {
        if (!(o?.visible && o.scale.x > .5 * baseOf(o))) return
        const k = baseOf(o), u = o.userData, p = o.position
        if (ref) ref.hw = hw * k
        // (its speed since last frame, for the cars following it: none for a jump, as one is put somewhere new. It moved
        // in the last frame's update, below, so by the last frame's dt, moverDt: over this one's it reads fast and slow
        // in turn as the frames come unevenly)
        let mv = 0
        if (moverDt > 0 && u.mx != null) { mv = Math.hypot(p.x - u.mx, p.z - u.mz) / moverDt; if (mv > 2 * MOVER_V) mv = 0 } else if (u.mx != null) mv = u.mv || 0
        u.mx = p.x; u.mz = p.z; u.mv = mv
        movers.push({ x: p.x, y: p.y, z: p.z, hx: Math.cos(o.rotation.y), hz: -Math.sin(o.rotation.y), half: half * k, hw: hw * k, v: mv, ref, obj: o, rise: Math.tan(o.rotation.z) })
      }
      for (const v of trucks.list) mover(v.obj, BOX.lastbil, v)
      for (const v of naste.list) mover(v.obj, BOX.naste, v)
      for (const v of buses.list) mover(v.obj, BOX.buss, v)
      { const tr = dumpers.trailer(); if (tr) mover(tr, BOX.trailer, tr) }
      for (const v of sopbil.list) mover(v.obj, BOX.sopbil, v)
      for (const F of summoned) for (const v of F.list) mover(v.obj, BOX[F.kind], v)
      for (const v of dumpers.list) mover(v.obj, BOX.dumper, v)
      for (const r of hx.runs) mover(r.obj, BOX.hax, r)
      mover(vl.obj, BOX.ville, vl)
      for (const c of crowds) movers.push(c)
      for (const playerCar of playerCars) movers.push({
        x: playerCar.x, y: playerCar.y, z: playerCar.z,
        hx: Math.cos(playerCar.h), hz: -Math.sin(playerCar.h),
        half: SIZES[playerCar.kind].half, hw: SIZES[playerCar.kind].hw, v: Math.abs(playerCar.v), ref: playerRef,
      })
      // (the queues at the lights: the cars on the roads and the trucks and buses, which count double)
      lightLoad.length = 0
      for (const c of cars) if (c.P && shown(c)) lightLoad.push(c)
      gridMovers()
      for (const m of movers) lightLoad.push({ x: m.x, z: m.z, hx: m.hx, hz: m.hz, w: 2, ref: m.ref })
      lights.update(still ? 0 : dt, boxBusy, lightLoad)
      nightK = night
      trucks.update(t, still); naste.update(t, still); buses.update(t, still); sopbil.update(t, still); dumpers.update(t, still, dt); hax.update(t, dt, still); cruise.update(t, still); ville.update(still, dt); updateWrecks(dt); tractorFleet.update(t, still, dt); trainFleet.update(t, still)
      for (const F of summoned) F.update(t, still)
      updateCars(dt, lerp(1, .3, night), still); planeFleet.update(t, still)
      hideOnGaps()
      if (boxesOn) drawBoxes()
      moverDt = dt
    },
    // where the camera looks (x, z) and how far round it (r) the background cars look round themselves every frame;
    // further off they look hz times a second (THINK_HZ; fewer on a tight frame budget, budget.js). r 0: every car
    // every frame
    setFocus(x, z, r, hz = THINK_HZ) { focusX = x; focusZ = z; focusR2 = r > 0 ? r * r : 0; THINK = 1 / hz },
    // developer mode (world index.js, the B key): the collision boxes drawn on the road, the player's vehicles orange
    // (one going anyway, boss, or giving way at a junction, magenta), the cars cyan, anything driving through others red
    showBoxes(on) { boxesOn = on ?? !boxesOn; if (!boxesOn) boxLines.visible = false; else drawBoxes(); return boxesOn },
    // the villagers' road blocks: [{ id, s, x, y, z, hx, hz, half }], each on street id at s, its crowd half a road wide along (hx,
    // hz) across it. The cars turn round or go another way; what has no other way waits before it until they let it through (STUCK_LONG)
    setBlocks(list) {
      bars.splice(0, bars.length, ...list)
      crowds.splice(0, crowds.length, ...list.map(b => ({ x: b.x, y: b.y, z: b.z, hx: b.hx, hz: b.hz, half: b.half, hw: 1.2, v: 0, ref: { crowd: true }, obj: null, rise: 0 })))
      TR.reroad(); closed.gen++
    },
    // is something on its way through at (x, z), within d: the crowd steps aside
    passing(x, z, d = 13) {
      for (const m of movers) if (m.ref && !m.ref.crowd && (m.ref === playerRef || m.ref.ghost > 0) && Math.hypot(m.x - x, m.z - z) < d + m.half) return true
      for (const j of nearCars(x, z, d)) { const c = cars[j]; if (c.P && c.ghost > 0 && Math.hypot(c.x - x, c.z - z) < d) return true }
      return false
    },
    // the fleets' ways round a road block (infra.js routes, the ones that change): see shuttle's reroute
    reroute(R) {
      if (R.lastbil) trucks.reroute?.(R.lastbil, R.lastbilHem)
      if (R.naste) naste.reroute?.(R.naste, R.nasteHem)
      if (R.buss) buses.reroute?.(R.buss, R.bussHem)
      if (R.dumpers) dumpers.reroute?.(R.dumpers)
    },
    // the E18 blockade: { x, z } while it stands, null when the road is open
    setGate(g) {
      if (g ? gate && g.x === gate.x && g.z === gate.z : !gate) return
      gate = g; gateS.clear(); gateGen++
    },
  }
}
