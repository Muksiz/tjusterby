// Pure rules for two of the additional refinery minigames (places: world/oil/oilside2.js, 3D presentation:
// story/sideworld2.js): Backprovet (articulated tanker reversing) and Truckkörkortet (warehouse forklift pallet
// stacking). The third, Lunchbiljard, is in pool.js.
// No DOM, no three.js (tests/side.test.js).
import { BACK_BAY, BACK_CONES, BACK_START, FORK_BAYS, FORK_BOUNDS, FORK_HOME, FORK_PALLETS } from '../world/oil/oilside2.js'
import { behind, wrap } from '../world/oil/oilhaul.js'
import { KINDS, outOf } from '../world/oil/oildrive.js'

const { sin, cos, abs, hypot, min, max, atan2 } = Math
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
  let cancelled = false
  const S = {
    on: false, t: 0, hits: 0, hold: 0, off: 0, aligned: false, cones,
    get total() { return S.t + S.hits * CONE_PENALTY },
    resetCones() { for (const c of cones) { c.down = false; c.dir = 0; c.tip = 0 } },
    start() { S.resetCones(); Object.assign(S, { on: true, t: 0, hits: 0, hold: 0, off: 0, aligned: false }); on('start') },
    stop(why = 'av') { if (!S.on) return; cancelled = true; S.on = false; S.hold = 0; S.aligned = false; on(why) },
    // ride: currently driven ride (oildrive.js) or null; me: walker/driver { x, z }
    step(dt, ride, me) {
      for (const c of cones) if (c.down && c.tip < 1) c.tip = min(1, c.tip + dt * 4.5)
      const truck = ride && ride.kind === 'truck' ? ride : null
      if (!S.on) {
        if (!truck || hypot(truck.x - BACK_START.x, truck.z - BACK_START.z) >= BACK_START.r) cancelled = false
        else if (!cancelled && abs(truck.v) > .35) S.start()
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
// 2. Truckkörkortet — Forklift Pallet Stacking inside Utrustningsförrådet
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
