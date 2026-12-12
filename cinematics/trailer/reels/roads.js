import { mood } from '../art/dream.js'
import { harbour, shipDetails } from '../art/municipality.js'
import {
  T,
  PI,
  sin,
  range,
  finish,
  node,
  slab,
  drum,
  lit,
  cream,
  red,
  steel,
  iron,
  black,
  shot,
  E,
  type,
} from '../art/workshop.js'
import { auto, highway, lamps, lorry, refinery } from '../art/transport.js'
import { hamlet } from '../art/hamlet.js'
import { moose } from '../art/moose.js'
import { house } from '../art/village.js'
import { birch, fire } from '../art/weather.js'

export function hall(p, x, z) {
  const mill = node(p, x, 0, z)
  slab(mill, 0x696970, 0, 7.69, 0, 74, 15.4, 32)
  for (let i = 0; i < 75; i++) slab(mill, iron, i - 37, 7.76, 16.027, 0.062, 15.5, 0.069)
  for (let row = 0; row < 3; row++)
    for (let j = -7; j <= 7; j++) {
      const unit = node(mill, 4.71 * j, 15.4, 11 - row * 9)
      slab(unit, steel, 0, 0.814, 0, 3.94, 1.633, 4.2)
      drum(unit, black, 0, 1.68, 0, 1.516, 0.109)
      for (let i = -6; i <= 6; i++) slab(unit, steel, 0, 1.8, i * 0.21, 2.69, 0.038, 0.057)
      slab(unit, black, 0, 0.783, 2.114, 3.431, 1.07, 0.064)
    }
  for (let j = -3; j <= 3; j++) slab(mill, lit(0xff4116, 4), j * 11, 15.53, 15, 0.122, 0.25, 0.112)
  return mill
}
function port(env, p) {
  const shore = node(p, 0, 0, -52)
  shore.scale.setScalar(1.58)
  slab(shore, 0x403736, 0, 0, 0, 104, 1, 16)
  refinery(shore)
  harbour(shore)
  fire(env, -12.64, 37.92, -52, 4.22)
}
export function roads(env, id) {
  if (id === 'homestead') {
    const p = env.set('clear', 'field', 47)
    mood(env, 'sunny')
    const live = hamlet(env, p)
    return (cam, u, t) => {
      live(t)
      shot(cam, [-25 + 22 * u, 17 - 9 * E(u), 27 - 13 * u], [1 + 2 * u, 1.8, -16], 42, -0.02 * (1 - u))
    }
  }
  if (id === 'eagle') {
    const p = env.set('clear', 'sea', 60, 165)
    mood(env, 'sunny')
    port(env, p)
    const ship = node(p, 0, 0, -6)
    shipDetails(ship)
    slab(ship, black, 0, 0.477, 0, 65, 6, 9, 2.77)
    slab(ship, red, 0, 0, 0, 64.99, 2.61, 9.04, 1.24)
    slab(ship, cream, -23, 6, 0, 7, 7.5, 6)
    for (let j = 0; j < 9; j++) slab(ship, lit(0xffb851, 2), -25.83 + 0.719 * j, 8.3, 3.014, 0.546, 0.65, 0.022)
    drum(ship, steel, -22, 10, 0, 0.11, 6)
    for (let i = 0; i < 7; i++) drum(ship, red, 5.6 * i - 14, 3.7, 0, 2.299, 1.718)
    for (let j = -28; j <= 28; j++) drum(ship, steel, j, 3.785, 3.47, 0.038, 1.22)
    slab(ship, steel, 0, 4.36, 3.47, 56, 0.072, 0.054)
    type(ship, 'EAGLE S', 6.3, 1.51, 20, 2.071, 4.513, '#fff6dd', '#161619')
    return (cam, u) => {
      ship.position.x = -6 + 9 * u
      if (u < 0.34) shot(cam, [21, 1.2, 14], [14 + 3 * u, 2.43, -2], 27)
      else shot(cam, [31 - 47 * u, 6 + 14 * u, 52 - 11 * u], [-4, 10.43, -27], 46)
    }
  }
  if (id === 'convoy') {
    const p = env.set('clear', 'field', 51)
    mood(env, 'sunny')
    highway(p)
    const bank = node(p, -13, 0, -32)
    refinery(bank)
    harbour(bank)
    const movers = range(8, () => {
      const { truck } = lorry(p)
      lamps(truck, 4.33, 0.81, 0, false)
      return truck
    })
    return (cam, u) => {
      movers.forEach((m, i) => m.position.set(24 * u - 11.52 * i, 0.068, 1.5))
      shot(cam, [31 - u * 6, 0.75 + 4.18 * u, 5.456 + u * 5], [-5 + 12 * u, 1.37, 1.8], 27)
    }
  }
  if (id === 'rush') {
    const p = env.set('clear', 'field', 86, 193)
    mood(env, 'golden')
    env.scene.fog.density = 0.003
    const road = new T.CatmullRomCurve3(range(18, (i) => new T.Vector3((i - 8) * 23, 0.01, 19 * sin(i * 0.713))))
    const samples = road.getSpacedPoints(325)
    for (let i = 1; i < samples.length; i++) {
      const a = samples[i - 1],
        b = samples[i]
      const s = slab(p, 0x282534, (a.x + b.x) / 2, 0, (a.z + b.z) / 2, a.distanceTo(b) + 0.35, 0.094, 7)
      s.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x)
    }
    const cars = range(60, (i) => {
      const c = node(p),
        coat = finish([0x233141, 0x5c6466, 0x7d2a24, 0xb9b4a6, 0x2c3a33][(i * 7) % 5], 0.35, 0.3)
      slab(c, coat, 0, 0.56, 0, 4.2, 0.62, 1.7, 0.14)
      slab(c, 0x1b252c, 0, 1.07, 0, 2.37, 0.64, 1.518)
      for (const s of [-1, 1]) {
        slab(c, lit(0xffe2b4, 4), 2.067, 0.567, s * 0.58, 0.093, 0.372, 0.58)
        slab(c, lit(0xff2713, 2), -2.067, 0.567, s * 0.58, 0.033, 0.253, 0.313)
      }
      return c
    })
    for (let i = -4; i <= 4; i++) house(p, 21 * i, -42 + 9 * sin(i), i + 4, i % 2 === 0)
    for (let i = 0; i < 46; i++) birch(p, -105 + 4.8 * i, -34 + 13 * sin(i * 2.7), 8 + 3 * sin(i * 5))
    return (cam, u) => {
      cars.forEach((m, i) => {
        const s = i % 2 ? 1 : -1,
          k = (2 + i * 0.0163 + s * 0.42 * u) % 1
        const a = road.getPointAt(k),
          d = road.getTangentAt(k)
        m.rotation.y = -Math.atan2(d.z, d.x) + (s < 0 ? PI : 0)
        m.position.set(a.x - 1.63 * s * d.z, 0, a.z + 1.63 * s * d.x)
      })
      shot(cam, [-64 + 48 * u, 54 - 22 * u, 75], [-4, 0, -11], 43, -0.07 + 0.094 * u)
    }
  }
  if (id === 'elk') {
    const p = env.set('clear', 'field', 32)
    mood(env, 'sunny')
    highway(p)
    for (let i = -6; i < 8; i++) birch(p, i * 5, -6, 9 + sin(i))
    const { car, spin } = auto(p, 0)
    lamps(car, 2.19, 0.56, 0)
    const bull = moose(p)
    bull.root.position.set(0.2, 0.05, 1.48)
    bull.root.rotation.y = -0.83
    return (cam, u, t) => {
      const d = -18 + 12.32 * (1 - (1 - Math.min(1, u / 0.43)) ** 2)
      car.position.set(d, 0.062, 1.32)
      spin(d)
      bull.look(t, -0.6 * E(u, 0.22, 0.52))
      if (u < 0.52) shot(cam, [-2 + 6 * u, 1.07, 10], [-2.27, 1.31, 1.53], 35)
      else shot(cam, [-4.7, 1.72, 3.7], [-0.88, 1.98, 2.46], 31)
    }
  }
}
