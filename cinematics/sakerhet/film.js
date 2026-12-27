// What the renderer needs to know (../render.js). The music is made in sound.js: there is no song to find.
import { sequence } from '../arkivet-lib/cut.js'
import { cuts, duration } from './plan.js'
export default { ...sequence(0, undefined, duration, cuts), ship: 'public/films/sakerhet.mp4' }
