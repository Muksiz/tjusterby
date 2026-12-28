// Process equipment on both sides of the hollow, in local plant coordinates.
// The upper plant's +y points down. Its front apron faces the camera along +z.
import * as T from 'three'
import { fabricate, rng } from '../arkivet-lib/fabrication.js'
import { PAINT as C } from '../arkivet-lib/oilkit.js'
import { column, frame, tank, chimney, pump, unit, exchanger, catwalk, airCooler } from '../arkivet-lib/oilunits.js'
import { group, box, cyl, bar, steel, dark, yellow, red, white } from '../arkivet-lib/model.js'
import { steam } from '../trailer2/art/fire.js'
import { shelf } from './cavern.js'

const { sin, cos, PI } = Math

// Use the same lamps for lens glints and baked pools of light. No per-frame
// lights on the hundreds of landings, or new materials for the different bulbs.
export function equipment(parent, lamps, build) {
  const pools = []
  const frames = fabricate(group(parent), s => {
    build(s)
    for (const { x, y, z, k, kind } of s.lamps) {
      const col = kind === 'red' ? [2, .06, .02] : kind === 'cool' ? [.42, .78, 1] : [1, .56, .19]
      const pos = new T.Vector3(x, y, z)
      lamps.push({ parent, pos, col, size: k * (kind === 'red' ? 2.4 : 1.22) })
      pools.push({ x, y, z, col, k })
    }
  }, { night: false })
  for (const mesh of frames.children) {
    const { position, color } = mesh.geometry.attributes
    if (!color) continue
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
      let r = .49, g = .64, b = .87
      for (const l of pools) {
        const d = (x - l.x) ** 2 + (y - l.y) ** 2 + (z - l.z) ** 2
        if (d >= 81) continue
        const power = l.k * 5.5 * (1 - d / 81) / (d + 2.5)
        r += power * l.col[0]
        g += power * l.col[1]
        b += power * l.col[2]
      }
      color.setXYZ(i, color.getX(i) * r, color.getY(i) * g, color.getZ(i) * b)
    }
  }
}

function pipeBridge(s) {
  for (let i = 0; i < 10; i++) {
    const x = -31.5 + i * 7
    for (const z of [-3.8, .2]) {
      s.box(x, 0, z, .9, .48, .9, C.conc)
      s.box(x, .48, z, .29, 6, .29, C.beam)
      s.bar(x, 3.5, z, x + (i === 9 ? -2 : 2), 5, z, .18, C.beam)
      if (i < 9) s.box(x + 3.5, 4.77, z, 7, .23, .18, C.beam)
    }
    for (const y of [4.8, 6.25]) s.box(x, y, -1.8, .24, .24, 4.6, C.steel)
  }
  catwalk(s, -31.5, -1.8, 31.5, -1.8, 6.55, { lamp: 'sodium', ok: () => false })
  for (let i = 0; i < 7; i++) {
    const z = i * .55 - 3.46, r = [.18, .24, .13][i % 3]
    const paint = [C.green, C.alu, C.alu2, C.yellow, C.blue][i % 5]
    s.pipe([[-31, .12, z], [-31, 5 + r, z], [31, 5 + r, z], [31, .12, z]], r, paint)
    for (let x = -28; x <= 28; x += 7) s.flange(x, 5 + r, z, r, C.steel)
  }
}

