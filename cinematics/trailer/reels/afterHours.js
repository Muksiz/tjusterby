import {
  PI,
  tau,
  sin,
  cos,
  E,
  node,
  slab,
  rod,
  drum,
  oval,
  tube,
  hoop,
  light,
  lit,
  finish,
  surfaceMat,
  range,
  type,
  shot,
  iron,
  steel,
  brass,
  black,
  cream,
  red,
  oak,
  glass,
  plaster,
} from '../art/workshop.js'
import { tiles, mood, moon } from '../art/dream.js'
import { player } from '../art/players.js'
import { mug } from '../art/town.js'
import { cabriolet } from '../art/cabriolet.js'
import { dataCentre } from './googol.js'

const amber = lit(0xff7624, 2.4)
const lacquer = finish(0xb8251b, 0.32, 0.13)

// A physical seven-segment display. One material for all the illuminated bars.
function display(p, x, y, z, n, size) {
  const panel = node(p, x, y, z)
  panel.scale.setScalar(size)
  slab(panel, iron, 0, 0, 0, 0.72 * n + 0.23, 1.36, 0.15, 0.062)
  slab(panel, black, 0, 0, 0.075, 0.72 * n + 0.11, 1.19, 0.031)
  const digits = range(n, (i) =>
    range(7, (j) => {
      const horizontal = j < 3
      const xx = 0.72 * (i - (n - 1) / 2) + (horizontal ? 0 : j % 2 ? -0.245 : 0.245)
      const yy = horizontal ? 0.48 - j * 0.48 : j < 5 ? 0.24 : -0.24
      return slab(panel, amber, xx, yy, 0.097, horizontal ? 0.412 : 0.066, horizontal ? 0.066 : 0.389, 0.014)
    }),
  )
  const glyphs = ['023456', '46', '01245', '01246', '1346', '01236', '012356', '046', '0123456', '012346']
  return (value) => {
    const text = String(value).padStart(n, '0')
    digits.forEach((d, i) => d.forEach((bar, j) => (bar.visible = glyphs[text[i]].includes(String(j)))))
  }
}

// The applicant has ticket 001. The office counts up to 999 and closes.
function counter(env) {
  const p = env.set('room', 'inside')
  slab(p, plaster, 0, 1.5, -1, 7, 4, 0.1)
  slab(p, oak, 0, 0.5, 0, 6, 1, 0.6)
  slab(p, 0x354b46, 0, 1, 0, 6, 0.067, 0.9, 0.025)
  for (const s of [-1, 1]) {
    slab(p, iron, s * 0.81, 1.9, 0, 0.04, 1.8, 0.07)
    slab(p, glass, s * 1.05, 1.9, 0, 1.42, 1.8, 0.019)
  }
  const screen = display(p, 0, 1.98, -0.25, 3, 0.32)
  const shutter = node(p, 0, 2.72, -0.04)
  for (let i = 0; i < 24; i++) slab(shutter, i % 2 ? 0xa9aea6 : 0xbabbb3, 0, i * 0.072, 0, 1.6, 0.071, 0.06)
  type(shutter, 'STÄNGT', 0.73, 0.226, 0, 0.55, 0.036, '#faf0df', '#9c3520')
  type(p, '001', 0.276, 0.14, -0.27, 1.039, 0.26).rotation.x = -PI / 2
  mug(p, 0.53, 1.04, -0.01)
  light(p, 0xffddb5, 5, 0, 2.56, 1.44)
  return (cam, u) => {
    screen(997 + Math.min(2, Math.floor(4 * u)))
    shutter.position.y = 2.72 - 1.68 * E(u, 0.66, 0.82)
    shot(cam, [-0.14 + 0.15 * u, 1.67, 1.59 + u], [0, 1.9 - 0.5 * E(u, 0.44, 0.98), 0], 39)
  }
}

