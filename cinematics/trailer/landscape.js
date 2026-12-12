import * as T from 'three'
import {
  add,
  group,
  mesh,
  ball,
  drum,
  box,
  glow,
  house,
  car,
  view,
  tube,
  ease,
  ivory,
  red,
  dark,
  wood,
  oak,
  boards,
} from './props.js'
import { actor } from './cast.js'
const { sin, cos, PI } = Math
const chrome = new T.MeshStandardMaterial({ color: 0xc2c9d2, metalness: 0.86, roughness: 0.2 })
const asphalt = new T.MeshStandardMaterial({ color: 0x44404a, roughness: 0.68 })

function mill(p) {
  for (let i = 0; i < 13; i++) {
    const x = i * 4 - 24,
      h = 9 + 6 * cos(i * 7)
    drum(p, chrome, x, h / 2, -33, 0.59, h)
    for (let j = 1; j < h; j += 1.35) {
      drum(p, j % 3 < 1.6 ? red : ivory, x, j, -33, 0.61, 0.7)
      drum(p, dark, x, j + 0.4, -33, 0.8, 0.087)
    }
    drum(p, ivory, x, 1.8, -28, 1.89, 4.4)
    ball(p, chrome, x, 4, -28, 1.89, 0.36, 1.89)
    for (let j = 0; j < 3; j++) {
      tube(
        p,
        chrome,
        0.11,
        [x + j * 0.25, 1, -29],
        [x + j * 0.25, 5.4 + j * 0.4, -29],
        [x + 1, 6 + j * 0.4, -29],
        [x + 3.46, 6 + j * 0.4, -29],
        [x + 4, 2, -29],
      )
      box(p, glow(0xff9421, 5), x + j, 5.1, -28, 0.17, 0.13, 0.12)
    }
  }
  drum(p, dark, -8, 9, -30, 0.36, 18)
  add(p, new T.PointLight(0xff6a00, 65), -8, 19, -30)
  const fire = group(p, -8, 18, -30)
  for (let i = 0; i < 15; i++)
    ball(
      fire,
      glow(i % 2 ? 0xff6500 : 0xffae0a, 4),
      0.28 * sin(i),
      0.3 + i * 0.118,
      0.25 * cos(i),
      0.36 - i * 0.015,
      0.77,
      0.32,
    )
  return (t) => {
    fire.scale.y = 1 + 0.22 * sin(t * 24) + 0.12 * sin(t * 43)
    fire.rotation.z = 0.38 + 0.1 * cos(t * 18)
  }
}

