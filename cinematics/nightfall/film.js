// Shared capture and storyboard settings for the first mission teaser.
import { FILM, shots, fadeAt } from './plan.js'

export default {
  duration: FILM, fps: 30, size: [1920, 1080],
  ship: 'public/story/nightfall.mp4', localSong: 'Dropbox/Musik/zenith.flac',
  shots, fade: fadeAt,
  beats: Object.entries(shots).map(([name, [a, b]]) => [(a + b) / 2, name]),
}
