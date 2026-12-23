// Trailer 2: the four places one walks about in, one scene in each so far (README.md has the storyboard and what is left).
// Every scene is announced by its mission's name on black.
const fps = 24
const list = [
  [0, 'presents'],
  [3.5, 'familjen'],
  [5.25, 'ringen', 0.02, 0.2, 0.36, 0.5, 0.62, 0.8, 0.97],
  [17.25, 'simmaren'],
  [19, 'pelarsalen', 0.02, 0.2, 0.4, 0.6, 0.8, 0.97],
  [30, 'kvar'],
  [31.75, 'stugan', 0.02, 0.2, 0.4, 0.6, 0.8, 0.97],
  [42.75, 'fraga'],
  [44.75, 'gemet', 0.02, 0.2, 0.4, 0.6, 0.8, 0.97],
  [57.25, 'title'],
]
export const duration = 62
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
