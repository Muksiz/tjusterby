// Interiors. The furniture is having a better summer than anyone.
import { zoning } from '../art/municipality.js'
import { sauna } from '../art/shore.js'
import { kitchen } from '../art/country.js'
import { auto } from '../art/transport.js'
import { player } from '../art/players.js'
import { radio, pot, mug, cottage } from '../art/town.js'
import { vapor, birch } from '../art/weather.js'
import { letter, supper, glassware, cutlery, candle, throne, stamp, seal } from '../art/table.js'
import {
  mood,
  door,
  bounce,
  tiles,
  still,
  cumulus,
  rainbow,
  confetti,
  bunting,
  partyHat,
  flutter,
} from '../art/dream.js'
import { vertigo, glide, breathe, rack } from '../art/lens.js'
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
  steel,
  oak,
  brass,
  plaster,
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
  shot,
  E,
  range,
  instances,
  surfaceMat,
  mix,
} from '../art/workshop.js'

// ---- the council's table

function boardroom(env, panel = true) {
  const p = env.set('room', 'inside')
  mood(env, 'sunny', 0.004)
  const wood = surfaceMat(0xc98d55, 'oak', 2, 0.24, 0.0014)
  slab(p, wood, 0, -0.089, 0, 6, 0.178, 1.58, 0.018)
  if (panel) {
    slab(p, 0xffd15c, 0, 1.45, -2.36, 9, 5, 0.24)
    for (let j = -9; j <= 9; j++) slab(p, cream, j * 0.461, -0.2, -2.204, 0.36, 1.4, 0.05)
  }
  const key = light(p, 0xffe9c4, 11, -0.81, 1.43, 0.57)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.bias = -0.0002
  key.shadow.normalBias = 0.001
  light(p, 0xfff0d4, 7, 1.6, 1.9, 1.6)
  light(p, 0xd6ecff, 4, 1.86, 1.174, -1.62)
  return { p, key }
}

// Two envelopes slide up to each other by themselves. One of them opens.
function letters(env) {
  const { p } = boardroom(env)
  const a = letter(p),
    b = letter(p, 0xff9ac0)
  const flames = [candle(p, 0.84, -0.46), candle(p, -0.75, -0.53)]
  const dust = motes(p, 0xffdda8, 0.004, 160, (i, t) => [
    0.21 + 0.17 * sin(i * 7 + t),
    0.02 + ((t * 0.21 + i * 0.0618) % 0.34),
    -0.06 + 0.1 * cos(i * 3),
  ])
  return (cam, u, t) => {
    const come = E(u, 0, 0.52)
    const k = E(u, 0.5, 0.95)
    a.root.position.set(-1.1 + 1.02 * come, 0.002, 0.02)
    a.root.rotation.y = 0.21 - 0.16 * come
    b.root.position.set(1.18 - 0.92 * come, 0.002, -0.012)
    b.root.rotation.y = -0.24 + 0.2 * come
    b.open(k)
    a.open(0)
    flames.forEach((f) => f.burn(t))
    dust(k ? t : 0)
    glide(
      cam,
      [[-0.72, 0.13, 0.49], [-0.42, 0.01, 0], 33, -0.03],
      [[0.12, 0.24, 0.43], [0.17, 0.02, -0.02], 30, 0.04],
      E(u, 0, 0.8),
    )
  }
}

// The dinner is served. The chair behind it bounces in its seat.
function lobster(env) {
  const { p } = boardroom(env)
  const plate = supper(p)
  plate.dish.position.set(0, 0.001, -0.3)
  cutlery(p, 0, -0.3)
  const flames = [-1, 1].map((s) => candle(p, s * 0.44, -0.46))
  for (const s of [-1, 1]) glassware(p, s * 0.27, -0.52)
  const seat = throne(p, 0, -1.06)
  partyHat(seat, 0, 0.9, -0.25, 0.34, 1)
  partyHat(plate.dish, 0, 0.07, 0.06, 0.07, 2)
  const paper = confetti(p, [0, 0.5, -0.7], [2.2, 1.6, 1.2], 90, 0.4)
  return (cam, u, t, beat) => {
    paper(t)
    plate.stir(t)
    flames.forEach((f) => f.burn(t))
    seat.position.y = bounce(beat * 2, 0.05)
    seat.rotation.z = 0.06 * sin(PI * 2 * beat)
    const lift = E(u, 0.2, 0.62)
    // Focus travels from the claws to the empty seat before the camera gets there.
    shot(
      cam,
      [0.1 - 0.16 * u, 0.23 + 0.21 * lift, 0.5 - 0.08 * u],
      [0, 0.06 + 0.26 * lift, -0.5],
      34,
      0,
      rack(0.82, 1.62, E(u, 0.34, 0.6)),
    )
  }
}

