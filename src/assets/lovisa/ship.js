// A cargo ship.
import { part, merge, box, cyl, mesh } from '../../world/kit.js'

// a cargo ship, bow towards +x
function ship() {
  return mesh(merge([
    part(box(40, 3.4, 8), 0x2d4a63, { y: -2.2 }), part(box(40.2, .6, 8.2), 0xb03a2e, { y: -2.4 }),
    part(box(8, 2.2, 6), 0x2d4a63, { x: 21, y: -2.2, sx: 1, sz: .7 }),
    part(box(7, 7, 7.4), 0xf4f1ea, { x: -15, y: 1.2 }), part(box(7.4, .8, 7.8), 0x2d4a63, { x: -15, y: 8 }),
    part(cyl(.7, .9, 3, 8), 0xe4b45c, { x: -17, y: 8.8 }),
    // timber on deck: Lovisa ships sawn goods
    ...[-6, 2, 10].map(x => part(box(6.5, 2.4, 6.4), 0xc9a26b, { x, y: 1.2 })),
  ]))
}

export { ship }
