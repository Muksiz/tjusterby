// The road car: the background traffic's, and the cars parked along the streets, at Kungsporten and at the work places.
// A late-nineties family liftback (oktania.js, drawn in Tinkercad: scripts/model-import.js), drawn instanced in two
// meshes that stand together: its paint (carGeo: white, each car tinted its own colour by its instance colour) and the
// rest in its own colours (carRestGeo: glass, wheels, trim, the indicators' and reverse lights' glass), so the tint
// never reaches the wheels and the trim. carParts(items) is the pair for a list of parked cars.
import * as THREE from 'three/webgpu'
import { MAT, instanced, merge } from '../../world/kit.js'
import * as M from './oktania.js'

export const carGeo = M.paint
export const carRestGeo = merge([M.rest, M.blink].filter(Boolean))
const carLamps = { front: M.front, rear: M.rear }
export { carLamps }
export const CAR_AXLES = M.AXLES

// a geometry's triangles whose middles pass keep(x, y, z), as one of their own
function trisWhere(geo, keep) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, at = []
  for (let i = 0; i < p.count; i += 3) if (keep((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3)) at.push(i, i + 1, i + 2)
  const out = new THREE.BufferGeometry()
  for (const [k, a] of Object.entries(g.attributes)) {
    const arr = new a.array.constructor(at.length * a.itemSize)
    at.forEach((v, j) => { for (let c = 0; c < a.itemSize; c++) arr[j * a.itemSize + c] = a.array[v * a.itemSize + c] })
    out.setAttribute(k, new THREE.BufferAttribute(arr, a.itemSize))
  }
  return out
}

// its indicators on the right (model +z), front and back: drawn mirrored (z scaled -1) for the left, lit while they
// blink (instanced, vehicles.js)
export const carBlinkGeo = trisWhere(M.indicators, (x, y, z) => z > 0)

// where its headlights are: their front (x), height (y) and how far out each is (z), for the beams on the road
export const CAR_HEAD = (() => {
  const b = new THREE.Box3().setFromBufferAttribute(M.front.attributes.position), r = new THREE.Box3().setFromBufferAttribute(trisWhere(M.front, (x, y, z) => z > 0).attributes.position)
  return { x: b.max.x, y: (b.min.y + b.max.y) / 2, z: (r.min.z + r.max.z) / 2 }
})()

// a parked car's rest with its lamps' glass in it, unlit (the traffic's lamps are meshes of their own, lit at night:
// vehicles.js): pale headlamps and dark red tail lamps
const glass = (geo, hex) => { const g = geo.clone(), c = g.attributes.color, col = new THREE.Color(hex); for (let i = 0; i < c.count; i++) c.setXYZ(i, col.r, col.g, col.b); return g }
export const carParkedGeo = merge([carRestGeo, glass(M.front, 0xd9dcd6), glass(M.rear, 0x8a1c16)])
// parked cars (items as kit.js instanced takes them: x, y, z, ry, s, color), the paint and the rest together
export function carParts(items, opts) {
  const g = new THREE.Group()
  g.add(instanced(carGeo, MAT.vcShiny, items, opts), instanced(carParkedGeo, MAT.vcShiny, items.map(({ color, ...it }) => it), opts))
  return g
}
