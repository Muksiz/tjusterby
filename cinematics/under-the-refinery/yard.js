// The haulier's red rigid and the growing goods yard in career.js.
import * as T from 'three'
import { group, batch, box, cyl, bar, piece, round, steel, white, red, dark, yellow, lanterns } from '../arkivet-lib/model.js'
import { spruce } from '../arkivet-lib/oldworks.js'
import { sign, rng } from '../arkivet-lib/fabrication.js'
import { actor } from '../arkivet-lib/actors.js'
import { ease, mix } from '../arkivet-lib/reel.js'
import { slab, finish, surfaceMat, hoop } from '../trailer/art/workshop.js'

const ink = 0x151a21, black = 0x090d14, chrome = 0xbec5c8
const tyre = new T.TorusGeometry(.396, .116, 10, 40).rotateY(Math.PI / 2)
const glass = finish(0x293d51, .16, .43)
const paint = finish(0xb22b1d, .29, .23)

function wheels(truck) {
  for (const z of [-3, -1.85, 2.73]) {
    const wheel = (s, x, r, w, color) => {
      cyl(truck, color, x * s, .52, z, r, w).rotation.z = Math.PI / 2
    }
    for (const s of [-1, 1]) {
      wheel(s, 1.058, .5, .297, ink)
      piece(truck, tyre, 0x22252c, s * 1.137, .52, z, 1, 1, 1)
      wheel(s, 1.21, .301, .058, chrome)
      wheel(s, 1.24, .24, .03, steel)
      wheel(s, 1.26, .135, .09, dark)
      for (let i = 0; i < 10; i++) {
        const a = i * Math.PI / 5
        cyl(truck, ink, s * 1.259, .52 + .191 * Math.sin(a), z + .191 * Math.cos(a), .033, .02).rotation.z = Math.PI / 2
      }
      box(truck, black, s * 1.05, .49, z - .55, .4, .69, .053)
    }
  }
}

function lorry(g, x, z, i) {
  const truck = group(g, x, 0, z)
  box(truck, ink, 0, .63, 0, 2.18, .46, 7.8)
  box(truck, 0xd7b887, 0, 2.21, -1.18, 2.44, 2.35, 5.62)
  for (const h of [1.052, 3.37]) box(truck, chrome, 0, h, -1.18, 2.51, .105, 5.69)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 19; j++) box(truck, 0xd2ae76, 1.22 * s, 2.23, -3.878 + j * .3, .042, 2.18, .04)
    for (const d of [-3.96, 1.6]) box(truck, steel, s * 1.224, 2.2, d, .081, 2.38, .08)
    for (const d of [-3.85, -2.45, -1, .34, 1.5]) box(truck, yellow, s * 1.258, 1.075, d, .036, .064, .14)
    box(truck, red, s * 1.25, 1.37, -1.18, .022, .14, 5.44)
    box(truck, chrome, s * 1.08, .68, .25, .26, .48, 1.5)
    for (const d of [-.24, .74]) box(truck, ink, s * 1.18, .68, d, .085, .5, .087)
    box(truck, steel, s * 1.17, .41, .02, .13, .12, 2.43)
  }
  wheels(truck)
  slab(truck, paint, 0, 1.465, 2.78, 2.37, 1.04, 2.14, .079)
  slab(truck, glass, 0, 2.4, 2.78, 2.26, 1, 2, .075)
  slab(truck, paint, 0, 2.98, 2.78, 2.41, .21, 2.14, .069)
  box(truck, ink, 0, 2.862, 3.84, 2.37, .1, .25)
  box(truck, ink, 0, 1.334, 3.853, 1.48, .68, .086)
  for (let j = 0; j < 6; j++) box(truck, steel, 0, 1.066 + j * .106, 3.91, 1.42, .035, .031)
  box(truck, chrome, 0, .744, 3.9, 2.43, .23, .16)
  box(truck, ink, 0, .56, 3.84, 2.3, .14, .18)
  box(truck, dark, 0, .744, 3.99, .61, .184, .031)
  if (i < 5) sign(truck, 'SKT-' + (101 + i), 0, .75, 4.013, .5, .13, 0, '#e8e5d6', '#1d2022')
  for (const s of [-1, 1]) {
    const u = s * .972
    box(truck, ink, u, 1.181, 3.857, .383, .29, .104)
    for (const d of [-.082, .082]) {
      cyl(truck, chrome, u + d, 1.18, 3.923, .082, .067).rotation.x = Math.PI / 2
      cyl(truck, white, u + d, 1.18, 3.964, .065, .019).rotation.x = Math.PI / 2
    }
    box(truck, yellow, u, 1.42, 3.862, .31, .092, .058)
    box(truck, red, s * 1.11, 2.43, 3.76, .11, 1, .1)
    box(truck, red, s * 1.11, 2.41, 2.13, .16, 1, .68)
    box(truck, ink, s * 1.195, 1.762, 2.31, .031, .068, .24)
    for (const y of [.48, .73]) box(truck, chrome, s * 1.186, y, 1.942, .17, .067, .41)
    box(truck, ink, s * 1.34, 2.24, 3.7, .14, .42, .24)
    for (const h of [2.08, 2.38]) bar(truck, black, [s * 1.08, h, 3.68], [s * 1.34, h, 3.7], .025)
    bar(truck, ink, [u * .54, 1.975, 3.836], [u * .54 - .29, 2.116, 3.82], .019)
    box(truck, black, u * .54 - .085, 2.12, 3.816, .836, .031, .03).rotation.z = .045
    for (const k of [1, .5]) box(truck, 0xffbb5b, u * k, 3.005, 3.858, .14, .059, .037)
  }
  if (i === 0) {
    hoop(truck, chrome, 0, 1.494, 3.96, .093, .015)
    sign(truck, 'SKÖLDVIKS TRANSPORT', 0, 1.801, 3.861, 1.71, .17, 0, null)
    sign(truck, 'SKÖLDVIKS TRANSPORT', -1.264, 2.26, -1.18, 4.05, .47, -Math.PI / 2, '#932d1f')
  }
}