// Still on hold. The red receiver has been left to dangle into the bay.
function hold(env) {
  const p = env.set('dusk', 'sea', 12, 130)
  mood(env, 'late')
  for (const s of [-1, 1]) drum(p, oak, s * 0.34, 0.38, -0.1, 0.069, 1.12)
  slab(p, oak, 0, 0.91, -0.16, 0.94, 0.06, 0.65, 0.025)
  const phone = node(p, 0, 0.94, -0.04)
  slab(phone, lacquer, 0, 0.057, 0, 0.35, 0.114, 0.26, 0.04)
  const dial = node(phone, 0, 0.114, 0.024)
  drum(dial, brass, 0, 0, 0, 0.103, 0.015)
  drum(dial, cream, 0, 0.011, 0, 0.047, 0.009)
  for (let i = 0; i < 10; i++)
    drum(dial, black, 0.076 * sin((i * tau) / 10), 0.011, 0.076 * cos((i * tau) / 10), 0.016, 0.01)
  for (const s of [-1, 1]) slab(phone, lacquer, s * 0.128, 0.14, -0.074, 0.042, 0.08, 0.063, 0.016)
  tube(phone, black, 0.006, [-0.16, 0.065, 0], [-0.26, 0.04, 0.14], [-0.268, 0.021, 0.23], [-0.269, -0.024, 0.26])
  const cord = range(151, (i) => [
    -0.269 + 0.012 * sin((i * tau) / 6),
    -0.024 - i * 0.0046,
    0.26 + 0.012 * cos((i * tau) / 6),
  ])
  tube(phone, black, 0.004, ...cord)
  const receiver = node(phone, -0.269, -0.714, 0.26)
  slab(receiver, lacquer, 0, -0.153, 0, 0.046, 0.314, 0.05, 0.019)
  for (const y of [0, -0.31]) drum(receiver, lacquer, 0.012, y, 0, 0.056, 0.079, 'x')
  light(p, 0xffb875, 1, -0.16, 0.68, 0.78)
  return (cam, u, t) => {
    dial.rotation.y = -1.42 * E(u)
    receiver.rotation.z = 0.24 * sin(t * 4)
    shot(cam, [0.64 - 0.5 * u, 1.56 - 0.89 * u, 1.28 + 1.51 * u], [-0.13, 0.97 - 0.45 * E(u), 0], 49)
  }
}

function lift(env) {
  const p = env.set('winter', 'field', 24, 98)
  mood(env, 'rose', 0.017)
  const brushed = surfaceMat(0x9ca5a6, 'steel', 5, 0.5, 0.002)
  slab(p, iron, 0, 1.34, 0, 2.55, 2.68, 0.64, 0.06)
  for (const s of [-1, 1]) {
    slab(p, brushed, s * 0.498, 1.12, 0.34, 0.98, 2.24, 0.045)
    slab(p, steel, s * 1.114, 1.12, 0.356, 0.226, 2.24, 0.09)
    slab(p, black, s * 0.98, 1.12, 0.379, 0.014, 2.24, 0.01)
  }
  slab(p, steel, 0, 2.44, 0.34, 2.47, 0.39, 0.11)
  drum(p, amber, 1.12, 1.09, 0.406, 0.049, 0.015, 'z')
  const floor = display(p, 0, 2.44, 0.402, 2, 0.22)
  for (let i = -6; i <= 6; i++) {
    oval(p, 0xe5e2e0, i * 0.415, -0.07, 0.23 + 0.24 * sin(i), 0.61, 0.12 + 0.07 * cos(i), 0.6)
  }
  const man = player(p, 4)
  light(p, 0xffb089, 0.4, 1.13, 1.1, 0.57)
  return (cam, u, t) => {
    // Eight beats to floor 01, then a bar for the double take.
    floor(Math.max(1, 9 - Math.floor(u * 12)))
    man.pose(t, {
      at: [1.58, 0.97, 1.01],
      turn: -2.69,
      pitch: -0.57 * E(u, 0.08, 0.34),
      yaw: -1.64 * E(u, 0.73, 0.92),
      shrug: sin(PI * E(u, 0.8, 1)),
    })
    shot(cam, [3.2 - 3 * u, 1.22, 10 - 4.1 * E(u)], [0.38, 1.42, 0.19], 37)
  }
}

