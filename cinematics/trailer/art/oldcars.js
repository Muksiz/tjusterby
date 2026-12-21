// The raggare's old cars as the game has them (Tinkercad models: metres, forward +x, ground at y = 0),
// with the trailer's own paint and lamps.
import * as volvo from '../../../src/assets/vehicles/volvo.js'
import * as lada from '../../../src/assets/vehicles/lada.js'
import * as golf from '../../../src/assets/vehicles/golf.js'
import * as yank from '../../../src/assets/vehicles/yank.js'
import { filmGeometry } from './convoy.js'
import { node, form, finish, lit, mist, drum, hoop, slab, rod, oval, type, black, iron, T, PI, tau, sin, cos } from './workshop.js'

const body = finish(0xffffff, 0.34, 0.2, { vertexColors: true })
const models = Object.fromEntries(
  Object.entries({ volvo, lada, golf, yank }).map(([name, m]) => [
    name,
    Object.fromEntries(['paint', 'rest', 'front', 'rear'].map((k) => [k, filmGeometry(m[k])[0].g])),
  ]),
)

// The game's Volvo has a stub of grey tube for an exhaust under its back bumper; the trailer draws a pipe of its own
// (trimmings), so the stub's triangles come out of the model here.
function without(g, inside) {
  const flat = g.index ? g.toNonIndexed() : g
  const at = flat.attributes.position, keep = []
  for (let i = 0; i < at.count; i += 3) {
    const x = (at.getX(i) + at.getX(i + 1) + at.getX(i + 2)) / 3, y = (at.getY(i) + at.getY(i + 1) + at.getY(i + 2)) / 3, z = (at.getZ(i) + at.getZ(i + 1) + at.getZ(i + 2)) / 3
    if (!inside(x, y, z)) keep.push(i, i + 1, i + 2)
  }
  const out = new T.BufferGeometry()
  for (const [name, a] of Object.entries(flat.attributes)) {
    const arr = new a.array.constructor(keep.length * a.itemSize)
    keep.forEach((j, n) => arr.set(a.array.subarray(j * a.itemSize, (j + 1) * a.itemSize), n * a.itemSize))
    out.setAttribute(name, new T.BufferAttribute(arr, a.itemSize, a.normalized))
  }
  return out
}
models.volvo.rest = without(models.volvo.rest, (x, y, z) => x < -2.0 && y < 0.34 && z > 0.5 && z < 0.8)

// Front and rear axle (x) and the outside of the tyres (z), for the hub caps.
const wheels = { volvo: [1.45, -1.22, 0.89], lada: [1.5, -0.87, 0.81], golf: [1.2, -1.2, 0.86], yank: [1.85, -1.17, 0.88] }
const chrome = finish(0xaeb4b8, 0.3, 0.85)
const plates = { volvo: 'TJU-745', lada: 'RAG-21', golf: 'BOR-18', yank: 'USA-59' }

// How far out the body is at (x, y): the trim has to lie on a model we did not draw.
const surfaces = {}
function flank(name, x, y) {
  surfaces[name] ??= ['paint', 'rest'].map((k) => new T.Mesh(models[name][k], body))
  const ray = new T.Raycaster(new T.Vector3(x, y, 3), new T.Vector3(0, 0, -1))
  return ray.intersectObjects(surfaces[name])[0]?.point.z
}

