// Nya delen, from the first brick to the first drum.
import { film } from '../arkivet-lib/cut.js'
import { cuts, duration } from './plan.js'
export default film(
  2,
  'Music/Dire Straits - Love Over Gold/03. Dire Straits - Industrial Disease.flac',
  duration,
  cuts,
  Object.entries(cuts).flatMap(([name, a], i) => {
    const length = (Object.values(cuts)[i + 1] ?? duration) - a
    return (length > 5 ? [0.2, 0.52, 0.9] : [0.8]).map(p => [a + length * p, name])
  }),
)
