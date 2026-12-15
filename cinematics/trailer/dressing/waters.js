// On, beside and under the water.
import {
  tufts,
  stones,
  blooms,
  shrub,
  reeds,
  lilies,
  fence,
  bin,
  bench,
  crate,
  barrel,
  bucket,
  coil,
  ladder,
  mailbox,
  flagpole,
  bicycle,
  woodpile,
  skerry,
  sparBuoy,
  ducks,
  flock,
  papers,
} from '../art/kit.js'
import { house, logSauna, jetty, granite } from '../art/village.js'
import { birch, pine } from '../art/trees.js'
import { skiff } from '../art/town.js'
import { oldCar } from '../art/oldcars.js'
import { cup, pencil, spectacles, folder } from '../art/props.js'
import {
  T,
  PI,
  tau,
  sin,
  cos,
  rng,
  range,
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
  surfaceMat,
  instances,
  mist,
  type,
  brass,
  cream,
  black,
  red,
  iron,
  steel,
  oak,
} from '../art/workshop.js'

function scatterSkerries(p, list) {
  list.forEach(([x, z, w], i) => skerry(p, x, z, w, i + 2))
}
function buoys(p, list) {
  list.forEach(([x, z], i) => sparBuoy(p, x, z, i % 2 ? 0x2f6a44 : red))
}
// A shore sauna with its jetty and a rowing boat.
function cabinShore(p, x, z, turn = 0) {
  const q = node(p, x, 0, z)
  q.rotation.y = turn
  granite(q, 0, -0.5, 8, 0.9, 4)
  logSauna(q, 0, -0.6).position.y = 0.45
  jetty(q, 1.6, 2.6, 24)
  skiff(q, 4.2, 5.4, 0x6b7a7c).rotation.y = 1.4
  for (const [a, b, h] of [
    [-5, -1.5, 8],
    [-3.8, -2.6, 10],
    [4.6, -2.4, 9],
  ])
    pine(q, a, b, h)
  birch(q, 6.4, -1, 6)
  return q
}
// A windsock of smoke from a chimney, and nothing else.
function smoke(env, p, x, y, z) {
  const puffs = range(16, () => mist(p, 0xc9c4bc, x, y, z, 1, 1, 0.1))
  env.tick.push((t) =>
    puffs.forEach((m, i) => {
      const a = (i / 16 + t * 0.12) % 1
      m.position.set(x + 3 * a * a, y + 3.2 * a, z + 0.3 * sin(i * 3))
      m.scale.setScalar(0.4 + 2 * a)
      m.material.opacity = 0.13 * (1 - a) * Math.min(1, a * 8)
    }),
  )
}

function inlet(p, env) {
  // the bank has life on it, and the bay has a far side
  stones(p, [-16, 16, -11, -5], 260, { r: 0.2, y: 0.35 })
  tufts(p, [-14, 14, -10.5, -5.5], 1500, { h: 0.55, y: 0.5, color: 0x6a7a34, seed: 131 })
  blooms(p, [-10, 10, -9.5, -6], 320, { h: 0.55, y: 0.5 })
  reeds(p, [-24, -3, -4, -1.5], 700, { h: 1.5 })
  reeds(p, [7, 25, -4, -2], 600, { h: 1.3, seed: 18 })
  for (const [x, z, h] of [
    [-13, -8, 7],
    [-9.5, -10, 8.5],
    [11, -9, 9],
    [14, -7.5, 6.5],
    [17, -9, 8],
    [-18, -8, 6],
  ]) {
    const t = birch(p, x, z, h)
    t.position.y = 0.3
  }
  for (const [x, z] of [
    [-7, -8.6],
    [8.5, -7.4],
  ])
    shrub(p, x, z, 0.9, 0x4a6028, 0.45)
  granite(p, -3.5, -5, 1.6, 0.9, 6)
  granite(p, 5.5, -4.2, 2.1, 0.8, 8)
  const red1 = house(p, 8, -10.5, 3)
  red1.scale.setScalar(0.62)
  red1.position.y = 0.4
  red1.rotation.y = -0.4
  smoke(env, p, 8.1, 5.6, -10.8)
  jetty(p, -1, -4, 14)
  skiff(p, 0.9, -0.8, 0x7a2a28).rotation.y = -1.35
  cabinShore(p, -26, -46, 0.3)
  scatterSkerries(p, [
    [18, -38, 6],
    [-6, -62, 8],
    [40, -55, 9],
    [-48, -30, 6],
  ])
  buoys(p, [
    [6, -18],
    [-9, -27],
  ])
  lilies(p, [-9, -2, -2, 2], 60)
  env.tick.push(ducks(p, [2.5, 0, -0.5], 6))
  env.tick.push(flock(p, [2, 8, -26], 11, { radius: 13, size: 0.55 }))
}

