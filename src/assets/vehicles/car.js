// The road cars: the background traffic's, and the cars parked along the streets, at Kungsporten and at the work places.
// Five models, drawn in Tinkercad (scripts/model-import.js): a late-nineties family liftback and an older saloon with
// striped tail lamps, both with halogen lamps (oktania.js, betta.js: old cars, warm lamps, beam.js TONE.old), a newer
// estate and a tall estate with LEDs (bassat.js, busaru.js: modern cars, cool white), and a small hatchback that comes
// either way, half with halogens and half with LEDs (baris.js). Each is drawn instanced in meshes that stand together: its paint (white,
// each car tinted its own colour by its instance colour) and the rest in its own colours (glass, wheels, trim, the
// indicators' and reverse lights' glass), so the tint never reaches the wheels and the trim. CARS[name] holds a model's
// parts (ROAD_MODELS the traffic's, roadModel picking each car's); carParts(items) draws parked cars, each one of them.
import * as THREE from 'three/webgpu'
import { MAT, instanced, merge } from '../../world/kit.js'
import { glazed } from '../../world/carcoat.js'
import * as oktania from './oktania.js'
import * as bassat from './bassat.js'
import * as busaru from './busaru.js'
import * as baris from './baris.js'
import * as betta from './betta.js'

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
// a lamp's glass, unlit, in one colour
export const glass = (geo, hex) => { const g = geo.clone(), c = g.attributes.color, col = new THREE.Color(hex); for (let i = 0; i < c.count; i++) c.setXYZ(i, col.r, col.g, col.b); return g }

// a model's parts: paint; rest; lamps { front, rear } (lit, meshes of their own in the traffic); blink: its right
// indicators (model +z), front and back, drawn mirrored (z scaled -1) for the left, lit while they blink; parked: the
// rest with its lamps' glass in it, unlit (pale headlamps, dark red tail lamps); head: where its headlights are, their
// front (x), height (y) and how far out each is (z), for the beams on the road; axles
export const WINDOWS = .84 // (how high the cars' windows begin: over the tyres, the grilles and the bumpers)
function model(M) {
  const rest = glazed(merge([M.rest, M.blink].filter(Boolean)), WINDOWS)
  const b = new THREE.Box3().setFromBufferAttribute(M.front.attributes.position), r = new THREE.Box3().setFromBufferAttribute(trisWhere(M.front, (x, y, z) => z > 0).attributes.position)
  return {
    paint: M.paint, rest, lamps: { front: M.front, rear: M.rear }, blink: trisWhere(M.indicators, (x, y, z) => z > 0),
    parked: merge([rest, glass(M.front, 0xd9dcd6), glass(M.rear, 0x8a1c16)]),
    head: { x: b.max.x, y: (b.min.y + b.max.y) / 2, z: (r.min.z + r.max.z) / 2 }, axles: M.AXLES,
  }
}
export const CARS = { oktania: model(oktania), bassat: model(bassat), busaru: model(busaru), baris: model(baris), betta: model(betta) }
// the traffic's, each with its lamps (old: halogen, else LED), in the order the traffic indexes them (c.mi)
// each with how often it is picked among the old cars (halogens) and among the modern ones (LEDs). Among the old cars
// the Betta is the commonest, then the Baris, then the Oktania; the Baris's shares make it half halogen, half LED, with
// the traffic's old cars about 30 % (beam.js OLD_SHARE): .3 × .33 ≈ .7 × .14
export const ROAD_MODELS = [
  { name: 'oktania', M: CARS.oktania, old: .25, led: 0 },
  { name: 'bassat', M: CARS.bassat, old: 0, led: .43 },
  { name: 'busaru', M: CARS.busaru, old: 0, led: .43 },
  { name: 'baris', M: CARS.baris, old: .33, led: .14 },
  { name: 'betta', M: CARS.betta, old: .42, led: 0 },
]
// a car's model (its index in ROAD_MODELS): an old car (halogens) or a modern one (LEDs), by u (0..1) along the shares
export function roadModel(old, u) {
  const k = old ? 'old' : 'led', sum = ROAD_MODELS.reduce((t, m) => t + m[k], 0)
  let acc = 0
  for (let i = 0; i < ROAD_MODELS.length; i++) { acc += ROAD_MODELS[i][k] / sum; if (u < acc && ROAD_MODELS[i][k] > 0) return i }
  return ROAD_MODELS.findLastIndex(m => m[k] > 0)
}
// the front lamps each model comes with, [model index, old]: the traffic keeps a lamp mesh for each (vehicles.js)
export const LAMP_SETS = ROAD_MODELS.flatMap((m, i) => [...(m.old ? [[i, true]] : []), ...(m.led ? [[i, false]] : [])])
export const lampSet = (mi, old) => LAMP_SETS.findIndex(([i, o]) => i === mi && o === old)
// (a modern car's model; an old one's, the Oktania)
export const carModel = old => old ? CARS.oktania : CARS.bassat

// (the Oktania's, by their old names: the editor, the tests)
export const carGeo = CARS.oktania.paint, carRestGeo = CARS.oktania.rest, carParkedGeo = CARS.oktania.parked
export const carLamps = CARS.oktania.lamps, carBlinkGeo = CARS.oktania.blink, CAR_HEAD = CARS.oktania.head

// the share of the parked cars that are the old model (as in the traffic: beam.js OLD_SHARE); each picked by where it
// stands, so the same car is always the same
export const PARKED_OLD = .3
const spotHash = (it, k) => {
  let h = Math.imul(Math.round(it.x * 7.3) | 0, 73856093) ^ Math.imul(Math.round(it.z * 5.1) | 0, 19349663) ^ Math.imul(k, 83492791)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
export const parkedOld = it => spotHash(it, 0) < PARKED_OLD
// a parked car's model (its index in ROAD_MODELS): the one it is given (model), or by where it stands
export const parkedModel = it => it.model ?? roadModel(parkedOld(it), spotHash(it, 1))

// the paints of the cars people come to work in
export const STAFF_COLORS = [0xd8d8d4, 0x2b2f33, 0x9aa3a8, 0x8f1d1d, 0x2f4f7a, 0xf4f4f2, 0x3e5a3a, 0xb8a27a]
// parked cars (items as kit.js instanced takes them: x, y, z, ry, s, color), each one of the road models, its paint
// and the rest together
export function carParts(items, opts) {
  const g = new THREE.Group()
  // (for whoever walks into one or jumps up on it: world/vehicletops.js parkedCars)
  g.userData.parkedCars = items
  for (const [k, { M }] of ROAD_MODELS.entries()) {
    const list = items.filter(it => parkedModel(it) === k)
    if (!list.length) continue
    g.add(instanced(M.paint, MAT.vcShiny, list, opts), instanced(M.parked, MAT.vcCar, list.map(({ color, ...it }) => it), opts))
  }
  return g
}
