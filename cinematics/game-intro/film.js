// Startup reel. The drive retains its original sound tail under the first transition.
import { cuts, END, MUSIC } from './film/edit.js'
import { BLACK } from './film/route.js'
export const DRIVE = MUSIC + BLACK
export default {
  duration: END,
  localSong: 'Music/Journey - Frontiers/01. Journey - Separate Ways (Worlds Apart).flac',
  fps: 30,
  size: [1920, 1080],
  ship: 'public/films/game-intro.mp4',
  shots: { turn1: [0, MUSIC], ...Object.fromEntries(cuts.map(s => [s.name, [s.start, s.end]])) },
  beats: [[0, 'Fade up'], [2.5, 'Past the camera'], [4, 'The slide'], [7.4, 'The sign alone'],
    ...cuts.map(s => [(s.start + s.end) / 2, s.label])],
  fade: t => Math.max(0, Math.min(1, t, (END - .4 - t) / .7)),
}
