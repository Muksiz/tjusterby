// Quarter notes measured against the Opus recording, with the first big accent at 14.23.
export const pulse = 60 / 88.45
const cuts = [
  [0, 'studio'],
  [6.42, 'village'],
  [11.52, 'grill'],
  [14.23, 'cow'],
  [16.94, 'queue'],
  [19.99, 'deal'],
  [22.7, 'stamp'],
  [25.41, 'pasture'],
  [30.84, 'river'],
  [36.26, 'boat'],
  [41.69, 'catch'],
  [44.4, 'pier'],
  [49.82, 'swim'],
  [53.89, 'bridge'],
  [59.32, 'friends'],
  [64.74, 'refinery'],
  [70.17, 'overtake'],
  [75.59, 'dusk'],
  [81.02, 'servers'],
  [86.44, 'chair'],
  [91.87, 'night'],
  [97.29, 'vote'],
  [100.01, 'contract'],
  [102.72, 'rails'],
  [108.15, 'express'],
  [113.57, 'wave'],
  [119.01, 'summer'],
  [124.44, 'title'],
]
const duration = 129.85
export const edit = cuts.map(([start, name], i) => ({ name, start, end: cuts[i + 1]?.[0] ?? duration }))
export default {
  duration,
  fps: 24,
  letterbox: 0.1,
  fade: (t) => Math.max(0, Math.min(1, t / 1.5, (duration - t) / 1.6)),
  shots: Object.fromEntries(edit.map(({ name, start, end }) => [name, [start, end]])),
  beats: edit.map(({ name, start, end }) => [(start + end) / 2, name]),
}
