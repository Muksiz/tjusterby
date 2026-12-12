// Picture runs independently of the optional recording.
export const duration = 300.75
export const beat = 2 / 2.9484
export const credits = ['Gupi Games Presents', 'Tjusterby Tycoon']
// Seconds from the first frame. Additional fractions mark actions to check on the sheets.
const list = [
  [0, 'presents'],
  [3, 'title'],
  [6, 'letters', 0.4, 0.9],
  [7.79, 'embers'],
  [10.17, 'flashprice'],
  [10.5, 'lobster', 0.2, 0.8],
  [12.87, 'diorama', 0.06, 0.28, 0.5, 0.72, 0.95],
  [17.96, 'flashdrum'],
  [18.3, 'blockade', 0.1, 0.5, 0.95],
  [22.37, 'cutting', 0.06, 0.36, 0.6, 0.75, 0.95],
  [26.43, 'bovine'],
  [27.79, 'flashfall'],
  [28.13, 'tailback'],
  [30.84, 'homestead'],
  [31.25, 'tractor'],
  [31.583, 'flashcow'],
  [31.958, 'perch'],
  [32.292, 'flashlift'],
  [32.625, 'winter'],
  [32.958, 'flashrack'],
  [33.333, 'buoy'],
  [33.667, 'tower'],
  [34, 'drift', 0.1, 0.38, 0.66, 0.94],
  [44.85, 'inlet', 0.15, 0.85],
  [50.28, 'skyfish', 0.2, 0.75],
  [57.06, 'poolrooms', 0.12, 0.85],
  [62.48, 'counter', 0.15, 0.85],
  [65.19, 'eagle', 0.2, 0.75],
  [70.62, 'convoy', 0.11, 0.42, 0.81],
  [76.04, 'rush'],
  [81.47, 'sauna', 0.2, 0.85],
  [86.89, 'carpark', 0.15, 0.85],
  [92.32, 'tumble', 0.04, 0.16, 0.5, 0.87],
  [100.46, 'garage', 0.1, 0.4, 0.55, 0.68, 0.94],
  [111.31, 'chamber', 0.1, 0.36, 0.6, 0.9],
  [118.09, 'seal', 0.14, 0.6, 0.92],
  [122.16, 'feast', 0.15, 0.9],
  [124.87, 'maquette', 0.2, 0.9],
  [127.59, 'cooling', 0.15, 0.85],
  [133.02, 'racks'],
  [138.44, 'clip'],
  [141.15, 'pulse', 0.1, 0.55, 0.95],
  [151.33, 'hold', 0.15, 0.85],
  [154.04, 'reef', 0.08, 0.4, 0.7, 0.95],
  [163.87, 'city', 0.1, 0.5, 0.9],
  [169.65, 'spiral', 0.15, 0.85],
  [175.08, 'facade', 0.15, 0.85],
  [179.15, 'lampposts', 0.15, 0.6, 0.95],
  [184.58, 'laundry', 0.15, 0.85],
  [190.29, 'snigel', 0.15, 0.52, 0.64, 0.85],
  [200.07, 'googol', 0.12, 0.4, 0.65, 0.92],
  [209.57, 'kettle'],
  [215, 'cake', 0.3, 0.9],
  [219.07, 'elk', 0.3, 0.8],
  [225.85, 'doors', 0.15, 0.5, 0.9],
  [232.63, 'station', 0.1, 0.84],
  [238.06, 'tide', 0.3, 0.85],
  [244.84, 'rink', 0.1, 0.85],
  [250.27, 'skytrain', 0.15, 0.5, 0.9],
  [258.4, 'lift', 0.15, 0.85],
  [266.69, 'quay', 0.2, 0.7],
  [273.47, 'ballroom', 0.1, 0.5, 0.85],
  [281.61, 'skerries', 0.2, 0.8],
  [289.75, 'midnight', 0.08, 0.3, 0.52, 0.68],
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
