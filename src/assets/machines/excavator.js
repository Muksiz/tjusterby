// The excavator.
import { part, merge, box, mesh } from '../../world/kit.js'

function excavator() {
  return mesh(merge([
    part(box(5, 1.2, 3.4), 0x2b2b2b), part(box(4.2, 2.2, 3), 0xf2b630, { y: 1.2 }), part(box(1.8, 1.8, 1.6), 0x9fd3ea, { x: 1.1, y: 3.4, z: .6 }),
    part(box(5, .6, .6), 0xf2b630, { x: 4, y: 4.2, rz: .5 }), part(box(4, .5, .5), 0xf2b630, { x: 7.4, y: 3.2, rz: -1 }), part(box(1.4, 1.2, 1.6), 0x444444, { x: 8.4, y: .6 }),
  ]))
}

export { excavator }
