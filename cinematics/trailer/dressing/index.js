// A second pass over every set: the props, ground cover and wildlife that make each place look lived in.
// A dresser gets the set's own world group and may add movers to the set's clock.
import { indoors } from './indoors.js'
import { land } from './land.js'
import { water } from './waters.js'

const dressers = { ...indoors, ...land, ...water }
export const dress = (env, id) => dressers[id]?.(env.world, env)
