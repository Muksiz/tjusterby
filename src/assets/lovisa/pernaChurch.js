// Pernå church.
import * as THREE from 'three/webgpu'
import { part, merge, box, cone, gable, mesh } from '../../world/kit.js'

// Pernå kyrka: grey stone, a steep roof with a stepped west gable, and a red wooden bell tower beside it
function pernaChurch() {
  const g = new THREE.Group()
  g.add(mesh(merge([
    part(box(16, 7, 8.5), 0xb3ab9c, { y: -2 }),
    part(gable(16, 8.5, 8, .3), 0x3a3330, { y: 5 }),
    ...[0, 1, 2, 3].map(k => part(box(.8, 2, 8.6 - k * 2), 0xb3ab9c, { x: -7.6, y: 5 + k * 2 })),
    part(box(6, 5, 6), 0xb3ab9c, { x: 5, y: -2, z: 6 }), part(gable(6, 6, 3.5, .3), 0x3a3330, { x: 5, y: 3, z: 6, ry: Math.PI / 2 }),
    part(box(.3, 3.5, 1.8), 0x5a3a2a, { x: -8.2, y: -1.5 }),
  ])))
  const bell = mesh(merge([
    part(box(4.5, 6, 4.5), 0x9e2b22, { y: -1 }), part(box(3.6, 2.6, 3.6), 0x9e2b22, { y: 5 }),
    part(cone(3.4, 5, 4), 0x2f2b2a, { y: 7.6, ry: Math.PI / 4 }),
  ]))
  bell.position.set(-14, 0, 9)
  g.add(bell)
  return g
}

export { pernaChurch }
