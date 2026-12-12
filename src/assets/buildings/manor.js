// Tjusterby manor, with the columned entrance facing +z.
import { part, merge, box, cyl, gable, mesh, MAT } from '../../world/kit.js'

const yellow = 0xe9c35a, trim = 0xfbf8ef, stone = 0x88847e
const slate = 0x394550, seam = 0x53616b, pine = 0x22544c

export function manor() {
  const walls = [], panes = []
  function beam(w, h, d, color, x, y, z, rx = 0) {
    walls.push(part(box(w, h, d), color, { x, y, z, rx }))
  }

  // Build each sash facing outwards in its own local frame.
  function windowAt(x, y, z, angle, scale = 1) {
    function piece(w, h, d, u, v, out, glass = false) {
      const geo = box(w, h, d).translate(u, v, out)
      const list = glass ? panes : walls
      list.push(part(geo, trim, { x, y, z, ry: angle, sx: scale, sy: scale, sz: scale }))
    }
    piece(1.48, 2.64, .1, 0, 0, .04, true)
    for (const u of [-.79, .79]) piece(.14, 2.7, .18, u, 0, .08)
    piece(.09, 2.64, .1, 0, 0, .12)
    for (const v of [.84, 1.74]) piece(1.46, .09, .1, 0, v, .12)
    piece(1.94, .16, .36, 0, -.12, .14)
    piece(1.84, .18, .24, 0, 2.6, .1)
  }

  beam(16.2, 2.1, 9.2, stone, 0, -1.5, 0)
  beam(16, 5.4, 9, yellow, 0, .6, 0)
  beam(16.38, .18, 9.38, trim, 0, .6, 0)
  beam(16.5, .3, 9.5, trim, 0, 5.7, 0)
  walls.push(part(gable(16, 9, 4.5), yellow, { y: 6 }))

  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      beam(.48, 5, .48, trim, end * 7.9, .76, side * 4.4)
      windowAt(side * 8, 1.7, end * 2.1, side * Math.PI / 2)
    }
    windowAt(side * 8, 6.62, 0, side * Math.PI / 2, .78)
    for (const x of [-5.98, -3.1, 0, 3.1, 5.98]) {
      if (x || side < 0) windowAt(x, 1.7, side * 4.5, side < 0 ? Math.PI : 0)
    }

    // Standing seams follow the 45-degree pitch, leaving room for two front dormers.
    const pitch = side * Math.PI / 4
    beam(17, .3, Math.sqrt(2) * 5, slate, 0, 8, side * 2.5, pitch)
    for (let x = -8; x <= 8; x++) {
      if (side > 0 && Math.abs(Math.abs(x) - 3) <= 1) continue
      beam(.065, .1, 6.84, seam, x, 8.19, side * 2.69, pitch)
    }
    beam(17.16, .26, .2, trim, 0, 5.52, side * 5.12)
    for (const end of [-1, 1]) beam(.22, .38, 7.24, trim, end * 8.5, 7.96, side * 2.54, pitch)

    const x = side * 3.1
    beam(2.22, 2, 3, yellow, x, 7, 2.3)
    walls.push(part(gable(3.3, 2.58, 1), slate, { x, y: 9, z: 2.32, ry: Math.PI / 2 }))
    walls.push(part(gable(3.34, 2.28, .82), trim, { x, y: 9.04, z: 2.33, ry: Math.PI / 2 }))
    windowAt(x, 7.37, 3.8, 0, .55)

    const stack = side * 5.6
    beam(1.08, 2.94, 1.04, 0xa25943, stack, 9, 0)
    beam(1.3, .24, 1.26, stone, stack, 11.9, 0)
    beam(1.44, .16, 1.4, slate, stack, 12.14, 0)
  }
  beam(17.2, .22, .42, slate, 0, 10.65, 0)

  // Granite steps, panelled double doors and a glazed transom.
  for (let i = 0; i < 3; i++) beam(4.6 - i * .26, 1.25 + .25 * i, 3 - i * .36, stone, 0, -1, 6 - i * .18)
  beam(2.46, 3.52, .22, trim, 0, .75, 4.59)
  beam(2.08, 2.84, .16, pine, 0, .75, 4.75)
  panes.push(part(box(2.08, .42, .12), trim, { y: 3.7, z: 4.74 }))
  for (const side of [-1, 1]) {
    for (const y of [.96, 2.26]) beam(.78, 1.12, .1, 0x34695c, side * .52, y, 4.84)
    beam(.1, .32, .14, 0xdca446, side * .14, 2, 4.91)
    const x = side * 1.69
    beam(.56, .42, .56, trim, x, .75, 6.35)
    walls.push(part(cyl(.16, .21, 2.86, 8), trim, { x, y: 1.17, z: 6.35 }))
    beam(.54, .24, .54, trim, x, 4, 6.35)
  }
  beam(4.4, .32, 2.56, trim, 0, 4.24, 5.74)
  walls.push(part(gable(2.7, 4.64, 1.24), slate, { y: 4.56, z: 5.76, ry: Math.PI / 2 }))
  walls.push(part(gable(2.72, 4.24, 1.04), trim, { y: 4.59, z: 5.8, ry: Math.PI / 2 }))
  walls.push(part(gable(2.74, 3.22, .74), yellow, { y: 4.66, z: 5.84, ry: Math.PI / 2 }))

  const house = mesh(merge(walls))
  house.add(mesh(merge(panes), MAT.glass))
  return house
}
