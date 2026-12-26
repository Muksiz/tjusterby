// First-person embodied animations and physics for the cabin on Emsalö: the striped yard hammock between the pines
// (pendulum swing, lie down, side-aware rise) and the moored wooden boat beside the jetty (coupled roll/heave buoyancy,
// stepping down onto the floorboards and back up onto the jetty). Pure simulation with no DOM or three.js
// (tests/cabinanim.test.js); driven by cabinworld.js, geometry in assets/cabin/yard.js.
import { clamp, curveAt, smooth } from '../geo.js'
import { JETTY, WATER, YARD, groundAt } from './cabinplan.js'
import { WALKER } from './cabinwalk.js'

const shortestTurn = (to, from) => Math.atan2(Math.sin(to - from), Math.cos(to - from))

// ---------- the yard hammock (YARD.hangmatta) ----------
// Derived from the two pine trunks the hammock is tied between: local +X runs a -> b, local +Z points south-southeast
// into the yard, and local -Z points north-northwest towards the sea and Sköldvik.
const [HA, HB] = YARD.hangmatta
const H_YA = groundAt(HA[0], HA[1]), H_YB = groundAt(HB[0], HB[1])
const H_DX = HB[0] - HA[0], H_DZ = HB[1] - HA[1], H_LEN = Math.hypot(H_DX, H_DZ)
const H_X = (HA[0] + HB[0]) / 2, H_Z = (HA[1] + HB[1]) / 2, H_RY = Math.atan2(-H_DZ, H_DX)
const H_GROUND = groundAt(H_X, H_Z), H_PIVOT_Y = (H_YA + H_YB) / 2 + 1.35

export const CABIN_HAMMOCK = {
  a: HA, b: HB, x: H_X, z: H_Z, len: H_LEN, ry: H_RY,
  groundY: H_GROUND, pivotY: H_PIVOT_Y, ya: H_YA, yb: H_YB,
  // lying eye ~0.90 m above ground (~0.17 m above the cloth sag at mid-span)
  eyeDrop: .45, lieHeight: H_PIVOT_Y - H_GROUND - .45,
}
// Looking up into the autumn pines and birches towards the strait and Sköldvik's distant flares
export const CABIN_HAMMOCK_LIE_YAW = H_RY - .55
export const CABIN_HAMMOCK_LIE_PITCH = .78

const HAMMOCK_PHYS = { hang: 1.3, eye: CABIN_HAMMOCK.eyeDrop, lean: .42, shove: 1.4, shoveFor: .3, rest: 2 }

// The cloth's shape, u 0..1 along it and q -1..1 across (its middle to its edges): how far down and out from the line
// between the ties. Drawn by assets/cabin/yard.js; its slope between the pines is not in it.
export function hammockCloth(u, q, out = {}) {
  const sag = Math.sin(u * Math.PI)
  out.y = -sag * .62 + q * q * sag * .5; out.z = q * .5 * sag
  return out
}

export function createCabinHammockState() {
  // key: the way A/D is held (-1, 0, 1); to: swing direction; shove: seconds left of shove; rest: cooldown; pull: edge draw
  return { angle: 0, vel: 0, seated: false, pull: 0, key: 0, to: 1, shove: 0, rest: 0 }
}

