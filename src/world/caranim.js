// Embodied first-person car entry and exit curves for the player's M5 saloon and GR Supra coupe on the map.
// Used by firstperson.js to replace the straight camera lerp on walk <-> cockpit transitions. No DOM, no three.js.
import { clamp, curveAt, easeInOut } from './geo.js'

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))

export const CAR_ENTRY_TIME = .85
export const CAR_EXIT_TIME = .85
// When the head crosses the doorway plane so firstperson.js can swap exterior <-> interior cleanly
export const CAR_SWAP_ENTRY = .38
export const CAR_SWAP_EXIT = .26

// Car-specific geometry in world units (matching CAR_SIZE = 0.9 and cockpit.js / supracabin.js):
// Supra has a noticeably lower coupe roofline, requiring a deeper duck, stronger inward roll, and deeper bucket-seat settle.
const SPECS = {
  m5: {
    doorFwd: -.25,
    doorLat: 1.24,
    duckDip: .16,
    exitDuck: .13,
    settleDip: .032,
    roll: .075,
    duckPitch: .20,
    exitPitch: .26,
    doorPeek: .22,
  },
  supra: {
    doorFwd: -.32,
    doorLat: 1.20,
    duckDip: .31,
    exitDuck: .25,
    settleDip: .045,
    roll: .115,
    duckPitch: .30,
    exitPitch: .34,
    doorPeek: .26,
  },
  avant: { doorFwd: -.24, doorLat: 1.18, duckDip: .2, exitDuck: .16, settleDip: .036, roll: .085, duckPitch: .23, exitPitch: .28, doorPeek: .23 },
  passat: { doorFwd: -.24, doorLat: 1.2, duckDip: .17, exitDuck: .14, settleDip: .034, roll: .078, duckPitch: .21, exitPitch: .27, doorPeek: .22 },
  s1000rr: { doorFwd: -.15, doorLat: .65, duckDip: 0, exitDuck: 0, settleDip: .04, roll: .09, duckPitch: .08, exitPitch: .14, doorPeek: .12 },
  // (Näste's van and truck: one climbs up into them; the bicycle: one leg over it)
  van: { doorFwd: .5, doorLat: 1.35, duckDip: .05, exitDuck: .08, settleDip: .05, roll: .05, duckPitch: .1, exitPitch: .2, doorPeek: .2 },
  truck: { doorFwd: 1.1, doorLat: 1.5, duckDip: 0, exitDuck: .05, settleDip: .06, roll: .05, duckPitch: .05, exitPitch: .25, doorPeek: .2 },
  bike: { doorFwd: -.1, doorLat: .5, duckDip: 0, exitDuck: 0, settleDip: .03, roll: .1, duckPitch: .1, exitPitch: .15, doorPeek: .1 },
}
const specOf = kind => SPECS[kind] ?? SPECS.m5

// Entry beats over 0..0.85 s:
// [t, stepK (walker -> door), inK (door -> seat), yK (from.y -> seat.y), duckK, settleK, pitchK, rollK, yawK]
const ENTRY = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
  [.20, .88, .02, .16, .35, 0, .42, .35, .24], // step up to the open driver's door
  [.38, 1, .28, .66, 1, 0, 1, .92, .56], // duck down under the roofline at the door opening
  [.54, 1, .76, .92, .42, .45, .58, 1, .84], // slide sideways into the bucket seat
  [.68, 1, .97, 1, 0, 1, .16, .28, .96], // drop into the bolster / suspension cushion settle
  [.85, 1, 1, 1, 0, 0, 0, 0, 1], // settled behind the steering wheel facing forward
]

// Exit beats over 0..0.85 s:
// [t, outK (seat -> door), standK (door -> exitSpot), yK (seat.y -> to.y), duckK, pitchK, rollK, yawK, peekK]
const EXIT = [
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
  [.18, .28, 0, .02, .52, .45, .55, .14, .65], // lean toward the open door
  [.36, .92, .16, .10, 1, 1, 1, .36, 1], // pivot out under the roofline (lowest clearance)
  [.54, 1, .78, .36, .32, .62, .42, .72, .45], // plant feet outside, still low from the sports seat
  [.70, 1, .96, .78, 0, .18, -.10, .92, .08], // haul upright with slight balance counter-roll
  [.85, 1, 1, 1, 0, 0, 0, 1, 0], // standing upright at full walker height
]