// The stamp falls by itself, again and again, and leaves a smile on every form.
function sealing(env) {
  const { p } = boardroom(env)
  const sheets = range(4, (i) => {
    const s = node(p, 0.32 * i, 0.001, 0)
    slab(s, surfaceMat(0xf1e8d4, 'paper', 1, 0.94, 0.0006), 0, 0, 0, 0.21, 0.0016, 0.297)
    for (let j = 0; j < 17; j++)
      slab(s, 0x8b8f9b, -0.012 * (j % 3), 0.0011, -0.118 + j * 0.0092, 0.15 - 0.024 * (j % 3), 0.0002, 0.0014)
    const mark = seal(s)
    mark.position.set(0.03, 0.0016, 0.094)
    return { s, mark }
  })
  const tool = stamp(p)
  const flames = [candle(p, -0.5, -0.4), candle(p, 1.3, -0.5)]
  const at = [0.13, 0.385, 0.64, 0.895]
  return (cam, u, t) => {
    flames.forEach((f) => f.burn(t))
    const step = u * 3.92 - 0.51
    const i = Math.max(0, Math.min(3, Math.round(step)))
    const hop = Math.min(1, Math.abs(step - i) * 2)
    const x = 0.32 * (hop ? Math.max(0, Math.min(3, step + 0.1 * sin(tau * step))) : i) + 0.03
    tool.position.set(x, 0.002 + 0.21 * E(hop, 0.08, 0.9), 0.094)
    tool.rotation.z = 0.2 * sin(tau * step) * hop
    sheets.forEach(({ mark }, j) => (mark.visible = u > at[j]))
    const jolt = 0.004 * at.reduce((s, a) => s + (u > a ? Math.exp(-(u - a) * 70) : 0), 0)
    shot(cam, [x - 0.22, 0.19 + jolt, 0.52], [x + 0.03, 0.045 + jolt, 0.05], 33, -0.06)
  }
}

