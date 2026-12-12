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
  [12.87, 'orbit', 0.2, 0.8],
  [16.94, 'earthworks', 0.15, 0.9],
  [21.0, 'bovine'],
  [22.7, 'tailback'],
  [25.41, 'homestead'],
  [30.84, 'lesson', 0.16, 0.5, 0.92],
  [36.26, 'sunflowers', 0.15, 0.85],
  [41.69, 'skyfish', 0.2, 0.75],
  [48.47, 'poolrooms', 0.12, 0.85],
  [53.89, 'drift', 0.1, 0.38, 0.66, 0.94],
  [64.74, 'eagle', 0.2, 0.75],
  [70.17, 'convoy'],
  [75.59, 'rush'],
  [81.02, 'sauna', 0.2, 0.85],
  [86.44, 'fridge', 0.25, 0.9],
  [91.87, 'tumble', 0.16, 0.5, 0.87],
  [100.01, 'garage', 0.07, 0.3, 0.5, 0.75, 0.96],
  [110.86, 'chamber', 0.15, 0.8],
  [114.93, 'seal', 0.14, 0.54],
  [119.0, 'feast', 0.15, 0.9],
  [123.07, 'maquette', 0.2, 0.9],
  [127.14, 'cumulus', 0.15, 0.85],
  [132.57, 'racks'],
  [137.99, 'clip'],
  [140.7, 'pulse', 0.1, 0.55, 0.95],
  [150.875, 'reef', 0.08, 0.4, 0.7, 0.95],
  [160.7, 'aquarium', 0.1, 0.5, 0.9],
  [166.48, 'spiral', 0.15, 0.85],
  [171.91, 'facade', 0.15, 0.85],
  [175.98, 'lampposts', 0.15, 0.6, 0.95],
  [181.41, 'broadcast'],
  [184.12, 'lastbus', 0.16, 0.9],
  [190.9, 'tape', 0.06, 0.35, 0.59, 0.78, 0.97],
  [200.4, 'kettle'],
  [205.83, 'cake', 0.3, 0.9],
  [209.9, 'elk', 0.3, 0.8],
  [216.68, 'doors', 0.15, 0.5, 0.9],
  [223.46, 'clocks', 0.1, 0.84],
  [228.89, 'tide', 0.3, 0.85],
  [235.67, 'semaphore', 0.15, 0.75],
  [241.1, 'skytrain', 0.15, 0.5, 0.9],
  [249.24, 'bales', 0.15, 0.85],
  [254.67, 'quay', 0.2, 0.7],
  [261.45, 'ballroom', 0.1, 0.5, 0.85],
  [269.59, 'skerries', 0.2, 0.8],
  [277.73, 'midnight', 0.08, 0.3, 0.6, 0.88],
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
export const years = [1994, 2003, 2019, 2026, 2033]
export const yearAt = (u) => years[Math.min(4, Math.floor(u * 5))]
export default {
  duration,
  fps: 24,
  letterbox: 0.116,
  fade,
  shots: Object.fromEntries(cuts.map((c) => [c.id, [c.start, c.end]])),
  beats: cuts.flatMap((c) => c.samples.map((f) => [c.start + f * (c.end - c.start), c.id])),
}
