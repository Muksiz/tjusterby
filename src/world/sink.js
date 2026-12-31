// The player's car in deep water: it stalls, floats for a moment, sinks nose first and stands on the bottom, where it
// stays until the button in the garage calls it home (story/cars.js). No DOM, no three.js (tests/sink.test.js);
// firstperson.js draws it and lets the player out, walk.js drives it until then.
//
// env: walk.js's, with level(x, z): the height of the water's surface there, or -Infinity on land.
import { WALKER, carSpec, freeSpot, inBounds, solidAt, spring } from './walk.js'

// slam: the share of its speed kept as it hits the water; drag: how fast the rest goes (1/s); afloat: how long it floats
// (s) with its wheels `draught` under the surface; fall: how fast it then sinks (units a second); drift: how fast it
// slides down the bottom to where the water is `under` deep, and for how long at most (s); nose: how far it dips (rad)
export const SINK = { slam: .5, drag: 1.4, afloat: 1.4, draught: .5, fall: .85, drift: 1.7, under: 3, most: 12, nose: .3 }

const clamp = (v, a, b) => v < a ? a : v > b ? b : v

// whether the car's middle is over deep water, and not on a bridge
export const inWater = (car, env) => !!env.water?.(car.x, car.z) && !env.surface.deck(env.surface.at(car.x, car.z, car.y + carSpec(car).step), car.x, car.z)

const still = car => {
  car.v = car.accel = car.gSmooth = car.latG = car.wheelKmh = car.slip = car.beta = car.turning = car.castor = car.workF = car.workR = car.skid = car.spin = car.lock = car.steer = car.throttle = car.impVx = car.impVz = car.yawRate = car.chirp = car.split = 0
  car.abs = car.launched = false
  car.impact = null
}

// The car went under, from (x, z), the last place it had ground to drive on: car.sunk from now on
export function sink(car, x, z) {
  const v = car.v * SINK.slam, l = Math.hypot(x - car.x, z - car.z)
  still(car)
  car.v = v
  car.box.rpm = car.box.load = car.box.drive = car.box.boost = car.box.shiftKick = 0
  // (a few steps up from the water's edge, the way it came)
  const back = l > 1e-6 ? 3 / l : 0
  car.sunk = { t: 0, down: 0, rest: false, shore: { x: x + (x - car.x) * back, z: z + (z - car.z) * back } }
}
// one that was left on the bottom, there again
export function sunken(car, ground) {
  still(car)
  car.sunk = { t: SINK.most, down: Infinity, rest: true, shore: null }
  bottom(car, ground)
  car.y = _b.y; car.pitch = _b.pitch; car.roll = _b.roll
}

// how the car would stand on the bottom, into _b
const _b = { y: 0, pitch: 0, roll: 0 }
function bottom(car, ground) {
  const C = carSpec(car), ax = C.wheelbase / 2, fx = Math.cos(car.h), fz = -Math.sin(car.h)
  const f = ground(car.x + fx * ax, car.z + fz * ax), b = ground(car.x - fx * ax, car.z - fz * ax)
  const r = ground(car.x - fz * C.side, car.z + fx * C.side), l = ground(car.x + fz * C.side, car.z - fx * C.side)
  _b.y = (f + b) / 2; _b.pitch = Math.atan2(f - b, C.wheelbase); _b.roll = Math.atan2(r - l, C.side * 2)
}

// one frame of it (nothing once it is at rest)
export function sinkStep(car, dt, env) {
  const s = car.sunk
  if (s.rest || !(dt > 0)) return
  const C = carSpec(car), ground = env.surface.ground, fx = Math.cos(car.h), fz = -Math.sin(car.h)
  s.t += dt
  car.v *= Math.exp(-SINK.drag * dt)
  if (Math.abs(car.v) < .05) car.v = 0
  // on into deeper water: down the slope of the bottom
  let dx = 0, dz = 0
  if (s.t < SINK.most && env.level(car.x, car.z) - ground(car.x, car.z) < SINK.under) {
    const gx = ground(car.x - 1.5, car.z) - ground(car.x + 1.5, car.z), gz = ground(car.x, car.z - 1.5) - ground(car.x, car.z + 1.5), l = Math.hypot(gx, gz)
    if (l > .05) { dx = gx / l * SINK.drift * dt; dz = gz / l * SINK.drift * dt }
  }
  const go = (mx, mz) => {
    const x = car.x + mx, z = car.z + mz
    if (!env.water(x, z) || !inBounds(env.bounds, x, z) || solidAt(env, x, z, fx, fz, car.y, C)) return false
    car.x = x; car.z = z
    return true
  }
  const m = car.v * dt
  let moved = !!(m || dx || dz) && go(fx * m + dx, fz * m + dz)
  if (!moved && m) { car.v = 0; moved = !!(dx || dz) && go(dx, dz) }
  // down: afloat, then under
  if (s.t > SINK.afloat) s.down += SINK.fall * Math.min(1, s.t - SINK.afloat) * dt
  bottom(car, ground)
  const line = env.level(car.x, car.z) - SINK.draught - s.down, y = Math.max(_b.y, line)
  car.y = Math.max(_b.y, spring(car.y, car.vy, y, 0, 5, dt, car, 'vy'))
  // (nose first while it hangs in the water, then as the bottom slopes)
  const hang = clamp((car.y - _b.y) / .8, 0, 1), dip = SINK.nose * Math.min(1, s.t / 3)
  car.pitch = spring(car.pitch, car.vp, _b.pitch + (-dip - _b.pitch) * hang, 0, 4, dt, car, 'vp')
  car.roll = spring(car.roll, car.vr, _b.roll + (.06 * Math.sin(s.t * 1.7) - _b.roll) * hang, 0, 4, dt, car, 'vr')
  if (!moved && line < _b.y && car.y - _b.y < .01 && Math.abs(car.pitch - _b.pitch) < .01 && Math.abs(car.roll - _b.roll) < .01) {
    s.rest = true
    still(car)
  }
}
// all the rest of it at once (the player has gone and nobody sees it)
export function sinkAll(car, env) { for (let i = 0; i < 900 && !car.sunk.rest; i++) sinkStep(car, 1 / 30, env); car.sunk.rest = true }

// where the player comes ashore: by where the car went in, else the land nearest it; null if there is none
export function shoreSpot(car, env) {
  const s = car.sunk.shore
  return s && freeSpot(env, s.x, s.z, WALKER.r) || freeSpot(env, car.x, car.z, WALKER.r, 400)
}
