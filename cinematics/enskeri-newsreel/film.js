// The newsreel about Enskeri and the arsenic of 1975, played when Lager 5's door slams shut (src/story/). SCRIPT.md tells it.
import { duration, cuts } from './plan.js'
const marks = [...Object.values(cuts), duration]
export default {
  duration,
  fps: 30,
  size: [1920, 1080],
  localSong: 'Music/Toto - In the Blink of an Eye - Greatest Hits 1977 - 2011/03. Toto - Africa.flac',
  ship: 'public/films/enskeri-newsreel.mp4',
  shots: Object.fromEntries(Object.keys(cuts).map((name, i) => [name, [marks[i], marks[i + 1]]])),
  beats: Object.keys(cuts).flatMap((name, i) => [0.3, 0.8].map(u => [marks[i] + u * (marks[i + 1] - marks[i]), name])),
}
