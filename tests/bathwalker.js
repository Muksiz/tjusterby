// Traverse the architectural model for collision, stair and reflection tests.
// The playable hall uses the runner in story/parkour.js.
import { HIGH_LEGS as LEGS, createLegs, legsStep, legsFall, legsFloor, legsPace } from '../src/world/legs.js'
import { nearestOn } from '../src/world/bath/bathshapes.js'
import { BATHER, PORTALS, ROOMS, UP, WATER, floorAt, inBox, inPool, waterAt } from '../src/world/bath/bathplan.js'

export const SPAWN = { x: 17, y: UP, z: 25.2, yaw: 0, pitch: -.05 }
const FLOAT = WATER + BATHER.chin - BATHER.eye
const clamp = (v, a, b) => v < a ? a : v > b ? b : v

// ---------- walking, wading, swimming ----------
export const createBather = (at = SPAWN) => ({ ...at, legs: createLegs(), lift: 0, vy: 0, loose: false, smooth: 0, swim: false, dive: 0, under: false, pool: null, level: 0, wade: 0, stride: 0 })
const _p = { x: 0, z: 0 }, TURNS = [0, .6, -.6, 1.15, -1.15]
const WET = { y: 0, level: WATER }
export const wetAt = (x, z, y) => waterAt(x, z, y) ?? (y < 0 && PORTALS.some(p => p.wet && inBox(p.box, x, z)) ? WET : null)
// One frame. input: { f, s, run, jump, crouch }
// env: bathsolids.js createBathEnv. In the air me.y is the floor below and me.legs.h how high
// the feet are over it: they go over an edge, over a railing if they are higher than it, and down on whatever is below,
// unhurt, or into the water. Returns what happened: 'splash', 'land' (from high up), 'exit' or null
export function stepBather(me, input, dt, env) {
  const f = input.f || 0, s = input.s || 0, len = Math.hypot(f, s)
  let event = null, down = 0
  // (a diver lies flat: asked for by where the body is, not where the feet would stand)
  const lie = me.dive * 1.1, legs = me.legs, low = legs.duck * LEGS.low, feet0 = me.y + legs.h
  if ((me.swim || me.dive) && legs.up) Object.assign(legs, { up: false, h: 0, v: 0, arc: 0, tuck: 0, duck0: 0 })
  // the floor under somebody in the air is now h high
  const over = h => { const v = legs.v; legsFloor(legs, h - me.y); me.y = h; if (legs.landed) down = Math.max(down, -v, .01) }
  // to (x, z), if one can be there: down over an edge only into the water, in the air, or off a thing one has jumped up on
  const go = (x, z) => {
    const up = legs.up, y = me.y + (up ? 0 : lie), h = env.standAt(x, z, y, low, up ? legs.h : 0), { loose } = env
    if (h === -Infinity) return false
    if (!up && y - h > .75) {
      if (me.loose) legsFall(legs, LEGS)
      else { const w = wetAt(x, z, h); if (!w || w.y - me.y > 3 || me.y - w.y > .6) return false }
    }
    me.x = x; me.z = z
    if (legs.up) over(h)
    if (!legs.up) me.loose = loose
    return true
  }
  const push = (x, z) => env.push(x, z, BATHER.r, _p, me.y + legs.h, legs.up, legs.up ? low : lie)
  if (len > 1e-4) {
    const sin = Math.sin(me.yaw), cos = Math.cos(me.yaw), wade = clamp(me.wade / 1.1, 0, 1)
    const land = input.run ? BATHER.run : BATHER.speed, wet = input.run ? BATHER.dash : BATHER.swim
    const far = (land + (wet - land) * wade) * (me.swim ? 1 : legsPace(legs, LEGS)) * dt, vx = (-sin * f + cos * s) / len, vz = (-cos * f - sin * s) / len
    // (long steps are taken in pieces, so nothing thin is stepped through)
    for (let i = 0, n = Math.max(1, Math.ceil(far / .2)); i < n; i++) {
      let gone = 0
      // (straight on, or else the nearest way along what stops it: a pool's side, a stair's)
      for (const turn of TURNS) {
        const c = Math.cos(turn), k = Math.sin(turn), d = far / n * (turn ? c * .9 : 1), { x, z } = me
        push(x + (vx * c - vz * k) * d, z + (vx * k + vz * c) * d)
        const way = Math.hypot(_p.x - x, _p.z - z)
        if (turn && way < far / n * .08 || !go(_p.x, _p.z)) continue
        gone = way
        break
      }
      if (!gone) break
      me.stride += gone
    }
  }
  if (me.pool?.flow && me.wade > .4) { // the river carries one round
    const b = me.pool.bounds, dx = me.x - (b.x0 + b.x1) / 2, dz = (me.z - (b.z0 + b.z1) / 2) * 1.7, l = Math.hypot(dx, dz) || 1, by = me.pool.flow * dt
    push(me.x - dz / l * by, me.z + dx / l * by)
    if (inPool(me.pool, _p.x, _p.z)) { me.x = _p.x; me.z = _p.z } else if (inPool(me.pool, _p.x, me.z)) me.x = _p.x; else if (inPool(me.pool, me.x, _p.z)) me.z = _p.z
  }
  // (falling past something: clear of its side)
  if (legs.up) { push(me.x, me.z); if (_p.x !== me.x || _p.z !== me.z) go(_p.x, _p.z) }
  const f0 = env.standAt(me.x, me.z, me.y + (legs.up ? 0 : lie), low, legs.up ? legs.h : 0), floor = f0 === -Infinity ? me.y : f0, wet = wetAt(me.x, me.z, floor), level = wet ? wet.level : 0, depth = wet ? level - floor : 0
  const was = me.wade, deep = depth > WATER - FLOAT - .02, afloat = level + FLOAT - WATER
  if (legs.up) over(floor); else if (f0 !== -Infinity) me.loose = env.loose
  // into the water: under it for a moment, the deeper the higher one came from
  // (asked for a frame ahead: a swimmer hangs just over some pools' floors)
  if (legs.up && deep && me.y + legs.h + (legs.v - LEGS.gravity * dt) * dt <= afloat) {
    me.y = Math.max(me.y + legs.h - Math.min(.9, Math.max(0, -legs.v) * .12), floor - .45)
    Object.assign(legs, { up: false, h: 0, v: 0, arc: 0, tuck: 0, duck0: 0 })
  }
  const inAir = legs.up
  me.swim = deep && !inAir
  // C goes down and Space comes up; with neither, a diver stays at the depth they are at
  if (depth > .85 && !inAir) me.dive = clamp(me.dive + ((input.crouch ? .95 : 0) - (input.jump ? 1.25 : 0)) * dt, 0, 1)
  else me.dive = me.dive < .01 ? 0 : me.dive * Math.exp(-3 * dt)
  if (me.swim || me.dive) { legs.duck *= Math.exp(-9 * dt); legs.tuck = legs.duck; me.lift = -legs.duck * LEGS.low; me.smooth = 0 }
  if (!inAir) {
    let want = me.swim ? afloat : floor
    // (under water the eyes sink to half a metre over the bottom)
    if (me.dive > .01) want += (floor + .55 - BATHER.eye - want) * me.dive
    if (want < me.y - .3 && !me.swim && !me.dive) { me.vy += 12 * dt; me.y = Math.max(want, me.y - me.vy * dt) }
    else { me.vy = 0; me.y += (want - me.y) * Math.min(1, dt * (me.swim ? 6 : 14)) }
  } else me.vy = 0
  if (!me.swim && !me.dive) {
    // (the eyes glide up what the feet took at once)
    const rose = down || inAir ? me.y + legs.h - feet0 : 0
    me.smooth = clamp(me.smooth * Math.exp(-dt * 13) - (rose > .02 ? rose : 0), -.6, 0)
    if (Math.abs(me.smooth) < 1e-3) me.smooth = 0
    const v = legs.v
    me.lift = legsStep(legs, input, dt, LEGS)
    if (legs.landed) down = Math.max(down, -v)
    if (legs.up) {
      const high = me.y + legs.h + BATHER.eye + .14 - legs.duck * LEGS.low - env.ceilingAt(me.x, me.z, me.y + legs.h - .5)
      if (high > 0) { const k = Math.min(high, legs.h); legs.h -= k; legs.arc -= k; legs.v = Math.min(0, legs.v); me.lift -= k }
    }
    me.lift += me.smooth
  }
  if (down) { legs.landed = true; if (down > 4.5) event = 'land' }
  const feet = me.y + legs.h
  me.wade = wet ? clamp(level - feet, 0, depth) : 0
  me.pool = wet; me.level = level
  if (was < .05 && me.wade > .05 && (depth > .6 || down > 4.5)) event = 'splash'
  me.under = !!wet && me.y + BATHER.eye + me.lift < level - .02
  if (me.y > UP - .5 && me.z > ROOMS.aula.box[3] - .55 && Math.abs(me.x - 17) < 3) event = 'exit'
  return event
}
// Out of the water: the nearest place on the deck round the pool the bather is in, if its side is within reach
const _n = {}
export function wayOut(me, out = {}) {
  if (me.wade < .5) return null
  const p = me.pool
  if (!p?.outline) return null
  let best = 1.25, found = false
  for (const o of [p.outline, ...(p.holes ?? [])]) {
    nearestOn(o, me.x, me.z, _n)
    if (_n.d >= best) continue
    const l = _n.d || 1, dx = (_n.x - me.x) / l, dz = (_n.z - me.z) / l, x = _n.x + dx * .5, z = _n.z + dz * .5, h = floorAt(x, z, p.y)
    if (h > p.y - .05 && h < p.y + .3) { best = _n.d; out.x = x; out.z = z; out.y = h; found = true }
  }
  return found ? out : null
}