// A garden party with a place for everybody. The bunting reaches the horizon.
function feast(env) {
  const ground = env.set('clear', 'grass', 18)
  mood(env, 'sunny')
  env.noDOF = true
  const p = node(ground, 0, 0.78, 0)
  const places = 18
  const cloth = surfaceMat(0xfff6ec, 'linen', 18, 0.9, 0.001)
  slab(p, cloth, 0, -0.04, -13, 1.7, 0.08, 34)
  for (const s of [-1, 1]) slab(p, 0xff8fa8, s * 0.86, -0.15, -13, 0.015, 0.26, 34)
  const dishes = range(8, (i) => {
    const d = supper(p)
    d.dish.position.set(i % 2 ? 0.5 : -0.5, 0.001, 0.5 - 1.5 * Math.floor(i / 2))
    d.dish.rotation.y = i % 2 ? -PI / 2 : PI / 2
    return d
  })
  const seats = []
  for (let i = 0; i < places; i++)
    for (const s of [-1, 1]) {
      const c = throne(p, s * 1.3, 0.5 - 1.5 * i, (-s * PI) / 2)
      partyHat(c, 0, 0.88, -0.25, 0.32, i + (s > 0 ? 2 : 0))
      seats.push(c)
      if (i > 3) drum(p, [0xffd34d, 0x6ec6f0, 0xff94ac][i % 3], s * 0.5, 0.008, 0.5 - 1.5 * i, 0.17, 0.012)
      if (i < 7) glassware(p, s * 0.28, 0.2 - 1.5 * i)
    }
  for (let i = 0; i < 9; i++) {
    const vase = node(p, 0, 0, 0.9 - 1.9 * i)
    drum(vase, 0x58b8e8, 0, 0.07, 0, 0.05, 0.14)
    for (let k = 0; k < 7; k++) {
      const a = k * 2.4
      rod(vase, 0x4f9a3c, 0.004, [0, 0.12, 0], [0.08 * sin(a), 0.26 + 0.02 * k, 0.08 * cos(a)])
      oval(vase, [0xffd23a, 0xff7f9e, cream][k % 3], 0.08 * sin(a), 0.27 + 0.02 * k, 0.08 * cos(a), 0.034)
    }
    bunting(p, [-2.6, 1.9, -0.5 - 3 * i], [2.6, 1.9, -0.5 - 3 * i], 16, 0.35, 0.24)
    for (const s of [-1, 1]) drum(p, oak, s * 2.6, 0.56, -0.5 - 3 * i, 0.04, 2.7)
  }
  rainbow(ground, 0, -4, -190, 92)
  const paper = confetti(p, [0, 1.3, -3], [5, 3.6, 10], 420)
  return (cam, u, t, beat) => {
    dishes.forEach((d, i) => d.stir(t + i))
    seats.forEach((c, i) => (c.position.y = bounce(beat + (i >> 1) * 0.14, 0.12)))
    paper(t)
    vertigo(cam, [0, 1.25, -3.4], [0.02 + 0.1 * sin(t * 0.5), 0.13, 1], 6.6, 3.6, 2.7, E(u, 0.05, 1))
  }
}

// The council votes yes. Confetti, and seven chairs spinning.
function chamber(env) {
  const { p } = boardroom(env)
  const seats = range(7, (i) => {
    const c = throne(p, (i - 3) * 0.8, -1.12 - 0.05 * Math.abs(i - 3))
    partyHat(c, 0, 0.9, -0.25, 0.32, i)
    return c
  })
  const mics = range(7, (i) => {
    const m = node(p, (i - 3) * 0.8, 0, -0.55)
    drum(m, iron, 0, 0.012, 0, 0.05, 0.024)
    tube(m, black, 0.005, [0, 0.02, 0], [0, 0.18, -0.01], [0, 0.26, -0.07], [0, 0.28, -0.14])
    oval(m, black, 0, 0.281, -0.16, 0.016, 0.016, 0.026)
    return hoop(m, lit(0x5dff8a, 3), 0, 0.28, -0.135, 0.016, 0.004)
  })
  for (let i = -3; i <= 3; i++) {
    const name = slab(p, cream, i * 0.8, 0.04, -0.36, 0.2, 0.07, 0.008)
    name.rotation.x = -0.35
    if (i % 2) glassware(p, i * 0.8 + 0.2, -0.5)
  }
  for (let i = -2; i <= 2; i++) {
    slab(p, lit(0x8fd6ff, 1), i * 1.54, 1.3, -2.13, 1.1, 1.3, 0.031)
    slab(p, cream, i * 1.54, 1.3, -2.1, 0.048, 1.3, 0.057)
    slab(p, cream, i * 1.54, 1.3, -2.1, 1.1, 0.048, 0.057)
  }
  bunting(p, [-3.2, 1.5, -1.8], [0, 1.5, -1.8], 12, 0.25, 0.2)
  bunting(p, [0, 1.5, -1.8], [3.2, 1.5, -1.8], 12, 0.25, 0.2)
  const paper = confetti(p, [0, 1, -0.6], [7, 2.2, 2.6], 520, 0.6)
  return (cam, u, t, beat) => {
    paper(t * 1.6)
    mics.forEach((m, i) => (m.visible = u > 0.04 + 0.05 * i))
    seats.forEach((s, i) => {
      s.rotation.y = tau * E(u, 0.12 + 0.06 * i, 0.5 + 0.06 * i)
      s.position.y = bounce(beat + i * 0.14, 0.07)
    })
    glide(
      cam,
      [[2.9, 0.5, 0.9], [1, 0.3, -0.8], 42, 0.05],
      [[-2.1, 0.74, 1.15], [-0.6, 0.34, -0.8], 40, -0.05],
      E(u, -0.1, 1.1),
      rack(2.4, 1.9, u),
    )
  }
}