// Damped pendulum around the tie axis. A/D shoves and leans along with the swing, never holding out to one side or
// tipping over. Positive angle swings the cloth towards local -Z. Reuses `out` (zero allocations per frame).
export function stepCabinHammock(hm, input, dt, clock = 0, yaw = null, out = { angle: 0, eye: { x: 0, y: 0, z: 0 } }) {
  const { x, z, ry, pivotY } = CABIN_HAMMOCK
  const stepDt = Math.min(dt, .05), g = 9.81 / HAMMOCK_PHYS.hang, key = hm.seated ? Math.sign(input?.s || 0) : 0
  if (key && key !== hm.key) {
    hm.to = yaw !== null && Math.sin(yaw - ry) < 0 ? -key : key
    if (hm.rest <= 0) { hm.shove = HAMMOCK_PHYS.shoveFor; hm.rest = HAMMOCK_PHYS.rest }
  }
  hm.key = key
  hm.rest = Math.max(0, hm.rest - stepDt)
  let accel
  if (hm.seated && hm.pull) {
    hm.shove = 0
    accel = -g * Math.sin(hm.angle - hm.pull) - 3.5 * hm.vel
  } else if (hm.seated) {
    accel = -g * Math.sin(hm.angle) - (.5 + 6 * hm.angle * hm.angle) * hm.vel
    if (key) accel += hm.to * HAMMOCK_PHYS.lean * clamp(hm.vel * hm.to / .12, 0, 1)
    if (hm.shove > 0) { accel += hm.to * HAMMOCK_PHYS.shove; hm.shove -= stepDt }
  } else {
    hm.shove = 0
    const breeze = clock ? Math.sin(clock * 1.1) * .024 : 0
    accel = -g * Math.sin(hm.angle - breeze) - 1.2 * hm.vel
  }
  hm.vel += accel * stepDt
  hm.angle += hm.vel * stepDt
  const outDist = Math.sin(hm.angle) * HAMMOCK_PHYS.eye
  out.angle = hm.angle
  out.eye.x = x - outDist * Math.sin(ry)
  out.eye.y = pivotY - Math.cos(hm.angle) * HAMMOCK_PHYS.eye
  out.eye.z = z - outDist * Math.cos(ry)
  return out
}

// Lie down into the yard hammock (~0.9 s): step beside the cloth, glance down, ease back and look up at the canopy.
// [seconds, xz blend 0..1, y blend 0..1, yaw blend 0..1, pitch blend 0..1, pitch dip, head roll]
const HAMMOCK_LIE = [
  [0, 0, 0, 0, 0, 0, 0],
  [.28, .44, .15, .24, .08, -.22, .035], // stepping beside the cloth, knees bending, brief downward glance
  [.56, .84, .6, .72, .52, -.06, -.025], // seated on the cloth, legs swinging in, leaning back
  [.9, 1, 1, 1, 1, 0, 0], // settled on one's back looking up at the autumn birches and sky
]
export const HAMMOCK_LIE_TIME = HAMMOCK_LIE.at(-1)[0]
const _hmLie = [0, 0, 0, 0, 0, 0, 0]

// Which side of the hammock a point (x, z) lies on: +1 local +Z (yard), -1 local -Z (sea)
export function hammockApproachSide(x, z) {
  const { x: hx, z: hz, ry } = CABIN_HAMMOCK
  return (x - hx) * Math.sin(ry) + (z - hz) * Math.cos(ry) >= 0 ? 1 : -1
}

// t: seconds since pressing E; side: approachSide (+1/-1); from: { x, y, z, yaw, pitch } standing eye; lying: stepCabinHammock eye
export function cabinHammockLie(hm, t, side, from, lying, out = {}) {
  const r = curveAt(HAMMOCK_LIE, t, _hmLie)
  const turn = shortestTurn(CABIN_HAMMOCK_LIE_YAW, from.yaw)
  hm.seated = true
  // (the near edge gives under one's weight, and the eyes come in over it)
  hm.pull = t < .5 ? side * .2 * Math.sin((t / .5) * Math.PI) : 0
  out.x = from.x + (lying.x - from.x) * r[1]
  out.y = from.y + (lying.y - from.y) * r[2]
  out.z = from.z + (lying.z - from.z) * r[1]
  out.yaw = from.yaw + turn * r[3]
  out.pitch = from.pitch + (CABIN_HAMMOCK_LIE_PITCH - from.pitch) * r[4] + r[5]
  out.roll = -side * r[6]
  out.tilt = smooth(.35, HAMMOCK_LIE_TIME, t)
  return out
}

// First-person rise out of the yard hammock (~2.1 s), cousin to home's hammockRise: sits up, the cloth's edge
// sinks as weight shifts to it on the side looked toward, swings legs out with a glance at the autumn grass,
// leans forward and stands upright on clear ground beside it.
// [seconds, dist out from centerline, height over ground, yaw blend 0..1, pitch target, head roll]
const HAMMOCK_RISE = [
  [0, 0, CABIN_HAMMOCK.lieHeight, 0, 0, 0],
  [.25, 0, CABIN_HAMMOCK.lieHeight + .05, 0, -.04, .02], // head lifts off the pillow
  [.75, .06, 1.25, .3, -.22, .05], // sat up in the cloth
  [1.2, .34, 1.28, .88, -.62, -.035], // legs over the edge, glance at the autumn grass
  [1.5, .64, 1.33, 1, -.5, -.01], // leaning forward, weight over the feet, the head still over the cloth's edge
  [2.1, .92, WALKER.eye, 1, -.03, 0], // standing upright beside the hammock
]
export const HAMMOCK_RISE_TIME = HAMMOCK_RISE.at(-1)[0]
const HM_FREE = .8, HM_EDGE = [.6, 1.65], HM_DRAWN = .3
const _hmRise = [0, 0, 0, 0, 0, 0], _hmProbe = { x: 0, y: 0, z: 0 }

