// The rules of Lunchbiljard, the pool table in the canteen's gallery (place: world/oil/oilside2.js POOL_TABLE; seen and played:
// poolworld.js). Balls that slide before they roll, so a stroke above or below the middle carries the white on or draws it
// back; cushions, pockets, and a sight line that is what will happen. No DOM, no three.js (tests/pool.test.js).
import { POOL_TABLE } from '../world/oil/oilside2.js'
import { wrap } from '../world/oil/oilhaul.js'
import { createCharge } from './charge.js'

const { sin, cos, abs, hypot, min, max, sqrt, sign, PI } = Math
const clamp = (v, a, b) => v < a ? a : v > b ? b : v

export const POOL_SCORES = [
  { name: 'Siv', shots: 5 },
  { name: 'Göran', shots: 8 },
  { name: 'Kaj', shots: 14 },
]
export const poolTable = best => [...POOL_SCORES, ...(best ? [{ name: 'Du', shots: best, you: true }] : [])].sort((a, b) => a.shots - b.shots)

// 6 object balls in a tight triangle (1+2+3), and the white (0)
export const POOL_BALLS = 7
const R = POOL_TABLE.r, D = R * 2, HX = POOL_TABLE.hx - R, HZ = POOL_TABLE.hz - R, HEAD = { x: 0, z: .58 }
const RACK = (() => {
  const out = [HEAD], gap = R * 2.02
  for (let row = 0; row < 3; row++) for (let k = 0; k <= row; k++) out.push({ x: (k - row / 2) * gap, z: -.48 - row * gap * .87 })
  return out
})()
// SLIDE, ROLL: what the cloth takes of the speed (m/s²), sliding and rolling; CREEP: and at the very end, or one would wait for it
const TICK = 1 / 600, SLIDE = 2, ROLL = .17, CREEP = .34, BOUNCE = .78, KNOCK = .96
// how hard it is struck, weakest and hardest (m/s), and how far off the middle the cue may strike (the spin it gives, in rolling balls')
const SOFT = .22, HARD = 5.2, SPIN = 1.5

