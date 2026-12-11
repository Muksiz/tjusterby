// Borgå cathedral, and its bell tower apart to the south-west.
import * as THREE from 'three/webgpu'
import { part, merge, box, cyl, cone, gable, mesh } from '../../world/kit.js'

// the cathedral, and its bell tower apart to the south-west
export function cathedral() {
  const g = new THREE.Group()
  const stone = 0xf1ece0, roofC = 0x3a3d41
  const body = merge([
    part(box(30, 10, 13), stone, { y: -2 }),
    part(gable(30, 13, 12, .4), roofC, { y: 8 }),
    part(box(8, 8, 15), stone, { x: 9, y: -2, ry: Math.PI / 2 }),
    part(box(6, 13, 6), stone, { x: -17, y: -2 }),
    part(cone(4.8, 9, 4), roofC, { x: -17, y: 11, ry: Math.PI / 4 }),
    part(box(1.2, 4.6, .3), 0x5a4a3a, { x: -17, y: -1.8, z: 3.05 }),
    ...[-9, -3, 3, 9].map(u => part(box(1.4, 3.6, .3), 0x4c6a8a, { x: u, y: 2.5, z: 6.55 })),
    ...[-9, -3, 3, 9].map(u => part(box(1.4, 3.6, .3), 0x4c6a8a, { x: u, y: 2.5, z: -6.55 })),
    part(box(6.5, 9, .4), stone, { x: 15.2, y: 8, rx: 0 }),
  ])
  g.add(mesh(body))
  // separate bell tower
  const bell = merge([
    part(box(6, 11, 6), 0xf4f0e6, { y: -2 }),
    part(cone(4.8, 8, 4), roofC, { y: 9, ry: Math.PI / 4 }),
    part(cyl(.15, .15, 4, 4), 0x333333, { y: 16.5 }),
    part(box(2.4, .25, .25), 0x333333, { y: 19 }),
    part(box(1.8, 2.4, .3), 0x2e2a26, { y: 5, z: 3.05 }),
  ])
  const bt = mesh(bell); bt.position.set(-24, 0, 14)
  g.add(bt)
  return g
}
