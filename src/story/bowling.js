// The rules of Nattskiftets bowling (place: world/oil/oilside.js LANE; seen and played: bowlingworld.js): an oil barrel rolled at
// ten traffic cones. Each cone is a small rigid body: it is knocked over, flies, tumbles, hits others and comes to rest on
// its own corners and tip. No DOM, no three.js (tests/bowling.test.js).
import { LANE } from '../world/oil/oilside.js'
import { createCharge } from './charge.js'

const { abs, hypot, max, min, sign, sin, cos, tan } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v

export const ROUNDS = 5, BOWLERS = [{ name: 'Siv', points: 78 }, { name: 'Göran', points: 54 }, { name: 'Kaj', points: 9 }]
export const bowlTable = best => [...BOWLERS, ...(best ? [{ name: 'Du', points: best, you: true }] : [])].sort((a, b) => b.points - a.points)
// back: how far back up the ramp it is pulled at full strength
export const BARREL = { r: .3, half: .34, start: -1.9, back: .6, mass: 11 }
// how high over its foot a cone's weight is, and how far out the lane's curbs and the wall behind it stop things
export const CONE_MID = .16
const GUTTER = LANE.half + .12 - BARREL.half * .8, CURB = LANE.half + .74, END = LANE.l + .1, STOP = LANE.l - BARREL.r
const SPOTS = (() => { const o = []; for (let r = 0; r < 4; r++) for (let k = 0; k <= r; k++) o.push([LANE.pins + r * .68, (k - r / 2) * .74]); return o })()
// what a cone meets the floor with, and the balls along it that others meet: up from its middle, and how big
const FEET = [[-.2, -CONE_MID, -.2], [.2, -CONE_MID, -.2], [-.2, -CONE_MID, .2], [.2, -CONE_MID, .2], [0, .48, 0]]
const BALLS = [[-.06, .17], [.14, .11], [.33, .065]], TURNS = 1 / .03 // (how easily it is turned, for its weight)
const SPREAD = .4, WIDE = 1.5, UP = .1, GRIP = .35 // (cones meet each other by their broad feet)
const TICK = 1 / 240, CURVE = 1.15, AIM = .15, FAST = 9
// the blow is seen slowly: how slowly, for how long, and how long till all is as usual (s)
const SLOW = { k: .3, hold: .55, over: 1 }

