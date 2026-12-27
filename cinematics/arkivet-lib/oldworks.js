// The same brick shell before and after the shutdown. Local origin at the centre of Pumphus 3.
import * as T from 'three'
import { group, box, bar, cyl, piece, steel, white, dark, yellow, red, lanterns } from './model.js'
import { sign, battery, process } from './fabrication.js'
import { random } from './print.js'
const pine = new T.ConeGeometry(0.5, 1, 9)
export function spruce(g, x, z, h) {
  cyl(g, 0x563323, x, h * 0.39, z, h * 0.021, h * 0.78)
  for (let i = 0; i < 5; i++) {
    const w = h * (0.41 - i * 0.053)
    piece(g, pine, [0x1d4831, 0x204129, 0x285438, 0x366540, 0x437144][i], x, h * (0.36 + i * 0.121), z, w, h * 0.36, w)
  }
}
export function works(g, { woodland = true } = {}) {
  const rnd = random(488)
  box(g, 0x65704b, 0, -0.55, woodland ? 0 : -20, 490, 1, woodland ? 214 : 174)
  box(g, 0x797977, 0, -0.105, 9, 65, 0.2, 48)
  for (let j = 0; j < 320; j++) {
    const x = rnd() * 326 - 163,
      z = rnd() * 130 - 91
    if (woodland && (Math.abs(x) > 55 || z < -59)) spruce(g, x, z, 9 + rnd() * 17)
  }
  const tanks = battery(g, -37, -21, 6, 4)
  process(g, 34, -39, 'cdu')
  const wall = (x, y, w, h) => {
    box(g, 0x763426, x, y, 5, w, h, 0.32)
    for (let j = 0; j < Math.round(h / 0.2); j++) {
      for (let a = 0; a < w; a += 0.61) {
        const l = Math.min(0.59, w - a)
        box(
          g,
          [0x973e2c, 0x874232, 0xa84a36][Math.floor(rnd() * 3)],
          x - w / 2 + a + l / 2,
          y - h / 2 + j * 0.2 + 0.1,
          5.16,
          l,
          0.185,
          0.022,
        )
      }
    }
  }
  wall(-6.25, 2.1, 2.5, 4.2)
  wall(-3.75, 3.5, 2.5, 1.4)
  wall(-0.5, 2.1, 4, 4.2)
  wall(2.5, 0.5, 2, 1)
  wall(2.5, 3.5, 2, 1.4)
  wall(5.5, 2.1, 4, 4.2)
  box(g, 0x803727, 0, 2.1, -5, 15, 4.2, 0.36)
  for (const x of [-7.4, 7.4]) box(g, 0x83362c, x, 2.1, 0, 0.32, 4.2, 10)
  const roof = group(g, 0, 4.26, -5),
    door = group(g, -5, 0, 5)
  const torn = group(roof)
  for (let j = 0; j < 60; j++) box(j >= 32 && j <= 46 ? torn : roof, j % 2 ? steel : dark, j * 0.26 - 7.66, 0, 5, 0.26, j % 2 ? 0.24 : 0.18, 10.7)
  box(door, 0x38504b, 1.25, 1.4, 0, 2.48, 2.8, 0.14)
  for (let j = 0; j < 12; j++) box(door, dark, 0.12 + j * 0.2, 1.4, 0.08, 0.018, 2.8, 0.03)
  box(door, yellow, 2.23, 1.34, 0.14, 0.26, 0.055, 0.067)
  sign(g, 'PUMPHUS 3', -3.75, 3.27, 5.19, 3.82, 0.64, 0, '#274039')
  const label = sign(g, 'NYA DELEN', -0.52, 2.12, 5.2, 3.02, 0.58)
  box(g, white, -3.75, 3.94, 5.38, 1, 0.14, 0.45)
  const lamp = lanterns(g, [[-3.75, 3.88, 5.62]], 1.83)
  for (const x of [-6.6, 6.6]) {
    bar(g, steel, [x, 0, 5.4], [x, 4.25, 5.4], 0.108)
    for (let y = 0.4; y < 4; y += 0.77) cyl(g, dark, x, y, 5.4, 0.129, 0.072)
  }
  const tree = group(g, 9, 0, 7)
  spruce(tree, 0, 0, 2.45)
  cyl(tree, red, 0, 0.68, 0, 0.063, 0.065)
  box(tree, 0xf42119, 0.13, 0.69, 0, 0.25, 0.07, 0.07).rotation.z = -0.22
  return { roof, torn, tanks, door, lamp, label, tree }
}
