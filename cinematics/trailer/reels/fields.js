// Open ground, where things have been let out to play.
import { refinery } from '../art/transport.js'
import { birch } from '../art/weather.js'
import { mood, door, chair, ring } from '../art/dream.js'
import { vertigo, breathe, orbit } from '../art/lens.js'
import {
  T,
  PI,
  tau,
  sin,
  cos,
  cream,
  black,
  red,
  iron,
  node,
  slab,
  oval,
  drum,
  rod,
  tube,
  light,
  lit,
  finish,
  mist,
  shot,
  E,
  range,
  surfaceMat,
  instances,
} from '../art/workshop.js'

// A meadow of doors. Each opens to a different time of day.
function doors(env) {
  const p = env.set('clear', 'grass', 18)
  mood(env, 'pale', 0.007)
  const lights = [0xe8cf9a, 0xc9b3ae, 0x9fb9c8, 0xb9c4a8, 0xd9a780, 0xa9a6bd, 0xe6dfcd]
  const row = range(9, (i) => {
    const s = i % 2 ? 1 : -1
    const d = door(p, s * (1.25 + 0.14 * i), 0, 1 - i * 2.7, {
      paint: i + 1,
      beyond: lights[i % lights.length],
      gain: 1.25,
      lamp: i < 7 ? 4 : 0,
      veil: 0.05,
    })
    d.root.rotation.y = -s * 0.42
    return d
  })
  const last = door(p, 0, 0, -26, { paint: 0, beyond: 0xfff0d0, gain: 1, lamp: 12 })
  const far = range(46, (i) => {
    const d = node(p, (i % 2 ? 1 : -1) * (5 + ((i * 7.3) % 29)), 0, -18 - 1.3 * i)
    slab(d, finish([0x8a7350, 0xd8d2c4, 0x5d6f78, 0x7c4a36][i % 4], 0.5), 0, 1.06, 0, 1, 2.1, 0.08)
    slab(d, cream, 0, 1.12, -0.03, 1.22, 2.34, 0.06)
    d.rotation.y = sin(i * 5) * 0.8
    return d
  })
  return (cam, u, t) => {
    row.forEach((d, i) => d.open(E(u, 0.05 + 0.07 * i, 0.3 + 0.07 * i)))
    last.open(E(u, 0.55, 1))
    far.forEach((d, i) => (d.position.y = -2.3 * (1 - E(u, 0.1 + 0.012 * i, 0.4 + 0.012 * i))))
    // One take down the row; the lens tightens so the last door never gets smaller.
    vertigo(cam, [0, 1.35, -26], [0.02 * sin(t), 0.012, 1], 33, 17, 6.2, E(u, -0.1, 1.1), 0.02 * sin(t * 0.6))
  }
}

// The refinery has a birthday.
function cake(env) {
  const p = env.set('blue', 'field', 30)
  mood(env, 'dusk', 0.006)
  const base = node(p, 0, 0, -8)
  const icing = finish(0xe9e1d2, 0.5),
    sponge = surfaceMat(0xe2b57c, 'sponge', 3, 0.95, 0.02)
  const tiers = [
    [8.4, 3.4, 0],
    [6.1, 3, 3.4],
    [3.7, 2.6, 6.4],
  ]
  for (const [r, h, y] of tiers) {
    drum(base, sponge, 0, y + h / 2, 0, r, h)
    drum(base, icing, 0, y + h - 0.2, 0, r + 0.16, 0.5)
    const drips = 40
    for (let i = 0; i < drips; i++) {
      const a = (tau * i) / drips
      const l = 0.5 + 0.5 * Math.abs(sin(i * 2.7))
      oval(base, icing, (r + 0.08) * sin(a), y + h - 0.35 - l * 0.6, (r + 0.08) * cos(a), r * 0.07, l, 0.2)
      if (i % 2 === 0) oval(base, 0xc9151b, (r - 0.35) * sin(a), y + h + 0.24, (r - 0.35) * cos(a), 0.26)
    }
  }
  const stacks = ring(7, 2.3, (x, z, a, i) => {
    const c = node(base, x, 9, z)
    for (let k = 0; k < 8; k++) drum(c, k % 2 ? red : cream, 0, 0.26 + k * 0.52, 0, 0.22, 0.52)
    drum(c, iron, 0, 4.2, 0, 0.27, 0.1)
    const flame = node(c, 0, 4.3, 0)
    oval(flame, lit(0xff9a3c, 2), 0, 0.5, 0, 0.2, 0.58, 0.2)
    oval(flame, lit(0xfff0b8, 2), 0, 0.32, 0, 0.1, 0.28, 0.1)
    const halo = mist(flame, 0xff8a3a, 0, 0.5, 0, 1.6, 2, 0.16)
    halo.material.blending = T.AdditiveBlending
    return { flame, i }
  })
  const lamp = light(p, 0xff9c50, 130, 0, 15, -4)
  light(p, 0xb9b4c4, 60, 0, 5, 8)
  const yard = node(p, 0, 0, -60)
  refinery(yard)
  return (cam, u, t) => {
    stacks.forEach(({ flame, i }) => {
      flame.scale.y = 1 + 0.14 * sin(t * 11 + i * 2)
      flame.rotation.z = 0.12 * sin(t * 6 + i)
    })
    lamp.intensity = 130 * (1 + 0.1 * sin(t * 14))
    shot(cam, [8 - 9 * u, 4.5 + 6 * u, 21 - 4 * u], [0, 8.4 + 1.4 * u, -8], 42, 0.05 - 0.1 * u)
  }
}

