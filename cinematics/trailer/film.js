// Play The Boys of Summer from sample zero, including the lead-in to the first hat.
const fps = 24
export const duration = 150
export const musicStart = 8.5
const beat = 0.67645
const downbeat = musicStart + 0.36
const onBeat = (count) => downbeat + count * beat
export const beatAt = (t) => (t - downbeat) / beat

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
  // Hi-hat over the model, paintings on the guitar, bridge on the bass entry.
  [0, 'diorama', 0.06, 0.28, 0.5, 0.72, 0.95],
  [10, 'moose'],
  [10.75, 'coffee'],
  [12, 'tractor'],
  [12.5, 'perch'],
  [14, 'buoy'],
  [15, 'tower'],
  [16, 'drift', 0.1, 0.38, 0.66, 0.94],
  [26, 'blockade', 0.1, 0.5, 0.95],
  [32, 'rush'],
  [40, 'carpark', 0.1, 0.5, 0.85],

  // Empty roads and water for the first verse. Let one Volvo carry the seasons.
  [48, 'station', 0.1, 0.84],
  [56, 'skerries', 0.2, 0.8],
  [64, 'inlet', 0.1, 0.8],
  [72, 'spring'],
  [74, 'summer'],
  [76, 'autumn'],
  [78, 'snowbound'],

  // First chorus opens out to the coast. Follow the interlude underwater.
  [80, 'radiogupi', 0.08, 0.26, 0.52, 0.88],
  [88, 'eagle', 0.2, 0.75],
  [96, 'convoy', 0.11, 0.42, 0.81],
  [104, 'skyfish', 0.12, 0.63, 0.9],
  [112, 'poolrooms', 0.12, 0.85],
  [120, 'reef', 0.08, 0.4, 0.7, 0.95],
  [128, 'city', 0.12, 0.65, 0.92],
  [136, 'cruise', 0.15, 0.85],

  // Four angles on the drive past Googol, then inside for the second verse.
  [144, 'googol', 0.12, 0.4, 0.65, 0.92],
  [160, 'cooling', 0.15, 0.85],
  [166, 'clip'],
  [168, 'pulse', 0.1, 0.55, 0.95],

  // Second chorus. The title holds through the last vocal phrase.
  [176, 'spiral', 0.15, 0.5, 0.85],
  [181, 'lampposts', 0.15, 0.6, 0.95],
  [188, 'nightrun', 0.12, 0.25, 0.48, 0.62, 0.9],
  [198, 'aurora', 0.14, 0.52, 0.88],
  [202, 'title'],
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
