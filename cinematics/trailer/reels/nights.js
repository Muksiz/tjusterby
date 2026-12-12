// Windows, lamps, clocks and signals, all in step.
import { mood, moon, door, rainbow, confetti, flutter } from '../art/dream.js'
import { glide, breathe, vertigo } from '../art/lens.js'
import {
  T,
  tau,
  sin,
  cos,
  cream,
  black,
  red,
  iron,
  brass,
  plaster,
  node,
  PI,
  slab,
  oval,
  drum,
  rod,
  tube,
  hoop,
  light,
  lit,
  finish,
  form,
  mist,
  shot,
  E,
  range,
  surfaceMat,
  instances,
} from '../art/workshop.js'

// Four hundred and fifty windows switch on in a wave.
function facade(env) {
  const p = env.set('clear', 'none')
  mood(env, 'candy', 0.004)
  env.noDOF = true
  const cols = 27,
    rows = 17
  const wall = node(p, 0, 0, -12)
  slab(wall, surfaceMat(0xff9d86, 'stucco', 9, 0.94), 0, 8, -0.4, 90, 64, 0.7)
  const at = (i) => [((i % cols) - 13) * 2.3, (Math.floor(i / cols) - 4) * 2.9]
  const place = (z) => (o, i) => {
    const [x, y] = at(i)
    o.position.set(x, y, z)
  }
  const n = cols * rows
  instances(wall, new T.BoxGeometry(1.3, 1.8, 0.1), cream, n, place(0))
  instances(wall, new T.BoxGeometry(1.1, 1.6, 0.03), finish(0x6aa7d8, 0.2, 0.2), n, place(0.055))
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
  const colours = [0xffd23a, 0xff7fa0, 0x58d0ff, 0x7be08a, 0xffa040, 0xb98cff]
  const panes = range(n, (i) => {
    const [x, y] = at(i)
    const pane = slab(wall, lit(colours[(i % cols) % 6], 1.25), x, y, 0.066, 1.08, 1.58, 0.02)
    pane.castShadow = false
    return pane
  })
  const boxes = instances(wall, new T.SphereGeometry(0.13, 10, 8), 0xffffff, n * 5, (o, i) => {
    const [x, y] = at(Math.floor(i / 5))
    o.position.set(x - 0.52 + 0.26 * (i % 5), y - 0.82, 0.24)
    return new T.Color([0xff5f7a, 0xffd23a, 0xffffff, 0xff9040][(i * 7) % 4])
  })
  boxes.castShadow = false
  const paper = confetti(p, [0, 7, -6], [26, 18, 8], 420, 2.4)
  return (cam, u, t, beat) => {
    paper(t)
    panes.forEach((pane, i) => {
      const c = (i % cols) - 13,
        row = Math.floor(i / cols) - 6
      const reach = 1.2 + 13 * E(u, 0, 0.8) + 1.6 * sin(PI * beat + c * 0.5)
      pane.visible = Math.hypot(c, row) < reach
    })
    vertigo(cam, [0, 5.8, -12], [0.12 - 0.2 * u, -0.08, 1], 7, 25, 7.4 + 10 * u, E(u, 0, 1), 0.05 - 0.1 * u)
  }
}

