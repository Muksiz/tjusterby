// Sköldvik refinery from the inside: how one walks and climbs there, over what oilkit.js laid out. Floors, stairs and
// galleries stand over one another anywhere, so everything is asked for with a height. Ledges stop the walker (the
// railings stand there); ladders are climbed. No DOM, no three.js (tests/oil.test.js).
import { CELL } from './oilkit.js'
import { LEGS, createLegs, legsStep, legsFloor, legsPace } from '../legs.js'

export const BODY = { eye: 1.66, r: .26, speed: 3.6, run: 7.6, step: .5, drop: .8, head: 1.74, climb: 2.5, dash: 5.2, slide: 11 }
const TAU = Math.PI * 2, TURNS = [0, .6, -.6, 1.15, -1.15]
const clamp = (v, a, b) => v < a ? a : v > b ? b : v

// site: createSite()'s; ground(x, z): the ground's height
export function createEnv(site, ground) {
  const cells = new Map(), key = (i, j) => i * 4096 + j, cellAt = (x, z) => cells.get(key(Math.floor(x / CELL) + 2048, Math.floor(z / CELL) + 2048))
  const file = (kind, o, x0, x1, z0, z1) => {
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
      const k = key(i + 2048, j + 2048)
      let c = cells.get(k)
      if (!c) cells.set(k, c = { decks: [], ramps: [], helixes: [], solids: [], ladders: [] })
      c[kind].push(o)
    }
  }
  for (const d of site.decks) if (d.r1) file('decks', d, d.x - d.r1, d.x + d.r1, d.z - d.r1, d.z + d.r1); else file('decks', d, d.x0, d.x1, d.z0, d.z1)
  for (const r of site.ramps) { const l = Math.hypot(r.x1 - r.x0, r.z1 - r.z0), mx = Math.abs(r.z1 - r.z0) / l * r.w / 2, mz = Math.abs(r.x1 - r.x0) / l * r.w / 2; file('ramps', r, Math.min(r.x0, r.x1) - mx, Math.max(r.x0, r.x1) + mx, Math.min(r.z0, r.z1) - mz, Math.max(r.z0, r.z1) + mz) }
  for (const h of site.helixes) file('helixes', h, h.x - h.r1, h.x + h.r1, h.z - h.r1, h.z + h.r1)
  const R = BODY.r + .05
  for (const s of site.solids) {
    if (s.ax !== undefined) {
      // (a long fence: filed piece by piece along it)
      const l = Math.hypot(s.bx - s.ax, s.bz - s.az), n = Math.ceil(l / CELL)
      for (let k = 0; k < n; k++) { const a = k / n, b = (k + 1) / n, px = s.ax + (s.bx - s.ax) * a, qx = s.ax + (s.bx - s.ax) * b, pz = s.az + (s.bz - s.az) * a, qz = s.az + (s.bz - s.az) * b, o = { ...s, ax: px, az: pz, bx: qx, bz: qz }; file('solids', o, Math.min(px, qx) - R, Math.max(px, qx) + R, Math.min(pz, qz) - R, Math.max(pz, qz) + R) }
    } else { const w = (s.r ?? s.hw) + R, d = (s.r ?? s.hd) + R; file('solids', s, s.x - w, s.x + w, s.z - d, s.z + d) }
  }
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

  const env = {
    site, ground, cellAt,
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
    // slides a body out of what is solid there between its knees and its head, into o
    push(x, z, y, o, r = BODY.r) {
      for (let pass = 0; pass < 3; pass++) {
        const c = cellAt(x, z)
        if (!c) break
        let moved = false
        for (const s of c.solids) {
          if (s.y1 <= y + BODY.step || s.y0 >= y + BODY.head) continue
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
          if (c) for (const s of c.solids) if (s.y1 > lo && s.y0 < hi) { out.x = x; out.z = z; if (clear(s, out, r)) { x = out.x; z = out.z; moved = true } }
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

export const createClimber = at => ({ x: 0, z: 0, y: 0, yaw: 0, pitch: 0, ...at, legs: createLegs(), lift: 0, vy: 0, stride: 0, on: null, slide: false, move: null, rung: 0 })
const _p = { x: 0, z: 0 }

// on to a ladder, from its foot or its top
export function grab(me, { ladder: l, end }) {
  me.on = l; me.slide = false; me.vy = 0
  const y = end === 'top' ? l.y1 - .5 : Math.max(me.y, l.y0) + .05
  me.move = { x: me.x, y: me.y, z: me.z, to: [l.x, y, l.z], t: 0, turn: end === 'top' ? Math.atan2(-l.fx, -l.fz) : null }
  if (me.legs.up || me.legs.h) Object.assign(me.legs, createLegs())
}
function letGo(me, l, top) {
  me.on = null; me.slide = false
  me.move = { x: me.x, y: me.y, z: me.z, to: top ? [l.tx, l.y1, l.tz] : [l.x, l.y0, l.z], t: 0, turn: null }
}

// One frame. input: { f, s, run, jump, crouch }. Returns what happened: 'step', 'rung', 'land', 'top', 'foot' or null
export function stepClimber(me, input, dt, env) {
  const f = input.f || 0, s = input.s || 0
  if (me.move) {
    const m = me.move
    m.t = Math.min(1, m.t + dt / .32)
    const k = m.t * m.t * (3 - 2 * m.t)
    me.x = m.x + (m.to[0] - m.x) * k; me.z = m.z + (m.to[2] - m.z) * k
    // (up first and then in over the edge; on the way on to a ladder the other way round)
    me.y = m.y + (m.to[1] - m.y) * (me.on ? k * k : Math.min(1, k * 1.8))
    if (m.turn !== null) { const d = Math.atan2(Math.sin(m.turn - me.yaw), Math.cos(m.turn - me.yaw)); me.yaw += d * Math.min(1, dt * 12) }
    if (m.t >= 1) me.move = null
    return null
  }
  if (me.on) {
    const l = me.on
    if (input.jump && !f) me.slide = true
    if (f > 0) me.slide = false
    const v = me.slide ? -BODY.slide : (f + 0) * (input.run ? BODY.dash : BODY.climb)
    me.y += v * dt
    me.lift = 0
    me.x += (l.x - me.x) * Math.min(1, dt * 10); me.z += (l.z - me.z) * Math.min(1, dt * 10)
    if (me.y >= l.y1 - .12 && v > 0) { me.y = Math.min(me.y, l.y1); letGo(me, l, true); return 'top' }
    if (me.y <= l.y0 && v < 0) { me.y = l.y0; letGo(me, l, false); return 'foot' }
    const n = Math.floor(me.y / .6)
    if (n !== me.rung) { me.rung = n; return 'rung' }
    return null
  }
  const legs = me.legs, y0 = me.y, air = legs.up ? legs.h : 0, low = legs.duck * LEGS.low, len = Math.hypot(f, s)
  let event = null
  if (len > 1e-4) {
    const sin = Math.sin(me.yaw), cos = Math.cos(me.yaw), go = (input.run ? BODY.run : BODY.speed) * legsPace(legs) * dt, vx = (-sin * f + cos * s) / len, vz = (-cos * f - sin * s) / len
    // (long steps are taken in pieces, so nothing thin is stepped through)
    const n = Math.max(1, Math.ceil(go / .2))
    for (let i = 0; i < n; i++) {
      let gone = 0
      for (const turn of TURNS) {
        const c = Math.cos(turn), k = Math.sin(turn), d = go / n * (turn ? c * .9 : 1)
        env.push(me.x + (vx * c - vz * k) * d, me.z + (vx * k + vz * c) * d, me.y, _p)
        const h = env.floorAt(_p.x, _p.z, me.y, low, air)
        if (h === -Infinity || me.y - h > BODY.drop) continue
        gone = Math.hypot(_p.x - me.x, _p.z - me.z)
        if (turn && gone < go / n * .08) continue
        me.x = _p.x; me.z = _p.z
        me.y = h > me.y ? h : me.y
        break
      }
      if (!gone) break
      me.stride += gone
    }
    // (walked up to a ladder's foot, looking at it: on to it)
    if (f > 0) {
      const c = env.cellAt(me.x, me.z)
      if (c) for (const l of c.ladders) if (Math.abs(l.y0 - me.y) < .7 && Math.hypot(me.x - l.x, me.z - l.z) < .5 && vx * l.fx + vz * l.fz > .75) { grab(me, { ladder: l, end: 'foot' }); return 'rung' }
    }
    const st = Math.floor(me.stride / 1.55)
    if (st !== me.rung && !legs.up) { me.rung = st; event = 'step' }
  }
  const h = env.floorAt(me.x, me.z, Math.max(me.y, y0), low, air), floor = h === -Infinity ? me.y : h
  if (legs.up) { me.vy = 0; const was = me.y; me.y = floor; legsFloor(legs, me.y - was) } else if (floor < me.y - .3) { me.vy += 12 * dt; me.y = Math.max(floor, me.y - me.vy * dt) } else { me.vy = 0; me.y += (floor - me.y) * Math.min(1, dt * 14) }
  me.lift = legsStep(legs, input, dt)
  if (legs.landed) event = 'land'
  // (the eyes glide up a step the feet took at once)
  const jump = me.y - y0
  me.smooth = clamp((me.smooth ?? 0) * Math.exp(-dt * 13) - (jump > .02 && !legs.up ? jump : 0), -.6, 0)
  return event
}