export function besideCabinHammock(side, out = {}) {
  const { x, z, ry } = CABIN_HAMMOCK, d = side * HAMMOCK_RISE.at(-1)[1]
  out.x = x + Math.sin(ry) * d
  out.z = z + Math.cos(ry) * d
  out.y = groundAt(out.x, out.z)
  return out
}

// Side to rise on (+1 local +Z yard, -1 local -Z sea): whichever side the player looks toward, falling back to the
// opposite side if `env` reports an obstacle on the preferred ground.
export function cabinHammockSide(yaw, env = null) {
  const want = Math.cos(yaw - CABIN_HAMMOCK.ry) > 0 ? -1 : 1
  if (!env?.ground) return want
  const p = besideCabinHammock(want, _hmProbe)
  if (env.ground.hit(p.x, p.z, WALKER.r)) {
    const alt = besideCabinHammock(-want, _hmProbe)
    if (!env.ground.hit(alt.x, alt.z, WALKER.r)) return -want
  }
  return want
}

export function cabinHammockRise(hm, t, side, from, lying, out = {}) {
  const { x, z, ry } = CABIN_HAMMOCK, r = curveAt(HAMMOCK_RISE, t, _hmRise), e = smooth(0, HM_FREE, t), d = side * r[1]
  const tx = x + Math.sin(ry) * d, tz = z + Math.cos(ry) * d, gy = groundAt(tx, tz)
  const face = side < 0 ? ry : ry + Math.PI, turn = shortestTurn(face, from.yaw)
  hm.pull = t > HM_EDGE[0] && t < HM_EDGE[1] ? side * HM_DRAWN : 0
  if (t >= HM_EDGE[1]) hm.seated = false
  out.x = lying.x + (tx - lying.x) * e
  out.y = lying.y + (gy + r[2] - lying.y) * e
  out.z = lying.z + (tz - lying.z) * e
  out.yaw = from.yaw + turn * r[3]
  out.pitch = from.pitch * (1 - e) + r[4]
  out.roll = -side * r[5]
  out.tilt = 1 - e
  return out
}

// ---------- the moored wooden boat beside the jetty (YARD.bat) ----------
// Local boat frame: bow is -Z (towards the strait & Sköldvik), starboard +X (open sea), port -X (jetty side).
// Waterline pivot at (bat.x, WATER, bat.z); hull bottom sits at -0.16, floorboards at -0.036, middle thwart at +0.249.
const B_RY = YARD.bat.ry ?? .06
const B_THWART_Z = 4.6 * .08 // middle thwart along local Z (+0.368)
const B_SEAT_EYE_Y = -.16 + .62 * .66 + .78 // eye ~0.78 m above middle thwart -> +1.029 m over waterline

export const CABIN_BOAT = {
  x: YARD.bat.x, z: YARD.bat.z, ry: B_RY,
  thwartZ: B_THWART_Z, eyeY: B_SEAT_EYE_Y,
  // boarding spot on the jetty walkway directly opposite the middle thwart, clear of jetty posts
  jettyX: JETTY.x1 - .38, jettyZ: -37.4, jettyY: JETTY.y,
}
// Seated facing straight out over the bow and the strait toward Sköldvik
export const BOAT_FACE_YAW = B_RY
export const BOAT_SEAT_PITCH = -.04
// Stepping back onto the jetty faces inward (-X) onto the planks
export const BOAT_EXIT_YAW = Math.PI / 2

const BOAT_PHYS = {
  kRoll: 11.5, cRoll: 1.9, maxRoll: .28, leanTorque: 1.45,
  kHeave: 16, cHeave: 2.6, maxHeave: .22, seatedSink: -.055,
}