function laundry(env) {
  const p = env.set('room', 'inside')
  tiles(p, 0xb7af8e, 0, 1.3, -0.6, 9, 3)
  tiles(p, 0x756f66, 0, 0, 1, 9, 6, 'y')
  const wheels = range(4, (i) => {
    const m = node(p, (i - 1.5) * 0.98, 0, 0)
    slab(m, 0xdddcd2, 0, 0.591, 0, 0.961, 1.18, 0.88, 0.03)
    slab(m, iron, 0, 1.02, 0.443, 0.88, 0.185, 0.021)
    slab(m, cream, -0.233, 1.02, 0.463, 0.34, 0.137, 0.03)
    drum(m, steel, 0.294, 1.02, 0.487, 0.068, 0.068, 'z')
    const timer = display(m, 0.069, 1.02, 0.462, 2, 0.092)
    timer(12 + i)
    const rotor = node(m, 0, 0.513, 0.456)
    hoop(rotor, steel, 0, 0, 0, 0.357, 0.048)
    hoop(rotor, black, 0, 0, 0.013, 0.302, 0.027)
    drum(rotor, [0x173445, 0x633535, 0x282941, 0x16483d][i], 0, 0, 0, 0.295, 0.021, 'z')
    for (let j = 0; j < 24; j++) {
      const a = (tau * j) / 24
      drum(rotor, iron, 0.356 * sin(a), 0.356 * cos(a), 0.047, 0.008, 0.01, 'z')
    }
    // A little skyline built inside each gasket. The laundry and the town turn together.
    const windows = lit(0xffd18a, 2.8)
    for (let j = -4; j <= 4; j++) {
      const h = 0.126 + 0.134 * (1 + sin(j * 3.1 + i * 14 + j * j * 0.63)) * (1 - Math.abs(j) * 0.16)
      const x = j * 0.052,
        y = -0.18 + 0.051 * (j / 4) ** 2
      slab(rotor, 0x293039, x, y + h / 2, 0.032, 0.049, h, 0.025)
      for (let k = 1; k < h / 0.03; k++)
        for (const dx of [-0.011, 0.011]) {
          if ((k + j * i + dx * 100) % 3 > 0) slab(rotor, windows, x + dx, y + k * 0.03, 0.047, 0.012, 0.014, 0.003)
        }
    }
    drum(rotor, lit(0xffe6aa, 1.8), -0.113, 0.183, 0.028, 0.043, 0.007, 'z')
    oval(m, glass, 0, 0.513, 0.507, 0.28, 0.28, 0.053)
    slab(m, cream, 0.39, 0.515, 0.504, 0.064, 0.186, 0.06, 0.02)
    return rotor
  })
  slab(p, oak, 0, 1.22, 0, 4, 0.08, 1)
  for (const s of [-1, 1]) light(p, 0xffe8bb, 4, s * 1.29, 1.97, 1.19)
  return (cam, u) => {
    wheels.forEach((w, i) => (w.rotation.z = (i % 2 ? 1 : -1) * tau * (1 + (i % 2)) * E(u, 0.08 * i, 0.7 + 0.08 * i)))
    shot(cam, [-1.64 + 2.17 * u, 0.67 + 0.26 * u, 1.46 + 2.38 * E(u)], [-1.42 + 1.6 * E(u), 0.57, 0], 39)
  }
}

