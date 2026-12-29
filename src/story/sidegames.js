// Pure rules for the four additional refinery minigames (places: world/oil/oilside2.js, 3D presentation:
// story/sideworld2.js): Backprovet (articulated tanker reversing), Rörhoppet (pipe-rack parkour sprint),
// Lunchbiljard (canteen pool table), and Truckkörkortet (warehouse forklift pallet stacking).
// No DOM, no three.js (tests/side.test.js).
import { BACK_BAY, BACK_CONES, BACK_START, FORK_BAYS, FORK_BOUNDS, FORK_HOME, FORK_PALLETS, PARKOUR, POOL_TABLE, parkourY } from '../world/oil/oilside2.js'
import { behind, wrap } from '../world/oil/oilhaul.js'
import { KINDS, outOf } from '../world/oil/oildrive.js'
import { ground } from '../world/oil/oilground.js'

const { sin, cos, abs, hypot, min, max, exp, atan2, PI } = Math
const clamp = (v, a, b) => v < a ? a : v > b ? b : v

// ============================================================================
// 1. Backprovet — Articulated Tanker Reversing Challenge
// ============================================================================
export const BACKERS = [
  { name: 'Siv', time: 38 },
  { name: 'Göran', time: 54.5 },
  { name: 'Kaj', time: 102 },
]
export const CONE_PENALTY = 5
export const backTable = best => [...BACKERS, ...(best ? [{ name: 'Du', time: best, you: true }] : [])].sort((a, b) => a.time - b.time)

const CONE_R = .32
// Pure state machine for reversing a Näste tanker into BACK_BAY without clipping the 10 bay cones.
export function createBackprov(on) {
  const _p = { x: 0, z: 0 }
  const cones = BACK_CONES.map(c => ({ x: c.x, z: c.z, down: false, dir: 0, tip: 0 }))
  const S = {
    on: false, t: 0, hits: 0, hold: 0, off: 0, aligned: false, cones,
    get total() { return S.t + S.hits * CONE_PENALTY },
    resetCones() { for (const c of cones) { c.down = false; c.dir = 0; c.tip = 0 } },
    start() { S.resetCones(); Object.assign(S, { on: true, t: 0, hits: 0, hold: 0, off: 0, aligned: false }); on('start') },
    stop(why = 'av') { if (!S.on) return; S.on = false; S.hold = 0; S.aligned = false; on(why) },
    // ride: currently driven ride (oildrive.js) or null; me: walker/driver { x, z }
    step(dt, ride, me) {
      for (const c of cones) if (c.down && c.tip < 1) c.tip = min(1, c.tip + dt * 4.5)
      const truck = ride && ride.kind === 'truck' ? ride : null
      if (!S.on) {
        if (truck && hypot(truck.x - BACK_START.x, truck.z - BACK_START.z) < BACK_START.r && abs(truck.v) > .35) S.start()
        return
      }
      S.t += dt
      if (S.t > 360) return S.stop('sent')
      if (!truck) {
        S.off += dt
        if (S.off > 8) return S.stop('av')
        return
      }
      S.off = 0
      if (hypot(me.x - BACK_BAY.x, me.z - (BACK_BAY.z0 + BACK_BAY.z1) / 2) > 80) return S.stop('borta')

      // Check tractor & trailer body circles against standing cones
      const K = truck.K || KINDS.truck, H = K.H
      for (const c of cones) {
        if (c.down) continue
        let hit = false, dx = 0, dz = 0
        for (const [lx, r] of K.body) {
          outOf(truck, lx, 0, _p)
          dx = c.x - _p.x; dz = c.z - _p.z
          if (hypot(dx, dz) < r + CONE_R) { hit = true; break }
        }
        if (!hit && H) {
          for (const [d, r] of H.body) {
            behind(truck, H, d, 0, _p)
            dx = c.x - _p.x; dz = c.z - _p.z
            if (hypot(dx, dz) < r + CONE_R) { hit = true; break }
          }
        }
        if (hit) { c.down = true; c.dir = atan2(dz, dx); S.hits++; on('kona', S.hits) }
      }

      // Check alignment inside BACK_BAY: cab nose, trailer rear, heading ≈ +PI/2 (facing north), trailer straight
      const nose = outOf(truck, K.half - .3, 0, { x: 0, z: 0 })
      const tail = behind(truck, H, H.tail - .4, 0, { x: 0, z: 0 })
      const inBay = p => abs(p.x - BACK_BAY.x) < BACK_BAY.hw - .45 && p.z > BACK_BAY.z0 - .5 && p.z < BACK_BAY.z1 + .5
      const hErr = abs(wrap(truck.h - BACK_BAY.targetH))
      const tErr = abs(wrap(truck.th - BACK_BAY.targetH))
      const foldErr = abs(wrap(truck.h - truck.th))
      S.aligned = inBay(nose) && inBay(tail) && hErr < .34 && tErr < .34 && foldErr < .32
      if (S.aligned && abs(truck.v) < .45) {
        S.hold += dt
        if (S.hold >= .5) { const total = S.total; S.on = false; on('klar', total, S.hits) }
      } else S.hold = max(0, S.hold - dt * 2)
    },
  }
  return S
}

