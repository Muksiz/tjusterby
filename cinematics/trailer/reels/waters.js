import { player } from '../art/players.js'
// The sea, the cloud sea, and the things that cross both.
import { perch } from '../art/shore.js'
import { skiff } from '../art/town.js'
import { train, viaduct } from '../art/transport.js'
import { railDetails } from '../art/municipality.js'
import { cabriolet } from '../art/cabriolet.js'
import {
  mood,
  moon,
  moonPath,
  door,
  cumulus,
  cloudSea,
  chair,
  rainbow,
  confetti,
  bunting,
  sunflower,
  flutter,
} from '../art/dream.js'
import { glide, breathe, whip, capsize } from '../art/lens.js'
import {
  T,
  PI,
  sin,
  cos,
  cream,
  red,
  iron,
  steel,
  oak,
  node,
  slab,
  oval,
  drum,
  tube,
  light,
  lit,
  finish,
  motes,
  shot,
  E,
  range,
  instances,
  type,
} from '../art/workshop.js'

// Sunflowers as tall as houses wade along the shore and turn with the beat.
function sunflowers(env) {
  const p = env.set('clear', 'sea', 30, 170)
  mood(env, 'sunny')
  env.noDOF = true
  const bank = oval(p, 0x7dbb4a, 0, -0.5, -8, 30, 1.1, 5)
  bank.receiveShadow = true
  const grove = range(21, (i) =>
    sunflower(
      p,
      (i - 10) * 1.9 + sin(i * 4),
      -5.5 - 4 * Math.abs(sin(i * 2.1)),
      3.2 + 2.6 * ((i * 0.618) % 1),
      0.85 + 0.35 * ((i * 0.37) % 1),
    ),
  )
  rainbow(p, 8, -4, -200, 84)
  const sky = range(5, (i) => cumulus(p, -26 + 13 * i, 13 + 3 * sin(i * 3), -60, 3.3, i + 3))
  const guests = flutter(p, [0, 3, -2], 4, 16, 2.4)
  return (cam, u, t, beat) => {
    grove.forEach(({ root, head }, i) => {
      root.rotation.z = 0.07 * sin(PI * beat + i * 0.35)
      head.rotation.z = 0.24 * sin(PI * beat + i * 0.35)
      head.rotation.y = 0.35 * sin(u * 4 + 0.4)
    })
    sky.forEach((b, i) => (b.position.x = -26 + 13 * i + 2 * u))
    guests(t)
    glide(cam, [[-6, 0.8, 7], [0, 3, -8], 44, 0.05], [[2, 2.6, 5.5], [1.6, 4.3, -8], 47, -0.03], E(u, -0.1, 1.1))
  }
}

// The perch are up and about. The boat enjoys the view.
function skyfish(env) {
  const p = env.set('amber', 'sea', 14, 160)
  mood(env, 'dusk', 0.006)
  env.noDOF = true
  const boat = skiff(p, -0.2, 0, 0x30414d)
  const pole = node(boat, 0.39, 0.5, 0)
  tube(pole, iron, 0.013, [0, 0, 0], [0.8, 0.9, 0], [1.4, 2, 0])
  const line = tube(p, cream, 0.004, [1.2, 2.5, 0], [1.5, 3.4, -0.4], [1.2, 4.4, -0.8])
  const lantern = node(boat, -1.6, 0.8, 0)
  drum(lantern, iron, 0, -0.2, 0, 0.02, 0.5)
  oval(lantern, lit(0xffc070, 5), 0, 0.1, 0, 0.07, 0.1, 0.07)
  light(lantern, 0xffa850, 4, 0, 0.1, 0)
  const shoal = range(17, (i) => {
    const holder = node(p)
    const f = perch(holder)
    holder.scale.setScalar(i === 0 ? 6.4 : 1.6 + 1.6 * ((i * 0.618) % 1))
    return { holder, ...f }
  })
  const m = moon(p, -14, 20, -220, 30, 0xffdcb8, 1)
  const glints = moonPath(p, -8, -90, 9, 0xffc9a0)
  return (cam, u, t) => {
    glints(t)
    boat.position.y = 0.05 * sin(t * 1.3)
    boat.rotation.z = 0.03 * sin(t)
    line.rotation.y = 0.05 * sin(t * 1.2)
    shoal.forEach(({ holder, fish, move }, i) => {
      move(t * 0.28 + i, 0)
      fish.position.set(0, 0, 0)
      if (i === 0) {
        holder.position.set(7.5 - 12 * u, 4.3 + 0.3 * sin(t * 0.8), -3)
        holder.rotation.set(0, PI + 0.12 * sin(t * 0.9), 0.05 * sin(t * 0.7))
      } else {
        const a = -t * 0.17 + i * 0.42
        const r = 9 + 4 * sin(i * 2.1)
        holder.position.set(r * sin(a), 5.5 + 2.6 * sin(i * 1.7) + 0.3 * sin(t + i), -9 + r * 0.6 * cos(a))
        holder.rotation.set(0, a + PI, 0.08 * sin(t + i))
      }
    })
    m.root.position.y = 18 + 5 * u
    shot(cam, [2.4 - 1.5 * u, 0.5 + 0.35 * u, 8.6 - 1.5 * u], [-0.2, 2.5 + 0.5 * u, -3], 45, 0.03 - 0.05 * u)
    breathe(cam, t, 2)
  }
}

