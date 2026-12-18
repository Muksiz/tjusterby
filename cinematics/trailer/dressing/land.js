// Outdoors on dry land: what stands by the roads, in the grass and behind the things we look at.
import {
  tufts,
  stones,
  blooms,
  shrub,
  fence,
  wear,
  bin,
  bench,
  crate,
  barrel,
  bucket,
  cone,
  hayBale,
  woodpile,
  mailbox,
  flagpole,
  bicycle,
  ducks,
  flock,
} from '../art/kit.js'
import { ripples } from '../art/weather.js'
import { house, logSauna, granite, postboxes } from '../art/village.js'
import { birch, spruceGeometry, conifer } from '../art/trees.js'
import { bottle, carafe, napkin, bread } from '../art/props.js'
import { candle } from '../art/table.js'
import { auto } from '../art/transport.js'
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
  cream,
  black,
  red,
  iron,
  steel,
  oak,
} from '../art/workshop.js'

const box = new T.BoxGeometry()

function spruces(p, area, n, h = [6, 12], seed = 3, y = 0) {
  const rand = rng(seed)
  instances(p, spruceGeometry((seed % 7) + 1), conifer, n, (o) => {
    const [x0, x1, z0, z1] = area
    o.position.set(x0 + rand() * (x1 - x0), y, z0 + rand() * (z1 - z0))
    o.scale.setScalar(h[0] + rand() * (h[1] - h[0]))
    o.rotation.y = rand() * tau
    return new T.Color().setScalar(0.8 + 0.5 * rand())
  })
}
// Poles with sagging wires, along x.
function powerline(p, x0, x1, z, h = 7.5, step = 18) {
  for (let x = x0; x <= x1; x += step) {
    drum(p, oak, x, h / 2, z, 0.11, h)
    slab(p, oak, x, h - 0.3, z, 0.1, 0.1, 1.3)
    for (const s of [-0.55, 0.55]) {
      drum(p, cream, x, h - 0.17, z + s, 0.04, 0.14)
      if (x + step <= x1)
        tube(p, black, 0.012, ...range(8, (j) => [x + (step * j) / 7, h - 0.1 - 2.2 * (j / 7) * (1 - j / 7), z + s]))
    }
  }
}
// A red barn with white corners.
function barn(p, x, z, turn = 0) {
  const q = node(p, x, 0, z)
  q.rotation.y = turn
  const boards = surfaceMat(0x7a2c22, 'oak', 3, 0.9)
  slab(q, boards, 0, 1.8, 0, 9, 3.6, 5.5)
  const gable = new T.Shape()
  gable.moveTo(-2.75, 0)
  gable.lineTo(0, 1.8)
  gable.lineTo(2.75, 0)
  form(q, new T.ExtrudeGeometry(gable, { depth: 9, bevelEnabled: false }).rotateY(PI / 2), boards, -4.5, 3.6, 0)
  for (const s of [-1, 1]) {
    slab(q, finish(0x45484a, 0.5, 0.4), 0, 4.55, s * 1.56, 9.5, 0.08, 3.5).rotation.x = s * 0.58
    for (const a of [-1, 1]) slab(q, cream, a * 4.5, 1.8, s * 2.76, 0.18, 3.6, 0.12)
    for (const x1 of [-2.4, 2.4]) slab(q, cream, x1, 2.2, s * 2.77, 0.9, 0.7, 0.05)
  }
  slab(q, finish(0x3a1a14, 0.9), 0, 1.3, 2.77, 2.4, 2.6, 0.04)
  for (const s of [-1, 1]) rod(q, cream, 0.05, [s * 1.1, 0.1, 2.83], [-s * 1.1, 2.5, 2.83])
  return q
}
function meadowEdge(p, area, seed = 7, n = 700) {
  tufts(p, area, n, { h: 0.3, seed })
  blooms(p, area, Math.floor(n / 4), { h: 0.34, seed: seed + 1 })
}

