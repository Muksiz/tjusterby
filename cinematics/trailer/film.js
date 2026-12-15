// Cut to Kavinsky's "Zenith": 94 BPM, first downbeat at 1.06 s, sections of eight bars. Picture runs
// independently of the optional recording.
export const duration = 276.8
export const beat = 60 / 94
const fps = 24
// Start of bar n of the song, on the nearest frame.
const bar = (n) => Math.round((1.06 + n * 4 * beat) * fps) / fps
export const drop = bar(10)
export const credits = ['Gupi Games Presents', 'Tjusterby Tycoon']
// Where each card ends.
export const cardEnds = [bar(1), bar(3)]
// Seconds from the first frame. Additional fractions mark actions to check on the sheets.
const list = [
  [0, 'presents'],
  [bar(1), 'title'],
  [bar(3), 'letters', 0.4, 0.9],
  [bar(4), 'embers'],
  [bar(4.5), 'flashprice'],
  [bar(4.625), 'lobster', 0.2, 0.8],
  [bar(6), 'diorama', 0.06, 0.28, 0.5, 0.72, 0.95],
  [bar(8), 'homestead'],
  [bar(8.5), 'moose'],
  [bar(8.625), 'coffee'],
  [bar(8.75), 'rowboat'],
  [bar(8.875), 'icefishing'],
  [bar(9), 'tractor'],
  [bar(9.125), 'flashcow'],
  [bar(9.25), 'perch'],
  [bar(9.375), 'flashlift'],
  [bar(9.5), 'winter'],
  [bar(9.625), 'flashrack'],
  [bar(9.75), 'buoy'],
  [bar(9.875), 'tower'],
  [bar(10), 'drift', 0.1, 0.38, 0.66, 0.94],
  [bar(14), 'blockade', 0.1, 0.5, 0.95],
  [bar(15.25), 'cutting', 0.06, 0.36, 0.6, 0.75, 0.95],
  [bar(16.75), 'bovine'],
  [bar(17.875), 'flashfall'],
  [bar(18), 'inlet', 0.15, 0.85],
  [bar(20), 'skyfish', 0.2, 0.75],
  [bar(23), 'poolrooms', 0.12, 0.85],
  [bar(26), 'eagle', 0.2, 0.75],
  [bar(28), 'convoy', 0.11, 0.42, 0.81],
  [bar(30), 'rush'],
  [bar(32), 'sauna', 0.2, 0.85],
  [bar(33.25), 'smokesauna'],
  [bar(33.375), 'postboxes'],
  [bar(33.5), 'cows'],
  [bar(33.625), 'bay'],
  [bar(33.75), 'bicycle'],
  [bar(33.875), 'redmoon'],
  [bar(34), 'spring', 0.5],
  [bar(35), 'summer', 0.5],
  [bar(36), 'autumn', 0.5],
  [bar(37), 'snowbound', 0.5],
  [bar(38), 'carpark', 0.15, 0.85],
  [bar(40), 'garage', 0.1, 0.4, 0.55, 0.68, 0.94],
  [bar(43), 'chamber', 0.1, 0.36, 0.6, 0.9],
  [bar(46), 'seal', 0.14, 0.6, 0.92],
  [bar(48), 'feast', 0.15, 0.9],
  [bar(49), 'maquette', 0.2, 0.9],
  [bar(51), 'cooling', 0.15, 0.85],
  [bar(53), 'racks'],
  [bar(55), 'clip'],
  [bar(56), 'pulse', 0.1, 0.55, 0.95],
  [bar(59), 'hold', 0.15, 0.85],
  [bar(60), 'reef', 0.08, 0.4, 0.7, 0.95],
  [bar(64), 'city', 0.1, 0.5, 0.9],
  [bar(66), 'riverhouses'],
  [bar(66.125), 'cathedral'],
  [bar(66.25), 'oldstreet'],
  [bar(66.375), 'oldbridge'],
  [bar(66.5), 'snowtown'],
  [bar(66.625), 'lakeisland'],
  [bar(66.75), 'haybarn'],
  [bar(66.875), 'kitchen'],
  [bar(67), 'spiral', 0.15, 0.85],
  [bar(69), 'lampposts', 0.15, 0.6, 0.95],
  [bar(71), 'cruise', 0.15, 0.45, 0.65, 0.9],
  [bar(74), 'snigel', 0.15, 0.52, 0.64, 0.85],
  [bar(78), 'googol', 0.12, 0.4, 0.65, 0.92],
  [bar(82), 'elk', 0.3, 0.8],
  [bar(83.5), 'station', 0.1, 0.84],
  [bar(85.5), 'tide', 0.3, 0.85],
  [bar(87.5), 'skytrain', 0.15, 0.5, 0.9],
  [bar(91.5), 'lift', 0.15, 0.85],
  [bar(93.5), 'quay', 0.2, 0.7],
  [bar(95.5), 'skerries', 0.2, 0.8],
  [bar(98), 'midnight', 0.3, 0.6, 0.9],
  [bar(102), 'shower', 0.1, 0.33, 0.55, 0.72, 0.85],
]
export const cuts = list.map(([start, id, ...samples], i) => ({
  id,
  start,
  end: list[i + 1]?.[0] ?? duration,
  samples: samples.length ? samples : [0.5],
}))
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
