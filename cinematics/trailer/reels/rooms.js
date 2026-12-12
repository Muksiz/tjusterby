// Interiors. The furniture is having a better summer than anyone.
import { zoning } from '../art/municipality.js'
import { sauna } from '../art/shore.js'
import { kitchen } from '../art/country.js'
import { auto } from '../art/transport.js'
import { player } from '../art/players.js'
import { radio, pot, mug } from '../art/town.js'
import { vapor, birch } from '../art/weather.js'
import { painting } from '../art/painting.js'
import { fly } from '../art/fly.js'
import { supper, glassware, cutlery, candle, throne, stamp, seal } from '../art/table.js'
import { mood, door, tiles, still } from '../art/dream.js'
import { vertigo, glide, breathe, rack } from '../art/lens.js'
import {
  T,
  V,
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
  shot,
  type,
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
  const wood = surfaceMat(0x7a5334, 'oak', 2, 0.46, 0.0014)
  slab(p, wood, 0, -0.089, 0, 6, 0.178, 1.58, 0.018)
  if (panel) {
    slab(p, 0x8d8672, 0, 1.45, -2.36, 22, 5, 0.24)
    for (let j = -22; j <= 22; j++) slab(p, 0xb3ab98, j * 0.461, -0.2, -2.204, 0.36, 1.4, 0.05)
  }
  const key = light(p, 0xffe3c0, 3.4, -0.81, 1.43, 0.57)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.bias = -0.0002
  key.shadow.normalBias = 0.001
  light(p, 0xfff0d4, 1.8, 1.6, 1.9, 1.6)
  light(p, 0xc9dcec, 1.6, 1.86, 1.174, -1.62)
  return { p, key }
}

// The dinner is served. The chair behind it is empty.
function lobster(env) {
  const { p } = boardroom(env)
  const plate = supper(p)
  plate.dish.position.set(0, 0.001, -0.3)
  cutlery(p, 0, -0.3)
  const flames = [-1, 1].map((s) => candle(p, s * 0.44, -0.46))
  for (const s of [-1, 1]) glassware(p, s * 0.27, -0.52)
  throne(p, 0, -1.06)
  return (cam, u, t) => {
    plate.stir(t)
    flames.forEach((f) => f.burn(t))
    const lift = E(u, 0.2, 0.62)
    // Focus travels from the claws to the empty seat before the camera gets there.
    shot(
      cam,
      [0.1 - 0.16 * u, 0.23 + 0.21 * lift, 0.5 - 0.08 * u],
      [0, 0.06 + 0.13 * lift, -0.5],
      34,
      0,
      rack(0.82, 1.62, E(u, 0.34, 0.6)),
    )
  }
}