function embers(p, env) {
  // the grill's legs and lid, tongs, more sausages, and the picnic behind it
  for (let i = 0; i < 3; i++) {
    const a = (i * tau) / 3 + 0.5
    rod(p, iron, 0.022, [0.3 * cos(a), 0.66, 0.3 * sin(a)], [0.5 * cos(a), 0, 0.5 * sin(a)])
  }
  hoop(p, steel, 0, 0.836, 0, 0.47, 0.012, 'y')
  const skin = surfaceMat(0x9a3a18, 'sausage', 1, 0.3, 0.001)
  for (const [x, z, a] of [
    [-0.28, -0.14, 0.3],
    [-0.2, -0.27, 0.1],
    [0.27, -0.18, -0.4],
    [0.22, 0.08, 1.2],
  ]) {
    const s = node(p, x, 0.875, z)
    s.rotation.y = a
    tube(s, skin, 0.024, [-0.08, 0.008, 0], [0, -0.002, 0], [0.08, 0.008, 0])
    for (const e of [-1, 1]) oval(s, skin, e * 0.08, 0.008, 0, 0.024)
  }
  // a garden table with the rest of the food
  const table = node(p, -1.4, 0, -3)
  table.rotation.y = 0.25
  for (let i = 0; i < 6; i++) slab(table, oak, 0, 0.75, -0.38 + i * 0.15, 2, 0.04, 0.13)
  for (const a of [-0.8, 0.8]) for (const b of [-0.3, 0.3]) rod(table, oak, 0.035, [a, 0, b * 1.3], [a, 0.73, b])
  drum(table, 0xd9a018, -0.5, 0.87, 0, 0.055, 0.2)
  drum(table, red, -0.36, 0.89, 0.08, 0.05, 0.24)
  drum(table, cream, -0.36, 1.03, 0.08, 0.02, 0.05)
  bread(table, 0.1, 0.77, 0)
  bottle(table, 0.55, 0.77, -0.1)
  bottle(table, 0.68, 0.77, 0.12, 0x5a3718)
  for (let i = 0; i < 4; i++) drum(table, cream, 0.3, 0.776 + i * 0.012, 0.22, 0.13, 0.008)
  bench(p, -1.3, -3.8, 0.25)
  bucket(p, 1.1, 0, -1.6)
  woodpile(p, 2.6, -5, -0.3)
  logSauna(p, -8, -20).rotation.y = 0.5
  house(p, 11, -28, 3, true).rotation.y = -0.4
  for (const [x, z, h] of [
    [-4.5, -9, 8],
    [5, -12, 9],
    [-11, -16, 10],
    [2, -22, 8],
  ])
    birch(p, x, z, h)
  fence(p, [-12, -11], [12, -12])
  meadowEdge(p, [-9, 9, -11, 0], 5, 1100)
  const smoke = range(14, () => mist(p, 0x8f8a84, 0, 0.9, 0, 0.1, 0.1, 0.05))
  env.tick.push((t) =>
    smoke.forEach((m, i) => {
      const a = (i / 14 + t * 0.3) % 1
      m.position.set(0.12 * sin(i * 7) + 0.25 * a * a, 0.86 + a * 0.6, -0.1 * cos(i * 3))
      m.scale.setScalar(0.05 + 0.24 * a)
      m.material.opacity = 0.07 * (1 - a)
    }),
  )
}

function bovine(p, env) {
  meadowEdge(p, [-9, 9, -12, 1.2], 11, 1500)
  stones(p, [-8, 8, -10, 1], 60, { r: 0.06 })
  // the water trough, churns and salt lick
  const trough = node(p, 2.6, 0, -2.6)
  trough.rotation.y = -0.2
  const zinc = finish(0x9aa1a4, 0.35, 0.7)
  slab(trough, zinc, 0, 0.3, 0, 1.6, 0.4, 0.7, 0.14)
  slab(trough, finish(0x28424a, 0.05, 0.4), 0, 0.505, 0, 1.46, 0.01, 0.56, 0.004)
  for (const s of [-0.6, 0.6]) slab(trough, iron, s, 0.06, 0, 0.09, 0.14, 0.76)
  for (const [x, z] of [
    [-2.6, -3.1],
    [-2.95, -2.9],
    [-2.75, -2.65],
  ]) {
    drum(p, zinc, x, 0.28, z, 0.15, 0.56)
    drum(p, zinc, x, 0.64, z, 0.085, 0.16)
    drum(p, iron, x, 0.73, z, 0.1, 0.03)
    for (const y of [0.1, 0.46]) hoop(p, iron, x, y, z, 0.152, 0.008, 'y')
  }
  hayBale(p, 5.8, -5.5, 0.4)
  hayBale(p, 7.1, -5.2, -0.2)
  barn(p, -13, -25, 0.35)
  house(p, 12, -30, 1).rotation.y = -0.3
  for (const [x, z, h] of [
    [-9, -15, 9],
    [-6.5, -18, 8],
    [8, -17, 10],
    [15, -19, 9],
    [2, -24, 8],
  ])
    birch(p, x, z, h)
  fence(p, [-20, -13], [20, -14])
  shrub(p, -6, -4.4, 0.8)
  shrub(p, 6.5, -3.9, 0.6)
  env.tick.push(flock(p, [0, 7, -22], 6, { radius: 7, color: 0x2a2a2c, size: 0.35 }))
}

