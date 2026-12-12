import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import {
  group,
  mesh,
  ball,
  drum,
  box,
  glow,
  view,
  tube,
  ease,
  ivory,
  red,
  dark,
  wood,
  oak,
  skin,
  spray,
  sparks,
  grain,
  lathe,
  add,
  car,
} from './props.js'
import { actor, hand } from './cast.js'
const { sin, cos, PI } = Math
const walnut = grain('#4b2824', 170)
walnut.roughness = 0.21
const steel = new T.MeshStandardMaterial({ color: 0xbec5ce, metalness: 0.78, roughness: 0.25 })
const glass = new T.MeshPhysicalMaterial({
  color: 0xceeaff,
  transparent: true,
  opacity: 0.32,
  roughness: 0.06,
  clearcoat: 1,
})
function lamp(p, x, y, z, power, color = 0xffad5e) {
  ball(p, glow(color, 3), x, y, z, 0.097)
  return add(p, new T.PointLight(color, power), x, y, z)
}
function steam(p, x, y, z, scale) {
  const plumes = []
  for (let i = 0; i < 32; i++) {
    const m = new T.MeshBasicMaterial({ color: ivory, transparent: true, depthWrite: false })
    plumes.push(ball(p, m, 0, 0, 0, 0.1))
  }
  return (t) =>
    plumes.forEach((v, i) => {
      const f = (t * 0.56 + i / 32) % 1
      v.position.set(x + sin(i + 0.8 * t) * f * 0.19 * scale, y + f * scale, z + cos(i * 13) * 0.11 * f * scale)
      v.scale.setScalar(scale * (0.034 + 0.18 * f))
      v.material.opacity = 0.14 * (1 - f) ** 2
    })
}

