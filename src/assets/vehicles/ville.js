// Ville's car.
import { vehicle } from './parts.js'
import { addBeams } from './lights.js'
import { rest, front, rear } from './ville206.js'

// Ville's taxi: a silver French hatchback from the turn of the century (drawn in Tinkercad, ville206.js), always in its
// own colours, with no indicators (he doesn't use them)
front.computeBoundingBox()
const bb = front.boundingBox
export const ville = () => {
  const g = vehicle(rest, { front, rear }, true)
  addBeams(g, bb.max.x - .1, bb.max.z - .3, (bb.min.y + bb.max.y) / 2, true)
  return g
}