// Three friends in a convertible, above the weather. Eleven seconds in four angles.
function drift(env) {
  const p = env.set('amber', 'none')
  mood(env, 'peach', 0.0034)
  env.noDOF = true
  env.key.castShadow = true
  viaduct(p, 8, false)
  cloudSea(p, 5.2, 330, 560, 8, 0xffe6e2)
  const towers = range(12, (i) =>
    cumulus(p, -90 + 17 * i, 9 + 3 * sin(i * 2.3), -44 - 22 * Math.abs(sin(i * 1.9)), 8 + 3 * cos(i), i + 1, 34),
  )
  const { car, spin, grip } = cabriolet(p)
  const gang = [player(car, 0, 'shades'), player(car, 5, 'shades'), player(car, 2)]
  const m = moon(p, 18, 44, -260, 50, 0xffcfa6, 1)
  const bunch = node(car, -1.1, 0.95, 0)
  bunting(bunch, [0.3, 0.1, -0.78], [0.3, 0.1, 0.78], 9, 0.12, 0.16)
  rainbow(p, -30, -6, -230, 105)
  const whales = range(3, (i) => {
    // three whales, leaping in and out of the cloud
    const w = node(p)
    const hide = finish(0x4f9fe0, 0.5)
    oval(w, hide, 0, 0, 0, 9, 2.6, 2.9)
    oval(w, hide, -8.5, 0.7, 0, 4, 0.8, 0.9)
    for (const s of [-1, 1]) oval(w, hide, -12.2, 1.2, s * 1.6, 1.3, 0.22, 1.8).rotation.y = s * 0.5
    oval(w, hide, 1.5, 2.6, 0, 0.9, 0.7, 0.2)
    w.userData.i = i
    return w
  })
  const petals = motes(p, 0xffd5dc, 0.13, 700, (i, t) => [
    ((i * 13.7 + t * -7) % 110) + 45,
    8 + ((i * 0.618 + t * 0.12) % 1) * 7,
    9 * sin(i * 5.1),
  ])
  return (cam, u, t, b) => {
    const x = (car.position.x = (u - 0.5) * 95)
    car.position.y = 8 + 0.006 * cos(t * 19) + 0.012 * sin(t * 4)
    spin(x)
    petals(t)
    gang[0].pose(t, {
      at: [-0.073, 0.559, 0.376],
      turn: 1.57,
      sit: true,
      wind: 1,
      smile: 0.84,
      yaw: -0.58 * sin(PI * E(u, 0.35, 0.64)),
      hands: [1, -1].map((side) => {
        const target = grip(side)
        return [0.376 - target.z, target.y - 0.559, target.x + 0.073]
      }),
    })
    gang[1].pose(t, {
      at: [-0.096, 0.57, -0.39],
      turn: 1.39,
      sit: true,
      wind: 1,
      pitch: -0.117,
      smile: 1,
      open: 0.47,
      yaw: -0.68 * E(u, 0.25, 0.53),
    })
    gang[2].pose(t, {
      at: [-1.093, 0.59, 0.312],
      turn: 1.54,
      sit: true,
      wind: 1,
      smile: 1,
      open: 0.6 + 0.29 * sin(b * PI),
      yaw: -0.984 + 0.25 * sin(t * 4),
      hands: [
        [-0.718, 0.229 + 0.06 * sin(b * PI), 0.154],
        [0.13, 0.14, 0.317],
      ],
      wrists: [[PI, 0, 0]],
    })
    towers.forEach((c, i) => (c.position.y = 9 + 3 * sin(i * 2.3) + 0.4 * sin(t * 0.5 + i)))
    whales.forEach((w, i) => {
      const a = t * 0.42 + i * 2.2
      w.position.set(x - 4 + 24 * (i - 1) + 5 * u, 3 + 5.4 * sin(a), -24 - 9 * i)
      w.rotation.z = 0.4 * cos(a)
    })
    m.root.position.set(18 + x * 0.3, 36 + 18 * u, -260)
    if (u < 0.25) shot(cam, [x + 8 - 14 * u, 8.73, 3.54], [x, 8.9, 0], 36)
    else if (u < 0.5) shot(cam, [x + 2.5 - 2 * (u - 0.25), 9.35, 1.6], [x - 0.5, 9, 0], 46, 0.03)
    else if (u < 0.75) shot(cam, [x + 5 - 5 * (u - 0.5), 10.1, 8.5], [x - 1 + 4 * (u - 0.5), 11.6, -12], 46)
    else {
      const k = E(u, 0.72, 1)
      shot(cam, [x - 4 - 16 * k, 11 + 15 * k, 9 + 25 * k], [x + 2, 10 + 5 * k, -12], 45, 0.12 * k)
    }
    if (u > 0.4 && u < 0.5) whip(cam, (u - 0.4) * 10, 1.08, { leave: 0.5 })
    if (u >= 0.5 && u < 0.6) whip(cam, (u - 0.5) * 10, 1.08, { enter: -0.5 })
  }
}

