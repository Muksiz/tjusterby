// Eagle S fittings in oilship.js coordinates for Nightfall. The bow points along positive x.
import { PAINT as C, paint } from '../../src/world/oil/oilkit.js'
import { halfBeam, SHIP } from '../../src/world/oil/oilship.js'

const iron = paint(0x737776, .72, { rust: .4 }), trim = paint(0x284359, .48)
const cable = paint(0x292d30, .42), glass = paint(0x193348, .88), white = paint(0xdcded9, .52)
const { D, L } = SHIP, house = -L / 2 + 30
const circle = Math.PI * 2

// A flared hawse pipe, alternating links and the open ends of the last link.
export function chain(s, x, y, side) {
  const z = halfBeam(x, y)
  const rim = (pts, p) => s.lathe(x, y, side * z, side > 0 ? pts : pts.map(([r, u]) => [r, -u]).reverse(), p, { axis: 'z', seg: 48 })
  rim([[1.1, -.9], [1.1, .61], [.99, .74], [.72, .74], [.63, .6], [.63, .15]], iron)
  rim([[.67, .56], [0, .56]], C.black)
  for (let i = 0; i < 14; i++) {
    const a = circle * i / 14
    s.lathe(x + .88 * Math.cos(a), y + .88 * Math.sin(a), side * (z + .74), [[0, -.05], [.06, -.05], [.06, .05], [0, .05]], C.silver, { axis: 'z', seg: 6, sharp: true })
  }
  for (let i = 0; i < 7; i++) {
    const turn = .43 + i * 1.65, cut = i === 6
    const path = []
    for (let j = 0; j <= 32; j++) {
      const t = (cut ? -.33 : 0) + j / 32 * (cut ? .67 : 1)
      const u = .219 * Math.sin(t * circle)
      path.push([x + u * Math.cos(turn), y - i * .544 + .36 * Math.cos(t * circle),
        side * (z + (i ? 1.05 : .79) + u * Math.sin(turn))])
    }
    s.pipe(path, .088, i % 2 ? C.steel : iron, { seg: 12, bend: .08 })
    if (cut) for (const [a, b, c] of [path[0], path.at(-1)]) s.cyl(a, b - .035, c, .089, .05, C.silver)
  }
  s.lamp(x + 1, y + 1.6, side * (z + 2.4), 'warm', 1.95, { see: false })
}

function cabins(s, k) {
  const y = D + k * 2.9, w = 15 - k * .7, d = (k ? 22 : 25) - k * .5, face = house + w / 2
  // Window reveals, eyebrows, scuppers and a watertight door out onto the gallery.
  s.box(face + .06, y + .04, 0, .13, .26, d, trim)
  s.box(face + .55, y + 2.66, 0, .15, .21, d + 2.18, trim)
  for (let z = -d / 2 + 1.6, i = 0; z < d / 2 - 1; z += 2.1, i++) {
    if (i === 1 + k % 2 * 5) {
      s.box(face + .06, y + .17, z, .14, 2.22, 1.22, trim)
      s.box(face + .15, y + .25, z, .075, 2.04, 1.06, C.cream)
      s.lathe(face + .18, y + 1.85, z, [[.23, 0], [.23, .065], [0, .065]], C.dark, { axis: 'x', seg: 24 })
      s.lathe(face + .24, y + 1.85, z, [[.17, 0], [.17, .01], [0, .01]], glass, { axis: 'x', seg: 24 })
      s.box(face + .2, y + 1, z + .34, .18, .07, .27, C.dark)
      for (const dy of [.56, 1.94]) s.box(face + .18, y + dy, z - .48, .09, .18, .2, iron)
    } else {
      for (const e of [-1, 1]) {
        s.box(face + .06, y + 1.04, z + e * .415, .16, .91, .08, trim)
        s.box(face + .06, y + 1.44 + e * .414, z, .16, .08, .83, trim)
      }
      s.box(face + .11, y + 1.92, z, .29, .064, 1.04, C.steel)
      s.box(face + .055, y + 1.6, z, .064, .034, .75, C.dark)
    }
  }
  for (const e of [-1, 1]) {
    const z = e * (d / 2 + .49)
    s.box(house, y + 2.66, z + e * .53, w + 1.66, .21, .14, trim)
    s.box(face - .21, y, z, .11, 2.9, .11, white)
    s.bar(face - .22, y + 2, z, face - 1.09, y + 2.82, z, .094, white)
    s.pipe([[face + .3, y, z], [face + .3, y + 2.45, z], [face + .3, y + 2.78, z - .26 * e]], .075, C.steel)
    for (let x = -w / 2 + 1.4; x < w / 2 - 1; x += 2.3) {
      s.box(house + x, y + 1.88, e * (d / 2 + .11), 1.01, .08, .26, C.steel)
      for (const f of [-1, 1]) s.box(house + x + f * .407, y + 1.05, e * (d / 2 + .04), .07, .85, .12, trim)
    }
    // A life ring lashed to the outer rail.
    if (k % 2) {
      const x = face + .64, cy = y + .65, cz = e * (d / 2 - 1.5)
      for (let j = 0; j < 32; j++) {
        const point = n => [x, cy + .4 * Math.cos(n * circle / 32), cz + .4 * Math.sin(n * circle / 32)]
        s.pipe([point(j), point(j + 1)], .085, j % 8 < 2 ? white : C.orange, { seg: 8 })
      }
    }
  }
}