function snigel(env) {
  const p = env.set('dark', 'field', 28, 112)
  mood(env, 'dusk', 0.011)
  slab(p, surfaceMat(0x41404a, 'stone', 4, 0.3), 0, 0, 0, 47, 0.09, 36)
  const yellow = lit(0xffc336, 1.25)
  slab(p, cream, 0, 2.04, -6, 17, 4, 5)
  slab(p, iron, 0, 1.78, -3.47, 16, 3.1, 0.08)
  for (let j = -5; j <= 5; j++) {
    const x = 1.38 * j
    slab(p, lit(0xffeedb, 0.9), x, 1.85, -3.37, 1.32, 2.8, 0.04)
    for (let k = 0; k < 4; k++) {
      slab(p, steel, x, 0.64 + 0.48 * k, -3.14, 1.35, 0.055, 0.4)
      for (let a = 0; a < 8; a++) {
        const color = [0xb35824, 0x385844, 0xccab56, cream][(j + 8 + k + Math.floor(a / 3)) % 4]
        slab(p, color, x - 0.56 + a * 0.16, 0.82 + 0.48 * k, -3.13, 0.138, 0.3, 0.2)
      }
    }
    slab(p, glass, x, 1.85, -2.98, 1.32, 2.8, 0.018)
  }
  slab(p, yellow, 0, 4.52, 0, 17, 0.59, 10)
  slab(p, red, 0, 4.26, 0, 17.1, 0.14, 10.06)
  type(p, 'Snigel', 3.3, 0.76, 0, 4.54, 5.06, '#bf321e', '#ffd24a')
  for (const x of [-5, 0, 5]) {
    drum(p, cream, x, 2.1, 0, 0.234, 4.2)
    slab(p, 0x98989c, x, 0.129, 1.31, 1.77, 0.16, 4, 0.067)
    for (const z of [-1.12, 2]) {
      slab(p, lit(0xffe7be, 2), x, 4.16, z, 2.4, 0.046, 0.62)
      light(p, 0xffdeb2, 19, x, 3.98, z)
    }
    const pump = node(p, x, 0.211, 1.87)
    slab(p, red, 0, 0.81, 0, 0.94, 1.62, 0.49, 0.038)
    slab(p, yellow, 0, 1.56, 0, 1.03, 0.82, 0.59, 0.041)
    slab(p, black, 0, 1.62, 0.31, 0.8, 0.42, 0.04)
    display(p, 0, 1.62, 0.34, 3, 0.146)(999)
    for (const s of [-1, 1]) {
      tube(
        pump,
        black,
        0.027,
        [s * 0.49, 1.78, 0],
        [s * 0.73, 1.23, 0.05],
        [s * 0.78, 0.24, 0.21],
        [s * 0.54, 0.17, 0.34],
        [s * 0.37, 1.03, 0.33],
      )
      slab(pump, iron, s * 0.37, 1.05, 0.34, 0.089, 0.29, 0.118, 0.026).rotation.z = -s * 0.18
      drum(pump, steel, s * 0.61, 0.27, 0.87, 0.07, 0.63)
    }
  }
  const price = node(p, -7, 0.02, 6)
  slab(price, red, 0, 2.42, 0, 2.32, 4.84, 0.49, 0.08)
  type(price, 'Snigel', 2.24, 0.88, 0, 4.32, 0.253, '#bf321e', '#ffd24a')
  const signs = range(3, (i) => display(price, 0, 3.23 - i * 0.94, 0.26, 3, 0.62))
  const { car, spin, drive } = cabriolet(p)
  light(car, 0xffcb98, 0.45, 0.32, 1.58, 0.57)
  light(p, 0xffc777, 9, -7, 4, 8)
  light(p, 0xb6c4ff, 16, 1, 5, 10)
  return (cam, u, t) => {
    const reverse = E(u, 0.66, 1)
    const x = 10 - 11 * E(u, 0, 0.44) + 15 * reverse
    signs.forEach((show, i) => show(u < 0.36 + i * 0.055 ? 169 + i * 7 : 999))
    car.position.set(x, 0.052, 6.21)
    car.rotation.y = PI
    spin(-x)
    drive(t, 1.22 * E(u, 0.54, 0.67), 0.36 * (E(u, 0.31, 0.43) - E(u, 0.52, 0.62)))
    if (u > 0.47 && u < 0.66) shot(cam, [x - 0.46, 1.62, 7.58], [x + 0.03, 1.28, 5.84], 24)
    else shot(cam, [-2 + 5 * u, 1.41 + 0.84 * u, 20 - 3 * u], [-1.5, 2.1, 3], 36)
  }
}

function cooling(env) {
  const p = env.set('blue', 'field', 62, 156)
  mood(env, 'late', 0.006)
  const fans = dataCentre(p)
  for (let i = 0; i < 8; i++) {
    const x = -29.4 + i * 8.4
    light(p, 0x91dcff, 29, x, 19.5, -37)
    for (let k = 0; k < 3; k++) {
      rod(p, steel, 0.091, [x - 3.1, 19.19, -34.9 + k * 0.19], [x + 3.1, 19.19, -34.9 + k * 0.19])
    }
  }
  moon(p, 24, 39, -199, 28)
  return (cam, u, t) => {
    fans.forEach((fan, i) => (fan.rotation.y = t * 5 + i))
    shot(cam, [-22 + 27 * u, 24 - 3 * u, -23 - 8 * u], [4, 18, -41], 47)
  }
}

const scenes = { counter, hold, lift, laundry, snigel, cooling }
export const afterHours = (env, id) => scenes[id]?.(env)