// The stamp falls by itself, again and again, and leaves a smile on every form.
function sealing(env) {
  const { p } = boardroom(env)
  const sheets = range(3, (i) => {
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
  const at = [0.13, 0.385, 0.64]
  const guest = fly(p, 0.026)
  // It has found the third paper, sits where the stamp will land, and leaves at the last moment.
  const seat = V(0.64 + 0.03, 0.0022, 0.094)
  const route = new T.CatmullRomCurve3([
    seat,
    V(0.75, 0.07, 0.15),
    V(0.83, 0.2, 0.16),
    V(0.76, 0.39, 0.02),
    V(0.6, 0.425, 0.07),
    V(0.67, 0.3895, 0.094),
  ])
  return (cam, u, t) => {
    flames.forEach((f) => f.burn(t))
    const step = Math.min(u * 3.92 - 0.51, 2)
    const i = Math.max(0, Math.min(2, Math.round(step)))
    const hop = Math.min(1, Math.abs(step - i) * 2)
    const x = 0.32 * (hop ? Math.max(0, Math.min(2, step + 0.1 * sin(tau * step))) : i) + 0.03
    const lift = E(u, 0.67, 0.79)
    tool.position.set(x, 0.002 + 0.21 * E(hop, 0.08, 0.9) + 0.2 * lift, 0.094)
    tool.rotation.z = 0.2 * sin(tau * step) * hop
    sheets.forEach(({ mark }, j) => (mark.visible = u > at[j]))
    const jolt = 0.004 * at.reduce((s, a) => s + (u > a ? Math.exp(-(u - a) * 70) : 0), 0)
    const f = E(u, 0.6, 0.86)
    const air = E(u, 0.597, 0.607) * (1 - E(u, 0.85, 0.865))
    guest.root.position.copy(route.getPoint(f))
    guest.root.rotation.set(0, mix(2.4, -0.7, f) + 5 * f * (1 - f), 0.3 * air * sin(t * 11))
    guest.pose(t, air)
    const up = E(u, 0.64, 0.86)
    shot(
      cam,
      [x - 0.22 + 0.06 * up, 0.19 + jolt + 0.23 * up, 0.52 - 0.04 * up],
      [x + 0.03 - 0.02 * up, 0.045 + jolt + 0.315 * up, 0.05 + 0.04 * up],
      33 - 8 * up,
      -0.06,
    )
  }
}

// A garden table with a place for everybody. Nobody has come yet.
function feast(env) {
  const ground = env.set('clear', 'grass', 18)
  mood(env, 'sunny')
  env.noDOF = true
  const p = node(ground, 0, 0.78, 0)
  const places = 18
  const cloth = surfaceMat(0xfff6ec, 'linen', 18, 0.9, 0.001)
  slab(p, cloth, 0, -0.04, -13, 1.7, 0.08, 34)
  for (const s of [-1, 1]) slab(p, 0xe9e2d4, s * 0.86, -0.15, -13, 0.015, 0.26, 34)
  const dishes = range(8, (i) => {
    const d = supper(p)
    d.dish.position.set(i % 2 ? 0.5 : -0.5, 0.001, 0.5 - 1.5 * Math.floor(i / 2))
    d.dish.rotation.y = i % 2 ? -PI / 2 : PI / 2
    return d
  })
  for (let i = 0; i < places; i++)
    for (const s of [-1, 1]) {
      throne(p, s * 1.3, 0.5 - 1.5 * i, (-s * PI) / 2)
      if (i > 3) drum(p, cream, s * 0.5, 0.008, 0.5 - 1.5 * i, 0.17, 0.012)
      if (i < 7) glassware(p, s * 0.28, 0.2 - 1.5 * i)
    }
  for (let i = 0; i < 9; i++) {
    const vase = node(p, 0, 0, 0.9 - 1.9 * i)
    drum(vase, 0xb9c4c4, 0, 0.07, 0, 0.05, 0.14)
    for (let k = 0; k < 7; k++) {
      const a = k * 2.4
      rod(vase, 0x4f9a3c, 0.004, [0, 0.12, 0], [0.08 * sin(a), 0.26 + 0.02 * k, 0.08 * cos(a)])
      oval(vase, [0xd9c36a, 0x8f83a8, cream][k % 3], 0.08 * sin(a), 0.27 + 0.02 * k, 0.08 * cos(a), 0.034)
    }
  }
  return (cam, u, t) => {
    dishes.forEach((d, i) => d.stir(t + i))
    vertigo(cam, [0, 1.25, -3.4], [0.02 + 0.1 * sin(t * 0.5), 0.13, 1], 6.6, 3.6, 2.7, E(u, 0.05, 1))
  }
}

// The council votes yes. One green light after the other, and the chairs turn to listen.
function chamber(env) {
  const { p } = boardroom(env)
  const seats = range(7, (i) => {
    const c = throne(p, (i - 3) * 0.8, -1.12 - 0.05 * Math.abs(i - 3))
    return c
  })
  const mics = range(7, (i) => {
    const m = node(p, (i - 3) * 0.8, 0, -0.55)
    drum(m, iron, 0, 0.012, 0, 0.05, 0.024)
    tube(m, black, 0.005, [0, 0.02, 0], [0, 0.18, -0.01], [0, 0.26, -0.07], [0, 0.28, -0.14])
    oval(m, black, 0, 0.281, -0.16, 0.016, 0.016, 0.026)
    return hoop(m, lit(0x5dd88a, 1.5), 0, 0.28, -0.135, 0.016, 0.004)
  })
  for (let i = -3; i <= 3; i++) {
    const name = slab(p, cream, i * 0.8, 0.04, -0.36, 0.2, 0.07, 0.008)
    name.rotation.x = -0.35
    if (i % 2) glassware(p, i * 0.8 + 0.2, -0.5)
  }
  for (const i of [-2, -1, 1, 2]) {
    slab(p, lit(0xb9c6cc, 0.8), i * 1.54, 1.3, -2.13, 1.1, 1.3, 0.031)
    slab(p, cream, i * 1.54, 1.3, -2.1, 0.048, 1.3, 0.057)
    slab(p, cream, i * 1.54, 1.3, -2.1, 1.1, 0.048, 0.057)
  }
  // Between the windows hangs the still life. The camera goes in, and the fly comes out.
  const wall = -2.16
  const art = painting(p, 0, 1.52, wall)
  const guest = fly(p, 0.046)
  const path = (...points) => new T.CatmullRomCurve3(points.map((v) => V(...v)))
  const eyes = path([2.7, 0.52, 1.0], [1.5, 0.66, 0.62], [0.5, 1.24, -0.05], [0.02, 1.5, -0.93])
  const looks = path([0.9, 0.34, -0.9], [0.3, 0.8, -1.5], [0.02, 1.46, wall], [0.02, 1.5, wall])
  const seconds = 6.78
  // Runs across the banknote: when, for how long, and to where.
  const runs = [
    [2.5, 0.2, 0.862, 0.272, 2.9],
    [3.1, 0.3, 0.815, 0.268, 3.2],
    [4.1, 0.22, 0.79, 0.284, 2.5],
  ]
  const leaving = 4.95
  return (cam, u, t) => {
    const s = u * seconds
    mics.forEach((m, i) => (m.visible = u > 0.03 + 0.03 * i))
    seats.forEach((c, i) => {
      c.rotation.y = 0.5 * E(u, 0.04 + 0.04 * i, 0.3 + 0.04 * i) * Math.sign(3.2 - i)
    })
    const k = E(s, -0.9, 3.5)
    const eye = eyes.getPoint(k)
    const look = looks.getPoint(k)
    // Once inside, a slow drift over the table towards the banknote.
    const drift = E(s, 2.2, 7.8)
    eye.x += 0.27 * drift
    eye.z -= 0.5 * drift
    eye.y -= 0.05 * drift
    look.x += 0.24 * drift
    look.y -= 0.06 * drift
    shot(cam, eye.toArray(), look.toArray(), mix(43, 40, k), 0.04 * (1 - k))
    art.show(cam, t, E(s, 0.9, 2.9))

    let at = [0.886, 0.277]
    let turn = 2.6
    let walking = 0
    for (const [from, length, x, y, way] of runs) {
      const e = E(s, from, from + length)
      at = [mix(at[0], x, e), mix(at[1], y, e)]
      turn = mix(turn, way, E(s, from - 0.12, from + 0.05))
      if (e > 0 && e < 1) walking = 1
    }
    const spot = art.spot(...at, 0.6)
    const air = E(s, leaving - 0.08, leaving + 0.06)
    guest.root.scale.setScalar(0.046 * spot.scale)
    guest.root.position.set(spot.x, 1.52 + spot.y, wall + 0.003)
    // Painted, it stands on the canvas. In the room it is upright.
    guest.root.rotation.set(0.62, turn, 0, 'XYZ')
    if (s > leaving) {
      const f = (s - leaving) / (seconds - leaving)
      const from = guest.root.position.clone()
      const route = new T.CatmullRomCurve3([
        from,
        V(from.x - 0.14, from.y + 0.12, wall + 0.12),
        V(0.08, 1.49, wall + 0.27),
        V(0.31, 1.41, wall + 0.4),
        V(0.2, 1.475, wall + 0.52),
        V(0.3, 1.47, wall + 0.64),
        V(0.46, 1.5, wall + 0.95),
      ])
      const g = 0.25 * f + 0.75 * f * f
      const here = route.getPoint(g)
      const next = route.getPoint(Math.min(1, g + 0.02))
      const way = next.sub(route.getPoint(Math.max(0, g - 0.02)))
      guest.root.position.copy(here)
      guest.root.position.y += 0.008 * sin(t * 23)
      guest.root.rotation.set(0.62 * (1 - E(f, 0, 0.2)), Math.atan2(-way.z, way.x), 0.35 * sin(t * 9), 'XYZ')
    }
    guest.pose(t, air, walking)
    cam.userData.focus = mix(
      cam.position.distanceTo(look),
      Math.max(0.3, cam.position.z - guest.root.position.z),
      E(s, leaving + 0.7, leaving + 1.3),
    )
  }
}

// The model town on the council's table.
function maquette(env) {
  const { p } = boardroom(env, false)
  mood(env, 'sunny', 0.02)
  zoning(p)
  const tiny = auto(p, 1).car
  tiny.scale.setScalar(0.024)
  light(p, 0xfff0cc, 1.6, 0.3, 0.8, 0.5)
  const lamps = range(24, (i) => oval(p, lit(0xffc36a, 1.6), (i - 11.5) * 0.077, 0.021, i % 2 ? 0.072 : -0.072, 0.0024))
  return (cam, u) => {
    const x = -0.6 + 1.2 * E(u, -0.2, 1.1)
    tiny.position.set(x, 0.01, 0.017)
    lamps.forEach((l, i) => (l.visible = (i - 11.5) * 0.077 < x + 0.1))
    glide(
      cam,
      [[x - 0.17, 0.03, 0.05], [x + 0.2, 0.034, 0.005], 44, 0.04],
      // up over the roofs before going sideways
      [[x - 0.5, 0.36, 0.05 + 0.47 * E(u, 0.45, 1)], [x + 0.06, 0.05, -0.06], 38, 0],
      E(u, 0.36, 1),
      0.24 + 0.5 * E(u, 0.36, 1),
    )
  }
}

function clip(env) {
  const { p } = boardroom(env)
  // Macro photography. Work at 10:1 to keep the very last push clear of the near plane.
  const desk = node(p)
  desk.scale.setScalar(10)
  const paper = surfaceMat(0xf2eee3, 'linen', 8, 0.93, 0.00006)
  for (let i = 0; i < 5; i++) {
    const sheet = node(desk, 0.062, 0.00013 * i, -0.063)
    sheet.rotation.y = 0.011 * i
    slab(sheet, paper, 0, 0, 0, 0.142, 0.000127, 0.182)
  }
  const ink = finish(0x466386, 0.92)
  for (let j = 0; j < 14; j++) slab(desk, ink, 0.028, 0.000596, -0.074 + j * 0.007, 0.072, 0.00001, 0.00013)
  for (let j = 0; j < 7; j++) slab(desk, ink, -0.007 + j * 0.011, 0.000598, -0.029, 0.00011, 0.00001, 0.091)
  type(desk, 'BORGÅ', 0.021, 0.006, 0.02, 0.00062, 0.022, '#983c37', '#e8e1d3').rotation.x = -PI / 2
  instances(desk, new T.CylinderGeometry(0.000013, 0.000008, 0.00047, 3), 0xb9ac91, 950, (o, i) => {
    o.position.set(0.007 + 0.015 * cos(i * 2.568), 0.00061, 0.024 * sin(i * 8.199))
    o.rotation.set(PI / 2, i * 125.39, 0)
  })
  const clip = node(desk, 0, 0.00124, 0)
  clip.rotation.y = -0.24
  // Tangent semicircles joined by long straight legs. Keep a constant section at the bends.
  const path = []
  function bend(x, y, z, r, sign) {
    for (let i = 0; i <= 36; i++) {
      const a = (i * PI) / 36
      path.push(V(x + sign * r * cos(a), y, z + sign * r * sin(a)))
    }
  }
  path.push(V(0.003, 0, -0.009))
  bend(-0.0005, 0, 0.011, 0.0035, 1)
  bend(0.001, 0, -0.013, 0.005, -1)
  bend(-0.0005, 0, 0.012, 0.0065, 1)
  path.push(V(-0.007, 0, -0.008))
  const line = new T.CatmullRomCurve3(path)
  const wire = new T.TubeGeometry(line, 512, 0.00069, 32)
  // Cold-drawn wire with fine longitudinal flutes and a flattened gripping face.
  const pos = wire.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const j = i % 33
    const centre = line.getPointAt(Math.floor(i / 33) / 512)
    const v = V().fromBufferAttribute(pos, i).sub(centre)
    v.multiplyScalar(1 + 0.033 * cos(j * PI * 0.75))
    v.y *= 0.91
    pos.setXYZ(i, ...v.add(centre).toArray())
  }
  wire.computeVertexNormals()
  form(clip, wire, finish(0xb7c4c9, 0.26, 0.84))
  for (const v of [path[0], path.at(-1)]) {
    drum(clip, iron, v.x, v.y, v.z, 0.000641, 0.00009, 'z')
    hoop(clip, steel, v.x, v.y, v.z, 0.000604, 0.000057)
  }
  light(p, 0xb6e5ff, 0.23, -0.14, 0.15, -0.09)
  light(p, 0xffac69, 0.12, 0.17, 0.087, 0.09)
  env.aperture = 0.0013
  return (cam, u) =>
    shot(cam, [0.22 - 0.33 * u, 0.69 - 0.48 * u, 0.36 - 0.08 * u], [0, 0.013, 0.11 * E(u)], 32, 0.42 * u)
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
  vapor(env, [0.127, 0.954, 0.388], 0.16, cream, 0.05)
  radio(p, -0.408, 0.84, -0.015)
  pot(p, 0.488, 0.844, 0.017)
  const led = oval(p, lit(0xe92c0c, 4), 0.462, 0.916, 0.152, 0.013)
  return (cam, u, t) => {
    led.visible = u < 0.718
    // The cup lifts a hand's width off its saucer.
    cup.position.y = 0.853 + 0.06 * E(u, 0.3, 0.9) + 0.004 * sin(t * 2)
    shot(cam, [-0.331 + 0.692 * u, 1.177, 1.984 - 0.821 * u], [0.232 + 0.174 * u, 1.118 - 0.169 * u, 0.135], 42)
  }
}

// ---- an endless swimming bath with nobody in the way

function poolrooms(env) {
  const p = env.set('room', 'inside')
  mood(env, 'bath', 0.019)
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
      slab(p, lit(0xfff8e4, 1), s * 3.4, 4.12, z - 3, 0.9, 0.04, 1.9)
      if (i < 5) light(p, 0xfff0cf, 2, s * 3.2, 3.5, z - 3)
    }
  }
  tiles(p, wall, 0, 4.15, -22, 9, 70, 'y')
  tiles(p, 0x8fd6cf, 0, -1.1, -22, 9, 70, 'y')
  still(p, 0, 0, -22, 9, 70)
  // A real opening, with a second run of arches visible through it.
  for (const s of [-1, 1]) {
    tiles(p, wall, s * 2.85, 1.58, -14, 3.3, 5.2)
    slab(p, cream, s * 1.19, 1.45, -13.95, 0.11, 2.9, 0.21)
  }
  tiles(p, wall, 0, 3.55, -14, 2.4, 1.3)
  slab(p, cream, 0, 2.9, -13.95, 2.5, 0.12, 0.21)
  const leaf = node(p, 1.16, 0, -13.94)
  leaf.rotation.y = 1.47
  slab(leaf, 0xe7ede4, -1.15, 1.45, 0, 2.3, 2.83, 0.07)
  drum(leaf, iron, -2.14, 1.16, 0, 0.055, 0.25, 'z')
  p.traverse((o) => {
    if (o.material?.isMeshStandardMaterial) o.material.roughness = 0.69
  })
  env.bloom = 0.012
  light(p, 0xc3ebff, 14, 0, 3, -20)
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
    const c = slab(p, lit(0xffffff, 0.8), s * 4.47, 0.5 + (i % 7) * 0.24, 3 - i * 1.5, 0.004, 0.014, 1.1)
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
    glide(
      cam,
      [[0.8, 0.42, 3.4], [0, 1.1, -14], 48, 0.03],
      [[-0.2, 1.25, -12.4], [0, 1.2, -20], 34, -0.02],
      E(u, -0.15, 1.1),
    )
    breathe(cam, t, 1.6)
  }
}

