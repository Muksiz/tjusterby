// The game's intro film (cinematics/game-intro/film/) for the renderer: README.md here. Its length follows
// cinematics/game-intro/film/route.js introShots and BLACK (tests/film.test.js checks they still match).
import { TITLE_TOTAL, titleFrame } from './film/titles.js'

// (the drive, its last BLACK seconds black; then the title cards)
export const DRIVE = 10.16
export default {
  duration: DRIVE + TITLE_TOTAL,
  fps: 30,
  size: [1920, 1080],
  // (the video the game plays)
  ship: 'public/films/game-intro.mp4',
  shots: { turn1: [0, 8.76], titles: [DRIVE, DRIVE + TITLE_TOTAL] },
  beats: [[0, 'Fade up'], [2.5, 'Past the camera'], [4, 'The slide'], [6.7, 'The sign alone'], [7.6, 'Fade down'], [8.8, 'Black'], [DRIVE + 1.8, 'Gupi Games Presents'], [DRIVE + 6, 'Tjusterby Tycoon']],
  fade: t => t > DRIVE ? titleFrame(t - DRIVE).opacity : Math.max(0, Math.min(1, t, (8.76 - t) / 1.2)),
}
