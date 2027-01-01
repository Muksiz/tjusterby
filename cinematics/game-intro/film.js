// Startup reel. The winter drive ends on the first music cue.
import { cuts, END, MUSIC } from './film/edit.js'
export default {
  duration: END,
  localSong: 'Music/Journey - Frontiers/01. Journey - Separate Ways (Worlds Apart).flac',
  fps: 30,
  size: [1920, 1080],
  ship: 'public/films/game-intro.mp4',
  shots: { turn1: [0, MUSIC], ...Object.fromEntries(cuts.map(s => [s.name, [s.start, s.end]])) },
  beats: [[0, 'Fade up'], [.9, 'Past the camera'], [2.4, 'The slide'], [5.8, 'The sign alone'],
    ...cuts.map(s => [(s.start + s.end) / 2, s.label])],
  // (no fade at the end: the last scene goes over into the game, src/story/intro.js)
  fade: t => Math.max(0, Math.min(1, t)),
}
