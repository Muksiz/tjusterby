// The sea, the cloud sea, and the things that cross both.
import { player } from '../art/players.js'
import { perch } from '../art/shore.js'
import { skiff } from '../art/town.js'
import { train, viaduct } from '../art/transport.js'
import { railDetails } from '../art/municipality.js'
import { ground } from '../art/trees.js'
import { volume } from '../art/clouds.js'
import { mood, moon, moonPath, door, chair } from '../art/dream.js'
import { glide, breathe, capsize } from '../art/lens.js'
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
  motes,
  shot,
  E,
  range,
  instances,
  type,
} from '../art/workshop.js'

// A breath between the bridge and the shoal.
function inlet(env) {
  const p = env.set('clear', 'sea', 30, 170)
  mood(env, 'sunny', 0.0048)
  const U = env.sky.uniforms
  U.uZenith.value.setHex(0x4c749e)
  U.uHorizon.value.setHex(0xc8d2d2)
  U.uSunward.value.setHex(0xe4dcc4)
  env.ambient = 0.44
  env.key.color.setHex(0xffe9c8)
  env.key.intensity = 2.65
  env.noDOF = true
  const bank = oval(p, ground(0x46532a, 0x6b7440, 0x8a7f52), 0, -0.5, -8, 30, 1.1, 5)
  bank.receiveShadow = true
  return (cam, u) => {
    glide(cam, [[-6, 0.8, 7], [0, 3, -8], 44, 0.05], [[2, 2.6, 5.5], [1.6, 4.3, -8], 47, -0.03], E(u, -0.1, 1.1))
  }
}

// The perch are up and about. The boat enjoys the view.
function skyfish(env) {
  const p = env.set('amber', 'sea', 14, 160)
  mood(env, 'dusk', 0.006)
  env.noDOF = true
  const boat = skiff(p, -0.2, 0, 0x30414d)
  const angler = player(boat, 2)
  const pole = node(boat, 0.37, 0.67, 0.085)
  drum(pole, oak, 0.016, 0.018, 0, 0.03, 0.38).rotation.z = -0.73
  drum(pole, steel, 0.025, -0.054, 0, 0.063, 0.071, 'z')
  tube(pole, lit(0xffefd4, 0.86), 0.006, [1.4, 2, 0], [1.92, 1.33, 0], [2.25, 0.25, 0], [2.35, -0.84, 0])
  oval(pole, red, 2.34, -0.67, 0, 0.042, 0.095, 0.042)
  for (let i = 1; i <= 5; i++)
    oval(pole, steel, (1.4 * i) / 5 + 0.093 * sin((i * PI) / 5), 0.4 * i - 0.049 * sin((i * PI) / 5), 0, 0.021)
  tube(pole, iron, 0.013, [0, 0, 0], [0.8, 0.9, 0], [1.4, 2, 0])
  const lantern = node(boat, -1.6, 0.8, 0)
  drum(lantern, iron, 0, -0.2, 0, 0.02, 0.5)
  oval(lantern, lit(0xffc070, 2), 0, 0.1, 0, 0.07, 0.1, 0.07)
  light(lantern, 0xffa850, 4, 0, 0.1, 0)
  const shoal = range(17, (i) => {
    const holder = node(p)
    const f = perch(holder)
    holder.scale.setScalar(i === 0 ? 6.4 : 1.6 + 1.6 * ((i * 0.618) % 1))
    return { holder, ...f }
  })
  env.sky.uniforms.uGlow.value.multiplyScalar(0.12)
  const m = moon(p, -14, 30, -220, 9, 0xe0d0bd, 0.25, 0x6d6179)
  const glints = moonPath(p, -8, -90, 9, 0xb58a72, 70)
  return (cam, u, t) => {
    glints(t)
    angler.pose(t, {
      at: [0, 0.56, 0],
      turn: PI / 2,
      sit: true,
      pitch: -0.5 - 0.16 * sin(t),
      yaw: 0.35 * sin(t * 0.71),
      hands: [
        [-0.1, 0.09, 0.31],
        [-0.045, 0.24, 0.45],
      ],
      wrists: [
        [0.72, 0, 0],
        [0.73, 0, 0],
      ],
    })
    boat.position.y = 0.05 * sin(t * 1.3)
    boat.rotation.z = 0.03 * sin(t)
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
    m.root.position.y = 34 + 5 * u
    shot(cam, [2.4 - 1.5 * u, 0.5 + 0.35 * u, 8.6 - 1.5 * u], [-0.2, 2.5 + 0.5 * u, -3], 45, 0.03 - 0.05 * u)
    breathe(cam, t, 2)
  }
}

