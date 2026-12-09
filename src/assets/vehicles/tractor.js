// The tractor.
import { part, merge, box, cyl, wheel } from '../../world/kit.js'
import { wheels, lamps, vehicle } from './parts.js'
import { addBeams } from './lights.js'

const tractorGeo = merge([
  part(box(3.2, 1.3, 1.5), 0xc8312a, { x: .5, y: 1.2 }),
  part(box(1.4, .5, 1.6), 0xb02820, { x: 1.7, y: 2.3, sz: 1 }),
  part(box(1.9, 1.9, 2.1), 0xc8312a, { x: -.9, y: 1.3 }),
  part(box(1.8, 1.6, 2), 0x9fd3ea, { x: -.9, y: 3.2 }),
  part(box(2, .2, 2.2), 0xc8312a, { x: -.9, y: 4.8 }),
  part(cyl(.12, .12, 1.6, 6), 0x333333, { x: 1.3, y: 2.4, z: .5 }),
  ...wheels([-1.2], 1.25, 1.25, .8), ...wheels([1.6], 1.05, .7, .45),
  part(wheel(.5, 2.55), 0xe4b45c, { x: -1.2, y: 1.25, sx: 1, sy: 1, sz: 1 }),
])
const tractorLamps = lamps(2.2, -2, .5, 1.5)
export const traktor = () => { const g = vehicle(tractorGeo, tractorLamps, true); addBeams(g, 2.2, .5, 1.5, true); return g }
