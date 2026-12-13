// The road car's geometry and lamps (drawn instanced, background traffic).
import { part, merge, box } from '../../world/kit.js'
import { wheels, lamps } from './parts.js'

// the cars on the roads, also parked at Kungsporten (towns.js)
export const carGeo = merge([
  part(box(4.2, .9, 1.9), 0xffffff, { y: .35 }),
  part(box(2.3, .75, 1.75), 0xffffff, { x: -.3, y: 1.25 }),
  part(box(2.35, .55, 1.78), 0x22303a, { x: -.3, y: 1.33 }),
  ...wheels([1.3, -1.3], .85, .42, .3),
])
const carLamps = lamps(2.12, -2.12, .65, .7)

export { carLamps }

// its indicators on the right (model +z): front and rear corners and a repeater on the wing. Drawn mirrored (z scaled -1)
// for the left side, instanced (vehicles.js)
export const carBlinkGeo = merge([
  part(box(.1, .14, .24), 0xffffff, { x: 2.08, y: .55, z: .78 }),
  part(box(.1, .14, .24), 0xffffff, { x: -2.08, y: .6, z: .78 }),
  part(box(.24, .06, .03), 0xffffff, { x: 1.35, y: .62, z: .96 }),
])
