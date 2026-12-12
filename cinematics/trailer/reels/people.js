// The people of the film: a fall with a coffee cup, and an evening in the garage.
import { mechanicBay, hatch, teardown } from '../art/service.js'
import {
  finish,
  T,
  V,
  PI,
  cos,
  sin,
  cream,
  red,
  black,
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
  form,
  hoop,
} from '../art/workshop.js'
import { player } from '../art/players.js'
import { auto } from '../art/transport.js'
import { mood } from '../art/dream.js'
import { radio, pot, mug } from '../art/town.js'

// Down the stairs in his underwear, round the landing and off along the banister.
function tumble(e) {
  const p = e.set('room', 'inside', 14)
  mood(e, 'sunny', 0.006)
  const paint = finish(0xffcf70, 0.85)
  light(p, 0xfff0d8, 22, 0, 4.4, 4.6)
  slab(p, paint, -4.886, -1, 3.48, 0.24, 8, 3.36)
  slab(p, oak, -3.69, -0.118, 1.462, 3.271, 0.209, 4.811)
  const tile = surfaceMat(0x9c8973, 'stone', 2)
  slab(p, paint, 0, -7, -1.69, 28, 54, 0.24)
  slab(p, paint, -4.886, 1, 0, 0.24, 39, 4)
  slab(p, paint, 2.053, -5, 0, 0.19, 54, 4)
  for (let j = 0; j < 1; j++) {
    const floor = node(p, 0, -3.6 * j, 0)
    for (const s of [-1, 1]) {
      const z = 0.761 * s
      const rail = s === -1 ? 4.4 : 0.8
      if (s < 0) rod(floor, oak, 0.037, [-3.48, rail, z * 1.95], [-0.26, 2.6, z * 1.95])
      rod(floor, iron, 0.072, [-3.62, rail - 1.11, z], [-0.19, 1.56, z])
      for (let i = 0; i < 5; i++) {
        const x = -3.48 + i * 0.648
        const y = s === -1 ? 3.6 - 0.36 * i : 0.36 * i
        if (s < 0) rod(floor, iron, 0.015, [x, y, z * 1.95], [x, y + 0.8, z * 1.95])
      }
    }
    slab(floor, oak, 1.911, 1.739, 0, 0.144, 0.146, 3.051)
    slab(floor, 0x514c38, 1.968, 2.73, 0, 0.06, 1.923, 1.331)
    slab(floor, oak, 1.923, 2.77, 0, 0.048, 1.881, 1.138)
    drum(floor, steel, 1.85, 2.679, 0.416, 0.037, 0.179, 'x')
    for (let j = 0; j < 4; j++) {
      slab(floor, cream, 1.891, 2.559 + j * 0.184, 0, 0.044, 0.024, 0.793)
    }

    slab(floor, oak, 0.842, 1.71, 0, 2.31, 0.17, 3.04)
    for (let i = 0; i < 10; i++) {
      const x = -3.48 + i * 0.324
      for (const s of [-1, 1]) {
        const y = s === -1 ? 3.6 - 0.18 * i : 0.18 * i
        slab(floor, tile, x, y - 0.139, s * 0.761, 0.339, 0.268, 1.46)
        slab(floor, oak, x, y - 0.013, s * 0.761, 0.346, 0.026, 1.49)
        if (i % 2 === 0) rod(floor, iron, 0.015, [x, y, 0], [x, y + 0.8, 0])
      }
    }
    for (const s of [-1, 1]) rod(floor, oak, 0.032, [-3.48, s === -1 ? 4.4 : 0.8, 0], [-0.26, 2.6, 0])
    slab(floor, oak, -4.04, -0.11, 0, 1.37, 0.22, 3.01)
    light(floor, 0xffdb9c, 8, -0.52, 3.97, 0.429)
    light(floor, 0xffe6bc, 3.7, -3.18, 1.782, 1.366)
    slab(floor, lit(cream, 3), 1.914, 3.833, 0, 0.148, 0.053, 1.3)
  }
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
    if (u < 0.36) shot(cam, [1.58, 3.64, 1.163], [x, y + 0.19, z], 39)
    else shot(cam, [-1.16 + 1.1 * cos(u * 5), 3.49, 6.18], [x, y + 0.18, z], 41, -0.09 * sin(2 * PI * u))
  }
}

