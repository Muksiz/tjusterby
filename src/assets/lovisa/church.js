// Lovisa church.
import { part, merge, box, cyl, cone, gable, mesh } from '../../world/kit.js'

// ---------- landmarks ----------
// Lovisa kyrka: red brick, a tall west tower with a green spire
function church() {
  const brick = 0xa8452f, trim = 0xe9dcc4, roof = 0x46584e
  return mesh(merge([
    part(box(24, 10, 11), brick, { y: -2 }),
    part(gable(24, 11, 7, .4), roof, { y: 8 }),
    // transept
    part(box(9, 9, 17), brick, { x: 3, y: -2 }), part(gable(9, 17, 6, .4), roof, { x: 3, y: 7, ry: Math.PI / 2 }),
    // the west tower and its spire
    part(box(7, 19, 7), brick, { x: -14, y: -2 }), part(box(7.4, .6, 7.4), trim, { x: -14, y: 17 }),
    part(cone(4.6, 16, 8), roof, { x: -14, y: 17.4 }), part(cyl(.12, .12, 3, 4), 0xd8b24a, { x: -14, y: 33 }),
    // tall pointed windows and the west door
    ...[-7, -1, 7].flatMap(u => [part(box(1.3, 4.6, .3), 0x3e5670, { x: u, y: 2, z: 5.55 }), part(box(1.3, 4.6, .3), 0x3e5670, { x: u, y: 2, z: -5.55 })]),
    part(box(.3, 4, 2), 0x5a3a2a, { x: -17.6, y: -2 }), part(box(.3, 2.4, 2.4), 0xf4f1ea, { x: -17.6, y: 10, rx: 0 }),
  ]))
}

export { church }
