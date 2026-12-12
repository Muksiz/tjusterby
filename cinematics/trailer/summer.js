import * as T from 'three'
import {
  add,
  group,
  lathe,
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
} from './props.js'
import { actor } from './cast.js'
const { sin, cos, PI } = Math

function dinghy(p, x, z, c) {
  const boat = group(p, x, 0, z)
  ball(boat, c, 0, 0.08, 0, 2.38, 0.67, 0.95)
  ball(boat, ivory, 0, 0.35, 0, 2.18, 0.44, 0.88)
  ball(boat, oak, 0, 0.43, 0, 2.02, 0.41, 0.81)
  for (const s of [-1, 1]) box(boat, wood, s * 0.77, 0.83, 0, 0.38, 0.096, 1.44)
  return boat
}
function laughter(a, t, k, i) {
  a.body.rotation.z = 0.12 * k * sin(t * 9 + i)
  a.act(t, {
    turn: i ? -0.44 : 0.44,
    nod: -0.29 * k + 0.09 * sin(t * 14) * k,
    smile: 1,
    open: k * (0.7 + 0.3 * cos(t * 16 + i)),
    squint: k,
  })
}

export function summer(name, p) {
  if (name === 'grill') {
    drum(p, dark, 0, 0.6, 0, 2, 0.8)
    const embers = [glow(0xff4204, 2), glow(0xf38911), 0x481613]
    for (let i = 0; i < 196; i++) {
      const a = i * 2.4,
        r = Math.sqrt(i) * 0.131
      ball(p, embers[i % 3], r * cos(a), 0.97 + 0.026 * sin(i), r * sin(a), 0.17, 0.085, 0.15)
    }
    for (let i = -9; i <= 9; i++)
      drum(p, dark, i * 0.2, 1.1, 0, 0.037, 2 * Math.sqrt(4 - i * i * 0.04)).rotation.x = PI / 2
    const meat = grain('#ba401b', 2048)
    const sausage = group(p, 0, 0, 0)
    tube(sausage, meat, 0.183, [-0.84, 0.12, 0], [0, 0, 0], [0.84, 0.12, 0])
    for (const s of [-1, 1]) ball(sausage, meat, s * 0.84, 0.12, 0, 0.182)
    for (let i = -4; i <= 4; i++)
      tube(
        sausage,
        0x651e0c,
        0.016,
        [i * 0.16 - 0.045, 0.105 + i * i * 0.004, -0.144],
        [i * 0.16, 0.186 + i * i * 0.004, 0],
        [i * 0.16 + 0.045, 0.105 + i * i * 0.004, 0.144],
      )
    const heat = add(p, new T.PointLight(0xff4610, 4), 0, 1.17, 0)
    const ash = spray(p, new T.Color(8, 2, 0.12), 240, 0.012, (i, t) => [
      sin(9 * i) + 0.1 * cos(t * 2 + i),
      1 + ((t + i * 0.618) % 1) * 1.6,
      sin(i),
    ])
    return (cam, u, t) => {
      heat.intensity = 3 + sin(t * 23)
      ash(t)
      sausage.position.y = 1.33 + 5.1 * u * (1 - u)
      sausage.rotation.z = PI * 2 * u
      sausage.rotation.x = PI * 2 * u
      view(cam, 1.3 - 2.6 * u, 2.54 - 1.43 * u, 3.54, 0, sausage.position.y - 0.15, 0)
    }
  }
  if (name === 'cow') {
    const head = group(p, 0, 1.7, 0)
    ball(p, ivory, 0, 1.14, -1.59, 1.09, 1.07, 1.83)
    for (const s of [-1, 1]) drum(p, dark, s * 0.56, 0.53, -1, 0.21, 1.33)
    ball(head, ivory, 0, 0, 0, 0.86, 1, 0.72)
    ball(head, dark, 0.32, 0.23, 0.52, 0.42, 0.49, 0.21)
    const eyes = []
    for (const s of [-1, 1]) {
      ball(head, dark, s * 0.85, 0.4, 0, 0.46, 0.21, 0.15)
      ball(head, 0xc57869, s * 0.984, 0.41, 0.107, 0.24, 0.122, 0.073)
      tube(head, ivory, 0.082, [s * 0.57, 0.61, 0], [s * 0.86, 0.793, 0], [s * 0.97, 1, 0.05])
      const eye = group(head, s * 0.342, 0.2, 0.726)
      eyes.push(eye)
      ball(eye, ivory, 0, 0, 0, 0.17)
      ball(eye, 0x43241e, 0, 0, 0.123, 0.114)
      ball(eye, dark, 0, 0, 0.172, 0.081)
      ball(eye, ivory, -0.023, 0.045, 0.244, 0.019)
    }
    const nose = group(head, 0, -0.365, 0.678)
    ball(nose, 0xd18d81, 0, 0, 0, 0.77, 0.44, 0.44)
    for (const s of [-1, 1]) ball(nose, dark, s * 0.31, 0.07, 0.394, 0.108, 0.082, 0.046)
    return (cam, u, t) => {
      head.rotation.z = 0.145 * ease(u, 0.47, 0.68)
      nose.position.x = 0.062 * sin(t * 11)
      eyes.forEach((e) => (e.scale.y = 1 - 0.96 * Math.exp(-(((u - 0.58) * 19) ** 2))))
      view(cam, 0.12 - 0.25 * u, 1.74, 5.1 - 1.66 * ease(u, 0, 0.33), 0, 1.71, 0)
    }
  }
  if (name === 'icecream') {
    const a = actor(p, 0, 0, 0, 4)
    for (let j = 0; j < 20; j++) box(p, j % 2 ? red : ivory, j * 0.49 - 5, 2.15, -0.3, 0.49, 0.17, 3).rotation.x = 0.33
    box(p, oak, 0, 0, -2, 10, 3.4, 0.15)
    for (let i = -3; i <= 3; i++) drum(p, ivory, i, 1.56, -1.47, 0.07, 1.17)
    const cone = group(p, 0, 0, 0)
    mesh(cone, new T.ConeGeometry(0.133, 0.4, 64), 0xdb8a34, 0, 0, 0).rotation.x = PI
    for (let j = 0; j < 9; j++) drum(cone, 0xad6e2b, 0, -0.172 + j * 0.04, 0, 0.013 + j * 0.0135, 0.015)
    ball(cone, 0xf493a6, 0, 0.23, 0, 0.153)
    const scoop = ball(cone, ivory, 0, 0.4, 0, 0.139)
    a.right.joint.rotation.x = -0.83
    a.right.elbow.rotation.x = -1.87
    return (cam, u, t) => {
      const drop = ease(u, 0.48, 0.72)
      const surprise = ease(u, 0.45, 0.57)
      cone.position.set(0.418, 0.895, 0.51)
      cone.rotation.z = -0.26 + 0.54 * ease(u, 0.3, 0.52)
      scoop.position.set(-drop * 0.85, 0.4 - 1.74 * drop * drop, 0.24 * drop)
      a.act(t, {
        turn: 0.29 - 0.62 * surprise,
        nod: 0.62 * drop,
        smile: 1 - surprise,
        open: 0.71 * surprise,
        lift: surprise,
        look: 1 - 2 * drop,
      })
      view(cam, -0.61 + u * 0.58, 1.28, 2.39 - u * 0.31, 0.18, 1.18 - 0.099 * drop, 0.15)
    }
  }
  if (name === 'fishing') {
    const boat = dinghy(p, -0.88, 0, red)
    const a = actor(boat, 0.35, 0.76, 0, 1),
      b = actor(boat, -0.82, 0.76, 0, 2)
    const rod = group(boat, 0.74, 1.36, 0.41)
    tube(rod, wood, 0.029, [0, 0, 0], [1.32, 0.19, 0], [2.65, 0.21, 0])
    drum(rod, dark, 0.23, 0, 0, 0.082, 0.12).rotation.x = PI / 2
    a.right.joint.rotation.x = -1.2
    a.right.elbow.rotation.x = -0.99
    const fish = group(p, 0, 0, 0)
    ball(fish, 0x478998, 0, 0, 0, 0.61, 0.249, 0.15)
    ball(fish, ivory, 0, -0.084, 0, 0.52, 0.181, 0.143)
    ball(fish, dark, 0.36, 0.076, 0.114, 0.048)
    for (const s of [-1, 1]) ball(fish, 0xb64c2e, -0.613, s * 0.12, 0, 0.224, 0.103, 0.057).rotation.z = -s * 0.53
    for (let i = 0; i < 6; i++) ball(fish, 0x294154, -0.373 + i * 0.127, 0.072, 0.15, 0.025, 0.048, 0.009)
    const line = drum(p, ivory, 0, 0, 0, 0.006, 1)
    return (cam, u, t) => {
      const tug = ease(u, 0.36, 0.53),
        jump = ease(u, 0.4, 0.72)
      boat.position.y = 0.077 * sin(t * 3)
      boat.rotation.z = 0.034 * sin(t * 2)
      rod.rotation.z = 0.21 + 1.33 * tug + 0.051 * sin(t * 6)
      const tip = rod.localToWorld(new T.Vector3(2.65, 0.21, 0))
      fish.position.set(2.34 - 2.14 * jump, -0.55 + 3.03 * jump + 0.1 * sin(t * 8), 0.42)
      fish.rotation.z = 1.2 + 0.49 * sin(t * 16)
      const hook = fish.position.clone().add(new T.Vector3(0.13, 0.5, 0))
      line.position.lerpVectors(tip, hook, 0.5)
      line.scale.y = tip.distanceTo(hook)
      line.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), tip.sub(hook).normalize())
      a.body.rotation.z = tug * 0.28
      a.act(t, { turn: 0.77, nod: 0.3 - 0.65 * jump, lift: tug, smile: jump, open: tug })
      laughter(b, t, jump, 0)
      if (u < 0.4) view(cam, -4 + u * 7, 1.1, 10 - u * 5, 0, 1.68, 0)
      else view(cam, 2 - 3 * u, 1.53, 6.6 - 2 * u, 0.97 - 1.65 * jump, 1.53 + 0.61 * jump, 0.14)
    }
  }
  if (name === 'swim') {
    for (let i = 0; i < 6; i++) dinghy(p, -13 + 5 * i, -4 - 1.2 * sin(i), i % 2 ? ivory : red)
    for (let i = 0; i < 22; i++) box(p, oak, -1.33 - i * 0.34, 0.41, 0, 0.325, 0.215, 2.7)
    for (const s of [-1, 1]) drum(p, oak, -1.46, 0.57, s * 1.28, 0.13, 1.39)
    const friends = [actor(p, -2, 0.67, 0, 2), actor(p, -3.15, 0.67, -0.22, 0)]
    for (const f of friends)
      for (const s of [-1, 1]) {
        ball(f.body, dark, s * 0.17, -0.066, 0.314, 0.17, 0.142, 0.54)
        drum(f.body, skin, s * 0.17, -0.498, 0.77, 0.13, 0.81)
        ball(f.body, skin, s * 0.17, -0.88, 0.839, 0.14, 0.12, 0.19)
      }
    const a = actor(p, 0, 0, 1, 1, 'bare')
    box(a.body, red, 0, -0.17, 0, 0.78, 0.39, 0.5, 0.12)
    for (const s of [-1, 1]) ball(a.body, skin, s * 0.19, -0.66, 0, 0.17, 0.48, 0.19)
    const drops = spray(p, ivory, 280, 0.023, (i, t) => {
      const age = (t + i * 0.0012) % 1
      return [cos(i) * (0.46 + age), age * (4 - 6 * age), 1 + sin(i) * (0.34 + age)]
    })
    return (cam, u, t, beat) => {
      const phase = ((beat + 100.5) % 2) / 2
      a.body.position.y = -0.52 + 3.47 * phase * (1 - phase)
      a.body.rotation.z = 0.13 * sin(t * 14)
      a.act(t, { open: 1, turn: -0.5 + sin(t * 6) * 0.32, lift: 1, squint: phase })
      a.right.joint.rotation.z = 2 + 0.49 * sin(t * 19)
      a.left.joint.rotation.z = -2 + 0.41 * cos(t * 17)
      friends.forEach((f) => laughter(f, t, ease(u, 0.04, 0.36), 0))
      drops(phase)
      if (u < 0.75) view(cam, 2 - 4 * u, 1.24, 6.12, -0.75, 0.95, 0)
      else view(cam, -1.39, 1.73, 2.97, -2.53, 1.63, 0)
    }
  }
  if (name === 'survey') {
    const a = actor(p, 0, 0.51, 0, 1)
    for (const s of [-1, 1]) drum(a.body, dark, 0.161 * s, -0.28, 0, 0.159, 0.64)
    const crowd = [actor(p, 1.61, 1.02, -2, 4), actor(p, 2.67, 1.02, -2, 0)]
    for (const f of crowd) for (const s of [-1, 1]) drum(f.body, dark, 0.161 * s, -0.5, 0, 0.159, 1.15)
    const level = group(p, 0.165, 1.72, 0.63)
    for (let i = 0; i < 3; i++)
      tube(p, wood, 0.043, [0.165, 1.6, 0.63], [0.165 + 0.74 * sin(i * 2.1), -0.13, 0.63 + 0.74 * cos(i * 2.1)])
    drum(level, 0xffac20, 0, -0.156, 0, 0.19, 0.121)
    box(level, 0xffb620, 0, 0, 0, 0.31, 0.31, 0.41)
    drum(level, dark, 0, 0.04, 0.16, 0.118, 0.332).rotation.x = PI / 2
    ball(level, 0x438ca3, 0, 0.04, 0.31, 0.091, 0.091, 0.04)
    return (cam, u, t) => {
      const glance = ease(u, 0.31, 0.48) - ease(u, 0.6, 0.81)
      a.body.position.x = -0.71 * glance
      a.act(t, { turn: 0.229 + glance * 1.07, lift: 0.82 * glance, squint: 0.5 - 0.45 * glance })
      a.body.rotation.x = 0.16 * (1 - glance)
      crowd.forEach((b, i) => laughter(b, t, 0.92, i + 1))
      view(cam, 3 - 4 * u, 1.83, 4 - 1.6 * u, .99 - u, 1.69, 0.14)
    }
  }
  if (name === 'station') {
    const a = actor(p, 0, 0, 0, 3, 'cap')
    for (const s of [-1, 1]) drum(a.body, dark, 0.161 * s, -0.41, 0, 0.159, 0.88)
    box(p, ivory, 0, -0.24, -12, 100, 0.46, 19)
    box(p, oak, 0, -0.1, 0, 16, 0.21, 4)
    for (let i = -6; i <= 6; i++) {
      box(p, wood, 3 * i, 1.4, -2, 0.14, 4, 0.16)
      ball(p, glow(0xffbd63, 4), 3 * i + 1, 2.21, -1, 0.19)
    }
    box(p, wood, 0, 3, -2, 42, 0.22, 6)
    add(p, new T.PointLight(0xff9f43, 5), 1, 2.23, -0.88)
    const tear = ball(
      a.head,
      new T.MeshPhysicalMaterial({ color: 0x98d6fa, roughness: 0.08, clearcoat: 1 }),
      -0.15,
      0,
      0.3,
      0.013,
      0.024,
      0.016,
    )
    const snow = spray(p, ivory, 1090, 0.022, (i, t) => [
      6 * cos(i) + 0.29 * t,
      4 - ((t + i * 0.707) % 5),
      -5 + 7 * sin(i * 43),
    ])
    return (cam, u, t) => {
      const salute = ease(u, 0.32, 0.54)
      a.right.joint.rotation.z = salute * 2.53
      a.right.elbow.rotation.z = salute * 1.23
      a.right.elbow.rotation.x = -salute * 0.26
      a.right.wrist.rotation.z = PI + 0.089 * salute
      tear.position.y = -0.023 - 0.199 * ease(u, 0.55, 0.98)
      tear.position.z = 0.29 - 0.076 * ease(u, 0.61, 0.99)
      a.act(t, { turn: -0.78 + 0.61 * u, nod: -0.21, smile: salute, lift: 0.62, squint: 0.23 })
      snow(t - 105)
      view(cam, -2.44 + 2.18 * ease(u), 1.1, 3.21 - 1.65 * u, 0.096, 1.24 + 0.025 * u, 0)
    }
  }
  if (name === 'meadow') {
    const bale = drum(p, grain('#d8a347', 64), 0, 1, 0, 1, 1.55)
    bale.rotation.x = PI / 2
    for (let i = 0; i < 29; i++)
      mesh(bale, new T.TorusGeometry(0.033 * (i + 1), 0.012, 8, 80), 0xca8e44, 0, 0.776, 0).rotation.x = PI / 2
    const tractor = group(p, 0, 0, -0.94)
    const driver = actor(tractor, -0.6, 1.51, 0, 2)
    box(tractor, 0x347141, -0.74, 3.46, 0, 1.79, 0.139, 2.14)
    for (const s of [-1, 1]) {
      drum(tractor, dark, -1.39, 2.21, s * 0.68, 0.059, 2.5)
      ball(tractor, glow(ivory), 1.83, 1.24, s * 0.56, 0.09)
    }
    for (let j = -5; j <= 5; j++) box(tractor, dark, 1.849, 1, j * 0.089, 0.042, 0.69, 0.038)

    box(tractor, 0x3e8544, 0.32, 1, 0, 3, 1, 1.4, 0.22)
    drum(tractor, dark, 1.13, 1.9, 0, 0.086, 1.5)
    for (const s of [-1, 1])
      for (const x of [-1, 1]) {
        const r = x < 0 ? 0.93 : 0.61
        drum(tractor, dark, x, r, s * 0.79, r, 0.5).rotation.x = PI / 2
        drum(tractor, red, x, r, s * 1.05, r * 0.57, 0.07).rotation.x = PI / 2
        drum(tractor, ivory, x, r, s * 1.09, r * 0.19, 0.07).rotation.x = PI / 2
        for (let j = 0; j < 28; j++) {
          const a = (j * PI) / 14
          box(tractor, dark, x + r * cos(a), r + r * sin(a), s * 0.79, 0.09, 0.093, 0.54).rotation.z = a
        }
      }
    return (cam, u, t) => {
      const brake = 1 - (1 - Math.min(1, u / 0.49)) ** 2
      tractor.position.x = -8 + 5.61 * brake
      tractor.rotation.z = -0.064 * sin(brake * PI)
      bale.position.set(5 - 11 * u, 1, 1.38)
      bale.rotation.y = 11 * u
      driver.body.rotation.y = 0.56
      driver.act(t, { turn: 0.73 - 1.16 * ease(u, 0.54, 0.91), open: brake, lift: brake })
      view(cam, 4 - 6 * u, 1.3, 9 - 3 * u, -0.24 - 2 * u, 1.43, 0)
    }
  }
  if (name === 'sparklers') {
    const a = actor(p, 0, 0, 0, 0)
    const lamp = group(p, 0, 0, 0)
    const sparkle = sparks(lamp, 480)
    add(lamp, new T.PointLight(0xffad48, 1.36), 0, 0, 0)
    a.right.joint.rotation.x = -1.42
    a.right.elbow.rotation.x = -1.36
    tube(lamp, ivory, 0.006, [0, -0.52, 0], [0, 0, 0])
    return (cam, u, t) => {
      lamp.position.set(0.47 + 0.084 * sin(t * 5), 1.56 + 0.07 * cos(t * 5), 0.54)
      sparkle(t)
      a.act(t, { turn: 0.48 + 0.23 * sin(t * 5), nod: -0.37, smile: 1, open: 0.53, squint: 0.34 })
      view(cam, -0.6 + 0.98 * u, 1.27, 2.18 + 0.59 * u, 0.22, 1.29, 0.21)
    }
  }
  if (name === 'bonfire') {
    const friends = []
    for (let i = 0; i < 6; i++) {
      const a = actor(p, 1.13 * (i < 3 ? i - 4 : i - 2), 0.53, -1.05, i % 5)
      a.body.rotation.y = i < 3 ? 0.69 : -0.69
      for (const s of [-1, 1]) ball(a.body, dark, s * 0.167, -0.27, 0.33, 0.15, 0.46, 0.191).rotation.x = -0.87
      friends.push(a)
    }
    box(p, oak, 0, 0.26, -1.13, 10, 0.51, 0.88)
    for (let i = 0; i < 12; i++) {
      const log = group(p, 0, 0, 0)
      log.rotation.y = (i * PI) / 6
      drum(log, oak, 0.49, 0.73, 0, 0.14, 1.92).rotation.z = 0.51
    }
    const light = add(p, new T.PointLight(0xff8126, 28), 0, 1.74, 0.61)
    const flame = spray(p, new T.Color(4, 0.54, 0.026), 1180, 0.084, (i, t) => {
      const a = (t * 1.36 + i * 0.153) % 1,
        r = (1 - a) * 0.72 + 0.122 * sin(11 * a + i)
      return [
        r * sin(i * 45) + a * 0.31 * cos(9 * t + i * 0.01) + a * 0.29 * sin(7 * a + t * 7),
        0.31 + a * (1.9 + 0.67 * cos(i) + 0.33 * sin(t * 12 + i)),
        r * cos(i),
      ]
    })
    const tongues = []
    for (let i = 0; i < 21; i++) {
      const flameRoot = group(p, 0.54 * sin(i * 5), 0.49, 0.51 * cos(i * 5))
      const shape = lathe(flameRoot, glow(i % 2 ? 0xff5805 : 0xffa90d, 3), 0, 0, 0, [
        [0.09, 0],
        [0.19, 0.25],
        [0.1, 0.52],
        [0.081, 0.68],
        [0.014, 0.86],
        [0, 1],
      ])
      tongues.push(shape)
    }
    const ember = spray(p, new T.Color(9, 2, 0.19), 330, 0.028, (i, t) => {
      const a = (t * 0.42 + i * 0.618) % 1
      return [a * a * 2 + sin(8 * a + i), a * 6, cos(i)]
    })
    return (cam, u, t, beat) => {
      friends.forEach((a, i) => {
        laughter(a, t, 0.89, i % 2)
        a.left.joint.rotation.z = -1.63 + 0.61 * sin(beat * PI + i)
        a.right.joint.rotation.z = 1.63 + 0.61 * cos(beat * PI + i)
      })
      tongues.forEach((v, i) => {
        v.scale.y = 1 + 0.64 * sin(t * 7 + i) + 0.35 * cos(t * 18 + i)
        v.rotation.z = 0.29 * sin(t * 6 + i)
      })
      flame(t)
      ember(t)
      light.intensity = 29 + 6 * cos(24 * t)
      view(cam, -3 + 6 * u, 1.27 + 4 * u * u, 7 + 8 * u, 0, 1.32 + u, 0)
    }
  }
}
