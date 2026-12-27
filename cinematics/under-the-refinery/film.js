// Local song, inspectable models, and distribution settings for under-the-refinery.
// Goes with plan.js and main.js.
import { sequence } from '../arkivet-lib/cut.js'
import { duration, cuts, fade } from './plan.js'

export default {
  ...sequence('under-the-refinery', 'Music/Enigma - The Screen Behind the Mirror/05. Enigma - Modern Crusaders.flac', duration, cuts),
  models: ['robe', 'leader', 'book'],
  fade,
}
