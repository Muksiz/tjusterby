// Which of the vehicles round the ear are heard, and how loud: the nearest and fastest few, each in a slot of its own as long as it
// is heard, so that a voice (audio/trafficsound.js) stays with its vehicle and passes by with it. No DOM, no three.js, no sound.
import { clamp } from './geo.js'

export const SLOTS = 6
// how far off one is heard at half its loudness (map units): on foot, and more for each unit the camera stands off what it looks at
const NEAR = 9, OUT = .16
// what is quieter than this is not heard; how much louder another must be to take a slot over
const FLOOR = .015, KEEP = 1.35
// sound's speed in map units (1.35 m each), for the pitch falling as one passes
const SOUND = 250
// how many moving ones round the ear, besides the nearest, make it busy there (a lone car passing is no traffic)
const BUSY = 1
// the kinds a mover may be: the long ones have a diesel
const HEAVY = 2.6

// how far round the ear to look for them
export const earReach = dist => Math.min(260, 110 + dist * .5)

export function createTrafficEar() {
  const slots = Array.from({ length: SLOTS }, () => ({ ref: null, gain: 0, pan: 0, v: 0, d: 0, heavy: 0, rate: 1 }))
  // list: [{ x, y, z, vx, vz, half, kind, ref }] (vehicles.js nearVehicles; copied, its boxes are used again); eye: where the ear is; rx, rz: its
  // right; dist: how far off the camera stands. Returns the slots; one with ref null is silent. hear.busy: how much traffic there is round
  // the ear then, 0 (one vehicle, or none) to 1
  return function hear(list, eye, rx, rz, dist = 0) {
    const half = NEAR + OUT * dist, wide = earReach(dist) / 2, heard = []
    let all = 0, top = 0
    for (const o of list) {
      const dx = o.x - eye.x, dy = o.y - eye.y, dz = o.z - eye.z, d = Math.hypot(dx, dy, dz), v = Math.hypot(o.vx, o.vz)
      // (parked: the player's own cars, the fleets in their yards; a car waiting at a light idles)
      if (v < .3 && o.kind !== 'car') continue
      // (one that is parked is no traffic; one in a queue is)
      if (v >= .3 || o.kind === 'car') { const w = 1 / (1 + (d / wide) ** 2); all += w; top = Math.max(top, w) }
      const heavy = o.half > HEAVY ? 1 : 0
      const loud = (.16 + .84 * clamp(v / 16, 0, 1)) * (heavy ? 1.35 : 1) / (1 + (d / half) ** 2)
      if (loud < FLOOR) continue
      heard.push({ ref: o.ref, loud, dx, dz, d, v, heavy, away: d > .5 ? (dx * o.vx + dz * o.vz) / d : 0 })
    }
    hear.busy = clamp((all - top) / BUSY, 0, 1)
    for (const h of heard) h.rank = h.loud * (slots.some(s => s.ref === h.ref) ? KEEP : 1)
    heard.sort((a, b) => b.rank - a.rank); heard.length = Math.min(heard.length, SLOTS)
    for (const s of slots) if (s.ref && !heard.some(h => h.ref === s.ref)) { s.ref = null; s.gain = 0 }
    for (const h of heard) {
      const s = slots.find(q => q.ref === h.ref) ?? slots.find(q => !q.ref)
      s.ref = h.ref; s.gain = Math.min(1, h.loud); s.v = h.v; s.d = h.d; s.heavy = h.heavy
      // (soft right by it, so that one passing close goes over from side to side and does not jump)
      s.pan = clamp((h.dx * rx + h.dz * rz) / Math.max(h.d, 5), -1, 1) * .85
      s.rate = 1 - clamp(h.away / SOUND, -.25, .25)
    }
    return slots
  }
}
