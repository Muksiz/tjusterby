import { mood, confetti, partyHat } from '../art/dream.js'
import { countryBus } from '../art/transit.js'
import { rackFurniture } from '../art/municipality.js'
import {
  T,
  PI,
  tau,
  sin,
  cos,
  cream,
  black,
  iron,
  steel,
  light,
  node,
  slab,
  drum,
  rod,
  lit,
  shot,
  E,
  instances,
  finish,
  type,
} from '../art/workshop.js'

function servers(e, odd) {
  const p = e.set('room', 'inside')
  mood(e, 'candy')
  e.bloom = 0.2
  e.scene.fog.density = odd ? 0.006 : 0.012
  const count = odd ? 86 : 14
  const lanes = odd ? [-1, 1] : [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]
  slab(p, finish(0xffd9e4, 0.2, 0.1), 0, -0.071, -47, 54, 0.142, 140)
  slab(p, 0xfff3df, 0, odd ? 3.27 : 6.37, -47, 54, 0.146, 140)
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
    return new T.Color().setHSL(((i % count) * 0.07) % 1, 0.75, 0.74)
  })
  const rack = (o, i) => {
    loc(o, Math.floor(i / 16))
    o.position.y = 0.141 + (i % 16) * 0.153
  }
  instances(rows, new T.BoxGeometry(0.077, 0.127, 1.213).translate(-0.544, 0, 0), 0xfff6ea, n * 16, rack)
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
  instances(rows, new T.BoxGeometry(0.024, 0.024, 0.48).translate(-0.59, 0, -0.217), 0x7fb8d8, n * 16, rack)
  for (let i = 0; i < 16; i++) {
    slab(p, lit(0xfff4d8, 1.2), 0, 3.161, 10 - 5.8 * i, 1.142, 0.063, 0.12)
    if (!odd) slab(p, lit(0xfff4d8), 0, 5.342, 8.52 - i * 2.7, 28, 0.044, 0.094)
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
  slab(chair, 0xff6a5a, 0, 0.537, 0, 0.69, 0.15, 0.649, 0.073)
  slab(chair, 0xff6a5a, 0, 1.012, -0.29, 0.625, 0.87, 0.134, 0.063).rotation.x = -0.159
  for (const s of [-1, 1]) {
    rod(chair, iron, 0.021, [0.292 * s, 0.53, 0], [0.337 * s, 0.782, 0])
    slab(chair, black, 0.339 * s, 0.785, 0, 0.064, 0.043, 0.384, 0.02)
  }
  light(p, 0xfff0d8, 14, 0.4, 2.87, -41.71)
  light(p, 0xff963a, 3, -0.6, 1.86, -40.91)
  for (let i = 0; i < 9; i++)
    light(p, 0xfff2dc, odd ? 7 : 12, odd ? 0 : (i - 4) * 4, odd ? 2.9 : 4.8, odd ? 7 - 6 * i : 9)
  partyHat(chair, 0, 1.42, -0.36, 0.34, 1)
  const paper = confetti(p, odd ? [0, 1.6, -41] : [0, 3.4, 10], odd ? [3, 3.2, 6] : [22, 6, 9], 360)
  return (cam, u, t, beat) => {
    paper(t, odd ? E(u, 0.7, 0.8) : 1)
    const thump = 0.8 + 0.8 * cos(tau * beat)
    leds.forEach((v, i) =>
      v.color
        .set([0xff4f6a, 0xffb000, 0x18b86a, 0x2a8cff][i])
        .multiplyScalar(
          0.36 + (odd ? E(u, 0.08, 0.79) * thump : 0) + (0.63 + 0.6 * cos(t * 16 + i * 13)) * (odd ? 1 - u : 1),
        ),
    )
    if (odd) {
      const z = 8 - 46.14 * u
      rows.scale.z = 1 + u * 0.85
      chair.rotation.y = beat * PI
      chair.position.y = 0.16 * Math.abs(sin(beat * PI))
      shot(cam, [0.141 * sin(u * tau), 1.416 - 0.49 * u, z], [0, 1.07, -43], 46 - 13 * u)
    } else shot(cam, [-10 + u * 17, 4.87 - 2 * E(u), 17.57 - 2 * u], [2 + u * 1.117, 1.1, 8], 49)
  }
}
export function ghosts(env, id) {
  if (id === 'racks' || id === 'pulse') return servers(env, id === 'pulse')
  if (id === 'lastbus') {
    const p = env.set('clear', 'grass')
    mood(env, 'sunny')
    slab(p, iron, 0, 0.12, -2.52, 71, 0.34, 4.01)
    drum(p, steel, -1.936, 1.41, 0.2, 0.04, 2.42)
    type(p, '848  TJUSTERBY', 2.24, 0.492, -1.936, 2.55, 0.269, 'white', '#17365e')
    slab(p, cream, -1.93, 1.571, 0.255, 0.681, 0.916, 0.048)
    for (let i = 0; i < 11; i++) slab(p, 0xb5b6b5, -1.93, 1.254 + i * 0.064, 0.281, 0.523, 0.002, 0.003)
    const bus = node(p)
    const open = countryBus(bus)
    return (cam, u) => {
      bus.position.set(-15 + 12.14 * (1 - (1 - Math.min(1, u / 0.568)) ** 2), 0.29, -2.259)
      open(E(u, 0.55, 0.748))
      const push = E(u, 0.68, 1)
      shot(
        cam,
        [-1.1 + 1.5 * u + 0.371 * push, 1.683 + 0.339 * push, 5.791 - 1.69 * u - 3.328 * push],
        [-0.81 + 1.371 * E(u, 0.42, 0.89), 1.97 + 0.331 * push, -0.61 - 0.748 * push],
        39 + 7 * push,
      )
    }
  }
}
