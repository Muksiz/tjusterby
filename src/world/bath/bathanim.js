// First-person embodied animations for Borgå simhall (bathworld.js, story/swim.js, story/swimworld.js):
// climbing out of a pool, launching into the Manetbadet water slide, stepping off the high pool ledge into the air,
// floating on one's back in Kupolen, and sitting down on or standing up from benches and loungers.
// No DOM, no three.js (tests/bathanim.test.js).
import { clamp, curveAt } from '../geo.js'
import { BATHER } from './bathplan.js'

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))

// ---------- Hauling yourself out of a pool (Kliv upp) ----------
// [seconds, horiz 0..1, vert 0..1, pitch offset, roll]
const CLIMB = [
  [0, 0, 0, 0, 0],
  [.22, .24, .36, -.22, .028], // arms push down on the wet tile curb: sharp lift, glance down at the edge
  [.48, .62, .58, -.26, -.055], // knee/foot plants on the deck: subtle lateral roll, forward lean
  [.74, .88, .84, -.11, -.02], // pushing upright off the deck
  [1, 1, 1, 0, 0], // full standing height at BATHER.eye
]
export const CLIMB_TIME = CLIMB.at(-1)[0]
const _climb = [0, 0, 0, 0, 0]

// from: { x, y, z, pitch } starting eye pose in the pool; to: { x, y, z } deck feet position (wayOut).
export function climbOut(t, from, to, side = 1, out = {}) {
  const r = curveAt(CLIMB, t, _climb), endY = to.y + BATHER.eye
  out.x = from.x + (to.x - from.x) * r[1]
  out.y = from.y + (endY - from.y) * r[2]
  out.z = from.z + (to.z - from.z) * r[1]
  out.pitch = (from.pitch ?? 0) + r[3]
  out.roll = side * r[4]
  return out
}

// ---------- Launching into the Manetbadet water slide ----------
// [seconds, horiz 0..1, vert 0..1, yaw share, pitch share, pitch offset, roll]
const SLIDE_LAUNCH = [
  [0, 0, 0, 0, 0, 0, 0],
  [.24, .38, .3, .45, .25, -.24, .055], // step/sit down onto the wet rim
  [.52, .82, .76, .9, .65, -.18, -.06], // swing feet into the tube (pitch down + roll)
  [.74, .95, .95, 1, .9, .1, -.015], // lean back and push off into the water stream
  [.9, 1, 1, 1, 1, 0, 0], // aligned at the chute mouth (s = 0)
]
export const SLIDE_LAUNCH_TIME = SLIDE_LAUNCH.at(-1)[0]
const _launch = [0, 0, 0, 0, 0, 0, 0]

// from: { x, y, z, yaw, pitch } standing eye pose; lip: { x, y, z, yaw, pitch } from slideAt(0).
export function slideLaunch(t, from, lip, out = {}) {
  const r = curveAt(SLIDE_LAUNCH, t, _launch)
  const turn = wrap(lip.yaw - from.yaw), toY = lip.y + .12, toPitch = lip.pitch * .8
  out.x = from.x + (lip.x - from.x) * r[1]
  out.y = from.y + (toY - from.y) * r[2]
  out.z = from.z + (lip.z - from.z) * r[1]
  out.yaw = from.yaw + turn * r[3]
  out.pitch = from.pitch + (toPitch - from.pitch) * r[4] + r[5]
  out.roll = r[6]
  return out
}

// ---------- Stepping off the high pool ledge into the air (Simma ut) ----------
// [seconds, forward share, eye height offset, pitch offset, roll]
const STEP_OFF = [
  [0, 0, 0, 0, 0],
  [.28, .28, .06, -.05, .025], // step/lean forward past the pool's rim
  [.64, .66, -.58, -.22, -.045], // brief stomach-drop dip as gravity seems to take hold
  [1.02, .91, -.4, -.06, -.015], // serene buoyant catch
  [1.4, 1, -.08, 0, 0], // gentle lift into full air-swimming control
]
export const STEP_OFF_TIME = STEP_OFF.at(-1)[0]
const _step = [0, 0, 0, 0, 0]

