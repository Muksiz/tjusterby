import { cabin } from './pasture.js'
import {
  T,
  PI,
  tau,
  cos,
  sin,
  cream,
  red,
  black,
  iron,
  steel,
  glass,
  finish,
  lit,
  form,
  node,
  slab,
  oval,
  drum,
  hoop,
  rod,
  tube,
  instances,
  surface,
  light,
  mist,
} from './workshop.js'
const rubber = finish(0x161516, 0.86),
  rim = finish(0xd0d2cf, 0.26, 0.7)
const alloys = new T.TorusGeometry(0.24, 0.081, 22, 56)
const shell = surface(92, 32, (u, v) => {
  const x = 4.26 * (u - 0.5),
    q = PI * (v - 0.5)
  const hood = 0.76 + 0.08 * cos(x * 1.6) + 0.124 * Math.exp(-(((x - 1.42) / 0.51) ** 2))
  const w = 0.85 - 0.114 * Math.abs(2 * u - 1) ** 8 + 0.032 * sin(3 * x) ** 2
  return [x, hood - 0.24 * Math.abs(sin(q)) ** 8, w * sin(q)]
})
export function wheel(p, x, r, z, heavy = false) {
  const w = node(p, x, r, z),
    s = Math.sign(z)
  w.scale.setScalar(r / 0.321)
  form(w, alloys, rubber)
  drum(w, rim, 0, 0, 0, 0.187, 0.139, 'z')
  hoop(w, iron, 0, 0, 0.072 * s, 0.156, 0.014)
  for (let j = 0; j < 9; j++) {
    const a = (tau * j) / 9
    oval(w, iron, 0.112 * cos(a), 0.112 * sin(a), 0.069 * s, 0.037, 0.021, 0.006).rotation.z = a
  }
  drum(w, rim, 0, 0, 0.08 * s, 0.058, 0.032, 'z')
  if (heavy) {
    instances(w, new T.BoxGeometry(0.061, 0.047, 0.21), rubber, 30, (o, i) => {
      const a = (i * tau) / 30
      o.position.set(0.298 * sin(a), 0.298 * cos(a), 0)
      o.rotation.set(0, 0.27, -a)
    })
  }
  return w
}
const paints = [0x304550, 0xa42916, 0x405e56, 0xc0ad87, 0x353544, 0x6a747a].map(
  (color) => new T.MeshPhysicalMaterial({ color, metalness: 0.4, roughness: 0.27, clearcoat: 1 }),
)
export function auto(p, index = 1, kind = 'saloon') {
  const car = node(p),
    m = paints[index % paints.length],
    open = kind === 'open',
    golf = kind === 'golf'
  const wheels = []
  form(car, shell, m).material.side = T.DoubleSide
  slab(car, m, 0, 0.451, 0, 4.14, 0.405, 1.666, 0.126)
  slab(car, iron, 0, 0.227, 0, 3.98, 0.126, 1.54)
  for (const s of [-1, 1]) {
    for (const a of [-1, 1]) {
      wheels.push(wheel(car, 1.352 * s, 0.326, 0.823 * a))
      hoop(car, black, 1.352 * s, 0.328, 0.816 * a, 0.336, 0.016)
    }
    slab(car, m, 0, 0.66, s * 0.81, 3.99, 0.276, 0.091, 0.042)
    slab(car, steel, 0, 0.512, s * 0.852, 3.95, 0.024, 0.021)
    slab(car, steel, -0.422, 0.694, s * 0.866, 0.17, 0.029, 0.017)
    oval(car, m, 0.634, 0.876, s * 0.934, 0.084, 0.052, 0.086)
    slab(car, black, 0, 0.258, s * 0.834, 1.986, 0.105, 0.04)
    slab(car, iron, s * 2.045, 0.324, 0, 0.172, 0.12, 1.652, 0.049)
    slab(car, s === 1 ? steel : iron, s * 2.138, 0.334, 0, 0.017, 0.041, 1.58)
    slab(car, golf ? iron : lit(0xffebc3, 1.3), 2.073, 0.552, 0.57 * s, 0.084, 0.146, 0.414, 0.038)
    slab(car, lit(0xde2409, 1.12), -2.073, 0.534, s * 0.573, 0.081, 0.168, 0.433, 0.026)
  }
  for (let i = 0; i < 8; i++) slab(car, iron, 2.109, 0.46 + i * 0.026, 0, 0.021, 0.019, 0.682)
  slab(car, cream, 2.143, 0.329, 0, 0.019, 0.089, 0.42)
  const windshield = open ? glass : finish(0x263a42, 0.13, 0.51)
  slab(car, windshield, 0.765, 1.052, 0, 0.018, 0.821, 1.51).rotation.z = 0.745
  for (const s of [-1, 1]) rod(car, steel, 0.025, [1.056, 0.76, s * 0.773], [0.491, 1.35, s * 0.731])
  slab(car, steel, 0.49, 1.35, 0, 0.055, 0.036, 1.509)
  if (!open) {
    const tail = golf ? -1.812 : -1.217
    slab(car, m, (tail + 0.48) / 2, 1.374, 0, 0.48 - tail, 0.098, 1.51, 0.045)
    slab(car, windshield, tail * 0.48, 1.065, 0, 0.91 - tail, 0.512, 1.461, 0.08)
    for (const a of [-1, 1]) {
      slab(car, m, -0.56, 1.071, a * 0.726, 0.067, 0.599, 0.045)
      rod(car, m, 0.077, [tail - 0.15, 0.764, a * 0.71], [tail, 1.359, a * 0.71])
      slab(car, steel, -0.474, 0.81, a * 0.75, 2.684, 0.015, 0.022)
    }
  } else {
    for (const s of [-1, 1]) {
      slab(car, 0x52241a, -0.477, 0.85, s * 0.39, 0.115, 0.556, 0.618, 0.048)
      slab(car, m, 0, 0.813, s * 0.803, 2.83, 0.078, 0.115, 0.033)
    }
    slab(car, 0x532519, -1.47, 0.853, 0, 0.172, 0.541, 1.493, 0.072)
    slab(car, black, 0.604, 0.845, 0, 0.34, 0.183, 1.502, 0.07)
    hoop(car, iron, 0.368, 0.949, 0.393, 0.187, 0.018, 'x')
    for (let i = 0; i < 3; i++)
      rod(
        car,
        iron,
        0.011,
        [0.368, 0.949, 0.393],
        [0.368, 0.949 + 0.183 * cos((i * tau) / 3), 0.393 + 0.183 * sin((i * tau) / 3)],
      )
  }
  return {
    car,
    spin: (d) =>
      wheels.forEach((w) => {
        w.rotation.z = -d / 0.326
      }),
  }
}
export function tractor(p, index = 2) {
  const machine = node(p),
    m = paints[index],
    wheels = []
  slab(machine, iron, 0, 0.716, 0, 3.21, 0.323, 1.01, 0.087)
  slab(machine, m, 0.94, 1.219, 0, 1.768, 0.85, 1.134, 0.163)
  slab(machine, black, 1.82, 1.195, 0, 0.035, 0.68, 0.886)
  for (let j = -7; j <= 7; j++) slab(machine, steel, 1.84, 1.2, j * 0.055, 0.034, 0.64, 0.018)
  slab(machine, m, -0.681, 2.699, 0, 1.925, 0.137, 1.791, 0.048)
  for (const s of [-1, 1]) {
    wheels.push(wheel(machine, -0.981, 0.808, s * 0.944, true), wheel(machine, 1.257, 0.53, s * 0.84, true))
    slab(machine, m, -0.932, 1.68, s * 0.938, 1.8, 0.082, 0.676)
    for (const x of [-1.48, 0.093]) rod(machine, iron, 0.044, [x, 1, s * 0.738], [x, 2.654, s * 0.738])
    drum(machine, lit(cream, 3), 1.853, 1.437, s * 0.414, 0.097, 0.083, 'x')
  }
  slab(machine, glass, 0.058, 2.013, 0, 0.025, 1.174, 1.48)
  drum(machine, iron, 0.818, 2.042, 0.351, 0.062, 1.34)
  tube(machine, iron, 0.056, [0.818, 2.562, 0.351], [0.804, 2.784, 0.351], [0.653, 2.835, 0.351])
  slab(machine, black, -1.213, 1.572, 0, 0.152, 0.768, 0.764, 0.074)
  const blink = cabin(machine, m)
  return {
    machine,
    drive: (d, t) => {
      blink(t)
      for (const w of wheels) w.rotation.z = -d / w.position.y
    },
  }
}
export function lorry(p, dump = false) {
  const truck = node(p)
  slab(truck, iron, 0, 0.741, 0, 8.2, 0.398, 1.986)
  const m = paints[dump ? 3 : 0]
  slab(truck, m, 3.057, 1.876, 0, 2.184, 2.75, 2.43, 0.167)
  slab(truck, finish(0x152535, 0.16, 0.34), 4.134, 2.385, 0, 0.053, 0.958, 2.199, 0.022)
  for (let i = 0; i < 9; i++) slab(truck, iron, 4.166, 1.02 + i * 0.083, 0, 0.03, 0.063, 1.83)
  for (const s of [-1, 1]) {
    slab(truck, black, 3.212, 2.39, s * 1.218, 1.626, 0.966, 0.034)
    slab(truck, lit(cream, 1.8), 4.143, 0.778, s * 0.903, 0.136, 0.227, 0.495)
    for (const x of [-3.23, -2.015, 3.162]) wheel(truck, x, 0.558, s * 1.038)
  }
  const bed = node(truck, -4.01, 1.021, 0)
  if (dump) {
    slab(bed, iron, 2.918, 0.048, 0, 5.847, 0.169, 2.352)
    for (const s of [-1, 1]) {
      slab(bed, 0xbc6c1a, 2.9, 0.839, s * 1.123, 5.832, 1.624, 0.133)
      for (let i = 0; i < 8; i++) slab(bed, m, 0.303 + 0.731 * i, 0.842, s * 1.224, 0.111, 1.577, 0.091)
    }
  } else {
    drum(bed, steel, 2.917, 1.131, 0, 1.145, 5.724, 'x')
    for (let j = 0; j < 6; j++) hoop(bed, iron, 0.46 + j, 1.13, 0, 1.147, 0.026, 'x')
    for (const s of [-1, 1]) oval(bed, steel, 2.917 + s * 2.842, 1.132, 0, 0.175, 1.138, 1.138)
  }
  return { truck, bed }
}
export function highway(p, len = 540) {
  const road = finish(0x343338, 0.62)
  slab(p, road, 0, 0.006, 0, len, 0.107, 7.8)
  for (let s = -1; s <= 1; s += 2) slab(p, cream, 0, 0.061, s * 3.59, len, 0.005, 0.107)
  instances(p, new T.BoxGeometry(3, 0.004, 0.137), cream, Math.floor(len / 7), (o, i) => {
    o.position.set(i * 7 - len / 2, 0.063, 0)
  })
}
export function lamps(p, x, y, z, beams = true) {
  for (const s of [-1, 1]) {
    const h = mist(p, 0xffdcae, x, y, z + s * 0.618, 0.5, 0.42, 0.3)
    h.material.blending = T.AdditiveBlending
    if (beams) light(p, 0xffdc9e, 2.5, x + 1.3, y, z + s * 0.618)
  }
}
export function viaduct(p, y, rail) {
  slab(p, 0x757373, 0, y - 0.532, 0, 243, 1, 8)
  for (let i = -6; i <= 6; i++) {
    const x = i * 18
    for (const s of [-1, 1]) {
      drum(p, 0x857a71, x, (y - 2) / 2, 2.63 * s, 0.72, y + 1)
      slab(p, 0xb9ac9f, x, y - 1.358, 0, 3.22, 0.84, 7.91, 0.197)
      if (rail) {
        tube(p, 0x863a2b, 0.249, [x - 9, y, 3.17 * s], [x, y + 5.73, 3.17 * s], [x + 9, y, 3.17 * s])
        for (let j = -4; j <= 4; j++)
          rod(p, iron, 0.044, [x + j * 1.75, y, 3.17 * s], [x + j * 1.75, y + 5.75 - 0.177 * j * j, 3.17 * s])
      }
    }
  }
  if (!rail) {
    for (const s of [-1, 1]) {
      slab(p, steel, 0, y + 0.706, s * 3.934, 240, 0.146, 0.107)
      instances(p, new T.BoxGeometry(0.081, 0.81, 0.083), iron, 120, (o, i) => {
        o.position.set(2 * i - 120, y + 0.36, s * 3.934)
      })
    }
  }
}
export function refinery(p) {
  const flare = node(p, -8, 0, 0)
  for (let i = -6; i <= 6; i++) {
    const x = i * 6,
      h = 14 + 6 * cos(9 * i)
    drum(p, steel, x, h / 2, -5, 0.81, h)
    for (let j = 1; j < h; j += 1.98) {
      drum(p, j % 4 > 2 ? red : cream, x, j, -5, 0.824, 1.75)
      drum(p, iron, x, j - 0.74, -5, 1.293, 0.112)
      hoop(p, steel, x, j - 0.099, -5, 1.25, 0.04, 'y')
    }
    drum(p, 0xb2b1ab, x, 2.98, 3, 2.81, 6)
    oval(p, steel, x, 5.922, 3, 2.83, 0.467, 2.83)
    for (let j = 0; j < 4; j++) {
      tube(
        p,
        steel,
        0.131,
        [x + j * 0.437, 1, -1],
        [x + j * 0.437, 8 + j, -1],
        [x + 2, 9 + j, -1],
        [x + 4, 9 + j, -1],
        [x + 5, 4, -1],
      )
      slab(p, lit(0xffc07a, 1.5), x + j * 1.427, 6.51, 0.44, 0.143, 0.173, 0.219)
    }
  }
  drum(flare, iron, 0, 12, 0, 0.433, 24)
  for (const s of [-1, 1]) rod(flare, steel, 0.037, [0, 20, 0], [s * 7, 0, 1])
}
export function train(p) {
  const set = node(p)
  for (let j = 0; j < 5; j++) {
    const x = -j * 13
    slab(set, cream, x, 2.156, 0, 12.912, 3.32, 2.868, 0.354)
    for (const s of [-1, 1]) {
      slab(set, red, x, 1.181, s * 1.443, 12.65, 0.462, 0.037)
      for (let i = -4; i <= 4; i++) slab(set, 0x1d343b, x + i * 1.317, 2.44, s * 1.431, 1.125, 1.267, 0.055, 0.023)
      for (const a of [-1, 1]) drum(set, iron, x + 4.49 * a, 0.452, 1.13 * s, 0.446, 0.317, 'z')
    }
  }
  slab(set, black, 6.443, 2.674, 0, 0.061, 1.28, 2.524)
  for (const s of [-1, 1]) drum(set, lit(cream, 1.8), 6.434, 1.327, s * 0.93, 0.168, 0.084, 'x')
  return set
}