function skyfish(p) {
  reeds(p, [-12, -5.5, -3, 3], 420, { h: 1.3 })
  reeds(p, [6, 13, -7, -2], 380, { h: 1.1, seed: 22 })
  lilies(p, [-8, -3, -1, 5], 70)
  lilies(p, [3, 9, -5, 1], 60, { seed: 4 })
  scatterSkerries(p, [
    [-36, -48, 8],
    [30, -55, 10],
    [6, -80, 7],
  ])
  cabinShore(p, 34, -34, -0.5)
  buoys(p, [
    [-9, -14],
    [12, -22],
  ])
  granite(p, -5.6, -5, 1.8, 0.8, 3)
  granite(p, 7.5, 2, 1.2, 0.5, 9)
}

function hold(p, env) {
  // everything one collects while waiting in a telephone queue
  folder(p, -0.3, 0.94, -0.3, 0.45, 0x8a2a28, 'ANSÖKAN 4B')
  cup(p, 0.33, 0.94, -0.22, 2.4)
  spectacles(p, 0.26, 0.94, 0.06, -0.5)
  pencil(p, -0.3, 0.945, 0.08, 1.1)
  const pad = node(p, 0.3, 0.942, -0.36)
  pad.rotation.y = -0.2
  slab(pad, 0xe9e2c8, 0, 0, 0, 0.17, 0.008, 0.21)
  type(pad, 'kö nr 847', 0.15, 0.04, 0, 0.0052, -0.05, '#23477a', '#e9e2c8').rotation.x = -PI / 2
  for (let i = 0; i < 7; i++) slab(pad, 0x6a7a9a, -0.012 * (i % 3), 0.0048, -0.01 + i * 0.016, 0.12 - 0.02 * (i % 3), 0.0004, 0.002)
  for (let i = 0; i < 4; i++) slab(p, cream, 0.14 + 0.022 * (i % 2), 0.951 + 0.018 * Math.floor(i / 2), -0.42, 0.018, 0.018, 0.018, 0.003)
  for (let i = 0; i < 9; i++) slab(p, 0x5a3a20, 0, 0.939, -0.45 + i * 0.072, 0.945, 0.002, 0.004)
  reeds(p, [-5, -2.2, -4.5, -1.8], 220, { h: 0.6 })
  reeds(p, [2.2, 5, -5, -2], 200, { h: 0.55, seed: 9 })
  lilies(p, [-2.4, 2.4, -2.8, -0.8], 40)
  for (const [x, z, h] of [
    [-1.9, -3.2, 1.2],
    [-2.3, -4.6, 0.9],
    [2.4, -5.2, 1.05],
    [2.9, -6.6, 0.8],
  ])
    drum(p, oak, x, h / 2 - 0.2, z, 0.09, h)
  granite(p, 4.5, -8, 2.6, 0.7, 2)
  granite(p, -6, -12, 3.4, 1, 7)
  cabinShore(p, -22, -38, 0.5)
  scatterSkerries(p, [
    [20, -42, 7],
    [2, -68, 9],
  ])
  buoys(p, [[3.4, -16]])
  env.tick.push(ducks(p, [-1.2, 0, -5], 4))
  env.tick.push(flock(p, [0, 6, -30], 6, { radius: 10, size: 0.5 }))
}

