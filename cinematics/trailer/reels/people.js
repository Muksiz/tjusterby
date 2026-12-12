// The people of the film: a fall with a coffee cup, and an evening in the garage.
import { picture, pictures } from '../art/gallery.js'
import { mechanicBay, hatch } from '../art/service.js'
import {
  finish,
  V,
  PI,
  cos,
  sin,
  cream,
  red,
  iron,
  steel,
  oak,
  light,
  node,
  slab,
  oval,
  drum,
  rod,
  lit,
  motes,
  shot,
  E,
  surfaceMat,
  hoop,
} from '../art/workshop.js'
import { player } from '../art/players.js'
import { auto } from '../art/transport.js'
import { mood } from '../art/dream.js'
import { mug } from '../art/town.js'

// Down the stairs in his underwear, round the landing and off along the banister.
function tumble(e) {
  const p = e.set('room', 'inside', 14)
  mood(e, 'sunny', 0.006)
  const paint = finish(0xf0e3c9, 0.86)
  const sage = finish(0x567565)
  // Two open oak flights around a central gap in a double-height entrance hall.
  slab(p, paint, -1.5, 3, -2.14, 8, 7, 0.21)
  slab(p, paint, -1.5, 6.17, 1.3, 8, 0.21, 7)
  slab(p, paint, -1.5, 3, 4.7, 8, 7, 0.21)
  for (const x of [-5.37, 2.4]) slab(p, paint, x, 3, 1.3, 0.21, 7, 7)
  for (let i = 0; i < 31; i++) {
    slab(p, oak, -1.5, -0.05, -2 + i * 0.22, 8, 0.097, 0.217)
    slab(p, sage, -5.22 + i * 0.25, 0.57, -1.99, 0.245, 1.14, 0.095)
    slab(p, cream, -1.5, 6.03, -2 + i * 0.22, 8, 0.044, 0.21)
  }
  for (const y of [0.09, 1.16, 5.92]) slab(p, cream, -1.5, y, -1.91, 8, 0.092, 0.13)
  for (let i = 0; i < 5; i++) picture(p, pictures[i], -4.1 + 1.23 * i, 4.88 - i * 0.54, -1.98, 1)
  for (const x of [-4.6, -2.64, -0.68, 1.28]) {
    slab(p, oak, x, 3.98, 4.49, 1.65, 2.78, 0.11)
    slab(p, lit(0xffefd9, 1.44), x, 3.98, 4.42, 1.49, 2.61, 0.043)
    slab(p, cream, x, 3.98, 4.36, 0.063, 2.61, 0.08)
    slab(p, cream, x, 4.48, 4.36, 1.49, 0.072, 0.08)
  }
  for (const x of [-4.52, 0.88]) {
    rod(p, iron, 0.008, [x, 6, 2.45], [x, 4.42, 2.45])
    oval(p, lit(0xffedc4, 1.6), x, 4.24, 2.45, 0.24)
    light(p, 0xffe6bc, 13, x, 4.1, 2.45)
  }
  // Newel and panelled door below the landing.
  for (const z of [-1.52, 1.52]) {
    slab(p, oak, 1.91, 0.854, z, 0.118, 1.71, 0.118)
    slab(p, cream, 1.91, 0.12, z, 0.159, 0.24, 0.159)
  }
  slab(p, cream, 1.57, 2.93, -1.936, 1.27, 2.25, 0.096)
  slab(p, sage, 1.57, 2.91, -1.864, 1.11, 2.18, 0.076)
  for (const y of [2.41, 3.44]) for (const x of [1.32, 1.82]) slab(p, 0x628383, x, y, -1.814, 0.41, 0.88, 0.036, 0.014)
  drum(p, steel, 1.16, 2.86, -1.745, 0.056, 0.14, 'z')
  slab(p, oak, 0.878, 1.72, 0, 2.54, 0.16, 3.23)
  slab(p, oak, -4.39, 3.51, -0.85, 1.46, 0.18, 1.54)
  for (const s of [-1, 1]) {
    const y0 = s < 0 ? 3.6 : 0
    const z = s * 0.86
    for (const edge of [-0.665, 0.665]) {
      rod(p, iron, 0.057, [-3.63, y0 - 0.09, z + edge], [-0.26, 1.7, z + edge])
    }
    for (let i = 0; i < 10; i++) {
      const x = -3.48 + i * 0.324,
        y = y0 + s * i * 0.18
      slab(p, oak, x, y - 0.032, z, 0.303, 0.058, 1.49, 0.012)
      if (i % 2 === 0) rod(p, iron, 0.014, [x, y, s * 0.18], [x, y + 0.8, s * 0.18])
    }
    rod(p, oak, 0.039, [-3.48, y0 + 0.8, s * 0.18], [-0.24, 2.6, s * 0.18])
  }
  light(p, 0xfff0da, 22, -1.18, 4.9, 0.7)
  light(p, 0xffddaa, 7, -2.24, 1.38, 1.87)
  const man = player(p, 1, 'briefs'),
    cup = mug(p, 0, 0, 0)
  const spill = motes(p, 0x542711, 0.028, 98, (i, t) => [
    0.281 + t * 1.6 + 0.24 * sin(i),
    2.95 + 2.7 * t - 6 * t * t + 0.139 * cos(i),
    0.11 + sin(i * 31) * t,
  ])
  return (cam, u, t) => {
    const down = E(u, 0, 0.48),
      flip = E(u, 0.38, 0.631),
      slide = E(u, 0.61, 0.981)
    const x = -3.21 + 3.839 * down - 4.17 * slide
    const y =
      4.37 -
      1.6 * down -
      0.56 * flip +
      Math.min(0, x + 0.1) * 0.525 * slide ** 0.27 +
      0.058 * Math.abs(sin(x * 9.68)) * slide
    const z = -0.79 + 1.58 * flip
    const stumble = sin(PI * E(u, 0.07, 0.29))
    man.pose(t, {
      at: [x, y, z],
      turn: PI / 2 + flip * 2 * PI,
      lean: 0.53 * stumble,
      stride: sin(u * 33) * (1 - flip),
      pitch: 0.14,
      open: stumble + flip,
      brow: 1,
      hands: [
        [-0.19 - 0.426 * flip, 0.25 + 0.326 * flip, 0.446 - 0.337 * flip],
        [0.24 + 0.226 * stumble, 0.064 + stumble * 0.592, 0.126],
      ],
      feet:
        flip > 0.4
          ? [
              [-0.11, -0.79, 0.187],
              [0.12, -0.788, 0.24],
            ]
          : undefined,
    })
    man.root.rotation.order = 'YXZ'
    man.root.rotation.x = -1.569 * flip - 0.463 * E(slide, 0, 0.24)
    const flight = E(u, 0.36, 0.78)
    cup.position.copy(man.arms[0].end.getWorldPosition(V()))
    if (u > 0.36) cup.position.set(-0.101 + 1.69 * flight, 3.21 + 4 * flight * (1 - flight) - 1.4 * flight, 0.11)
    cup.rotation.z = flight * PI * 3
    spill((u - 0.36) * 4)
    // Look past the underside of the lower run to keep his silhouette above the open treads.
    if (u < 0.081) shot(cam, [-2.69, 0.67, 1.35 + 15 * u], [-3.06, 4.23, -0.76], 67)
    else if (u < 0.4) shot(cam, [x + 1.12, 1.42, 3.54], [x, y + 0.24, z], 43)
    else if (u < 0.625) shot(cam, [-0.67, 1.49, 3.85], [x, y + 0.29, z], 49, -0.13 * sin(PI * flip))
    else shot(cam, [-0.42 - 2.85 * slide, 1.21 - 0.94 * slide, 3.77], [x, y + 0.16, z], 46)
  }
}

