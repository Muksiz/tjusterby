// Distribution and inspection settings for the effects-only film in main.js.
// Goes with plan.js and main.js.
import { sequence } from '../arkivet-lib/cut.js'
import { duration, cuts, fade } from './plan.js'

export default {
  ...sequence('under-the-refinery', null, duration, cuts),
  models: ['robe', 'leader', 'book'],
  fade,
}