// Two friends take an engine out, look at each other, and put it back.
function garage(env) {
  const p = env.set('room', 'inside')
  mood(env, 'sunny', 0.006)
  env.bloom = 0.119
  slab(p, surfaceMat(0xd9cdb8, 'floor', 5, 0.42), 0, -0.101, 0, 18, 0.2, 21)
  slab(p, 0x7ecbe8, 0, 3, -4, 19, 7, 0.2)
  for (let j = -6; j <= 6; j++) {
    slab(p, cream, j, 2.4, -3.82, 0.111, 5, 0.17)
    slab(p, lit(0xfff3c9, 1), j + 0.48, 3.11, -3.836, 0.76, 0.9, 0.03)
  }
  light(p, 0xfff0d8, 30, -0.4, 3.3, 3.4)
  light(p, 0xffdcae, 10, -0.366, 2.289, 1.32)
  light(p, 0xfff0d8, 12, 2.732, 1.935, 2.57)
  const { car } = auto(p, 1, 'golf')
  car.position.set(-1.431, 0.246, -0.94)
  car.traverse((o) => {
    if (o.isMesh && o.material.metalness > 0.38) {
      o.material = o.material.clone()
      o.material.roughness = 0.512
    }
  })
  mechanicBay(p)
  const motor = hatch(car, 0xc73a26)
  for (const s of [-1, 1]) {
    drum(p, iron, 0.716, 0.11, -0.94 + s * 0.147, 0.087, 0.977, 'x')
    oval(p, 0x73402b, 1.224, 0.128, -0.94 + s * 0.147, 0.183, 0.141, 0.096)
  }
  const friends = [player(p, 1), player(p, 4)]
  slab(p, oak, 0.4, 0.896, 1.595, 4, 0.116, 0.917)
  radio(p, -0.872, 0.962, 1.468)
  pot(p, 1.552, 0.96, 1.441)
  for (let j = 0; j < 7; j++) {
    const mag = node(p, 0.94, 0.964 + j * 0.014, 1.776)
    mag.rotation.y = sin(j) * 0.34
    slab(mag, j % 2 ? cream : red, 0, 0, 0, 0.306, 0.013, 0.224)
    slab(mag, black, -0.029, 0.008, 0, 0.177, 0.003, 0.164)
    slab(mag, cream, 0.137, 0.018, 0.088, 0.048, 0.005, 0.056).rotation.z = -0.52
  }
  const bolt = node(p, 0.369, 0.957, 1.786)
  form(bolt, new T.CylinderGeometry(0.026, 0.026, 0.019, 6), steel, 0, 0.011, 0)
  drum(bolt, steel, 0, 0.049, 0, 0.012, 0.064)
  for (let j = 0; j < 14; j++) hoop(bolt, steel, 0, 0.023 + j * 0.004, 0, 0.012, 0.0017, 'y')
  const tools = teardown(p)
  const disc = node(p, -0.571, 1.177, 0.075)
  drum(disc, iron, 0, 0, 0, 0.105, 0.021, 'z')
  slab(disc, 0x27483d, 0.091, 0.077, 0, 0.247, 0.067, 0.067)
  const glow = light(p, 0xff721d, 2, -0.546, 1.053, 0.164)
  const sparks = motes(disc, new T.Color(8, 3, 0.29), 0.014, 832, (i, t) => {
    const k = (t * 2 + i * 0.013) % 1
    return [-1.43 * k, -0.079 + sin(i) * k * 0.61 - 1.13 * k * k, 0.22 * k * cos(13 * i)]
  })
  return (cam, u, t) => {
    const look = E(u, 0.637, 0.733) - E(u, 0.843, 0.919)
    const shrug = sin(PI * E(u, 0.751, 0.895))
    disc.visible = u < 0.2
    glow.intensity = disc.visible ? 1.442 + sin(54 * t) : 0
    sparks(t)
    const pulling = E(u, 0.131, 0.217) - E(u, 0.541, 0.617)
    friends.forEach((f, i) => {
      const s = i ? -1 : 1
      const gesture = 0.5 + 0.5 * sin(t * 19 + i * 2.83)
      const useDisc = !i && disc.visible
      const angle = useDisc ? -2.481 : s * (0.043 + 0.259 * pulling)
      const work = [
        [-0.17, 0.094 + 0.138 * gesture, 0.491 - 0.072 * gesture],
        [0.116, 0.065 + 0.181 * (1 - gesture), 0.417 + 0.103 * gesture],
      ]
      const hands = useDisc
        ? [
            [-0.153, 0.263, 0.485],
            [0.072, 0.218, 0.549],
          ]
        : pulling > 0.143
          ? work
          : undefined
      f.pose(t, {
        at: [i ? 0.858 : -0.214, 0.971, 0.693],
        turn: angle,
        lean: pulling * (0.208 + 0.104 * gesture),
        yaw: s * (0.223 + look * 0.929),
        gaze: s * (look - 0.1),
        pitch: 0.533 * (1 - look) + pulling * 0.147,
        brow: look,
        shrug,
        smile: E(u, 0.879, 0.957),
        hands,
      })
    })
    tools(u, E)
    motor(u, t, E(u, 0.887, 0.914))
    car.position.y = 0.246 + 0.008 * E(u, 0.862, 0.94) * sin(t * 71)
    if (u < 0.113) shot(cam, [3.481, 0.414, 2.57], [0.634, 0.384, -0.933], 29)
    else if (u < 0.2) shot(cam, [-1.58, 1.303, 0.948], [-0.528, 1.117, 0.115], 29)
    else if (u < 0.6) shot(cam, [0.269 + 0.61 * (u - 0.4), 3.741, 2.418], [0.196, 1.031, 1.201], 49)
    else if (u < 0.701) shot(cam, [0.314, 0.997, 2.045], [0.369, 0.992, 1.79], 29)
    else if (u < 0.901) shot(cam, [0.084 - 0.411 * look, 1.627, 3.13], [0.319, 1.486, 0.741], 32)
    else shot(cam, [3.58, 1.137, 1.76], [0.711, 0.92, -0.731], 31)
  }
}

const scenes = { tumble, garage }
export const people = (env, id) => scenes[id]?.(env)
