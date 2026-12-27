// Sköldvik refinery from the inside: how one walks and climbs there, over what oilkit.js laid out. Floors, stairs and
// galleries stand over one another anywhere, so everything is asked for with a height. Ledges stop the walker (the
// railings stand there); ladders are climbed. Somebody in the air may go over an edge, over a railing if the feet are over it,
// and down on whatever is below, from any height and unhurt; what has a top to stand on is stood on (the solids' y1). Out
// of the place, over its fence or into the sea, nobody comes. No DOM, no three.js (tests/oil.test.js).
import { CELL } from './oilkit.js'
import { LADDER_TOP_TIME } from './oilanim.js'
import { oilDeep } from './oilground.js'
import { UP, glideStep } from '../carride.js'
import { HIGH_LEGS as LEGS, createLegs, legsStep, legsFall, legsFloor, legsPace } from '../legs.js'

// In the air: how high the railings are, how far under a top or a rail the feet may be and still get over it, how high a
// solid thing is walked up on without a jump, how wide it has to be to stand on (a post more than a wall), how far outside its edge one still
// stands, and how deep a floor lies that isn't one (the sea, the land outside the fence)
export const JUMP = { rail: 1.08, under: .06, reach: .2, kerb: .3, wide: .15, pole: .25, ledge: .15, none: -25 }
export const BODY = { eye: 1.66, r: .26, speed: 3.6, run: 7.6, step: .5, drop: .8, head: 1.74, climb: 2.5, dash: 5.2, slide: 11 }
// On a ladder one climbs the way one looks, as in Valve's Half-Life games: forward goes up, or down when looking down, and back
// the other way. Level counts as up (level: the sine of how far under it that turns), and near there it goes slower (slow: the least
// share of the pace; full: how far from the turn, as a sine, the pace is whole). E at a ladder's end turns the eyes to where it goes (tilt)
export const CLIMB = { level: .17, slow: .4, full: .5, tilt: { foot: .25, top: -.6 } }
export function climbWay(pitch) {
  const u = Math.sin(pitch) + CLIMB.level
  return (u >= 0 ? 1 : -1) * clamp(Math.abs(u) / CLIMB.full, CLIMB.slow, 1)
}
// the pace's share left in the pond of oil, as deep as it gets
export const WADE = .4
const wading = (x, z, y) => 1 - (1 - WADE) * Math.min(1, oilDeep(x, z, y) / .7)
const TAU = Math.PI * 2, TURNS = [0, .6, -.6, 1.15, -1.15]
const clamp = (v, a, b) => v < a ? a : v > b ? b : v

