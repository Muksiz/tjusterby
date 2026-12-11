// A bus stop shelter.
import * as THREE from 'three/webgpu'
import { part, merge, box, cyl, mesh, signMesh } from '../../world/kit.js'

function busStop() {
  const g = new THREE.Group()
  g.add(mesh(merge([
    part(box(5, .3, 2), 0x5d6468, { y: 3 }), part(box(.2, 3, 2), 0x5d6468, { x: -2.4 }), part(box(4.8, 3, .1), 0x9fd3ea, { z: -1 }),
    part(box(3, .4, .8), 0x7a5a3a, { y: .9, z: -.4 }), part(cyl(.1, .1, 4, 6), 0x777777, { x: 3.4 }),
    part(box(8, .3, 3.6), 0xb9b6ad, { y: -.05, z: .5 }), // the platform
  ])))
  const s = signMesh('🚌 BUSS', 1.6, 1.1, { w: 128, h: 88, bg: '#1d5fa8', fg: '#fff', font: '700 26px Rubik, sans-serif', double: true })
  s.position.set(3.4, 3.6, 0)
  g.add(s)
  return g
}

export { busStop }
