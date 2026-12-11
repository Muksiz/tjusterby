// A harbour crane, in a colour of its own.
import * as THREE from 'three/webgpu'
import { part, merge, box, cyl, mesh } from '../../world/kit.js'

// a harbour crane: a tower on a portal, a jib out over the water
function crane(color) {
  const g = new THREE.Group()
  g.add(mesh(merge([
    part(box(1, 4, 1), color, { x: -2.2, z: -2.2 }), part(box(1, 4, 1), color, { x: 2.2, z: -2.2 }), part(box(1, 4, 1), color, { x: -2.2, z: 2.2 }), part(box(1, 4, 1), color, { x: 2.2, z: 2.2 }),
    part(box(5.6, 1.2, 5.6), color, { y: 4 }), part(box(1.6, 12, 1.6), color, { y: 5 }),
  ])))
  const jib = mesh(merge([part(box(3, 3, 3), color, { y: 0 }), part(box(18, .9, .9), color, { x: 7, y: 2 }), part(box(4, 1.4, 1.4), 0x444444, { x: -3, y: 1.8 }), part(cyl(.06, .06, 6, 4), 0x333333, { x: 14, y: -4 })]))
  jib.position.y = 17
  g.add(jib)
  g.userData.jib = jib
  return g
}

export { crane }