function blockade(p, env) {
  // placards, cones, a burning oil drum, bales across the slip and the fields beyond
  const placards = [
    ['RÖR INTE ÅKERN', -2.4, -4.0],
    ['VI ODLAR, NI ÅKER', 1.2, 4.75],
  ]
  for (const [words, x, z] of placards) {
    const q = node(p, x, 0, z)
    q.rotation.y = PI / 2 + (z > 0 ? 0.25 : -0.2)
    for (const s of [-0.65, 0.65]) rod(q, oak, 0.035, [s, 0, -0.04], [s, 1.5, -0.04])
    slab(q, 0xd9d2bc, 0, 1.3, -0.01, 1.75, 0.55, 0.035)
    type(q, words, 1.7, 0.43, 0, 1.3, 0.012, '#8a1c14', '#d9d2bc')
  }
  for (const [cx, cz] of [
    [3.5, 3.2],
    [3.1, 1.6],
    [3.6, -0.2],
    [3.2, -1.9],
    [3.7, -3.5],
  ])
    cone(p, cx, cz, 0.06)
  const drumAt = node(p, -0.4, 0.06, -3.2)
  barrel(drumAt, 0, 0, 0, 0x4a3028, 0.32, 0.85)
  const glow = mist(drumAt, 0xff7a22, 0, 1.05, 0, 0.9, 1.0, 0.56)
  glow.material.blending = T.AdditiveBlending
  const lamp = light(drumAt, 0xff6a14, 5.2, 0, 1.2, 0)
  const tongues = range(9, (i) => oval(drumAt, lit(i % 2 ? 0xff8a22 : 0xffc45a, 1.55), 0.15 * sin(i * 2.4), 0.95, 0.15 * cos(i * 2.4), 0.05, 0.17, 0.05))
  env.tick.push((t) => {
    tongues.forEach((f, i) => (f.scale.y = 0.14 + 0.08 * sin(t * 11 + i * 2)))
    lamp.intensity = 5.2 + 1.2 * sin(t * 17)
  })
  crate(p, 0.4, 0.06, -2.7, 0.45, 0.4)
  drum(p, red, 0.4, 0.66, -2.7, 0.07, 0.3)
  drum(p, steel, 0.4, 0.84, -2.7, 0.055, 0.07)
  for (let i = 0; i < 24; i++)
    hayBale(p, -6 - 11 * i - 4 * sin(i), (i % 2 ? 1 : -1) * (19 + 7 * cos(i * 3)), i)
  barn(p, -46, 27, 0.5)
  barn(p, -28, -34, -0.3)
  house(p, -60, 24, 2).rotation.y = 1
  powerline(p, -120, 30, -19)
  fence(p, [-90, 8.5], [14, 8.5])
  fence(p, [-90, -16], [14, -16])
  meadowEdge(p, [-30, 14, 6, 9], 21, 700)
  meadowEdge(p, [-30, 14, -15, -13], 23, 600)
  // ploughed furrows either side
  const soil = surfaceMat(0x5a4230, 'earth', 3, 0.98, 0.05)
  for (const s of [-1, 1])
    for (let i = 0; i < 18; i++) slab(p, soil, -40, 0.03, s * (19 + i * 1.3), 130, 0.09, 0.62, 0.04)
  env.tick.push(flock(p, [-26, 11, 3], 11, { radius: 11, color: 0x1f1f22, size: 0.45 }))
}

function cutting(p, env) {
  const rand = rng(61)
  // rocks, stakes with ribbons, pipes, site huts and the men's things
  stones(p, [-55, 2, -7, 7], 700, { r: 0.13, color: 0x7a6a56 })
  stones(p, [-30, 3, 1.6, 5], 260, { r: 0.07, color: 0x6a5a48, seed: 4 })
  for (let i = 0; i < 14; i++) granite(p, -14 - rand() * 44, (i % 2 ? 1 : -1) * (5.6 + rand() * 1.6), 0.4 + rand() * 0.8, 0.3 + rand() * 0.5, i + 1)
  for (let i = 0; i < 24; i++) {
    const x = -3 - i * 2.6,
      z = i % 2 ? 7.2 : -5.2
    rod(p, cream, 0.025, [x, 0, z], [x, 1.1, z])
    slab(p, 0xd8531c, x + 0.09, 1.02, z, 0.18, 0.09, 0.006)
  }
  for (let i = 0; i < 9; i++)
    drum(p, finish(0x8a3a1e, 0.6), -27 - (i % 5) * 0.62 - (i >= 5 ? 0.31 : 0), 0.3 + (i >= 5 ? 0.53 : 0), -5.2, 0.3, 4.5, 'z')
  for (const [x, c] of [
    [-44, 0x6b7a84],
    [-51, 0x8a6a2a],
  ]) {
    const hut = node(p, x, 0, -5.2)
    slab(hut, c, 0, 1.35, 0, 6, 2.6, 2.6, 0.05)
    for (let i = 0; i < 20; i++) slab(hut, iron, -2.85 + i * 0.3, 1.35, 1.32, 0.05, 2.45, 0.03)
    slab(hut, black, -1.6, 1.05, 1.34, 0.9, 1.95, 0.02)
    for (const a of [0.3, 1.9]) slab(hut, lit(0xffdca0, 0.8), a, 1.6, 1.34, 0.9, 0.7, 0.02)
    slab(hut, iron, 0, 2.72, 0, 6.2, 0.14, 2.8)
  }
  for (let i = 0; i < 8; i++) cone(p, -19 - i * 1.7, 2.5)
  barrel(p, -21, 0, 5.4, 0x23477a)
  barrel(p, -21.8, 0, 5.8, 0x9b291d)
  // stumps and brush where the forest was cleared, along both rims
  for (const s of [-1, 1])
    for (let i = 0; i < 90; i++) {
      const x = 30 - rand() * 190,
        z = s * (17.6 + rand() * 3)
      if (i % 3) shrub(p, x, z, 0.5 + rand() * 0.7, 0x4a5a28, 6.5)
      else {
        drum(p, 0x5a4028, x, 6.8, z, 0.22 + rand() * 0.14, 0.6)
        drum(p, 0xc7a26a, x, 7.11, z, 0.2, 0.03)
      }
    }
  env.tick.push(flock(p, [-20, 12, 0], 8, { radius: 12, color: 0x222224, size: 0.5 }))
}

