// Open ground, where things have been let out to play.
import { tractor, refinery } from '../art/transport.js'
import { cottage } from '../art/town.js'
import { schoolDesk, notebook } from '../art/municipality.js'
import { birch } from '../art/weather.js'
import {
  mood,
  moon,
  door,
  cumulus,
  flutter,
  rainbow,
  confetti,
  bunting,
  sunflower,
  chair,
  television,
  mushroom,
  ring,
} from '../art/dream.js'
import { vertigo, glide, breathe, orbit, whip, crane } from '../art/lens.js'
import { hall } from './roads.js'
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
  oak,
  node,
  slab,
  oval,
  drum,
  rod,
  tube,
  hoop,
  form,
  light,
  lit,
  finish,
  motes,
  mist,
  shot,
  E,
  range,
  surfaceMat,
  instances,
  bitmap,
} from '../art/workshop.js'

// Five tractors without drivers, circling a house that has left the ground.
function orbiting(env) {
  const p = env.set('clear', 'field', 24)
  mood(env, 'sunny')
  rainbow(p, -10, -4, -180, 84)
  const home = node(p, 0, 3, 0)
  const h = cottage(home, 0, 0, true)
  h.scale.setScalar(0.72)
  const soil = form(home, new T.ConeGeometry(3.1, 3.2, 9, 5), surfaceMat(0x5a3d29, 'earth', 3, 0.96, 0.05), 0, -1.62, 0)
  soil.rotation.x = PI
  slab(home, 0x7a8a3e, 0, -0.03, 0, 5.4, 0.1, 4.8, 0.04)
  const roots = range(13, (i) => {
    const a = i * 2.4
    return tube(
      home,
      0x4a3324,
      0.035,
      [1.4 * sin(a), -1.1, 1.4 * cos(a)],
      [1.5 * sin(a + 0.3), -2, 1.5 * cos(a + 0.3)],
      [1.2 * sin(a + 0.8), -2.8 - 0.3 * sin(i), 1.2 * cos(a + 0.8)],
    )
  })
  const hole = oval(p, 0x2c1d16, 0, -0.02, 0, 3, 0.06, 2.8)
  hole.receiveShadow = true
  const crew = range(5, (i) => tractor(p, [1, 2, 4, 3, 5][i]))
  const dust = motes(p, 0xd9a878, 0.5, 260, (i, t) => {
    const a = (i * tau) / 5 - t * 0.62 - 0.2 - 0.5 * ((t * 0.7 + i * 0.137) % 1)
    const age = (t * 0.7 + i * 0.137) % 1
    return [(7.4 + sin(i) * 0.6) * cos(a), 0.2 + age * 0.8, (7.4 + cos(i * 3) * 0.6) * sin(a)]
  })
  return (cam, u, t) => {
    dust(-t)
    crew.forEach(({ machine, drive }, i) => {
      const a = (i * tau) / 5 + t * 0.62
      machine.position.set(7.4 * cos(a), 0, 7.4 * sin(a))
      machine.rotation.y = -a - PI / 2
      drive(7.4 * t * 0.62, t)
    })
    home.position.y = 3.1 + 1.6 * E(u) + 0.12 * sin(t * 1.8)
    home.rotation.y = -0.4 + 0.5 * u
    home.rotation.z = 0.04 * sin(t * 1.1)
    roots.forEach((r, i) => (r.rotation.y = 0.06 * sin(t * 2 + i)))
    orbit(cam, [0, 3.1, 0], 16 - 2 * u, 1.1 + 2.1 * u, 0.09 - 0.17 * u, 45, -0.04)
    whip(cam, u, 4.07, { leave: 0.9 })
  }
}