// The railway arrives at last, across the sea, on a lovely day.
function tide(env) {
  const p = env.set('clear', 'sea', 36, 190)
  // the camera is down by the surface here: smaller, calmer ripples
  env.scene.traverse((o) => {
    const u = o.material?.uniforms
    if (u?.distortionScale) {
      u.distortionScale.value = 1
      u.size.value = 9
    }
  })
  mood(env, 'sunny')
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
  oval(lamp, lit(0xffe0b4, 1.4), 0, 2.9, 0, 0.15)
  light(lamp, 0xffc27a, 3, 0, 2.8, 0.3)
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
  env.sky.uniforms.uGlow.value.multiplyScalar(0.12)
  const m = moon(p, -30, 34, -240, 8, 0xd6dadb, 0.55, 0xb0c2cc)
  return (cam, u, t) => {
    express.position.set(-44 + 48 * (1 - (1 - u) ** 2), -0.16, 0)
    wake(t)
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
  mood(env, 'late', 0.0032)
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
          lit((i + j * 3) % 7 ? 0xffc98c : 0xe9b98c, 0.95),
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
  volume(env, 'bank', [0, 0.5, -40], [330, 13, 210], {
    density: 1.1,
    detail: 0.75,
    seed: 3,
    steps: 90,
    sun: 0xe0b394,
    shade: 0x6a6b86,
    mist: 0.006,
  })
  env.sky.uniforms.uGlow.value.multiplyScalar(0.12)
  const m = moon(p, 16, 52, -250, 15, 0xe3d6c4, 0.22, 0x7b7388)
  const beams = light(express, 0xffe8b8, 20, 9, 2, 0)
  beams.distance = 40
  const sparks = motes(deck, 0xffc070, 0.05, 60, (i, t) => {
    const a = (t * 1.7 + i * 0.077) % 1
    return [express.position.x - 58 - 5 * a, 5.5 * (0.2 + a) * Math.abs(sin(i)), 1.6 * sin(i * 3)]
  })
  return (cam, u, t) => {
    const x = (express.position.x = u * 106 - 34)
    express.position.y = 0.158
    sparks(t)
    m.root.position.set(-14 + 26 * u, 36 + 10 * u, -250)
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
  mood(env, 'late', 0.0036)
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) drum(p, oak, s * 1.2, 1.6, 2 - 4.6 * i, 0.035, 2)
  env.noDOF = true
  const dock = node(p)
  for (let j = 0; j < 92; j++) slab(dock, oak, 0, 0.507, 4 - j * 0.214, 2.6, 0.12, 0.207)
  for (let j = 0; j < 8; j++)
    for (const s of [-1, 1]) {
      drum(p, oak, s * 1.2, 0.493, 3 - j * 2.6, 0.11, 1.861)
      oval(p, lit(0xffc27a, 1.6), s * 1.2, 1.5, 3 - j * 2.6, 0.05)
    }
  const exit = door(p, 0, 0.57, -14.6, { paint: 0, beyond: 0xf3dfba, gain: 1, lamp: 10 })
  env.sky.uniforms.uGlow.value.multiplyScalar(0.12)
  const m = moon(p, 0, 44, -250, 12, 0xe3d8c8, 0.2, 0x7b7388)
  const glints = moonPath(p, -18, -130, 16, 0xffe2bf)
  const bursts = range(9, (j) => {
    const c = [0xffc48a, 0xe9dcc4, 0xffb45c, 0xd9907a][j % 4]
    const burst = node(p, 23 * sin(j * 7), 17 + 7 * cos(j * 4), -58 - 2 * j)
    const particles = motes(burst, new T.Color(c).multiplyScalar(1.6), 0.2, 1100, (i, a) => {
      const angle = i * 2.4,
        r = 8.4 * Math.sqrt(a) * (1 - 0.024 * (i % 13))
      return [cos(angle) * r, sin(angle) * r - 3.1 * a * a, 5 * a * sin(i * 7)]
    })
    return (u) => {
      const age = (u - j * 0.052) * 3.2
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
    const lamp = oval(b, lit(0xffb45c, 2), 0, 1.1, 0, 0.09)
    return { b, lamp }
  })
  const party = range(30, (i) => {
    const holder = node(p)
    const f = perch(holder)
    holder.scale.setScalar(1.3 + 1.6 * ((i * 0.618) % 1))
    return { holder, ...f }
  })
  return (cam, progress, t) => {
    const u = 0.1 + 0.45 * progress
    // The camera is up over the jetty by two thirds of the way, and stays there.
    const eye = Math.min(0.432, 0.26 + 0.3 * progress)
    glints(t)
    bursts.forEach((f) => f(u))
    boats.forEach(({ b }, i) => {
      b.position.y = 0.05 * sin(t + i)
      b.rotation.set(0.05 * sin(t * 0.9 + i), i * 1.3, 0)
    })
    exit.open(E(u, 0.08, 0.24))
    party.forEach(({ holder, fish, move }, i) => {
      const k = Math.max(0, u - 0.14 - 0.011 * i)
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
    m.root.position.y = 38 + 8 * u
    // Down the jetty towards the door, then up over the water until the bay turns into the map.
    const far = [[0.5, 2.1, 5.8], [0, 3, -14.6], 48, 0.02]
    const mid = [[0.1, 1.6, 0.6], [0, 2.6, -14.6], 44, 0]
    const high = [[0, 23, 10], [0, 2, -42], 46, 0]
    if (eye < 0.36) glide(cam, far, mid, E(eye, 0, 0.42))
    else glide(cam, [[0.1, 1.62, 0.75], [0, 2.6, -14.6], 44.1, 0], high, E(eye, 0.34, 0.68))
    breathe(cam, t, 1.2 * (1 - E(eye, 0.4, 0.6)))
  }
}

const waters = { inlet, skyfish, tide, skytrain, midnight }
export const water = (env, id) => waters[id]?.(env)