function tide(p, env) {
  // the platform's furniture and whatever the passengers left
  const deck = node(p, 5, 0.455, 4.4)
  for (let i = -26; i <= 26; i++) slab(deck, 0xb9ac9f, i * 0.21, 0.001, 0, 0.008, 0.002, 2.5)
  slab(deck, 0xc9a13a, 0, 0.004, -1.08, 11, 0.004, 0.14)
  bench(deck, -4.1, -0.75, 0)
  bin(deck, -2.6, -0.8)
  for (const [x, c, h] of [
    [0.55, 0x6a3a26, 0.34],
    [0.95, 0x23477a, 0.46],
  ]) {
    slab(deck, c, x, h / 2, -0.55, 0.36, h, 0.2, 0.05)
    hoop(deck, black, x, h + 0.01, -0.55, 0.06, 0.012)
  }
  for (const x of [-5.2, -1.6, 2.1, 5.2]) {
    drum(p, oak, 5 + x, -0.1, 5.75, 0.12, 0.95)
    for (const y of [0.12, 0.2]) hoop(p, iron, 5 + x, y, 5.75, 0.13, 0.012, 'y')
  }
  hoop(deck, red, 1.9, 0.75, -0.62, 0.2, 0.055)
  hoop(deck, cream, 1.9, 0.75, -0.62, 0.2, 0.03).position.z = -0.59
  coil(deck, -4.6, 0, 0.7)
  crate(deck, -5.1, 0, -0.1, 0.4, 0.3)
  // old catenary posts carry wires out over the water
  for (let i = 0; i < 16; i++) {
    const x = -60 + i * 9
    slab(p, oak, x, 5.3, -4, 0.09, 0.09, 1.9)
    for (const s of [-0.6, 0.1, 0.7]) rod(p, black, 0.009, [x, 5.36, -4 + s], [x + 9, 5.36, -4 + s])
  }
  scatterSkerries(p, [
    [-26, -24, 7],
    [8, -34, 9],
    [-55, -14, 6],
    [34, -20, 6],
    [-40, -58, 10],
  ])
  cabinShore(p, -14, -22, 0.2)
  buoys(p, [
    [-12, 9],
    [-28, 6],
    [2, -12],
  ])
  env.tick.push(flock(p, [-6, 8, -8], 9, { radius: 10, size: 0.45 }))
}

function lampposts(p, env) {
  lilies(p, [-5, 0.5, -20, 6], 170)
  buoys(p, [
    [-7, -10],
    [8, -30],
    [-11, -28],
  ])
  skiff(p, -4.2, -6, 0x7a2a28).rotation.y = 0.9
  skiff(p, 6.4, -19, 0x2e5a7a).rotation.y = 2.2
  // things the water has come up round
  bench(p, -1.4, -9, 0.6, -0.22)
  mailbox(p, -2.8, -15.5, 0x2f4a3a, -0.45)
  fence(p, [-14, -16], [-2.5, -19], { y: -0.35 })
  fence(p, [3.6, -34], [14, -30], { y: -0.35 })
  const sign = node(p, 4.2, 0, -6.5)
  sign.rotation.set(0, -0.3, 0.06)
  drum(sign, steel, 0, 0.6, 0, 0.04, 1.4)
  slab(sign, 0x23477a, 0, 1.4, 0, 1.3, 0.36, 0.04)
  type(sign, 'STRANDVÄGEN', 1.2, 0.26, 0, 1.4, 0.025, '#f2f2ec', '#23477a')
  granite(p, -8.5, -2, 2.4, 0.8, 3)
  granite(p, 9.5, -12, 3, 1, 6)
  scatterSkerries(p, [
    [-30, -46, 8],
    [28, -60, 10],
    [-6, -90, 9],
  ])
  cabinShore(p, -22, -32, 0.6)
  env.tick.push(ducks(p, [-2, 0, 1], 5))
  env.tick.push(flock(p, [-4, 9, -34], 8, { radius: 11, size: 0.5 }))
}