// The model town on a fine day. Its rainbow is a forearm wide.
function maquette(env) {
  const { p } = boardroom(env, false)
  mood(env, 'sunny', 0.02)
  zoning(p)
  const tiny = auto(p, 1).car
  tiny.scale.setScalar(0.024)
  rainbow(p, 0.2, -0.02, -0.66, 0.62, 0.8)
  const sky = range(7, (i) => cumulus(p, (i - 3) * 0.3, 0.27 + 0.05 * sin(i * 3), -0.36 - 0.04 * (i % 3), 0.035, i + 5))
  light(p, 0xfff0cc, 1.6, 0.3, 0.8, 0.5)
  const lamps = range(24, (i) => oval(p, lit(0xffc36a, 5), (i - 11.5) * 0.077, 0.021, i % 2 ? 0.072 : -0.072, 0.0024))
  const exit = door(p, 0.83, 0.008, 0, { paint: 0, gain: 4, lamp: 0.05 })
  exit.root.rotation.y = -PI / 2
  exit.root.scale.setScalar(0.033)
  return (cam, u) => {
    const x = -0.6 + 1.2 * E(u, -0.2, 1.1)
    tiny.position.set(x, 0.01 + 0.006 * Math.abs(sin(u * 22)), 0.017)
    sky.forEach((c, i) => (c.position.x = (i - 3) * 0.3 + 0.1 * u))
    lamps.forEach((l, i) => (l.visible = (i - 11.5) * 0.077 < x + 0.1))
    exit.open(E(u, 0.3, 0.8))
    glide(
      cam,
      [[x - 0.17, 0.03, 0.05], [x + 0.2, 0.034, 0.005], 44, 0.04],
      [[x - 0.5, 0.36, 0.52], [x + 0.06, 0.05, -0.06], 38, 0],
      E(u, 0.36, 1),
      0.24 + 0.5 * E(u, 0.36, 1),
    )
  }
}

function clip(env) {
  const { p } = boardroom(env)
  const c = node(p)
  tube(
    c,
    steel,
    0.00069,
    [0.003, 0, -0.012],
    [0.003, 0, 0.011],
    [0, 0, 0.015],
    [-0.004, 0, 0.011],
    [-0.004, 0, -0.014],
    [0, 0, -0.019],
    [0.006, 0, -0.015],
    [0.006, 0, 0.012],
    [0, 0, 0.018],
    [-0.007, 0, 0.013],
    [-0.007, 0, -0.008],
  )
  c.position.y = 0.0012
  c.rotation.y = -0.44
  return (cam, u) => shot(cam, [0.021 - 0.021 * u, 0.137 - 0.121 * u, 0.052 * (1 - u)], [0, 0, 0], 25, 0.44 * u)
}

function kettle(env) {
  const p = env.set('morning', 'field')
  slab(p, plaster, -2.253, 1.45, -1.117, 5, 3, 0.18)
  slab(p, plaster, 3.711, 1.45, -1.117, 4, 3, 0.18)
  slab(p, oak, 0, 0.012, 0.984, 6, 0.067, 4)
  const exit = node(p, 1.632, 0, -1.039)
  slab(exit, oak, -0.656, 1.31, 0, 1.31, 2.64, 0.061)
  exit.rotation.y = 1.5
  slab(p, oak, 0, 0.797, 0, 3, 0.083, 1.486, 0.019)
  kitchen(p)
  for (let j = 0; j < 6; j++) birch(p, 5 * j - 7, -39, 8 + sin(j))
  const cup = mug(p, 0.127, 0.853, 0.388)
  vapor(env, [0.127, 0.954, 0.388], 0.413, cream, 0.23)
  radio(p, -0.408, 0.84, -0.015)
  pot(p, 0.488, 0.844, 0.017)
  const led = oval(p, lit(0xe92c0c, 4), 0.462, 0.916, 0.152, 0.013)
  const guests = flutter(p, [0.3, 1.15, 0.1], 0.5, 6, 0.8)
  return (cam, u, t) => {
    guests(t)
    led.visible = u < 0.718
    // The cup lifts a hand's width off its saucer.
    cup.position.y = 0.853 + 0.06 * E(u, 0.3, 0.9) + 0.004 * sin(t * 2)
    shot(cam, [-0.331 + 0.692 * u, 1.177, 1.984 - 0.821 * u], [0.232 + 0.174 * u, 1.118 - 0.169 * u, 0.135], 42)
  }
}