// The railway arrives at last, across the sea, on a lovely day.
function tide(env) {
  const p = env.set('clear', 'sea', 36, 190)
  mood(env, 'sunny')
  rainbow(p, -60, -4, -200, 74)
  env.noDOF = true
  const express = train(p)
  railDetails(express)
  for (const s of [-1, 1]) slab(p, steel, 0, -0.005, s * 1.011, 238, 0.03, 0.09)
  const deck = node(p, 5, 0, 4.4)
  slab(deck, 0xd8cfc2, 0, 0.2, 0, 11, 0.42, 2.5)
  slab(deck, cream, 0, 0.43, 0, 11, 0.05, 2.56)
  const sign = node(deck, 2.6, 0.45, -0.6)
  for (const s of [-1, 1]) drum(sign, iron, s * 0.9, 0.8, 0, 0.03, 1.6)
  slab(sign, cream, 0, 1.5, 0, 2.1, 0.46, 0.05)
  type(sign, 'TJUSTERBY Ö', 2, 0.36, 0, 1.5, 0.034, '#fff', '#24466e')
  chair(deck, -1, 0.45, -0.2).rotation.y = PI
  const lamp = node(deck, -3.6, 0.45, -0.7)
  drum(lamp, iron, 0, 1.4, 0, 0.04, 2.8)
  oval(lamp, lit(0xffd49a, 5), 0, 2.9, 0, 0.15)
  light(lamp, 0xffc27a, 9, 0, 2.8, 0.3)
  for (let i = 0; i < 2; i++) bunting(deck, [-5 + 4 * i, 2.7, -1.1], [-1 + 4 * i, 2.7, -1.1], 12, 0.3, 0.26)
  const paper = confetti(deck, [0, 2, 0], [14, 5, 5], 260)
  const poles = range(16, (i) => {
    const q = node(p, -60 + i * 9, 0, -4)
    drum(q, oak, 0, 2.6, 0, 0.09, 5.4)
    slab(q, oak, 0, 4.9, 0, 0.1, 0.1, 1.5)
    return q
  })
  const wake = motes(p, 0xffffff, 0.16, 900, (i, t) => {
    const a = (t * 0.8 + i * 0.0618) % 1
    const s = i % 2 ? 1 : -1
    return [express.position.x + 6 - ((i * 1.37) % 60) - a * 3, 0.05 + 0.5 * a * (1 - a), s * (1.6 + 1.8 * a)]
  })
  const m = moon(p, -30, 26, -240, 22, 0xfff4ea, 0.9)
  return (cam, u, t) => {
    express.position.set(-44 + 48 * (1 - (1 - u) ** 2), -0.16, 0)
    wake(t)
    paper(t, E(u, 0.5, 0.6))
    poles.forEach((q, i) => (q.rotation.x = 0.02 * sin(i)))
    m.root.position.y = 24 + 5 * u
    if (u < 0.56) shot(cam, [12 - 3 * u, 0.55, 6.6], [-6 + 7 * u, 1.7, 0], 40, 0.02)
    else glide(cam, [[7.6, 1.9, 8.8], [3, 1.5, 2], 40], [[5.2, 1.7, 8.2], [3.4, 1.5, 2], 34], E(u, 0.56, 1))
    breathe(cam, t, 1.2)
  }
}