function midnight(p, env) {
  // lanterns, rope and the party's things, left on the planks
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1]) {
      const z = 1.6 - i * 2.6 - (s > 0 ? 0.7 : 0)
      const q = node(p, s * 1.04, 0.567, z)
      slab(q, iron, 0, 0.012, 0, 0.14, 0.024, 0.14)
      slab(q, lit(0xffb45c, 1.3), 0, 0.11, 0, 0.09, 0.15, 0.09, 0.02)
      for (const a of [-1, 1]) for (const b of [-1, 1]) rod(q, iron, 0.006, [a * 0.055, 0, b * 0.055], [a * 0.055, 0.19, b * 0.055])
      form(q, new T.ConeGeometry(0.1, 0.08, 4).rotateY(PI / 4), iron, 0, 0.23, 0)
      hoop(q, iron, 0, 0.29, 0, 0.03, 0.006)
      if (i < 3) light(q, 0xffa850, 0.7, 0, 0.2, 0)
    }
  for (const s of [-1, 1])
    for (let j = 0; j < 7; j++)
      tube(p, 0xb59a6a, 0.022, [s * 1.2, 1.3, 3 - j * 2.6], [s * 1.23, 1.02, 1.7 - j * 2.6], [s * 1.2, 1.3, 0.4 - j * 2.6])
  coil(p, -0.82, 0.567, 0.2)
  coil(p, 0.86, 0.567, -5.6)
  crate(p, 0.82, 0.567, -2.3, 0.4, 0.3)
  bucket(p, -0.86, 0.567, -4)
  drum(p, cream, 0.82, 1.01, -2.3, 0.035, 0.07)
  for (const s of [-1, 1]) {
    skiff(p, s * 2.5, -3 - s, s > 0 ? 0x30414d : 0x7a2a28).rotation.y = PI / 2 + s * 0.08
    ladder(p, s * 1.36, -0.3, -8, 0.95)
  }
  // confetti is for elsewhere: petals and leaves drift on the planks
  papers(p, [-1.2, 1.2, -13, 2], 90, { y: 0.567, w: 0.04, h: 0.025, color: 0x8a7a3a })
  reeds(p, [-9, -3.4, -4, 5], 520, { h: 1.2 })
  reeds(p, [3.6, 9, -9, 1], 480, { h: 1.1, seed: 12 })
  lilies(p, [-8, -2, -12, 3], 120)
  lilies(p, [2, 8, -14, 0], 100, { seed: 6 })
  cabinShore(p, -24, -34, 0.55)
  cabinShore(p, 27, -40, -0.6)
  scatterSkerries(p, [
    [-46, -70, 11],
    [48, -76, 12],
    [-10, -100, 10],
  ])
  buoys(p, [
    [-6, -28],
    [9, -33],
  ])
  env.tick.push(flock(p, [0, 10, -40], 8, { radius: 12, color: 0x2a2630, size: 0.5 }))
}

