// Under the surface: a glass tunnel full of visitors, and Hammars at the bottom of the bay.
import { perch } from '../art/shore.js'
import { cottage } from '../art/town.js'
import { player } from '../art/players.js'
import { glide, breathe } from '../art/lens.js'
import { bubbles, jelly, kelp, rays, reef, seal, ceiling, seabed, waterColumn, whale } from '../art/ocean.js'
import {
  PI,
  sin,
  cos,
  E,
  T,
  cream,
  finish,
  form,
  light,
  lit,
  node,
  range,
  rod,
  slab,
  type,
  red,
  iron,
} from '../art/workshop.js'

// Fish swim along +x in their own space; the holder steers and scales them.
function school(p, n, size, place) {
  const all = range(n, (i) => {
    const holder = node(p)
    const f = perch(holder)
    holder.scale.setScalar(size * (0.7 + 0.8 * ((i * 0.618) % 1)))
    return { holder, ...f }
  })
  return (t) =>
    all.forEach(({ holder, fish, move }, i) => {
      move(t * 0.24 + i, 0)
      fish.position.set(0, 0, 0)
      const at = place(i, t),
        next = place(i, t + 0.1)
      holder.position.set(...at)
      const dx = next[0] - at[0],
        dz = next[2] - at[2]
      holder.rotation.set(0, Math.atan2(-dz, dx), Math.atan2(next[1] - at[1], Math.hypot(dx, dz)), 'YXZ')
    })
}

