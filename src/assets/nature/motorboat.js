// Cabin cruiser, bow along +x, waterline at y = 0.
import * as THREE from 'three/webgpu'
import { part, merge, box, cyl, mesh } from '../../world/kit.js'
import { hull, rod } from './hull.js'

export function motorboat() {
  const navy = 0x204c76, white = 0xfffcf2, glass = 0x48839c, black = 0x243341
  const parts = hull(-3, 4, white, navy)
  parts.push(
    part(box(2.8, .36, 1.82), navy, { y: .8 }),
    part(box(2.24, .67, 1.73), glass, { x: -.2, y: 1.16 }),
    part(box(2.62, .13, 1.99), white, { x: -.18, y: 1.83 }),
    part(box(2.48, .07, 1.82), navy, { x: -.18, y: 1.96 }),
    part(cyl(.17, .17, .18, 8), white, { x: -.88, y: 2.03 }),
    rod([-.88, 2.2, 0], [-1.12, 2.88, 0], .032, black),
    part(box(.89, .07, .82), navy, { x: 2.19, y: .8 }),
    part(box(.73, .03, .66), glass, { x: 2.19, y: .87 }),
    // Outboard, with a red stripe around the cowling.
    part(box(.48, 1.03, .44), black, { x: -3.2, y: -.22 }),
    part(box(.66, .35, .63), black, { x: -3.26, y: .75 }),
    part(box(.67, .1, .64), 0xe34923, { x: -3.26, y: 1.1 }),
    part(box(.62, .13, .59), black, { x: -3.26, y: 1.2 }),
  )
  // Raked windscreen with a centre mullion.
  for (const z of [-.86, 0, .86]) parts.push(rod([1.36, 1.15, z], [.91, 1.84, z], .055, white))
  for (const s of [-1, 1]) {
    for (const x of [-1.29, -.25]) parts.push(part(box(.09, .67, .09), white, { x, y: 1.16, z: s * .85 }))
    parts.push(part(box(.22, .1, .13), s > 0 ? 0x19b677 : 0xe63220, { x: .66, y: 1.96, z: s * .9 }))
  }
  const screen = box(.46, .67, 1.72)
  const pos = screen.attributes.position
  for (let i = 0; i < pos.count; i++) {
    if (pos.getX(i) > 0 && pos.getY(i) > 0) pos.setX(i, -.21)
  }
  screen.computeVertexNormals()
  parts.push(part(screen, 0x78b5c9, { x: 1.13, y: 1.16 }))
  const ring = new THREE.TorusGeometry(.24, .069, 5, 16)
  parts.push(part(ring, 0xf45c21, { x: -1.37, y: 1.49, ry: Math.PI / 2 }))
  return mesh(merge(parts))
}