function shower(p, env) {
  // the gravel beach: stones, driftwood, grass, a blanket and a thermos, and a small fire
  stones(p, [-6.2, 6.2, -0.8, 14], 1600, { r: 0.05, y: 0.5, color: 0x6a645c })
  stones(p, [-6.2, 6.2, -1.6, 0.4], 260, { r: 0.14, y: 0.42, color: 0x55514c, seed: 5 })
  tufts(p, [-6, -2.6, 2, 13], 420, { h: 0.34, y: 0.5, color: 0x5a6438, seed: 153 })
  tufts(p, [2.8, 6, 3, 13], 380, { h: 0.34, y: 0.5, color: 0x5a6438, seed: 155 })
  const bare = surfaceMat(0x9a9288, 'oak', 1, 0.95, 0.02)
  for (const [x, z, a, l] of [
    [-3.4, 1.2, 0.5, 2.4],
    [3.6, 4.6, -0.9, 1.8],
    [-4.4, 7, 1.3, 1.5],
  ]) {
    const log = node(p, x, 0.63, z)
    log.rotation.y = a
    drum(log, bare, 0, 0, 0, 0.13, l, 'x')
    rod(log, bare, 0.045, [l * 0.2, 0, 0], [l * 0.38, 0.34, 0.2])
    rod(log, bare, 0.035, [-l * 0.3, 0, 0], [-l * 0.45, 0.2, -0.24])
  }
  slab(p, surfaceMat(0x7a3a34, 'linen', 5, 0.98, 0.006), 2.4, 0.53, 2.8, 1.5, 0.03, 1.1, 0.01).rotation.y = 0.4
  drum(p, 0x2e5a7a, 2.2, 0.71, 2.6, 0.075, 0.34)
  drum(p, steel, 2.2, 0.92, 2.6, 0.055, 0.08)
  cup(p, 2.6, 0.545, 2.9, 1)
  const fire = node(p, -2.3, 0.52, 3.6)
  for (let i = 0; i < 9; i++) oval(fire, 0x55514c, 0.34 * cos((i * tau) / 9), 0.04, 0.34 * sin((i * tau) / 9), 0.11, 0.08, 0.1)
  for (let i = 0; i < 4; i++) drum(fire, 0x3a2a1c, 0, 0.08, 0, 0.045, 0.5, 'x').rotation.y = (i * PI) / 4
  const glow = mist(fire, 0xff7a22, 0, 0.25, 0, 0.9, 0.8, 0.45)
  glow.material.blending = T.AdditiveBlending
  const lamp = light(fire, 0xff7a2a, 3, 0, 0.45, 0)
  const tongues = range(11, (i) => oval(fire, lit(i % 2 ? 0xff7a1c : 0xffc050, 1.5), 0.11 * sin(i * 2.4), 0.16, 0.11 * cos(i * 2.4), 0.035, 0.12, 0.035))
  env.tick.push((t) => {
    tongues.forEach((f, i) => (f.scale.y = 0.09 + 0.07 * sin(t * 10 + i * 2.1)))
    lamp.intensity = 3 + 0.7 * sin(t * 15) + 0.4 * sin(t * 23)
  })
  reeds(p, [-14, -6.8, -5, 3], 620, { h: 1.3 })
  reeds(p, [7, 15, -8, 1], 560, { h: 1.2, seed: 31 })
  jetty(p, -8.6, -9, 40)
  skiff(p, -6.6, -6, 0x6b7a7c).rotation.y = 1.7
  cabinShore(p, 22, -20, -0.7)
  const warm = light(p, 0xffa850, 40, 22, 2.2, -16)
  warm.distance = 22
  smoke(env, p, 22.8, 4.6, -20.6)
  scatterSkerries(p, [
    [-30, -55, 9],
    [14, -72, 8],
    [52, -48, 9],
    [-58, -26, 8],
  ])
  buoys(p, [
    [5, -24],
    [-13, -38],
  ])
}

function skerries(p, env) {
  scatterSkerries(p, [
    [-20, -22, 6],
    [24, -34, 8],
    [-38, -52, 11],
    [4, -60, 7],
    [42, -14, 6],
    [-30, 2, 4],
    [52, -62, 12],
  ])
  cabinShore(p, 16, -20, -0.35)
  cabinShore(p, -26, -40, 0.4)
  smoke(env, p, -25.2, 4.6, -40.6)
  granite(p, -9, -7, 2.8, 0.8, 2)
  granite(p, 11, -5, 1.9, 0.6, 5)
  buoys(p, [
    [-6, 4],
    [9, 7],
    [3, -14],
    [-13, -17],
  ])
  skiff(p, -15, -9, 0x7a2a28).rotation.y = 0.4
  skiff(p, 12.5, -12, 0x2e5a7a).rotation.y = -0.7
  reeds(p, [-14, -8, -9, -4], 260, { h: 1 })
  env.tick.push(ducks(p, [-3, 0, 6], 5))
}

