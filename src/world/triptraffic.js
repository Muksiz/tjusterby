// The traffic on the corridor of E18 to Lovisa (issue #378): up to COUNT cars, both ways, within REACH of the player,
// so ten thousand units of road cost no more than two. Each keeps its distance, overtakes a slower one in the left lane
// and goes back to the right one, and brakes for the player as for anyone. A car that falls out of reach comes in again
// at the end it would drive in from. At night only NIGHT of them drive, with long waits between. s, u: e18trip.js. No DOM, no three.js.
import { clamp, smooth } from './geo.js'
import { LEN, along, roadY } from './e18trip.js'
import { KMH } from './walk.js'

export const COUNT = 8, NIGHT = 2, REACH = 1100
export const SLOW = 5.3, FAST = 2.15 // the lanes' middles from the road's (roadgraph.js TYPES.motorvag)
const LIMIT = 120 / KMH, ACC = 3.2, BRAKE = 11, HALF_L = 2.1, HALF_W = .86, SIDE = 1.6, ROOM = 9, HEADWAY = 1.1
const ROAD_HALF = 7.4

// rnd: 0..1; looks: how many models there are to pick from; topsOf(box): how high one of near()'s is along it (carride.js)
export function createTripTraffic({ rnd = Math.random, looks = 1, count = COUNT, topsOf = null } = {}) {
  const cars = [], ways = [[], []]
  for (let i = 0; i < count; i++) {
    const dir = i % 2 ? -1 : 1
    const c = { i, dir, s: 0, v: 0, vf: .78 + rnd() * .34, side: SLOW, want: SLOW, on: false, look: Math.floor(rnd() * looks), tint: rnd(), old: rnd() < .3, size: 0, x: 0, y: 0, z: 0, hx: 1, hz: 0, yaw: 0, off: 0, offV: 0, spin: 0, spinV: 0, hitT: 0, brake: false, patience: 0, wait: 0 }
    cars.push(c); ways[dir > 0 ? 0 : 1].push(c)
  }
  let placed = false, cap = Infinity, dark = 0
  // does c drive at this hour?
  const out = c => c.i < Math.max(NIGHT, Math.round(count + (NIGHT - count) * dark))
  const pool = [], _p = {}
  // is there room for a car going dir at s, in the right lane?
  const free = (way, s, self) => { for (const o of way) if (o !== self && o.on && Math.abs(o.s - s) < 26) return false; return true }
  const top = c => Math.min(LIMIT * c.vf, cap)
  function enter(c, s) { c.s = s; c.v = top(c); c.side = c.want = SLOW; c.off = c.offV = c.spin = c.spinV = c.hitT = 0; c.on = true }
  // in again at an end of the player's reach (or of the road): the one it catches the player up from, or meets them from
  function again(c, way, ps, pv) {
    const rel = top(c) * c.dir - pv
    let s = ps + (rel > 0 ? -REACH : REACH) * .98
    // (nobody drives on in the middle of nowhere at the boards' edges: from the edge itself)
    if (s < 0 || s > LEN) { s = c.dir > 0 ? 0 : LEN; if (Math.abs(s - ps) > REACH) return }
    if (free(way, s, c)) enter(c, s)
  }
  const before = (a, b) => a.s - b.s
  function sort(way) { for (let i = 1; i < way.length; i++) { const c = way[i]; let j = i - 1; while (j >= 0 && before(way[j], c) > 0) { way[j + 1] = way[j]; j-- } way[j + 1] = c } }

  // what car c has ahead of it in the lane at `lane`, into _gap: how far (between bumpers) and how fast it goes c's way
  const gap = { d: 0, v: 0 }
  function ahead(c, way, lane, player) {
    gap.d = Infinity; gap.v = 0
    for (const o of way) {
      if (o === c || !o.on) continue
      const d = (o.s - c.s) * c.dir
      if (d <= 0 || d - 2 * HALF_L >= gap.d) continue
      if (Math.abs(o.side - lane) < 2 || Math.abs(o.want - lane) < .5) { gap.d = d - 2 * HALF_L; gap.v = o.v }
    }
    if (player) {
      const d = (player.s - c.s) * c.dir
      if (d > 0 && d - 2 * HALF_L < gap.d && Math.abs(player.u * c.dir - lane) < 2.1) { gap.d = d - 2 * HALF_L; gap.v = player.v * c.dir }
    }
    return gap
  }
  // may c move over to the lane: nobody beside it, nor coming up fast behind
  function clear(c, way, lane, player, back, front) {
    const hit = (s, side, v) => { const d = (s - c.s) * c.dir; return Math.abs(side - lane) < 2 && d < front && d > -(back + Math.max(0, v - c.v) * 2.2) }
    for (const o of way) if (o !== c && o.on && (hit(o.s, o.side, o.v) || hit(o.s, o.want, o.v))) return false
    return !(player && hit(player.s, player.u * c.dir, player.v * c.dir))
  }

  // player: { s, u, v (along the road, towards Lovisa), y } or null (nobody on the road to mind: ps is where they look from)
  function update(dt, ps, player = null) {
    const pv = player?.v ?? 0
    if (!placed) {
      placed = true
      for (const all of ways) all.filter(out).forEach((c, i, way) => { const s = ps + ((i + .5) / way.length * 2 - 1) * REACH * .95; if (s > 0 && s < LEN && Math.abs(s - ps) > 60) enter(c, s) })
    }
    for (const way of ways) {
      for (const c of way) {
        if (c.on && (Math.abs(c.s - ps) > REACH || c.s < 0 || c.s > LEN)) { c.on = false; c.wait = dark > .5 ? 20 + rnd() * 60 : 0 }
        if (!c.on && (c.wait = Math.max(0, c.wait - dt)) === 0 && out(c)) again(c, way, ps, pv)
      }
      sort(way)
      for (const c of way) {
        if (!c.on) continue
        const want = c.hitT > 0 ? 0 : top(c)
        // overtake, and back in again
        if (c.hitT <= 0 && Math.abs(c.side - c.want) < .1) {
          if (c.want === SLOW) {
            const g = ahead(c, way, SLOW, player)
            c.patience = g.d < 22 + c.v * 1.2 && g.v < want * .96 ? c.patience + dt : 0
            if (c.patience > .5 && c.v > 5 && clear(c, way, FAST, player, 14, 12)) { c.want = FAST; c.patience = 0 }
          } else if (clear(c, way, SLOW, player, 9, 34)) c.want = SLOW
        }
        const g = ahead(c, way, c.want, player)
        let d = g.d, v = g.v
        // (moving over: what is still ahead in the lane it leaves counts too)
        if (Math.abs(c.side - c.want) > 1.2) { const h = ahead(c, way, c.side, player); if (h.d < d) { d = h.d; v = h.v } }
        // as fast as it could still stop from behind what is ahead, keeping its distance
        const space = d - ROOM * .45 - Math.max(0, c.v) * HEADWAY * .35
        const safe = d === Infinity ? Infinity : Math.max(0, Math.sqrt(Math.max(0, Math.max(0, v) ** 2 + 2 * BRAKE * .55 * Math.max(0, space))) - (space < 0 ? -space * .6 : 0))
        const aim = Math.min(want, safe), dv = clamp(aim - c.v, -BRAKE * dt, ACC * dt)
        c.brake = dv < -1.2 * dt
        c.v = Math.max(0, c.v + dv)
        c.s += c.v * c.dir * dt
        const move = clamp(c.want - c.side, -SIDE * dt, SIDE * dt) * clamp(c.v / 8, 0, 1)
        c.side += move
        // knocked: pushed aside and turned, then back on its way
        if (c.hitT > 0 || c.off || c.spin) {
          c.hitT = Math.max(0, c.hitT - dt)
          c.offV *= Math.exp(-dt * 4); c.spinV *= Math.exp(-dt * 4)
          c.off = clamp(c.off + c.offV * dt, -(ROAD_HALF + 2), ROAD_HALF + 2); c.spin += c.spinV * dt
          if (c.hitT <= 0) { const k = Math.exp(-dt * 1.6); c.off *= k; c.spin *= k; if (Math.abs(c.off) < .02 && Math.abs(c.spin) < .01) c.off = c.spin = 0 }
        }
        pose(c, dt > 0 ? move / dt : 0)
      }
    }
  }
  function pose(c, across) {
    along(c.s, _p)
    const u = c.side * c.dir + c.off
    c.x = _p.x - _p.dz * u; c.z = _p.z + _p.dx * u; c.y = roadY(c.s)
    c.yaw = Math.atan2(-_p.dz * c.dir, _p.dx * c.dir) - Math.atan2(across, Math.max(6, c.v)) + c.spin
    c.hx = Math.cos(c.yaw); c.hz = -Math.sin(c.yaw)
    c.pitch = Math.atan((roadY(c.s + 2) - roadY(c.s - 2)) / 4 * c.dir)
    c.size = smooth(0, 6, c.s) * smooth(0, 6, LEN - c.s)
  }
  return {
    cars, update,
    // the winter's cap on everyone, units a second (speeds.js)
    limit(u) { cap = u },
    // how dark it is, 0..1: those on the road drive on, fewer come in
    night(k) { dark = clamp(k, 0, 1) },
    // the cars within r of (x, z), as vehicles.js nearVehicles gives them (walk.js vehicles), into out; ox, oz: where the
    // corridor's coordinates have their origin in the board's
    near(x, z, y, r, out, ox = 0, oz = 0) {
      let n = 0
      for (const c of cars) {
        if (!c.on || c.size < .5 || Math.abs(c.y - y) > 2.6) continue
        const bx = c.x + ox, bz = c.z + oz, reach = r + HALF_L + 1.5
        if (Math.abs(bx - x) > reach || Math.abs(bz - z) > reach) continue
        const b = pool[n] ??= { x: 0, y: 0, z: 0, hx: 1, hz: 0, half: HALF_L, hw: HALF_W, vx: 0, vz: 0, mass: 1, kind: 'car', ref: null, trip: true, rise: 0, topsOf }
        n++
        b.x = bx; b.y = c.y; b.z = bz; b.hx = c.hx; b.hz = c.hz; b.vx = c.hx * c.v; b.vz = c.hz * c.v; b.ref = c; b.rise = Math.tan(c.pitch)
        out.push(b)
      }
      return out
    },
    // the player ran into one (its ref), closing at kmh; (nx, nz) points from it towards the player: it is pushed the other way
    hit(c, nx, nz, kmh) {
      const force = Math.min(1.4, kmh / 65)
      along(c.s, _p)
      const side = nx * _p.dz - nz * _p.dx
      c.v *= .3; c.hitT = Math.min(2.6, Math.max(c.hitT, .6 + kmh / 48))
      c.offV += side * force * 9; c.spinV += (side >= 0 ? 1 : -1) * force * 2.4
    },
  }
}
