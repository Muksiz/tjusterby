// 96 BPM gives exactly 15 frames per beat. Round absolute cues so pairs of
// eighth notes alternate 8/7 frames without pushing the next downbeat late.
const fps = 24
export const beat = 60 / 96
const opening = [
  [0, 'presents'],
  [4, 'awaken', 0.07, 0.16, 0.32, 0.45, 0.68, 0.88, 0.96],
]
export const musicStart = 58
export const duration = musicStart + 182

// [start beat from first piano note, set, ...fractions to sample for review]
const score = [
  [0, 'diorama', 0.06, 0.28, 0.5, 0.72, 0.95],
  // Snare, then descending toms. Land on the driver with the full band.
  [12, 'moose'],
  [13, 'coffee'],
  [13.5, 'tractor'],
  [14, 'perch'],
  [14.5, 'buoy'],
  [15, 'tower'],
  [16, 'drift', 0.1, 0.38, 0.66, 0.94],
  [28, 'blockade', 0.1, 0.5, 0.95],
  [33, 'flashfall'],
  [34, 'rush'],
  [40, 'carpark', 0.1, 0.85],
  [48, 'eagle', 0.2, 0.75],
  [56, 'convoy', 0.11, 0.42, 0.81],
  [64, 'inlet', 0.15, 0.85],
  [72, 'skyfish', 0.12, 0.63, 0.9],
  [84, 'poolrooms', 0.12, 0.85],
  // The mix loses its high end at the waterline. Resurface on the sax.
  [96, 'reef', 0.08, 0.4, 0.7, 0.95],
  [112, 'city', 0.1, 0.5, 0.9],
  [120, 'radiogupi', 0.08, 0.26, 0.52, 0.88],
  [130, 'sauna', 0.2, 0.85],
  [136, 'spring'],
  [138, 'summer'],
  [140, 'autumn'],
  [142, 'snowbound'],
  [144, 'cooling', 0.15, 0.85],
  [152, 'clip'],
  [156, 'pulse', 0.1, 0.55, 0.95],
  [168, 'feast'],
  // The opening fill returns just before the guitar solo.
  [172, 'riverhouses'],
  [173, 'oldstreet'],
  [173.5, 'oldbridge'],
  [174, 'snowtown'],
  [174.5, 'lakeisland'],
  [175, 'redmoon'],
  [176, 'googol', 0.12, 0.4, 0.65, 0.92],
  [192, 'spiral', 0.15, 0.85],
  [199, 'lampposts', 0.15, 0.6, 0.95],
  [206, 'snigel', 0.15, 0.52, 0.64, 0.85],
  [216, 'cruise', 0.15, 0.45, 0.65, 0.9],
  [224, 'nightrun', 0.12, 0.25, 0.48, 0.62, 0.9],
  [234, 'station', 0.1, 0.84],
  [244, 'lift', 0.15, 0.66, 0.88],
  // The last hit is on 252. Hold on the passenger until the piano returns.
  [256, 'skerries', 0.2, 0.8],
  [266, 'aurora', 0.14, 0.52, 0.88],
  [282, 'title'],
]
const list = [...opening, ...score.map(([count, ...shot]) => [musicStart + count * beat, ...shot])]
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
