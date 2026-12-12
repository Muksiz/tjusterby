// The Ogg stream contains 13,859,208 samples per channel after Opus pre-skip.
export const duration = 288.7335
export const beat = 2 / 2.9484
export const credits = ['Gupi Games Presents', 'Tjusterby Tycoon']
// Seconds from sample zero. Additional fractions mark actions to check on the sheets.
const list = [
  [0, 'presents'],
  [3, 'title'],
  [6, 'letters', 0.4, 0.9],
  [7.79, 'embers'],
  [10.5, 'lobster', 0.2, 0.8],
  [12.87, 'diorama', 0.06, 0.28, 0.5, 0.72, 0.95],
  [18.3, 'blockade', 0.1, 0.5, 0.95],
  [22.37, 'cutting', 0.06, 0.36, 0.6, 0.75, 0.95],
  [26.43, 'bovine'],
  [28.13, 'tailback'],
  [30.84, 'homestead', 0.2, 0.85],
  [36.26, 'sunflowers', 0.15, 0.85],
  [41.69, 'skyfish', 0.2, 0.75],
  [48.47, 'poolrooms', 0.12, 0.85],
  [53.89, 'drift', 0.1, 0.38, 0.66, 0.94],
  [64.74, 'eagle', 0.2, 0.75],
  [70.17, 'convoy'],
  [75.59, 'rush'],
  [81.02, 'sauna', 0.2, 0.85],
  [86.44, 'carpark', 0.15, 0.85],
  [91.87, 'tumble', 0.16, 0.5, 0.87],
  [100.01, 'garage', 0.07, 0.3, 0.5, 0.75, 0.96],
  [110.86, 'chamber', 0.1, 0.36, 0.6, 0.9],
  [117.64, 'seal', 0.14, 0.6, 0.92],
  [121.71, 'feast', 0.15, 0.9],
  [124.42, 'maquette', 0.2, 0.9],
  [127.14, 'cumulus', 0.15, 0.85],
  [132.57, 'racks'],
  [137.99, 'clip'],
  [140.7, 'pulse', 0.1, 0.55, 0.95],
  [150.875, 'reef', 0.08, 0.4, 0.7, 0.95],
  [160.7, 'city', 0.1, 0.5, 0.9],
  [166.48, 'spiral', 0.15, 0.85],
  [171.91, 'facade', 0.15, 0.85],
  [175.98, 'lampposts', 0.15, 0.6, 0.95],
  [181.41, 'broadcast'],
  [184.12, 'lastbus', 0.16, 0.9],
  [190.9, 'googol', 0.12, 0.4, 0.65, 0.92],
  [200.4, 'kettle'],
  [205.83, 'cake', 0.3, 0.9],
  [209.9, 'elk', 0.3, 0.8],
  [216.68, 'doors', 0.15, 0.5, 0.9],
  [223.46, 'station', 0.1, 0.84],
  [228.89, 'tide', 0.3, 0.85],
  [235.67, 'rink', 0.1, 0.85],
  [241.1, 'skytrain', 0.15, 0.5, 0.9],
  [249.24, 'bales', 0.15, 0.85],
  [254.67, 'quay', 0.2, 0.7],
  [261.45, 'ballroom', 0.1, 0.5, 0.85],
  [269.59, 'skerries', 0.2, 0.8],
  [277.73, 'midnight', 0.08, 0.3, 0.52, 0.68],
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
export const fade = (t) =>
  t < 6 ? ease(Math.min(t % 3, 3 - (t % 3)), 0, 0.65) : ease(t, 6, 6.21) * ease(t, duration, duration - 3.1)
export default {
  duration,
  fps: 24,
  letterbox: 0.116,
  fade,
  shots: Object.fromEntries(cuts.map((c) => [c.id, [c.start, c.end]])),
  beats: cuts.flatMap((c) => c.samples.map((f) => [c.start + f * (c.end - c.start), c.id])),
}
