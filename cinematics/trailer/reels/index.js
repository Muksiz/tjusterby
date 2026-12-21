import { sceneFor } from '../art/weather.js'
import { insert } from '../art/gallery.js'
import { afterHours } from './afterHours.js'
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
import { seasons } from './seasons.js'
import { rareNight } from './rareNights.js'
import { night745 } from './night745.js'
import { hall } from './halls.js'
import { landmarks } from './landmarks.js'
import { dress } from '../dressing/index.js'
export function sequence(cut) {
  const flashes = {
    flashprice: 'counter',
    flashdrum: 'laundry',
    flashfall: 'spiral',
    homestead: 'homestead',
    flashcow: 'bovine',
    flashrack: 'pulse',
    flashlift: 'lift',
  }
  const source = flashes[cut.id]
  const env = sceneFor(source ?? cut.id)
  env.id = cut.id
  for (const reel of [
    insert,
    night745,
    hall,
    landmarks,
    seasons,
    rareNight,
    afterHours,
    first,
    roads,
    ghosts,
    east,
    room,
    field,
    water,
    night,
    people,
    deep,
    place,
    diorama,
    googol,
  ]) {
    const animate = reel(env, source ?? cut.id)
    if (animate) {
      dress(env, source ?? cut.id)
      env.scene.traverse((o) => {
        if (o.userData.wave) env.tick.push(o.userData.wave)
      })
      env.animate = source ? (cam, u, t, b) => animate(cam, 0.46 + 0.045 * u, t, b) : animate
      return env
    }
  }
  throw Error('Missing sequence ' + cut.id)
}