function feast(p, env) {
  const t0 = node(p, 0, 0.78, 0)
  for (let i = 0; i < 18; i++)
    for (const s of [-1, 1]) {
      const z = 0.5 - 1.5 * i
      napkin(t0, s * 0.64, 0, z + 0.3, i % 2 ? 0xf1e8d4 : 0x6a7a5a, 0.1 * sin(i * 3 + s))
      if (i % 2) drum(t0, 0xb9c4c4, s * 0.34, 0.06, z - 0.5, 0.035, 0.12)
    }
  for (let i = 0; i < 9; i++) {
    const z = -0.1 - 3 * i
    bread(t0, -0.16, 0, z)
    carafe(t0, 0.16, 0, z - 0.45)
    bottle(t0, 0.02, 0, z - 1.3, i % 2 ? 0x23381f : 0x5a2a18)
    candle(t0, -0.2, z - 1.9, false)
    candle(t0, 0.2, z - 1.9, false)
    // fruit in a bowl
    drum(t0, cream, 0, 0.025, z - 2.4, 0.13, 0.05)
    for (let k = 0; k < 9; k++)
      oval(t0, [0x9b291d, 0xd9bb3e, 0x6a8a2c][k % 3], 0.07 * sin(k * 2.4), 0.07 + 0.015 * (k % 2), z - 2.4 + 0.07 * cos(k * 2.4), 0.04)
  }
  // the garden round it
  meadowEdge(p, [-7, -1.9, -30, 5], 31, 1600)
  meadowEdge(p, [1.9, 7, -30, 5], 33, 1600)
  for (const s of [-1, 1]) {
    fence(p, [s * 8, 6], [s * 8, -34])
    for (let i = 0; i < 5; i++) birch(p, s * (5.6 + (i % 2)), -3 - i * 7.5, 6.5 + 1.5 * sin(i * 3 + s))
    for (let i = 0; i < 9; i++) shrub(p, s * (7.2 + 0.4 * sin(i * 5)), 3 - i * 4.2, 0.9, i % 3 ? 0x3f5a28 : 0x56604a)
  }
  fence(p, [-8, -34], [8, -34])
  house(p, -16, -44, 0).rotation.y = 0.25
  house(p, 17, -40, 4).rotation.y = -0.3
  flagpole(p, -6.4, -22, 8)
  bicycle(p, 3.6, -9, 1.3)
  woodpile(p, -6.6, -12, PI / 2)
  env.tick.push(flock(p, [0, 6.5, -26], 7, { radius: 6, color: 0x2a2a2c, size: 0.28 }))
}

function carpark(p, env) {
  const rand = rng(44)
  // more cars in their bays, kerbs, planters, bins, benches and the litter of a day's trade
  for (const [i, [bay, z]] of [
    [-10, 4.6],
    [-6, -7.6],
    [-3, -7.6],
    [3, -7.6],
    [7, 4.6],
    [9, -7.6],
    [-12, -7.6],
  ].entries()) {
    const { car } = auto(p, i + 1, i % 3 === 2 ? 'golf' : 'saloon')
    car.position.set(bay * 2.7 + 1.35, 0.03, z)
    car.rotation.y = PI / 2 + 0.03 * sin(i * 5)
  }
  const concrete = surfaceMat(0x8f8c84, 'stucco', 3, 0.9, 0.01)
  slab(p, concrete, 0, 0.09, -20.6, 70, 0.16, 2.2)
  for (let x = -30; x <= 30; x += 7.5) {
    slab(p, concrete, x, 0.36, -20.4, 1.5, 0.45, 0.8, 0.05)
    shrub(p, x, -20.4, 0.45, 0x38522a, 0.55)
    drum(p, iron, x + 2.2, 0.5, -19.7, 0.07, 1)
    drum(p, lit(0xd9b56a, 0.8), x + 2.2, 0.94, -19.7, 0.075, 0.08)
  }
  for (const x of [-18, -4.5, 12]) bin(p, x, -20, 0x3d5a45, 0.17)
  bench(p, -13.5, -20.6, 0, 0.17)
  bench(p, 17.5, -20.6, 0, 0.17)
  bicycle(p, -10.4, -20.5, 0.1, 0.17)
  bicycle(p, -9.6, -20.5, 0.05, 0.17, 0x7a2a28)
  // pallets and compost sacks outside the builders' merchant
  for (let i = 0; i < 5; i++) slab(p, 0x9a7646, 6.2 + (i % 2) * 0.05, 0.25 + i * 0.14, -20.6, 1.2, 0.11, 0.9)
  for (let i = 0; i < 8; i++) slab(p, i % 2 ? 0x2f5a3a : 0x6a4a2c, 9 + (i % 4) * 0.62, 0.32 + Math.floor(i / 4) * 0.24, -20.6, 0.58, 0.22, 0.85, 0.1)
  // manholes, puddles, litter and grit
  for (let i = 0; i < 9; i++) drum(p, iron, -18 + rand() * 36, 0.031, -12 + rand() * 24, 0.34, 0.006)
  instances(p, box, finish(0xc9c4b4, 0.9), 90, (o) => {
    o.position.set(-20 + rand() * 40, 0.035, -18 + rand() * 33)
    o.scale.set(0.05 + rand() * 0.1, 0.006, 0.04 + rand() * 0.07)
    o.rotation.y = rand() * 3
  })
  stones(p, [-24, 24, -19, 16], 700, { r: 0.018, color: 0x55565a, y: 0.02 })
  for (const x of [-27, -24.6, -22.2]) flagpole(p, x, -19.4, 8)
  env.tick.push(flock(p, [2, 9, -18], 5, { radius: 8, size: 0.35 }))
}

