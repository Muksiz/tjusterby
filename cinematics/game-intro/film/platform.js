// Close-up platform fittings for the intro's tracking shot in the trailer station (reels/places.js).
import { T, PI, node, slab, rod, drum, hoop, finish, lit, type, instances, sin, cos } from '../../trailer/art/workshop.js'

export function platform(scene) {
  const aluminium = finish(0xa6a7a4, .31, .68)
  const enamel = finish(0x193e62, .32, .22)
  const trim = finish(0x30353b, .4, .42)
  const strip = lit(0xffedc4, 1.4)
  // Follow the elliptical section of the vault. Each rib lands on a tile joint.
  const pieces = 40
  instances(scene, new T.BoxGeometry(), aluminium, pieces * 6, (o, i) => {
    const a = PI * ((i % pieces) + .5) / pieces
    const dx = 5.76 * sin(a), dy = 1.46 * cos(a)
    o.position.set(1.75 - 5.76 * cos(a), 3.5 + 1.46 * sin(a), 1.2 - Math.floor(i / pieces) * 5.8)
    o.scale.set(Math.hypot(dx, dy) * PI / pieces + .004, .095, .14)
    o.rotation.z = Math.atan2(dy, dx)
  })
  for (let i = 0; i < 6; i++) {
    const z = 1.2 - 5.8 * i
    const pillar = node(scene, -2.35, 0, z)
    for (const y of [.22, 2.45, 2.92, 3.82]) drum(pillar, aluminium, 0, y, 0, .244, .045)
    drum(pillar, enamel, 0, 2.685, 0, .242, .43)
    type(pillar, '1', .25, .31, 0, 2.685, .244, '#ffffff', '#193e62')
    for (const x of [-3.88, 2.73]) {
      slab(scene, trim, x, 3.46, z - 2.9, .18, .07, 5.78)
      slab(scene, strip, x, 3.42, z - 2.9, .11, .016, 5.59)
      rod(scene, aluminium, .016, [x, 3.49, z], [x, x < 0 ? 3.83 : 4.94, z])
    }
    slab(scene, enamel, -3.968, 1.01, z - 2.9, .045, .12, 5.8)
    slab(scene, aluminium, -3.968, .1, z - 2.9, .045, .2, 5.8)
  }
  // Cast aluminium clock case, minute marks and the second hand spindle.
  const clock = node(scene, -.95, 3.1, -5.2)
  hoop(clock, aluminium, 0, 0, .009, .291, .012)
  drum(clock, trim, 0, 0, .028, .023, .014, 'z')
  drum(clock, 0xad3025, 0, 0, .038, .013, .008, 'z')
  instances(clock, new T.BoxGeometry(), trim, 60, (o, i) => {
    const a = i * PI / 30
    o.position.set(.265 * sin(a), .265 * cos(a), .01)
    o.rotation.z = -a
    o.scale.set(.004, .016, .003)
  })
  const board = node(scene, .6, 3.05, -5.2)
  for (const side of [-1, 1]) {
    slab(board, aluminium, 0, side * .448, .009, 2.49, .022, .025)
    slab(board, trim, side * 1.224, 0, .01, .047, .86, .032)
    drum(board, aluminium, side * .9, .51, -.06, .048, .11)
    for (const y of [-.395, .395]) drum(board, aluminium, side * 1.222, y, .03, .012, .012, 'z')
  }
}
