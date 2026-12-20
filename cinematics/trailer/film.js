// The Boys of Summer plays uncut from its first note, so the picture follows the recording's own beats.
const fps = 24
export const duration = 116.375
export const musicStart = 8.5
const beat = 0.67645
const downbeat = musicStart + 0.36
export const onBeat = (count) => downbeat + count * beat
export const beatAt = (t) => (t - downbeat) / beat

// Two real-time pieces of the forest animation. Skip the long walk at
// the pickup, keeping the key pickup and the last footsteps at normal speed.
export const forestStart = 2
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
  // The model cuts in on the song's first note, mid-alarm; then rapid painting flashes on eighth notes.
  [0, 'diorama', 0.06, 0.28, 0.5, 0.72, 0.95],
  [13, 'moose'],
  [13.5, 'coffee'],
  [14, 'tractor'],
  [14.5, 'perch'],
  [15, 'buoy'],
  [15.5, 'tower'],
  // The rest of the guitar intro: Näste's board. Its candles go out as the bass comes in.
  [16, 'styrelse', 0.08, 0.25, 0.45, 0.65, 0.85, 0.97],
  [32, 'drift', 0.1, 0.38, 0.66, 0.94],
  [37, 'blockade', 0.1, 0.5, 0.95],
  [41, 'carpark', 0.1, 0.5, 0.85],

  // Empty roads and water for the first verse. Let one Volvo carry the seasons.
  [45, 'station', 0.1, 0.84],
  [51, 'skerries', 0.2, 0.8],
  [57, 'inlet', 0.1, 0.8],
  [63, 'spring'],
  [65, 'summer'],
  [67, 'autumn'],
  [69, 'snowbound'],

  // The coast, then the lorries on the first beat of the chorus, and Hammars under water.
  [71, 'radiogupi', 0.08, 0.26, 0.52, 0.88],
  [76, 'eagle', 0.1, 0.5, 0.9],
  [80, 'convoy', 0.11, 0.42, 0.81],
  [85, 'reef', 0.08, 0.4, 0.7, 0.95],

  // Borgå's swimming hall at night, then warm baths.
  [90, 'simhall', 0.04, 0.2, 0.4, 0.6, 0.8, 0.97],
  [101, 'solbad', 0.05, 0.35, 0.65, 0.95],
  [107, 'rotunda', 0.1, 0.9],

  // The instrumental break: raggare under the blood moon, Googol, council chamber, brief clip, server aisle.
  [111, 'cruise', 0.15, 0.85],
  [116, 'googol', 0.12, 0.4, 0.65, 0.92],
  [127, 'chamber', 0.15, 0.55, 0.88],
  [133, 'clip'],
  [134, 'pulse', 0.1, 0.55, 0.95],

  // Second verse.
  [139, 'spiral', 0.15, 0.5, 0.85],
  [144, 'aurora', 0.14, 0.52, 0.88],
  [151, 'title'],
]
const list = [...opening, ...score.map(([count, ...shot]) => [count ? onBeat(count) : musicStart, ...shot])]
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
