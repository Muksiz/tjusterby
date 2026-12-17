// Measured quarter-note spacing of the local recording. Keep the audio
// sample-accurate and snap only the absolute picture cues to 24 fps.
const fps = 24
const beat = 0.6766
export const musicStart = 54
export const duration = 180
export const onBeat = (count) => musicStart + count * beat
export const beatAt = (t) => (t - musicStart) / beat

// The Boys of Summer, 4:51 recording. Each row gives the destination
// beat, the source time in seconds and the crossfade length in seconds.
export const passages = [
  [0, 0.325, 0],
  [48, 78.795, 0.09],
  [73, 141.715, 0.4],
  [137, 249.985, 0.22],
]

const opening = [
  [0, 'presents'],
  [4, 'awaken', 0.07, 0.16, 0.32, 0.35, 0.37, 0.46, 0.68, 0.88, 0.99],
]

// [beat from the first hi-hat, set, ...fractions to sample for review]
const score = [
  [0, 'diorama', 0.06, 0.28, 0.5, 0.72, 0.95],
  // Cut on the guitar attacks, then land on the bridge with the bass.
  [10, 'moose'],
  [10.75, 'coffee'],
  [12, 'tractor'],
  [12.5, 'perch'],
  [14, 'buoy'],
  [15, 'tower'],
  [16, 'drift', 0.1, 0.38, 0.66, 0.94],
  [26, 'blockade', 0.1, 0.5, 0.95],
  [32, 'carpark', 0.1, 0.5, 0.85],
  [40, 'eagle', 0.2, 0.75],
  [48, 'convoy', 0.11, 0.42, 0.81],
  [55, 'skyfish', 0.12, 0.63, 0.9],
  [64, 'poolrooms', 0.12, 0.85],
  [73, 'reef', 0.08, 0.4, 0.7, 0.95],
  [88, 'radiogupi', 0.08, 0.26, 0.52, 0.88],
  [96, 'cooling', 0.15, 0.85],
  [102, 'clip'],
  [104, 'pulse', 0.1, 0.55, 0.95],
  [112, 'googol', 0.12, 0.4, 0.65, 0.92],
  [124, 'spiral', 0.15, 0.5, 0.85],
  [130, 'lampposts', 0.15, 0.6, 0.95],
  [137, 'nightrun', 0.12, 0.25, 0.48, 0.62, 0.9],
  [147, 'station', 0.1, 0.84],
  [155, 'lift', 0.15, 0.66, 0.88],
  [167, 'aurora', 0.14, 0.52, 0.88],
  [179, 'title'],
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
