// The stone crusher: drawn in Tinkercad (scripts/model-import.js: vehicles/stenkross.js, --length 14.6 --tint ffa500), the
// hopper, the jaw, the engine and the belt out over the heap, on its tracks. The orange is paint: each its own colour.
// Its origin is on the ground in the middle of the tracks; the belt runs out along +x, to TIP.
import * as THREE from 'three/webgpu'
import { merge, mesh, part, MAT } from '../../world/kit.js'
import { rng } from '../../world/geo.js'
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
// What lies in its hopper, heaped a little over the edge: loose stone with lumps on it, each colours' made once. HOPPER: inside
// its rim, [x0, x1, half its width, the height of the rim]
const HOPPER = [-4.92, -1.36, 1.06, 3.49]
export const ROCKS = [0x9a9794, 0x7f7d7a, 0xa39c93, 0x8b7f78]
const loads = new Map()
function load(colors) {
  if (loads.has(colors)) return loads.get(colors)
  const R = rng(71), [x0, x1, w, rim] = HOPPER, U = 9, V = 5, pos = [], idx = [], parts = []
  const h = (u, v) => rim - .24 + .5 * Math.sqrt(Math.max(0, (1 - u ** 4) * (1 - v * v)))
  for (let i = 0; i <= U; i++) for (let j = 0; j <= V; j++) {
    const u = i / U * 2 - 1, v = j / V * 2 - 1, y = h(u, v)
    pos.push(x0 + (x1 - x0) * i / U, y + (y > rim - .2 ? R.range(-.09, .09) : 0), v * w)
    if (i < U && j < V) { const a = i * (V + 1) + j, b = a + V + 1; idx.push(a, a + 1, b, a + 1, b + 1, b) }
  }
  const bed = new THREE.BufferGeometry(); bed.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bed.setIndex(idx); bed.computeVertexNormals()
  parts.push(part(bed, colors[1]))
  for (let i = 0; i < 66; i++) {
    const u = (i % 11 + R.range(.1, .9)) / 5.5 - 1, v = R.range(-.85, .85), k = R.range(.14, .29)
    parts.push(part(new THREE.DodecahedronGeometry(k, 0), R.pick(colors), { x: (x0 + x1) / 2 + u * (x1 - x0 - .5) / 2, y: h(u, v) + k * .2, z: v * (w - .15), rx: R.range(0, 3), ry: R.range(0, 6), rz: R.range(0, 3), sy: R.range(.65, 1) }))
  }
  const g = merge(parts)
  loads.set(colors, g)
  return g
}
// one turned a and k as big, so that its belt ends over (x, z)
export function stenkrossTo(x, z, a, k, color, stones) {
  const g = stenkross(color, stones), c = Math.cos(a), s = Math.sin(a), [u, v] = TIP
  g.scale.setScalar(k); g.rotation.y = a; g.position.set(x - (u * c + v * s) * k, 0, z - (-u * s + v * c) * k)
  return g
}

const paints = new Map()
// (stones: the colours of what it is fed)
export function stenkross(color = 0xe0a02a, stones = ROCKS) {
  let paint = paints.get(color)
  if (!paint) { paint = MAT.vcShiny.clone(); paint.color.set(color); paints.set(color, paint) }
  const g = new THREE.Group()
  g.add(mesh(REST, MAT.vcShiny), mesh(PAINT, paint), mesh(load(stones), MAT.vcFlat))
  return g
}