function cruise(p, env) {
  wear(p, 190, 7.4, { alongZ: true, z: -55, y: 0.025 })
  tufts(p, [-9, -3.9, -70, 14], 2600, { h: 0.34, color: 0x4a5a2a, seed: 61 })
  tufts(p, [3.9, 7.5, -70, 18], 1500, { h: 0.2, color: 0x4a5a2a, seed: 63 })
  stones(p, [3.8, 9, -30, 18], 300, { r: 0.05, color: 0x5a524a })
  // gardens: fences, hedges, post boxes, flagpoles and woodpiles
  for (let i = 0; i < 6; i++) fence(p, [-10, 8 - i * 17], [-10, -5 - i * 17], { m: finish(0xb9b4a8, 0.8) })
  for (let i = 0; i < 44; i++) if (i % 9 > 1) shrub(p, -11 - 0.3 * sin(i), 6 - i * 2.1, 0.8, 0x33461f)
  postboxes(p, -5.2, -13).rotation.y = PI / 2
  mailbox(p, -5.1, 4, 0x7a1f1a)
  mailbox(p, -5.1, -46)
  flagpole(p, -12.5, -36, 10)
  woodpile(p, -13, -10, PI / 2)
  bicycle(p, -7.2, -27, 1.4)
  for (let i = 0; i < 9; i++) {
    const z = 14 - i * 17
    drum(p, oak, 14, 3.75, z, 0.11, 7.5)
    for (const s of [-0.55, 0.55])
      if (i < 8) tube(p, black, 0.012, ...range(8, (j) => [14 + s, 7.4 - 2.2 * (j / 7) * (1 - j / 7), z - (17 * j) / 7]))
    slab(p, oak, 14, 7.2, z, 1.3, 0.1, 0.1)
  }
  // lit windows far off, and bats' stand-ins: crows disturbed by the engines
  env.tick.push(flock(p, [-12, 11, -40], 9, { radius: 10, color: 0x0c0808, size: 0.4, speed: 0.4 }))
}