// Street lamps paddling in the bay. They light up one by one and dance.
function lampposts(env) {
  const p = env.set('amber', 'sea', 22, 190)
  mood(env, 'rose')
  rainbow(p, 20, -4, -215, 76)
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
      finish([0xff6f7f, 0xffc233, 0x4db8ec, 0x66cc80][Math.abs(Math.round(z)) % 4], 0.4, 0, { side: T.DoubleSide }),
      0,
      0,
      0,
    )
    const bulb = oval(head, lit(0xffd08a, 6), 0, -0.1, 0, 0.12, 0.14, 0.12)
    const cone = mist(head, 0xffc27a, 0, -0.5, 0, 2.6, 2.8, 0.34)
    cone.material.blending = T.AdditiveBlending
    const lamp = real ? light(head, 0xffbd70, 15, 0, -0.5, 0.1) : null
    return { post, neck, head, bulb, cone, lamp }
  }
  const row = range(13, (i) => make(1.8 + 0.5 * sin(i * 0.7), 2 - i * 5.4, i < 6))
  const exit = door(p, -2.6, 0, -9, { paint: 0, gain: 3, lamp: 10 })
  const m = moon(p, -26, 18, -230, 27, 0xffd9e6, 1)
  const guests = flutter(p, [0.6, 2.4, 1], 2.6, 20, 2)
  const reeds = instances(p, new T.CylinderGeometry(0.008, 0.014, 1, 6), finish(0x57604a, 0.9), 700, (o, i) => {
    o.position.set(11 * sin(i * 2.4) + (i % 2 ? 7 : -8), 0.2, 3 - (i % 70) * 0.8)
    o.scale.y = 0.6 + 0.9 * ((i * 0.618) % 1)
    o.rotation.z = 0.2 * sin(i)
  })
  reeds.castShadow = false
  return (cam, u, t, beat) => {
    row.forEach((l, i) => {
      const on = u > 0.05 + 0.045 * i
      l.bulb.visible = l.cone.visible = on
      if (l.lamp) l.lamp.visible = on
      const groove = on ? 1 : 0
      l.post.rotation.z = 0.07 * groove * sin(PI * beat + i * 0.5)
      l.neck.rotation.y = 0.9 * groove * sin(PI * beat + i * 0.5)
      l.neck.rotation.x = 0.16 * groove * cos(2 * PI * beat)
    })
    exit.open(E(u, 0.3, 0.6))
    guests(t)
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

// Station clocks on a swing. They spin round to summer and all arrive at once.
function clocks(env) {
  const p = env.set('clear', 'none')
  mood(env, 'sunny', 0.012)
  rainbow(p, 0, -20, -150, 76)
  const make = (x, y, z, r, i) => {
    const c = node(p, x, y, z)
    c.scale.setScalar((c.userData.size = r / 0.4))
    drum(c, [0xff6f7f, 0xffc233, 0x4db8ec, 0x66cc80, 0xb88cf0][i % 5], 0, 0, 0, 0.43, 0.12, 'z')
    drum(c, 0xfdf3e0, 0, 0, 0.05, 0.39, 0.04, 'z')
    hoop(c, [0xff6f7f, 0xffc233, 0x4db8ec, 0x66cc80, 0xb88cf0][i % 5], 0, 0, 0.07, 0.405, 0.025)
    rod(c, iron, 0.018, [0, 0.43, 0], [0, 14, 0])
    const ticks = i < 4 ? 60 : 12
    for (let j = 0; j < ticks; j++) {
      const a = (tau * j) / ticks
      const big = i < 4 ? j % 5 === 0 : true
      slab(c, black, 0.335 * sin(a), 0.335 * cos(a), 0.073, big ? 0.015 : 0.005, big ? 0.06 : 0.022, 0.004).rotation.z =
        -a
    }
    const hour = node(c, 0, 0, 0.08),
      minute = node(c, 0, 0, 0.086),
      second = node(c, 0, 0, 0.092)
    slab(hour, black, 0, 0.085, 0, 0.022, 0.22, 0.005)
    slab(minute, black, 0, 0.13, 0, 0.014, 0.32, 0.005)
    slab(second, red, 0, 0.12, 0, 0.006, 0.42, 0.004)
    oval(second, red, 0, 0.27, 0, 0.026, 0.026, 0.004)
    drum(second, brass, 0, 0, 0, 0.018, 0.012, 'z')
    return { c, hour, minute, second, i }
  }
  const hero = make(0, 1.6, 0, 0.5, 0)
  const rest = range(34, (j) => {
    const i = j + 1
    return make(
      5.4 * sin(i * 2.4) + (i % 2 ? 1 : -1),
      1.6 + 2.7 * cos(i * 1.63),
      -1.4 - 0.72 * i,
      0.42 + 0.4 * ((i * 0.618) % 1),
      i,
    )
  })
  const paper = confetti(p, [0, 1.6, -3], [14, 9, 12], 420)
  light(p, 0xfff0d0, 6, 1.2, 2.4, 2)
  return (cam, u, t, beat) => {
    paper(t)
    // Two quick laps, then every clock lands on twelve with a bounce.
    const left = 1 - E(u, 0.08, 0.72)
    const ring = u > 0.72 ? Math.exp(-(u - 0.72) * 9) : 0
    for (const { c, hour, minute, second, i } of [hero, ...rest]) {
      const spin = left * (2 + (i % 3)) * tau
      minute.rotation.z = -spin + 0.14 * ring * sin(t * 24 + i)
      hour.rotation.z = -spin / 4
      second.rotation.z = -spin * 1.5 - 0.4
      c.rotation.z = 0.16 * sin(PI * beat + i * 0.4)
      c.scale.setScalar(c.userData.size * (1 + 0.12 * ring))
    }
    glide(
      cam,
      [[0.16, 1.66, 1.45], [0, 1.6, 0], 36, 0.08],
      [[-0.9, 1.1, 5.2], [0, 1.7, -4], 44, -0.06],
      E(u, 0.16, 1),
      1.4 + 4.2 * E(u, 0.16, 0.8),
    )
  }
}

// Forty semaphores do the wave.
function semaphore(env) {
  const p = env.set('clear', 'grass', 26, 110)
  mood(env, 'sunny')
  rainbow(p, 0, -4, -190, 78)
  const masts = range(40, (i) => {
    const row = Math.floor(i / 8)
    const s = node(p, ((i % 8) - 3.5) * 3.4 + (row % 2) * 1.7, 0, -row * 5.2)
    drum(s, 0xe9e4ea, 0, 1.9, 0, 0.055, 3.8)
    for (let k = 0; k < 9; k++) rod(s, iron, 0.01, [-0.12, 0.4 + k * 0.36, -0.05], [0.12, 0.4 + k * 0.36, -0.05])
    for (const a of [-1, 1]) rod(s, iron, 0.011, [a * 0.12, 0.2, -0.05], [a * 0.12, 3.5, -0.05])
    oval(s, iron, 0, 3.9, 0, 0.07, 0.12, 0.07)
    const arm = node(s, 0, 3.4, 0.08)
    slab(arm, [0xff5f6f, 0xffbd2a, 0x3fb0ec, 0x5cca78][i % 4], -0.56, 0, 0, 1.12, 0.17, 0.025)
    slab(arm, cream, -0.86, 0, 0.004, 0.11, 0.172, 0.026)
    drum(arm, iron, 0.02, 0, 0, 0.06, 0.06, 'z')
    const eyes = range(2, (k) => {
      const e = drum(arm, lit(k ? 0x7affb0 : 0xff4a38, 4), 0.17, 0.07 - 0.16 * k, 0, 0.055, 0.03, 'z')
      return e
    })
    return { s, arm, eyes, d: Math.hypot((i % 8) - 3.5, row) }
  })
  const guests = flutter(p, [0, 1.6, 2], 3, 12, 1.5)
  const m = moon(p, 9, 17, -150, 17, 0xffd8ea, 0.95)
  return (cam, u, t, beat) => {
    guests(t)
    masts.forEach(({ arm, eyes, d }) => {
      const k = 0.5 - 0.5 * cos(PI * beat - d * 0.6)
      arm.rotation.z = 0.5 - 1.5 * k
      eyes[0].visible = k < 0.5
      eyes[1].visible = k >= 0.5
    })
    m.root.position.y = 15 + 5 * u
    shot(cam, [1.2 - 1.8 * u, 1 + 2.7 * E(u), 8.6 - 1.2 * u], [0, 2.8, -4], 43, 0.04 * sin(u * 5))
  }
}

const nights = { facade, lampposts, clocks, semaphore }
export const night = (env, id) => nights[id]?.(env)
