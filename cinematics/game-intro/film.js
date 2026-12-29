// Startup reel. The drive retains its original sound tail under the first transition.
import { cuts, END, THROUGH } from './film/edit.js'
export const DRIVE = 10.16
export default {
  duration: END,
  fps: 30,
  size: [1920, 1080],
  ship: 'public/films/game-intro.mp4',
  shots: { turn1: [0, 8.76], ...Object.fromEntries(cuts.map(s => [s.name, [s.start, s.end]])) },
  beats: [[0, 'Fade up'], [2.5, 'Past the camera'], [4, 'The slide'], [THROUGH, 'The sign alone'],
    ...cuts.map(s => [(s.start + s.end) / 2, s.label])],
  fade: t => Math.max(0, Math.min(1, t, (END - .4 - t) / .7)),
}