// A walk through the aquarium. Everyone in the tank is at least as curious as the visitors.
function aquarium(env) {
  const p = env.set('room', 'inside')
  waterColumn(env, 0.022)
  env.noDOF = true
  env.tick.push(seabed(p, -2.6), ceiling(p, 13), rays(p, 10, 13))
  const R = 2.7
  slab(p, finish(0x8fc4c8, 0.25), 0, -0.09, -18, 4.7, 0.18, 60)
  slab(p, finish(0x2f9fb8, 0.4), 0, 0.012, -18, 2, 0.02, 60)
  for (const s of [-1, 1]) {
    slab(p, lit(0xffd98a, 1.1), s * 1.04, 0.03, -18, 0.05, 0.03, 60)
    slab(p, 0xa9cfd0, s * 2.45, 0.2, -18, 0.24, 0.5, 60, 0.05)
    rod(p, finish(0xffc53d, 0.3, 0.3), 0.035, [s * 2.2, 1, 12], [s * 2.2, 1, -48])
    for (let i = 0; i < 15; i++) rod(p, cream, 0.02, [s * 2.2, 0, 10 - 4 * i], [s * 2.2, 1, 10 - 4 * i])
  }
  const glass = finish(0xbff4ff, 0.03, 0, { transparent: true, opacity: 0.09, side: T.DoubleSide, depthWrite: false })
  const tube = form(p, new T.CylinderGeometry(R, R, 60, 64, 1, true, -PI / 2, PI), glass, 0, 0.4, -18)
  tube.rotation.x = -PI / 2
  tube.castShadow = tube.receiveShadow = false
  for (let i = 0; i < 11; i++) {
    const rib = form(p, new T.TorusGeometry(R, 0.055, 12, 72, PI), finish(0xf7fffb, 0.3), 0, 0.4, 8 - 5 * i)
    rib.castShadow = false
  }
  light(p, 0xd8fbff, 5, 0, 2.6, 2)
  light(p, 0xfff0d0, 5, 0, 2.6, -6)
  light(p, 0xd8fbff, 5, 0, 2.6, -14)
  const key = new T.DirectionalLight(0xd9fbff, 1)
  key.position.set(3, 12, 5)
  p.add(key)
  for (const s of [-1, 1]) reef(p, s * 8, -2.6, -10, 6, 17, 34, s + 3)
  const weeds = range(26, (i) =>
    kelp(p, (i % 2 ? 1 : -1) * (4.2 + 5 * ((i * 0.618) % 1)), -2.6, 4 - 1.7 * i, 4 + 3 * ((i * 0.37) % 1), i),
  )
  const over = school(p, 26, 1.9, (i, t) => {
    const a = t * 0.2 + i * 0.5
    return [5.6 * sin(a) + 1.2 * sin(i), 4.7 + 1.6 * sin(i * 1.7) + 0.2 * sin(t + i), -8 + 9 * cos(a) + cos(i * 3)]
  })
  const beside = school(p, 18, 2.3, (i, t) => [
    (i % 2 ? 1 : -1) * (3.7 + 2.4 * ((i * 0.618) % 1)),
    0.5 + 2.4 * ((i * 0.37) % 1) + 0.16 * sin(t * 1.4 + i),
    6 - ((i * 2.3 + (t - 160) * 1.3) % 30),
  ])
  const pups = [seal(p, 0x8aa0b4), seal(p, 0xb7a58f)]
  const jellies = range(9, (i) => jelly(p, [0xff9ac8, 0xffd27a, 0xb9a2ff][i % 3], 0.5 + 0.3 * ((i * 0.618) % 1)))
  const giant = whale(p)
  const fizz = bubbles(p, 420, [0, 4, -12], [15, 14, 34])
  const guests = [player(p, 1), player(p, 5), player(p, 0)]
  return (cam, u, t) => {
    over(t)
    beside(t)
    fizz(t)
    weeds.forEach((w) => w(t))
    jellies.forEach((j, i) => {
      j.pulse(t + i)
      j.root.position.set(
        4.6 * sin(i * 2.4) + (i % 2 ? 3 : -3),
        3.4 + 2 * sin(i * 1.3) + 0.4 * sin(t * 0.7 + i),
        -3 - 2.4 * i,
      )
    })
    // One seal loops the loop over the visitors; the other presses its nose to the glass.
    const a = t * 1.25
    pups[0].swim(t)
    pups[0].root.position.set(3.7 * cos(a), 3.7 + 0.7 * sin(a * 2), -5 + 2.4 * sin(a))
    pups[0].root.rotation.set(0.4 * sin(a), -a - PI / 2, 0.3 * cos(a * 2), 'YXZ')
    pups[1].swim(t)
    pups[1].root.position.set(-3.35, 1.65 + 0.09 * sin(t * 2), -4.2)
    pups[1].root.rotation.set(0, 0.15 * sin(t), 0.12)
    giant.swim(t)
    giant.root.position.set(13 - 19 * u, 9.1, -20)
    const wave = sin(t * 9)
    guests[0].pose(t, {
      at: [-1.25, 0.94, -4.1],
      turn: -PI / 2 + 0.2,
      pitch: -0.1,
      smile: 1,
      open: 0.4,
      hands: [undefined, [0.36 + 0.1 * wave, 0.72, 0.16]],
      wrists: [undefined, [0, 0, 0.4 * wave]],
    })
    guests[1].pose(t, {
      at: [0.9, 0.94, -6.4],
      turn: 0.5,
      pitch: -0.5,
      smile: 1,
      open: 0.6,
      gaze: 0.2,
      hands: [[-0.12, 0.8, 0.3], undefined],
    })
    guests[2].pose(t, { at: [1.35, 0.94, -5.7], turn: -0.4, pitch: -0.42, smile: 0.9, yaw: 0.2 })
    glide(
      cam,
      [[0.5, 1.2, 5.6], [-0.2, 2, -5], 56, 0.03],
      [[-0.1, 1.5, -0.6], [-0.5, 2.5, -8], 62, -0.04],
      E(u, -0.1, 1.1),
    )
    breathe(cam, t, 1.2)
  }
}