// the lane: u along it, y up, v across (+ to the right as one looks down it)
export function createBowling(on) {
  let pending = 0, struck = 0, rest = 0
  const cone = ([u, v]) => ({ u, y: CONE_MID, v, u0: u, v0: v, du: 0, dy: 0, dv: 0, q: [0, 0, 0, 1], wu: 0, wy: 0, wv: 0, up: 1, still: 0, awake: false, tripped: false, down: false, cleared: false })
  const r = [0, 0, 0]
  // where a point of a cone is from its middle, as it is turned
  function turned(q, x, y, z) {
    const [a, b, c, d] = q, tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x)
    r[0] = x + d * tx + b * tz - c * ty; r[1] = y + d * ty + c * tx - a * tz; r[2] = z + d * tz + a * ty - b * tx
  }
  // a push j along n at r; and how heavy the cone is for one there
  function push(p, j, nx, ny, nz, rx, ry, rz) {
    p.du += j * nx; p.dy += j * ny; p.dv += j * nz
    p.wu += j * TURNS * (ry * nz - rz * ny); p.wy += j * TURNS * (rz * nx - rx * nz); p.wv += j * TURNS * (rx * ny - ry * nx)
  }
  const light = (nx, ny, nz, rx, ry, rz) => 1 + TURNS * ((ry * nz - rz * ny) ** 2 + (rz * nx - rx * nz) ** 2 + (rx * ny - ry * nx) ** 2)
  const wake = p => { p.awake = true; p.still = 0 }

  function floor(p) {
    let under = 0
    for (const f of FEET) {
      turned(p.q, f[0], f[1], f[2])
      const [x, y, z] = r, deep = -(p.y + y)
      if (deep <= 0) continue
      under = max(under, deep)
      const vy = p.dy + p.wv * x - p.wu * z
      if (vy >= 0) continue
      const j = -(vy < -1.2 ? 1.3 : 1) * vy / light(0, 1, 0, x, y, z)
      push(p, j, 0, 1, 0, x, y, z)
      const sx = p.du + p.wy * z - p.wv * y, sz = p.dv + p.wu * y - p.wy * x, s = hypot(sx, sz)
      if (s < 1e-5) continue
      const nx = -sx / s, nz = -sz / s
      push(p, min(GRIP * j, s / light(nx, 0, nz, x, y, z)), nx, 0, nz, x, y, z)
    }
    p.y += under * .5
  }
  function fly(p, h) {
    p.dy -= 9.8 * h
    p.u += p.du * h; p.y += p.dy * h; p.v += p.dv * h
    const q = p.q, [a, b, c, d] = q, k = h / 2
    q[0] = a + k * (p.wu * d + p.wy * c - p.wv * b); q[1] = b + k * (p.wy * d + p.wv * a - p.wu * c); q[2] = c + k * (p.wv * d + p.wu * b - p.wy * a); q[3] = d - k * (p.wu * a + p.wy * b + p.wv * c)
    const l = hypot(q[0], q[1], q[2], q[3]); for (let i = 0; i < 4; i++) q[i] /= l
    floor(p)
    if (p.u > END && p.du > 0) { p.u = END; p.du *= -.35 }
    if (abs(p.v) > CURB && abs(p.v) < CURB + .2 && p.y < .4 && p.dv * p.v > 0) { p.v = sign(p.v) * CURB; p.dv *= -.3 }
    // (over the lane's edge it trips)
    if (!p.tripped && abs(p.v) > LANE.half + .08) { p.tripped = true; if (p.up > .6) { p.wu += sign(p.v) * 6.5; p.dy += .9 } }
    const w = 1 - .8 * h; p.wu *= w; p.wy *= w; p.wv *= w
    p.up = 1 - 2 * (q[0] * q[0] + q[2] * q[2])
    if (!p.down && p.up < .6) p.down = true
    const slow = p.du ** 2 + p.dy ** 2 + p.dv ** 2 < .02 && p.wu ** 2 + p.wy ** 2 + p.wv ** 2 < .2
    p.still = slow ? p.still + h : 0
    if (p.still > .25) { p.awake = false; p.du = p.dy = p.dv = p.wu = p.wy = p.wv = 0 }
  }
  // the barrel against a cone: how hard, or 0
  function knock(b, p) {
    if (abs(p.u - b.u) > 1.1 || abs(p.v - b.v) > 1.2) return 0
    let hard = 0
    for (const [s, size] of BALLS) {
      turned(p.q, 0, s, 0)
      const du = p.u + r[0] - b.u, dy = p.y + r[1] - BARREL.r, dv = p.v + r[2] - b.v
      const a = clamp(dv, -BARREL.half, BARREL.half), far = hypot(du, dy), k = far > BARREL.r ? BARREL.r / far : 1
      let nx = du - du * k, ny = dy - dy * k, nz = dv - a, d = hypot(nx, ny, nz)
      if (d >= size) continue
      if (d < 1e-5) { nx = du || 1; ny = dy; nz = 0; d = hypot(nx, ny) }
      // (rather a little up than into the floor: the cones fly)
      // (and out to the side they stand on, as off something round: they take their neighbours with them)
      nx /= d; nz = nz / d + clamp(dv / BARREL.half, -1.3, 1.3) * SPREAD; ny = max(ny / d, UP); const l = hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l
      const rx = r[0] - nx * size, ry = r[1] - ny * size, rz = r[2] - nz * size
      const vn = (p.du + p.wy * rz - p.wv * ry - b.du) * nx + (p.dy + p.wv * rx - p.wu * rz) * ny + (p.dv + p.wu * ry - p.wy * rx - b.dv) * nz
      if (vn >= 0) continue
      const j = -1.3 * vn / (light(nx, ny, nz, rx, ry, rz) + 1 / BARREL.mass)
      push(p, j, nx, ny, nz, rx, ry, rz); b.du -= j * nx / BARREL.mass; b.dv -= j * nz / BARREL.mass
      wake(p); hard = max(hard, -vn)
    }
    return hard
  }
  // one cone against another
  const o = [0, 0, 0]
  function clash(p, q) {
    if (abs(p.u - q.u) > .85 || abs(p.v - q.v) > .85 || abs(p.y - q.y) > .85) return 0
    let hard = 0
    for (const [s, as] of BALLS) for (const [t, bs] of BALLS) {
      const a = as * WIDE, b = bs * WIDE
      turned(p.q, 0, s, 0); o[0] = r[0]; o[1] = r[1]; o[2] = r[2]; turned(q.q, 0, t, 0)
      let nx = q.u + r[0] - p.u - o[0], ny = q.y + r[1] - p.y - o[1], nz = q.v + r[2] - p.v - o[2]
      const d = hypot(nx, ny, nz); if (d >= a + b || d < 1e-5) continue
      nx /= d; ny /= d; nz /= d
      const ax = o[0] + nx * a, ay = o[1] + ny * a, az = o[2] + nz * a, bx = r[0] - nx * b, by = r[1] - ny * b, bz = r[2] - nz * b
      const vn = (q.du + q.wy * bz - q.wv * by - p.du - p.wy * az + p.wv * ay) * nx + (q.dy + q.wv * bx - q.wu * bz - p.dy - p.wv * ax + p.wu * az) * ny + (q.dv + q.wu * by - q.wy * bx - p.dv - p.wu * ay + p.wy * ax) * nz
      if (vn >= 0) continue
      const j = -1.7 * vn / (light(nx, ny, nz, ax, ay, az) + light(nx, ny, nz, bx, by, bz))
      push(p, -j, nx, ny, nz, ax, ay, az); push(q, j, nx, ny, nz, bx, by, bz)
      if (-vn > .15) { wake(p); wake(q) }
      hard = max(hard, -vn)
    }
    return hard
  }

  const charge = createCharge(1.05, () => B.roll())
  const B = {
    phase: null, round: 0, throw: 0, points: 0, pins: SPOTS.map(cone), aim: 0, side: 0, t: 0, barrel: { u: BARREL.start, v: 0, du: 0, dv: 0, spin: 0, gone: false, stopped: false }, before: 0, rows: [], hit: false, last: null, charge,
    get power() { return charge.power },
    get up() { let n = 0; for (const p of B.pins) if (!p.down) n++; return n },
    get playing() { return B.phase !== null },
    // how far along a straight throw gets before it is at the cones, or in the ditch
    get guideEnd() {
      const slope = tan(B.aim)
      return slope ? min(LANE.pins, BARREL.start + (sign(slope) * GUTTER - B.side) / slope) : LANE.pins
    },
    // how fast time goes: slowly as the barrel strikes
    get rate() { return !struck ? 1 : struck < SLOW.hold ? SLOW.k : struck < SLOW.over ? SLOW.k + (1 - SLOW.k) * (struck - SLOW.hold) / (SLOW.over - SLOW.hold) : 1 },
    start() { B.side = B.aim = 0; B.round = B.throw = 1; B.points = 0; B.rows = []; B.set(); B.ready() },
    set() { B.pins = SPOTS.map(cone) },
    ready() {
      B.phase = 'sikta'; B.t = pending = struck = rest = 0; B.hit = false; B.last = null; charge.drop()
      Object.assign(B.barrel, { u: BARREL.start, v: B.side, du: 0, dv: 0, spin: 0, gone: false, stopped: false })
    },
    stop() { B.phase = null; B.last = null; charge.drop(); B.set() },
    // E or the button: down, and up again
    press() { if (B.phase === 'sikta') charge.press(); else if (B.phase === 'visar' && B.t > .3) B.next() },
    letGo() { if (B.phase === 'sikta') charge.letGo() },
    // step across the ramp (side -1..1) and aim (rad off straight ahead); being pulled back, the barrel stands as it was aimed
    steer(dt, side, aim) {
      if (B.phase !== 'sikta') return
      B.t += dt; charge.step(dt)
      if (!charge.on) { B.side = clamp(B.side + side * dt * 1.5, -LANE.half + .55, LANE.half - .55); B.aim = clamp(aim, -AIM, AIM) }
      const b = B.barrel, back = charge.power * BARREL.back
      b.spin += (BARREL.start - back - b.u) / BARREL.r; b.u = BARREL.start - back; b.v = B.side - back * tan(B.aim)
    },
    roll() {
      if (B.phase !== 'sikta') return false
      const v = 6.5 + charge.power * FAST, b = B.barrel
      B.phase = 'rullar'; pending = B.t = 0; B.before = B.up; charge.drop()
      b.du = v * cos(B.aim); b.dv = v * sin(B.aim); on('rulla', v)
      return true
    },
    // curve: -1..1, the barrel turned as it rolls
    step(dt, curve = 0) {
      if (B.phase === 'visar') { B.t += dt; for (pending += dt; pending >= TICK; pending -= TICK) world(TICK); if (B.t > 1.5) B.next(); return }
      if (B.phase !== 'rullar') return
      B.t += dt; pending += dt * B.rate; if (struck) struck += dt
      const b = B.barrel
      let hard = 0, blow = 0
      // (the same throw at 30, 60 or 144 fps)
      for (; pending >= TICK; pending -= TICK) {
        const h = TICK
        if (!b.stopped) {
          // (only on its way, and not in the ditch)
          if (!b.gone && !B.hit && b.u > .4) b.dv += curve * CURVE * h
          b.du *= 1 - .035 * h; b.dv *= 1 - .035 * h
          b.u += b.du * h; b.spin += b.du * h / BARREL.r
          if (!b.gone) { b.v += b.dv * h; if (abs(b.v) > GUTTER && b.u < LANE.pins + 3) { b.gone = true; b.dv = 0; on('ranna') } } else b.v += (sign(b.v) * (LANE.half + .42) - b.v) * min(1, h * 13)
          if (b.u >= STOP || b.u > LANE.pins && b.du < .4) { b.u = min(b.u, STOP); const v = b.du; b.du = b.dv = 0; b.stopped = true; if (v > 1) on('vagg') }
          for (const p of B.pins) if (!p.cleared) blow = max(blow, knock(b, p))
          if (blow && !B.hit) { B.hit = true; struck = 1e-6; on('small', blow) }
        } else rest += h
        hard = max(hard, world(h))
      }
      if (max(hard, blow) > .8) on('kagla', max(hard, blow))
      if (b.stopped && (rest > 2.6 || rest > .5 && !B.pins.some(p => p.awake && !p.cleared))) count()
    },
    next() {
      if (B.throw === 1 && B.up) {
        for (const p of B.pins) p.cleared = p.down
        B.throw = 2
        return B.ready()
      }
      if (B.round >= ROUNDS) { B.stop(); on('klar', B.points); return }
      B.round++; B.throw = 1; B.set(); B.ready()
    },
  }
  // the cones, one tick on: how hard the hardest two met
  function world(h) {
    let hard = 0
    const P = B.pins
    for (let i = 0; i < P.length; i++) {
      const p = P[i]; if (p.cleared) continue
      if (p.awake) fly(p, h)
      for (let k = i + 1; k < P.length; k++) { const q = P[k]; if (!q.cleared && (p.awake || q.awake)) hard = max(hard, clash(p, q)) }
    }
    return hard
  }
  function count() {
    // (one that stands but has left the lane has been knocked off it)
    for (const p of B.pins) if (p.up < .9 || abs(p.v) > LANE.half + .1) p.down = true
    B.phase = 'visar'; B.t = pending = 0
    const left = B.up, fell = B.before - left, strike = !left && B.throw === 1
    B.points += fell + (strike ? 10 : left ? 0 : 5); B.last = strike ? 'strike' : left ? null : 'sparr'
    ;(B.rows[B.round - 1] ??= []).push(strike ? 'X' : left ? String(fell) : '/')
    on('slag', fell, B.last)
  }
  return B
}