// site: createSite()'s; ground(x, z): the ground's height
export function createEnv(site, ground) {
  const cells = new Map(), key = (i, j) => i * 4096 + j, cellAt = (x, z) => cells.get(key(Math.floor(x / CELL) + 2048, Math.floor(z / CELL) + 2048))
  const file = (kind, o, x0, x1, z0, z1) => {
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
      const k = key(i + 2048, j + 2048)
      let c = cells.get(k)
      if (!c) cells.set(k, c = { decks: [], ramps: [], helixes: [], solids: [], ladders: [], rails: [], wheels: [] })
      c[kind].push(o)
    }
  }
  for (const d of site.decks) if (d.r1) file('decks', d, d.x - d.r1, d.x + d.r1, d.z - d.r1, d.z + d.r1); else file('decks', d, d.x0, d.x1, d.z0, d.z1)
  for (const r of site.ramps) { const l = Math.hypot(r.x1 - r.x0, r.z1 - r.z0), mx = Math.abs(r.z1 - r.z0) / l * r.w / 2, mz = Math.abs(r.x1 - r.x0) / l * r.w / 2; file('ramps', r, Math.min(r.x0, r.x1) - mx, Math.max(r.x0, r.x1) + mx, Math.min(r.z0, r.z1) - mz, Math.max(r.z0, r.z1) + mz) }
  for (const h of site.helixes) file('helixes', h, h.x - h.r1, h.x + h.r1, h.z - h.r1, h.z + h.r1)
  const R = BODY.r + .05
  // (what only stops wheels: pushWide)
  for (const s of site.wheels ?? []) file('wheels', s, s.x - s.hw - R, s.x + s.hw + R, s.z - s.hd - R, s.z + s.hd + R)
  for (const s of site.solids) {
    if (s.ax !== undefined) {
      // (a long fence: filed piece by piece along it)
      const l = Math.hypot(s.bx - s.ax, s.bz - s.az), n = Math.ceil(l / CELL)
      for (let k = 0; k < n; k++) { const a = k / n, b = (k + 1) / n, px = s.ax + (s.bx - s.ax) * a, qx = s.ax + (s.bx - s.ax) * b, pz = s.az + (s.bz - s.az) * a, qz = s.az + (s.bz - s.az) * b, o = { ...s, ax: px, az: pz, bx: qx, bz: qz }; file('solids', o, Math.min(px, qx) - R, Math.max(px, qx) + R, Math.min(pz, qz) - R, Math.max(pz, qz) + R) }
    } else { const w = (s.r ?? s.hw) + R, d = (s.r ?? s.hd) + R; file('solids', s, s.x - w, s.x + w, s.z - d, s.z + d) }
  }
  for (const r of site.rails) file('rails', r, Math.min(r.ax, r.bx), Math.max(r.ax, r.bx), Math.min(r.az, r.bz), Math.max(r.az, r.bz))
  for (const l of site.ladders) file('ladders', l, l.x - 2.4, l.x + 2.4, l.z - 2.4, l.z + 2.4)

  // a circle at o moved out of one solid; true if it was in it
  const out = { x: 0, z: 0 }
  function clear(s, o, r) {
    let dx, dz, reach = r
    if (s.ax !== undefined) {
      const ex = s.bx - s.ax, ez = s.bz - s.az, t = clamp(((o.x - s.ax) * ex + (o.z - s.az) * ez) / (ex * ex + ez * ez || 1), 0, 1)
      dx = o.x - s.ax - ex * t; dz = o.z - s.az - ez * t; reach += s.r
    } else if (s.r) { dx = o.x - s.x; dz = o.z - s.z; reach += s.r } else {
      const lx = o.x - s.x, lz = o.z - s.z
      dx = lx - clamp(lx, -s.hw, s.hw); dz = lz - clamp(lz, -s.hd, s.hd)
      if (!dx && !dz) { if (s.hw - Math.abs(lx) < s.hd - Math.abs(lz)) o.x = s.x + Math.sign(lx || 1) * (s.hw + r); else o.z = s.z + Math.sign(lz || 1) * (s.hd + r); return true }
    }
    const d2 = dx * dx + dz * dz
    if (d2 >= reach * reach) return false
    const d = Math.sqrt(d2) || 1e-6
    o.x += dx / d * (reach - d); o.z += dz / d * (reach - d)
    return true
  }

  // how high a solid's top is at (x, z), or at the nearest point of it
  function topOf(s, x, z) {
    const f = s.fall
    if (!f) return s.y1
    const o = s.along === 'x' ? Math.abs(z - s.z) : s.along ? Math.abs(x - s.x) : Math.hypot(x - s.x, z - s.z)
    for (let i = 1; i < f.length; i++) if (o < f[i][0]) return s.y1 - f[i - 1][1] - (f[i][1] - f[i - 1][1]) * (o - f[i - 1][0]) / (f[i][0] - f[i - 1][0])
    return s.y1 - f[f.length - 1][1]
  }
  // is (x, z) within its outline
  function within(s, x, z) {
    if (s.ax === undefined) return s.r ? Math.hypot(x - s.x, z - s.z) < s.r : Math.abs(x - s.x) < s.hw && Math.abs(z - s.z) < s.hd
    const ex = s.bx - s.ax, ez = s.bz - s.az, t = clamp(((x - s.ax) * ex + (z - s.az) * ez) / (ex * ex + ez * ez || 1), 0, 1)
    return Math.hypot(x - s.ax - ex * t, z - s.az - ez * t) < s.r
  }
  // is (x, z) on top of it
  function upon(s, x, z) {
    const m = JUMP.ledge
    if (s.ax !== undefined) {
      if (s.r < JUMP.wide || s.slick) return false
      const ex = s.bx - s.ax, ez = s.bz - s.az, t = clamp(((x - s.ax) * ex + (z - s.az) * ez) / (ex * ex + ez * ez || 1), 0, 1), dx = x - s.ax - ex * t, dz = z - s.az - ez * t
      return dx * dx + dz * dz < (s.r + m) * (s.r + m)
    }
    if (s.r) { const dx = x - s.x, dz = z - s.z; return s.r >= JUMP.pole && dx * dx + dz * dz < (s.r + m) * (s.r + m) }
    return s.hw >= JUMP.wide && s.hd >= JUMP.wide && Math.abs(x - s.x) < s.hw + m && Math.abs(z - s.z) < s.hd + m
  }

  const env = {
    site, ground, cellAt, topOf,
    // what standAt found: true if it is a solid thing's top, which one steps off as one likes
    loose: false,
    // and the vehicle whose top it is, { y, vx, vz }, or null: withVehicles, below
    car: null,
    // floorAt for somebody who may stand on things too, `up` as far over the ground they stand on as their jump has them
    standAt(x, z, y, low = 0, up = 0) {
      let best = env.floorAt(x, z, y, low, up)
      env.loose = false
      if (best === -Infinity) return best
      const c = cellAt(x, z), top = y + Math.max(JUMP.kerb, up + JUMP.reach)
      if (c) for (const s of c.solids) { if (s.y0 > top || s.y1 <= best || !upon(s, x, z)) continue; const h = topOf(s, x, z); if (h <= top && h > best) { best = h; env.loose = true } }
      return best
    },
    // is there a railing between two points, for a body with its feet at y: over it, or under its floor, one gets by
    railed(x0, z0, x1, z1, y) {
      const dx = x1 - x0, dz = z1 - z0
      for (let k = 0; k < 2; k++) {
        const c = k ? cellAt(x1, z1) : cellAt(x0, z0)
        if (!c || k && c === cellAt(x0, z0)) continue
        for (const r of c.rails) {
          const ex = r.bx - r.ax, ez = r.bz - r.az, det = dx * ez - dz * ex
          if (Math.abs(det) < 1e-9) continue
          const t = ((r.ax - x0) * ez - (r.az - z0) * ex) / det, u = ((r.ax - x0) * dz - (r.az - z0) * dx) / det
          if (t < 0 || t > 1 || u < 0 || u > 1) continue
          const foot = r.a + (r.b - r.a) * u
          if (y < foot + (r.h || JUMP.rail) - JUMP.under && y + BODY.head > foot) return true
        }
      }
      return false
    },
    // the lowest thing over the head of somebody at (x, z) whose feet are at y
    ceilingAt(x, z, y) {
      const c = cellAt(x, z), from = y + 1
      let h = Infinity
      if (!c) return h
      const at = u => { if (u >= from && u < h) h = u }
      for (const d of c.decks) if (d.r1) { const r2 = (x - d.x) ** 2 + (z - d.z) ** 2; if (r2 <= d.r1 * d.r1 && r2 >= d.r0 * d.r0) at(d.y - d.thick) } else if (x >= d.x0 && x <= d.x1 && z >= d.z0 && z <= d.z1) at(d.y - d.thick)
      for (const r of c.ramps) { const v = rampAt(r, x, z); if (v !== null) at(v - .3) }
      for (const q of c.helixes) { const v = helixAt(q, x, z); if (v !== null) at(v - .3) }
      for (const s of c.solids) if (s.y0 >= from && s.y0 < h && within(s, x, z)) h = s.y0
      return h
    },
    // the floor underfoot for somebody whose feet are at y: the highest they can step up to, or -Infinity where something
    // at their head's or knees' height is in the way. low: how far they crouch; air: how high they are jumping
    floorAt(x, z, y, low = 0, air = 0) {
      const top = y + Math.max(BODY.step, air + .2), head = y + BODY.head - low + air, g = ground(x, z)
      let best = g <= top + .6 ? g : -Infinity, shut = false
      const on = (h, thick) => { if (h <= top) { if (h > best) best = h } else if (h - thick < head) shut = true }
      const c = cellAt(x, z)
      if (c) {
        for (const d of c.decks) {
          if (d.r1) { const r2 = (x - d.x) ** 2 + (z - d.z) ** 2; if (r2 <= d.r1 * d.r1 && r2 >= d.r0 * d.r0) on(d.cone ? d.y + d.cone * (1 - Math.sqrt(r2) / d.r1) : d.y, d.thick) } else if (x >= d.x0 && x <= d.x1 && z >= d.z0 && z <= d.z1) on(d.y, d.thick)
        }
        for (const r of c.ramps) { const h = rampAt(r, x, z); if (h !== null) on(h, .3) }
        for (const h of c.helixes) { const v = helixAt(h, x, z); if (v !== null) on(v, .3) }
      }
      return shut ? -Infinity : best
    },
    // slides a body out of what is solid there between its knees and its head, into o. knee: how high over the feet a thing's
    // top may be without being in the way; head: how high the body is
    push(x, z, y, o, r = BODY.r, knee = BODY.step, head = BODY.head) {
      for (let pass = 0; pass < 3; pass++) {
        const c = cellAt(x, z)
        if (!c) break
        let moved = false
        for (const s of c.solids) {
          if (s.y1 <= y + knee || s.y0 >= y + head || s.fall && topOf(s, x, z) <= y + knee) continue
          out.x = x; out.z = z
          if (clear(s, out, r)) { x = out.x; z = out.z; moved = true }
        }
        if (!moved) break
      }
      o.x = x; o.z = z
      return o
    },
    // the same for something wider than a walker (a car): looks in every cell it touches, at what stands between lo and hi
    pushWide(x, z, lo, hi, o, r) {
      const m = Math.max(0, r - R)
      for (let pass = 0; pass < 3; pass++) {
        let moved = false
        const i1 = Math.floor((x + m) / CELL), j1 = Math.floor((z + m) / CELL)
        for (let i = Math.floor((x - m) / CELL); i <= i1; i++) for (let j = Math.floor((z - m) / CELL); j <= j1; j++) {
          const c = cells.get(key(i + 2048, j + 2048))
          if (c) for (let w = 0; w < 2; w++) for (const s of w ? c.wheels : c.solids) if (s.y1 > lo && s.y0 < hi) { out.x = x; out.z = z; if (clear(s, out, r)) { x = out.x; z = out.z; moved = true } }
        }
        if (!moved) break
      }
      o.x = x; o.z = z
      return o
    },
    // the ladder within reach: { ladder, end: 'foot' or 'top' }, or null
    ladderAt(x, z, y, yaw = null) {
      const c = cellAt(x, z)
      let best = null, bd = 1.35, end = null
      if (c) for (const l of c.ladders) {
        const foot = Math.abs(l.y0 - y) < 1, top = Math.abs(l.y1 - y) < .7
        const d = foot ? Math.hypot(x - l.x, z - l.z) : top ? Math.hypot(x - l.tx, z - l.tz) : 9
        if (d < bd && (yaw === null || foot === false || -Math.sin(yaw) * l.fx - Math.cos(yaw) * l.fz > .2)) { bd = d; best = l; end = foot ? 'foot' : 'top' }
      }
      return best ? { ladder: best, end } : null
    },
  }
  return env
}
// The same with vehicles in the way, whose roofs are stood on: each of list has push(x, z, y, r, p, foot) and maybe
// under(x, z, feet, o) (oiltrucks.js, oildrive.js). In standAt and push foot is
// how high over y a roof may be that one gets up on
export function withVehicles(env, list) {
  const pushes = env.push, stands = env.standAt, car = { y: 0, vx: 0, vz: 0 }, o1 = { x: 0, z: 0 }, c1 = { y: 0, vx: 0, vz: 0 }
  env.push = (x, z, y, o, r = BODY.r, knee, head, foot = UP.kerb) => {
    pushes(x, z, y, o, r, knee, head)
    for (const v of list) if (v.push(o.x, o.z, y, r, o1, foot)) pushes(o1.x, o1.z, y, o, r, knee, head)
    return o
  }
  env.standAt = (x, z, y, low, up, foot = UP.kerb) => {
    const h = stands(x, z, y, low, up)
    env.car = null
    if (h === -Infinity) return h
    let best = h
    for (const v of list) if (v.under?.(x, z, y + foot, c1) && c1.y > best) { best = c1.y; Object.assign(car, c1); env.car = car; env.loose = true }
    return best
  }
  return env
}
export function rampAt(r, x, z) {
  const dx = r.x1 - r.x0, dz = r.z1 - r.z0, l = Math.hypot(dx, dz), u = ((x - r.x0) * dx + (z - r.z0) * dz) / l, v = Math.abs(-(x - r.x0) * dz + (z - r.z0) * dx) / l
  return u < 0 || u > l || v > r.w / 2 ? null : r.y0 + (r.y1 - r.y0) * u / l
}
export function helixAt(h, x, z) {
  const dx = x - h.x, dz = z - h.z, r2 = dx * dx + dz * dz
  if (r2 < h.r0 * h.r0 || r2 > h.r1 * h.r1) return null
  const s = Math.sign(h.turn), a = ((Math.atan2(dz, dx) - h.a0) * s % TAU + TAU) % TAU, T = Math.abs(h.turn)
  return a > T ? null : h.y0 + (h.y1 - h.y0) * a / T
}