// Bands, inspection hatches and paired pressure lines like Nightfall's vessels.
export function fractionator(s, h, r) {
  const rings = []
  for (let y = 6.55; y < h; y += 6.4) rings.push(y)
  column(s, { h, r, r1: r * .8, rings })
  for (const side of [-1, 1]) {
    const x = side * r * .69, z = r + .21
    s.pipe([[x, .1, z], [x, h + 1.4, z], [x, h + 1.4, 0], [x, h, 0]], .145, side > 0 ? C.green2 : C.alu)
    for (const y of rings) {
      s.flange(x, y + 1.8, z, .16, C.alu2, 'y')
      s.box(x, y + 1.24, z / 2, .14, .16, z, C.dark)
    }
  }
  for (const y of rings) {
    const radius = r * (1 - .2 * y / h)
    s.ring(0, y - .42, 0, radius + .05, .084, C.alu2, { seg: 36 })
    s.lamp(0, y + 1.95, r + .9, 'sodium', 1)
    for (let i = 0; i < 12; i++) {
      const a = i * PI / 6
      s.lathe(.4 * cos(a), y + 1.1 + .4 * sin(a), radius + .28,
        [[.036, 0], [.036, .07], [0, .07]], C.dark, { axis: 'z', seg: 6 })
    }
  }
  s.lamp(0, h + 1.6, 0, 'red', .85)
}

export function upperWorks(inv, lamps) {
  const rnd = rng(1982)
  shelf(inv, 0, -.54, 0, 32, 24, 20, 1948)
  equipment(inv, lamps, s => {
    pipeBridge(s)
    s.at(-18, 0, -8.7, 0, () => fractionator(s, 42, 2.2))
    s.at(-26, 0, -12, 0, () => fractionator(s, 28, 1.42))
    s.at(-5.3, 0, -13, 0, () => {
      frame(s, { nx: 2, nz: 2, color: C.red, rnd, levels: [6.55, 12.95, 19.35] })
      airCooler(s, 11, 9, 19.38)
    })
    for (const [i, x] of [6.8, 15.8, 24.8].entries()) {
      s.at(x, 0, -14, 0, () => tank(s, { r: 3.15, h: 8.3 + i, a0: .7, name: 'T-' + (106 + i) }))
      s.at(x, 0, -6.3, 0, () => exchanger(s, 5, .61, rnd, 2))
    }
    s.at(30, 0, 1, 0, () => chimney(s, 34, 1.19, 3))
    s.at(-25, 0, 5.2, 0, () => frame(s, { nx: 2, nz: 1, color: C.red, levels: [6.55, 12.95], rnd }))
    s.at(5.5, 0, 5.3, 0, () => fractionator(s, 17.8, 1.25))
    // The settling basin has a service bridge and a feed manifold along its lip.
    for (const z of [3.43, 4.57]) s.rail(8.7, z, 23.3, z, 1.23)
    for (let i = 0; i < 3; i++) {
      const x = 10 + i * 5.3
      s.at(x, 0, 10.8, 0, () => pump(s, rnd))
      s.pipe([[x, .46, 10.7], [x, 1.7, 10.7], [x, 1.7, 8.46], [x, .68, 8.46]], .17, C.green)
      s.valve(x, 1.7, 9.5, .19, C.dark, 'z')
      s.lamp(x, 1.85, 10.94, 'cool', .8)
    }
    s.rail(-33, 21.75, 33, 21.75, 0)
    for (const side of [-1, 1]) s.rail(side * 33.65, -21.8, side * 33.65, 21.8, 0)
    for (let i = 0; i < 3; i++) {
      const x = -29 + 9 * i
      s.rail(x - 3, 14.14, x + 3, 14.14, 3.16)
      s.ladder(x + 2.4, 14.92, 0, -1, 0, 3.16)
      s.box(x, 3.1, 13.5, 6, .1, 1.26, C.grate)
    }
  })
  // The concrete rim is tied to the rock by the red steel outriggers.
  for (let i = -5; i <= 5; i++) {
    const x = i * 5.85
    for (const d of [-1, 1]) {
      bar(inv, red, [x, -.72, 21.82], [x * .9 + d * 1.61, -5.8, 15.92], .19)
      bar(inv, steel, [x, -.71, 21.02], [x * .9 + d * 1.6, -6.21, 16.4], .081)
    }
    lamps.push({ parent: inv, pos: new T.Vector3(x, -1.32, 21.7), col: [1, .53, .18], size: 1.4 })
  }
  // Apron expansion joints, warning paint, lamp housings and edge girders.
  for (let x = -33; x <= 33; x += 3) {
    box(inv, 0x343642, x, .006, 17.5, .026, .012, 8.8)
    box(inv, yellow, x, .008, 15.56, 1.45, .012, .13)
    box(inv, steel, x, -.41, 22.06, .18, .8, .28)
    if (x % 6) continue
    box(inv, white, x, -.24, 22.26, .86, .12, .18)
    lamps.push({ parent: inv, pos: new T.Vector3(x, -.21, 22.43), col: [.48, .74, 1], size: 1.55 })
  }
  for (const y of [-.78, -.04]) box(inv, dark, 0, y, 22.1, 68, .14, .27)
  for (const z of [11.65, 15.1]) box(inv, yellow, 0, .01, z, 66, .014, .085)
  for (let i = 0; i < 3; i++) {
    const x = -29 + i * 9
    for (const d of [-3.65, -2.6, 2.6, 3.65]) bar(inv, steel, [x + d, 2.12, 13.5], [x + d + .09, 2.12, 13.5], 1.17)
    box(inv, 0xe6a026, x, 1.77, 14.625, .94, .46, .06)
    box(inv, dark, x, 1.77, 14.662, .91, .04, .02)
    cyl(inv, red, x, 3.65, 13.5, .48, .1)
  }
  const plumes = [[30, 34, 1], [-18, 43, -8.7], [5.5, 18.6, 5.3]].map(([x, h, z]) =>
    steam(inv, x, h, z, 9, -18, { color: 0x97cef6, gain: .21, seed: x }))
  return t => { for (const update of plumes) update(t) }
}