export function interior(name, p) {
  if (name === 'classroom') {
    box(p, 0x899f90, -2, 1, -2, 6, 5, 0.24)
    box(p, oak, 0, -0.05, 0, 20, 0.14, 10)
    box(p, 0x899f90, 2, 0.22, -1.6, 4, 0.93, 0.15)
    box(p, 0x1e433b, -1.47, 1.56, -1.81, 3.8, 1.76, 0.13)
    box(p, wood, -1.47, 0.68, -1.71, 3.97, 0.09, 0.2)
    for (let i = 0; i < 7; i++) box(p, ivory, i * 0.62 + 0.65, 1.6, -1.49, 0.08, 4, 0.09)
    box(p, wood, 2.38, 0.67, -1.45, 3, 0.18, 0.44)
    for (let i = 0; i < 3; i++) box(p, oak, -1.93 * i, 0.37, 0.45, 1.88, 0.149, 0.98)
    box(p, ivory, 0, 0.46, 0.61, 0.82, 0.035, 0.43).rotation.y = 0.24
    drum(p, 0xfabe21, -0.135, 0.51, 0.63, 0.022, 0.47).rotation.z = 1.91
    const a = actor(p, 0, 0, 0, 0)
    a.left.joint.rotation.x = -0.87
    a.left.elbow.rotation.x = -2.19
    a.left.elbow.rotation.z = 0.49
    const dust = spray(p, ivory, 175, 0.006, (i, t) => [
      1.46 * cos(i) + 0.29 * sin(t + i),
      1 + sin(i * 4 + 0.41 * t),
      sin(17 * i),
    ])
    return (cam, u, t) => {
      const gaze = ease(u, 0.24, 0.63)
      a.act(t, {
        turn: 0.96 * gaze,
        nod: 0.49 - 0.67 * gaze,
        tilt: 0.14,
        look: gaze,
        lift: gaze * 0.4,
        smile: gaze * 0.76,
      })
      dust(t)
      view(cam, -0.94 + 2.03 * u, 1.12, 3.66 - 1.79 * u, 0.34, 0.92 + 0.31 * u, 0)
    }
  }
  if (name === 'sauna') {
    box(p, oak, 0, 1, -1.28, 16, 6, 0.22)
    box(p, oak, 0, 0, 0, 16, 0.22, 10)
    for (const side of [-1, 1]) box(p, oak, side * 3.14, 1, 1, 0.21, 6, 6)
    for (let i = -16; i <= 16; i++) box(p, wood, i * 0.28, 1, -1.145, 0.021, 5, 0.04)
    box(p, oak, 0, 0.32, 0, 7, 0.25, 1.48)
    for (const s of [-1, 1]) lamp(p, s * 2.07, 1.99, -0.92, 4)
    const men = []
    for (let i = 0; i < 4; i++) {
      const a = actor(p, (i - 1.5) * 1.17, 0.54, 0, i, 'bare')
      men.push(a)
      box(a.body, ivory, 0, -0.139, 0.25, 0.767, 0.34, 0.95, 0.16)
      for (const s of [-1, 1]) drum(a.body, skin, s * 0.181, -0.499, 0.61, 0.138, 0.72)
      a.right.joint.rotation.x = -1.24
      const can = group(a.right.elbow, 0, -0.46, 0)
      drum(can, red, 0, 0, 0, 0.106, 0.315)
      for (const s of [-1, 1]) drum(can, steel, 0, 0.155 * s, 0, 0.107, 0.026)
      drum(can, ivory, 0, -0.049, 0, 0.107, 0.058)
    }
    const vapor = steam(p, -0.31, 0.53, 1.51, 1.41)
    return (cam, u, t) => {
      men.forEach((a, i) => {
        const cheers = ease(u, 0.19 + i * 0.04, 0.47 + i * 0.04) - ease(u, 0.73, 0.96)
        a.right.elbow.rotation.x = -1.11 - 0.86 * cheers
        a.act(t, { turn: i % 2 ? -0.53 : 0.42, smile: 1, open: cheers * 0.8, nod: -cheers * 0.23, squint: cheers })
      })
      vapor(t)
      view(cam, -2.61 + 5 * u, 1.29, 5.63 - u, 0.1, 1.48, 0)
    }
  }
  if (name === 'garage') {
    box(p, 0x33394c, 0, 2, -3, 19, 7, 0.3)
    for (let j = -4; j <= 4; j++) {
      box(p, steel, j * 1.17, 2, -2.7, 0.07, 6, 0.1)
      box(p, glow(0xbdeeff, 0.69), j * 1.01, 2.4, -2.63, 0.88, 0.44, 0.03)
    }
    const vehicle = car(p, -1.81, -0.97, 0x183e58, false)
    box(vehicle, 0x16446d, 2.52, 1.98, 0, 1.67, 0.11, 2.47).rotation.z = 0.82
    const team = [actor(p, -0.51, 0.115, 0.96, 2), actor(p, 0.71, 0.115, 0.96, 1)]
    for (const s of [-1, 1]) ball(p, wood, 1.39, 0.117, -1 + s * 0.21, 0.48, 0.21, 0.17)
    box(p, walnut, 0, 0.47, 1.89, 5, 0.21, 1)
    const bolt = group(p, 0.06, 0.577, 1.79)
    mesh(bolt, new T.CylinderGeometry(0.098, 0.098, 0.061, 6), steel, 0, 0.031, 0)
    drum(bolt, steel, 0, 0.13, 0, 0.046, 0.16)
    for (let i = 0; i < 8; i++) drum(bolt, steel, 0, 0.079 + i * 0.016, 0, 0.053, 0.008)
    const grinder = group(p, -0.83, 1.24, 0.42)
    const flash = add(grinder, new T.PointLight(0xff8e43, 3), 0, 0, 0)
    add(p, new T.PointLight(0xffc478, 3.54), -0.52, 1.94, 2.53)
    add(p, new T.PointLight(0x77c8ff, 3.25), 1.2, 1.17, 2.04)
    const grinderDisc = drum(grinder, steel, 0, 0.063, 0, 0.07, 0.031)
    grinderDisc.rotation.x = PI / 2
    box(grinder, 0x20486d, -0.083, 0.113, 0, 0.2, 0.08, 0.096)

    const shower = sparks(grinder, 390)
    grinder.scale.setScalar(2.83)
    return (cam, u, t) => {
      const glance = ease(u, 0.49, 0.59) - ease(u, 0.81, 0.94)
      grinder.visible = u < 0.3
      team[0].left.joint.rotation.x = 0.71 * (1 - ease(u, 0.3, 0.5))
      team[0].left.elbow.rotation.x = 1.95 * (1 - ease(u, 0.3, 0.5))
      flash.intensity = 2.2 + 1.6 * sin(t * 111)
      shower(t)
      team.forEach((a, i) => {
        const s = i ? -1 : 1
        a.act(t, {
          turn: s * (0.32 + 0.76 * glance),
          nod: 0.62 * (1 - glance),
          lift: glance,
          smile: ease(u, 0.8, 0.99),
        })
        a.body.position.y = 0.115 + 0.115 * sin(PI * ease(u, 0.6, 0.81))
        a.left.joint.rotation.z = -0.12 - 0.65 * glance
        a.right.joint.rotation.z = 0.12 + 0.65 * glance
      })
      vehicle.position.y = 0.035 * ease(u, 0.81, 0.89) * sin(t * 57)
      if (u < 0.3) view(cam, -3 + 5 * u, 1.04, 3, -0.89, 1.28, 0.6)
      else if (u < 0.5) view(cam, 0.48 - u, 0.91, 2.42, 0.06, 0.69, 1.78)
      else view(cam, 1 - u, 1.22, 4.41 - u * 0.85, 0.09, 1.07, 1)
    }
  }
  if (name === 'kitchen') {
    box(p, 0xffdaa4, -2, 1, -2, 5.4, 6, 0.14)
    box(p, oak, 0, 0, 0, 5, 0.33, 3)
    for (let i = 0; i < 3; i++) box(p, wood, 0.81 + i * 1.2, 1, -2, 0.14, 4, 0.21)
    box(p, wood, 1.9, 0.51, -1.99, 2.48, 0.14, 0.27)
    const coffee = group(p, 0.36, 0.19, 0.42)
    lathe(coffee, ivory, 0, 0, 0, [
      [0, 0],
      [0.18, 0],
      [0.214, 0.38],
      [0.19, 0.385],
      [0.152, 0.06],
      [0, 0.06],
    ])
    drum(coffee, 0x291417, 0, 0.34, 0, 0.193, 0.013)
    mesh(coffee, new T.TorusGeometry(0.117, 0.032, 20, 48), ivory, 0.21, 0.22, 0)
    const vapor = steam(coffee, 0, 0.36, 0, 0.84)
    box(p, walnut, -0.59, 0.61, -0.58, 1.49, 0.87, 0.49, 0.1)
    for (let i = 0; i < 21; i++) box(p, dark, -1.19 + i * 0.038, 0.61, -0.331, 0.022, 0.61, 0.026)
    for (let i = 0; i < 2; i++) drum(p, steel, -0.18, 0.44 + i * 0.34, -0.296, 0.115, 0.071).rotation.x = PI / 2
    tube(p, steel, 0.014, [-0.93, 1, -0.58], [-1.85, 2.16, -0.58])
    return (cam, u, t) => {
      vapor(t)
      view(cam, -0.63 + 1.62 * u, 0.68, 2.39 + u, -0.23 + 0.72 * u, 0.66, 0.17)
    }
  }
  if (name === 'servers') {
    const leds = [glow(0x24d3ff), glow(0xf56019)]
    for (const s of [-1, 1])
      for (let i = 0; i < 20; i++) {
        box(p, dark, s * 2, 2, 9 - i * 2, 1.5, 4, 1.97, 0)
        for (let j = 0; j < 13; j++) {
          box(p, steel, s * 1.246, 0.31 + j * 0.27, 9 - i * 2, 0.03, 0.203, 1.8, 0)
          box(p, leds[+(j % 4 === 0)], s * 1.213, 0.32 + j * 0.27, 9.43 - i * 2, 0.04, 0.055, 0.26, 0)
        }
      }
    box(p, dark, 0, 0, 0, 12, 0.2, 90)
    box(p, dark, 0, 4, 0, 12, 0.2, 90)
    for (let i = -5; i < 3; i++) box(p, glow(0x6184ae), 0, 3.84, i * 4, 1.37, 0.06, 0.28)
    const chair = group(p, 0, 0, -12)
    drum(chair, steel, 0, 0.48, 0, 0.07, 0.8)
    for (let i = 0; i < 5; i++) {
      const leg = group(chair, 0, 0.21, 0)
      leg.rotation.y = i * PI * 0.4
      box(leg, steel, 0.242, 0, 0, 0.61, 0.058, 0.068)
      ball(leg, dark, 0.51, -0.04, 0, 0.077)
    }
    box(chair, red, 0, 0.82, 0, 1, 0.2, 1, 0.09)
    box(chair, red, 0, 1.42, -0.45, 1, 1.2, 0.2, 0.1)
    add(p, new T.PointLight(0x49ccff, 20), 0, 3, -11)
    return (cam, u, t, beat) => {
      leds[0].color.set(0x27cded).multiplyScalar(1 + 4 * Math.max(0, cos(beat * PI)) ** 12)
      chair.rotation.y = -0.46 + u * 1.73
      view(cam, 0, 1.51 - 0.43 * u, 7 - 16 * ease(u), 0, 1.18, -12)
    }
  }
  if (name === 'street') {
    const reflection = new Reflector(new T.PlaneGeometry(34, 40), {
      color: 0x575361,
      textureWidth: 1024,
      textureHeight: 512,
    })
    reflection.rotation.x = -PI / 2
    p.add(reflection)
    const paving = new T.MeshStandardMaterial({ color: 0x454451, transparent: true, opacity: 0.58, roughness: 0.24 })
    for (let i = -13; i <= 13; i++)
      for (let j = -10; j <= 9; j++) box(p, paving, (j + 0.5 * (i % 2)) * 0.64, 0, i * 0.44, 0.621, 0.041, 0.424, 0.018)
    const lamps = []
    for (const side of [-1, 1])
      for (let i = -3; i <= 2; i++) {
        const block = group(p, 5.01 * side, 0, 5 * i)
        box(block, i % 2 ? 0xa47661 : 0x607382, 0, 4, 0, 4, 8, 4.94)
        for (let j = 0; j < 3; j++)
          for (const s of [-1, 1]) {
            const lit = side === 1 && i === -1 && j === 1 && s === 1
            box(block, ivory, -side * 2, 1.5 + 2.47 * j, s, 0.121, 1.75, 1.28)
            box(block, lit ? glow(0xffb64c, 3) : dark, -side * 2.08, 1.5 + 2.47 * j, s, 0.08, 1.58, 1.12)
            box(block, ivory, -side * 2.16, 1.5 + 2.47 * j, s, 0.05, 1.58, 0.073)
          }
        if (side === 1) {
          drum(p, dark, 2.42, 1.33, 5 * i, 0.045, 2.77)
          lamps.push(lamp(p, 2.42, 2.78, 5 * i, 16))
        }
      }
    const rain = spray(p, 0x98b1d0, 900, 0.013, (i, t) => [sin(i) * 3, 5 - ((t * 4 + i * 0.637) % 5), 12 * cos(3 * i)])
    return (cam, u, t) => {
      rain(t)
      lamps.forEach((l, i) => {
        l.visible = u < 0.42 + i * 0.087
      })
      view(cam, -1.06, 1.23, 7 - 7 * u, 3 * ease(u, 0.36, 0.95), 1.2 + 2.8 * ease(u, 0.36, 0.95), -5)
    }
  }
  if (name === 'envelope') {
    box(p, walnut, 0, 0, 0, 11, 0.37, 4.41)
    box(p, oak, 0, 2, -3, 12, 5, 0.2)
    for (let i = -2; i <= 2; i++) lamp(p, i * 2, 0.91, -1.54, 2.2)
    const letter = group(p, 0, 0.228, 0)
    box(letter, 0xc08642, 0, 0, 0, 1.72, 0.071, 0.96)
    drum(letter, red, 0, 0.048, 0, 0.123, 0.02)
    for (const s of [-1, 1]) box(letter, wood, s * 0.42, 0.038, -0.224, 0.971, 0.008, 0.015).rotation.y = -s * 0.49
    const grip = hand(p, true)
    grip.scale.setScalar(2.73)
    grip.rotation.set(PI / 2, -PI / 2, 0, 'YXZ')
    drum(grip, skin, 0, -0.233, 0, 0.087, 0.54)
    drum(grip, ivory, 0, -0.161, 0, 0.099, 0.154)
    drum(grip, dark, 0, -0.715, 0, 0.119, 1)
    return (cam, u) => {
      letter.position.x = -3.48 + 4.62 * ease(u, 0, 0.59)
      grip.position.set(1.81, 0.422 + 2 * (1 - ease(u, 0.39, 0.61)), 0)

      view(cam, letter.position.x + 0.41, 0.59 + 1.12 * ease(u, 0.46, 0.92), 2.27 - u, letter.position.x, 0.35, 0)
    }
  }
  if (name === 'lobster') {
    const a = actor(p, 0, 0, 0, 3, 'formal')
    box(p, walnut, 0, 0.096, 1.1, 7, 0.42, 1.42)
    box(p, walnut, 0, 0, 0, 12, 0.14, 9)
    box(p, 0x4c1932, 0, 1.3, -1.2, 7, 4, 0.18)
    for (let i = -14; i <= 14; i++) drum(p, 0x5e1b23, i * 0.225, 1.33, -1, 0.145, 3.5)
    for (const s of [-1, 1]) {
      lamp(p, s * 0.98, 1.13, 0.14, 1.76)
      drum(p, ivory, s * 0.98, 0.71, 0.14, 0.052, 0.79)
      lathe(p, glass, s * 0.79, 0.317, 0.93, [
        [0, 0],
        [0.132, 0.01],
        [0.018, 0.032],
        [0.013, 0.27],
        [0.115, 0.31],
        [0.151, 0.44],
        [0.12, 0.6],
      ])
    }
    const dish = group(p, 0, 0.329, 0.98)
    lathe(dish, ivory, 0, 0, 0, [
      [0, 0],
      [0.47, 0],
      [0.683, 0.103],
      [0.671, 0.126],
      [0.44, 0.029],
      [0, 0.021],
    ])
    for (let i = 0; i < 7; i++) ball(dish, red, 0, 0.155, -0.464 + i * 0.097, 0.074 + 0.014 * i, 0.094, 0.079)
    for (const s of [-1, 1]) {
      ball(dish, red, s * 0.251, 0.171, 0.245, 0.139, 0.11, 0.203)
      ball(dish, red, s * 0.186, 0.163, 0.41, 0.052, 0.067, 0.137).rotation.y = -s * 0.34
      ball(dish, dark, s * 0.058, 0.259, 0.14, 0.029)
      for (let i = 0; i < 4; i++)
        tube(
          dish,
          red,
          0.022,
          [0, 0.184, -0.26 + i * 0.091],
          [s * 0.21, 0.14, -0.27 + i * 0.091],
          [s * 0.31, 0.07, -0.34 + i * 0.09],
        )
    }
    return (cam, u, t) => {
      dish.position.z = 0.94 + 1.89 * (1 - ease(u, 0, 0.32))
      a.act(t, {
        nod: 0.51 * (1 - ease(u, 0.3, 0.53)) + 0.334 * sin(PI * ease(u, 0.61, 0.88)),
        lift: 0.41 * ease(u, 0.5, 0.68),
        smile: 0.27 * ease(u, 0.82, 0.98),
      })
      const tilt = ease(u, 0.33, 0.62)
      view(cam, 0.36 - 0.76 * u, 1.53, 2.51 - 0.67 * tilt, 0, 0.51 + 0.72 * tilt, 0.9 - 0.86 * tilt)
    }
  }
}