export const createClimber = at => ({ x: 0, z: 0, y: 0, yaw: 0, pitch: 0, ...at, legs: createLegs(), lift: 0, vy: 0, stride: 0, loose: false, on: null, slide: false, move: null, rung: 0 })
const _p = { x: 0, z: 0 }

// on to a ladder, from its foot or its top
export function grab(me, { ladder: l, end }) {
  me.on = l; me.slide = false; me.vy = 0
  const y = end === 'top' ? l.y1 - .5 : Math.max(me.y, l.y0) + .05
  // (looking the other way, forward would only take them off it again)
  const tilt = (climbWay(me.pitch) > 0) === (end === 'top') ? CLIMB.tilt[end] : null
  me.move = { x: me.x, y: me.y, z: me.z, to: [l.x, y, l.z], t: 0, dur: .32, top: false, turn: end === 'top' ? Math.atan2(-l.fx, -l.fz) : null, tilt }
  if (me.legs.up || me.legs.h) Object.assign(me.legs, createLegs())
}
function letGo(me, l, top) {
  me.on = null; me.slide = false
  me.move = { x: me.x, y: me.y, z: me.z, to: top ? [l.tx, l.y1, l.tz] : [l.x, l.y0, l.z], t: 0, dur: top ? LADDER_TOP_TIME : .32, top: !!top, turn: null, tilt: null }
}