function snigel(p) {
  // the forecourt's furniture
  for (const x of [-5, 0, 5])
    for (const s of [-1.02, 1.02]) {
      drum(p, 0xd9a018, x + s, 0.55, 3.2, 0.07, 0.9)
      drum(p, black, x + s, 0.86, 3.2, 0.073, 0.12)
      bin(p, x + s * 0.9, 0.55, 0x7a2a28)
      bucket(p, x - s * 0.85, 0.05, 2.45, 0x4a5a6a)
    }
  // the air pump, firewood and gas by the windows, newspapers and the ice cream board
  const air = node(p, 9.6, 0, -1.6)
  slab(air, 0xd9a018, 0, 0.6, 0, 0.45, 1.2, 0.34, 0.06)
  drum(air, cream, 0, 0.98, 0.18, 0.14, 0.03, 'z')
  tube(air, black, 0.018, [0.2, 0.9, 0.18], [0.45, 0.4, 0.3], [0.2, 0.08, 0.6], [-0.2, 0.2, 0.3])
  type(air, 'LUFT', 0.4, 0.14, 0, 1.36, 0.02, '#20262c', '#ffd24a')
  for (let i = 0; i < 16; i++) slab(p, i % 2 ? 0x9a7646 : 0x8a6a40, -8.7 + (i % 4) * 0.46, 0.2 + Math.floor(i / 4) * 0.3, -2.9, 0.42, 0.28, 0.4, 0.09)
  type(p, 'VED 8€', 0.9, 0.3, -8, 1.55, -2.9, '#20262c', '#e8dfa8')
  slab(p, iron, 8.3, 0.7, -3.05, 1.5, 1.4, 0.5, 0.02)
  for (let i = 0; i < 10; i++) {
    drum(p, i % 2 ? 0x23477a : 0x9b291d, 7.75 + (i % 5) * 0.27, 0.34 + Math.floor(i / 5) * 0.66, -2.85, 0.11, 0.46)
    drum(p, steel, 7.75 + (i % 5) * 0.27, 0.62 + Math.floor(i / 5) * 0.66, -2.85, 0.045, 0.09)
  }
  const board = node(p, -3.1, 0, -1.7)
  board.rotation.y = 0.25
  slab(board, 0xf1ead8, 0, 0.62, 0, 0.7, 1, 0.05)
  type(board, 'GLASS', 0.6, 0.2, 0, 0.96, 0.03, '#9b291d', '#f1ead8')
  for (let i = 0; i < 3; i++) {
    form(board, new T.ConeGeometry(0.06, 0.24, 12).rotateX(PI), finish(0xc9a060, 0.8), -0.18 + i * 0.18, 0.46, 0.04)
    oval(board, [0xd98a8a, 0xf1e8c8, 0x6a3a22][i], -0.18 + i * 0.18, 0.62, 0.04, 0.07)
  }
  bench(p, 3.1, -2.6)
  // tyre stack, shopping baskets, drain channels, paint and a parked moped
  for (let i = 0; i < 4; i++) hoop(p, black, -10.6, 0.14 + i * 0.22, -1.2, 0.28, 0.11, 'y')
  for (let i = -20; i <= 20; i++) slab(p, iron, i * 0.45, 0.052, 4.4, 0.36, 0.008, 0.16)
  for (const x of [-7.5, -2.5, 2.5, 7.5]) slab(p, cream, x, 0.05, 1.6, 0.09, 0.006, 4.2)
  bicycle(p, 10.8, -2.4, 0.3, 0.05, 0x7a2a28)
  const rand = rng(9)
  stones(p, [-16, 16, 9, 17], 500, { r: 0.02, color: 0x6a6870, y: 0.04 })
  instances(p, new T.CircleGeometry(1, 14).rotateX(-PI / 2), finish(0x17161a, 0.1, 0.3), 16, (o, i) => {
    o.position.set(((i % 3) - 1) * 5 + (rand() - 0.5) * 2, 0.05 + i * 0.0002, 2.4 + rand() * 2)
    o.scale.set(0.15 + rand() * 0.5, 1, 0.1 + rand() * 0.3)
  }).castShadow = false
  for (const s of [-1, 1]) {
    meadowEdge(p, [s * 13, s * 21, -8, 14], 71 + s, 600)
    for (let i = 0; i < 4; i++) birch(p, s * (14 + 2 * (i % 2)), -4 - i * 4, 7 + i)
  }
}

function googol(p, env) {
  // the company's approach: flags, signs, a visitors' car park and the elk warning
  for (const x of [-30, -26, -22]) flagpole(p, x, -19, 10)
  const sign = node(p, -14, 0, -9)
  for (const s of [-1.6, 1.6]) drum(sign, steel, s, 1, 0, 0.07, 2)
  slab(sign, 0xf1f2ee, 0, 2.3, 0, 4.2, 1.3, 0.1, 0.03)
  type(sign, 'GOOGOL DATACENTER', 3.9, 0.55, 0, 2.55, 0.06, '#1a73e8', '#f1f2ee')
  type(sign, 'Obehöriga äga ej tillträde', 3.6, 0.42, 0, 1.98, 0.06, '#3a3d40', '#f1f2ee')
  const warn = node(p, 34, 0, -5.6)
  drum(warn, steel, 0, 0.9, 0, 0.05, 1.8)
  const tri = new T.Shape()
  tri.moveTo(-0.62, 0)
  tri.lineTo(0.62, 0)
  tri.lineTo(0, 1.07)
  form(warn, new T.ShapeGeometry(tri), finish(0xb4261a, 0.6, 0, { side: T.DoubleSide }), 0, 1.6, 0)
  form(warn, new T.ShapeGeometry(tri), finish(0xe8b81c, 0.6, 0, { side: T.DoubleSide }), 0, 1.76, 0.008).scale.setScalar(0.68)
  warn.rotation.y = -PI / 2
  for (let i = 0; i < 18; i++) {
    const x = -50 + i * 3 + (i > 8 ? 30 : 0)
    const { car } = auto(p, i, i % 4 === 3 ? 'golf' : 'saloon')
    car.position.set(x, 0.03, -15)
    car.rotation.y = i % 3 ? PI / 2 : -PI / 2
    slab(p, cream, x + 1.5, 0.04, -15, 0.09, 0.02, 4.8)
  }
  powerline(p, -90, 90, 9, 8)
  meadowEdge(p, [-60, 60, -10, -5.2], 81, 2200)
  meadowEdge(p, [-60, 60, 5.6, 8.4], 83, 1500)
  for (let i = 0; i < 40; i++) shrub(p, -64 + i * 3.3, -11.5 + sin(i * 7), 0.6 + 0.3 * cos(i), 0x3a5224)
  barn(p, -86, 26, 0.4)
  house(p, -48, 30, 1).rotation.y = 3
  house(p, 8, 34, 4).rotation.y = 3.3
  env.tick.push(flock(p, [20, 24, -40], 9, { radius: 20, size: 0.6 }))
}

