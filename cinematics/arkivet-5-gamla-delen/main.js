// Gamla delen. Hold one view over the disused tank row and the woods throughout decay.js.
import { shoot } from '../arkivet-lib/reel.js'
import { years } from './decay.js'
import * as plan from './plan.js'
import config from './film.js'

export const init = size => shoot(size, config, plan, build, { shadows: true, env: true })

function build(stage) {
  const yard = stage()
  const age = years(yard)
  return ({ t, view }) => view(yard, [-43, 53, 62], [-11, 6, -19], 49, age(t))
}
