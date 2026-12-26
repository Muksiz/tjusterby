// Nattvakten is the first archive reel photographed in three dimensions.
import { film } from '../arkivet-lib/cut.js'
import { cuts, duration } from './plan.js'
export default film(
  3,
  'Music/John Carpenter - Lost Themes/01. John Carpenter - Vortex.flac',
  duration,
  cuts,
  Object.entries(cuts).flatMap(([name, a], i) => {
    const length = (Object.values(cuts)[i + 1] ?? duration) - a
    return (length > 3 ? [0.1, 0.48, 0.86] : [0.5]).map(p => [a + length * p, name])
  }),
)