// ---- an endless swimming bath with nobody in the way

function poolrooms(env) {
  const p = env.set('room', 'inside')
  mood(env, 'bath', 0.034)
  env.noDOF = true
  const wall = 0x9fd8c8
  for (const s of [-1, 1]) {
    tiles(p, wall, s * 4.5, 1.6, -22, 70, 5.2, 'x')
    for (let i = 0; i < 9; i++) {
      const z = 4 - i * 6
      const post = node(p, s * 2.35, 0, z)
      tiles(post, wall, 0, 1.6, 0.35, 0.7, 5.2)
      tiles(post, wall, 0, 1.6, -0.35, 0.7, 5.2)
      tiles(post, wall, 0.35, 1.6, 0, 0.7, 5.2, 'x')
      tiles(post, wall, -0.35, 1.6, 0, 0.7, 5.2, 'x')
      if (s > 0) {
        // half a ring: the water completes it
        const arch = form(p, new T.TorusGeometry(2.35, 0.22, 16, 56, PI), finish(0xeaf6ee, 0.2), 0, 1.9, z)
        arch.scale.y = 0.8
      }
      slab(p, lit(0xfff8e4, 1.3), s * 3.4, 4.12, z - 3, 0.9, 0.04, 1.9)
      if (i < 5) light(p, 0xfff0cf, 2.6, s * 3.2, 3.5, z - 3)
    }
  }
  tiles(p, wall, 0, 4.15, -22, 9, 70, 'y')
  tiles(p, 0x8fd6cf, 0, -1.1, -22, 9, 70, 'y')
  still(p, 0, 0, -22, 9, 70)
  // steps that go down into the water and steps that come out of the wall
  for (let i = 0; i < 8; i++) slab(p, finish(0xe6f4ec, 0.2), -3.6, 1.3 - i * 0.2, -7 - i * 0.34, 1.6, 0.2, 0.36)
  const exit = door(p, 0, 0.02, -27, { paint: 0, beyond: 0xffe9b8, gain: 3, lamp: 8 })
  const ripples = range(5, () => {
    const r = hoop(
      p,
      finish(0xffffff, 0.2, 0.1, { transparent: true, opacity: 0.4, depthWrite: false }),
      0,
      0.012,
      0,
      1,
      0.008,
      'y',
    )
    r.castShadow = false
    return r
  })
  const caustic = range(26, (i) => {
    const s = i % 2 ? 1 : -1
    const c = slab(p, lit(0xffffff, 1.15), s * 4.47, 0.5 + (i % 7) * 0.24, 3 - i * 1.5, 0.004, 0.014, 1.1)
    c.material.transparent = true
    return c
  })
  return (cam, u, t) => {
    ripples.forEach((r, i) => {
      const a = (t * 0.42 + i / 5) % 1
      // drops from the ceiling, each landing somewhere new
      r.position.x = 1.5 * sin(i * 2.4)
      r.position.z = -2.5 - 1.9 * i
      r.scale.set(0.24 + 2 * a, 0.24 + 2 * a, 1)
      r.material.opacity = 0.42 * (1 - a) ** 2
    })
    caustic.forEach((c, i) => {
      c.material.opacity = 0.16 + 0.16 * sin(t * 1.7 + i * 2.1)
      c.rotation.x = 0.3 * sin(t * 0.9 + i)
    })
    exit.open(E(u, 0.35, 0.95))
    glide(
      cam,
      [[0.8, 0.42, 3.4], [0, 1.1, -14], 48, 0.03],
      [[-0.2, 1.25, -0.8], [0, 1.2, -20], 34, -0.02],
      E(u, -0.15, 1.1),
    )
    breathe(cam, t, 1.6)
  }
}