function elk(p, env) {
  meadowEdge(p, [-30, 24, -9, -4.6], 91, 1800)
  spruces(p, [-60, 50, -38, -12], 260, [5, 11], 5)
  for (let i = -12; i < 12; i++) shrub(p, i * 2.3 + sin(i * 9), -7.4 - cos(i * 4), 0.55 + 0.3 * sin(i), 0x46602a)
  fence(p, [-34, -9.5], [30, -9.5])
  for (let i = 0; i < 9; i++) granite(p, -28 + i * 7 + sin(i) * 3, -10.8 - (i % 3), 1 + 0.6 * sin(i * 3), 0.7, i + 2)
  const warn = node(p, 6.5, 0, -4.8)
  drum(warn, steel, 0, 0.9, 0, 0.045, 1.8)
  slab(warn, 0xe8b81c, 0, 1.85, 0, 0.75, 0.75, 0.04, 0.02).rotation.z = PI / 4
  type(warn, 'ÄLG', 0.62, 0.24, 0, 1.85, 0.028, '#17181a', '#e8b81c')
  env.tick.push(flock(p, [0, 10, -20], 5, { radius: 8, color: 0x1f1f22, size: 0.4 }))
}

function convoy(p, env) {
  meadowEdge(p, [0, 60, 5.8, 12], 101, 1800)
  stones(p, [0, 60, 5.8, 10], 250, { r: 0.06 })
  fence(p, [-60, -7], [90, -7], { m: finish(0x9aa1a4, 0.4, 0.6), h: 1.4 })
  powerline(p, -40, 100, -11, 8)
  // pipe bridges and drums along the refinery road
  for (let i = 0; i < 4; i++) rod(p, finish(i % 2 ? 0x9aa1a4 : 0x8a3a1e, 0.5, 0.5), 0.16, [-30, 1.1 + i * 0.1, -14 - i * 0.55], [90, 1.1 + i * 0.1, -14 - i * 0.55])
  for (let x = -30; x <= 90; x += 4) slab(p, iron, x, 0.6, -14.8, 0.14, 1.2, 2.4)
  for (let i = 0; i < 22; i++) barrel(p, 4 + (i % 8) * 0.75 + (i > 7 ? 18 : 0) + (i > 15 ? 17 : 0), 0, -9 - (i % 3) * 0.6, [0x23477a, 0x9b291d, 0x2f5a3a][i % 3])
  for (let i = 0; i < 9; i++) shrub(p, 4 + i * 9, 12 + 2 * sin(i), 0.9)
  env.tick.push(flock(p, [20, 14, -12], 8, { radius: 14, size: 0.6 }))
}

function rush(p, env) {
  const rand = rng(111)
  // a patchwork of fields, barns, spruce woods, a pond and the grid's poles
  const crops = [0x9a8a3a, 0x6a7a2c, 0x8a6a3a, 0x58682a, 0xa89a58]
  for (let i = -5; i <= 5; i++)
    for (const s of [-1, 1]) {
      const q = slab(p, surfaceMat(crops[(i + 5 + (s > 0 ? 2 : 0)) % 5], 'earth', 12, 0.98, 0.02), i * 27, 0.015, s > 0 ? 50 + 6 * sin(i) : -74 + 5 * cos(i), 24, 0.03, 30)
      q.rotation.y = 0.12 * sin(i * 3 + s)
    }
  for (let i = 0; i < 26; i++) {
    const cx = -130 + rand() * 260,
      cz = (rand() < 0.5 ? -1 : 1) * (34 + rand() * 34)
    spruces(p, [cx - 6, cx + 6, cz - 5, cz + 5], 16, [5, 10], i + 2)
  }
  barn(p, -40, 34, 0.2)
  barn(p, 34, 38, -0.3)
  barn(p, 70, -52, 0.6)
  for (let i = 0; i < 8; i++) house(p, -70 + 19 * i, 30 + 5 * sin(i * 2), i, i % 3 === 0).rotation.y = PI + 0.2 * sin(i)
  powerline(p, -130, 130, 24, 8, 20)
  ripples(env, p, new T.CircleGeometry(1, 64).scale(17, 9, 1), 8, 0.07, 44, { size: 3, distortion: 1.2 })
  stones(p, [-90, 90, 6, 30], 500, { r: 0.3, color: 0x7a7468 })
  tufts(p, [-70, 60, 10, 55], 5000, { h: 0.6, seed: 113 })
  for (let i = 0; i < 20; i++) hayBale(p, -60 + rand() * 120, 30 + rand() * 24, rand() * 3)
  env.tick.push(flock(p, [-6, 22, 16], 10, { radius: 18, size: 0.8 }))
}

