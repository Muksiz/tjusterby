// Benkku's statue.
import * as THREE from 'three/webgpu'
import { standardMat } from '../../world/material.js'
import { part, merge, box, mesh } from '../../world/kit.js'

// the Benkku statue (p_benkku): a gold man on a stone plinth, arms out. fall(): pulled over onto its back (local -z)
function benkku() {
  const g = new THREE.Group()
  const gold = standardMat({ color: 0xe2b43c, metalness: .85, roughness: .3 })
  g.add(mesh(merge([part(box(6, 1.6, 6), 0x8d8b84, { y: 0 }), part(box(4.6, .4, 4.6), 0xa9a69c, { y: 1.6 })])))
  const man = new THREE.Group()
  const p = (geo, x, y, z, rz = 0) => { const m = new THREE.Mesh(geo, gold); m.position.set(x, y, z); m.rotation.z = rz; m.castShadow = true; man.add(m) }
  p(box(.9, 3.4, .9), -.7, 1.7, 0); p(box(.9, 3.4, .9), .7, 1.7, 0) // legs
  p(box(2.6, 3.6, 1.4), 0, 5.2, 0) // body
  p(box(.8, 3, .8), -1.9, 6, 0, -.9); p(box(.8, 3, .8), 1.9, 6, 0, .9) // arms, raised
  p(new THREE.SphereGeometry(1, 14, 10), 0, 8, 0) // head
  man.position.y = 1.8
  // it falls about its base: a pivot at the back edge of the plinth
  const pivot = new THREE.Group(); pivot.position.set(0, 1.8, -1.2); man.position.set(0, 0, 1.2); pivot.add(man); g.add(pivot)
  let k = 0, target = 0
  return {
    group: g,
    // sync calls this on every change: only a change of state moves it (so a fall under way isn't cut short)
    set(down, animate) {
      if ((down ? 1 : 0) === target) return
      target = down ? 1 : 0; if (!animate) k = target; pivot.rotation.x = -(k * k) * Math.PI / 2
    },
    update(dt) { if (k === target) return; k = Math.min(target, k + dt / 1.4); pivot.rotation.x = -(k * k) * Math.PI / 2 },
  }
}

export { benkku }
