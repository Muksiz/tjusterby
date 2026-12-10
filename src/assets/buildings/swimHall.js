// The swimming hall.
import * as THREE from 'three'
import { part, merge, box, MAT, mesh, signMesh } from '../../world/kit.js'
import { glass } from './tower.js'

function swimHall() {
  const g = new THREE.Group()
  g.add(mesh(merge([
    part(box(24, 6, 15), 0xe9e4da),
    part(new THREE.CylinderGeometry(9, 9, 24, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).rotateY(Math.PI / 2).scale(1, .45, .85), 0x6aa6c8, { y: 6 }),
  ])))
  const glass = new THREE.Mesh(new THREE.BoxGeometry(20, 3.6, .3).translate(0, 1.8, 0), MAT.glass)
  glass.position.set(0, 1, 7.6)
  g.add(glass)
  const sign = signMesh('SIMHALL 31°', 9, 1.6, { w: 512, h: 90, bg: '#2f8fae', fg: '#fff', font: '700 56px Rubik, sans-serif' })
  sign.position.set(0, 5.2, 7.62)
  g.add(sign)
  return g
}

export { swimHall }