export function lowerWorks(g, lamps) {
  const low = group(g, 9, -53, 98)
  low.rotation.y = PI
  shelf(low, 0, -.5, 0, 52, 33, 26, 845)
  box(low, dark, 0, -.3, 0, 96, .65, 46)
  const rnd = rng(1966)
  equipment(low, lamps, s => {
    // Three spherical gas holders on trestles in front of the lower plant.
    for (const x of [-39, -28, -17]) {
      s.at(x, 0, 15, 0, () => {
        const profile = Array.from({ length: 25 }, (_, j) => {
          const a = PI * j / 24
          return [4.1 * sin(a), -4.1 * cos(a)]
        })
        s.lathe(0, 6, 0, profile, C.cream, { seg: 32 })
        for (const y of [-2, 0, 2]) s.ring(0, 6 + y, 0, Math.sqrt(4.1 ** 2 - y * y), .09, C.alu2, { seg: 32 })
        for (let j = 0; j < 8; j++) {
          const a = j * PI / 4, u = 3.64 * cos(a), v = 3.64 * sin(a)
          s.cyl(u, 0, v, .19, 5, C.red)
          s.bar(u, .3, v, 3.64 * cos(a + PI / 4), 4.3, 3.64 * sin(a + PI / 4), .12, C.steel)
        }
        s.gallery(0, 0, .35, 1.57, 10.1, { seg: 16 })
        s.pipe([[0, 9.84, 0], [0, 11.6, 0], [4.71, 11.6, 0], [4.71, .15, 0]], .19, C.green)
        s.lamp(0, 11.82, 0, 'sodium', 1.24)
        s.lamp(3, 6.7, 3.72, 'cool', 1.5)
      })
    }
    s.at(-15, 0, 0, 0, () => unit(s, 'reformer', { L: 58, D: 43, rnd, reach: 21, ok: () => true }))
    s.at(25, 0, 0, 0, () => fractionator(s, 38, 2))
    s.at(36, 0, -6, 0, () => chimney(s, 45, 1.6, 3))
    for (let i = 0; i < 3; i++) s.at(11 + 12 * i, 0, 14, 0, () => tank(s, { r: 4.7, h: 10 }))
  })
  for (let j = -7; j <= 7; j++) {
    const x = j * 6.4
    box(low, steel, x, -.23, 23.05, 6.3, .46, .22)
    box(low, dark, x, -.61, 23.05, 6.39, .14, .3)
    lamps.push({ parent: low, pos: new T.Vector3(x, -.1, 23.19), col: [1, .53, .16], size: 2.15 })
  }
  return steam(low, 36, 45, -6, 13, 28, { color: 0x9ab6e1, gain: .2 })
}

