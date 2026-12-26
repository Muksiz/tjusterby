// Embodied first-person animations for the Googol data center's three surreal moments:
// 1. shaftRecover: compress-to-knees and steady stand after big falls down the central shaft (schakt).
// 2. vitaSeat: slow, heavy glide into and back from the old CRT computer in Vita rummet (floor -∞).
// 3. uncannyRise: familiar home-style bed rise in the memory-house (by, floor -3) with an eerie mid-rise stall and off-angle finish.
// Used by datacenterworld.js; coordinates match assets/datacenter/deep.js and dcrooms.js. No DOM, no three.js.
import { clamp, curveAt } from '../geo.js'
import { ROOMS } from './dcrooms.js'
import { WALK } from './dcwalk.js'

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))

// ---------- 1. Shaft fall recovery ----------
// Minimum fall height (m) that triggers a knees-compression recovery (normal jumps are < 1.2 m, desk drops ~1.5 m)
export const SHAFT_FALL_MIN = 3
export const shaftStrength = fall => fall > SHAFT_FALL_MIN ? clamp(.28 + (fall - SHAFT_FALL_MIN) / 28, .28, 1) : 0
export const shaftRecoverTime = (strength = 1) => .9 + .5 * clamp(strength, 0, 1)

// Normalized time u in [0, 1]: [u, dipK, pitchK, rollK, pace]
const SHAFT = [
  [0, 0, 0, 0, .15],
  [.14, 1, 1, .85, 0], // sharp compression down toward the knees, looking down
  [.34, .95, .90, 1, 0], // surreal beat paused on the grating/floor, unhurt
  [.58, .54, .40, -.22, .25], // pushing steadily up off the knees, slight counter-roll
  [.84, .10, .06, -.04, .78], // nearly upright, steadying
  [1, 0, 0, 0, 1], // full standing height
]
const _shaft = [0, 0, 0, 0, 0]

// Evaluates additive camera offsets { dy, pitch, roll, pace, done } at elapsed seconds t.
export function shaftRecover(t, strength = 1, out = {}) {
  const s = clamp(strength, 0, 1), dur = shaftRecoverTime(s), u = clamp(t / dur, 0, 1)
  const r = curveAt(SHAFT, u, _shaft), scale = .55 + .45 * s
  out.dy = -.82 * scale * r[1]
  out.pitch = -.44 * scale * r[2]
  out.roll = .095 * scale * r[3]
  out.pace = r[4]
  out.done = t >= dur
  return out
}

// ---------- 2. Slow, heavy computer glide in Vita rummet (floor -∞) ----------
export const VITA_GLIDE_TIME = 1.8
// Old CRT screen in deep.js vit() sits at (0, ROOMS.vit.y + 1.075, 5.112) facing +Z; chair is at (0, y, 5.85).
export const VITA_EYE = { x: 0, y: ROOMS.vit.y + 1.075, z: 5.692, yaw: 0, pitch: 0 }

// Heavy magnetic pull into the chair and straight before the glowing CRT screen:
// [k, posK, yK, sagK, rotK]
const VITA = [
  [0, 0, 0, 0, 0],
  [.25, .14, .18, .38, .12], // slow, heavy initial draw
  [.55, .54, .64, 1, .52], // settling heavily down onto the chair
  [.82, .88, .92, .45, .86], // leaning in close before the CRT
  [1, 1, 1, 0, 1],
]
const _vita = [0, 0, 0, 0, 0]

// k in [0, 1] from standing pose `from` ({ x, y, z, yaw, pitch }) to VITA_EYE.
export function vitaSeat(from, k, out = {}) {
  const kc = clamp(k, 0, 1), r = curveAt(VITA, kc, _vita)
  const turn = wrap(VITA_EYE.yaw - from.yaw)
  out.x = from.x + (VITA_EYE.x - from.x) * r[1]
  out.y = from.y + (VITA_EYE.y - from.y) * r[2] - .065 * r[3]
  out.z = from.z + (VITA_EYE.z - from.z) * r[1]
  out.yaw = from.yaw + turn * r[4]
  out.pitch = from.pitch + (VITA_EYE.pitch - from.pitch) * r[4]
  out.roll = 0
  return out
}

// ---------- 3. Uncanny rise in the memory-house (Tjusterby, ur minnet, floor -3) ----------
// In deep.js hemma(K, r, 26, -29): mattress covers x [22.1, 24.1], z [-32.25, -29.55], pillow at z = -31.9;
// the open room lies to the east (+x). Lying on the room's side of the mattress looking up at the flat white ceiling.
export const HEMMA_BED_EYE = { x: 23.5, y: ROOMS.by.y + .78, z: -31.9, yaw: Math.PI, pitch: .78 }
export const HEMMA_BESIDE_BED = { x: 24.65, z: -30.4 }
// Straight into the room (+x) would be -Math.PI / 2; the memory finishes angled noticeably off-axis.
export const HEMMA_NORMAL_FACE = -Math.PI / 2
export const HEMMA_WRONG_FACE = -Math.PI / 2 - .52

// Familiar home bedRise opening, followed by a quiet half-second uncanny freeze halfway sat up (0.85..1.35 s)
// with a tiny backward drift before swinging the legs out and standing up facing slightly the wrong way.
// [t, shareX, shareZ, height over floor, turnShare, pitch, roll]
const UNCANNY = [
  [0, 0, 0, .78, 0, 0, 0],
  [.35, .05, .12, .88, .08, -.05, .045], // head lifts off the pillow, rolling left toward the room
  [.85, .24, .54, 1.27, .44, -.19, .052], // sat up halfway...
  [1.12, .22, .52, 1.24, .40, -.17, .042], // ...uncanny freeze: drifts back a hair, holding still
  [1.35, .23, .53, 1.25, .42, -.18, .045], // still paused on the half-second beat
  [1.72, .62, .86, 1.20, .86, -.54, -.035], // resumes: legs swing over the edge, looking at the wood floor
  [2.02, .86, .96, 1.14, .98, -.40, -.012], // leaning forward, weight onto feet
  [2.45, 1, 1, WALK.eye, 1, -.03, 0], // upright beside the bed, facing slightly the wrong way
]
export const UNCANNY_RISE_TIME = UNCANNY.at(-1)[0]
const UNCANNY_FREE = .85
const _uncanny = [0, 0, 0, 0, 0, 0, 0]

// t: seconds since starting to rise; from: { yaw, pitch } when rising began.
export function uncannyRise(t, from, out = {}) {
  const tc = clamp(t, 0, UNCANNY_RISE_TIME), r = curveAt(UNCANNY, tc, _uncanny)
  const u = clamp(tc / UNCANNY_FREE, 0, 1), e = u * u * (3 - 2 * u)
  const turn = wrap(HEMMA_WRONG_FACE - from.yaw)
  out.x = HEMMA_BED_EYE.x + (HEMMA_BESIDE_BED.x - HEMMA_BED_EYE.x) * r[1]
  out.y = ROOMS.by.y + r[3]
  out.z = HEMMA_BED_EYE.z + (HEMMA_BESIDE_BED.z - HEMMA_BED_EYE.z) * r[2]
  out.yaw = from.yaw + turn * r[4]
  out.pitch = from.pitch * (1 - e) + r[5]
  out.roll = r[6]
  return out
}
