// The Sköldvik tanker's comings and goings, as plain numbers (no three.js), so the tests can drive it.
//
// A tanker lies at the refinery's berth in Sköldviksfjärden, bow to the north, for a long while (DOCK). Then it
// leaves: it backs slowly off the berth down the fjord to the wide water south of it (back), turns round there
// (turn) and sails bow first down the fjord and off the south edge of the board (out). The berth stays empty for a
// while (away), and then the next tanker sails in from the edge, bow first all the way, and comes to rest at the
// berth (in). Few tankers call at Sköldvik, so the ship is seen moving only now and then: about every ten minutes.
//
// Everything runs on the world clock: pose(t) gives where the ship is at time t, so it needs no state of its own.
import { BOARD, rng, lerp, clamp } from './geo.js'

// the berth: the ship's centre (its local origin) and heading. A heading a turns the ship's bow (local +x) to the
// world direction (cos a, -sin a), as three.js's rotation.y does
export const BERTH = { x: 377, z: 588, a: Math.PI / 2 + .04 }
const BOARD_BERTH = BERTH
// the hull in the ship's own frame: from the stern (x = -AFT) to the stem (x = FORE), BEAM wide
export const HULL = { AFT: 28, FORE: 36, BEAM: 10 }

const bowDir = a => [Math.cos(a), -Math.sin(a)]
const headingOf = (dx, dz) => Math.atan2(-dz, dx)

// the way from the berth to beyond the board's south edge, down the fjord (traced from the depths in land.js). It
// starts straight astern of the berthed ship, so the ship backs off along its own line. TURN is the waypoint in the
// wide water where it turns round; the last one is far enough past the edge for the whole ship to be off the board
const [bx, bz] = bowDir(BERTH.a)
export const ROUTE = [
  [BERTH.x, BERTH.z], [BERTH.x - bx * 40, BERTH.z - bz * 40], [366, 672], [337, 716],
  [345, 750], [364, 784], [392, 808], [401, 832], [403, 860], [404, 900], [404, 960],
]
export const TURN = 3

// speeds in units a second, accelerations in units a second squared, times in seconds
export const SPEED = { back: 1.1, sail: 2, backAcc: .015, sailAcc: .02, turn: 75 }
const SPEEDS = SPEED
// how long the berth is busy and how long it stays empty, drawn afresh for each tanker
export const DOCK = [420, 660], AWAY = [300, 540]

// a centripetal Catmull-Rom line through the points, sampled every so often: its points, their distance along it
function smoothLine(pts, per = 16) {
  const P = [pts[0].map((v, i) => 2 * v - pts[1][i]), ...pts, pts.at(-1).map((v, i) => 2 * v - pts.at(-2)[i])]
  const out = [], knots = []
  const tj = (a, b) => Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1])) || 1e-6
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]]
    const t0 = 0, t1 = t0 + tj(p0, p1), t2 = t1 + tj(p1, p2), t3 = t2 + tj(p2, p3)
    knots.push(out.length)
    for (let k = 0; k < per; k++) {
      const t = t1 + (t2 - t1) * k / per, at = []
      for (let c = 0; c < 2; c++) {
        const A1 = (t1 - t) / (t1 - t0) * p0[c] + (t - t0) / (t1 - t0) * p1[c]
        const A2 = (t2 - t) / (t2 - t1) * p1[c] + (t - t1) / (t2 - t1) * p2[c]
        const A3 = (t3 - t) / (t3 - t2) * p2[c] + (t - t2) / (t3 - t2) * p3[c]
        const B1 = (t2 - t) / (t2 - t0) * A1 + (t - t0) / (t2 - t0) * A2
        const B2 = (t3 - t) / (t3 - t1) * A2 + (t - t1) / (t3 - t1) * A3
        at.push((t2 - t) / (t2 - t1) * B1 + (t - t1) / (t2 - t1) * B2)
      }
      out.push(at)
    }
  }
  knots.push(out.length)
  out.push([...pts.at(-1)])
  const s = [0]
  for (let i = 1; i < out.length; i++) s.push(s[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]))
  return { pts: out, s, knots }
}

// a run of length len that speeds up to v at acc, cruises and slows to a stop the same way: its time T and the
// distance covered after τ seconds
export function run(len, v, acc) {
  let ta = v / acc
  if (v * ta > len) { v = Math.sqrt(len * acc); ta = v / acc }
  const tc = (len - v * ta) / v, T = 2 * ta + tc
  const at = τ => {
    τ = clamp(τ, 0, T)
    if (τ < ta) return acc * τ * τ / 2
    if (τ < ta + tc) return v * ta / 2 + v * (τ - ta)
    const r = T - τ
    return len - acc * r * r / 2
  }
  const speed = τ => τ <= 0 || τ >= T ? 0 : Math.min(v, acc * τ, acc * (T - τ))
  return { T, at, speed }
}