function loadingBay(g, x, number) {
  box(g, 0x817767, x, 2.9, -10, 5, 5.8, 8)
  for (let j = -10; j <= 10; j++) box(g, 0x978c7a, x + .24 * j, 2.82, -5.965, .096, 5.64, .074)
  box(g, dark, x, 2.2, -5.87, 4.2, 4.4, .18)
  for (let j = 1; j < 10; j++) box(g, steel, x, j * .43, -5.76, 4.1, .034, .05)
  for (let j = -2; j <= 2; j++) {
    box(g, ink, x + .78 * j, 3.22, -5.759, .68, .31, .038)
    box(g, 0xdfb36e, x + .78 * j, 3.22, -5.732, .596, .24, .025)
  }
  for (const e of [-1, 1]) {
    const u = x + e * 2.1
    box(g, steel, u, 2.2, -5.67, .114, 4.4, .24)
    cyl(g, yellow, u, .57, -5.23, .102, 1.14)
    for (const y of [.5, .82]) cyl(g, ink, u, y, -5.23, .107, .16)
  }
  box(g, red, x, 5.7, -6, 5, .47, 1)
  box(g, ink, x, 5.4, -5.83, 5, .078, .52)
  box(g, white, x, 4.9, -5.79, 1.2, .11, .26)
  sign(g, String(number).padStart(2, '0'), x - 1.79, 4.91, -5.76, .64, .58, 0, '#852218')
}

