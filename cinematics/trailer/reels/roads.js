// Road and harbour sequences shared by the summer trailer and the opening credits.
import { skoldvik } from '../art/skoldvik.js'
import { mood } from '../art/dream.js'
import { eagle, terminal } from '../art/port.js'
import { naste } from '../art/convoy.js'
import { harbour } from '../art/municipality.js'
import { T, PI, sin, range, finish, node, slab, lit, shot, E } from '../art/workshop.js'
import { auto, highway, lamps, refinery } from '../art/transport.js'
import { hamlet } from '../art/hamlet.js'
import { moose } from '../art/moose.js'
import { house } from '../art/village.js'
import { harbourGull } from '../art/shore.js'
import { birch, fire, vapor } from '../art/weather.js'

function port(env, p) {
  const shore = node(p, 0, 0, -52)
  shore.scale.setScalar(1.58)
  slab(shore, 0x403736, 0, 0, 0, 104, 1, 16)
  refinery(shore)
  harbour(shore)
  terminal(shore)
  vapor(env, [-44.24, 50.56, -74.12], 13, 0xb7b3b0, 0.088)
  vapor(env, [42.66, 45.82, -74.12], 11, 0xcac6c1, 0.103)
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
  if (id === 'eagle' || id === 'eagleSkoldvik') {
    const p = env.set('amber', 'sea', 60, 165)
    mood(env, 'rose', 0.0038)
    const U = env.sky.uniforms
    U.uZenith.value.setHex(0x3e5274)
    U.uHorizon.value.setHex(0xb89698)
    U.uSunward.value.setHex(0xe2a482)
    U.uGlow.value.setHex(0xd47c54).multiplyScalar(0.22)
    env.ambient = 0.44
    env.key.color.setHex(0xffcca0)
    env.key.intensity = 2.65
    env.scene.traverse((o) => {
      if (o.material?.uniforms?.waterColor) {
        o.material.uniforms.waterColor.value.setHex(0x102234)
        o.material.uniforms.sunColor.value.setHex(0xffa458)
      }
    })
    if (id === 'eagleSkoldvik') {
      // Frame the tank farm and the striped stacks above the rail, with sky between them.
      const works = node(p, -151, 13, -125)
      works.scale.setScalar(0.84)
      env.tick.push(skoldvik(works))
    } else port(env, p)
    const ship = node(p, 0, 0, -6)
    eagle(ship)
    const gulls = range(5, () => harbourGull(p, 0.94))
    return (cam, u, t) => {
      gulls.forEach(({ bird, fly }, i) => {
        bird.position.set(33 + 3 * i - 46 * u, 8 + i * 1.63 + sin(t + i), 7 + sin(i * 4) * 6)
        bird.rotation.z = 0.09 * sin(t + i)
        fly(t + i * 1.26)
      })
      ship.rotation.x = 0.013 * sin(t * 1.32)
      ship.position.y = 0.068 * sin(t * 1.12)
      ship.position.x = -6 + 9 * u
      // Only the side of her, gliding in past the camera.
      shot(cam, [21, 1.2, 14], [14 + u, 2.43, -2], 27)
    }
  }
  if (id === 'convoy') {
    const p = env.set('amber', 'field', 51)
    mood(env, 'golden', 0.0042)
    const U = env.sky.uniforms
    U.uZenith.value.setHex(0x3f628c)
    U.uHorizon.value.setHex(0xcfb796)
    U.uSunward.value.setHex(0xebb87c)
    env.ambient = 0.44
    env.key.color.setHex(0xffd4a4)
    env.key.intensity = 2.7
    highway(p)
    const bank = node(p, -13, 0, -32)
    refinery(bank)
    harbour(bank)
    const movers = range(8, () => naste(p))
    return (cam, u) => {
      movers.forEach((drive, i) => drive(52 * u - 23 * i))
      shot(cam, [22 + 30 * u, 1.26 + 2.18 * u, 8 + u * 10], [52 * u - 8, 1.77, 1.5], 32)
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