// ---- the sauna, with a view

function steamroom(env) {
  const p = env.set('clear', 'none')
  mood(env, 'sunny', 0.004)
  light(p, 0xffd9a0, 9, 0, 2.4, 2.4)
  sauna(node(p))
  // `sauna` boards up the back; the scene starts with that wall a room away and lets it drift
  for (const s of [-1, 1]) {
    slab(p, oak, s * 2.08, 1.61, 1, 0.167, 3.22, 5)
    light(p, 0xff8c32, 5, s * 1.73, 1.751, -0.307)
  }
  slab(p, oak, 0, 0.618, 0, 5, 0.226, 0.779)
  slab(p, oak, 0, 0.172, 0.51, 5, 0.204, 1.74)
  slab(p, oak, 0, -0.06, 1.6, 5, 0.12, 4)
  slab(p, oak, 0, 3.2, 1, 4.4, 0.16, 5)
  const bottles = range(4, (i) => {
    const b = node(p, (i - 1.5) * 0.81, 0.775, 0.1)
    drum(b, 0x563119, 0, 0.065, 0, 0.031, 0.13)
    form(b, new T.CylinderGeometry(0.012, 0.031, 0.05, 32), finish(0x563119, 0.2), 0, 0.155, 0)
    drum(b, 0x563119, 0, 0.2, 0, 0.012, 0.05)
    drum(b, cream, 0, 0.08, 0, 0.0324, 0.05)
    drum(b, red, 0, 0.08, 0, 0.0328, 0.018)
    const towel = slab(
      p,
      surfaceMat([cream, 0xd98a9a, 0x8fb7c9, 0xe9cf8a][i], 'linen', 2, 0.97, 0.003),
      (i - 1.5) * 0.81 + 0.25,
      0.79,
      0,
      0.3,
      0.07,
      0.42,
      0.03,
    )
    return { b, towel }
  })
  vapor(env, [-1.13, 0.718, 1.068], 1.463, cream, 0.15)
  vapor(env, [0.9, 0.9, 0.2], 1.9, 0xffd6c8, 0.07)
  // Through the steam the bench faces a perfect day.
  const window0 = node(p, 0, 1.62, -0.8)
  const frame = finish(0x6b3d22, 0.6)
  drum(window0, frame, 0, 0, 0, 0.78, 0.1, 'z')
  const hole = form(window0, new T.CircleGeometry(0.7, 72), lit(0x62bdf5, 1), 0, 0, 0.052)
  hole.castShadow = false
  for (let k = 0; k < 3; k++) {
    const sea = oval(
      window0,
      lit([0x2f8fd0, 0x3fa4de, 0x63bdea][k]),
      0,
      -0.4 - 0.09 * k,
      0.056 + 0.002 * k,
      0.54 - 0.09 * k,
      0.1,
      0.002,
    )
    sea.castShadow = false
  }
  const m = { root: node(window0) }
  oval(m.root, lit(0xffd530, 1.3), 0, 0, 0, 0.17, 0.17, 0.004)
  for (let k = 0; k < 12; k++) {
    const ray = slab(
      m.root,
      lit(0xffd530, 1.2),
      0.235 * cos((k * tau) / 12),
      0.235 * sin((k * tau) / 12),
      0,
      0.07,
      0.022,
      0.004,
    )
    ray.rotation.z = (k * tau) / 12
  }
  return (cam, u, t) => {
    m.root.rotation.z = t * 0.5
    m.root.position.set(-0.36 + 0.66 * u, 0.05 + 0.24 * sin(PI * u), 0.066)
    bottles.forEach(({ b }, i) => {
      const up = E(u, 0.14 + 0.1 * i, 0.62 + 0.1 * i)
      b.position.y = 0.775 + 0.62 * up + 0.02 * sin(t * 1.6 + i)
      b.rotation.set(0.3 * up * sin(t + i), t * 0.5 * up, 0.34 * up * cos(t * 0.8 + i))
    })
    vertigo(cam, [0, 1.35, -0.2], [0.1 - 0.3 * u, 0.06, 1], 3.3, 2.3, 2.02, E(u), 0.03 * sin(t * 0.5))
  }
}