// Along the quay the camera walks at z = -2.1, so things stand at the walls and at the water's edge.
function quay(p, env) {
  const y = 0.447
  const rand = rng(161)
  for (let x = -46; x <= 46; x += 3.4) {
    const pick = Math.floor(rand() * 6),
      z = -4.55 - rand() * 0.3
    if (pick === 0) {
      crate(p, x, y, z, 0.6, rand())
      crate(p, x + 0.1, y + 0.44, z, 0.44, rand())
    } else if (pick === 1) {
      barrel(p, x, y, z, 0x6a4a2c)
      barrel(p, x + 0.65, y, z - 0.1, 0x3a4a5a)
    } else if (pick === 2) bicycle(p, x, z - 0.15, 0.06, y)
    else if (pick === 3) bench(p, x, z, 0, y)
    else if (pick === 4) {
      coil(p, x, y, z + 0.1, 0.3)
      bucket(p, x + 0.6, y, z)
    } else woodpile(p, x, z - 0.2, 0, y)
  }
  for (let x = -44; x <= 44; x += 5) {
    drum(p, iron, x + 2.4, y + 0.14, -0.42, 0.09, 0.28)
    oval(p, iron, x + 2.4, y + 0.3, -0.42, 0.13, 0.06, 0.13)
    coil(p, x + 2.9, y, -0.55, 0.16)
    if (x % 2 === 0) ladder(p, x + 1.2, -0.55, -0.02, 1.15)
  }
  // nets hung to dry between poles
  for (const x of [-24, 9]) {
    for (const s of [0, 3.6]) drum(p, oak, x + s, y + 0.8, -1.05, 0.05, 1.6)
    for (let i = 0; i <= 18; i++) rod(p, 0x5a6a58, 0.005, [x + i * 0.2, y + 1.55, -1.05], [x + i * 0.2 + 0.25, y + 0.55, -1.0])
    for (let i = 0; i <= 18; i++) rod(p, 0x5a6a58, 0.005, [x + i * 0.2 + 0.25, y + 1.55, -1.05], [x + i * 0.2, y + 0.55, -1.0])
    for (let i = 0; i < 9; i++) oval(p, i % 2 ? red : cream, x + 0.2 + i * 0.4, y + 1.6, -1.05, 0.08)
  }
  for (let i = 0; i < 60; i++) slab(p, 0x5a3a24, -47 + i * 1.6, y + 0.002, -2.6 - (i % 5) * 0.3, 1.2, 0.002, 0.012)
  stones(p, [-46, 46, -5.2, -0.3], 700, { r: 0.022, y })
  for (let i = -5; i <= 5; i++) {
    skiff(p, i * 8.6 + 3, 1.3, [0x30414d, 0x7a2a28, 0x2f5a3a, cream][(i + 5) % 4]).rotation.y = 0.06 * sin(i * 3)
  }
  scatterSkerries(p, [
    [-30, 52, 9],
    [26, 66, 11],
    [62, 30, 8],
  ])
  env.tick.push(flock(p, [-4, 8, 6], 12, { radius: 13, size: 0.45 }))
  env.tick.push(ducks(p, [-8, 0, 3], 7))
}

function eagleBay(p, env) {
  buoys(p, [
    [-24, 4],
    [-8, 14],
    [16, 12],
    [38, -4],
    [-40, -18],
  ])
  scatterSkerries(p, [
    [-62, 4, 9],
    [64, -8, 8],
    [-30, 28, 4],
    [40, 30, 5],
  ])
  reeds(p, [12, 26, 16, 24], 500, { h: 1.2 })
  env.tick.push(flock(p, [8, 17, -20], 14, { radius: 20, size: 0.8 }))
}