// The last day of term, in a meadow. The desks jump for joy.
function lesson(env) {
  const p = env.set('clear', 'grass', 18)
  mood(env, 'sunny')
  const desks = []
  for (let row = 0; row < 7; row++) for (let i = -3; i <= 3; i++) desks.push(schoolDesk(p, i * 2.3, 1.5 - row * 2.2))
  desks.forEach((d) => (d.rotation.y = PI))
  const board = node(p, 0, 0, 4.6)
  const chalk = bitmap(1024, 512, (g, w, h) => {
    g.fillStyle = '#274a3e'
    g.fillRect(0, 0, w, h)
    g.strokeStyle = 'rgba(240,240,225,0.85)'
    g.fillStyle = 'rgba(240,240,225,0.85)'
    g.lineWidth = 9
    g.font = '600 124px Rubik'
    g.textAlign = 'center'
    g.fillText('SOMMARLOV!', w / 2, 190)
    g.fillStyle = g.strokeStyle = '#ffd94a'
    g.beginPath()
    g.arc(w / 2, 350, 62, 0, tau)
    g.stroke()
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12
      g.beginPath()
      g.moveTo(w / 2 + 78 * cos(a), 350 + 78 * sin(a))
      g.lineTo(w / 2 + 108 * cos(a), 350 + 108 * sin(a))
      g.stroke()
    }
    g.beginPath()
    g.arc(w / 2, 356, 32, 0.3, PI - 0.3)
    g.stroke()
    for (const s of [-1, 1]) {
      g.beginPath()
      g.arc(w / 2 + s * 20, 334, 6, 0, tau)
      g.fill()
    }
  })
  slab(board, oak, 0, 1.6, 0, 4.3, 2.1, 0.09)
  const face = form(board, new T.PlaneGeometry(4.1, 1.9), finish(0xffffff, 0.86, 0, { map: chalk }), 0, 1.6, -0.06)
  face.rotation.y = PI
  for (const s of [-1, 1]) rod(board, oak, 0.05, [s * 1.9, 0, 0.1], [s * 1.8, 2.6, 0])
  notebook(p, 0.05, 0.79, 1.45)
  rainbow(p, -14, -4, -180, 80)
  const guests = flutter(p, [0.3, 1.6, -1.5], 2.2, 14, 1.6)
  const pages = range(34, () => slab(p, cream, 0, 0, 0, 0.21, 0.002, 0.29))
  for (let i = -3; i <= 3; i++) birch(p, i * 7 + 2, -20 - 4 * cos(i * 5), 8 + sin(i))
  const exit = door(p, 5.2, 0, -10, { paint: 0, gain: 3 })
  const sky = cumulus(p, -6, 5, -22, 2.4, 4)
  return (cam, u, t) => {
    sky.position.x = -6 + 3 * u
    exit.open(E(u, 0.5, 0.9))
    desks.forEach((d, i) => {
      const k = E(u, 0.2 + 0.013 * (48 - i), 0.62 + 0.013 * (48 - i))
      d.position.y = k * 0.8 * Math.abs(sin(t * 4.63 + i * 0.7))
      d.rotation.z = 0.12 * k * sin(i * 3)
      d.rotation.x = 0.12 * k * cos(i * 5)
    })
    pages.forEach((m, i) => {
      const k = Math.max(0, u - 0.2 - 0.007 * i)
      m.position.set(0.05 + 9 * k * sin(i * 2.4 + t * 0.3), 0.8 + 7 * k, 1.45 - 10 * k * Math.abs(cos(i)))
      m.rotation.set(t * 2 + i, i, t * 1.4)
      m.visible = k > 0
    })
    guests(t)
    if (u < 0.3) shot(cam, [-0.9 + u, 1.5, 0.1], [0.4, 1.5, 4.5], 47, 0.03)
    else {
      const k = E(u, 0.3, 1)
      shot(cam, [0.5 - 1.2 * k, 1.35 + 1.9 * k, 3.1 + 1.1 * k], [0.1, 1.1, -6], 42, -0.03 * k, 3.4 + 9 * k)
    }
  }
}

// A meadow of doors. Each opens to a different time of day.
function doors(env) {
  const p = env.set('clear', 'grass', 18)
  mood(env, 'candy', 0.007)
  const lights = [0xffd98a, 0xff9ab8, 0x8ad8ff, 0xb6ffb0, 0xff8a5c, 0xd0a8ff, 0xfff4da]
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
  const last = door(p, 0, 0, -26, { paint: 0, beyond: 0xfff0d0, gain: 4, lamp: 30 })
  const far = range(46, (i) => {
    const d = node(p, (i % 2 ? 1 : -1) * (5 + ((i * 7.3) % 29)), 0, -18 - 1.3 * i)
    slab(d, finish([0xf7b92e, 0xff7f9e, 0x3fa9e0, 0x58bf72][i % 4], 0.5), 0, 1.06, 0, 1, 2.1, 0.08)
    slab(d, cream, 0, 1.12, -0.03, 1.22, 2.34, 0.06)
    d.rotation.y = sin(i * 5) * 0.8
    return d
  })
  rainbow(p, 0, -4, -190, 60)
  const guests = flutter(p, [0, 1.6, -4], 3, 18, 1.5)
  return (cam, u, t) => {
    row.forEach((d, i) => d.open(E(u, 0.05 + 0.07 * i, 0.3 + 0.07 * i)))
    last.open(E(u, 0.55, 1))
    far.forEach((d, i) => (d.position.y = -2.3 * (1 - E(u, 0.1 + 0.012 * i, 0.4 + 0.012 * i))))
    guests(t)
    // One take down the row; the lens tightens so the last door never gets smaller.
    vertigo(cam, [0, 1.35, -26], [0.02 * sin(t), 0.012, 1], 33, 17, 6.2, E(u, -0.1, 1.1), 0.02 * sin(t * 0.6))
  }
}

