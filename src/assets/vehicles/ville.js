// Ville's car.
import { part, merge, box } from '../../world/kit.js'
import { wheels, lamps, vehicle } from './parts.js'
import { addBeams } from './lights.js'

// Ville's taxi: a black saloon with a yellow sign on the roof
const villeGeo = merge([
  part(box(4.5, .9, 1.95), 0x1d2126, { y: .35 }),
  part(box(2.4, .75, 1.8), 0x1d2126, { x: -.3, y: 1.25 }),
  part(box(2.45, .55, 1.83), 0x22303a, { x: -.3, y: 1.33 }),
  part(box(.9, .38, .5), 0xffd21f, { x: -.3, y: 2 }),
  ...wheels([1.35, -1.35], .85, .42, .3),
])
export const ville = () => { const g = vehicle(villeGeo, lamps(2.27, -2.27, .65, .7)); addBeams(g, 2.27, .65, .7); return g }