// Glazed brick, cast lintels, cabling and the external cooling fans on Pumphus 3.
export function pumpHouse(ph, lamps) {
  const rnd = rng(1989)
  const clay = [0x84392d, 0x983f2e, 0x8c3625, 0x9b4838]
  for (let j = 0; j < 23; j++) {
    for (let i = 0; i < 35; i++) {
      const x = (i - 17) * .425 + .2 * (j % 2)
      box(ph, rnd.pick(clay), x, .27 + j * .172, 5.004, .41, .158, .024)
    }
  }
  for (const x of [-7.39, -5.23, -2.29, 4.13, 7.4]) {
    box(ph, 0x795044, x, 2.1, 5.065, .24, 4.2, .17)
    box(ph, steel, x, .29, 5.11, .33, .58, .26)
  }
  for (const x of [-6.3, 5.77]) {
    box(ph, dark, x, 2, 5.07, 1.59, 2.46, .1)
    for (const d of [-1.23, 1.23]) box(ph, 0xb5b0a7, x, 2 + d, 5.17, 1.82, .17, .37)
    for (let j = 0; j < 4; j++) for (let k = -1; k <= 1; k++) {
      box(ph, rnd.pick([0xffc674, 0xffdb91, 0xffab5a]), x + .491 * k, 1.17 + j * .55, 5.129, .446, .5, .033)
    }
    lamps.push({ parent: ph, pos: new T.Vector3(x, 2, 5.22), col: [1, .52, .12], size: 2.2 })
  }
  box(ph, dark, -3.74, 1.4, 5.134, .04, 2.8, .03)
  for (const x of [-4.33, -3.17]) {
    box(ph, dark, x, 2.12, 5.14, .87, .73, .04)
    for (let j = 0; j < 6; j++) box(ph, steel, x, .32 + .09 * j, 5.14, .77, .05, .048)
  }
  box(ph, steel, 0, 4.22, 5.31, 15.93, .12, .17)
  for (const x of [-7.35, 7.35]) {
    cyl(ph, steel, x, 2.14, 5.33, .089, 4.27)
    for (const y of [.42, 1.85, 3.78]) cyl(ph, dark, x, y, 5.33, .111, .14)
  }
  for (let i = 0; i < 4; i++) {
    const y = .49 + i * .24
    bar(ph, [steel, 0x436357, steel, yellow][i], [-1.9, y, 5.38], [3.77, y, 5.38], .084)
    for (const x of [-1.9, 3.77]) cyl(ph, steel, x, y / 2, 5.38, .084, y)
    for (const x of [-.36, 1.97]) bar(ph, dark, [x, y, 5.38], [x + .14, y, 5.38], .13)
  }
  const fans = []
  for (const x of [-5, -.8, 3.4]) {
    box(ph, 0x626e76, x, 4.76, 1.7, 3.9, .88, 3.94)
    cyl(ph, dark, x, 5.2, 1.7, 1.8, .18)
    const fan = group(ph, x, 5.32, 1.7)
    fans.push(fan)
    cyl(fan, steel, 0, 0, 0, .35, .29)
    for (let j = 0; j < 6; j++) {
      const a = j * PI / 3
      box(fan, 0x8f9a99, sin(a) * .93, 0, cos(a) * .93, .43, .09, 1.51).rotation.set(0, a, .31, 'YXZ')
    }
    for (let j = -6; j <= 6; j++) box(ph, steel, x + .264 * j, 5.49, 1.7, .044, .057, 3.66)
  }
  return t => { for (const fan of fans) fan.rotation.y = t * 2.4 }
}