// from: { x, y, z, pitch } eye pose at the ledge; dir: { x, z, dist } horizontal step-out direction and distance.
export function stepOff(t, from, dir = { x: 1, z: 0, dist: 2.2 }, out = {}) {
  const r = curveAt(STEP_OFF, t, _step)
  const l = Math.hypot(dir.x, dir.z) || 1, d = (dir.dist ?? 2.2) * r[1]
  out.x = from.x + dir.x / l * d
  out.y = from.y + r[2]
  out.z = from.z + dir.z / l * d
  out.pitch = (from.pitch ?? 0) + r[3]
  out.roll = r[4]
  return out
}

// ---------- Floating back in Kupolen (Stjärnbilden) ----------
// [blend 0..1, eye height drop, upward pitch lift, sway share]
const BACK_FLOAT = [
  [0, 0, 0, 0],
  [.35, -.025, .14, .25],
  [.7, -.065, .36, .78],
  [1, -.085, .48, 1],
]
export const BACK_FLOAT_IN = 1.4
export const BACK_FLOAT_OUT = 1.0
const _float = [0, 0, 0, 0]

// Whether one lies back: in Kupolen's pool, too shallow to swim in (1.4 m), wherever the water holds one up, while one
// keeps still. me: the bather (bathplan.js); input: the keys
export const liesBack = (me, input) => me.pool?.id === 'kupol' && me.wade > 1 && !me.under && !me.dive && !input.f && !input.s && !input.jump && !input.crouch

// k: 0..1 posture blend (0 upright, 1 floating on back); clock: seconds for slow watery sway.
export function backFloat(k, clock = 0, out = {}) {
  const r = curveAt(BACK_FLOAT, clamp(k, 0, 1), _float)
  out.dy = r[1]
  out.pitch = r[2]
  out.roll = r[3] * (Math.sin(clock * .72) * .032 + Math.sin(clock * 1.18 + 1.3) * .014)
  out.bob = r[3] * Math.sin(clock * .95 + .5) * .014
  return out
}

// ---------- Sitting down & standing up (sauna benches, sofas, sun loungers) ----------
// [seconds, horiz 0..1, vert 0..1, yaw share, pitch share, weight dip, pitch offset, roll]
const SIT_DOWN = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [.24, .34, .22, .4, .28, -.02, -.07, .028], // pivot toward seat with slight downward glance
  [.6, .9, .94, .92, .86, -.05, -.035, -.022], // settle onto bench/lounger with subtle weight dip and roll
  [.8, 1, 1, 1, 1, 0, 0, 0], // settled at seat
]
export const SIT_DOWN_TIME = SIT_DOWN.at(-1)[0]
const _sit = [0, 0, 0, 0, 0, 0, 0, 0]

// from: { x, y, z, yaw, pitch } standing eye pose; to: { x, y, z, yaw, pitch } seat eye pose.
export function sitPose(t, from, to, side = 1, out = {}) {
  const r = curveAt(SIT_DOWN, t, _sit), turn = wrap(to.yaw - from.yaw)
  out.x = from.x + (to.x - from.x) * r[1]
  out.y = from.y + (to.y - from.y) * r[2] + r[5]
  out.z = from.z + (to.z - from.z) * r[1]
  out.yaw = from.yaw + turn * r[3]
  out.pitch = from.pitch + (to.pitch - from.pitch) * r[4] + r[6]
  out.roll = side * r[7]
  return out
}

// [seconds, horiz 0..1, vert 0..1, weight dip, pitch offset, roll]
const STAND_UP = [
  [0, 0, 0, 0, 0, 0],
  [.24, .28, .06, -.05, -.14, .032], // lean forward, glance slightly down
  [.55, .72, .56, -.02, -.18, -.025], // push up smoothly off the bench/lounger
  [.8, .94, .9, 0, -.06, -.008], // straightening up
  [.95, 1, 1, 0, 0, 0], // standing tall at saved
]
export const STAND_UP_TIME = STAND_UP.at(-1)[0]
const _stand = [0, 0, 0, 0, 0, 0]

// from: { x, y, z, yaw, pitch } seated eye pose; to: { x, y, z } standing eye position.
export function standPose(t, from, to, side = 1, out = {}) {
  const r = curveAt(STAND_UP, t, _stand)
  out.x = from.x + (to.x - from.x) * r[1]
  out.y = from.y + (to.y - from.y) * r[2] + r[3]
  out.z = from.z + (to.z - from.z) * r[1]
  out.yaw = from.yaw
  out.pitch = (from.pitch ?? 0) + r[4]
  out.roll = side * r[5]
  return out
}
