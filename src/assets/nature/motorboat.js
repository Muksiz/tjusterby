// A motorboat: the bow along +x, the waterline at y = 0. Where it sails is world/nature.js (buildBoats).
import { part, merge, box, cone, mesh } from '../../world/kit.js'

export function motorboat() {
  return mesh(merge([
    part(box(6, 1.2, 2.4), 0xf4f4f2, { y: -.4 }),
    part(cone(1.2, 2, 4), 0xf4f4f2, { x: 3, rz: -Math.PI / 2, y: .2 }),
    part(box(2.2, 1.1, 1.9), 0x2b5d8a, { x: -.4, y: .8 }),
    part(box(1.4, .7, 1.7), 0x9fd3ea, { x: .4, y: 1.1 }),
  ]))
}
