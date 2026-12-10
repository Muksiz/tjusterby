// Lovisa's town hall.
import { part, merge, box, cone, gable, mesh } from '../../world/kit.js'

// the town hall on the square: yellow, white corners, a clock turret
function townhall() {
  return mesh(merge([
    part(box(15, 7.5, 9), 0xe6cf8a, { y: -1.5 }),
    part(box(.5, 7.5, 9.2), 0xfbf8ef, { x: -7.5, y: -1.5 }), part(box(.5, 7.5, 9.2), 0xfbf8ef, { x: 7.5, y: -1.5 }),
    part(gable(15, 9, 3.2, .4), 0x3f4446, { y: 6 }),
    part(box(3, 3, 3), 0xfbf8ef, { y: 8.6 }), part(cone(2.3, 3, 4), 0x3f4446, { y: 11.6, ry: Math.PI / 4 }),
    ...[-5, -2.5, 2.5, 5].map(u => part(box(1.2, 2, .2), 0x3b4a55, { x: u, y: 2.2, z: 4.55 })),
    part(box(2, 3, .2), 0x6a5040, { y: 0, z: 4.6 }),
  ]))
}

export { townhall }