// A datacenter that has come loose and rests on weather.
function afloat(env) {
  const p = env.set('clear', 'field', 60)
  mood(env, 'sunny', 0.0034)
  rainbow(p, 0, -4, -200, 95)
  const site = node(p, 0, 16, -58)
  const mill = hall(site, 0, 0)
  mill.scale.setScalar(0.72)
  for (let i = 0; i < 17; i++)
    cumulus(site, (i - 8) * 3.8, -1.4 + sin(i * 2.4), 6 * cos(i * 1.9) + 2, 3.2 + sin(i * 7), i + 2, 24)
  const cords = range(9, (i) => {
    const x = (i - 4) * 6.2
    return tube(
      p,
      black,
      0.07,
      [x, 15, -52],
      [x * 0.8, 7, -44],
      [x * 0.5 + 1, 2, -36],
      [x * 0.3, 0.2, -32],
      [x * 0.24, 0.05, -20],
    )
  })
  const herd = range(7, (i) => {
    const c = node(p, -8 + i * 2.9, 0, -12 - 3 * sin(i * 4))
    const milk = surfaceMat(0xebdec7, 'hide', 2, 0.99, 0.002)
    const body = node(c, 0, 1.06, 0)
    oval(body, milk, 0, 0, 0, 1.05, 0.5, 0.45)
    oval(body, black, 0.3, 0.12, 0.2, 0.36, 0.32, 0.3)
    oval(body, black, -0.6, 0.1, -0.1, 0.3, 0.32, 0.36)
    for (const a of [-1, 1]) for (const s of [-1, 1]) drum(body, milk, a * 0.68, -0.62, s * 0.24, 0.075, 0.9)
    const head = node(body, 1.14, 0.3, 0)
    oval(head, milk, 0.12, 0, 0, 0.31, 0.2, 0.18)
    oval(head, 0xcc8d80, 0.38, -0.05, 0, 0.11, 0.13, 0.15)
    for (const s of [-1, 1]) oval(head, black, -0.04, 0.12, s * 0.24, 0.05, 0.05, 0.13)
    c.rotation.y = 0.6 * sin(i * 3) + (i % 2 ? PI : 0)
    return { c, head }
  })
  // Rows of status lights down the long wall, so the building looks awake.
  const status = range(4, (k) =>
    instances(
      mill,
      new T.BoxGeometry(0.5, 0.2, 0.1),
      lit([0x7fe9ff, 0xffb27a, 0xff9fc4, 0xc9b8ff][k], 3),
      90,
      (o, i) => {
        const j = i * 4 + k
        o.position.set((j % 60) * 1.2 - 35.4, 2.2 + Math.floor(j / 60) * 2.2, 16.12)
      },
    ),
  )
  const beacon = range(5, (i) => oval(site, lit(0xff4116, 5), (i - 2) * 12, 12, 11.6, 0.24))
  return (cam, u, t, beat) => {
    site.position.y = 15 + 5 * E(u) + 0.5 * sin(t * 0.9)
    site.rotation.z = 0.018 * sin(t * 0.7)
    status.forEach((s, k) => (s.visible = sin(t * 4.1 + k * 1.9) > -0.6))
    cords.forEach((c, i) => (c.rotation.z = 0.006 * sin(t + i)))
    herd.forEach(({ c, head }, i) => {
      head.rotation.z = -0.3 + 1.05 * E(u, 0.25 + 0.03 * i, 0.5 + 0.03 * i)
      c.position.y = 1.4 * E(u, 0.6 + 0.04 * i, 1.1)
    })
    beacon.forEach((b) => (b.visible = ((beat % 2) + 2) % 2 < 1))
    crane(cam, 1.1 + 2 * u, 1.5, [0, 0, -2], 1, 50)
    glide(cam, [[-9, 1.2, 3], [-2, 5, -30], 48, 0.06], [[5, 2.6, 6], [0, 15, -50], 50, -0.04], E(u, 0, 1))
  }
}

