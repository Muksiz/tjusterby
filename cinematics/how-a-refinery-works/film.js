// How a refinery works, in a minute: the settings the shared tools read. What happens when is in plan.js.
import { cuts, duration } from './plan.js'

const marks = Object.entries(cuts)
export default {
  duration,
  fps: 30,
  size: [1920, 1080],
  ship: 'public/films/how-a-refinery-works.mp4',
  shots: Object.fromEntries(marks.map(([name, a], i) => [name, [a, marks[i + 1]?.[1] ?? duration]])),
  // (one picture every second and a half: the camera hardly ever stands still)
  beats: Array.from({ length: Math.floor(duration / 1.5) }, (_, i) => {
    const t = i * 1.5 + 0.75
    return [t, marks.findLast(([, a]) => t >= a)[0]]
  }),
}
