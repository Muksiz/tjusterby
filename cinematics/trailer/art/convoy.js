// The map's Tinkercad models share a coordinate system. Separate the wheel parts
// before batching so the tyres, hubs and lug nuts rotate about the same axle.
import * as cab from '../../../src/assets/vehicles/tanker-cab.js'
import * as tank from '../../../src/assets/vehicles/tanker-cab-trailer.js'
import tractorShapes from '../../../src/assets/vehicles/tanker-cab.shapes.js'
import trailerShapes from '../../../src/assets/vehicles/tanker-cab-trailer.shapes.js'
import { T, slab, node, form, finish, lit, drum, iron, steel, tau, sin, cos } from './workshop.js'

// The quantized export includes collapsed faces. A zero normal on even one
// fragment can poison the bloom mip chain, so omit those triangles here.
export function filmGeometry(source, classify = () => 0, hubY = 0.501) {
  const groups = new Map()
  const { normal, position } = source.attributes
  for (let k = 0; k < position.count; k += 3) {
    if (!normal.getX(k) && !normal.getY(k) && !normal.getZ(k)) continue
    const x = classify(k, position.getX(k))
    if (x == null) continue
    if (!groups.has(x)) groups.set(x, [])
    groups.get(x).push(k, k + 1, k + 2)
  }
  return Array.from(groups, ([x, indices]) => {
    const g = new T.BufferGeometry()
    for (const [name, a] of Object.entries(source.attributes)) {
      const buffer = new Float32Array(indices.length * 3)
      indices.forEach((v, i) => buffer.set(a.array.subarray(v * 3, v * 3 + 3), i * 3))
      g.setAttribute(name, new T.BufferAttribute(buffer, 3))
    }
    if (x) g.translate(-x, -hubY, 0)
    return { x, g }
  })
}
function separate(model, shapes, wheelParts) {
  let part = 1,
    end = shapes.body1.f.length
  return filmGeometry(model.rest, (k, x) => {
    while (k >= end) end += shapes['body' + ++part].f.length
    if (!wheelParts.includes(part)) return 0
    if (model === cab) return x > 4 ? cab.AXLES[0] : cab.AXLES[1]
    return cab.TRAILER_AXLE + (x > cab.TRAILER_AXLE ? 0.615 : -0.615)
  })
}
// Wheel parts (rims, tyres, hubs) by their number in the export: a re-import can renumber them.
const parts = [...separate(cab, tractorShapes, [10, 11, 14]), ...separate(tank, trailerShapes, [7, 8])]
const paint = filmGeometry(cab.paint)[0].g
const lights = [cab.front, cab.rear, cab.blink, tank.rear, tank.blink].map((g) => filmGeometry(g)[0].g)
const body = finish(0xffffff, 0.38, 0.16, { vertexColors: true })
export function naste(p) {
  const truck = node(p)
  truck.name = 'Näste'
  const wheels = []
  for (const { x, g } of parts) {
    const axle = form(truck, g, body, x, x ? 0.501 : 0, 0)
    if (!x) continue
    wheels.push(axle)
    axle.name = 'axle'
    for (const s of [-1, 1]) {
      drum(axle, steel, 0, 0, s * 1.325, 0.192, 0.035, 'z')
      // A valve and inspection stripe break rotational symmetry at 24 fps.
      slab(axle, 0xd7b761, 0.239, 0, s * 1.332, 0.079, 0.031, 0.014)
      for (let j = 0; j < 6; j++) {
        const a = (tau * j) / 6
        drum(axle, iron, 0.143 * sin(a), 0.143 * cos(a), s * 1.348, 0.023, 0.023, 'z')
      }
    }
  }
  form(truck, paint, finish(0x35559d, 0.28, 0.26))
  form(truck, lights[0], lit(0xfff0cc, 3))
  for (const i of [1, 3]) {
    form(truck, lights[i + 1], lit(0xffa438, 1.3))
    form(truck, lights[i], lit(0xed3121))
  }
  return (x) => {
    truck.position.set(x, 0.052, 1.5)
    for (const w of wheels) w.rotation.z = -x / 0.501
  }
}