function drift(p, env) {
  // joints, rust and lamps on the bridge, and a working bay under it
  for (let x = -168; x <= 168; x += 6) {
    slab(p, iron, x, 7.605, 0, 0.09, 0.012, 8.6)
    for (const s of [-1, 1]) {
      slab(p, 0x5a3a28, x + 1.3, 6.95, s * 5.28, 0.16, 0.5, 0.03)
      drum(p, iron, x + 3, 7.5, s * 5.0, 0.12, 0.16)
    }
  }
  for (const s of [-1, 1]) instances(p, new T.BoxGeometry(), iron, 340, (o, i) => {
    o.position.set(i - 170, 7.86, s * 4.34)
    o.scale.set(0.14, 0.12, 0.2)
  })
  buoys(p, [
    [-30, -34],
    [-8, -52],
    [22, -30],
    [52, -60],
    [-55, -55],
    [10, 26],
    [-22, 40],
  ])
  const boats = [
    [-20, -44, cream],
    [16, -52, 0x7a2a28],
    [44, -34, 0x30414d],
    [-42, 22, 0x2f5a3a],
    [28, 34, 0x7a2a28],
  ].map(([x, z, c], i) => {
    const b = skiff(p, x, z, c)
    b.rotation.y = i * 1.7
    b.scale.setScalar(1.3)
    return b
  })
  env.tick.push((t) => boats.forEach((b, i) => (b.position.y = 0.06 * sin(t * 1.3 + i))))
  scatterSkerries(p, [
    [-48, 30, 7],
    [34, 56, 9],
    [-8, 70, 10],
    [70, -30, 7],
    [-88, -24, 8],
  ])
  cabinShore(p, -34, 44, 2.6)
  env.tick.push(flock(p, [-12, 17, -30], 16, { radius: 22, size: 0.9 }))
}

function reef(p) {
  // what was in the gardens when the water came
  const car = node(p, -4.6, -0.14, 0.4)
  car.rotation.set(0.05, 0.55, 0.09)
  oldCar(car, 'volvo', 0x4a5a58)
  bicycle(p, 4.6, 1.2, 0.4, -0.05, 0x5a6a5a)
  mailbox(p, -1.4, 0.6, 0x4a5a3a).rotation.z = 0.2
  mailbox(p, 5.8, -2.4, 0x6a3a2a).rotation.z = -0.14
  fence(p, [-12, -3.5], [-3, -2.2], { m: finish(0x9ab0a4, 0.8) })
  fence(p, [4, -2.6], [13, -4], { m: finish(0x9ab0a4, 0.8) })
  flagpole(p, 8.4, -6, 8).rotation.z = 0.08
  const lamp = node(p, -7.4, 0, -4)
  drum(lamp, iron, 0, 2.2, 0, 0.07, 4.4)
  oval(lamp, lit(0xffd9a0, 1.6), 0, 4.55, 0, 0.19, 0.24, 0.19)
  light(lamp, 0xffc070, 9, 0, 4.4, 0.4)
  bench(p, 1.3, -4.4, 0.1)
  crate(p, -2.6, 0, 2.4, 0.5, 0.7)
  barrel(p, 3.3, 0, 2.8, 0x5a4a38)
  const anchor = node(p, -0.4, 0.05, 3.4)
  anchor.rotation.set(-1.25, 0.4, 0)
  rod(anchor, iron, 0.05, [0, 0, 0], [0, 1.1, 0])
  rod(anchor, iron, 0.04, [-0.28, 0.92, 0], [0.28, 0.92, 0])
  tube(anchor, iron, 0.05, [-0.45, 0.34, 0], [-0.26, 0.05, 0], [0, -0.02, 0], [0.26, 0.05, 0], [0.45, 0.34, 0])
  hoop(anchor, iron, 0, 1.2, 0, 0.1, 0.025)
  stones(p, [-13, 13, -9, 7], 900, { r: 0.07, color: 0xb9b09a })
  tufts(p, [-12, 12, -6, 6], 900, { h: 0.45, color: 0x3a6a4a, seed: 171 })
  papers(p, [-5, 5, -3, 4], 18, { y: 0.02 })
}