// ---- stairs

// Straight down the stairwell, where the man from the last staircase is still falling.
function spiral(env) {
  const p = env.set('room', 'inside')
  mood(env, 'sunny', 0.003)
  env.bloom = 0.1
  env.noDOF = true
  const turns = 11,
    per = 20,
    drop = 3.4
  const tread = finish(0xffffff, 0.42)
  const wedge = new T.Shape()
  wedge.absarc(0, 0, 3, 0, tau / per + 0.012)
  wedge.absarc(0, 0, 1.12, tau / per + 0.012, 0, true)
  const shape = new T.ExtrudeGeometry(wedge, { depth: 0.14, bevelEnabled: false, curveSegments: 8 }).rotateX(-PI / 2)
  const n = turns * per
  instances(p, shape, tread, n, (o, i) => {
    o.position.y = (-i * drop) / per
    o.rotation.y = (i * tau) / per
    const c = new T.Color(0xffd978).lerp(new T.Color(0x1f9fc0), 0.5 - 0.5 * cos((i * tau) / 40))
    return c
  })
  const rail = range(n + 1, (i) => {
    const a = ((i + 0.5) * tau) / per
    return [1.06 * sin(a), 0.9 - (i * drop) / per, 1.06 * cos(a)]
  })
  tube(p, brass, 0.034, ...rail)
  instances(p, new T.CylinderGeometry(0.011, 0.011, 0.9, 8), iron, n, (o, i) => {
    const [x, y, z] = rail[i]
    o.position.set(x, y - 0.45, z)
  })
  // Cover the treads' hearts so the well reads as a hole.
  const wall = form(p, new T.CylinderGeometry(3, 3, 60, 64, 1, true), finish(0xf2d9b0, 0.8), 0, -26, 0)
  wall.material.side = T.BackSide
  const doors = range(10, (i) => {
    const a = 0.4 + i * 2.4
    const y = -(a / tau) * drop - i * 0.02
    const d = door(p, 2.86 * sin(a), y + 0.07, 2.86 * cos(a), { paint: i, gain: 2.6, lamp: i < 5 ? 5 : 0 })
    d.root.rotation.y = a + PI
    d.root.scale.setScalar(0.82)
    return d
  })
  for (let i = 0; i < 8; i++) light(p, 0xffe6c0, 4.5, 0.2, -1 - 4.1 * i, 0.2)
  const m = { root: oval(p, lit(0xffe070, 1.5), 0, -44, 0, 2.1) }
  const man = player(p, 1, 'briefs')
  const cup = mug(p, 0, 0, 0)
  return (cam, u, t) => {
    doors.forEach((d, i) => d.open(E(u, 0.06 * i, 0.06 * i + 0.4)))
    m.root.position.y = -44 + 9 * u
    const fall = u * u * 24
    // He waves his arms all the way. The cup keeps him company.
    const flap = sin(t * 13)
    man.pose(t, {
      at: [0.16 * sin(t * 2), -1.7 - fall, 0.16 * cos(t * 2)],
      turn: t * 1.1,
      pitch: -0.5,
      open: 1,
      brow: 1,
      hands: [
        [-0.5, 0.5 + 0.2 * flap, 0.1],
        [0.5, 0.5 - 0.2 * flap, 0.1],
      ],
      feet: [
        [-0.3, -0.7 + 0.12 * flap, 0.2],
        [0.3, -0.7 - 0.12 * flap, 0.2],
      ],
    })
    man.root.rotation.order = 'YXZ'
    man.root.rotation.x = -1.25 + 0.2 * sin(t * 2.4)
    cup.position.set(0.6 * sin(t * 1.6 + 2), -1.1 - fall, 0.6 * cos(t * 1.6 + 2))
    cup.rotation.set(t * 4, 0, t * 3)
    const y = 2.6 - 9 * E(u, -0.3, 1.2)
    // A dolly zoom along the well: the camera falls while the lens opens.
    cam.up.set(0, 0, -1)
    shot(cam, [0.1 * sin(t), y, 0.1 * cos(t)], [0, y - 20, 0], mix(38, 74, E(u, 0.1, 1)), t * 0.36)
    cam.up.set(0, 1, 0)
  }
}

