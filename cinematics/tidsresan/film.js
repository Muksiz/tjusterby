// Local song and distribution settings for tidsresan.
import { sequence } from '../arkivet-lib/cut.js'
import { duration, cuts } from './plan.js'

export default {
  ...sequence(5, 'Music/Ace of Base - Happy Nation (U.S. version)/07. Ace of Base - Happy Nation.flac', duration, cuts),
  ship: 'public/films/tidsresan.mp4',
}
