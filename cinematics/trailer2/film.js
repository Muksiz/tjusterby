// Trailer 2: the four places one walks about in, a few scenes in each (README.md has the storyboard).
// Every place is announced by its mission's name on black.
const fps = 24
const list = [
  [0, 'presents'],
  [3.5, 'glaset', 0.03, 0.12, 0.33, 0.5, 0.7, 0.9],
  [10, 'familjen'],
  [11.75, 'ringen', 0.02, 0.2, 0.36, 0.5, 0.62, 0.8, 0.97],
  [23.75, 'kontrollrummet', 0.05, 0.3, 0.5, 0.65, 0.95],
  [30.25, 'aulan', 0.05, 0.3, 0.5, 0.7, 0.95],
  [37, 'simmaren'],
  [38.75, 'pelarsalen', 0.02, 0.2, 0.4, 0.6, 0.8, 0.97],
  [49.75, 'spegelytan', 0.05, 0.25, 0.45, 0.6, 0.7, 0.95],
  [57, 'strommen', 0.05, 0.3, 0.5, 0.7, 0.95],
  [63.75, 'kvar'],
  [65.5, 'stugan', 0.02, 0.2, 0.4, 0.6, 0.8, 0.97],
  [76.5, 'vinden', 0.05, 0.3, 0.5, 0.7, 0.95],
  [83.5, 'bryggan', 0.05, 0.4, 0.7, 0.95],
  [90, 'fraga'],
  [92, 'vantrummet', 0.05, 0.4, 0.6, 0.95],
  [98.5, 'minnet', 0.05, 0.35, 0.65, 0.95],
  [105.5, 'gemet', 0.02, 0.2, 0.4, 0.6, 0.8, 0.97],
  [118, 'hissen', 0.05, 0.3, 0.42, 0.52, 0.62, 0.72, 0.9],
  [126.75, 'title'],
]
export const duration = 131.5
export const CARDS = {
  presents: 'GUPI GAMES PRESENTS',
  familjen: 'VÄLKOMMEN TILL FAMILJEN',
  simmaren: 'SISTA SIMMAREN',
  kvar: 'DET SOM BLIR KVAR',
  fraga: 'FRÅGA MIG VAD SOM HELST',
  title: 'TJUSTERBY TYCOON',
}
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
// The cards leave a beat of black before the picture. The scenes cut in and fade out, but for the last: its screen goes off.
export const fade = (t) => {
  const { id, start, end } = at(t)
  if (id === 'title') return ease(t - start, 0.5, 1.2) * ease(end - t, 0, 1.2)
  if (CARDS[id]) return ease(t - start, 0, 0.3) * ease(end - t, 0.2, 0.6)
  return ease(t - start, 0, 0.35) * ease(end - t, 0, 0.5)
}

// Sköldvik's two flares take turns, and it is their breathing that holds the film together: they light the ring of helmets
// and are seen again across the strait from the cabin. Seconds into the shot, to how high each burns (0 to 1).
export function flares(s, change, dark = 0.9) {
  const draw = 1 + 0.12 * Math.sin(s * 2.1) + 0.06 * Math.sin(s * 5.3 + 1)
  const first = 1 - ease(s, change - 0.45, change)
  const flash = 0.55 * Math.exp(-Math.max(0, s - change - dark) * 1.8)
  const second = ease(s, change + dark, change + dark + 0.28) * (1 + flash)
  return [first * draw, second * draw]
}

export default {
  duration,
  fps,
  letterbox: 0.116,
  fade,
  shots: Object.fromEntries(cuts.map((c) => [c.id, [c.start, c.end]])),
  beats: cuts.flatMap((c) => c.samples.map((f) => [c.start + f * (c.end - c.start), c.id])),
}
