// Windows and street lamps, coming on one after the other.
import { mood, moon } from '../art/dream.js'
import { glide, breathe, vertigo } from '../art/lens.js'
import {
  T,
  sin,
  cream,
  iron,
  brass,
  plaster,
  node,
  PI,
  slab,
  oval,
  drum,
  tube,
  hoop,
  light,
  lit,
  finish,
  form,
  mist,
  E,
  range,
  instances,
} from '../art/workshop.js'

// Four hundred and fifty windows switch on in a wave.
function facade(env) {
  const p = env.set('clear', 'none')
  mood(env, 'pale', 0.004)
  env.noDOF = true
  const cols = 27,
    rows = 17
  const wall = node(p, 0, 0, -12)
  slab(wall, 0xab977a, 0, 8, -0.4, 90, 64, 0.7)
  const at = (i) => [((i % cols) - 13) * 2.3, (Math.floor(i / cols) - 4) * 2.9]
  const place = (z) => (o, i) => {
    const [x, y] = at(i)
    o.position.set(x, y, z)
  }
  const n = cols * rows
  instances(wall, new T.BoxGeometry(1.3, 1.8, 0.1), cream, n, place(0))
  instances(wall, new T.BoxGeometry(1.1, 1.6, 0.03), finish(0x3c4c58, 0.2, 0.3), n, place(0.055))
  instances(wall, new T.BoxGeometry(0.05, 1.6, 0.05), cream, n, place(0.08))
  instances(wall, new T.BoxGeometry(1.1, 0.05, 0.05), cream, n, (o, i) => {
    place(0.08)(o, i)
    o.position.y += 0.28
  })
  instances(wall, new T.BoxGeometry(1.56, 0.09, 0.3), plaster, n, (o, i) => {
    place(0.1)(o, i)
    o.position.y -= 0.96
  })
  // Each column plays its own colour; the rows rise and fall like a level meter.
  const colours = [0xffc98a, 0xffd9a8, 0xf7bd7c, 0xe9e2d0, 0xffc27a, 0xc9d6dc]
  const panes = range(n, (i) => {
    const [x, y] = at(i)
    const pane = slab(wall, lit(colours[(i * 7) % 6], 0.62), x, y, 0.066, 1.08, 1.58, 0.02)
    pane.castShadow = false
    return pane
  })
  const boxes = instances(wall, new T.SphereGeometry(0.075, 10, 8), 0xffffff, n * 5, (o, i) => {
    const [x, y] = at(Math.floor(i / 5))
    o.position.set(x - 0.52 + 0.26 * (i % 5), y - 0.82, 0.24)
    return new T.Color([0x5d6b3c, 0x9c4a3c, 0x6d7a48, 0xc9c0ae][(i * 7) % 4])
  })
  boxes.castShadow = false
  return (cam, u, t, beat) => {
    panes.forEach((pane, i) => {
      const c = (i % cols) - 13,
        row = Math.floor(i / cols) - 6
      const reach = 1.2 + 13 * E(u, 0, 0.8) + 1.6 * sin(PI * beat + c * 0.5)
      pane.visible = Math.hypot(c, row) < reach
    })
    vertigo(cam, [0, 5.8, -12], [0.12 - 0.2 * u, -0.08, 1], 7, 25, 7.4 + 10 * u, E(u, 0, 1), 0.05 - 0.1 * u)
  }
}

// Street lamps paddling in the bay. They light up one by one.
function lampposts(env) {
  const p = env.set('amber', 'sea', 22, 190)
  mood(env, 'rose', 0.0052)
  const U = env.sky.uniforms
  U.uZenith.value.setHex(0x364468)
  U.uHorizon.value.setHex(0xb48a94)
  U.uSunward.value.setHex(0xdc9a7e)
  env.ambient = 0.38
  env.scene.traverse((o) => {
    const u = o.material?.uniforms
    if (u?.distortionScale) {
      u.distortionScale.value = 1.35
      u.size.value = 5.2
    }
  })
  env.noDOF = true
  const make = (x, z, real) => {
    const post = node(p, x, 0, z)
    drum(post, iron, 0, 0.35, 0, 0.12, 0.8)
    drum(post, iron, 0, 2.1, 0, 0.05, 4)
    for (const y of [0.8, 3.2]) hoop(post, brass, 0, y, 0, 0.07, 0.015, 'y')
    const neck = node(post, 0, 4.05, 0)
    tube(neck, iron, 0.042, [0, 0, 0], [0, 0.5, 0.03], [0, 0.82, 0.3], [0, 0.78, 0.72])
    const head = node(neck, 0, 0.78, 0.74)
    form(
      head,
      new T.ConeGeometry(0.34, 0.26, 40, 1, true),
      finish(0x2b3032, 0.4, 0, { side: T.DoubleSide }),
      0,
      0,
      0,
    )
    const bulb = oval(head, lit(0xffd69e, 2.2), 0, -0.1, 0, 0.12, 0.14, 0.12)
    const cone = mist(head, 0xffc472, 0, -0.5, 0, 1.4, 1.6, 0.15)
    cone.material.blending = T.AdditiveBlending
    const lamp = real ? light(head, 0xffbd70, 11, 0, -0.5, 0.1) : null
    return { post, neck, head, bulb, cone, lamp }
  }
  const row = range(13, (i) => make(1.8 + 0.5 * sin(i * 0.7), 2 - i * 5.4, i < 6))
  env.sky.uniforms.uGlow.value.multiplyScalar(0.12)
  const m = moon(p, -26, 36, -230, 9, 0xe2d6cf, 0.3, 0x95898f)
  const reeds = instances(p, new T.CylinderGeometry(0.008, 0.014, 1, 6), finish(0x57604a, 0.9), 700, (o, i) => {
    o.position.set(11 * sin(i * 2.4) + (i % 2 ? 7 : -8), 0.2, 3 - (i % 70) * 0.8)
    o.scale.y = 0.6 + 0.9 * ((i * 0.618) % 1)
    o.rotation.z = 0.2 * sin(i)
  })
  reeds.castShadow = false
  return (cam, u, t) => {
    row.forEach((l, i) => {
      // Chase along the quay in eighth notes over seven beats.
      const on = u * 14 >= i + 1
      l.bulb.visible = l.cone.visible = on
      if (l.lamp) l.lamp.visible = on
      const groove = on ? 1 : 0
      l.post.rotation.z = 0.006 * groove * sin(t * 1.1 + i)
    })
    m.root.position.y = 13 + 10 * u
    glide(
      cam,
      [[0.1, 1.2, 10.4], [0.6, 2.2, -14], 44, 0.03],
      [[-0.8, 1.5, 9.2], [0.9, 3.8, 0], 41, -0.05],
      E(u, 0.35, 0.95),
    )
    breathe(cam, t, 1.5)
  }
}

const nights = { facade, lampposts }
export const night = (env, id) => nights[id]?.(env)
