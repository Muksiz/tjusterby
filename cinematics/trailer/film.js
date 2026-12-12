// Quarter notes measured against the Opus recording, with the first big accent at 14.23.
export const pulse = 60 / 88.45
const cuts = [
  [0, 'studio'],
  [3, 'title'],
  [6, 'village'],
  [11.52, 'grill'],
  [14.23, 'cow'],
  [16.94, 'queue'],
  [19.99, 'classroom'],
  [25.41, 'river'],
  [30.84, 'icecream'],
  [36.26, 'fishing'],
  [43.04, 'sauna'],
  [48.47, 'swim'],
  [53.89, 'bridge'],
  [60.67, 'refinery'],
  [66.1, 'garage'],
  [72.88, 'kitchen'],
  [78.3, 'servers'],
  [83.73, 'street'],
  [89.15, 'envelope'],
  [94.58, 'lobster'],
  [100.01, 'survey'],
  [105.43, 'station'],
  [110.86, 'train'],
  [116.28, 'meadow'],
  [121.71, 'sparklers'],
  [125.79, 'bonfire'],
]
const duration = 129.85
export const edit = cuts.map(([start, name], i) => ({ name, start, end: cuts[i + 1]?.[0] ?? duration }))
export const cards = { studio: 'Gupi Games Presents', title: 'Tjusterby Tycoon' }
export function fade(t) {
  const ramp = t < 6 ? Math.min(t % 3, 3 - (t % 3)) / 0.72 : Math.min((t - 6) / 0.42, (duration - t) / 1.2)
  const a = Math.max(0, Math.min(1, ramp))
  return a * a * (3 - 2 * a)
}
export default {
  duration,
  fps: 24,
  letterbox: 0.1,
  fade,
  shots: Object.fromEntries(edit.map(({ name, start, end }) => [name, [start, end]])),
  beats: edit.map(({ name, start, end }) => [(start + end) / 2, name]),
}