// The engine finally starts. The wheels leave without the car.
function garage(env) {
  const p = env.set('room', 'inside')
  mood(env, 'late', 0.009)
  slab(p, surfaceMat(0x796f63, 'floor', 5, 0.54), 0, -0.101, 0, 18, 0.2, 21)
  slab(p, 0x59716c, 0, 2.5, -3.86, 18, 5, 0.21)
  slab(p, iron, 0, 4.9, 0, 18, 0.25, 17)
  for (let i = -8; i <= 8; i++) {
    slab(p, iron, i, 2.4, -3.69, 0.06, 4.8, 0.12)
    slab(p, lit(0x8ba9ce, 0.82), i + 0.5, 3.34, -3.72, 0.88, 0.87, 0.04)
    for (let j = 0; j < 3; j++) slab(p, iron, i + 0.5, 3.12 + j * 0.23, -3.66, 0.91, 0.022, 0.03)
  }
  for (const x of [-6.5, 6.5]) slab(p, 0x32403e, x, 2.5, 0, 0.2, 5, 16)
  mechanicBay(p)
  const { car, wheels } = auto(p, 1, 'golf')
  car.position.set(-1.431, 0.246, -0.94)
  const motor = hatch(car, 0x9d251b)
  const crew = [player(p, 2), player(p, 4)]
  const wrench = node(crew[0].arms[0].end)
  rod(wrench, steel, 0.013, [0, 0.06, 0], [0, 0.06, 0.24])
  drum(wrench, iron, 0, 0.06, 0.24, 0.029, 0.087, 'y')
  hoop(wrench, steel, 0, 0.06, -0.044, 0.034, 0.01, 'y')
  const lamp = node(crew[1].arms[1].end)
  drum(lamp, red, 0, 0.068, 0, 0.024, 0.22)
  drum(lamp, lit(0xffedc4, 2), 0, 0.227, 0, 0.036, 0.14)
  for (let j = 0; j < 6; j++) drum(lamp, iron, 0.043 * cos((j * PI) / 3), 0.231, 0.043 * sin((j * PI) / 3), 0.003, 0.17)
  light(lamp, 0xffc372, 1.21, 0, 0.24, 0)
  light(p, 0xbfd9ff, 15, 2.7, 3.14, -1.83)
  light(p, 0xffd5a5, 12, 1.3, 2.61, 1.87)
  for (const x of [-1.352, 1.352])
    for (const s of [-1, 1]) {
      drum(car, iron, x, 0.326, 0.761 * s, 0.16, 0.12, 'z')
      drum(car, steel, x, 0.326, 0.816 * s, 0.094, 0.069, 'z')
    }
  return (cam, u, t) => {
    const start = E(u, 0.35, 0.4)
    motor(u, t, start)
    const surprise = E(u, 0.55, 0.72)
    const exchange = E(u, 0.79, 0.91)
    crew.forEach(({ pose }, i) => {
      const s = i ? 1 : -1
      const work = sin(14 * t) * (1 - start)
      pose(t, {
        at: [0.17, 0.97, -0.94 + s * 1.14],
        turn: i ? PI - 0.22 : 0.22,
        lean: 0.49 * (1 - start),
        pitch: 0.24 + 0.18 * start - 0.41 * surprise,
        yaw: -s * 1.17 * (surprise - exchange),
        shrug: sin(PI * E(u, 0.8, 1)),
        open: surprise,
        hands: [
          [-0.12 + 0.09 * work, 0.38 - 0.27 * start, 0.413],
          [0.15, 0.42, 0.424],
        ],
        wrists: [
          [0.96, 0, 0],
          [0.28, 0, 0],
        ],
      })
    })
    wheels.forEach((wheel, i) => {
      const release = E(u, 0.41 + 0.016 * i, 0.53 + 0.016 * i)
      const distance = 9 * E(u, 0.49 + 0.018 * i, 0.91 + 0.018 * i)
      wheel.position.set(
        (i < 2 ? -1 : 1) * 1.352 + distance,
        0.326 - 0.246 * release + 0.044 * Math.abs(sin(PI * 4 * release)),
        (i % 2 ? 1 : -1) * (0.823 + 0.94 * release),
      )
      wheel.rotation.z = -distance / 0.326
    })
    if (u < 0.25) shot(cam, [0.91 + u, 1.39, -0.73], [0.22, 1.34, -1.65], 49)
    else if (u < 0.46) shot(cam, [2.93, 1.84, -0.82], [0.08, 1.43, -0.94], 42)
    else if (u < 0.78) shot(cam, [2.84, 0.39, 3.64], [-0.83 + 3 * (u - 0.46), 0.72, -0.74], 43)
    else shot(cam, [3.19 - 0.3 * exchange, 1.82, -0.84], [0.16, 1.49, -0.94], 39)
  }
}

const scenes = { tumble, garage }
export const people = (env, id) => scenes[id]?.(env)
