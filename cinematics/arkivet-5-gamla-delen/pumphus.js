// The working pumps and the abandoned window in main.js. Keep the shelf clear for Bensa in film seven.
import * as T from 'three'
import { group, piece, box, cyl, bar, round, steel, white, dark, red, yellow } from '../arkivet-lib/model.js'
import { sign, panel } from '../arkivet-lib/fabrication.js'
import { random } from '../arkivet-lib/print.js'
import { ease } from '../arkivet-lib/reel.js'

export function fittings(g, x, number) {
  const rim = new T.TorusGeometry(.426, .028, 8, 48)
  piece(g, rim, steel, x, 1, 2.371, 1, 1, 1)
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8
    bar(g, dark, [x + .42 * Math.sin(a), 1 + .42 * Math.cos(a), 2.37],
      [x + .42 * Math.sin(a), 1 + .42 * Math.cos(a), 2.414], .019)
  }
  for (let i = -4; i <= 4; i++) {
    const chord = Math.sqrt(.38 ** 2 - (.08 * i) ** 2)
    bar(g, steel, [x + i * .08, 1 - chord, 2.41], [x + i * .08, 1 + chord, 2.41], .007)
    bar(g, steel, [x - chord, 1 + i * .08, 2.41], [x + chord, 1 + i * .08, 2.41], .007)
  }
  for (let i = 0; i < 9; i++) box(g, 0x254375, x, 1.372, 1.16 + i * .12, .68, .15, .043)
  bar(g, steel, [x, 1.37, 1.9], [x, 1.8, 1.9], .033)
  bar(g, dark, [x, 1.8, 1.82], [x, 1.8, 1.99], .186)
  bar(g, white, [x, 1.8, 1.99], [x, 1.8, 2], .161)
  for (let k = -10; k <= 10; k++) {
    const a = k * .22
    const at = r => [x + r * Math.sin(a), 1.8 + r * Math.cos(a), 2.005]
    bar(g, k > 7 ? red : dark, at(k % 5 ? .124 : .102), at(.148), .004)
  }
  sign(g, 'bar', x, 1.735, 2.009, .083, .031, 0, null, '#182533')
  const needle = group(g, x, 1.8, 2.014)
  box(needle, red, 0, .05, 0, .012, .133, .008)
  box(g, 0x263346, x + .56, 1.1, 2.35, .29, .46, .18)
  sign(g, 'P-0' + number, x + .56, 1.257, 2.45, .26, .091)
  for (const [y, color] of [[1.12, 0x359750], [.97, red]])
    bar(g, color, [x + .56, y, 2.43], [x + .56, y, 2.504], .053)
  for (const y of [1.73, 2.54, 2.63, 3.33]) cyl(g, steel, x, y, 1, .27, .066)
  return dt => {
    needle.rotation.z = -.9 + 3.04 * ease(dt / .74) + .032 * Math.sin(dt * 30) * (1 - ease(dt))
  }
}

export function windowScene(yard, mug) {
  const rnd = random(730)
  const ruin = group(yard)
  for (let j = 0; j < 8; j++) {
    box(yard, j % 3 ? 0x774827 : 0x60351f, 2.5, 1.333, 4.62 + j * .062, 2, .006, .06)
  }
  for (const x of [1.54, 3.46]) box(yard, 0x315347, x, 1.91, 5, .08, 1.84, .32)
  for (const y of [1.02, 2.77]) box(yard, 0x365243, 2.5, y, 5, 2, .08, .35)
  // Jagged glass fringe and rusting window putty.
  const glass = new T.MeshStandardMaterial({ color: 0xb6dddd, side: T.DoubleSide, roughness: .12, transparent: true, opacity: .53 })
  const chips = []
  for (let i = 0; i < 30; i++) {
    const x = 1.58 + i * .061
    chips.push(x, 2.74, 5, x + .061, 2.74, 5, x + rnd() * .11, 2.72 - rnd() * .27, 5.012)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(chips, 3))
  geo.computeVertexNormals()
  ruin.add(new T.Mesh(geo, glass))
  for (let j = 0; j < 200; j++) {
    const x = .35 + rnd() * 5, z = 1.5 + rnd() * 2.8
    round(ruin, j % 3 ? 0x344321 : 0x4a602f, x, .09, z, .48, .36, .44)
    const h = .48 + rnd() * .9
    bar(ruin, 0x4b623a, [x, 0, z], [x, h, z], .017)
    for (let k = 0; k < 6; k++) {
      const side = k % 2 ? 1 : -1
      round(ruin, k % 3 ? 0x243b20 : 0x3e5024, x + side * .09, h - k * .081, z, .28, .079, .123).rotation.z = side * .65
    }
  }
  const soil = group(mug, 0, .111, 0)
  cyl(soil, 0x41291d, 0, 0, 0, .04, .004)
  for (let j = 0; j < 75; j++) {
    const a = j * 2.4, r = .037 * Math.sqrt(rnd())
    round(soil, j % 3 ? 0x62412d : 0x392012, r * Math.cos(a), .002, r * Math.sin(a), .009, .006, .007)
  }
  for (let i = 0; i < 260; i++) {
    const x = 1.62 + rnd() * 1.76, z = 4.61 + rnd() * .47
    if (Math.hypot(x - 2.5, z - 4.84) < .068) continue
    const size = (.005 + .044 * rnd()) * Math.min(1, Math.abs(x - 2.5) * 4 + .22)
    round(ruin, [0x587337, 0x374524, 0x936444, 0x515e23][i % 4], x, 1.337, z, size * 2, size, size)
    if (i % 8 === 0) {
      for (let k = -2; k <= 2; k++)
        round(ruin, 0x567c31, x + k * .014, 1.37, z, .017, .11, .012).rotation.z = -k * .54
    }
  }
  for (let i = 0; i < 4; i++) {
    const s = i % 2 ? 1 : -1
    const leaf = group(soil, 0, .053 + i * .026, 0)
    leaf.rotation.x = .86
    leaf.rotation.y = .36 * Math.sin(i * 3.7)
    leaf.rotation.z = s * (.38 + i * .14)
    const w = .045 - i * .005
    round(leaf, i > 1 ? 0x8fbf36 : 0x44782f, s * w, 0, 0, 2.2 * w, .009, w)
    bar(leaf, 0xbdcf60, [0, .004, 0], [1.8 * s * w, .004, 0], .001)
  }
  cyl(soil, 0x628f34, 0, .069, 0, .0028, .14)
  // Paint and metalwork beyond the cup, visible through the broken window.
  for (let i = 0; i < 4; i++) {
    const y = .73 + .45 * i
    bar(yard, [steel, yellow, dark, steel][i], [-7, y, -4.4], [7, y, -4.4], .11)
    for (let x = -6; x <= 6; x += 2) bar(yard, dark, [x, y, -4.4], [x + .1, y, -4.4], .15)
  }
  panel(ruin, 2.86, 1.338, 4.77, .23, .144, c => {
    c.fillStyle = '#b7a481'
    c.fillRect(0, 0, 1024, 640)
    c.fillStyle = '#503c32'
    c.font = 'bold 98px Rubik'
    c.fillText('SKIFT  ·  1972', 54, 134)
    for (let y = 201; y < 610; y += 84) c.fillRect(45, y, 930, 5)
  }, -.26, -Math.PI / 2)
  return t => { ruin.visible = soil.visible = t > 55 }
}
