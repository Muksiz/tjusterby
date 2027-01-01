// A pool of scenes for trailer 2 (README.md): each stands on its own, with no song, no order and no motif between them. The film
// plays them one after another so that the review commands work. To cut one in elsewhere, take its set from main.js.
// Each row: shot, seconds, what it shows, and samples within one frame's exposure for shots that move fast (main.js).
const list = [
  // the road here, from the git history
  ['vagen', 12, 'The road from the first map to today', 4],
  ['staden', 8, 'A tower for each day, a window for each commit'],
  ['kartan', 8, 'The real map draws itself'],
]
let at = 0
export const cuts = list.map(([name, seconds, label, blur = 1]) => ({ name, label, blur, start: at, end: at += seconds }))
export const shotAt = t => cuts.find(c => t < c.end) ?? cuts.at(-1)

export default {
  duration: at,
  fps: 30,
  size: [1920, 1080],
  shots: Object.fromEntries(cuts.map(c => [c.name, [c.start, c.end]])),
  beats: cuts.flatMap(c => [.06, .35, .65, .94].map(k => [c.start + k * (c.end - c.start), c.label])),
}