// The dance floor on the longest evening of the year. The chairs waltz.
function ballroom(env) {
  const p = env.set('morning', 'field', 16)
  mood(env, 'late')
  env.key.intensity = 1.5
  env.noDOF = true
  const floor = slab(p, surfaceMat(0x8c542d, 'oak', 3, 0.6, 0.001), 0, 0.02, 0, 13, 0.14, 11)
  floor.receiveShadow = true
  const globe = node(p, 0, 3.7, -0.4)
  const glassy = finish(0xffffff, 0.06, 0.95)
  const facets = instances(globe, new T.BoxGeometry(0.082, 0.082, 0.02), glassy, 620, (o, i) => {
    const y = 1 - (2 * (i + 0.5)) / 620,
      r = Math.sqrt(1 - y * y),
      a = i * 2.39996
    o.position.set(0.62 * r * cos(a), 0.62 * y, 0.62 * r * sin(a))
    o.lookAt(0, 0, 0)
    return new T.Color().setScalar(0.75 + 0.2 * sin(i))
  })
  facets.castShadow = false
  oval(globe, 0x8d86a8, 0, 0, 0, 0.605)
  rod(p, iron, 0.012, [0, 4.3, -0.4], [0, 5.2, -0.4])
  // reflections that crawl over the boards
  const dots = instances(p, new T.CircleGeometry(0.1, 16).rotateX(-PI / 2), lit(0xf2dcc0, 0.6), 150, (o) =>
    o.position.set(0, 0, 0),
  )
  dots.castShadow = false
  dots.frustumCulled = false
  dots.material.transparent = true
  dots.material.opacity = 0.3
  dots.material.depthWrite = false
  const strings = range(5, (i) => {
    const wire = range(17, (j) => [j * 0.847 - 6.731, 4.1 - 0.862 * sin((j * PI) / 16), 2.2 * (i - 2)])
    tube(p, iron, 0.011, ...wire)
    return wire.map((q) => oval(p, lit(0xffc27a, 2), q[0], q[1] - 0.06, q[2], 0.055))
  })
  const couples = range(6, (i) => {
    const pair = node(p)
    const a = chair(pair, 0, 0, 0.36, 0xd9d3c6),
      b = chair(pair, 0, 0, -0.36, [0x8a6a48, 0xd9d3c6, 0x4a4f52][i % 3])
    b.rotation.y = 0
    a.rotation.y = PI
    return { pair, a, b }
  })
  for (const s of [-1, 1]) {
    const horn = node(p, s * 5.4, 0.1, -4)
    slab(horn, iron, 0, 0.7, 0, 0.9, 1.4, 0.6, 0.04)
    for (const y of [0.4, 1]) drum(horn, black, 0, y, 0.31, 0.25, 0.04, 'z')
  }
  for (let i = -3; i <= 3; i++) birch(p, i * 6, -13 - 3 * cos(i * 4), 8 + sin(i))
  const key = light(p, 0xffb57c, 8, 0, 3, 2.4)
  const rim = light(p, 0x8fa3c4, 9, -2, 2.6, -4)
  const o = new T.Object3D()
  return (cam, u, t, beat) => {
    const waltz = beat * (tau / 6)
    globe.rotation.y = t * 0.5
    couples.forEach(({ pair, a, b }, i) => {
      const around = (i * tau) / 6 + waltz * 0.42
      const r = 2.9 + 0.3 * sin(waltz + i)
      pair.position.set(r * 1.25 * sin(around), 0.09 + 0.05 * Math.abs(sin(waltz * 3 + i)), r * cos(around) - 0.4)
      pair.rotation.y = waltz * 2 + i
      a.rotation.x = 0.05 * sin(waltz * 3)
      b.rotation.x = -0.05 * sin(waltz * 3 + 1)
    })
    for (let i = 0; i < 150; i++) {
      const a = i * 2.4 + t * 0.5,
        r = 0.7 + 5.4 * Math.sqrt(i / 150)
      o.position.set(r * 1.1 * sin(a), 0.098, r * 0.9 * cos(a) - 0.4)
      o.scale.set(0.6 + r * 0.16, 1, 0.5 + r * 0.1)
      o.rotation.y = a
      o.updateMatrix()
      dots.setMatrixAt(i, o.matrix)
    }
    dots.instanceMatrix.needsUpdate = true
    strings.forEach((s, i) => s.forEach((b, j) => b.scale.setScalar(0.05 + 0.012 * sin(t * 3 + i + j))))
    key.intensity = 8
    rim.position.x = 4 * sin(t * 0.6)
    if (u < 0.62) orbit(cam, [0, 1.25, -0.4], 6.4 - 1.6 * u, 0.85 + 0.6 * u, 0.12 - 0.5 * u, 42, 0.05 * sin(u * 6))
    else {
      // Straight down on the waltz, turning with it.
      const k = E(u, 0.62, 1)
      cam.up.set(sin(waltz * 0.3), 0, cos(waltz * 0.3))
      shot(cam, [0.01, 9.2 - 1.8 * k, -0.4], [0, 0, -0.4], 52)
      cam.up.set(0, 1, 0)
    }
    breathe(cam, t, 0.8)
  }
}

const fields = { doors, cake, ballroom }
export const field = (env, id) => fields[id]?.(env)
