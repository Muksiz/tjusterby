// Distribution and inspection settings for the film in main.js.
// Goes with plan.js and main.js.
import { sequence } from '../arkivet-lib/cut.js'
import { duration, cuts, fade } from './plan.js'

export default {
  ...sequence('under-the-refinery', 'Music/John Carpenter - Lost Themes/07. John Carpenter - Wraith.flac', duration, cuts),
  models: ['robe', 'leader', 'book'],
  fade,
}
