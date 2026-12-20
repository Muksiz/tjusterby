import { mood, gloss } from '../art/dream.js'
import { rackFurniture } from '../art/municipality.js'
import {
  T,
  PI,
  tau,
  sin,
  cos,
  black,
  iron,
  steel,
  light,
  node,
  slab,
  drum,
  tube,
  rod,
  lit,
  shot,
  E,
  instances,
  finish,
} from '../art/workshop.js'

function servers(e, odd) {
  const p = e.set('room', 'inside')
  mood(e, 'pale')
  e.scene.fog.color.setHex(0x8a98a2)
  e.ambient = 0.28
  e.bloom = 0.16
  e.scene.fog.density = odd ? 0.0085 : 0.012
  const count = odd ? 86 : 14
  const lanes = odd ? [-1, 1] : [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]
  if (odd) {
    const floor = finish(0x525a60, 0.22, 0.14)
    floor.opacity = 0.72
    gloss(p, 0, 0, -47, 8, 140, floor, 0x86929a)
  } else {
    slab(p, finish(0x8d9499, 0.24, 0.1), 0, -0.071, -47, 54, 0.142, 140)
  }
  slab(p, 0xb9bcbb, 0, odd ? 3.27 : 6.37, -47, 54, 0.146, 140)
  const rows = node(p)
  rackFurniture(p, odd)
  const base = lit(0x4bddff, 2.1),
    amber = lit(0xf99621, 2.3)
  const leds = []
  const loc = (m, i) => {
    const s = lanes[Math.floor(i / count)]
    m.position.set(Math.sign(s) * (1.56 + (Math.abs(s) - 1) * 3.11), 1.29, 11 - 1.34 * (i % count))
    m.rotation.y = s > 0 ? 0 : PI
  }
  const n = lanes.length * count
  instances(rows, new T.BoxGeometry(1.088, 2.58, 1.274), finish(0xffffff, 0.5), n, (m, i) => {
    loc(m, i)
    return new T.Color().setScalar(0.16 + 0.05 * ((i * 7) % 3))
  })
  const rack = (o, i) => {
    loc(o, Math.floor(i / 16))
    o.position.y = 0.141 + (i % 16) * 0.153
  }
  instances(rows, new T.BoxGeometry(0.077, 0.127, 1.213).translate(-0.544, 0, 0), 0x3d4449, n * 16, rack)
  for (let b = 0; b < 4; b++) {
    const mat = b === 0 ? amber : base.clone()
    leds.push(mat)
    instances(
      rows,
      new T.BoxGeometry(0.032, 0.023, 0.042).translate(-0.597, 0, 0.281 + 0.082 * b),
      mat,
      n * 16,
      rack,
    ).castShadow = false
  }
  instances(rows, new T.BoxGeometry(0.024, 0.024, 0.48).translate(-0.59, 0, -0.217), 0x59666e, n * 16, rack)
  for (let i = 0; i < 16; i++) {
    slab(p, lit(0xfff4e4, 1), 0, 3.161, 10 - 5.8 * i, 1.142, 0.063, 0.12)
    if (!odd) slab(p, lit(0xfff4d8), 0, 5.342, 8.52 - i * 2.7, 28, 0.044, 0.094)
  }
  // Per-server drive sleds, vent slots, handles and a service tag.
  const repeat = (m, w, h, d, x, y, z, copies = 1, step = 0) => {
    instances(rows, new T.BoxGeometry(w, h, d).translate(x, y, z), m, n * 16 * copies, (o, i) => {
      rack(o, Math.floor(i / copies))
      o.position.z += step * (i % copies)
    }).castShadow = false
  }
  repeat(black, 0.022, 0.079, 0.084, -0.596, 0, -0.469, 8, 0.096)
  repeat(steel, 0.026, 0.015, 0.065, -0.609, -0.023, -0.469, 8, 0.096)
  repeat(iron, 0.041, 0.105, 0.023, -0.61, 0, -0.568, 2, 1.137)
  repeat(0xe4ddca, 0.012, 0.029, 0.094, -0.604, 0.026, 0.177)
  // Patch leads drop in bundles between adjacent units. Keep the cable runs in rack space.
  for (const s of [-1, 1])
    for (let i = 0; i < (odd ? 26 : 6); i++) {
      const z = 11 - 1.34 * i
      for (let k = 0; k < 6; k++) {
        const y = 0.141 + 0.306 * k
        tube(
          rows,
          [0xc8902b, 0x2358a2, 0x174139][(i + k) % 3],
          0.009,
          [s * 0.96, y, z + 0.23],
          [s * 0.842, y - 0.044, z + 0.37],
          [s * 0.796, y + 0.049, z + 0.47],
          [s * 0.96, y + 0.153, z + 0.39],
        )
      }
    }
  const chair = node(p, 0, 0, -42)
  chair.visible = odd
  drum(chair, steel, 0, 0.3, 0, 0.042, 0.546)
  for (let j = 0; j < 5; j++) {
    const leg = node(chair)
    leg.rotation.y = (j * tau) / 5
    rod(leg, steel, 0.024, [0, 0.171, 0], [0.337, 0.081, 0])
    drum(leg, black, 0.33, 0.051, 0, 0.057, 0.062, 'z')
  }
  slab(chair, 0x3a3d40, 0, 0.537, 0, 0.69, 0.15, 0.649, 0.073)
  slab(chair, 0x3a3d40, 0, 1.012, -0.29, 0.625, 0.87, 0.134, 0.063).rotation.x = -0.159
  for (const s of [-1, 1]) {
    rod(chair, iron, 0.021, [0.292 * s, 0.53, 0], [0.337 * s, 0.782, 0])
    slab(chair, black, 0.339 * s, 0.785, 0, 0.064, 0.043, 0.384, 0.02)
  }
  light(p, 0xfff0d8, 8.5, 0.4, 2.87, -41.71)
  light(p, 0xffc08a, 2.4, -0.6, 1.86, -40.91)
  for (let i = 0; i < 9; i++)
    light(p, 0xfff2dc, odd ? 2.2 : 5, odd ? 0 : (i - 4) * 4, odd ? 2.9 : 4.8, odd ? 7 - 6 * i : 9)
  return (cam, u, t, beat) => {
    const thump = 0.8 + 0.8 * cos(tau * beat)
    leds.forEach((v, i) =>
      v.color
        .set([0xd98a30, 0x4fa6d8, 0x4fa6d8, 0x58b890][i])
        .multiplyScalar(0.5 + (odd ? 0.35 * E(u, 0.08, 0.79) * thump : 0) + 0.25 * cos(t * 5 + i * 13)),
    )
    if (odd) {
      // Brake before the chair so the last few frames do not rush past it.
      const k = u + 0.42 * u * u * (1 - u)
      rows.scale.z = 1 + k * 0.85
      chair.rotation.y = 0.35
      shot(cam, [0.11 * sin(k * tau), 1.416 - 0.49 * k, 8 - 45.4 * k], [0, 1.07, -43], 46 - 13 * k)
    } else shot(cam, [-10 + u * 17, 4.87 - 2 * E(u), 17.57 - 2 * u], [2 + u * 1.117, 1.1, 8], 49)
  }
}
export function ghosts(env, id) {
  if (id === 'racks' || id === 'pulse') return servers(env, id === 'pulse')
}
