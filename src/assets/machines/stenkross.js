// The stone crusher: drawn in Tinkercad (scripts/model-import.js --part: stenkross-tracks.js, stenkross-upper.js,
// stenkross-joints.js --tint ffa500), its tracks and what stands on them (the hopper, the jaw, the engine, the belt out
// over the heap). The two were drawn apart, each with a blue pin where they meet. The orange is paint: each its own colour.
// Its origin is on that pin's axis, on the ground; the belt runs out along +x, to TIP.
import * as THREE from 'three/webgpu'
import { mesh, MAT } from '../../world/kit.js'
import * as tracks from '../vehicles/stenkross-tracks.js'
import * as upper from '../vehicles/stenkross-upper.js'
import { PINS } from '../vehicles/stenkross-joints.js'

const onPin = (g, [x, , z]) => g && g.clone().translate(-x, 0, -z)
const [T] = PINS.tracks, [U] = PINS.upper
const REST = [onPin(tracks.rest, T), onPin(upper.rest, U)], PAINT = [onPin(tracks.paint, T), onPin(upper.paint, U)], LAMP = onPin(upper.rear, U)
// where the end of its belt is: [x, z]
export const TIP = (() => {
  const P = REST[1].attributes.position; let x = -Infinity, a = Infinity, b = -Infinity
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
  for (const r of REST) g.add(mesh(r, MAT.vcShiny))
  for (const p of PAINT) if (p) g.add(mesh(p, paint))
  if (LAMP) { const l = new THREE.Mesh(LAMP, MAT.red); l.castShadow = false; g.add(l) }
  return g
}