export function superstructure(s) {
  s.chunk('fittings')
  for (let k = 0; k < 6; k++) cabins(s, k)
  const by = D + 6 * 2.9
  s.box(house + 5.94, by + .96, 0, .31, .19, 18.3, trim)
  for (let z = -8.25; z < 9; z += 1.5) {
    s.box(house + 5.84, by + 1.16, z, .054, 1.11, 1.36, glass)
    s.bar(house + 5.91, by + 1.15, z - .56, house + 5.91, by + 1.94, z + .26, .046, cable)
  }
  for (const e of [-1, 1]) {
    const z = e * 13.7
    // Enclosed rescue boat, suspension ropes, rubber rubbing strake and canopy windows.
    s.lathe(house + 1, D + 7.4, z, [[.91, -2.7], [1.13, -2], [1.22, -1.6], [1.22, 1.6], [1.13, 2], [.91, 2.7]], C.orange, { axis: 'x', seg: 28 })
    s.box(house + 1, D + 8.19, z, 3.3, .71, 1.29, C.orange)
    s.box(house + 1, D + 8.38, z, 3.36, .34, 1.33, glass)
    for (const a of [-1, 1]) {
      s.bar(house + 1 + a * 2.4, D + 9.6, z, house + 1 + a * 2.15, D + 8, z, .06, cable)
      s.bar(house - 2, by - 3.2, e * 9.8, house + 1 + a * 2, by - .18, e * 15.9, .23, white)
      s.bar(house + a * 4, by + 3.2, e * 8, house, by + 10, 0, .043, cable)
    }
    s.box(house + 1, D + 7.3, z + e * 1.2, 3.65, .18, .086, cable)
    s.cyl(house + 3, by + 3, e * 7, .055, 4.3, white)
    s.cyl(house + 3, by + 3, e * 6.6, .042, 2.8, white)
    s.box(house + 3, by + 3.2, e * 4, 2, .5, 2.4, C.steel)
    s.cyl(house + 3, by + 3.7, e * 4, .45, .55, trim)
    s.box(house + 3, by + 4.25, e * 4, .32, .33, 3.74, white)
    // Topping lifts, pulleys, a hook block and inspection rungs on both cargo cranes.
    const crane = e * 8.4
    s.bar(10, D + 9, crane, 10.4, D + 12.35, crane, .27, white)
    for (const f of [-1, 1]) {
      s.bar(10.4, D + 12.3, crane + f * .3, -7, D + 13.56, crane + e + f * .23, .052, cable)
      s.bar(10.4, D + 12.3, crane, 12, D + 8.6, crane + f * .6, .072, C.dark)
      s.bar(10.52, D, crane + f * .24, 10.52, D + 8.7, crane + f * .24, .056, C.steel)
    }
    for (let j = 0; j < 26; j++) s.bar(10.52, D + j * .34, crane - .24, 10.52, D + j * .34, crane + .24, .051, C.dark)
    s.box(-7, D + 8.63, crane + e, .4, .6, .32, C.yellow)
    s.box(9.5, D + 8.95, crane, 2.29, .82, 1.97, glass)
    s.cyl(9.5, D + 8.18, crane, 1.18, .24, C.steel)
    s.lamp(10.7, D + 8.45, crane, 'warm', .84)
  }
}
