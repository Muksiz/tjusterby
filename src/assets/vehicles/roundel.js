// Face in +Z. All colours and lettering merge into the surrounding trim.
import * as THREE from 'three/webgpu'
import { merge, part } from '../../world/kit.js'

const silver = 0xd9dfe5, white = 0xf6f8fc, blue = 0x1672c9
const letters = [
  // The paths sit on the upper arc of the black ring.
  [[-.07, -.096], [-.07, .096], [.025, .096], [.06, .071], [.06, .024], [.025, 0], [-.07, 0],
    [.03, 0], [.07, -.024], [.07, -.07], [.03, -.096], [-.07, -.096]],
  [[-.084, -.096], [-.084, .096], [0, -.024], [.084, .096], [.084, -.096]],
  [[-.111, .096], [-.065, -.096], [0, .046], [.065, -.096], [.111, .096]],
]

export function roundel(x, y, z, radius, ry = 0) {
  const parts = [part(new THREE.CircleGeometry(1, 40), silver),
    part(new THREE.CircleGeometry(.937, 40), 0x06080c, { z: .016 }),
    part(new THREE.CircleGeometry(.646, 40), silver, { z: .03 })]
  for (let i = 0; i < 4; i++) {
    parts.push(part(new THREE.CircleGeometry(.613, 10, i * Math.PI / 2, Math.PI / 2),
      i % 2 ? blue : white, { z: .044 }))
  }
  letters.forEach((path, i) => {
    const angle = (1 - i) * .81
    for (let j = 1; j < path.length; j++) {
      const [a, b] = path[j - 1], [u, v] = path[j]
      const stroke = new THREE.PlaneGeometry(Math.hypot(u - a, v - b) + .022, .041)
      stroke.rotateZ(Math.atan2(v - b, u - a)).translate((a + u) / 2, .79 + (b + v) / 2, .036).rotateZ(angle)
      parts.push(part(stroke, white))
    }
  })
  return merge(parts).scale(radius, radius, radius).rotateY(ry).translate(x, y, z)
}
