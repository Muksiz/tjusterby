// The Boys of Summer (4:51 master). Take the guitar build through the natural
// fade in one pass. The first attack is just after the audio in-point.
const fps = 24
export const duration = 150
export const musicStart = 13.5
export const songIn = 152.54
const beat = 0.6767
const downbeat = musicStart + 0.04
const onBeat = (count) => downbeat + count * beat
export const beatAt = (t) => (t - downbeat) / beat

// Two real-time pieces of the forest animation. Skip the long walk on
// the alarm, keeping the key pickup and the last footsteps at normal speed.
export const forestStart = 2.5
export const unlockAt = musicStart - 1
export const keysIn = 14.5
export const approachAt = 7
const approachIn = 46
export const forestTime = (elapsed) => elapsed < approachAt ? keysIn + elapsed : approachIn + elapsed - approachAt
const opening = [
  [0, 'presents'],
  [forestStart, 'awaken', 0.06, 0.25, 0.34, 0.49, 0.63, 0.65, 0.84, 0.99],
]

// [quarter notes, set, ...fractions to sample for review]
const score = [
  // The model comes alive. Accelerate through the drum fill into open water.
  [0, 'diorama', 0.06, 0.28, 0.5, 0.72, 0.95],
  [12, 'moose'],
  [13, 'coffee'],
  [14, 'tractor'],
  [14.5, 'perch'],
  [15, 'buoy'],
  [15.5, 'tower'],
  [16, 'inlet', 0.1, 0.8],
  [24, 'skyfish', 0.12, 0.63, 0.9],
  [32, 'poolrooms', 0.12, 0.85],
  [40, 'reef', 0.08, 0.4, 0.7, 0.95],

  // The road verse. Let one Volvo carry the change of seasons.
  [48, 'cruise', 0.15, 0.85],
  [56, 'carpark', 0.1, 0.5, 0.85],
  [64, 'blockade', 0.1, 0.5, 0.95],
  [68, 'rush'],
  [72, 'spring'],
  [74, 'summer'],
  [76, 'autumn'],
  [78, 'snowbound'],

  // First refrain. The convertible breaks out of winter, then Radio Gupi.
  [80, 'drift', 0.1, 0.38, 0.66, 0.94],
  [88, 'radiogupi', 0.08, 0.26, 0.52, 0.88],
  [96, 'eagle', 0.2, 0.75],
  [104, 'convoy', 0.11, 0.42, 0.81],

  // Reprise. Four camera angles, one bar each, then inside Googol.
  [112, 'googol', 0.12, 0.4, 0.65, 0.92],
  [128, 'cooling', 0.15, 0.85],
  [134, 'clip'],
  [136, 'pulse', 0.1, 0.55, 0.95],

  // Guitar outro. Descend into night, then slow down with the record.
  [144, 'spiral', 0.15, 0.5, 0.85],
  [149, 'lampposts', 0.15, 0.6, 0.95],
  [156, 'nightrun', 0.12, 0.25, 0.48, 0.62, 0.9],
  [166, 'station', 0.1, 0.84],
  [172, 'skerries', 0.2, 0.8],
  [180, 'aurora', 0.14, 0.52, 0.88],
  [188, 'title'],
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
  if (id === 'title') return ease(t - start, 0, 0.9) * ease(end - t, 0, 1.65)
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