export function createBoatState() {
  return { roll: 0, rollVel: 0, heave: 0, heaveVel: 0, pitch: 0, seated: false }
}

// Coupled buoyancy/roll spring with gentle strait wave bobbing. A/D shifts weight gently when seated, damping back to
// soft wave motion when released. Positive roll dips port (-X, jetty side); negative roll dips starboard (+X).
export function stepBoat(bt, input, dt, clock = 0, yaw = null, out = { roll: 0, heave: 0, pitch: 0, eye: { x: 0, y: 0, z: 0 } }) {
  const { x, z, ry, thwartZ, eyeY } = CABIN_BOAT, P = BOAT_PHYS
  const stepDt = Math.min(dt, .05)
  const waveHeave = clock ? Math.sin(clock * 1.15) * .022 + Math.sin(clock * 1.9 + 1.3) * .011 : 0
  const waveRoll = clock ? Math.sin(clock * .85 + .6) * .024 + Math.sin(clock * 1.45) * .012 : 0
  const wavePitch = clock ? Math.sin(clock * .72 + 2.1) * .012 + Math.sin(clock * 1.3) * .006 : 0

  // D (+1) leans right relative to where you look: starboard (+X -> negative roll) when facing bow
  const shift = bt.seated ? clamp(input?.s || 0, -1, 1) * (yaw === null ? 1 : Math.cos(yaw - ry)) : 0
  const rollAccel = -P.kRoll * (bt.roll - waveRoll) - P.cRoll * bt.rollVel - shift * P.leanTorque
  const sink = bt.seated ? P.seatedSink : 0
  const heaveAccel = -P.kHeave * (bt.heave - (waveHeave + sink)) - P.cHeave * bt.heaveVel - Math.abs(bt.rollVel) * .035

  bt.rollVel += rollAccel * stepDt
  bt.roll = clamp(bt.roll + bt.rollVel * stepDt, -P.maxRoll, P.maxRoll)
  if (Math.abs(bt.roll) >= P.maxRoll - 1e-4) bt.rollVel *= -.2

  bt.heaveVel += heaveAccel * stepDt
  bt.heave = clamp(bt.heave + bt.heaveVel * stepDt, -P.maxHeave, P.maxHeave)
  bt.pitch = wavePitch + bt.heave * .08

  // Eye on the middle thwart rides the rocking and heaving hull
  const rx = -eyeY * Math.sin(bt.roll)
  const ry1 = eyeY * Math.cos(bt.roll) - thwartZ * Math.sin(bt.pitch)
  const rz1 = thwartZ * Math.cos(bt.pitch)
  const c = Math.cos(ry), s = Math.sin(ry)
  out.roll = bt.roll
  out.heave = bt.heave
  out.pitch = bt.pitch
  out.eye.x = x + rx * c + rz1 * s
  out.eye.y = WATER + bt.heave + ry1
  out.eye.z = z - rx * s + rz1 * c
  return out
}

export function besideCabinBoat(out = {}) {
  out.x = CABIN_BOAT.jettyX
  out.y = CABIN_BOAT.jettyY
  out.z = CABIN_BOAT.jettyZ
  return out
}

// Stepping from the jetty edge down onto the floorboards and sitting on the middle thwart (~1.2 s).
// [seconds, xz blend 0..1, y blend 0..1, yaw blend 0..1, pitch blend 0..1, pitch glance, y dip, head roll]
const BOAT_ENTER = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [.28, .28, .14, .18, .08, -.46, -.04, -.035], // stepping to jetty edge, knees bending, glancing down into hull
  [.62, .72, .56, .48, .28, -.32, .02, .055], // foot lands on port floorboards — hull dips & rolls port-down
  [.9, .92, .88, .82, .72, -.1, -.045, -.025], // settling onto middle thwart, turning toward the strait
  [1.2, 1, 1, 1, 1, 0, 0, 0], // seated on the middle thwart looking out toward Sköldvik
]
export const BOAT_ENTER_TIME = BOAT_ENTER.at(-1)[0]
const _boatEnter = [0, 0, 0, 0, 0, 0, 0, 0]