// ---- the sauna, with a view

function steamroom(env) {
  const p = env.set('amber', 'sea', 12, 130)
  mood(env, 'golden', 0.004)
  light(p, 0xffd9a0, 4, 0, 2.4, 2.4)
  sauna(node(p))
  for (const s of [-1, 1]) {
    slab(p, oak, s * 2.08, 1.61, 1, 0.167, 3.22, 5)
    light(p, 0xffa052, 1.6, s * 1.73, 1.751, -0.307)
  }
  slab(p, oak, 0, 0.618, 0, 5, 0.226, 0.779)
  slab(p, oak, 0, 0.172, 0.51, 5, 0.204, 1.74)
  slab(p, oak, 0, -0.06, 1.6, 5, 0.12, 4)
  slab(p, oak, 0, 3.2, 1, 4.4, 0.16, 5)
  range(4, (i) => {
    const b = node(p, (i - 1.5) * 0.81, 0.775, 0.1)
    drum(b, 0x563119, 0, 0.065, 0, 0.031, 0.13)
    form(b, new T.CylinderGeometry(0.012, 0.031, 0.05, 32), finish(0x563119, 0.2), 0, 0.155, 0)
    drum(b, 0x563119, 0, 0.2, 0, 0.012, 0.05)
    drum(b, cream, 0, 0.08, 0, 0.0324, 0.05)
    drum(b, red, 0, 0.08, 0, 0.0328, 0.018)
    const towel = slab(
      p,
      surfaceMat([cream, 0xa9a594, 0x7f929a, 0xc9bfa8][i], 'linen', 2, 0.97, 0.003),
      (i - 1.5) * 0.81 + 0.25,
      0.79,
      0,
      0.3,
      0.07,
      0.42,
      0.03,
    )
    return towel
  })
  vapor(env, [-1.13, 0.718, 1.068], 1.463, cream, 0.03)
  oval(p, 0x4a4a2c, 0, -0.2, -9, 14, 0.62, 5)
  instances(p, new T.CylinderGeometry(0.006, 0.013, 1, 4), 0x6c6a38, 1500, (o, i) => {
    o.position.set(9 * sin(i * 12.9), 0.45, -8 - 5 * Math.abs(sin(i * 7.7)))
    o.scale.y = 0.9 + 0.6 * Math.abs(sin(i * 3.3))
    o.rotation.z = 0.12 * sin(i * 5)
  })
  // The window faces the lake. The far shore is the scene's own.
  const frame = finish(0x4a3325, 0.7)
  for (const s of [-1, 1]) {
    slab(p, oak, s * 1.5, 1.61, -0.8, 1.1, 3.22, 0.16)
    slab(p, frame, s * 0.95, 1.72, -0.78, 0.09, 1.1, 0.24)
    slab(p, frame, 0, 1.72 + s * 0.55, -0.78, 1.99, 0.09, 0.24)
  }
  slab(p, oak, 0, 0.58, -0.8, 1.95, 1.16, 0.16)
  slab(p, oak, 0, 2.75, -0.8, 1.95, 0.95, 0.16)
  slab(
    p,
    finish(0xbfd0d4, 0.06, 0, { transparent: true, opacity: 0.1, depthWrite: false }),
    0,
    1.72,
    -0.78,
    1.9,
    1.06,
    0.01,
  )
  return (cam, u, t) => {
    vertigo(cam, [0, 1.45, -0.2], [0.1 - 0.3 * u, 0.05, 1], 3.3, 2.3, 1.9, E(u), 0.01 * sin(t * 0.5))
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
    const c = new T.Color(0xc9b182).lerp(new T.Color(0x4f7f8c), 0.5 - 0.5 * cos((i * tau) / 40))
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
    const d = door(p, 2.86 * sin(a), y + 0.07, 2.86 * cos(a), { paint: i, gain: 1, lamp: i < 5 ? 2 : 0 })
    d.root.rotation.y = a + PI
    d.root.scale.setScalar(0.82)
    return d
  })
  for (let i = 0; i < 8; i++) light(p, 0xffe6c0, 4.5, 0.2, -1 - 4.1 * i, 0.2)
  const m = { root: oval(p, lit(0xf3dcae, 0.95), 0, -44, 0, 2.1) }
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

const rooms = {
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
}
export const room = (env, id) => rooms[id]?.(env)