// The evening train over the clouds, all its windows lit.
function skytrain(env) {
  const p = env.set('amber', 'none')
  mood(env, 'party', 0.0032)
  env.noDOF = true
  const deck = node(p, 0, 8, 0)
  viaduct(p, 8, true)
  for (const s of [-1, 1]) slab(deck, steel, 0, 0.076, s * 1.011, 238, 0.147, 0.117)
  instances(deck, new T.BoxGeometry(0.172, 0.092, 2.77), oak, 318, (o, i) => {
    o.position.set(i * 0.745 - 117, 0.047, 0)
  })
  const express = train(deck)
  for (let j = 0; j < 5; j++)
    for (let i = -4; i <= 4; i++)
      for (const s of [-1, 1]) {
        slab(
          express,
          lit((i + j * 3) % 7 ? 0xffc878 : 0xff8f9c, 1.9),
          -13 * j + i * 1.317,
          2.44,
          s * 1.462,
          1.06,
          1.18,
          0.012,
        )
        // the tops of empty seats
        slab(express, 0x7a3b36, -13 * j + i * 1.317 - 0.2, 2.06, s * 1.472, 0.34, 0.5, 0.012)
      }
  cloudSea(p, 4.3, 340, 620, 21, 0xffd6e4)
  const m = moon(p, 0, 42, -250, 62, 0xffe3c4, 1.04)
  const beams = light(express, 0xffe8b8, 50, 9, 2, 0)
  beams.distance = 40
  const bank = range(8, (i) => cumulus(p, -70 + 20 * i, 10 + 2 * sin(i * 3), -32 - 5 * (i % 3), 6.6, i + 30, 30))
  const sparks = motes(deck, 0xffc070, 0.09, 260, (i, t) => {
    const a = (t * 1.7 + i * 0.077) % 1
    return [express.position.x - 58 - 5 * a, 5.5 * (0.2 + a) * Math.abs(sin(i)), 1.6 * sin(i * 3)]
  })
  return (cam, u, t) => {
    const x = (express.position.x = u * 106 - 34)
    express.position.y = 0.158
    sparks(t)
    m.root.position.set(-14 + 26 * u, 36 + 10 * u, -250)
    bank.forEach((c, i) => (c.position.x = -70 + 20 * i - 3 * u))
    if (u < 0.36) shot(cam, [12 - 14 * u, 3.2 + 3 * u, 40 - 8 * u], [x * 0.5, 14, -12], 44)
    else if (u < 0.66) {
      // Alongside one window, matching its speed.
      const k = (u - 0.36) / 0.3
      shot(cam, [x - 15 + 4 * k, 10.7, 8.6 - 1.2 * k], [x - 17 + 4 * k, 10.5, 0], 36, 0.02)
    } else {
      const k = E(u, 0.64, 1)
      shot(cam, [34 - 4 * k, 17 + 8 * k, 46 + 4 * k], [x - 28, 14 + 8 * k, -10], 46, capsize(k, 0.3, 1.5) * 0.2)
    }
  }
}