// ---- the garage, tidying itself

// A refrigerator in a summer meadow. There is a town inside it.
function fridge(env) {
  const p = env.set('clear', 'grass', 14)
  mood(env, 'sunny')
  rainbow(p, 18, -4, -180, 80)
  const box = node(p, 0, 0, -1)
  const enamel = new T.MeshPhysicalMaterial({ color: 0xf2e7d4, roughness: 0.21, clearcoat: 1 })
  for (const s of [-1, 1]) slab(box, enamel, 0.46 * s, 1, 0, 0.06, 1.9, 0.72, 0.02)
  slab(box, enamel, 0, 1.93, 0, 0.98, 0.07, 0.72, 0.02)
  slab(box, enamel, 0, 0.09, 0, 0.98, 0.1, 0.72, 0.02)
  slab(box, lit(0x8fd4ff, 0.8), 0, 1, -0.34, 0.9, 1.8, 0.03)
  const leaf = node(box, -0.49, 1, 0.38)
  slab(leaf, enamel, 0.49, 0, 0.03, 0.98, 1.88, 0.07, 0.03)
  slab(leaf, steel, 0.88, 0.16, 0.1, 0.03, 0.42, 0.04, 0.012)
  for (let i = 0; i < 3; i++) slab(leaf, cream, 0.49, -0.6 + i * 0.5, -0.05, 0.8, 0.07, 0.09, 0.01)
  for (const y of [0.52, 0.98, 1.44])
    slab(box, finish(0xd9f0ff, 0.1, 0.2, { transparent: true, opacity: 0.5 }), 0, y, 0, 0.87, 0.014, 0.62)
  // shelves: a village, a herd of clouds, a moon
  for (let i = 0; i < 3; i++) {
    const h = cottage(box, 0, 0, true)
    h.scale.setScalar(0.028)
    h.position.set(-0.27 + i * 0.27, 0.528, 0.02 + 0.05 * (i % 2))
  }
  const sky = range(3, (i) => cumulus(box, -0.24 + i * 0.24, 1.08, 0.02 * i, 0.055, i + 9))
  const m = { root: oval(box, lit(0xffd93b, 1.2), 0.02, 1.68, 0.02, 0.12) }
  oval(box, 0xdd3322, -0.24, 0.24, 0.06, 0.08)
  const glow = light(box, 0xffd9a0, 0, 0, 1.2, 0.5)
  const spill = light(box, 0xffe3b4, 0, 0, 1.2, 1.5)
  const cold = motes(p, 0xeaf3ff, 0.05, 240, (i, t) => {
    const a = (t * 0.3 + i * 0.0618) % 1
    return [0.45 * sin(i * 3) * (1 + a), 1.1 * (1 - a) + 0.05, -0.6 + 1.5 * a + 0.1 * cos(i)]
  })
  const guests = flutter(p, [0, 1.3, -0.1], 1.3, 11, 1.2)
  return (cam, u, t) => {
    const k = E(u, 0.08, 0.5)
    leaf.rotation.y = -1.92 * k
    glow.intensity = 0.2 * k
    spill.intensity = 2 * k
    cold(t * k)
    sky.forEach((c, i) => (c.position.x = -0.24 + i * 0.24 + 0.04 * sin(t + i)))
    m.root.position.y = 1.66 + 0.04 * sin(t * 1.3)
    guests(t)
    glide(cam, [[1.9, 1.05, 4.9], [0, 1.15, -1], 37, 0.05], [[0.18, 1.2, 1.15], [0, 1.1, -1], 40, 0], E(u, 0.02, 1))
  }
}

const rooms = {
  letters,
  lobster,
  seal: sealing,
  feast,
  chamber,
  maquette,
  clip,
  kettle,
  poolrooms,
  sauna: steamroom,
  spiral,
  fridge,
}
export const room = (env, id) => rooms[id]?.(env)
