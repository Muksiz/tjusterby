import { mood } from '../art/dream.js'
import { paddock } from '../art/pasture.js'
import { cow } from '../art/cow.js'
import {
  T,
  PI,
  sin,
  cos,
  iron,
  steel,
  light,
  node,
  oval,
  drum,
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
    mood(env, 'golden')
    drum(p, iron, 0, 0.722, 0, 0.47, 0.228)
    for (let i = 0; i < 221; i++) {
      const a = i * 2.399,
        r = 0.029 * Math.sqrt(i)
      oval(
        p,
        i % 4 === 0 ? lit(0xd9480f, 0.9) : 0x3c2422,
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
    const hot = light(p, 0xff7a30, 0.12, 0, 0.86, 0.16)
    vapor(env, [-0.113, 0.85, -0.03], 0.3, 0xb9ada4, 0.05)
    const ash = motes(p, new T.Color(1.6, 0.4, 0.06), 0.0022, 60, (i, t) => [
      0.21 * sin(i) + 0.08 * cos(4 * t + i),
      0.84 + ((t * 0.52 + 0.607 * i) % 0.47),
      0.17 * cos(i * 24),
    ])
    return (cam, u, t) => {
      link.position.y = 0.896 + 0.87 * u * (1 - u)
      link.rotation.set(u * PI * 2, 0, u * PI * 2)
      hot.intensity = 0.1 + 0.015 * cos(t * 9)
      ash(t)
      shot(cam, [-0.13 + u * 0.224, 1.21 - 0.29 * u, 0.596], [0, link.position.y - 0.012, 0], 25)
    }
  }
  if (id === 'bovine') {
    const p = env.set('clear', 'grass')
    mood(env, 'sunny')
    paddock(p)
    const star = cow(p, 1)
    star.root.position.set(0, 0, -1.2)
    star.root.rotation.y = 0.5
    const rest = [cow(p, 2), cow(p, 5)]
    rest[0].root.position.set(-4.6, 0, -8)
    rest[0].root.rotation.y = 1.9
    rest[1].root.position.set(3.6, 0, -9.5)
    rest[1].root.rotation.y = -1.4
    return (cam, u, t) => {
      star.live(t, 0, -0.42)
      rest.forEach((c) => c.live(t))
      shot(cam, [0.34 - 0.1 * u, 1.5, 2.55 - 0.3 * u], [-0.02, 1.3, -0.2], 34, 0, 2.3 - 0.3 * u)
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
    return (cam, u) => {
      const d = ((5.4 + 1.9 * u) * 30) / 3.6
      queue.position.set(d, 0.059, 0)
      for (const c of cars) c.spin(d)
      const rise = 0.71 * u
      shot(cam, [d + 11, 1.88 + 17 * E(rise), 6 + 12 * rise], [d - 43 * E(rise), 1, 0], 44)
    }
  }
}