export function yard(stage) {
  const lot = stage(), depot = group(lot), row = group(lot), fleet = group(lot)
  const rnd = rng(65)
  slab(lot, surfaceMat(0x696b73, 'asphalt', 17, .53, .006), 0, -.2, 0, 180, .4, 180)
  box(lot, 0x3c4534, 0, -.48, -42, 2000, .81, 2000)
  for (let i = -10; i <= 10; i++) {
    loadingBay(i === 0 ? lot : depot, i * 5, (i + 21) % 21 + 1)
    box(lot, white, i * 5 + 2.5, 0, 21, .08, .02, 52)
    for (const z of [6.8, 17.8, 28.8, 39.8, 50.8]) {
      box(depot, 0xcbbe98, i * 5, .006, z, 4.94, .012, .086)
    }
  }
  // The forty-five distant lorries share one set of buffers.
  const spare = new T.Group()
  lorry(spare, 0, 0, 5)
  batch(spare)
  for (let i = 0; i < 5; i++) lorry(i ? row : lot, i * 5, 0, i)
  for (let i = 5; i < 50; i++) {
    const truck = spare.clone()
    truck.position.set(((i + 5) % 10 - 5) * 5, 0, Math.floor(i / 10) * 11)
    fleet.add(truck)
  }
  for (let j = 0; j < 8; j++) {
    const y = 7 + j * 3
    box(fleet, dark, 0, y, -13, 30, 3, 10)
    for (let i = -8; i <= 8; i++) {
      box(fleet, rnd() < .28 ? 0xe0b065 : 0x497084, i * 1.7, y, -7.94, 1.58, 2.46, .15)
      box(fleet, steel, i * 1.7, y, -7.85, .045, 2.46, .06)
    }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) box(fleet, 0x466176, s * 15, y, -9 - i * 2, .16, 2.46, 1.85)
    box(fleet, chrome, 0, y + 1.34, -13, 30.54, .23, 10.63)
  }
  sign(fleet, 'SKÖLDVIKS TRANSPORT AB', 0, 28, -7.68, 25, 2.44, 0, '#752621')
  for (let i = 0; i < 6; i++) {
    const x = i * 4 - 10
    box(fleet, steel, x, 30.02, -14, 3.45, 1.14, 4.6)
    cyl(fleet, dark, x, 30.61, -14, 1.44, .12)
  }
  for (let j = 0; j < 440; j++) {
    const x = rnd.range(-125, 125)
    spruce(lot, x, rnd.range(-68, -21), rnd.range(5, 16))
    if (j % 4 === 0) spruce(lot, Math.sign(x) * rnd.range(55, 74), rnd.range(-22, 65), rnd.range(6, 14))
  }
  for (let i = -7; i <= 7; i++) {
    round(lot, 0x354932, i * 16, -3, -82, 43, 21 + 4 * Math.sin(i * 9), 40)
  }
  for (const x of [-7, 7, 17, -17]) {
    cyl(lot, steel, x, 3.5, -4.7, .07, 7)
    box(lot, steel, x, 7, -4, .14, .14, 1.5)
    box(lot, white, x, 6.84, -3.4, .46, .22, .76)
    lanterns(lot, [[x, 6.71, -3.4]], .49)
  }
  for (const x of [-32, 29]) {
    for (let j = 0; j < 5; j++) {
      const z = 2 + j * 10
      box(fleet, j % 3 ? 0x3e6081 : red, x, 1.35, z, 3.02, 2.7, 7.6)
      for (let k = -12; k <= 12; k++) box(fleet, steel, x, 2.72, z + k * .3, 3.02, .055, .074)
    }
  }
  const man = actor(lot, -1.87, 4, 1, 'plant', -.64)
  for (const s of [-1, 1]) {
    box(man.g, 0x284678, .115 * s, 1.195, .153, .156, .124, .03)
    box(man.g, white, .115 * s, 1.242, .171, .134, .021, .009)
    box(man.g, 0x263244, .115 * s, .56, .11, .151, .17, .064)
  }
  box(man.g, chrome, 0, 1.1, .17, .016, .45, .012)
  return ({ view, name, p }) => {
    fleet.visible = name === 'fleet'
    row.visible = depot.visible = fleet.visible || name === 'five'
    man.g.visible = name === 'driver'
    man.head.rotation.y = ease((p - .25) * 2) * 1.1
    const [eye, target] = man.g.visible ? [[-4.9, 1.54, 8], [-1.34, 1.49, 3.89]]
      : fleet.visible ? [[-45, 50, 93], [-2, 6, 16]]
      : row.visible ? [[3, 6, 22], [10, 2, 0]] : [[-5, 3, 14], [0, 1.9, 0]]
    view(lot, mix(eye, target, p * .15), target, 40, { gold: .75, light: .72, haze: fleet.visible ? .004 : .006, warmth: .38,
      sunDir: [-.85, .49, .28], exposure: 1.23, shadowCenter: [0, 2, 11], shadowRange: fleet.visible ? 61 : 34 })
  }
}
