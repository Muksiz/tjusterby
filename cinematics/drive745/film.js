// The game's intro film (src/film/, intro.html) for the renderer: README.md here. Its length follows
// src/film/route.js introShots and BLACK (tests/film.test.js checks they still match).
export default {
  duration: 10.16,
  fps: 30,
  shots: { turn1: [0, 8.76] },
  beats: [[0, 'Fade up'], [2.5, 'Past the camera'], [4, 'The slide'], [6.7, 'The sign alone'], [7.6, 'Fade down'], [8.8, 'Black']],
  fade: t => Math.max(0, Math.min(1, t, (8.76 - t) / 1.2)),
}