function homestead(p, env) {
  meadowEdge(p, [-24, 20, -9, 0], 121, 2200)
  meadowEdge(p, [-16, 12, 6, 18], 123, 1800)
  stones(p, [-30, 30, -28, -18], 200, { r: 0.12 })
  fence(p, [-38, -5], [-22, -6], { m: finish(0xd9d5c8, 0.8) })
  fence(p, [24, -7], [40, -6], { m: finish(0xd9d5c8, 0.8) })
  flagpole(p, -20.5, -9, 9.5)
  woodpile(p, 9.5, -17, 0.4)
  woodpile(p, -24.5, -17, -0.2)
  bicycle(p, -9.3, -10.5, 0.4)
  mailbox(p, 8.6, -4.8)
  for (const [x, z] of [
    [-19, -8],
    [-2, -11],
    [9, -8],
    [26, -11],
    [-26, 6],
    [8, 14],
    [13, 3],
  ])
    shrub(p, x, z, 0.9, 0x3a5426)
  // a sandpit, a swing and the washing line's basket
  slab(p, 0xc9a86a, -12.5, 0.08, -6.6, 2.4, 0.14, 2)
  bucket(p, -12, 0.14, -6.4, 0x9b291d)
  for (const s of [-1.4, 1.4]) for (const a of [-0.6, 0.6]) rod(p, red, 0.06, [24 + s, 0, -4 + a], [24 + s * 0.86, 2.5, -4])
  rod(p, red, 0.06, [22.8, 2.5, -4], [25.2, 2.5, -4])
  for (const s of [-0.3, 0.3]) rod(p, steel, 0.012, [24 + s, 2.5, -4], [24 + s, 0.65, -4])
  slab(p, oak, 24, 0.63, -4, 0.75, 0.05, 0.24)
  env.tick.push(flock(p, [-2, 13, -24], 9, { radius: 13, size: 0.4 }))
  env.tick.push(ducks(p, [1, 0, -43], 7))
}

// The model town is built at a fiftieth, so the gulls over it are too.
function diorama(p, env) {
  const k = 0.02
  for (const [x, y, z, n] of [
    [30, 44, -18, 7],
    [200, 34, -4, 6],
    [520, 38, 4, 7],
    [690, 38, 10, 10],
  ])
    env.tick.push(flock(p, [x * k, y * k, z * k], n, { radius: 16 * k, size: 2.0 * k, speed: 0.5 }))
}

// The roof of Googol's data centre: gratings, ducts, dishes, masts and hatches between the fans.
function cooling(p, env) {
  const roof = node(p, 0, 15.75, -44)
  const galv = finish(0x8d979c, 0.4, 0.6)
  for (const z of [-4.2, 0, 4.2]) {
    slab(roof, iron, 0, 0.12, z, 66, 0.06, 1.1)
    for (let x = -33; x <= 33; x += 0.55) slab(roof, galv, x, 0.16, z, 0.08, 0.03, 1.1)
  }
  for (let i = 0; i < 9; i++) {
    const x = -32 + i * 8
    slab(roof, galv, x, 0.55, 2.1, 1.1, 0.8, 3.2, 0.08)
    for (let j = 0; j < 7; j++) slab(roof, iron, x, 0.98, 0.9 + j * 0.4, 0.9, 0.04, 0.08)
    slab(roof, 0x6a747a, x + 3.4, 0.3, -2.1, 1.4, 0.55, 1.4, 0.06)
    hoop(roof, iron, x + 3.4, 0.6, -2.1, 0.4, 0.06, 'y')
    drum(roof, lit(0xff3a22, 2), x, 0.55, 11.6, 0.11, 0.14)
    drum(roof, galv, x, 0.25, 11.6, 0.04, 0.5)
  }
  for (let i = 0; i < 4; i++) rod(roof, finish(i % 2 ? 0x23477a : 0x8a3a1e, 0.45, 0.4), 0.17, [-33, 0.45 + i * 0.02, -11.4 - i * 0.45], [33, 0.45 + i * 0.02, -11.4 - i * 0.45])
  for (const x of [-31, 29]) {
    drum(roof, galv, x, 4, -7, 0.12, 8)
    for (let y = 2; y < 8; y += 1.1) slab(roof, galv, x, y, -7, 1.3 - y * 0.12, 0.05, 0.05)
    oval(roof, lit(0xff3a22, 3), x, 8.2, -7, 0.18)
    for (const s of [-1, 1]) rod(roof, iron, 0.02, [x, 7, -7], [x + s * 4, 0, -7])
  }
  for (const [x, z] of [
    [-27, 5],
    [-12, 6.5],
    [21, 5.5],
  ]) {
    drum(roof, galv, x, 0.6, z, 0.09, 1.2)
    form(roof, new T.SphereGeometry(1.1, 24, 10, 0, tau, 0, 0.8), finish(0xd9dcd8, 0.5, 0, { side: T.DoubleSide }), x, 2.3, z).rotation.x = -2.3
  }
  env.tick.push(flock(p, [-6, 25, -46], 9, { radius: 11, color: 0x1c1e28, size: 0.6 }))
}

export const land = {
  diorama,
  cooling,
  embers,
  bovine,
  blockade,
  cutting,
  feast,
  carpark,
  cruise,
  snigel,
  googol,
  elk,
  convoy,
  rush,
  homestead,
}