// ============================================================================
// 2. Rörhoppet — Pipe-Rack Parkour Sprint (Don't Touch the Ground)
// ============================================================================
export const PARKOUR_TIMES = [
  { name: 'Siv', time: 44 },
  { name: 'Göran', time: 56.5 },
  { name: 'Kaj', time: 82 },
]
export const parkourTable = best => [...PARKOUR_TIMES, ...(best ? [{ name: 'Du', time: best, you: true }] : [])].sort((a, b) => a.time - b.time)

export function createParkour(on) {
  let at = -1, t = 0
  const gateY = PARKOUR.map(parkourY)
  const P = {
    get on() { return at >= 0 },
    get time() { return t },
    get next() { return at < 0 ? null : at },
    get left() { return at < 0 ? 0 : PARKOUR.length - at },
    start() { at = 1; t = 0; on('start') },
    stop(why = 'fall') { if (at < 0) return; at = -1; on(why) },
    // me: { x, y, z }; riding: true if on a vehicle (must be on foot)
    step(dt, me, riding = false) {
      if (at < 0) {
        if (!riding && hypot(me.x - PARKOUR[0].x, me.z - PARKOUR[0].z) < PARKOUR[0].r && abs(me.y - gateY[0]) < 2.5) P.start()
        return
      }
      t += dt
      if (riding) return P.stop('fall')
      if (t > 300) return P.stop('sent')
      // Falling down near ground level cancels the run (racks sit ~12.6 m above ground)
      if (me.y < ground(me.x, me.z) + 4) return P.stop('fall')
      const g = PARKOUR[at]
      if (hypot(me.x - g.x, me.z - g.z) < g.r && abs(me.y - gateY[at]) < 3.2) {
        at++
        if (at >= PARKOUR.length) { at = -1; on('mal', t) } else on('port', t)
      }
    },
  }
  return P
}

// ============================================================================
// 3. Lunchbiljard — Playable Pool Table in Matsalen
// ============================================================================
export const POOL_SCORES = [
  { name: 'Siv', shots: 5 },
  { name: 'Göran', shots: 8 },
  { name: 'Kaj', shots: 14 },
]
export const poolTable = best => [...POOL_SCORES, ...(best ? [{ name: 'Du', shots: best, you: true }] : [])].sort((a, b) => a.shots - b.shots)

// 6 object balls in a tight 3-row triangle (1+2+3) plus white cue ball (index 0)
export const POOL_BALLS = 7
const R = POOL_TABLE.r, HX = POOL_TABLE.hx - R, HZ = POOL_TABLE.hz - R
const RACK = (() => {
  const out = [{ x: 0, z: .58 }] // cue ball
  const sp = R * 2.06
  for (let row = 0; row < 3; row++) {
    for (let k = 0; k <= row; k++) {
      out.push({ x: (k - row / 2) * sp, z: -.48 - row * sp * .87 })
    }
  }
  return out
})()