const _in = [0, 0, 0, 0, 0, 0, 0, 0, 0]
const _out = [0, 0, 0, 0, 0, 0, 0, 0, 0]

// Which side of the car (px, pz) lies on: -1 is the driver's left door, +1 is the passenger's right door
function doorSide(px, pz, car) {
  const rx = Math.sin(car.h), rz = Math.cos(car.h)
  return (px - car.x) * rx + (pz - car.z) * rz > .25 ? 1 : -1
}

// Walk -> cockpit embodied entry: t in [0, CAR_ENTRY_TIME], kind 'm5'|'supra',
// from: walker eye { x, y, z, yaw, pitch }, seat: target cockpit eye { x, y, z, yaw, pitch }, car: { x, y, z, h }.
export function carEntry(t, kind, from, seat, car, out = {}) {
  const tc = clamp(t, 0, CAR_ENTRY_TIME), s = specOf(kind), r = curveAt(ENTRY, tc, _in)
  const fx = Math.cos(car.h), fz = -Math.sin(car.h), rx = -fz, rz = fx
  const side = doorSide(from.x, from.z, car)
  const doorX = car.x + fx * s.doorFwd + rx * side * s.doorLat
  const doorZ = car.z + fz * s.doorFwd + rz * side * s.doorLat
  const ax = from.x + (doorX - from.x) * r[1]
  const az = from.z + (doorZ - from.z) * r[1]
  const turn = wrap(seat.yaw - from.yaw)
  out.x = ax + (seat.x - ax) * r[2]
  out.z = az + (seat.z - az) * r[2]
  out.y = from.y + (seat.y - from.y) * r[3] - s.duckDip * r[4] - s.settleDip * r[5]
  out.yaw = from.yaw + turn * r[8]
  out.pitch = from.pitch + (seat.pitch - from.pitch) * easeInOut(tc / CAR_ENTRY_TIME) - s.duckPitch * r[6]
  // Driver's left side (side = -1): rolling right (negative Z roll in YXZ) leans inward into the cabin
  out.roll = side * s.roll * r[7]
  out.inside = tc >= CAR_SWAP_ENTRY
  return out
}

// Cockpit -> walk embodied exit: t in [0, CAR_EXIT_TIME], kind 'm5'|'supra',
// seat: starting cockpit eye { x, y, z, yaw, pitch }, to: target walker eye { x, y, z, yaw, pitch }, car: { x, y, z, h }.
export function carExit(t, kind, seat, to, car, out = {}) {
  const tc = clamp(t, 0, CAR_EXIT_TIME), s = specOf(kind), r = curveAt(EXIT, tc, _out)
  const fx = Math.cos(car.h), fz = -Math.sin(car.h), rx = -fz, rz = fx
  const side = doorSide(to.x, to.z, car)
  const doorX = car.x + fx * s.doorFwd + rx * side * s.doorLat
  const doorZ = car.z + fz * s.doorFwd + rz * side * s.doorLat
  const ax = seat.x + (doorX - seat.x) * r[1]
  const az = seat.z + (doorZ - seat.z) * r[1]
  const turn = wrap(to.yaw - seat.yaw)
  out.x = ax + (to.x - ax) * r[2]
  out.z = az + (to.z - az) * r[2]
  out.y = seat.y + (to.y - seat.y) * r[3] - s.exitDuck * r[4]
  // Brief glance slightly toward the open door while pivoting out, then aligned to walker yaw
  out.yaw = seat.yaw + turn * r[7] - side * s.doorPeek * r[8]
  out.pitch = seat.pitch + (to.pitch - seat.pitch) * easeInOut(tc / CAR_EXIT_TIME) - s.exitPitch * r[5]
  // Driver's left side (side = -1): rolling left (positive Z roll in YXZ) leans outward through the doorway
  out.roll = -side * s.roll * r[6]
  out.inside = tc < CAR_SWAP_EXIT
  return out
}