// One frame. input: { f, s, run, jump, crouch }. Returns what happened: 'step', 'rung', 'land', 'top', 'foot' or null
export function stepClimber(me, input, dt, env) {
  const f = input.f || 0, s = input.s || 0
  if (me.move) {
    const m = me.move
    m.t = Math.min(1, m.t + dt / (m.dur ?? .32))
    const k = m.t * m.t * (3 - 2 * m.t)
    me.x = m.x + (m.to[0] - m.x) * k; me.z = m.z + (m.to[2] - m.z) * k
    // (up first and then in over the edge; on the way on to a ladder the other way round)
    me.y = m.y + (m.to[1] - m.y) * (me.on ? k * k : Math.min(1, k * 1.8))
    if (m.turn !== null) { const d = Math.atan2(Math.sin(m.turn - me.yaw), Math.cos(m.turn - me.yaw)); me.yaw += d * Math.min(1, dt * 12) }
    if (m.tilt !== null) me.pitch += (m.tilt - me.pitch) * Math.min(1, dt * 12)
    if (m.t >= 1) me.move = null
    return null
  }
  if (me.on) {
    const l = me.on
    if (input.jump && !f) me.slide = true
    if (f) me.slide = false
    const v = me.slide ? -BODY.slide : f * climbWay(me.pitch) * (input.run ? BODY.dash : BODY.climb)
    me.y += v * dt
    me.lift = 0
    me.x += (l.x - me.x) * Math.min(1, dt * 10); me.z += (l.z - me.z) * Math.min(1, dt * 10)
    if (me.y >= l.y1 - .12 && v > 0) { me.y = Math.min(me.y, l.y1); letGo(me, l, true); return 'top' }
    if (me.y <= l.y0 && v < 0) { me.y = l.y0; letGo(me, l, false); return 'foot' }
    const n = Math.floor(me.y / .6)
    if (n !== me.rung) { me.rung = n; return 'rung' }
    return null
  }
  const legs = me.legs, len = Math.hypot(f, s), low = legs.duck * LEGS.low, feet0 = me.y + legs.h
  // (up on a vehicle, me.aboard: one that moves goes on from under one, carride.js)
  const car = me.aboard ?? null, foot = glideStep(me, !!car && !legs.up, car?.vx ?? 0, car?.vz ?? 0, legs.up, dt)
  const upTo = () => legs.up ? legs.h + UP.reach : car ? UP.aboard : UP.kerb
  let event = null, down = false
  // to (x, z), if one can be there: over an edge only in the air, or off a thing one has jumped up on
  const go = (x, z) => {
    const up = legs.up, feet = me.y + legs.h, h = env.standAt(x, z, me.y, low, up ? legs.h : 0, upTo()), loose = env.loose
    if (h < JUMP.none || !up && !me.loose && me.y - h > BODY.drop) return false
    if (env.railed(me.x, me.z, x, z, feet)) return false
    me.x = x; me.z = z
    if (!up && me.y - h > BODY.drop) legsFall(legs, LEGS)
    if (legs.up) { legsFloor(legs, h - me.y); me.y = h; if (legs.landed) down = true } else if (h > me.y) me.y = h
    if (!legs.up) me.loose = loose
    return true
  }
  const push = (x, z) => env.push(x, z, me.y + legs.h, _p, BODY.r, legs.up ? JUMP.reach : JUMP.kerb, legs.up ? BODY.head - low : BODY.head, legs.up ? UP.reach : upTo())
  if (len > 1e-4 || me.gx || me.gz) {
    const sin = Math.sin(me.yaw), cos = Math.cos(me.yaw), own = len > 1e-4 ? (input.run ? BODY.run : BODY.speed) * legsPace(legs) * foot * wading(me.x, me.z, me.y + legs.h) * dt / len : 0
    let vx = (-sin * f + cos * s) * own + me.gx * dt, vz = (-cos * f - sin * s) * own + me.gz * dt
    const far = Math.hypot(vx, vz) || 1e-9; vx /= far; vz /= far
    // (long steps are taken in pieces, so nothing thin is stepped through)
    const n = Math.max(1, Math.ceil(far / .2))
    for (let i = 0; i < n; i++) {
      let gone = 0
      for (const turn of TURNS) {
        const c = Math.cos(turn), k = Math.sin(turn), d = far / n * (turn ? c * .9 : 1), x = me.x, z = me.z
        push(x + (vx * c - vz * k) * d, z + (vx * k + vz * c) * d)
        const way = Math.hypot(_p.x - x, _p.z - z)
        if (turn && way < far / n * .08 || !go(_p.x, _p.z)) continue
        gone = way
        break
      }
      if (!gone) break
      me.stride += gone
    }
    // (walked up to a ladder's foot, looking at it and not down: on to it)
    if (f > 0 && climbWay(me.pitch) > 0 && legs.h < 1) {
      const c = env.cellAt(me.x, me.z)
      if (c) for (const l of c.ladders) if (Math.abs(l.y0 - me.y) < .7 && Math.hypot(me.x - l.x, me.z - l.z) < .5 && vx * l.fx + vz * l.fz > .75) { grab(me, { ladder: l, end: 'foot' }); return 'rung' }
    }
    const st = Math.floor(me.stride / 1.55)
    if (st !== me.rung && !legs.up) { me.rung = st; event = 'step' }
  }
  // (falling past something: clear of its side)
  if (legs.up) { push(me.x, me.z); if (_p.x !== me.x || _p.z !== me.z) go(_p.x, _p.z) }
  const h = env.standAt(me.x, me.z, me.y, low, legs.up ? legs.h : 0, upTo()), floor = h < JUMP.none ? me.y : h
  me.aboard = env.car && { ...env.car }
  if (car && !legs.up && me.y - floor > UP.aboard) legsFall(legs, LEGS)
  if (legs.up) { me.vy = 0; legsFloor(legs, floor - me.y); me.y = floor; if (legs.landed) down = true } else {
    if (h > -Infinity) me.loose = env.loose
    if (floor < me.y - .3) { me.vy += 12 * dt; me.y = Math.max(floor, me.y - me.vy * dt) } else { me.vy = 0; me.y += (floor - me.y) * Math.min(1, dt * 14) }
  }
  // (the eyes glide up a step the feet took at once)
  const rose = me.y + legs.h - feet0
  me.smooth = clamp((me.smooth ?? 0) * Math.exp(-dt * 13) - (rose > .02 ? rose : 0), -.6, 0)
  me.lift = legsStep(legs, input, dt, LEGS)
  if (legs.up) {
    const over = me.y + legs.h + BODY.head + .02 - legs.duck * LEGS.low - env.ceilingAt(me.x, me.z, me.y + legs.h - .5)
    if (over > 0) { const k = Math.min(over, legs.h); legs.h -= k; legs.arc -= k; legs.v = Math.min(0, legs.v); me.lift -= k }
  }
  if (down) legs.landed = true
  if (legs.landed) event = 'land'
  return event
}