// Midsummer, every year, with more chairs, more flowers and more flags.
function tape(env) {
  const p = env.set('clear', 'grass', 22)
  mood(env, 'sunny')
  const pole = node(p, -0.2, 0, -1)
  const leaves = surfaceMat(0x4e6b2c, 'leaf', 2, 0.95, 0.01)
  drum(pole, leaves, 0, 2.6, 0, 0.085, 5.2)
  drum(pole, leaves, 0, 4, 0, 0.07, 2.7, 'x')
  const wreaths = [-1, 1].map((s) => {
    const w = node(pole, s * 1.14, 3.4, 0)
    hoop(w, leaves, 0, 0, 0, 0.42, 0.075)
    rod(w, cream, 0.008, [0, 0.42, 0], [0, 0.6, 0])
    for (let i = 0; i < 18; i++) {
      const a = (tau * i) / 18
      oval(w, [cream, 0xe86a7e, 0xf6c453, 0x6a8fd0][i % 4], 0.42 * cos(a), 0.42 * sin(a), 0.07, 0.045, 0.045, 0.02)
    }
    return w
  })
  const ribbons = range(8, (i) => {
    const a = (tau * i) / 8
    return tube(
      pole,
      [0x2a5fa8, 0xf2c53a][i % 2],
      0.012,
      [0.08 * sin(a), 4.9, 0.08 * cos(a)],
      [0.7 * sin(a + 0.3), 3.4, 0.7 * cos(a + 0.3)],
      [1.5 * sin(a + 0.5), 1.8, 1.5 * cos(a + 0.5)],
      [2.1 * sin(a + 0.5), 0.5, 2.1 * cos(a + 0.5)],
    )
  })
  const seats = ring(14, 3, (x, z, a) => {
    const c = chair(p, x - 0.2, 0, z - 1, 0xf0e7d8)
    c.rotation.y = a + PI
    return c
  })
  const years = range(5, (k) => {
    const g = node(p)
    for (let i = 0; i < 5; i++)
      sunflower(
        g,
        (i % 2 ? 1 : -1) * (3.4 + 0.9 * i * 0.6 + k * 0.5),
        -3 - ((i * 1.7 + k) % 4),
        1.5 + 0.3 * ((i + k) % 3),
        0.36,
      )
    if (k > 0) bunting(g, [-5.5, 2 + 0.5 * k, -3 - 0.4 * k], [5, 2 + 0.5 * k, -3 - 0.4 * k], 22, 0.5, 0.3)
    return g
  })
  const bow = rainbow(p, 0, -4, -180, 70)
  const paper = confetti(p, [0, 2.4, 1], [9, 5, 5], 260)
  birch(p, 6.5, -6)
  return (cam, u, t) => {
    const era = Math.floor(5 * u)
    years.forEach((g, i) => (g.visible = era >= i))
    bow.visible = era > 1
    paper(t, era > 2 ? 1 : 0)
    seats.forEach((c, i) => {
      c.visible = (i * 5) % 14 < 4 + era * 3
      c.position.y = 0.3 * Math.max(0, sin(t * 5 + i * 1.7))
    })
    pole.rotation.y = t * 0.9
    pole.rotation.z = 0.04 * sin(t * 2)
    ribbons.forEach((r, i) => (r.visible = i < 4 + era))
    wreaths.forEach((w, i) => (w.rotation.z = 0.14 * sin(t * 2 + i)))
    shot(
      cam,
      [0.33 * sin(t), 1.44 + 0.08 * cos(t * 5), 8.6 + u],
      [0.11 * sin(t * 3), 2.05 + 0.084 * cos(t * 9), 0],
      43 + 0.76 * cos(t * 3),
      0.038 * sin(t * 2),
    )
  }
}

