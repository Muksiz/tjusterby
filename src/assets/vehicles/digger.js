// The excavator the low-loader carries.
import * as THREE from 'three/webgpu'
import { part, merge, box, MAT, mesh } from '../../world/kit.js'
import { GLASS } from './parts.js'

// the excavator that rides on it: tracks, and an upper part that slews (userData.upper) with its arm (userData.boom),
// raised and lowered as it works
export const digger = () => {
  const g = new THREE.Group(), Y = 0xf2b630
  g.add(mesh(merge([part(box(4.2, .9, 2.8), 0x2b2b2b, { y: .45 }), ...[-1.05, 1.05].map(z => part(box(4.4, .45, .7), 0x3a3a3a, { y: .2, z }))]), MAT.vcShiny))
  const upper = new THREE.Group(); upper.position.y = .9; g.add(upper)
  upper.add(mesh(merge([part(box(3.6, 1.5, 2.5), Y, { x: -.4, y: .75 }), part(box(1.2, 1.2, 2.5), 0x5d6468, { x: -2.2, y: .7 }),
    part(box(1.3, 1.4, 1.1), GLASS, { x: .8, y: 2.2, z: .6 }), part(box(1.4, .15, 1.2), Y, { x: .8, y: 2.95, z: .6 })]), MAT.vcShiny))
  const boom = new THREE.Group(); boom.position.set(1.3, 1.1, -.5); upper.add(boom)
  boom.add(mesh(merge([part(box(4, .55, .55), Y, { x: 2, rz: 0 }), part(box(3.2, .45, .45), Y, { x: 4.6, y: -1.2, rz: -1.1 }), part(box(1.1, .9, 1.3), 0x444444, { x: 5.2, y: -2.6 })]), MAT.vcShiny))
  boom.rotation.z = .35
  g.userData.upper = upper; g.userData.boom = boom
  g.rotation.order = 'YZX'
  return g
}
