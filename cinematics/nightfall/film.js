// The film in which night falls, for the renderer: README.md here. Played by src/story/nightfall.js.
import { FILM, SHOTS, fadeAt } from './plan.js'

export default {
  duration: FILM,
  // (as the intro: cinematics/drive745/film.js)
  fps: 30,
  size: [1920, 1080],
  // (the video the game plays)
  ship: 'public/story/nightfall.mp4',
  shots: { car: [SHOTS.car, SHOTS.plant], plant: [SHOTS.plant, SHOTS.fox], fox: [SHOTS.fox, SHOTS.village], village: [SHOTS.village, SHOTS.back], back: [SHOTS.back, FILM] },
  beats: [[1, 'The car'], [5, 'Up'], [9, 'The refinery'], [14, 'Eagle S'], [21, 'Dusk'], [23.5, 'The fox'], [26.5, 'Lies down'], [30.5, 'Asleep'], [32, 'Tjusterby'], [38, 'The stars turn'], [43, 'Midnight'], [44.5, 'Down'], [46.7, 'The car by night']],
  fade: fadeAt,
}
