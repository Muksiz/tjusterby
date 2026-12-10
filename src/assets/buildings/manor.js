// The manor: yellow with white corners, a porch on columns.
import { part, merge, box, cyl, gable, mesh } from '../../world/kit.js'

// the manor: yellow with white corners, a porch on columns
export function manor() {
  return mesh(merge([
    part(box(16, 7.5, 9), 0xe9c35a, { y: -1.5 }),
    part(box(.6, 7.5, 9.2), 0xfbf8ef, { x: -8, y: -1.5 }), part(box(.6, 7.5, 9.2), 0xfbf8ef, { x: 8, y: -1.5 }),
    part(gable(16, 9, 5, .5), 0x2f2b2a, { y: 6 }),
    ...[-5.5, -2, 2, 5.5].map(u => part(box(1.4, 2, .2), 0x3b4a55, { x: u, y: 2.2, z: 4.55 })),
    ...[-5.5, 5.5].map(u => part(box(1.4, 2, .2), 0x3b4a55, { x: u, y: -.6 + 1.5, z: 4.55 })),
    part(box(2, 3.2, .2), 0x6a5040, { y: 0, z: 4.6 }),
    part(box(4, .4, 2.4), 0xfbf8ef, { y: 3, z: 5.6 }),
    part(cyl(.18, .18, 3, 6), 0xfbf8ef, { x: -1.7, y: 0, z: 6.5 }), part(cyl(.18, .18, 3, 6), 0xfbf8ef, { x: 1.7, y: 0, z: 6.5 }),
    part(box(1.1, 3, 1.1), 0xfbf8ef, { x: 4, y: 9.5 }),
  ]))
}
