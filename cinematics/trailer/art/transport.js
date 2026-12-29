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
  type,
} from './workshop.js'
import { wear, markers, tufts, blooms } from './kit.js'
const rubber = finish(0x161516, 0.86),
  rim = finish(0xd0d2cf, 0.26, 0.7)
const alloys = new T.TorusGeometry(0.24, 0.081, 22, 56)
function bodyPanel(u, v) {
  const x = 4.26 * (u - 0.5),
    q = PI * (v - 0.5)
  const hood = 0.76 + 0.08 * cos(x * 1.6) + 0.124 * Math.exp(-(((x - 1.42) / 0.51) ** 2))
  const w = 0.85 - 0.114 * Math.abs(2 * u - 1) ** 8 + 0.032 * sin(3 * x) ** 2
  return [x, hood - 0.24 * Math.abs(sin(q)) ** 8, w * sin(q)]
}
const shell = surface(92, 32, bodyPanel)
// Leave the cabin open between the rear deck and the windscreen.
const bonnet = surface(26, 32, (u, v) => bodyPanel(.72 + .28 * u, v))
const boot = surface(17, 32, (u, v) => bodyPanel(.18 * u, v))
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
  form(car, open ? bonnet : shell, m).material.side = T.DoubleSide
  if (open) form(car, boot, m)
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
      const seat = node(car, -.425, .725, s * .39)
      slab(seat, 0x492523, .265, -.035, 0, .56, .12, .59, .055)
      slab(seat, 0x52241a, 0, .16, 0, .12, .47, .59, .05).rotation.z = .14
      slab(seat, 0x422021, -.045, .46, 0, .14, .16, .34, .05)
      slab(car, m, 0, 0.813, s * 0.803, 2.83, 0.078, 0.115, 0.033)
    }
    slab(car, 0x532519, -1.47, 0.853, 0, 0.172, 0.541, 1.493, 0.072)
    slab(car, black, 0.604, 0.845, 0, 0.34, 0.183, 1.502, 0.07)
    hoop(car, iron, 0.368, 0.949, -0.393, 0.187, 0.018, 'x')
    for (let i = 0; i < 3; i++)
      rod(
        car,
        iron,
        0.011,
        [0.368, 0.949, -0.393],
        [0.368, 0.949 + 0.183 * cos((i * tau) / 3), -0.393 + 0.183 * sin((i * tau) / 3)],
      )
  }
  // door seams and handles, wipers, plates, mud flaps and exhaust
  for (const s of [-1, 1]) {
    for (const x of [-1.05, -0.12, 0.78]) slab(car, black, x, 0.55, s * 0.858, 0.012, 0.4, 0.008)
    for (const x of [-0.86, 0.08]) slab(car, steel, x, 0.72, s * 0.868, 0.14, 0.03, 0.028, 0.01)
    for (const x of [-1.78, 0.92]) slab(car, black, x, 0.19, s * 0.82, 0.03, 0.2, 0.2)
    if (!open) rod(car, black, 0.011, [1.02, 0.83, s * 0.34], [0.72, 1.13, s * 0.62])
  }
  for (const s of [-1, 1]) {
    const plate = type(car, 'TJU-' + (112 + index * 87), 0.44, 0.11, s * 2.156, 0.4, 0, '#17181a', '#e9ece8')
    plate.rotation.y = (s * PI) / 2
  }
  drum(car, iron, -2.14, 0.22, 0.52, 0.04, 0.24, 'x')
  if (!open) {
    hoop(car, iron, 0.42, 0.96, -0.36, 0.17, 0.016, 'x')
    for (const z of [-0.36, 0.36]) slab(car, iron, -0.1, 0.98, z, 0.14, 0.42, 0.42, 0.05)
  }
  return {
    car,
    wheels,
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
  // front weights, hitch, number plate, hydraulic lines and the muddy work lamps
  for (let j = -3; j <= 3; j++) slab(machine, iron, 1.99, 0.74, j * 0.13, 0.22, 0.36, 0.11, 0.025)
  rod(machine, iron, 0.05, [-1.6, 0.62, 0], [-2.05, 0.5, 0])
  hoop(machine, iron, -2.1, 0.49, 0, 0.09, 0.025, 'y')
  for (const s of [-1, 1]) {
    rod(machine, iron, 0.035, [-1.55, 1.05, s * 0.4], [-2, 0.56, s * 0.46])
    tube(machine, black, 0.018, [-1.5, 1.3, s * 0.18], [-1.95, 1.05, s * 0.24], [-1.9, 0.6, s * 0.3])
    slab(machine, red, -1.86, 1.55, s * 0.9, 0.05, 0.16, 0.22, 0.02)
    oval(machine, lit(0xd97a1c, 0.8), -1.86, 1.69, s * 0.9, 0.04, 0.05, 0.05)
    slab(machine, black, 0.1, 0.72, s * 0.72, 0.6, 0.44, 0.34, 0.08)
    drum(machine, steel, 0.24, 0.96, s * 0.72, 0.05, 0.05)
  }
  for (let i = 0; i < 70; i++)
    oval(
      machine,
      0x4a3c2a,
      -1.7 + ((i * 0.618) % 1) * 3.4,
      0.62 + ((i * 0.414) % 1) * 0.5,
      (i % 2 ? 1 : -1) * 0.575,
      0.03 + 0.025 * (i % 3),
      0.022,
      0.008,
    )
  type(machine, 'TJU-' + (20 + index * 13), 0.42, 0.14, 1.852, 0.86, 0, '#17181a', '#e9ece8').rotation.y = PI / 2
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
  // mirrors, stacks, tanks, steps, flaps, roof lamps and rear lights
  for (const s of [-1, 1]) {
    rod(truck, iron, 0.03, [3.9, 2.9, s * 1.22], [4.2, 2.8, s * 1.52])
    slab(truck, black, 4.2, 2.5, s * 1.54, 0.1, 0.62, 0.26, 0.04)
    drum(truck, steel, 1.82, 2.2, s * 0.92, 0.11, 2.7)
    for (let i = 0; i < 6; i++) hoop(truck, iron, 1.82, 1.3 + i * 0.12, s * 0.92, 0.135, 0.014, 'y')
    drum(truck, steel, 0.9, 0.72, s * 0.98, 0.34, 1.3, 'x')
    for (const x of [0.5, 1.3]) hoop(truck, iron, x, 0.72, s * 0.98, 0.345, 0.018, 'x')
    for (let i = 0; i < 2; i++) slab(truck, steel, 3.95 - i * 0.05, 0.62 + i * 0.3, s * 1.2, 0.42, 0.05, 0.22)
    for (const x of [-3.95, -1.3]) slab(truck, black, x, 0.55, s * 1.04, 0.05, 0.62, 0.44)
    slab(truck, lit(0xc92412), -4.12, 0.72, s * 0.78, 0.04, 0.14, 0.3)
    slab(truck, lit(0xffa32a), -4.12, 0.72, s * 0.52, 0.04, 0.14, 0.14)
    slab(truck, black, 3.2, 1.9, s * 1.222, 0.02, 1.9, 0.012)
    slab(truck, steel, 3.55, 1.75, s * 1.235, 0.2, 0.05, 0.03, 0.01)
  }
  slab(truck, iron, 4.12, 0.62, 0, 0.3, 0.34, 2.44, 0.06)
  for (const z of [-0.66, -0.22, 0.22, 0.66]) oval(truck, lit(0xffb23a, 1.4), 3.95, 3.3, z, 0.06, 0.05, 0.09)
  type(truck, dump ? 'MASSOR' : 'VATTEN', 1.1, 0.3, 3.05, 1.5, 1.231, '#23262a', '#e8e4d8')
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
  wear(p, Math.min(len, 260), 7.6)
  for (const s of [-1, 1]) {
    markers(p, -130, 130, s * 4.15)
    tufts(p, [-70, 70, s * 4.6, s * 5.6], 900, { h: 0.34, seed: 40 + s })
    blooms(p, [-60, 60, s * 4.6, s * 5.8], 260, { h: 0.34, seed: 50 + s })
  }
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
export {refinery} from './port.js'
export function train(p) {
  const set = node(p)
  for (let j = 0; j < 5; j++) {
    const x = -j * 13
    slab(set, cream, x, 2.156, 0, 12.912, 3.32, 2.868, 0.354)
    // roof units, ribs, bogie frames, gangway and doors
    for (const a of [-3.2, 0.2, 3.4]) {
      slab(set, steel, x + a, 3.9, 0, 2.2, 0.24, 1.7, 0.08)
      for (let i = 0; i < 9; i++) slab(set, iron, x + a - 0.8 + i * 0.2, 4.04, 0, 0.06, 0.03, 1.4)
    }
    for (const z of [-0.9, 0.9]) slab(set, iron, x, 3.84, z, 12.4, 0.05, 0.05)
    for (const a of [-4.49, 4.49]) {
      slab(set, iron, x + a, 0.52, 0, 2.1, 0.22, 2.2, 0.05)
      for (const s of [-1, 1]) {
        for (const d of [-0.75, 0.75]) drum(set, black, x + a + d, 0.34, s * 1.02, 0.32, 0.14, 'z')
        rod(set, steel, 0.06, [x + a - 0.3, 0.62, s * 1.3], [x + a + 0.3, 0.62, s * 1.3])
      }
    }
    slab(set, black, x - 6.5, 2.0, 0, 0.14, 2.8, 2.1, 0.04)
    for (const s of [-1, 1]) {
      for (const a of [-5.9, 5.9]) {
        slab(set, iron, x + a, 1.8, s * 1.437, 0.82, 2.2, 0.03, 0.02)
        slab(set, 0x1d343b, x + a, 2.35, s * 1.458, 0.55, 0.8, 0.02)
        rod(set, steel, 0.018, [x + a - 0.5, 1.2, s * 1.47], [x + a - 0.5, 2.4, s * 1.47])
      }
      slab(set, red, x, 3.45, s * 1.437, 12.65, 0.09, 0.03)
      slab(set, iron, x, 0.66, s * 1.1, 4.2, 0.4, 0.5, 0.06)
      for (let i = -4; i <= 4; i++) slab(set, steel, x + i * 1.317, 1.78, s * 1.441, 1.2, 0.05, 0.03)
      type(set, `${7001 + j}`, 0.9, 0.24, x + 3, 1.6, s * 1.45, '#23262a', '#f5ebd6').rotation.y = s > 0 ? 0 : PI
    }
  }
  for (let j = 0; j < 5; j++) {
    const x = -j * 13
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
