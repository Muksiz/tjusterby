// Svartholm fortress.
import * as THREE from 'three/webgpu'
import { part, merge, box, cyl, gable, MAT, mesh } from '../../world/kit.js'

// Svartholm: a low star of granite walls on its island, grass inside, a few buildings
function fort() {
  const stone = 0x8d8a82
  const parts = []
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2, b = a + Math.PI / 6
    parts.push(part(box(8.2, 2.8, 2), stone, { x: Math.cos(b) * 5.6, z: Math.sin(b) * 5.6, y: -1, ry: -b - Math.PI / 2 }))
    parts.push(part(box(3.2, 3, 3.2), stone, { x: Math.cos(a) * 7.2, z: Math.sin(a) * 7.2, y: -1, ry: -a + Math.PI / 4 }))
  }
  parts.push(part(cyl(5.2, 5.2, .4, 6), 0x7fa05a, { y: .6 }))
  parts.push(part(box(5, 2.6, 3), 0xd9cdb4, { x: -1, y: .6, z: -1 }), part(gable(5, 3, 1.4, .2), 0x5a3a2a, { x: -1, y: 3.2, z: -1 }))
  parts.push(part(cyl(.08, .08, 5, 4), 0xdddddd, { x: 2.5, z: 2, y: .6 }))
  const g = new THREE.Group()
  g.add(mesh(merge(parts)))
  // the flag: Finland's, on the old fortress
  const flag = mesh(merge([part(box(2.2, 1.3, .05), 0xffffff), part(box(2.2, .32, .06), 0x1b4fa0, { y: .5 }), part(box(.4, 1.3, .06), 0x1b4fa0, { x: -.25 })]), MAT.vc, { shadow: false })
  flag.position.set(3.6, 4.6, 2)
  g.add(flag)
  return g
}

export { fort }
