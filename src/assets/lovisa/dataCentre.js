// The player's data centre in Lovisa, whole or burnt.
import { part, merge, box, cyl, mesh } from '../../world/kit.js'

// the player's data centre on the plant's power (p_karn): two halls with cooling fans on the roof. burnt: after Albert
function dataCentre(burnt = false) {
  const wall = burnt ? 0x3a3734 : 0x9aa3a8, stripe = burnt ? 0x2a2624 : 0x2f9e6a, fan = burnt ? 0x1f1d1c : 0x5d6468
  return mesh(merge([
    ...[-6, 6].flatMap(z => [
      part(box(22, 6, 10), wall, { y: -1, z }), part(box(22.2, .5, 10.2), stripe, { y: 4.6, z }),
      ...(burnt ? [-6, 4] : [-7, 0, 7]).map(x => part(cyl(1.4, 1.4, 1.2, 10), fan, { x, y: 5, z })),
    ]),
    part(box(4, 3, 4), burnt ? 0x2a2624 : 0x6b6f73, { x: 13.5, y: -1 }),
    // the power line's last pylon, towards Hästholmen
    part(box(.5, 12, .5), 0x8d9396, { x: 16, z: 10 }), part(box(5, .4, .4), 0x8d9396, { x: 16, y: 11, z: 10 }),
  ]))
}

export { dataCentre }
