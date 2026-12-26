// First-person embodied camera transitions for Sköldvik's refinery: kneeling before the cult leader and rising
// afterward, climbing into the hanging oil drum and getting up from the sulphur heap, mounting/dismounting Näste's
// vans and bicycles, and mantling over a ladder top. Pure math with monotone cubic curves (../geo.js curveAt), zero
// per-frame allocations, no DOM or three.js (tests/oilanim.test.js). Used by oilworld.js, oilwalk.js and story/sideworld.js.
import { curveAt } from '../geo.js'

const shortTurn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from))
const EYE = 1.66

// ---------- 1. Cult kneel down & solemn rise ----------
// Deliberate two-knee drop onto the stone floor: step slightly forward, first knee drops (dip + roll one way),
// second knee settles (opposite roll + respectful head bow), then head lifts gently toward the hoods and abyss.
// [seconds, xy share, y share, turn/pitch share, temporary head bow (rad), roll (rad)]
const KNEEL_DOWN = [
  [0, 0, 0, 0, 0, 0],
  [.32, .36, .08, .26, -.04, .025],
  [.74, .74, .58, .66, -.14, .055],
  [1.12, .94, .96, .92, -.18, -.045],
  [1.38, 1, 1.03, 1, -.07, -.012],
  [1.6, 1, 1, 1, 0, 0],
]
export const KNEEL_DOWN_TIME = KNEEL_DOWN.at(-1)[0]
const _kneelDown = [0, 0, 0, 0, 0, 0]

// t: seconds since kneel began; from/to: { x, y, z, yaw, pitch }.
export function kneelDown(t, from, to, out = {}) {
  const r = curveAt(KNEEL_DOWN, t, _kneelDown)
  out.x = from.x + (to.x - from.x) * r[1]
  out.y = from.y + (to.y - from.y) * r[2]
  out.z = from.z + (to.z - from.z) * r[1]
  out.yaw = from.yaw + shortTurn(from.yaw, to.yaw) * r[3]
  out.pitch = from.pitch + (to.pitch - from.pitch) * r[3] + r[4]
  out.roll = r[5]
  return out
}

// Slow, solemn push back onto your feet: shift weight onto one knee/foot (subtle dip + roll), heave up, straighten.
// [seconds, xy share, y share, temporary pitch offset (rad), roll (rad)]
const KNEEL_UP = [
  [0, 0, 0, 0, 0],
  [.32, .22, -.04, -.08, .045],
  [.78, .62, .44, -.11, .055],
  [1.16, .88, .88, -.04, -.025],
  [1.5, 1, 1, 0, 0],
]
export const KNEEL_UP_TIME = KNEEL_UP.at(-1)[0]
const _kneelUp = [0, 0, 0, 0, 0]

// t: seconds since rising began; from/to: { x, y, z }.
export function kneelUp(t, from, to, out = {}) {
  const r = curveAt(KNEEL_UP, t, _kneelUp)
  out.x = from.x + (to.x - from.x) * r[1]
  out.y = from.y + (to.y - from.y) * r[2]
  out.z = from.z + (to.z - from.z) * r[1]
  out.dpitch = r[3]
  out.roll = r[4]
  return out
}

// ---------- 2. Oil-drum shortcut (Genvägen ner) ----------
// Step up and over the rim of the hanging half-drum, drop onto the cushion (rocking the drum), and settle in.
// [seconds, xy share, y share, rim step-up heave (m), turn/pitch share, pitch dip (rad), body roll (rad), drum sway blend]
const TUB_IN = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [.28, .36, 0, .16, .34, -.22, .065, 0],
  [.58, .8, .58, .04, .78, -.15, -.05, .35],
  [.82, .98, 1.07, 0, .96, -.05, .03, .85],
  [1.1, 1, 1, 0, 1, 0, 0, 1],
]
export const TUB_IN_TIME = TUB_IN.at(-1)[0]
const _tubIn = [0, 0, 0, 0, 0, 0, 0, 0]

// t: seconds since boarding began; from/seat: { x, y, z, yaw, pitch }.
export function tubClimbIn(t, from, seat, out = {}) {
  const r = curveAt(TUB_IN, t, _tubIn)
  out.x = from.x + (seat.x - from.x) * r[1]
  out.y = from.y + (seat.y - from.y) * r[2] + r[3]
  out.z = from.z + (seat.z - from.z) * r[1]
  out.yaw = from.yaw + shortTurn(from.yaw, seat.yaw) * r[4]
  out.pitch = from.pitch + (seat.pitch - from.pitch) * r[4] + r[5]
  out.roll = r[6]
  out.sway = r[7]
  return out
}

// Landing low and tumbled in the yellow sulphur heap, then pushing yourself up onto your feet as the dust clears.
// [seconds, xy/ground share, eye height above ground (m), pitch (rad), roll (rad)]
const HEAP_UP = [
  [0, 0, .58, -.46, .22],
  [.26, .14, .64, -.52, .18],
  [.62, .5, 1.04, -.34, -.07],
  [.98, .85, 1.48, -.11, .03],
  [1.3, 1, EYE, 0, 0],
]
export const HEAP_UP_TIME = HEAP_UP.at(-1)[0]
export const HEAP_START_PITCH = HEAP_UP[0][3]
const _heapUp = [0, 0, 0, 0, 0]

// t: seconds since landing; from/to: ground-level { x, y, z } (tumbled spot -> standing spot).
export function heapGetUp(t, from, to, out = {}) {
  const r = curveAt(HEAP_UP, t, _heapUp)
  out.x = from.x + (to.x - from.x) * r[1]
  out.y = from.y + (to.y - from.y) * r[1] + r[2]
  out.z = from.z + (to.z - from.z) * r[1]
  out.pitch = r[3]
  out.roll = r[4]
  return out
}

