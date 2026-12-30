// The stone crusher: drawn in Tinkercad (scripts/model-import.js: vehicles/stenkross.js, --length 14.6 --tint ffa500), the
// hopper, the jaw, the engine and the belt out over the heap, on its tracks. The orange is paint: each its own colour.
// Its origin is on the ground in the middle of the tracks; the belt runs out along +x, to TIP.
import * as THREE from 'three/webgpu'
import { mesh, MAT } from '../../world/kit.js'
import * as M from '../vehicles/stenkross.js'

// drawn the other way round: turned about the tracks' middle
const MID = [2.114, -.029]
const turned = g => g && g.clone().translate(-MID[0], 0, -MID[1]).rotateY(Math.PI)
const REST = turned(M.rest), PAINT = turned(M.paint)
// where the end of its belt is: [x, z]
export const TIP = (() => {
  const P = REST.attributes.position; let x = -Infinity, a = Infinity, b = -Infinity
  for (let i = 0; i < P.count; i++) x = Math.max(x, P.getX(i))
  for (let i = 0; i < P.count; i++) if (P.getX(i) > x - .3) { a = Math.min(a, P.getZ(i)); b = Math.max(b, P.getZ(i)) }
  return [x, (a + b) / 2]
})()
// one turned a and k as big, so that its belt ends over (x, z)
export function stenkrossTo(x, z, a, k, color) {
  const g = stenkross(color), c = Math.cos(a), s = Math.sin(a), [u, v] = TIP
  g.scale.setScalar(k); g.rotation.y = a; g.position.set(x - (u * c + v * s) * k, 0, z - (-u * s + v * c) * k)
  return g
}

const paints = new Map()
export function stenkross(color = 0xe0a02a) {
  let paint = paints.get(color)
  if (!paint) { paint = MAT.vcShiny.clone(); paint.color.set(color); paints.set(color, paint) }
  const g = new THREE.Group()
  g.add(mesh(REST, MAT.vcShiny), mesh(PAINT, paint))
  return g
}
