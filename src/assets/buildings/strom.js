// Strömsberg.
import * as THREE from 'three/webgpu'
import { standardMat } from '../../world/material.js'
import { part, merge, box, gable, mesh, signMesh } from '../../world/kit.js'

// Strömsbergs kraftverk by Borgå å in Saxby: a red-brick power station, always there; the fish ladder (p_strom)
// is a row of pools stepping down the bank to the river (local -x), each a little lower than the last
function strom() {
  const g = new THREE.Group()
  g.add(mesh(merge([
    part(box(12, 7, 8), 0x9b4a35, { x: 2 }), part(gable(12, 8, 2.6, .5), 0x3f4446, { x: 2, y: 7 }),
    ...[-1.5, 2, 5.5].map(x => part(box(1.4, 2.2, .2), 0x3b4a55, { x, y: 1.4, z: 4.05 })),
    part(box(1.2, 9, 1.2), 0x7a3b2b, { x: 6.5, z: -2.5 }),
  ])))
  const sign = signMesh('STRÖMSBERG', 7, 1.2, { w: 512, h: 80, bg: '#fbf8ef', fg: '#7a2f2a', font: '800 54px Rubik, sans-serif' })
  sign.position.set(2, 5.2, 4.15)
  g.add(sign)
  const water = standardMat({ color: 0x5aa9d6, roughness: .2 })
  water.userData.noSnow = true
  const ladder = new THREE.Group()
  for (let i = 0; i < 6; i++) {
    const y = 1.6 - i * .28
    ladder.add(mesh(merge([part(box(2.4, .5, 3.2), 0x9a9a92, { x: -5 - i * 2.2, y: y - .5, z: 2 })])))
    const w = new THREE.Mesh(box(2, .12, 2.6), water); w.position.set(-5 - i * 2.2, y, 2); ladder.add(w)
  }
  ladder.visible = false
  g.add(ladder)
  return { group: g, set(on) { ladder.visible = !!on } }
}

export { strom }
