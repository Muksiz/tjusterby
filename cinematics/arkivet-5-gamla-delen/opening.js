// The 1972 inauguration in main.js. A working crane is still rigged alongside the new cracker.
import * as T from 'three'
import { group, piece, box, bar, cyl, round, steel, white, dark, red, yellow, blue } from '../arkivet-lib/model.js'
import { battery, sign, process } from '../arkivet-lib/fabrication.js'
import { truck } from '../arkivet-lib/actors.js'
import { random } from '../arkivet-lib/print.js'

export function opening(party) {
  battery(party, -91, -101, 9, 8)
  process(party, -15, -146, 'cdu', 7)
  process(party, -92, -93, 'frame', 11)
  const crane = group(party, -22, 0, -21)
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    box(crane, yellow, x, 27, z, .24, 54, .24)
    box(crane, dark, x, .5, z, 1.4, 1, 1.4)
    for (let k = 0; k < 18; k++) bar(crane, yellow, [x, k * 3, z], [z, k * 3 + 3, -x], .089)
  }
  const boom = group(crane, 0, 54, 0)
  box(boom, blue, 0, -.2, 1.92, 2.4, 2.6, 2.3)
  box(boom, 0x254058, 0, .28, 1.93, 2.46, 1.21, 2.38)
  box(boom, steel, -10, 0, 0, 4, 3, 3)
  for (const side of [-1, 1]) {
    bar(boom, yellow, [0, 0, side], [0, 8, 0], .16)
    bar(boom, dark, [0, 8, 0], [side > 0 ? 32 : -10, 2, 0], .07)
    bar(boom, yellow, [-12, .5, side], [38, .5, side], .15)
    for (let j = -12; j < 38; j += 2)
      bar(boom, yellow, [j, .5, side], [j + 1, 2, 0], .104)
  }
  bar(boom, yellow, [-12, 2, 0], [38, 2, 0], .17)
  for (const dx of [-.3, .3]) bar(boom, dark, [32 + dx, 1, 0], [32 + dx, -23, 0], .052)
  box(boom, red, 32, -23, 0, 1.2, 1.4, .85)

  truck(party, -13, -7, 'NÄSTE')
  for (let j = -7; j < 7; j++) box(party, white, j * 6, .015, -5, 3, .02, .12)
  for (let i = 0; i < 10; i++) {
    const x = -24 + i * 5
    for (const side of [-1, 1]) box(party, steel, x, 2.75, -9 + side * .9, .18, 5.5, .18)
    box(party, steel, x, 5.4, -9, .32, .24, 2.12)
  }
  for (let i = 0; i < 4; i++) {
    const z = -9.69 + i * .46
    bar(party, [red, white, steel, yellow][i], [-24, 5.72, z], [21, 5.72, z], .19)
    for (let k = 0; k < 10; k++) bar(party, dark, [-23 + k * 4.8, 5.72, z], [-22.89 + k * 4.8, 5.72, z], .23)
  }
  // The bakers made a miniature cracker out of marzipan and silver sugar pearls.
  const cream = 0xffe6bf
  cyl(party, steel, 0, .846, 0, .373, .016)
  const rnd = random(72)
  for (let i = 0; i < 48; i++) {
    const a = i * Math.PI / 24, x = Math.cos(a), z = Math.sin(a)
    round(party, cream, x * .32, 1.048, z * .32, .048, .043, .048)
    if (i % 3 === 0) {
      round(party, 0xb51e26, x * .267, 1.064, z * .267, .043)
      round(party, 0x557c33, x * .246, 1.061, z * .246, .042, .01, .018).rotation.y = -a
    }
  }
  const band = new T.TorusGeometry(.04, .004, 6, 26)
  for (const side of [-1, 1]) {
    const x = side * .072, h = side > 0 ? .157 : .216
    cyl(party, cream, x, 1.1 + h / 2, 0, .04, h)
    round(party, cream, x, 1.1 + h, 0, .081, .043, .081)
    for (let i = 0; i < 4; i++) piece(party, band, blue, x, 1.12 + h * i / 4, 0, 1, 1, 1).rotation.x = Math.PI / 2
  }
  bar(party, yellow, [-.072, 1.23, 0], [.072, 1.23, 0], .009)
  for (let j = -4; j <= 3; j++) {
    if (!j) continue
    for (let k = 0; k < 27; k++) {
      const a = k * 2.4, r = rnd() * .094
      round(party, 0xf4ddae, j * .53 + Math.cos(a) * r, .9 + .067 * Math.sqrt(1 - (r / .11) ** 2), -.16 + Math.sin(a) * r, .008)
    }
  }
  sign(party, 'NÄSTE', -3.2, 3.2, -8, 2.2, .62)
  return t => { boom.rotation.y = .3 + .07 * t }
}
