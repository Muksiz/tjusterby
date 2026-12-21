// The game's intro film (src/film/, intro.html) for the renderer: README.md here. Its length and shots follow
// src/film/route.js's (tests/film.test.js checks they still match).
export default {
  duration: 39.84,
  fps: 30,
  shots: { hindhar: [0, 5.04], kungsvagen: [5.04, 9.99], turn1: [9.99, 21.78], turn2: [21.78, 28.71], farm: [28.71, 39.84] },
  beats: [[0, 'Fade up, Hindhår'], [5.04, 'Kungsvägen'], [9.99, 'The sign'], [21.78, 'Storkärrsvägen'], [28.71, 'The farm'], [34.5, 'Seized']],
  fade: t => Math.min(1, t / 2.2),
}