// Trim strips, door seams, handles, mirrors, bumpers, plates and the rest of what a raggare polishes.
function trimmings(car, name, color) {
  const g = models[name].paint
  g.computeBoundingBox()
  const { min, max } = g.boundingBox
  const [front, rear] = wheels[name]
  const paint = finish(color, 0.26, 0.3)
  for (const s of [-1, 1]) {
    for (let x = min.x + 0.22; x < max.x - 0.22; x += 0.12) {
      const z = flank(name, x, 0.7)
      if (z) slab(car, chrome, x, 0.7, s * (z + 0.006), 0.125, 0.028, 0.016)
      const low = Math.abs(x - front) > 0.45 && Math.abs(x - rear) > 0.45 && flank(name, x, 0.34)
      if (low) slab(car, chrome, x, 0.34, s * (low + 0.004), 0.125, 0.05, 0.02)
    }
    const doors = [front - 0.55, front - 1.5, front - 2.35].filter((x) => x > rear + 0.1)
    for (const x of doors) {
      for (let y = 0.4; y < 0.92; y += 0.1) {
        const z = flank(name, x, y)
        if (z) slab(car, black, x, y, s * (z + 0.002), 0.012, 0.102, 0.006)
      }
      const z = flank(name, x - 0.13, 0.84)
      if (z) slab(car, chrome, x - 0.13, 0.84, s * (z + 0.014), 0.13, 0.03, 0.03, 0.01)
    }
    for (const x of [front, rear]) form(car, new T.TorusGeometry(0.39, 0.022, 8, 32, PI), chrome, x, 0.32, s * (wheels[name][2] + 0.004))
    const mx = front - 0.62,
      mz = flank(name, mx, 0.86) ?? 0.84
    rod(car, chrome, 0.012, [mx, 0.9, s * mz], [mx + 0.03, 1.0, s * (mz + 0.12)])
    oval(car, paint, mx + 0.03, 1.02, s * (mz + 0.14), 0.05, 0.055, 0.075)
    oval(car, chrome, mx - 0.01, 1.02, s * (mz + 0.14), 0.02, 0.042, 0.06)
  }
  for (const x of [front, rear])
    for (const s of [-1, 1])
      for (let j = 0; j < 8; j++) {
        const a = (tau * j) / 8
        drum(car, iron, x + 0.11 * sin(a), 0.32 + 0.11 * cos(a), s * (wheels[name][2] + 0.022), 0.022, 0.008, 'z')
      }
  for (const [x, s] of [
    [max.x, 1],
    [min.x, -1],
  ]) {
    slab(car, chrome, x + s * 0.01, 0.4, 0, 0.09, 0.1, max.z * 1.9, 0.03)
    for (const z of [-0.45, 0.45]) slab(car, black, x + s * 0.06, 0.4, z, 0.05, 0.15, 0.07, 0.015)
    const plate = type(car, plates[name], 0.52, 0.12, x + s * 0.064, 0.42, 0, '#17181a', '#e9ece8')
    plate.rotation.y = (s * PI) / 2
    plate.castShadow = false
  }
  // The exhaust: a silencer under the boot floor, and from it a thin pipe, rust-dark and sooty, that dips a little and
  // ends just inside the bumper's line, its open end black.
  const rust = finish(0x2a221d, 0.95, 0.1)
  drum(car, rust, min.x + 1.05, 0.28, 0.6, 0.075, 0.5, 'x')
  rod(car, rust, 0.024, [min.x + 0.8, 0.27, 0.62], [min.x + 0.02, 0.21, 0.65])
  drum(car, finish(0x0b0a0a, 1), min.x + 0.021, 0.21, 0.65, 0.02, 0.006, 'x')
}

// `night` lights the lamps and puts a soft glow round them.
export function oldCar(p, name, color, night = false) {
  const m = models[name],
    car = node(p)
  form(car, m.paint, finish(color, 0.26, 0.3))
  form(car, m.rest, body)
  form(car, m.front, night ? lit(0xffe6b8, 3) : finish(0xdfe4e6, 0.2, 0.4))
  form(car, m.rear, night ? lit(0xff2a18, 2) : finish(0x7a1c16, 0.3))
  const [front, rear, side] = wheels[name]
  for (const x of [front, rear])
    for (const s of [-1, 1]) {
      drum(car, chrome, x, 0.32, s * (side + 0.008), 0.17, 0.02, 'z')
      hoop(car, 0x55585c, x, 0.32, s * (side + 0.012), 0.26, 0.022)
    }
  trimmings(car, name, color)
  if (night) {
    m.front.computeBoundingBox()
    const { max } = m.front.boundingBox
    for (const s of [-1, 1]) {
      const glow = mist(car, 0xffd9a0, max.x + 0.08, max.y - 0.08, s * (max.z - 0.12), 0.9, 0.55, 0.55)
      glow.material.blending = T.AdditiveBlending
    }
  }
  return car
}
