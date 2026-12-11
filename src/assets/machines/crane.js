// The tower crane.
import * as THREE from 'three/webgpu'
import { part, merge, box, mesh } from '../../world/kit.js'

function crane() {
  const g = new THREE.Group()
  g.add(mesh(merge([part(box(1.4, 34, 1.4), 0xf2c230), part(box(4, 1, 4), 0x777777)])))
  const jib = mesh(merge([part(box(34, 1, 1.2), 0xf2c230, { x: 8, y: 34 }), part(box(5, 2.2, 2.2), 0x666666, { x: -8, y: 33 }), part(box(2.4, 2.4, 2), 0xf2c230, { x: 0, y: 35 }), part(box(.15, 12, .15), 0x333333, { x: 18, y: 22 }), part(box(1.6, 1, 1.6), 0xd63f2e, { x: 18, y: 21.5 })]))
  g.add(jib)
  g.userData.jib = jib
  return g
}

export { crane }
