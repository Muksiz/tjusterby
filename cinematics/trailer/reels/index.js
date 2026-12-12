import { sceneFor } from '../art/weather.js'
import { first } from './first.js'
import { roads } from './roads.js'
import { ghosts } from './ghosts.js'
import { east } from './east.js'
import { room } from './rooms.js'
import { field } from './fields.js'
import { water } from './waters.js'
import { night } from './nights.js'
import { people } from './people.js'
import { deep } from './deep.js'
import { place } from './places.js'
import { googol } from './googol.js'
import { diorama } from './diorama.js'
export function sequence(cut) {
  const env = sceneFor(cut.id)
  for (const reel of [first, roads, ghosts, east, room, field, water, night, people, deep, place, diorama, googol]) {
    const animate = reel(env, cut.id)
    if (animate) {
      env.animate = animate
      return env
    }
  }
  throw Error('Missing sequence ' + cut.id)
}
