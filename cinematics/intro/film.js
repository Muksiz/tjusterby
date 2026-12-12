import { T, FLASH_AT, FPS, fade } from './lib/timeline.js'

const shots = {
  road: [T.shotA, T.shotB],
  interior: [T.shotB, T.shotC],
  departure: [T.shotC, T.lapse],
  lapse: [T.lapse, T.end],
}

const beats = [
  [2, 'Dusk'], [6, 'Approach'], [T.shotB - 1 / FPS, 'Before cut'],
  [T.shotB, 'Cabin'], [T.phoneUp + 1.5, 'Game'], [T.appSwitch + .6, 'Playlist'],
  [T.tap, 'Play'], [T.floor + 1.3, 'Acceleration'], [T.phoneDown + .6, 'Clip'],
  [T.shotC - 1 / FPS, 'Before cut'], [T.shotC, 'Departure'], [FLASH_AT, 'Flash'],
  [T.tilt + 2, 'Tilt'], [T.titleIn + 2, 'Studio'], [T.lapse, 'Time-lapse'],
  [T.titleOut - 1, 'Trails'], [T.studioIn + 2, 'Title'], [T.end - 1.5, 'Fade'],
]

export default {
  duration: T.end, fps: FPS, shots, beats, fade, letterbox: .085,
  models: ['car', 'driver'], modelTime: T.tap,
}
