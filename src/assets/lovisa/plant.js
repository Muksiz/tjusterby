// The power station.
import * as THREE from 'three/webgpu'
import { part, merge, box, cyl, mesh } from '../../world/kit.js'

// the nuclear power station on Hästholmen: two reactor buildings with domed containments, the turbine hall
// towards the sea, the vent stack
function plant() {
  const white = 0xe4e2dc, grey = 0xb9bcbd, blue = 0x4d6f8e
  const parts = []
  for (const x of [-12, 12]) {
    parts.push(part(box(18, 11, 18), white, { x, y: -2 }), part(box(18.2, 1.2, 18.2), blue, { x, y: 7 }))
    parts.push(part(cyl(6.5, 6.5, 5, 24), grey, { x, y: 9 }), part(new THREE.SphereGeometry(6.5, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), grey, { x, y: 14 }))
  }
  parts.push(part(box(50, 9, 13), white, { z: 18, y: -2 }), part(box(50.2, 1, 13.2), blue, { z: 18, y: 6 }))
  parts.push(part(box(10, 6, 8), grey, { x: 30, z: 4, y: -2 }), part(box(8, 4, 6), white, { x: -30, z: 6, y: -2 }))
  // the vent stack, red and white
  for (let k = 0; k < 6; k++) parts.push(part(cyl(1.25 - k * .08, 1.3 - k * .08, 5, 12), k % 2 ? 0xc8312a : 0xf4f1ea, { y: k * 5, z: -6 }))
  return mesh(merge(parts))
}

export { plant }