export function createPool(on) {
  const tick = 1 / 300, drag = exp(-1.15 * tick)
  let pending = 0
  const makeBall = (p, i) => ({ id: i, x: p.x, z: p.z, vx: 0, vz: 0, down: false, drop: 0 })
  const G = {
    phase: null, // null | 'sikta' | 'rullar'
    shots: 0, aim: -PI / 2, power: 0, t: 0, scratch: false,
    balls: RACK.map(makeBall),
    guide: { x: 0, z: 0, tx: 0, tz: 0, hit: false },
    get playing() { return G.phase !== null },
    get left() { let n = 0; for (let i = 1; i < G.balls.length; i++) if (!G.balls[i].down) n++; return n },
    rack() { G.balls = RACK.map(makeBall) },
    start() { G.rack(); Object.assign(G, { phase: 'sikta', shots: 0, aim: -PI / 2, power: 0, t: 0, scratch: false }); pending = 0; G.trace() },
    stop() { G.phase = null; G.rack() },
    // Place scratched cue ball cleanly near head spot without overlapping remaining balls
    respawnCue() {
      const cue = G.balls[0]
      cue.down = false; cue.drop = 0; cue.vx = cue.vz = 0
      for (const [cx, cz] of [[0, .58], [.18, .58], [-.18, .58], [0, .4], [0, .78], [.28, .4]]) {
        if (!G.balls.some((b, i) => i > 0 && !b.down && hypot(b.x - cx, b.z - cz) < R * 2.4)) { cue.x = cx; cue.z = cz; return }
      }
      cue.x = 0; cue.z = .58
    },
    // Compute dashed aim line from cue ball to first ball impact or cushion
    trace() {
      const cue = G.balls[0], dx = cos(G.aim), dz = sin(G.aim)
      let best = 3
      if (dx > 1e-6) best = min(best, (HX - cue.x) / dx)
      else if (dx < -1e-6) best = min(best, (-HX - cue.x) / dx)
      if (dz > 1e-6) best = min(best, (HZ - cue.z) / dz)
      else if (dz < -1e-6) best = min(best, (-HZ - cue.z) / dz)
      let hit = null
      const D = R * 2
      for (let i = 1; i < G.balls.length; i++) {
        const b = G.balls[i]
        if (b.down) continue
        const ox = b.x - cue.x, oz = b.z - cue.z, proj = ox * dx + oz * dz
        if (proj <= 0) continue
        const perp2 = ox * ox + oz * oz - proj * proj
        if (perp2 >= D * D) continue
        const d = proj - Math.sqrt(D * D - perp2)
        if (d > 0 && d < best) { best = d; hit = b }
      }
      G.guide.x = cue.x + dx * best; G.guide.z = cue.z + dz * best; G.guide.hit = !!hit
      if (hit) {
        const nx = hit.x - G.guide.x, nz = hit.z - G.guide.z, nl = hypot(nx, nz) || 1
        G.guide.tx = hit.x + nx / nl * .28; G.guide.tz = hit.z + nz / nl * .28
      }
    },
    steer(dt, turn) {
      if (G.phase !== 'sikta') return
      G.t += dt
      G.aim = wrap(G.aim + turn)
      G.power = .5 - .5 * cos(G.t * 2.15)
      G.trace()
    },
    shoot() {
      if (G.phase !== 'sikta') return false
      const spd = .75 + G.power * 2.55, cue = G.balls[0]
      cue.vx = cos(G.aim) * spd; cue.vz = sin(G.aim) * spd
      G.shots++; G.scratch = false; G.phase = 'rullar'; pending = 0
      on('stöt', G.power)
      return true
    },
    step(dt) {
      for (const b of G.balls) if (b.down && b.drop < 1) b.drop = min(1, b.drop + dt * 5)
      if (G.phase !== 'rullar') return
      pending += dt
      const h = tick, n = Math.floor(pending / h)
      pending -= n * h
      let clack = 0, rail = 0
      for (let step = 0; step < n; step++) {
        // Move & rail bounce
        for (const b of G.balls) {
          if (b.down) continue
          b.x += b.vx * h; b.z += b.vz * h
          b.vx *= drag; b.vz *= drag
          const sp = hypot(b.vx, b.vz)
          if (sp < .018) { b.vx = b.vz = 0 }
          else if (sp < .14) { const f = max(0, sp - .24 * h) / sp; b.vx *= f; b.vz *= f }
          // Check pockets first so balls near corners fall in rather than bouncing off rails
          let sunk = false
          for (const [px, pz] of POOL_TABLE.pockets) {
            if (hypot(b.x - px, b.z - pz) < POOL_TABLE.pocketR) {
              b.down = true; b.vx = b.vz = 0; sunk = true
              if (b.id === 0) { G.scratch = true; on('vit') } else on('hal', b.id)
              break
            }
          }
          if (sunk) continue
          if (b.x < -HX) { b.x = -HX; b.vx = abs(b.vx) * .84; rail = max(rail, abs(b.vx)) }
          else if (b.x > HX) { b.x = HX; b.vx = -abs(b.vx) * .84; rail = max(rail, abs(b.vx)) }
          if (b.z < -HZ) { b.z = -HZ; b.vz = abs(b.vz) * .84; rail = max(rail, abs(b.vz)) }
          else if (b.z > HZ) { b.z = HZ; b.vz = -abs(b.vz) * .84; rail = max(rail, abs(b.vz)) }
        }
        // Elastic ball-to-ball collisions
        for (let i = 0; i < G.balls.length; i++) {
          const a = G.balls[i]
          if (a.down) continue
          for (let j = i + 1; j < G.balls.length; j++) {
            const b = G.balls[j]
            if (b.down) continue
            const dx = b.x - a.x, dz = b.z - a.z, d = hypot(dx, dz)
            if (d >= R * 2 || d < 1e-6) continue
            const nx = dx / d, nz = dz / d, overlap = (R * 2 - d) * .5
            a.x -= nx * overlap; a.z -= nz * overlap; b.x += nx * overlap; b.z += nz * overlap
            const rvx = b.vx - a.vx, rvz = b.vz - a.vz, vn = rvx * nx + rvz * nz
            if (vn < 0) {
              const imp = -.94 * vn
              a.vx -= imp * nx; a.vz -= imp * nz; b.vx += imp * nx; b.vz += imp * nz
              clack = max(clack, -vn)
            }
          }
        }
      }
      if (clack > .05) on('kula', clack)
      else if (rail > .1) on('vall', rail)

      if (G.balls.every(b => b.down || b.vx === 0 && b.vz === 0)) {
        if (G.scratch) { G.shots++; G.respawnCue() }
        if (G.left === 0) { const s = G.shots; G.phase = null; on('klar', s) }
        else { G.phase = 'sikta'; G.t = G.power = 0; G.trace() }
      }
    },
  }
  G.trace()
  return G
}

