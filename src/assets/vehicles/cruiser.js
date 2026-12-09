// The fifties cruiser: body, roof and the rest, its paint jobs, lamps and amber corners (drawn instanced).
import { part, merge, box, cyl } from '../../world/kit.js'
import { GLASS, CHROME, wheels, lamps } from './parts.js'

// Kreppelby's night cruise: long, low American cars from the fifties, two-tone, fins, chrome and whitewalls. Drawn
// instanced (vehicles.cruise), so the paint is in three geometries: body and roof (white, tinted per car) and the rest
const WHITEWALL = 0xe8e6e0, W = 0xffffff
const cruiserBody = merge([
  part(box(5.4, .7, 2.05), W, { y: .62 }),
  part(box(1.6, .32, 2.02), W, { x: 1.95, y: 1.06 }), // the bonnet
  ...[1, -1].map(sd => part(box(1.3, .42, .12), W, { x: -2.15, y: 1.15, z: sd * .92, rz: -.28 })), // the fins
])
const cruiserRoof = merge([part(box(2.2, .66, 1.86), W, { x: -.45, y: 1.3 }), part(box(2.24, .1, 1.9), W, { x: -.45, y: 1.66 })])
const cruiserRest = merge([
  part(box(2.26, .42, 1.88), GLASS, { x: -.45, y: 1.24 }),
  ...[1, -1].map(sd => part(box(4.4, .1, .04), CHROME, { x: 0, y: .78, z: sd * 1.04 })), // a chrome strip down each side
  part(box(.22, .26, 2.16), CHROME, { x: 2.76, y: .42 }), part(box(.22, .26, 2.16), CHROME, { x: -2.76, y: .42 }),
  part(box(.06, .3, 1.3), 0x9aa0a4, { x: 2.72, y: .8 }), // the grille
  ...wheels([1.65, -1.6], .9, .4, .32),
  ...[1.65, -1.6].flatMap(x => [1, -1].map(sd => part(cyl(.26, .26, .04, 12).rotateX(Math.PI / 2), WHITEWALL, { x, y: .4, z: sd * 1.07 }))),
])
const CRUISER_PAINT = [[0xc8312a, 0xf4f4f2], [0x6cc0cc, 0xf4f4f2], [0xe8a8c4, 0xf4f4f2], [0x1d1f21, 0xc8312a], [0xf2d14a, 0x1d1f21],
  [0x3a7a5a, 0xf4f4f2], [0xf4f4f2, 0x2f6fb3], [0x7a2f5a, 0xf4f4f2], [0x2f4f8a, 0x9fd3ea], [0xe07a2a, 0xf4f4f2]]
const cruiserLamps = lamps(2.72, -2.84, .72, .78)
// the amber flashers at the four corners (where the glow sprites go, too)
const AMBER_AT = [[2.68, .8, .9], [2.68, .8, -.9], [-2.8, .95, .9], [-2.8, .95, -.9]]
const cruiserAmber = merge(AMBER_AT.map(([x, y, z]) => part(box(.18, .2, .3), W, { x, y, z })))

export { W, cruiserBody, cruiserRoof, cruiserRest, CRUISER_PAINT, cruiserLamps, AMBER_AT, cruiserAmber }