export function createPool(on) {
  let pending = 0
  const makeBall = (p, i) => ({ id: i, x: p.x, z: p.z, vx: 0, vz: 0, wx: 0, wz: 0, down: false, drop: 0, px: 0, pz: 0 })
  const charge = createCharge(1.5, () => G.shoot())
  const G = {
    phase: null, // null | 'sikta' | 'rullar'
    shots: 0, aim: -PI / 2, tip: 0, t: 0, scratch: false, charge,
    balls: RACK.map(makeBall),
    // the sight line's end (x, z), and from there where the ball that is hit goes (tx, tz) and the white (cx, cz)
    guide: { x: 0, z: 0, tx: 0, tz: 0, cx: 0, cz: 0, hit: false },
    get power() { return charge.power },
    get playing() { return G.phase !== null },
    get left() { let n = 0; for (let i = 1; i < G.balls.length; i++) if (!G.balls[i].down) n++; return n },
    rack() { G.balls = RACK.map(makeBall) },
    start() { G.rack(); Object.assign(G, { phase: 'sikta', shots: 0, aim: -PI / 2, tip: 0, t: 0, scratch: false }); pending = 0; charge.drop(); G.trace() },
    stop() { G.phase = null; charge.drop(); G.rack() },
    press() { if (G.phase === 'sikta') charge.press() },
    letGo() { if (G.phase === 'sikta') charge.letGo() },
    // the white back on its spot, or beside it if a ball is there
    respawnCue() {
      const cue = G.balls[0]
      Object.assign(cue, makeBall(HEAD, 0))
      for (const [x, z] of [[0, .58], [.18, .58], [-.18, .58], [0, .4], [0, .78], [.28, .4]]) {
        if (!G.balls.some((b, i) => i > 0 && !b.down && hypot(b.x - x, b.z - z) < R * 2.4)) { cue.x = x; cue.z = z; return }
      }
    },
    trace() {
      const cue = G.balls[0], dx = cos(G.aim), dz = sin(G.aim), g = G.guide
      let best = 3, hit = null
      if (abs(dx) > 1e-6) best = min(best, (sign(dx) * HX - cue.x) / dx)
      if (abs(dz) > 1e-6) best = min(best, (sign(dz) * HZ - cue.z) / dz)
      for (let i = 1; i < G.balls.length; i++) {
        const b = G.balls[i], d = b.down ? null : reach(cue.x, cue.z, dx, dz, b)
        if (d !== null && d < best) { best = d; hit = b }
      }
      best = max(0, best)
      g.x = cue.x + dx * best; g.z = cue.z + dz * best; g.hit = !!hit
      if (!hit) return
      // (the fuller the hit, the further the ball goes, and the thinner, the more the white keeps)
      const nx = (hit.x - g.x) / D, nz = (hit.z - g.z) / D, full = dx * nx + dz * nz, l = .1 + .42 * full
      g.tx = hit.x + nx * l; g.tz = hit.z + nz * l
      g.cx = g.x + (dx - nx * full) * .3; g.cz = g.z + (dz - nz * full) * .3
    },
    // turn: rad; tip: how the cue is moved up (+) or down (-) on the white. Being drawn back, it stays as it was aimed
    steer(dt, turn, tip = 0) {
      if (G.phase !== 'sikta') return
      G.t += dt; charge.step(dt)
      if (charge.on) return
      G.aim = wrap(G.aim + turn); G.tip = clamp(G.tip + tip, -1, 1)
      G.trace()
    },
    shoot() {
      if (G.phase !== 'sikta') return false
      const k = charge.power, v = SOFT + (HARD - SOFT) * k ** 1.7, cue = G.balls[0], dx = cos(G.aim), dz = sin(G.aim), w = v / R * G.tip * SPIN
      cue.vx = dx * v; cue.vz = dz * v; cue.wx = dz * w; cue.wz = -dx * w
      G.shots++; G.scratch = false; G.phase = 'rullar'; G.t = pending = 0; charge.drop()
      on('stöt', k)
      return true
    },
    step(dt) {
      for (const b of G.balls) if (b.down && b.drop < 1) { b.drop = min(1, b.drop + dt * 4.5); b.x += (b.px - b.x) * min(1, dt * 16); b.z += (b.pz - b.z) * min(1, dt * 16) }
      if (G.phase !== 'rullar') return
      // (the last slow balls go a little faster the longer one has waited)
      G.t += dt; pending += dt * clamp(G.t / 4, 1, 2.5)
      let clack = 0, rail = 0
      for (; pending >= TICK; pending -= TICK) {
        for (const b of G.balls) if (!b.down) { cloth(b); rail = max(rail, move(b)) }
        for (let i = 0; i < G.balls.length; i++) if (!G.balls[i].down) for (let j = i + 1; j < G.balls.length; j++) if (!G.balls[j].down) clack = max(clack, meet(G.balls[i], G.balls[j]))
      }
      if (clack > .03) on('kula', clack)
      if (rail > .08) on('vall', rail)
      if (!G.balls.every(b => b.down || b.vx === 0 && b.vz === 0 && b.wx === 0 && b.wz === 0)) return
      if (G.scratch) { G.shots++; G.respawnCue() }
      if (G.left === 0) { G.phase = null; on('klar', G.shots); return }
      G.phase = 'sikta'; G.t = G.tip = 0; G.aim = G.suggest(); G.trace()
    },
    // towards the ball that is easiest to sink from here (its middle: how to hit it is the player's to find)
    suggest() {
      const cue = G.balls[0]
      let best = null, most = -1e9
      for (const b of G.balls) {
        if (b.id === 0 || b.down) continue
        for (const [px, pz] of POOL_TABLE.pockets) {
          const l = hypot(px - b.x, pz - b.z), nx = (px - b.x) / (l || 1), nz = (pz - b.z) / (l || 1), gx = b.x - nx * D, gz = b.z - nz * D, d = hypot(gx - cue.x, gz - cue.z) || 1
          const ax = (gx - cue.x) / d, az = (gz - cue.z) / d, full = ax * nx + az * nz
          let k = full * 2 - l * .5 - d * .3
          if (full < .2) k -= 5
          if (G.balls.some(o => o !== b && o !== cue && !o.down && (blocks(cue.x, cue.z, ax, az, d, o) || blocks(b.x, b.z, nx, nz, l, o)))) k -= 3
          if (k > most) { most = k; best = b }
        }
      }
      return best ? Math.atan2(best.z - cue.z, best.x - cue.x) : G.aim
    },
  }
  // how far a ball goes from (x, z) along (dx, dz) before it meets b, or null
  function reach(x, z, dx, dz, b) {
    const ox = b.x - x, oz = b.z - z, along = ox * dx + oz * dz, off = ox * ox + oz * oz - along * along
    return along <= 0 || off >= D * D ? null : along - sqrt(D * D - off)
  }
  const blocks = (x, z, dx, dz, l, b) => { const d = reach(x, z, dx, dz, b); return d !== null && d < l }

  // the cloth's grip: the part that touches it slides till it turns as fast as it goes, and then it rolls
  function cloth(b) {
    const sx = b.vx + b.wz * R, sz = b.vz - b.wx * R, s = hypot(sx, sz), v = hypot(b.vx, b.vz)
    if (s > 3.5 * SLIDE * TICK) {
      const ax = -sx / s * SLIDE * TICK, az = -sz / s * SLIDE * TICK
      b.vx += ax; b.vz += az; b.wz += 2.5 * ax / R; b.wx -= 2.5 * az / R
      return
    }
    b.vx -= sx / 3.5; b.vz -= sz / 3.5
    const slow = (v < .12 ? CREEP : ROLL) * TICK, k = v > slow ? 1 - slow / v : 0
    b.vx *= k; b.vz *= k; b.wx = b.vz / R; b.wz = -b.vx / R
  }
  // on its way, into a pocket or off a cushion: how hard that was
  function move(b) {
    b.x += b.vx * TICK; b.z += b.vz * TICK
    for (const [px, pz] of POOL_TABLE.pockets) {
      if (hypot(b.x - px, b.z - pz) >= POOL_TABLE.pocketR) continue
      Object.assign(b, { down: true, vx: 0, vz: 0, px, pz })
      if (b.id === 0) { G.scratch = true; on('vit') } else on('hal', b.id)
      return 0
    }
    let hard = 0
    if (abs(b.x) > HX) { const e = sign(b.x); b.x = e * (2 * HX - abs(b.x)); if (b.vx * e > 0) { hard = abs(b.vx); b.vx *= -BOUNCE; b.vz *= .97; b.wz *= -.35 } }
    if (abs(b.z) > HZ) { const e = sign(b.z); b.z = e * (2 * HZ - abs(b.z)); if (b.vz * e > 0) { hard = max(hard, abs(b.vz)); b.vz *= -BOUNCE; b.vx *= .97; b.wx *= -.35 } }
    return hard
  }
  // two balls: taken back to where they touched, so the angle is the one the sight line showed
  function meet(a, b) {
    let dx = b.x - a.x, dz = b.z - a.z
    const far = dx * dx + dz * dz
    if (far >= D * D || far < 1e-12) return 0
    const rx = b.vx - a.vx, rz = b.vz - a.vz, near = dx * rx + dz * rz, v2 = rx * rx + rz * rz
    let t = 0
    if (near < 0) { t = min(TICK, (near + sqrt(near * near - v2 * (far - D * D))) / v2); a.x -= a.vx * t; a.z -= a.vz * t; b.x -= b.vx * t; b.z -= b.vz * t; dx = b.x - a.x; dz = b.z - a.z }
    const d = hypot(dx, dz), nx = dx / d, nz = dz / d, vn = rx * nx + rz * nz
    if (vn < 0) { const j = -(1 + KNOCK) / 2 * vn; a.vx -= j * nx; a.vz -= j * nz; b.vx += j * nx; b.vz += j * nz }
    a.x += a.vx * t; a.z += a.vz * t; b.x += b.vx * t; b.z += b.vz * t
    const in_ = D - hypot(b.x - a.x, b.z - a.z)
    if (in_ > 0) { a.x -= nx * in_ / 2; a.z -= nz * in_ / 2; b.x += nx * in_ / 2; b.z += nz * in_ / 2 }
    return max(0, -vn)
  }
  G.trace()
  return G
}