// ---------- 3. Näste van & bicycle mount / dismount ----------
// Van enter: step up into the high cab, slight duck under the doorframe, settle into the driver's seat with cab rock.
// [seconds, xy share, y share, heave/duck (m), turn/pitch share, pitch dip (rad), roll * side (rad)]
const VAN_IN = [
  [0, 0, 0, 0, 0, 0, 0],
  [.22, .34, .3, .11, .26, -.08, -.055],
  [.46, .78, .78, -.09, .72, -.1, .045],
  [.64, .98, 1, -.045, .96, -.03, -.035],
  [.8, 1, 1, 0, 1, 0, 0],
]
export const VAN_IN_TIME = VAN_IN.at(-1)[0]
const _vanIn = [0, 0, 0, 0, 0, 0, 0]

// side: -1 left (driver side) or +1 right. from/seat: { x, y, z, yaw, pitch }.
export function vanEnter(t, from, seat, side = -1, out = {}) {
  const r = curveAt(VAN_IN, t, _vanIn)
  out.x = from.x + (seat.x - from.x) * r[1]
  out.y = from.y + (seat.y - from.y) * r[2] + r[3]
  out.z = from.z + (seat.z - from.z) * r[1]
  out.yaw = from.yaw + shortTurn(from.yaw, seat.yaw) * r[4]
  out.pitch = from.pitch + (seat.pitch - from.pitch) * r[4] + r[5]
  out.roll = side * r[6] + 0
  return out
}

// Van exit: shift out through the doorframe and small hop down onto the asphalt with a landing dip.
// [seconds, xy share, y share, duck/landing dip (m), pitch dip (rad), roll * side (rad)]
const VAN_OUT = [
  [0, 0, 0, 0, 0, 0],
  [.22, .45, .25, -.07, -.1, .06],
  [.46, .92, .95, -.11, -.08, -.035],
  [.7, 1, 1, 0, 0, 0],
]
export const VAN_OUT_TIME = VAN_OUT.at(-1)[0]
const _vanOut = [0, 0, 0, 0, 0, 0]

// side: -1 left or +1 right. from/to: { x, y, z }.
export function vanExit(t, from, to, side = -1, out = {}) {
  const r = curveAt(VAN_OUT, t, _vanOut)
  out.x = from.x + (to.x - from.x) * r[1]
  out.y = from.y + (to.y - from.y) * r[2] + r[3]
  out.z = from.z + (to.z - from.z) * r[1]
  out.dpitch = r[4]
  out.roll = side * r[5] + 0
  return out
}

// Bicycle mount: crisp swing-a-leg-over tilt onto the saddle, settling the bars straight.
// [seconds, xy share, y share, hop/settle (m), turn/pitch share, pitch dip (rad), roll * side (rad)]
const BIKE_IN = [
  [0, 0, 0, 0, 0, 0, 0],
  [.2, .45, .3, .08, .45, -.1, -.11],
  [.42, .92, .95, -.045, .9, -.04, .04],
  [.6, 1, 1, 0, 1, 0, 0],
]
export const BIKE_IN_TIME = BIKE_IN.at(-1)[0]
const _bikeIn = [0, 0, 0, 0, 0, 0, 0]

export function bikeMount(t, from, seat, side = -1, out = {}) {
  const r = curveAt(BIKE_IN, t, _bikeIn)
  out.x = from.x + (seat.x - from.x) * r[1]
  out.y = from.y + (seat.y - from.y) * r[2] + r[3]
  out.z = from.z + (seat.z - from.z) * r[1]
  out.yaw = from.yaw + shortTurn(from.yaw, seat.yaw) * r[4]
  out.pitch = from.pitch + (seat.pitch - from.pitch) * r[4] + r[5]
  out.roll = side * r[6] + 0
  return out
}

// Bicycle dismount: quick tilt + leg back over saddle + step off onto the ground.
// [seconds, xy share, y share, clear/settle (m), pitch dip (rad), roll * side (rad)]
const BIKE_OUT = [
  [0, 0, 0, 0, 0, 0],
  [.18, .4, .25, .06, -.08, .1],
  [.38, .88, .92, -.055, -.04, -.03],
  [.55, 1, 1, 0, 0, 0],
]
export const BIKE_OUT_TIME = BIKE_OUT.at(-1)[0]
const _bikeOut = [0, 0, 0, 0, 0, 0]

export function bikeDismount(t, from, to, side = -1, out = {}) {
  const r = curveAt(BIKE_OUT, t, _bikeOut)
  out.x = from.x + (to.x - from.x) * r[1]
  out.y = from.y + (to.y - from.y) * r[2] + r[3]
  out.z = from.z + (to.z - from.z) * r[1]
  out.dpitch = r[4]
  out.roll = side * r[5] + 0
  return out
}

// ---------- 4. Refinery ladder roof mantle ----------
// Pull up over the parapet edge (brief upward heave + look down toward deck edge + lateral roll as one foot steps over).
// [seconds, vertical heave/settle (m), pitch offset (rad), roll * side (rad)]
const LADDER_TOP = [
  [0, 0, 0, 0],
  [.15, .09, -.09, .035],
  [.34, .03, -.11, -.055],
  [.46, -.025, -.03, .015],
  [.55, 0, 0, 0],
]
export const LADDER_TOP_TIME = LADDER_TOP.at(-1)[0]
const _ladderTop = [0, 0, 0, 0]

// side: +1 or -1 depending on leading foot. Returns additive offsets { dy, dpitch, roll }.
export function ladderMantle(t, side = 1, out = {}) {
  const r = curveAt(LADDER_TOP, t, _ladderTop)
  out.dy = r[1]
  out.dpitch = r[2]
  out.roll = side * r[3] + 0
  return out
}