export function boatEnter(bt, t, prevT, from, boatPose, out = {}) {
  const r = curveAt(BOAT_ENTER, t, _boatEnter)
  const turn = shortestTurn(BOAT_FACE_YAW, from.yaw)
  // Coupled hull impulses: landing on port floorboards (~0.55 s) and sitting on thwart (~0.85 s)
  let sound = null
  if (prevT < .55 && t >= .55) { bt.rollVel += .58; bt.heaveVel -= .42; bt.seated = true; sound = 'step' }
  if (prevT < .85 && t >= .85) { bt.rollVel -= .24; bt.heaveVel -= .22 }
  if (t >= BOAT_ENTER_TIME) bt.seated = true
  out.x = from.x + (boatPose.eye.x - from.x) * r[1]
  out.y = from.y + (boatPose.eye.y - from.y) * r[2] + r[6]
  out.z = from.z + (boatPose.eye.z - from.z) * r[1]
  out.yaw = from.yaw + turn * r[3]
  out.pitch = from.pitch + (BOAT_SEAT_PITCH - from.pitch) * r[4] + r[5]
  out.roll = r[7]
  out.tilt = smooth(.5, BOAT_ENTER_TIME, t)
  out.sound = sound
  return out
}

// Stepping back up out of the rocking hull onto the jetty boards (~1.2 s).
// [seconds, xz blend 0..1, y blend 0..1, yaw blend 0..1, pitch target, head roll, y arc]
const BOAT_EXIT = [
  [0, 0, 0, 0, 0, 0, 0],
  [.3, .16, .38, .36, -.34, .045, .04], // standing up inside hull, shifting toward port side, glancing at jetty
  [.65, .64, .82, .84, -.38, -.035, .03], // pushing off floorboards and stepping up onto jetty edge
  [.95, .93, .97, .97, -.1, .01, -.02], // planting both feet on jetty planks and straightening up
  [1.2, 1, 1, 1, -.03, 0, 0], // standing upright on the jetty
]
export const BOAT_EXIT_TIME = BOAT_EXIT.at(-1)[0]
const _boatExit = [0, 0, 0, 0, 0, 0, 0], _boatTo = { x: 0, y: 0, z: 0 }

export function boatExit(bt, t, prevT, from, boatPose, out = {}) {
  const r = curveAt(BOAT_EXIT, t, _boatExit), e = smooth(0, .72, t)
  const to = besideCabinBoat(_boatTo), turn = shortestTurn(BOAT_EXIT_YAW, from.yaw)
  // Reaction impulses as you stand up inside the hull (~0.22 s) and push off onto the jetty (~0.60 s)
  let sound = null
  if (prevT < .22 && t >= .22) { bt.rollVel += .32; bt.heaveVel -= .28 }
  if (prevT < .6 && t >= .6) { bt.rollVel += .42; bt.heaveVel -= .32; bt.seated = false; sound = 'step' }
  if (t >= BOAT_EXIT_TIME) bt.seated = false
  out.x = boatPose.eye.x + (to.x - boatPose.eye.x) * r[1]
  out.y = boatPose.eye.y + (to.y + WALKER.eye - boatPose.eye.y) * r[2] + r[6]
  out.z = boatPose.eye.z + (to.z - boatPose.eye.z) * r[1]
  out.yaw = from.yaw + turn * r[3]
  out.pitch = from.pitch * (1 - e) + r[4]
  out.roll = r[5]
  out.tilt = 1 - e
  out.sound = sound
  return out
}

// ---------- nearby interactive spots in the cabin yard ----------
export const CABIN_PROMPTS = { exit: 'Kör hem', hammock: 'Hängmatta', boat: 'Kliv i båten' }

export function nearestCabinInteractable(x, z, y, { exit = true } = {}) {
  if (exit && Math.hypot(x - YARD.bil.x, z - YARD.bil.z) < 3.1) return 'exit'
  if (Math.hypot(x - CABIN_HAMMOCK.x, z - CABIN_HAMMOCK.z) < 2.3 && Math.abs(y - CABIN_HAMMOCK.groundY) < .8) return 'hammock'
  if (Math.abs(y - JETTY.y) < .4 && x >= JETTY.x0 - .15 && x <= JETTY.x1 + .15 && z >= -40.8 && z <= -34.8 && Math.hypot(x - CABIN_BOAT.x, z - CABIN_BOAT.z) < 3.2) return 'boat'
  return null
}
