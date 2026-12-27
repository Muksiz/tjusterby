// Local song, inspectable models, and distribution settings for arkivet-8-under-raffinaderiet.
// Goes with plan.js and main.js.
import { sequence } from '../arkivet-lib/cut.js'
import { duration, cuts, fade } from './plan.js'

export default {
  ...sequence('arkivet-8', 'Music/Enigma - The Screen Behind the Mirror/05. Enigma - Modern Crusaders.flac', duration, cuts),
  models: ['robe', 'leader', 'book'],
  fade,
}
