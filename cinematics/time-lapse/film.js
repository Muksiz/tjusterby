// Local song and distribution settings for time-lapse.
import { sequence } from '../arkivet-lib/cut.js'
import { duration, cuts } from './plan.js'

export default {
  ...sequence('time-lapse', 'Music/Dire Straits - Love Over Gold/01. Dire Straits - Telegraph Road.flac', duration, cuts),
}