// Fireworks over the pier. The door opens, and all the fish in the film come swimming out of it.
function midnight(env) {
  const p = env.set('blue', 'sea', 26, 177)
  mood(env, 'party', 0.0036)
  const paper = confetti(p, [0, 4, -4], [16, 9, 16], 420, 1.6)
  for (let i = 0; i < 4; i++) bunting(p, [-1.2, 2.5, 2 - 4.6 * i], [1.2, 2.5, 2 - 4.6 * i], 8, 0.2, 0.22)
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) drum(p, oak, s * 1.2, 1.6, 2 - 4.6 * i, 0.035, 2)
  env.noDOF = true
  const dock = node(p)
  for (let j = 0; j < 92; j++) slab(dock, oak, 0, 0.507, 4 - j * 0.214, 2.6, 0.12, 0.207)
  for (let j = 0; j < 8; j++)
    for (const s of [-1, 1]) {
      drum(p, oak, s * 1.2, 0.493, 3 - j * 2.6, 0.11, 1.861)
      oval(p, lit(0xffc27a, 4), s * 1.2, 1.5, 3 - j * 2.6, 0.05)
    }
  const exit = door(p, 0, 0.57, -14.6, { paint: 0, beyond: 0xfff1cf, gain: 5, lamp: 40 })
  const m = moon(p, 0, 30, -250, 44, 0xffe9cf, 1)
  const glints = moonPath(p, -18, -130, 16, 0xffe2bf)
  const bursts = range(9, (j) => {
    const c = [0xff9959, 0x52d5ef, 0xffc64a, 0xd66cb9][j % 4]
    const burst = node(p, 23 * sin(j * 7), 17 + 7 * cos(j * 4), -58 - 2 * j)
    const particles = motes(burst, new T.Color(c).multiplyScalar(4), 0.36, 1100, (i, a) => {
      const angle = i * 2.4,
        r = 8.4 * Math.sqrt(a) * (1 - 0.024 * (i % 13))
      return [cos(angle) * r, sin(angle) * r - 3.1 * a * a, 5 * a * sin(i * 7)]
    })
    return (u) => {
      const age = (u - j * 0.076) * 3.2
      burst.visible = age > 0 && age < 1
      if (burst.visible) {
        particles(age)
        burst.children[0].material.opacity = 1 - E(age, 0.55, 1)
      }
    }
  })
  light(p, 0xff9832, 5, 1, 1.81, 1)
  const boats = range(5, (i) => {
    const b = skiff(p, -10 + 5 * i, -24 - 5 * sin(i * 3), [cream, red, 0x30414d][i % 3])
    const lamp = oval(b, lit(0xffb45c, 5), 0, 1.1, 0, 0.09)
    return { b, lamp }
  })
  const party = range(30, (i) => {
    const holder = node(p)
    const f = perch(holder)
    holder.scale.setScalar(1.3 + 1.6 * ((i * 0.618) % 1))
    return { holder, ...f }
  })
  return (cam, u, t) => {
    glints(t)
    bursts.forEach((f) => f(u))
    boats.forEach(({ b }, i) => {
      b.position.y = 0.05 * sin(t + i)
      b.rotation.set(0.05 * sin(t * 0.9 + i), i * 1.3, 0)
    })
    exit.open(E(u, 0.22, 0.4))
    paper(t)
    party.forEach(({ holder, fish, move }, i) => {
      const k = Math.max(0, u - 0.3 - 0.014 * i)
      const open = Math.min(1, k * 4.5)
      move(t * 0.3 + i, 0)
      fish.position.set(0, 0, 0)
      holder.visible = k > 0
      holder.position.set(
        (2.6 + 2.2 * sin(i * 1.3)) * sin(i * 2.4) * open,
        1.7 + (1.4 + 1.5 * sin(i * 1.9)) * open + 0.1 * sin(t * 2 + i),
        -14.4 + 34 * k,
      )
      holder.rotation.set(0, -PI / 2 + 0.25 * sin(t * 1.4 + i), 0.12 * sin(t + i))
    })
    m.root.position.y = 22 + 16 * u
    // The walk ends where the shoal comes out to meet the camera.
    const far = [[0.5, 2.1, 5.8], [0, 3, -14.6], 48, 0.02]
    const near = [[0, 1.75, -8.8], [0, 1.9, -14.6], 40, 0]
    if (u < 0.5) glide(cam, far, [[0.1, 1.5, 0.8], [0, 2.5, -14.6], 44, 0], E(u, 0, 0.6))
    else glide(cam, [[0.1, 1.5, 0.8], [0, 2.5, -14.6], 44, 0], near, E(u, 0.4, 1.05))
    breathe(cam, t, 1.4)
  }
}

const waters = { sunflowers, skyfish, drift, tide, skytrain, midnight }
export const water = (env, id) => waters[id]?.(env)
