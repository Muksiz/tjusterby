// Cut list for the summer trailer at 24 fps, independent of any song.
// Each entry is [durationSeconds, id, ...samples] where samples mark fractions to check on the sheets.
const fps = 24
const flash = 8 / fps
export const beat = 60 / 94
export const credits = ['Gupi Games Presents', 'Tjusterby Tycoon']
const list = [
  [3.5, 'presents'],
  [5, 'title'],
  [54, 'awaken', 0.07, 0.16, 0.32, 0.45, 0.68, 0.88, 0.96],
  [36, 'nightdrive', 0.09, 0.28, 0.48, 0.68, 0.88],
  [2.5, 'letters', 0.4, 0.9],
  [1.5, 'embers'],
  [3.5, 'lobster', 0.2, 0.8],
  [5, 'diorama', 0.06, 0.28, 0.5, 0.72, 0.95],
  [1.25, 'homestead'],
  [flash, 'moose'],
  [flash, 'coffee'],
  [flash, 'rowboat'],
  [flash, 'icefishing'],
  [flash, 'tractor'],
  [flash, 'perch'],
  [flash, 'flashlift'],
  [flash, 'winter'],
  [flash, 'flashrack'],
  [flash, 'buoy'],
  [flash, 'tower'],
  [10, 'drift', 0.1, 0.38, 0.66, 0.94],
  [3.25, 'blockade', 0.1, 0.5, 0.95],
  [flash, 'flashfall'],
  [5, 'inlet', 0.15, 0.85],
  [7.5, 'skyfish', 0.2, 0.75],
  [7.5, 'poolrooms', 0.12, 0.85],
  [5, 'eagle', 0.2, 0.75],
  [5, 'convoy', 0.11, 0.42, 0.81],
  [5, 'rush'],
  [3.25, 'sauna', 0.2, 0.85],
  [flash, 'smokesauna'],
  [flash, 'postboxes'],
  [flash, 'cows'],
  [flash, 'bay'],
  [flash, 'bicycle'],
  [flash, 'redmoon'],
  [2.5, 'spring', 0.5],
  [2.5, 'summer', 0.5],
  [2.5, 'autumn', 0.5],
  [2.5, 'snowbound', 0.5],
  [5, 'carpark', 0.15, 0.85],
  [2.5, 'feast', 0.15, 0.9],
  [5, 'cooling', 0.15, 0.85],
  [2.5, 'clip'],
  [7.75, 'pulse', 0.1, 0.55, 0.95],
  [10, 'reef', 0.08, 0.4, 0.7, 0.95],
  [5, 'city', 0.1, 0.5, 0.9],
  [6.5, 'radiogupi', 0.15, 0.52, 0.88],
  [flash, 'riverhouses'],
  [flash, 'cathedral'],
  [flash, 'oldstreet'],
  [flash, 'oldbridge'],
  [flash, 'snowtown'],
  [flash, 'lakeisland'],
  [flash, 'haybarn'],
  [flash, 'kitchen'],
  [5, 'spiral', 0.15, 0.85],
  [5, 'lampposts', 0.15, 0.6, 0.95],
  [7.5, 'cruise', 0.15, 0.45, 0.65, 0.9],
  [10, 'snigel', 0.15, 0.52, 0.64, 0.85],
  [10, 'googol', 0.12, 0.4, 0.65, 0.92],
  [6.5, 'nightrun', 0.12, 0.48, 0.62, 0.9],
  [5, 'station', 0.1, 0.84],
  [6.5, 'fishladder', 0.15, 0.5, 0.88],
  [5, 'lift', 0.15, 0.85],
  [6.5, 'skerries', 0.2, 0.8],
  [7.5, 'aurora', 0.14, 0.52, 0.88],
  [15, 'shower', 0.1, 0.33, 0.55, 0.72, 0.85],
]
let frames = 0
export const cuts = list.map(([length, id, ...samples]) => {
  const start = frames / fps
  frames += Math.round(length * fps)
  return {
    id,
    start,
    end: frames / fps,
    samples: samples.length ? samples : [0.5],
  }
})
export const duration = frames / fps
export const drop = cuts.find((c) => c.id === 'drift').start
// Where each card ends.
export const cardEnds = [cuts[0].end, cuts[1].end]
export const at = (t) => cuts.findLast((c) => c.start <= t)
export const ease = (x, a = 0, b = 1) => {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
export const fade = (t) => {
  const end = cardEnds.find((e) => t < e)
  if (end === undefined) return ease(t, cardEnds[1], cardEnds[1] + 0.21) * ease(t, duration, duration - 3.1)
  const start = end === cardEnds[0] ? 0 : cardEnds[0]
  return ease(Math.min(t - start, end - t), 0, 0.65)
}
export default {
  duration,
  fps,
  letterbox: 0.116,
  fade,
  shots: Object.fromEntries(cuts.map((c) => [c.id, [c.start, c.end]])),
  beats: cuts.flatMap((c) => c.samples.map((f) => [c.start + f * (c.end - c.start), c.id])),
}