function convertible(ride) {
  const paint = new T.MeshPhysicalMaterial({ color: 0xcf2317, roughness: 0.21, metalness: 0.34, clearcoat: 1 })
  const c = car(ride, 0, 0, paint, true)
  const wheels = []
  box(c, 0x50201b, -1.31, 1.53, 0, 0.28, 0.82, 2.19, 0.12)
  for (let i = -6; i <= 6; i++) box(c, 0x833b26, -1.15, 1.56, i * 0.155, 0.09, 0.63, 0.142, 0.043)
  for (const s of [-1, 1]) {
    box(c, paint, 0, 1.415, s * 1.17, 3.12, 0.29, 0.154, 0.064)
    box(c, chrome, 0, 1.57, s * 1.17, 3.09, 0.038, 0.129)
  }
  for (const s of [-1, 1]) {
    for (const a of [-1, 1]) {
      const wheel = group(c, s * 1.68, 0.53, a * 1.405)
      wheels.push(wheel)
      drum(wheel, chrome, 0, 0, 0, 0.33, 0.06).rotation.x = PI / 2
      for (let j = 0; j < 12; j++) {
        const b = (j * PI) / 6
        ball(wheel, dark, 0.228 * cos(b), 0.228 * sin(b), a * 0.028, 0.071, 0.034, 0.01).rotation.z = b
      }
      drum(wheel, chrome, 0, 0, a * 0.047, 0.13, 0.062).rotation.x = PI / 2
      mesh(c, new T.TorusGeometry(0.458, 0.108, 20, 80), dark, s * 1.68, 0.56, a * 1.285)
    }
    box(c, chrome, 0, 0.53, s * 1.25, 4.98, 0.076, 0.046)
    box(c, chrome, -0.59, 1.095, s * 1.26, 0.29, 0.047, 0.045)
    box(c, chrome, 2.683, 0.543, 0, 0.115, 0.129, 2.41)
    box(c, ivory, 1.51, 1.68, s * 1.12, 0.06, 0.83, 0.06).rotation.z = 0.34
    ball(c, chrome, 1.28, 1.51, s * 1.35, 0.116, 0.095, 0.17)
    box(c, 0x552c25, s > 0 ? 0.035 : -0.53, 1.46, s * 0.56, 0.24, 0.77, 0.9, 0.11)
  }
  for (let i = -5; i <= 5; i++) box(c, chrome, 2.71, 0.89 + i * 0.038, 0, 0.04, 0.019, 0.88)
  box(
    c,
    new T.MeshStandardMaterial({ color: 0xb5deff, transparent: true, opacity: 0.27, roughness: 0.12 }),
    1.51,
    1.68,
    0,
    0.06,
    0.83,
    2.25,
  ).rotation.z = 0.34
  box(c, chrome, 1.37, 2.08, 0, 0.07, 0.07, 2.31)
  mesh(c, new T.TorusGeometry(0.24, 0.037, 12, 48), dark, 1.13, 1.74, 0.61).rotation.y = PI / 2
  const crew = [
    actor(c, 0.58, 1.14, 0.58, 0, 'shades'),
    actor(c, -0.85, 1.24, 0.5, 1),
    actor(c, -0.02, 1.26, -0.58, 2, 'shades'),
  ]
  crew.forEach(({ body }) => (body.rotation.y = 1.38))
  for (const [i, { body }] of crew.entries()) {
    for (const s of [-1, 1]) ball(body, 0x243147, s * 0.161, 0.067, 0.265, 0.148, 0.166, i === 1 ? 0.36 : 0.465)
  }
  crew[2].right.joint.rotation.z = 1.19
  crew[2].right.elbow.rotation.z = -1.24
  for (const arm of [crew[0].left, crew[0].right]) {
    arm.joint.rotation.x = -0.87
    arm.elbow.rotation.x = -1.32
  }
  return (u, t, beat) => {
    for (const wheel of wheels) wheel.rotation.z = -t * 19
    c.position.y = 0.019 * sin(beat * PI)
    crew.forEach(({ act, body }, i) => {
      body.rotation.z = 0.06 * sin(beat * PI + i)
      act(t, {
        turn: i === 1 ? -0.86 + 0.39 * sin(beat * 0.8) : -0.15 - 0.48 * ease(u, 0.47, 0.7),
        wind: 1,
        smile: 1,
        open: 0.45 + 0.3 * sin(beat * PI + i),
        tilt: 0.1 * sin(beat * PI + i),
      })
    })
    crew[1].left.joint.rotation.z = -0.92 - 1.6 * ease(u, 0.14, 0.35) + 0.16 * sin(t * 6)
    crew[1].left.elbow.rotation.x = -0.58
  }
}

