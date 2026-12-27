// Local song and distribution settings for time-lapse.
import { sequence } from '../arkivet-lib/cut.js'
import { duration, cuts } from './plan.js'

export default {
  ...sequence('time-lapse', 'Music/Ace of Base - Happy Nation (U.S. version)/07. Ace of Base - Happy Nation.flac', duration, cuts),
}
