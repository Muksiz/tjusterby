import { mood } from '../art/dream.js'
import { paddock, cowDetail } from '../art/pasture.js'
import {
  T,
  PI,
  sin,
  cos,
  black,
  cream,
  iron,
  steel,
  light,
  node,
  slab,
  oval,
  drum,
  rod,
  tube,
  lit,
  motes,
  shot,
  E,
  range,
  surfaceMat,
} from '../art/workshop.js'
import { auto, lorry, highway } from '../art/transport.js'
import { vapor, birch } from '../art/weather.js'

export function first(env, id) {
  if (id === 'embers') {
    const p = env.set('amber', 'field')
    drum(p, iron, 0, 0.722, 0, 0.47, 0.228)
    for (let i = 0; i < 221; i++) {
      const a = i * 2.399,
        r = 0.029 * Math.sqrt(i)
      oval(
        p,
        i % 4 === 0 ? lit(0xff6312, 2) : 0x3c2422,
        r * sin(a),
        0.826 + 0.007 * sin(i),
        r * cos(a),
        0.042,
        0.016,
        0.034,
      )
    }
    for (let j = -13; j <= 13; j++)
      drum(p, steel, j * 0.033, 0.86, 0, 0.0036, 2 * Math.sqrt(0.215 - j * j * 0.033 ** 2), 'z')
    const link = node(p),
      skin = surfaceMat(0xbc5121, 'sausage', 1, 0.29, 0.001)
    tube(link, skin, 0.028, [-0.108, 0.014, 0], [0, 0, 0], [0.108, 0.014, 0])
    for (const s of [-1, 1]) oval(link, skin, 0.108 * s, 0.014, 0, 0.028)
    for (let j = -5; j <= 5; j++) {
      const h = j * j * 0.00033
      tube(
        link,
        0x63230f,
        0.0025,
        [0.016 * j - 0.005, h + 0.015, -0.023],
        [0.016 * j, h + 0.028, 0],
        [0.016 * j + 0.006, h + 0.012, 0.025],
      )
    }
    const hot = light(p, 0xff6617, 0.46, 0, 0.898, -0.11)
    vapor(env, [-0.113, 0.85, -0.03], 0.43, 0xe9b99b, 0.24)
    const ash = motes(p, new T.Color(7, 1.3, 0.09), 0.004, 181, (i, t) => [
      0.21 * sin(i) + 0.08 * cos(4 * t + i),
      0.84 + ((t * 0.52 + 0.607 * i) % 0.47),
      0.17 * cos(i * 24),
    ])
    return (cam, u, t) => {
      link.position.y = 0.896 + 0.87 * u * (1 - u)
      link.rotation.set(u * PI * 2, 0, u * PI * 2)
      hot.intensity = 0.32 + 0.1 * cos(t * 31)
      ash(t)
      shot(cam, [-0.13 + u * 0.224, 1.21 - 0.29 * u, 0.596], [0, link.position.y - 0.012, 0], 25)
    }
  }
  if (id === 'earthworks') {
    const p = env.set('clear', 'field', 16)
    const yellow = 0xc58015
    const dig = node(p, -4, 0, 0)
    for (const s of [-1, 1]) {
      slab(dig, iron, 0, 0.464, s * 0.97, 4.11, 0.94, 0.612, 0.292)
      for (let i = -9; i <= 9; i++) slab(dig, black, i * 0.195, 0.926, s * 0.97, 0.16, 0.069, 0.661)
    }
    drum(dig, iron, 0, 1.038, 0, 1.338, 0.462)
    slab(dig, yellow, -0.61, 1.546, 0, 3.18, 0.79, 2.44, 0.162)
    slab(dig, 0x28444e, 0.061, 2.61, 0.71, 1.48, 1.75, 1.03, 0.095)
    for (const x of [-0.67, 0.67]) rod(dig, yellow, 0.054, [x, 1.68, 1.216], [x, 3.58, 1.216])
    slab(dig, yellow, 0, 3.568, 0.71, 1.68, 0.189, 1.18)
    const boom = node(dig, 0.59, 1.78, -0.31)
    slab(boom, yellow, 1.87, 0, 0, 4, 0.465, 0.514, 0.146)
    rod(boom, steel, 0.091, [0.071, -0.443, 0], [3.639, -0.313, 0])
    const stick = node(boom, 3.68, 0, 0)
    slab(stick, yellow, 1.676, 0, 0, 3.69, 0.374, 0.387, 0.092)
    const bucket = node(stick, 3.41, 0, 0)
    slab(bucket, iron, -0.29, -0.238, 0, 0.977, 0.611, 1.26, 0.253)
    for (let j = -2; j <= 2; j++) slab(bucket, steel, -0.78, -0.407, j * 0.227, 0.466, 0.113, 0.139)
    const load = oval(bucket, 0x533625, -0.508, 0.041, 0, 0.62, 0.342, 0.601)
    const { truck, bed } = lorry(p, true)
    const hill = oval(p, 0x614329, 0.12, 0, 0, 2.16, 0.85, 1.58)
    const mud = oval(bed, 0x624326, 2.64, 1.42, 0, 2.69, 0.626, 1.17)
    oval(p, 0x302119, 0, 0.008, 0, 2.6, 0.031, 1.92)
    const avalanche = motes(p, 0x52321b, 0.188, 603, (i, u) => {
      const a = (u - 0.372 - (0.087 * (sin(i * 7) + 1)) / 2) * 8.73
      if (a < 0 || a > 1.17) return [0, -5, 0]
      return [
        2.632 - 2.37 * a + 0.48 * sin(i * 8),
        2.483 + 0.322 * sin(i) - 2.34 * a * a,
        (0.711 + 0.271 * a) * cos(i * 13),
      ]
    })
    return (cam, u) => {
      avalanche(u)
      const dump = E(u, 0.31, 0.52) - E(u, 0.6, 0.77)
      const grab = E(u, 0.065, 0.285) - E(u, 0.475, 0.606) + E(u, 0.795, 0.975)
      boom.rotation.z = 0.409 + 0.55 * grab
      stick.rotation.z = -1.85 - 0.37 * grab
      bucket.rotation.z = 1.28 + 0.28 * grab
      load.visible = grab > 0.16
      truck.position.set(6.39, -0.02, -0.39)
      bed.rotation.z = 0.893 * dump
      mud.position.x = 2.64 - 2.37 * dump
      mud.visible = u < 0.514
      hill.scale.y = 0.035 + 0.82 * (1 - E(u, 0.058, 0.24) + E(u, 0.451, 0.56) - E(u, 0.81, 0.957))
      shot(cam, [3 - 7 * u, 2.87 + 2.7 * sin(u * PI), 14], [0.86, 2, 0], 40)
    }
  }
  if (id === 'bovine') {
    const p = env.set('clear', 'grass')
    paddock(p)
    const milk = surfaceMat(0xebdec7, 'hide', 3, 0.99, 0.0025)
    oval(p, milk, 0, 1.12, -1.15, 0.569, 0.615, 1.095)
    for (const s of [-1, 1]) drum(p, black, s * 0.316, 0.54, -0.74, 0.116, 1.09)
    const head = node(p, 0, 1.44, 0.057)
    oval(head, milk, 0, 0, 0, 0.231, 0.352, 0.272)
    oval(head, black, 0.107, 0.081, 0.13, 0.142, 0.197, 0.103)
    const eyeballs = []
    for (const s of [-1, 1]) {
      tube(head, cream, 0.033, [s * 0.115, 0.24, 0], [s * 0.269, 0.276, 0], [s * 0.31, 0.383, -0.03])
      oval(head, black, s * 0.259, 0.191, 0, 0.169, 0.071, 0.061).rotation.z = s * 0.19
      oval(head, 0xb86e63, s * 0.277, 0.194, 0.04, 0.108, 0.038, 0.03)
      const eye = node(head, s * 0.155, 0.059, 0.22)
      eyeballs.push(eye)
      oval(eye, 0x281816, 0, 0, 0, 0.049, 0.043, 0.044)
      oval(eye, lit(cream), -0.012, 0.014, 0.042, 0.009)
    }
    const jaw = node(head, 0, -0.214, 0.239)
    oval(jaw, 0xcc8d80, 0, 0, 0, 0.226, 0.139, 0.161)
    for (const s of [-1, 1]) oval(jaw, black, 0.094 * s, 0.026, 0.139, 0.048, 0.036, 0.023)
    const chewing = cowDetail(head, jaw)
    return (cam, u, t) => {
      chewing(t)
      head.rotation.z = 0.105 * E(u, 0.48, 0.78)
      eyeballs.forEach((e) => (e.scale.y = 1 - 0.96 * sin(PI * E(u, 0.66, 0.82))))
      jaw.position.x = 0.032 * sin(9 * t)
      shot(cam, [0, 1.398, 1.932 - 0.43 * E(u, 0, 0.34)], [0, 1.44, 0.263], 41)
    }
  }
  if (id === 'tailback') {
    const p = env.set('clear', 'field', 54)
    mood(env, 'sunny')
    highway(p)
    for (let i = -8; i < 3; i++) birch(p, i * 14, -8, 6 + (i % 3))
    const queue = node(p)
    const { truck } = lorry(queue)
    truck.position.z = 1.73
    const cars = range(40, (i) => {
      const c = auto(queue, i)
      c.car.position.set(-7.23 - 5.77 * i, 0, 1.73)
      return c
    })
    return (cam, u, t) => {
      const d = ((t - 22.7) * 30) / 3.6
      queue.position.set(d, 0.059, 0)
      for (const c of cars) c.spin(d)
      shot(cam, [d + 11, 1.88 + 17 * E(u), 6 + 12 * u], [d - 43 * E(u), 1, 0], 44)
    }
  }
}