// ============================================================================
// 4. Truckkörkortet — Forklift Pallet Stacking inside Utrustningsförrådet
// ============================================================================
export const FORK_TIMES = [
  { name: 'Siv', time: 42 },
  { name: 'Göran', time: 58.5 },
  { name: 'Kaj', time: 95 },
]
export const forkTable = best => [...FORK_TIMES, ...(best ? [{ name: 'Du', time: best, you: true }] : [])].sort((a, b) => a.time - b.time)

const FORK_TIP = 1.65 // distance from forklift center to carried pallet center along forward axis
export function createForklift(on) {
  const _p = { x: 0, z: 0 }
  const pallets = FORK_PALLETS.map(p => ({ id: p.id, name: p.name, x: p.x, z: p.z, y: 0, h: 0, done: false }))
  const F = {
    on: false, t: 0,
    x: FORK_HOME.x, z: FORK_HOME.z, h: FORK_HOME.h, v: 0, steer: 0,
    forkY: .05, targetY: .05, carried: -1, spin: 0,
    pallets,
    get delivered() { let n = 0; for (const p of pallets) if (p.done) n++; return n },
    reset() {
      Object.assign(F, { x: FORK_HOME.x, z: FORK_HOME.z, h: FORK_HOME.h, v: 0, steer: 0, forkY: .05, targetY: .05, carried: -1, spin: 0, t: 0 })
      FORK_PALLETS.forEach((p, i) => Object.assign(pallets[i], { x: p.x, z: p.z, y: 0, h: 0, done: false }))
    },
    start() { F.reset(); F.on = true; on('start') },
    stop() { if (!F.on) return; F.on = false; F.v = 0; on('av') },
    // Position right in front of the forks
    tip(o = _p) { o.x = F.x + cos(F.h) * FORK_TIP; o.z = F.z - sin(F.h) * FORK_TIP; return o },
    // Nearest loose pallet in front of the forks (or null)
    nearPallet() {
      if (F.carried >= 0) return null
      const tip = F.tip(_p)
      let best = null, bd = 1.35
      for (const p of pallets) {
        if (p.done) continue
        const d = hypot(p.x - tip.x, p.z - tip.z)
        if (d < bd) { bd = d; best = p }
      }
      return best
    },
    // E toggles picking up a pallet in front of the forks or setting down the carried pallet
    toggle() {
      if (!F.on) return false
      if (F.carried >= 0) {
        const p = pallets[F.carried], bay = FORK_BAYS[p.id]
        const tip = F.tip(_p)
        p.x = tip.x; p.z = tip.z; p.y = 0; p.h = F.h
        F.carried = -1; F.targetY = .05
        if (hypot(p.x - bay.x, p.z - bay.z) <= bay.r) {
          p.x = bay.x; p.z = bay.z; p.h = 0; p.done = true
          on('levererad', p.id, F.delivered)
          if (F.delivered === pallets.length) { const total = F.t; F.on = false; F.v = 0; on('klar', total) }
        } else on('ner', p.id)
        return true
      }
      const p = F.nearPallet()
      if (!p) return false
      F.carried = p.id; F.targetY = .45
      on('upp', p.id)
      return true
    },
    // input: { f, s, jump, crouch }; push(x, z, r, o): warehouse solid collision
    step(dt, input, push = null) {
      if (!F.on) return
      dt = min(dt, .1)
      F.t += dt
      const f = input.f || 0, s = input.s || 0
      // Snappy electric forklift drive (5.6 m/s forward, 4.0 m/s reverse)
      const top = f >= 0 ? 5.6 : 4.0
      if (f > 0) F.v = min(top, F.v + (F.v < -.1 ? 12 : 6.2) * dt)
      else if (f < 0) F.v = max(-top, F.v - (F.v > .1 ? 12 : 5.2) * dt)
      else F.v -= Math.sign(F.v) * min(abs(F.v), 7.5 * dt)

      // Tight rear-wheel steering
      const want = -clamp(s, -1, 1) * .85
      F.steer += clamp(want - F.steer, -dt * 3.8, dt * 3.8)
      const d = F.v * dt
      const nx = F.x + cos(F.h) * d, nz = F.z - sin(F.h) * d
      const nh = wrap(F.h + d * Math.tan(F.steer) / 1.45)

      let px = clamp(nx, FORK_BOUNDS.x0, FORK_BOUNDS.x1)
      let pz = clamp(nz, FORK_BOUNDS.z0, FORK_BOUNDS.z1)
      let bumped = abs(px - nx) > .01 || abs(pz - nz) > .01
      if (push) {
        _p.x = px; _p.z = pz
        push(px, pz, .78, _p)
        if (hypot(_p.x - px, _p.z - pz) > .01) { px = _p.x; pz = _p.z; bumped = true }
      }
      // Keep out of loose pallets not being carried (push gently aside if bumped)
      for (const p of pallets) {
        if (p.id === F.carried) continue
        const dx = px - p.x, dz = pz - p.z, dist = hypot(dx, dz), lim = .95
        if (dist < lim && dist > 1e-4) { px = p.x + dx / dist * lim; pz = p.z + dz / dist * lim; bumped = true }
      }
      if (bumped && abs(F.v) > 1.2) on('stöt', abs(F.v))
      if (bumped) F.v *= .4
      F.x = px; F.z = pz; F.h = nh; F.spin += d / .26

      // Manual fork elevation via Space / C (or smooth auto-target)
      if (input.jump) F.targetY = clamp(F.targetY + dt * 1.1, .05, 1.35)
      else if (input.crouch) F.targetY = clamp(F.targetY - dt * 1.1, .05, 1.35)
      F.forkY += clamp(F.targetY - F.forkY, -dt * 1.5, dt * 1.5)

      // Carried pallet rides smoothly on the forks
      if (F.carried >= 0) {
        const p = pallets[F.carried], tip = F.tip(_p)
        p.x = tip.x; p.z = tip.z; p.y = F.forkY; p.h = F.h
      }
    },
  }
  return F
}