function city(p) {
  // the arcade's last evening: luggage, stalls and chairs along the glass
  const rand = rng(181)
  for (let i = 0; i < 9; i++) {
    const s = i % 2 ? 1 : -1,
      z = 2.6 - i * 3.1
    const q = node(p, s * 1.95, 0, z)
    const pick = i % 4
    if (pick === 0) {
      slab(q, 0x6a3a26, 0, 0.17, 0, 0.22, 0.34, 0.55, 0.05).rotation.y = rand() * 0.5
      slab(q, 0x3a4a5a, 0.05, 0.43, 0.04, 0.2, 0.18, 0.42, 0.04).rotation.y = -0.3
    } else if (pick === 1) {
      drum(q, brass, 0, 0.36, 0, 0.025, 0.72)
      drum(q, 0x3c1f18, 0, 0.73, 0, 0.27, 0.035)
      cup(q, 0.02, 0.75, 0, rand() * 6)
      for (const a of [-0.45, 0.45]) {
        slab(q, 0x3c1f18, 0, 0.44, a, 0.3, 0.04, 0.3)
        for (const x of [-0.12, 0.12]) for (const b of [-0.12, 0.12]) rod(q, brass, 0.014, [x, 0, a + b], [x, 0.44, a + b])
        slab(q, 0x3c1f18, 0, 0.7, a + Math.sign(a) * 0.14, 0.3, 0.42, 0.03)
      }
    } else if (pick === 2) {
      crate(q, 0, 0, 0, 0.42, rand())
      for (let k = 0; k < 5; k++) drum(q, 0x23381f, -0.12 + k * 0.06, 0.5, 0.05 * sin(k * 3), 0.025, 0.2)
    } else {
      drum(q, iron, 0, 0.7, 0, 0.03, 1.4)
      slab(q, 0x10181a, 0, 1.55, 0, 0.08, 0.5, 0.7, 0.02)
      type(q, 'UTGÅNG →', 0.62, 0.15, -s * 0.045, 1.66, 0, '#e9c46a', '#10181a').rotation.y = (-s * PI) / 2
    }
  }
  papers(p, [-1.9, 1.9, -20, 5], 60, { y: 0.012, w: 0.16, h: 0.22, color: 0x9aa8a4 })
  stones(p, [-2.2, 2.2, -22, 6], 220, { r: 0.022, color: 0x4a5a54 })
  tufts(p, [1.9, 2.25, -26, 4], 220, { h: 0.5, color: 0x2a5a44, seed: 183 })
  tufts(p, [-2.25, -1.9, -26, 4], 220, { h: 0.5, color: 0x2a5a44, seed: 185 })
}

function skytrain(p, env) {
  // the bridge's catenary, signals and walkway, and company in the sky
  for (let i = -6; i <= 6; i++) {
    const x = i * 18 + 9
    for (const s of [-1, 1]) {
      drum(p, iron, x, 11, s * 3.6, 0.09, 6)
      oval(p, lit(i % 3 ? 0x5dd88a : 0xffb23a, 1.5), x, 9.6, s * 3.6, 0.12)
    }
    slab(p, iron, x, 13.6, 0, 0.1, 0.12, 7.3)
    rod(p, iron, 0.02, [x, 13.6, 0], [x, 12.7, 0])
  }
  for (const y of [12.7, 13.1]) rod(p, black, 0.012, [-117, y, 0], [117, y, 0])
  for (const s of [-1, 1]) {
    slab(p, steel, 0, 9.05, s * 3.92, 234, 0.05, 0.05)
    instances(p, new T.BoxGeometry(), iron, 240, (o, i) => {
      o.position.set(i - 120, 8.55, s * 3.92)
      o.scale.set(0.05, 1, 0.05)
    })
  }
  env.tick.push(flock(p, [-6, 20, -24], 16, { radius: 24, color: 0x2a2630, size: 0.8 }))
  env.tick.push(flock(p, [24, 12, 18], 7, { radius: 9, color: 0x2a2630, size: 0.45 }))
}

export const water = {
  inlet,
  skyfish,
  hold,
  tide,
  lampposts,
  midnight,
  shower,
  skerries,
  quay,
  eagle: eagleBay,
  drift,
  reef,
  city,
  skytrain,
}
