// The game's intro first (intro.html: its first title card, then the 745's winter night, art/night745.js); the song comes in
// on the cut after the engine has died. The Boys of Summer plays uncut from its first note, so the picture follows the
// recording's own beats.
import { CARD_END, CARDS, DRIVE } from './art/night745.js'

const fps = 24
const snap = (seconds) => Math.round(seconds * fps) / fps
export const musicStart = snap(CARDS + DRIVE)
const beat = 0.67645
const downbeat = musicStart + 0.36
export const onBeat = (count) => downbeat + count * beat
export const beatAt = (t) => (t - downbeat) / beat

const opening = [
  [0, 'presents'],
  [CARDS, 'night745', 0.03, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 0.97],
]

// [quarter notes, set, ...fractions to sample for review]
const score = [
  // The model cuts in on the song's first note; then the game in oils, a flash on each eighth note, through the seasons.
  [0, 'diorama', 0.06, 0.28, 0.5, 0.72, 0.95],
  [13, 'greenm5'],
  [13.5, 'silage'],
  [14, 'bluesupra'],
  [14.5, 'skoldvik'],
  [15, 'pendolino'],
  [15.5, 'datacentre'],
  // From the paintings into the council chamber. Näste's candles go out as the bass comes in.
  [16, 'chamber', 0.15, 0.55, 0.88],
  [22, 'clip'],
  [23, 'styrelse', 0.08, 0.25, 0.45, 0.65, 0.85, 0.97],
  [32, 'drift', 0.1, 0.38, 0.66, 0.94],
  [37, 'blockade', 0.1, 0.5, 0.95],
  [41, 'carpark', 0.1, 0.5, 0.85],

  // Empty roads and water for the first verse. Let one Volvo carry the seasons.
  [45, 'station', 0.1, 0.84],
  [51, 'skerries', 0.2, 0.8],
  // A garden pool on a summer evening between the two waters, so the skerries and the inlet don't follow each other.
  [57, 'solbad', 0.05, 0.35, 0.65, 0.95],
  [63, 'spring'],
  [65, 'summer'],
  [67, 'autumn'],
  [69, 'snowbound'],

  // The coast, then the lorries on the first beat of the chorus, and Hammars under water.
  [71, 'radiogupi', 0.08, 0.26, 0.52, 0.88],
  [76, 'eagle', 0.1, 0.5, 0.9],
  [80, 'convoy', 0.11, 0.42, 0.81],
  [84, 'reef', 0.08, 0.4, 0.7, 0.95],

  // Borgå's swimming hall at night, then out to the inlet.
  [88, 'simhall', 0.04, 0.2, 0.4, 0.6, 0.8, 0.97],
  [95, 'inlet', 0.1, 0.8],

  // The drive-by cuts straight to the server aisle at the end of the chorus.
  [100, 'cruise', 0.15, 0.85],
  [104, 'googol', 0.12, 0.4, 0.65, 0.92],
  [112, 'pulse', 0.1, 0.55, 0.95],
  [115, 'spiral', 0.15, 0.5, 0.85],
  [118, 'aurora', 0.14, 0.52, 0.88],
  [123, 'title'],
]
const list = [...opening, ...score.map(([count, ...shot]) => [count ? onBeat(count) : musicStart, ...shot])]
export const duration = snap(onBeat(128))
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
  // (the card fades in and out over 0.65 s, src/intro/state.js titleFrame, and leaves a beat of black after it)
  if (id === 'presents') return ease(Math.min(t - start, CARD_END - t), 0, 0.65)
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
