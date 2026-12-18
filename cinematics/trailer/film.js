// Play The Boys of Summer in three beat-locked passages for a tight 2:03 cut.
const fps = 24
export const duration = 123
export const musicStart = 8.5
const beat = 0.67645
const downbeat = musicStart + 0.36
export const onBeat = (count) => downbeat + count * beat
export const beatAt = (t) => (t - downbeat) / beat

// [filmTimeSec, songTimeSec, fadeSec] — skip 16 beats of the intro riff (16->32)
// and 24 beats of the post-chorus interlude (116->140) on exact harmonic boundaries.
export const passages = [
  [musicStart, 0, 0],
  [onBeat(16), 0.36 + 32 * beat, 0.06],
  [onBeat(100), 0.36 + 140 * beat, 0.08],
]

// Two real-time pieces of the forest animation. Skip the long walk at
// the pickup, keeping the key pickup and the last footsteps at normal speed.
export const forestStart = 2
export const unlockAt = musicStart - 1
export const keysIn = 16
export const approachAt = 3.5
const approachIn = 47
export const forestTime = (elapsed) => elapsed < approachAt ? keysIn + elapsed : approachIn + elapsed - approachAt
const opening = [
  [0, 'presents'],
  [forestStart, 'awaken', 0.06, 0.21, 0.34, 0.5, 0.52, 0.71, 0.84, 0.94],
]

// [quarter notes, set, ...fractions to sample for review]
const score = [
  // Hi-hat over the model, rapid painting flashes on eighth notes, bridge on the bass entry.
  [0, 'diorama', 0.06, 0.28, 0.5, 0.72, 0.95],
  [13.0, 'moose'],
  [13.5, 'coffee'],
  [14.0, 'tractor'],
  [14.5, 'perch'],
  [15.0, 'buoy'],
  [15.5, 'tower'],
  [16, 'drift', 0.1, 0.38, 0.66, 0.94],
  [22, 'blockade', 0.1, 0.5, 0.95],
  [27, 'carpark', 0.1, 0.5, 0.85],

  // Empty roads and water for the first verse. Let one Volvo carry the seasons.
  [32, 'station', 0.1, 0.84],
  [40, 'skerries', 0.2, 0.8],
  [48, 'inlet', 0.1, 0.8],
  [56, 'spring'],
  [58, 'summer'],
  [60, 'autumn'],
  [62, 'snowbound'],

  // First chorus opens out to the coast, leaping salmon at Strömsberg, then underwater.
  [64, 'radiogupi', 0.08, 0.26, 0.52, 0.88],
  [71, 'eagle', 0.2, 0.75],
  [77, 'convoy', 0.11, 0.42, 0.81],
  [83, 'sauna', 0.15, 0.5, 0.85],
  [88, 'poolrooms', 0.12, 0.85],
  [93, 'reef', 0.08, 0.4, 0.7, 0.95],
  [98, 'city', 0.12, 0.65, 0.92],

  // Second verse: raggare under the blood moon, drive past Googol, council chamber, brief clip, server aisle.
  [104, 'cruise', 0.15, 0.85],
  [110, 'googol', 0.12, 0.4, 0.65, 0.92],
  [122, 'chamber', 0.15, 0.55, 0.88],
  [128, 'clip'],
  [129, 'pulse', 0.1, 0.55, 0.95],

  // Second chorus. The title holds through the last vocal phrase.
  [136, 'spiral', 0.15, 0.5, 0.85],
  [141, 'lampposts', 0.15, 0.6, 0.95],
  [147, 'nightrun', 0.12, 0.25, 0.48, 0.62, 0.9],
  [157, 'aurora', 0.14, 0.52, 0.88],
  [162, 'title'],
]
const list = [...opening, ...score.map(([count, ...shot]) => [onBeat(count), ...shot])]
const snap = (seconds) => Math.round(seconds * fps) / fps
export const cuts = list.map(([start, id, ...samples], i) => ({
  id,
  start: snap(start),
  end: snap(list[i + 1]?.[0] ?? duration),
  samples: samples.length ? samples : [0.5],
}))
export const at = (t) => cuts.findLast((c) => c.start <= t)
export const ease = (x, a = 0, b = 1) => {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
export const fade = (t) => {
  const { id, start, end } = at(t)
  if (id === 'presents') return ease(Math.min(t - start, end - t), 0, 0.65)
  if (id === 'title') return ease(t - start, 0, 0.45) * ease(end - t, 0, 1.1)
  if (id === 'aurora') return ease(end - t, 0, 1.25)
  return 1
}
export default {
  duration,
  fps,
  letterbox: 0.116,
  fade,
  shots: Object.fromEntries(cuts.map((c) => [c.id, [c.start, c.end]])),
  beats: cuts.flatMap((c) => c.samples.map((f) => [c.start + f * (c.end - c.start), c.id])),
}
