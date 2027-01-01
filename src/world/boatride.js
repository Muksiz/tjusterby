// The boat the player comes out to the map with from the cabin on Emsalö (docs/story-mode.md): how it goes on the sea and the
// lakes, rocks and stops at the shore, and from where one gets in and out of it. What is seen of it, and the player in it, is
// firstperson.js's ('boat'). Headings are the cars' (walk.js: the bow points (cos h, -sin h)). No DOM, no three.js (tests/boatride.test.js).
import { CHASE, WALKER, freeSpot, inBounds } from './walk.js'

// top: u/s ahead (about 75 km/h) and astern; push, drag: how fast it gets there, and stops with the motor idling; turn: rad/s at
// speed; grip: how soon it goes where the bow points; reach: how far the shore may be for getting in and out
export const BOAT = { top: 15.5, astern: 3.2, push: 5.5, drag: .42, turn: 1.05, grip: 1.5, reach: 6.5, size: .82 }
// how the camera follows it, lower and further off than a car
export const BOAT_CHASE = { ...CHASE, back: 7.4, up: 2.7, look: 1.2, ahead: 3, turn: 2.6, clear: .8 }
// how high it rides, so that the swell never stands over its floor boards
const FLOAT = .13
// its hull as circles along it: [how far ahead of its middle, radius]
const HULL = [[1.75, .45], [.5, .8], [-.9, .8], [-1.9, .6]]

// { x, z, h, v: along the bow, side: to starboard, steer and gas -1..1 (eased), y: its waterline, pitch, roll, t, bumped: how hard it just hit }
export const createBoat = (x, z, h) => ({ x, z, h, v: 0, side: 0, steer: 0, gas: 0, y: 0, pitch: 0, roll: 0, t: 0, bumped: 0 })

// whether it floats free there (env: walk.js's)
export function afloat(x, z, h, env) {
  const c = Math.cos(h), s = Math.sin(h)
  for (const [u, r] of HULL) {
    const px = x + c * u, pz = z - s * u
    if (!env.water(px, pz) || !inBounds(env.bounds, px, pz) || env.solids.hit(px, pz, r)) return false
  }
  return true
}

// dt s on; input: { f, s } as on foot, both -1..1 (s: to the right)
export function boatStep(b, input, dt, env) {
  const k = (v, rate) => v * (1 - Math.exp(-rate * dt))
  b.t += dt; b.bumped = 0
  b.gas += k(input.f - b.gas, 4); b.steer += k(input.s - b.steer, 5)
  // (drag grows with the speed, so that it levels out at the top one)
  const top = b.gas >= 0 ? BOAT.top : BOAT.astern
  b.v += (b.gas * BOAT.push - BOAT.push * b.v * Math.abs(b.v) / (top * top) * Math.abs(b.gas)) * dt
  b.v -= k(b.v, BOAT.drag * (1 - Math.abs(b.gas)) + .02)
  const way = Math.max(-1, Math.min(1, b.v / 5)), turn = -b.steer * BOAT.turn * way * (1 - .35 * Math.min(1, Math.abs(b.v) / BOAT.top))
  // (the bow turns first, and the boat slides on outwards for a moment)
  const c0 = Math.cos(b.h), s0 = Math.sin(b.h), vx = c0 * b.v + s0 * b.side, vz = -s0 * b.v + c0 * b.side, h = b.h + turn * dt, c = Math.cos(h), s = Math.sin(h)
  b.v = vx * c - vz * s; b.side = vx * s + vz * c
  b.side -= k(b.side, BOAT.grip)
  const x = b.x + (c * b.v + s * b.side) * dt, z = b.z + (-s * b.v + c * b.side) * dt
  // (one that is not free where it lies, which should not be, may go anywhere)
  if (afloat(x, z, h, env) || !afloat(b.x, b.z, b.h, env)) { b.x = x; b.z = z; b.h = h } else {
    b.bumped = Math.hypot(b.v, b.side)
    // along the shore if it can, or back off it; and it still turns, if there is room
    const slid = afloat(x, b.z, b.h, env) ? 1 : afloat(b.x, z, b.h, env) ? 2 : 0
    if (slid === 1) b.x = x; else if (slid) b.z = z
    if (afloat(b.x, b.z, h, env)) b.h = h
    b.v *= slid ? 1 - Math.min(1, 4 * dt) : -.25; b.side *= slid ? .5 : -.25
  }
  const fast = Math.min(1, Math.abs(b.v) / BOAT.top), swell = .045 + .03 * fast
  const level = env.level(b.x, b.z)
  b.y = (Number.isFinite(level) ? level : 0) + Math.sin(b.t * 1.25) * swell + FLOAT + .08 * fast
  // the bow up as it gets going, and down flat again on the plane; leaning into the turn
  b.pitch += k(.16 * Math.max(0, b.gas) * (1 - fast * .7) + Math.sin(b.t * 1.7 + .6) * (.012 + .016 * fast) - b.pitch, 3)
  b.roll += k(b.steer * .2 * fast + Math.sin(b.t * 1.05) * .02 - b.roll, 4)
}

// where one steps ashore from it, or null: too far out; and whether one on foot at (x, z) is by it
export const landing = (b, env) => freeSpot(env, b.x, b.z, WALKER.r, BOAT.reach)
export const byBoat = (b, x, z) => Math.hypot(b.x - x, b.z - z) < BOAT.reach + .8