// Swimming home. Hammars has sunk to the sea floor, with the lights still on.
function sunken(env) {
  const p = env.set('room', 'inside')
  waterColumn(env, 0.017)
  env.noDOF = true
  env.tick.push(seabed(p, 0), ceiling(p, 17), rays(p, 16, 17))
  const key = new T.DirectionalLight(0xd9faff, 1.25)
  key.position.set(6, 16, 8)
  p.add(key)
  for (let i = 0; i < 7; i++) {
    const h = cottage(p, -16 + 5.6 * i + (i % 2), -9 - 5 * (i % 3), true)
    h.rotation.y = 0.3 * sin(i * 3)
    h.rotation.z = 0.03 * sin(i * 5)
  }
  light(p, 0xffd08a, 9, -3, 2, -4)
  light(p, 0xffd08a, 9, 6, 2, -5)
  const sign = node(p, 2.6, 0, 1.3)
  rod(sign, iron, 0.04, [-0.8, 0, 0], [-0.8, 1.6, 0])
  rod(sign, iron, 0.04, [0.8, 0, 0], [0.8, 1.6, 0])
  type(sign, 'HAMMARS', 2.1, 0.52, 0, 1.5, 0.05, '#fff', '#2469a8')
  sign.rotation.set(0, -0.25, 0.05)
  reef(p, 0, 0, -2, 15, 8, 60, 9)
  const weeds = range(44, (i) => kelp(p, -21 + i, 0, -3 - ((i * 5.3) % 17), 3 + 5 * ((i * 0.618) % 1), i))
  const shoal = school(p, 44, 2, (i, t) => {
    const a = t * 0.3 + i * 0.19
    const r = 6 + 1.8 * sin(i * 2.1)
    return [r * 1.3 * sin(a) + 1, 4.6 + 1.5 * sin(i * 1.3) + 0.6 * sin(a * 2), -4 + r * cos(a)]
  })
  const pups = range(3, (i) => seal(p, [0x8aa0b4, 0xb7a58f, 0x71899c][i]))
  const jellies = range(14, (i) =>
    jelly(p, [0xff9ac8, 0xffd27a, 0xb9a2ff, 0x9cf0d0][i % 4], 0.6 + 0.5 * ((i * 0.618) % 1)),
  )
  const giant = whale(p)
  const fizz = bubbles(p, 620, [0, 8, -5], [34, 17, 26])
  const swimmer = player(p, 4, 'swim')
  // Bathing ring, worn round the waist for safety.
  const ring = node(p)
  for (let k = 0; k < 8; k++) {
    const part = form(ring, new T.TorusGeometry(0.3, 0.1, 16, 12, PI / 4), finish(k % 2 ? cream : red, 0.35))
    part.rotation.set(PI / 2, 0, (k * PI) / 4)
  }
  return (cam, u, t) => {
    shoal(t)
    fizz(t)
    weeds.forEach((w) => w(t))
    jellies.forEach((j, i) => {
      j.pulse(t + i * 0.7)
      j.root.position.set(13 * sin(i * 2.4), 6 + 3 * sin(i * 1.7) + 0.6 * sin(t * 0.6 + i), -7 + 6 * cos(i * 1.9))
    })
    pups.forEach((s, i) => {
      const a = t * 0.9 + i * 2.1
      s.swim(t + i)
      s.root.position.set(1 + 5.4 * cos(a), 3.1 + i + 0.8 * sin(a * 2), -1.5 + 3 * sin(a))
      s.root.rotation.set(0.5 * sin(a), -a - PI / 2, 0.3 * cos(a * 2), 'YXZ')
    })
    giant.swim(t)
    giant.root.position.set(-22 + 34 * u, 10.5 + 0.6 * sin(t * 0.6), -17)
    giant.root.rotation.y = PI
    // Breaststroke: glide on the legs, pull on the arms.
    const s = 0.5 + 0.5 * sin(t * 3.2)
    const x = -4.6 + 7 * u,
      y = 2.3 + 1.4 * u + 0.12 * s
    swimmer.pose(t, {
      at: [x, y, 3.9],
      turn: PI / 2,
      smile: 1,
      open: 0.3,
      pitch: -0.9,
      hands: [
        [-0.12 - 0.5 * s, 0.86 - 0.42 * s, 0.1],
        [0.12 + 0.5 * s, 0.86 - 0.42 * s, 0.1],
      ],
      feet: [
        [-0.1 - 0.26 * (1 - s), -0.86 + 0.2 * (1 - s), -0.06],
        [0.1 + 0.26 * (1 - s), -0.86 + 0.2 * (1 - s), -0.06],
      ],
    })
    swimmer.root.rotation.order = 'YXZ'
    swimmer.root.rotation.x = 1.32
    ring.position.set(x + 0.04, y, 3.9)
    ring.rotation.set(0, 0, PI / 2 - 0.25)
    const rise = E(u, 0.72, 1)
    glide(
      cam,
      [[-7, 1.1, 8.4], [-2, 2.6, -3], 50, 0.05],
      [[2.4, 3.4 + 3 * rise, 7.4], [1.6, 3.6 + 6.4 * rise, -4], 52, -0.04],
      E(u, -0.05, 0.95),
    )
    breathe(cam, t, 1.8)
  }
}

const places = { aquarium, reef: sunken }
export const deep = (env, id) => places[id]?.(env)