const ease = k => k * k * (3 - 2 * k)

// plan: the board's harbour unless given another (a map with its own coast: the berth, the way out from it and the
// waypoint it turns at, and k, how much faster it goes there, a bigger map's way being longer)
export function makeVoyage(seed = 57, { berth: BERTH = BOARD_BERTH, route = ROUTE, turn = TURN, k = 1 } = {}) {
  const SPEED = { ...SPEEDS, back: SPEEDS.back * k, sail: SPEEDS.sail * k, backAcc: SPEEDS.backAcc * k, sailAcc: SPEEDS.sailAcc * k }
  const line = smoothLine(route)
  const len = line.s.at(-1), sTurn = line.s[line.knots[turn]]
  // a point on the line at distance d from the berth, and the line's direction there
  function along(d) {
    d = clamp(d, 0, len)
    let i = 1
    while (i < line.s.length - 1 && line.s[i] < d) i++
    const [a, b] = [line.pts[i - 1], line.pts[i]], k = (d - line.s[i - 1]) / (line.s[i] - line.s[i - 1] || 1)
    return { x: lerp(a[0], b[0], k), z: lerp(a[1], b[1], k) }
  }
  // the ship's centre at distance d, and its line's direction there: the chord from a point astern to one ahead,
  // as a long ship lies along a bend (so the heading turns slowly, not at each kink of the line)
  function at(d) {
    const p = along(d), a = along(d - 16), b = along(d + 16)
    return { x: p.x, z: p.z, dx: b.x - a.x, dz: b.z - a.z }
  }
  const back = run(sTurn, SPEED.back, SPEED.backAcc)
  const out = run(len - sTurn, SPEED.sail, SPEED.sailAcc)
  const inb = run(len, SPEED.sail, SPEED.sailAcc)
  // the heading backing into the turning place, and sailing out of it: the ship turns round, about half a turn
  const pT = at(sTurn), aIn = headingOf(-pT.dx, -pT.dz)
  const aOut = aIn + ((headingOf(pT.dx, pT.dz) - aIn) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI

  // each tanker's visit: when it docks (t0, the first is there from the start), how long it stays and how long the
  // berth then stays empty. Drawn from a seeded random source, so the same world time always gives the same ship
  const visits = []
  function visit(n) {
    while (visits.length <= n) {
      const k = visits.length, r = rng(seed * 7919 + k * 104729)
      const prev = visits[k - 1]
      const t0 = prev ? prev.t0 + prev.dock + back.T + SPEED.turn + out.T + prev.away + inb.T : 0
      visits.push({ n: k, t0, dock: r.range(...DOCK), away: r.range(...AWAY) })
    }
    return visits[n]
  }
  // the visit whose stay or voyage holds time t: the first starts docked at t = 0, so earlier times count as docked
  function visitAt(t) {
    let n = 0
    while (t >= visit(n + 1).t0 - inb.T) n++
    return visit(n)
  }

  const dockedPose = (n, t) => ({ phase: 'docked', ship: n, x: BERTH.x, z: BERTH.z, a: BERTH.a, v: 0, on: true, t })
  // where the ship is at world time t: phase, which ship (n, its visit), centre x, z, heading a, speed v, and on:
  // whether it is on the board at all
  function pose(t) {
    if (t < 0) return dockedPose(0, t)
    const V = visitAt(t), next = visit(V.n + 1)
    let τ = t - V.t0
    if (τ < 0) {
      // sailing in, bow first from the edge to the berth: the line run backwards
      τ += inb.T
      const p = at(len - inb.at(τ))
      return { phase: 'in', ship: V.n, x: p.x, z: p.z, a: headingOf(-p.dx, -p.dz), v: inb.speed(τ), on: true, t }
    }
    if ((τ -= V.dock) < 0) return dockedPose(V.n, t)
    if (τ < back.T) {
      const p = at(back.at(τ))
      return { phase: 'back', ship: V.n, x: p.x, z: p.z, a: headingOf(-p.dx, -p.dz), v: back.speed(τ), on: true, t }
    }
    if ((τ -= back.T) < SPEED.turn) {
      return { phase: 'turn', ship: V.n, x: pT.x, z: pT.z, a: lerp(aIn, aOut, ease(τ / SPEED.turn)), v: 0, on: true, t }
    }
    if ((τ -= SPEED.turn) < out.T) {
      const p = at(sTurn + out.at(τ))
      return { phase: 'out', ship: V.n, x: p.x, z: p.z, a: headingOf(p.dx, p.dz), v: out.speed(τ), on: true, t }
    }
    // off the board: the berth is empty until the next one sails in
    const p = at(len)
    return { phase: 'away', ship: next.n, x: p.x, z: p.z, a: headingOf(-p.dx, -p.dz), v: 0, on: false, t }
  }

  return { pose, visit, line, len, sTurn, times: { back: back.T, turn: SPEED.turn, out: out.T, in: inb.T } }
}

// a point of the hull's outline in world space, for a ship at pose p: u along the ship (bow +), w across it
export function hullPoint(p, u, w) {
  const c = Math.cos(p.a), s = Math.sin(p.a)
  return [p.x + u * c + w * s, p.z - u * s + w * c]
}

// is the whole ship off the board (past its south edge)?
export const offBoard = p => [[-HULL.AFT, 0], [HULL.FORE, 0], [0, -HULL.BEAM / 2], [0, HULL.BEAM / 2]]
  .every(([u, w]) => hullPoint(p, u, w)[1] > BOARD.z1)

// ---------- the lane it breaks in the ice ----------
// In winter the ship breaks the ice where its hull has been: a lane as wide as the ship, so the ice comes right up to
// the hull, filled with broken ice (floes in grey slush) and with ragged edges (laneOutline). The lane stays open for LANE.hold seconds, then freezes over from its edges until it is gone at LANE.life.
// The lane is the ship's footprint at a pose every LANE.step seconds of world time (on a fixed grid of times, so the
// pieces don't creep as time passes), and its footprint now.
export const LANE = { step: 3, hold: 240, life: 420, pad: .3 }

// how open a piece of the lane still is, age seconds after the ship was there: 1 open, 0 frozen over
export function laneOpen(age) {
  if (age <= LANE.hold) return 1
  const k = clamp((age - LANE.hold) / (LANE.life - LANE.hold), 0, 1)
  return 1 - k * k * (3 - 2 * k)
}

// the lane's pieces at world time t: each a footprint of the ship (x, z, a as a pose), its age, how open it still is
// (open), and a seed for its floes. A ship lying still (at the berth, or turning on the spot at one heading) leaves
// one piece, not one a step
export function iceLane(V, t) {
  const out = [], seen = new Set()
  const add = (p, age) => {
    if (!p.on) return
    const key = `${p.x.toFixed(2)},${p.z.toFixed(2)},${p.a.toFixed(3)}`
    if (seen.has(key)) return
    seen.add(key)
    out.push({ x: p.x, z: p.z, a: p.a, age, open: laneOpen(age), seed: hashKey(key) })
  }
  add(V.pose(t), 0)
  for (let ts = Math.floor(t / LANE.step) * LANE.step; ts > t - LANE.life && ts >= 0; ts -= LANE.step) add(V.pose(ts), t - ts)
  return out.filter(q => q.open > 0)
}
function hashKey(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return (h >>> 0) % 2147483646 + 1
}

// a piece of lane's outline, in the ship's frame ([u along, w across]), its half-width h: square astern, blunt ahead
// (so the pieces overlap into a smooth lane, and a round pool where the ship turns on the spot), its sides ragged: each
// point pulled in by up to rough of h, the same every time for the same piece (salt: another outline of it). Points run
// down the left side from the stern, round the bow and back up the right, so a fan from the middle covers it
export const LANE_SIDE = 14
export function laneOutline(q, h, rough = .12, salt = 0) {
  const r = rng((q.seed + salt * 7919) % 2147483646 + 1), A = -HULL.AFT - LANE.pad, F = HULL.FORE + LANE.pad, B = F - 5
  const side = sd => Array.from({ length: LANE_SIDE }, (_, i) => [A + (B - A) * i / (LANE_SIDE - 1), sd * h * (1 - rough * r())])
  const left = side(-1), right = side(1).reverse()
  return [...left, [F, -h * (.55 - rough * .3 * r())], [F, h * (.55 - rough * .3 * r())], ...right]
}

// the floes in a piece of lane: [x, z, size, turn], inside the ship's footprint, the same every time for the same piece
export function laneFloes(q, n = 12) {
  const r = rng(q.seed), out = []
  for (let k = 0; k < n; k++) {
    const u = r.range(-HULL.AFT - LANE.pad, HULL.FORE + LANE.pad), w = r.range(-1, 1) * (HULL.BEAM / 2 + LANE.pad) * .9
    out.push([...hullPoint(q, u, w), r.range(.6, 2.2), r() * Math.PI])
  }
  return out
}