// The refinery has a birthday.
function cake(env) {
  const p = env.set('blue', 'field', 30)
  mood(env, 'dusk', 0.006)
  const base = node(p, 0, 0, -8)
  const icing = finish(0xf8dfe2, 0.42),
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
    oval(flame, lit(0xff9a3c, 5), 0, 0.5, 0, 0.2, 0.58, 0.2)
    oval(flame, lit(0xfff0b8, 6), 0, 0.32, 0, 0.1, 0.28, 0.1)
    const halo = mist(flame, 0xff8a3a, 0, 0.5, 0, 3, 3.6, 0.5)
    halo.material.blending = T.AdditiveBlending
    return { flame, i }
  })
  const lamp = light(p, 0xff9c50, 300, 0, 15, -4)
  light(p, 0xffa0c0, 120, 0, 5, 8)
  const yard = node(p, 0, 0, -60)
  refinery(yard)
  return (cam, u, t) => {
    stacks.forEach(({ flame, i }) => {
      flame.scale.y = 1 + 0.14 * sin(t * 11 + i * 2)
      flame.rotation.z = 0.12 * sin(t * 6 + i)
    })
    lamp.intensity = 300 * (1 + 0.1 * sin(t * 14))
    shot(cam, [8 - 9 * u, 4.5 + 6 * u, 21 - 4 * u], [0, 8.4 + 1.4 * u, -8], 42, 0.05 - 0.1 * u)
  }
}

// Bales roll uphill and off the edge of the field.
function bales(env) {
  const p = env.set('amber', 'grass', 24)
  mood(env, 'peach')
  rainbow(p, -30, -4, -190, 80)
  const straw = surfaceMat(0xe4b76a, 'straw', 3)
  const make = (x, z, r) => {
    const hub = node(p, x, r, z)
    hub.scale.setScalar(r)
    const body = drum(hub, straw, 0, 0, 0, 1, 1.5, 'z')
    for (let j = 0; j < 22; j++) hoop(hub, 0xb07733, 0, 0, 0.752, (j + 1) * 0.044, 0.008)
    for (let i = 0; i < 70; i++) {
      const a = i * 11.13,
        q = 0.97 * (i / 70) ** 0.5
      rod(hub, 0xf4ca6b, 0.007, [q * sin(a), q * cos(a), 0.76], [q * sin(a + 0.15), q * cos(a + 0.15), 0.762])
    }
    return { hub, body, r, x, z }
  }
  const herd = range(11, (i) => make(0, 1 - 3 * i, 0.86 + 0.16 * sin(i * 4)))
  const m = moon(p, 10, 22, -210, 34, 0xffb98e, 1)
  const scare = node(p, -5.4, 0, -3)
  const ramp = (x) => (x > 0 ? 0.1 * x * x : 0)
  rod(scare, oak, 0.05, [0, 0, 0], [0, 2.1, 0])
  const exit = door(p, -7, 0, -9, { paint: 4, gain: 3 })
  return (cam, u) => {
    herd.forEach(({ hub, r, z }, i) => {
      const x = -9 - 1.5 * i + 17 * u + 1.4 * sin(i * 2) + 4 * E(u, 0.3, 1)
      hub.position.set(x, r + ramp(x + 2) * 0.9, z)
      hub.rotation.z = -x / r
    })
    m.root.position.y = 20 + 8 * u
    exit.open(E(u, 0.2, 0.6))
    shot(cam, [-3.4 + 2.2 * u, 0.5 + 0.8 * u, 9.2], [-0.6 + 2 * u, 1.9 + 2.3 * u, -4], 45, -0.1 + 0.07 * u)
  }
}

