// Under the surface: an empty passage through a drowned city, and Hammars at the bottom of the bay.
import { perch } from '../art/shore.js'
import { wreck } from '../art/wreck.js'
import { city, bolts } from '../art/city.js'
import { gloss } from '../art/dream.js'
import { house } from '../art/village.js'
import { glide, breathe } from '../art/lens.js'
import { bubbles, jelly, kelp, rays, reef, ceiling, seabed, waterColumn, whale } from '../art/ocean.js'
import {
  PI,
  sin,
  cos,
  E,
  T,
  finish,
  form,
  surface,
  light,
  lit,
  node,
  oval,
  range,
  rod,
  slab,
  type,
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

// A passage through a drowned city. The signs are still on; everybody has left.
function drowned(env) {
  const p = env.set('room', 'inside')
  waterColumn(env, 0.0155, 0.24)
  env.ambient = 0.22
  env.noDOF = true
  const glow = city(p)
  const R = 2.7
  const brass = finish(0x7c643a, 0.32, 0.84),
    dark = finish(0x1b2322, 0.55, 0.32)
  const floor = finish(0x141d1c, 0.16, 0.12)
  floor.opacity = 0.58
  gloss(p, 0, 0, -18, 4.6, 60, floor, 0x9cb4b0)
  // an inlay of brass fans down the middle
  for (let i = 0; i < 20; i++)
    for (let k = 0; k < 3; k++) {
      const fan = form(p, new T.TorusGeometry(0.42 + k * 0.3, 0.012, 6, 32, PI), brass, 0, 0.004, 9 - i * 2.4)
      fan.rotation.x = -PI / 2
    }
  for (const s of [-1, 1]) {
    slab(p, brass, s * 1.5, 0.006, -18, 0.04, 0.006, 60)
    slab(p, dark, s * 2.45, 0.2, -18, 0.3, 0.55, 60, 0.05)
    slab(p, brass, s * 2.29, 0.48, -18, 0.03, 0.04, 60)
  }
  const glass = finish(0x9fd0cc, 0.03, 0, { transparent: true, opacity: 0.07, side: T.DoubleSide, depthWrite: false })
  const tube = form(p, new T.CylinderGeometry(R, R, 60, 64, 1, true, -PI / 2, PI), glass, 0, 0.4, -18)
  tube.rotation.x = -PI / 2
  tube.castShadow = tube.receiveShadow = false
  for (let i = 0; i < 13; i++) {
    const z = 8 - 4 * i
    form(p, new T.TorusGeometry(R, 0.1, 10, 72, PI), dark, 0, 0.4, z)
    form(p, new T.TorusGeometry(R - 0.09, 0.028, 8, 72, PI), brass, 0, 0.4, z)
    bolts(p, R - 0.1, z + 0.1)
  }
  for (let i = 1; i < 6; i++) {
    const a = (i * PI) / 6
    rod(p, dark, 0.03, [R * cos(a), 0.4 + R * sin(a), 12], [R * cos(a), 0.4 + R * sin(a), -48])
  }
  // Sconces shaped like shells. Most still work.
  const sconces = range(12, (i) => {
    const s = i % 2 ? 1 : -1,
      g = node(p, s * 2.28, 1.15, 4 - 4 * Math.floor(i / 2))
    for (const y of [-0.13, -0.09, 0.13]) slab(g, brass, 0, y, 0, 0.12, 0.018, 0.2)
    const bulb = oval(g, lit(0xffbc68, 1.35), -s * 0.03, 0, 0, 0.035, 0.1, 0.06)
    const lamp = i < 8 ? light(g, 0xff9f4c, 2.3, -s * 0.25, 0.1, 0) : null
    return { bulb, lamp, dead: i === 3 || i === 6 }
  })
  const bench = node(p, 1.75, 0, -5.6)
  slab(bench, finish(0x3c1f18, 0.5), 0, 0.42, 0, 0.5, 0.09, 1.7, 0.03)
  for (const z of [-0.7, 0.7]) slab(bench, brass, 0, 0.2, z, 0.42, 0.4, 0.05)
  const moonlight = new T.DirectionalLight(0x66c4c0, 0.62)
  moonlight.position.set(3, 12, 5)
  p.add(moonlight)
  const over = school(p, 10, 1.25, (i, t) => {
    const a = t * 0.12 + i * 0.62
    return [9 * sin(a) + 1.2 * sin(i), 5.8 + 2 * sin(i * 1.7), -15 + 10 * cos(a) + cos(i * 3)]
  })
  const giant = whale(p)
  const fizz = bubbles(p, 180, [0, 4, -12], [15, 14, 34])
  // one leak
  const drops = range(9, () => oval(p, finish(0xcfe6e2, 0.05, 0.2), 0, 0, 0, 0.007, 0.024, 0.007))
  return (cam, u, t) => {
    glow(t)
    over(t)
    fizz(t)
    sconces.forEach(({ bulb, lamp, dead }, i) => {
      const on = dead ? +(sin(t * 13 + i) + sin(t * 7.7) > 1.2) * 0.6 : 0.95 + 0.05 * sin(t * 19 + i)
      bulb.material.color.set(0xffbc68).multiplyScalar(0.1 + 1.25 * on)
      if (lamp) lamp.intensity = 2.3 * on
    })
    drops.forEach((d, i) => {
      const a = (t * 1.6 + i / 9) % 1
      d.position.set(-0.6 + 0.02 * sin(i * 5), 3 - 3 * a * a, -2.6)
    })
    giant.swim(t * 0.6)
    giant.root.position.set(17 - 17 * u, 10.5, -27)
    glide(
      cam,
      [[0.25, 1.25, 5.8], [-0.4, 2.35, -6], 60, 0.02],
      [[-0.1, 1.5, -0.2], [0.15, 3.1, -9], 60, -0.02],
      E(u, -0.15, 1.15),
    )
    breathe(cam, t, 0.9)
  }
}

// Swimming home. Hammars has sunk to the sea floor, with the lights still on.
function sunken(env) {
  const p = env.set('room', 'inside')
  waterColumn(env, 0.028)
  env.ambient = 0.32
  env.noDOF = true
  env.tick.push(seabed(p, 0), ceiling(p, 17), rays(p, 6, 17))
  const key = new T.DirectionalLight(0xbef4ff, 1.45)
  key.position.set(6, 16, 8)
  p.add(key)
  for (let i = 0; i < 7; i++) {
    const h = wreck(house(p, -21 + 9.5 * i, -9 - 6 * (i % 3), i))
    h.rotation.y = 0.3 * sin(i * 3)
    h.rotation.z = 0.05 * sin(i * 5)
  }
  const sign = node(p, 2.6, 0, 1.3)
  rod(sign, iron, 0.04, [-0.8, 0, 0], [-0.8, 1.6, 0])
  rod(sign, iron, 0.04, [0.8, 0, 0], [0.8, 1.6, 0])
  type(sign, 'HAMMARS', 2.1, 0.52, 0, 1.5, 0.05, '#fff', '#2469a8')
  sign.rotation.set(0, -0.25, 0.05)
  reef(p, 0, 0, -2, 15, 8, 30, 9)
  // Two overlapping ridges lose contrast in the water beyond the last roofs.
  const rock = finish(0x436458, 1)
  for (const d of [35, 54]) {
    form(p, surface(96, 24, (u, v) => {
      const x = (u - 0.5) * 116
      const crest = d * 0.15 + 2.1 * sin(x * 0.21 + d) + 0.7 * cos(x + d)
      return [x, crest * sin(PI * v) - 0.7, -d + (v - 0.5) * 17 + 1.8 * cos(x * 0.27)]
    }), rock).castShadow = false
  }
  const weeds = range(19, (i) => {
    const x = (i % 2 ? 1 : -1) * (6.2 + (i >> 1) * 2.1)
    if (i < 8) return kelp(p, x, 0, -3 + sin(i), 1.1 + 1.7 * sin(i * 5) ** 2, i)
    return kelp(p, (i - 13) * 2.6, 0, -26 + sin(i), 2 + 3 * cos(i * 2) ** 2, i)
  })
  const shoal = school(p, 12, 1.15, (i, t) => {
    const a = t * 0.24 + i * 0.52
    const r = 7.5 + 2.2 * sin(i * 2.1)
    return [r * 1.2 * sin(a) + 1, 6.2 + 1.6 * sin(i * 1.3) + 0.5 * sin(a * 2), -6.5 + r * cos(a)]
  })
  const jellies = range(3, (i) =>
    jelly(p, [0xc9b9b4, 0xa9b4c4, 0xa9c4bd][i % 3], 0.65 + 0.35 * ((i * 0.618) % 1)),
  )
  const fizz = bubbles(p, 320, [0, 8, -5], [34, 17, 26])
  return (cam, u, t) => {
    shoal(t)
    fizz(t)
    weeds.forEach((w) => w(t))
    jellies.forEach((j, i) => {
      j.pulse(t + i * 0.7)
      j.root.position.set(11 * sin(i * 2.4 + 0.8), 6.5 + 2.4 * sin(i * 1.7) + 0.5 * sin(t * 0.6 + i), -8 + 5 * cos(i * 1.9))
    })
    // Swim past the sign at a steady pitch. Let the roofs frame the surface until the cut.
    glide(
      cam,
      [[-7, 1.1, 8.4], [-2, 2.6, -3], 50, 0.018],
      [[-1.6, 1.85, 7.1], [0.6, 3.35, -4.3], 50, -0.012],
      E(u, -0.24, 1.24),
    )
    breathe(cam, t, 0.55)
  }
}

const places = { city: drowned, reef: sunken }
export const deep = (env, id) => places[id]?.(env)