export function landscape(name, p) {
  if (name === 'village') {
    for (let i = -4; i <= 4; i++) {
      const farm = group(p, i * 12, 0, -8 - 6 * cos(i * 7))
      farm.rotation.y = sin(i * 7) * 0.7
      farm.scale.setScalar(1 + 0.26 * sin(i * 11))
      house(farm, 0, 0, !i)
    }
    for (let i = -15; i <= 15; i++) {
      drum(p, 0xb47d38, i * 3, 1, 7 + 4 * sin(i * 19), 1, 1.6).rotation.x = PI / 2
      box(p, oak, i * 2, 0.68, -3, 0.112, 1.5, 0.12)
    }
    for (const y of [0.48, 1]) box(p, oak, 0, y, -3, 60, 0.13, 0.08)
    const birds = []
    for (let i = 0; i < 11; i++) {
      const b = group(p, i * 1.1, 7 + cos(i), -16 + 3 * sin(i))
      birds.push([b, [-1, 1].map((s) => ball(b, dark, s * 0.26, 0, 0, 0.35, 0.035, 0.15))])
    }
    return (cam, u, t) => {
      birds.forEach(([b, w], i) => {
        b.position.x = 17 * u - 13 + i * 1.1
        w[0].rotation.z = 0.6 * sin(8 * t + i)
        w[1].rotation.z = -w[0].rotation.z
      })
      view(cam, -12 + 19 * u, 14 - 11 * ease(u), 20 - 18 * u, 0, 3, -11)
    }
  }
  if (name === 'river') {
    for (let i = -7; i <= 7; i++) {
      const h = group(p, 7 * i, 0, -6)
      h.scale.y = 1 + 0.24 * cos(i * 1.54)
      house(h, 0, 0, false)
      box(h, boards, 0, 1.55, 2.64, 2.21, 3.11, 0.13)
      for (const s of [-1, 1]) box(h, wood, 0, 1.6, 2.77, 0.124, 3.61, 0.12).rotation.z = 0.6 * s
      drum(p, oak, 7 * i, 1, -1, 0.21, 2.8)
    }
    box(p, oak, 0, 0, -6, 106, 1, 9)
    const yacht = group(p, 0, 0, 4)
    ball(yacht, ivory, 0, 0.18, 0, 2.36, 0.41, 0.8)
    drum(yacht, wood, 0, 2.47, 0, 0.047, 5.13)
    const sail = new T.Shape()
    sail.moveTo(0, 0.84)
    sail.lineTo(-1.85, 0.84)
    sail.lineTo(0, 4.9)
    mesh(yacht, new T.ShapeGeometry(sail), new T.MeshStandardMaterial({ color: ivory, side: T.DoubleSide }), 0, 0, 0)
    return (cam, u, t) => {
      yacht.position.x = -6 + 14 * u
      yacht.rotation.x = 0.14 * sin(2 * t)
      view(cam, -21 + 24 * u, 1.16 + u * 2, 9, 6 * u, 2.3, -4)
    }
  }
  if (name === 'refinery') {
    const flicker = mill(p)
    const ship = group(p, 0, 0, -12)
    box(ship, dark, 0, 0.48, 0, 28, 2.8, 4, 1)
    box(ship, red, 0, 0.12, 0, 28.12, 0.69, 4.03, 0.31)
    box(ship, ivory, -10, 3, 0, 4, 4, 3)
    for (let i = 0; i < 7; i++) box(ship, glow(0xffba57), -11.52 + i * 0.51, 4.43, 1.51, 0.35, 0.35, 0.04)
    drum(ship, dark, -10, 5.2, 0, 0.07, 3.1)
    for (let i = 0; i < 5; i++) {
      drum(ship, red, 4 * i - 6, 2, 0, 1.55, 1.44)
      drum(ship, chrome, 4 * i - 6, 2.74, 0, 1.55, 0.09)
    }
    for (let j = 0; j < 26; j++) drum(ship, chrome, j - 13, 2.13, 1.81, 0.023, 0.8)
    box(ship, chrome, 0, 2.51, 1.81, 26, 0.045, 0.045)
    return (cam, u, t) => {
      flicker(t)
      ship.position.x = 4 - 9 * u
      view(cam, 12 - 23 * u, 1.5 + 10 * ease(u), 17 - 10 * u, -5, 4 + 4 * u, -22)
    }
  }
  if (['queue', 'bridge', 'train'].includes(name)) {
    const train = name === 'train',
      queue = name === 'queue'
    const base = queue ? 0.26 : train ? 7 : 4
    const ride = group(p, 0, base, 0)
    box(p, asphalt, 0, base - 0.33, 0, 480, 0.66, 6)
    for (let i = -30; i <= 14; i++) {
      const x = i * 8
      if (!queue) {
        drum(p, 0x827971, x, base / 2 - 1, 0, 0.7, base + 1)
        box(p, ivory, x, base - 1, 0, 1.6, 0.68, 5.7)
      }
      if (!train) box(p, ivory, x, base + 0.01, 1.98, 3, 0.02, 0.14)
      for (let j = 0; j < 4; j++) box(p, chrome, x + j * 2, base + 0.48, -2.8, 0.11, 0.96, 0.11)
    }
    box(p, chrome, 0, base + 0.97, -2.8, 450, 0.14, 0.14)
    if (queue) {
      for (let i = 1; i <= 40; i++) car(ride, -6 * i, 0, [red, ivory, 0x257795, 0x328178, dark][i % 5])
      box(ride, red, 2, 1.69, 0, 2, 3, 2.6, 0.15)
      box(ride, dark, 2.96, 2.35, 0, 0.13, 1, 2.32)
      for (const s of [-1, 1]) {
        box(ride, glow(ivory, 4), 3.02, 1, s * 0.87, 0.1, 0.33, 0.54)
        box(ride, dark, 2, 2.35, s * 1.31, 1.49, 1, 0.04)
      }
      drum(ride, chrome, -1, 1.76, 0, 1.28, 4).rotation.z = PI / 2
      for (const x of [-2, 0, 2]) drum(ride, dark, x, 0.54, 0, 0.54, 3).rotation.x = PI / 2
      return (cam, u) => {
        ride.position.x = 6 * u
        view(cam, 12 - 7 * u, 2 + 17 * ease(u), 5 + 7 * u, 2 - 24 * ease(u), 1, 0)
      }
    }
    if (train) {
      for (const side of [-1, 1]) {
        box(p, dark, 0, base + 0.08, side, 160, 0.13, 0.14)
        for (let i = -4; i <= 4; i++) {
          const x = i * 17
          tube(p, red, 0.23, [x - 8.5, base, side * 2.7], [x, base + 6, side * 2.7], [x + 8.5, base, side * 2.7])
          for (let j = -3; j <= 3; j++)
            drum(p, red, x + j * 2, base + 2.9 - j * j * 0.2, side * 2.7, 0.054, 5.8 - j * j * 0.4)
        }
      }
      box(ride, dark, 5.93, 2.4, 0, 0.1, 1.42, 2.6, 0.05)
      for (const side of [-1, 1]) box(ride, glow(ivory, 6), 5.95, 1, side, 0.12, 0.32, 0.5)
      for (let i = -4; i <= 0; i++) {
        for (const offset of [-4, 4]) drum(ride, dark, 12 * i + offset, 0.39, 0, 0.34, 2.8).rotation.x = PI / 2
        box(ride, ivory, 12 * i, 1.93, 0, 11.86, 3.5, 3, 0.38)
        box(ride, red, 12 * i, 1, 1.5, 11.74, 0.44, 0.03)
        for (let j = -4; j <= 4; j++) box(ride, 0x163146, 12 * i + j * 1.22, 2.35, 1.51, 1.07, 1.47, 0.1, 0.05)
      }
      return (cam, u) => {
        ride.position.x = -30 + 70 * u
        view(cam, 28 - 23 * u, 2 + 16 * u, 14 + 23 * u, -14 + 32 * u, 8, 0)
      }
    }
    const drive = convertible(ride)
    const flicker = mill(p)
    return (cam, u, t, beat) => {
      const x = (ride.position.x = -31 + 62 * u)
      drive(u, t, beat)
      flicker(t)
      // Low chase into a passenger close-up on the guitar accent.
      if (u < 0.4) view(cam, x + 9 - 12 * u, base + 1.17, 8, x, base + 1.55, 0)
      else if (u < 0.8) view(cam, x + 0.81 - 4 * (u - 0.4), base + 3.75, 3.81, x - 0.19, base + 2.19, 0.06)
      else view(cam, 24, base + 4 + (u - 0.8) * 24, 10, x, base + 2, 0)
    }
  }
}