// The dance floor on the longest evening of the year. The chairs waltz.
function ballroom(env) {
  const p = env.set('morning', 'field', 16)
  mood(env, 'party')
  env.key.intensity = 1.5
  const paper = confetti(p, [0, 3, -0.4], [12, 7, 10], 420)
  env.noDOF = true
  const floor = slab(p, surfaceMat(0x8c542d, 'oak', 3, 0.6, 0.001), 0, 0.02, 0, 13, 0.14, 11)
  for (const z of [-4.6, 4]) bunting(p, [-6.5, 2.9, z], [6.5, 2.9, z], 26, 0.5, 0.36)
  floor.receiveShadow = true
  const globe = node(p, 0, 3.7, -0.4)
  const glassy = finish(0xffffff, 0.06, 0.95)
  const facets = instances(globe, new T.BoxGeometry(0.082, 0.082, 0.02), glassy, 620, (o, i) => {
    const y = 1 - (2 * (i + 0.5)) / 620,
      r = Math.sqrt(1 - y * y),
      a = i * 2.39996
    o.position.set(0.62 * r * cos(a), 0.62 * y, 0.62 * r * sin(a))
    o.lookAt(0, 0, 0)
    return new T.Color().setHSL(0.78 + 0.22 * sin(i), 0.35, 0.8)
  })
  facets.castShadow = false
  oval(globe, 0x8d86a8, 0, 0, 0, 0.605)
  rod(p, iron, 0.012, [0, 4.3, -0.4], [0, 5.2, -0.4])
  // reflections that crawl over the boards
  const dots = instances(p, new T.CircleGeometry(0.1, 16).rotateX(-PI / 2), lit(0xffe2f0, 0.9), 150, (o) =>
    o.position.set(0, 0, 0),
  )
  dots.castShadow = false
  dots.frustumCulled = false
  dots.material.transparent = true
  dots.material.opacity = 0.5
  dots.material.depthWrite = false
  const strings = range(5, (i) => {
    const wire = range(17, (j) => [j * 0.847 - 6.731, 4.1 - 0.862 * sin((j * PI) / 16), 2.2 * (i - 2)])
    tube(p, iron, 0.011, ...wire)
    return wire.map((q, j) =>
      oval(p, lit([0xffbc53, 0xff8fb0, 0x9fd0ff][(i + j) % 3], 5), q[0], q[1] - 0.06, q[2], 0.055),
    )
  })
  const couples = range(6, (i) => {
    const pair = node(p)
    const a = chair(pair, 0, 0, 0.36, [0xfff4e0, 0xff8fae, 0x5fbdf0][i % 3]),
      b = chair(pair, 0, 0, -0.36, [0xffb52e, 0x6fd08a, 0xff7a6a][i % 3])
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
  const key = light(p, 0xffa66a, 14, 0, 3, 2.4)
  const rim = light(p, 0x9a7bff, 20, -2, 2.6, -4)
  const o = new T.Object3D()
  return (cam, u, t, beat) => {
    const waltz = beat * (tau / 6)
    globe.rotation.y = t * 0.5
    paper(t)
    couples.forEach(({ pair, a, b }, i) => {
      const around = (i * tau) / 6 + waltz * 0.42
      const r = 2.9 + 0.3 * sin(waltz + i)
      pair.position.set(
        r * 1.25 * sin(around),
        0.09 + 0.16 * Math.abs(sin(waltz * 3 + i)) + 0.9 * E(u, 0.55, 1) * (0.5 + (i % 3) * 0.4),
        r * cos(around) - 0.4,
      )
      pair.rotation.y = waltz * 2 + i
      a.rotation.x = 0.14 * sin(waltz * 3)
      b.rotation.x = -0.14 * sin(waltz * 3 + 1)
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
    key.intensity = 12 + 4 * cos(PI * beat)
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

// Every television in Tjusterby is showing the same good weather.
function broadcast(env) {
  const p = env.set('clear', 'grass', 16)
  mood(env, 'sunny')
  const sets = range(15, (i) => {
    const tv = television(p, 3.4 * sin(i * 2.4) + (i % 2 ? 1 : -1), 0.15, -1 - i * 1.3, 0.9 + 0.4 * ((i * 0.37) % 1))
    tv.root.rotation.y = -0.2 * sin(i * 2.4)
    return tv
  })
  for (let i = 0; i < 14; i++)
    mushroom(p, 4 * sin(i * 3.1), 1 - i * 0.9, 0.24 + 0.3 * ((i * 0.618) % 1), i % 3 ? 0xff5a4a : 0xffb03a)
  const guests = flutter(p, [0, 1.3, 1], 2, 10, 1.4)
  return (cam, u, t) => {
    sets.forEach((s, i) => s.play(t + i * 0.34))
    guests(t)
    shot(cam, [0.7 - 1.2 * u, 1.35, 5.2 - 1.2 * u], [0, 0.75, -2], 40, 0.02)
  }
}

const fields = { orbit: orbiting, lesson, doors, cumulus: afloat, tape, cake, bales, ballroom, broadcast }
export const field = (env, id) => fields[id]?.(env)
