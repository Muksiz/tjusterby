// Set dressing for the three indoor scenes in sets.js. All sizes are in metres.
import * as T from 'three'
import { box, cyl, bar, round, lanterns, dark, white, steel } from '../arkivet-lib/model.js'
import { random } from '../arkivet-lib/print.js'

const gold = 0xc99c4e, walnut = 0x482519, ink = 0x241e1b

function lamp(g, x, y, z, power, range) {
  const light = new T.PointLight(0xffcf88, power, range)
  light.position.set(x, y, z)
  g.add(light)
  lanterns(g, [[x, y, z]], 0.85)
}

export function banquet(g) {
  for (const s of [-1, 1]) {
    const x = s * 1.84
    for (let i = 0; i < 13; i++) box(g, 0x927c5d, s * (0.65 + i * 0.18), 2.45, -2.491, 0.028, 1.8, 0.01)
    box(g, walnut, x, 2.12, -2.41, 0.15, 0.58, 0.12)
    bar(g, gold, [x, 1.93, -2.38], [x, 2.06, -2.13], 0.028)
    cyl(g, gold, x, 2.07, -2.13, 0.135, 0.045)
    cyl(g, white, x, 2.26, -2.13, 0.125, 0.34)
    cyl(g, gold, x, 2.44, -2.13, 0.135, 0.035)
    lamp(g, x, 2.26, -1.99, 1.3, 2.6)
    for (let j = 0; j < 19; j++) round(g, gold, s * 0.461, 1.88 + j * 0.06, -2.38, 0.045)
  }
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.84
    box(g, walnut, x, 1, -0.91, 0.62, 0.98, 0.06)
    box(g, 0x7d3529, x, 1.12, -0.867, 0.53, 0.63, 0.06)
    for (const s of [-1, 1]) {
      round(g, gold, x + s * 0.28, 1.51, -0.91, 0.073)
      box(g, steel, x + s * 0.163, 0.796, 0.05, 0.016, 0.013, 0.205)
      box(g, ink, x + s * 0.163, 0.797, 0.114, 0.023, 0.014, 0.1)
    }
    // A dark charger, scalloped china, potatoes, peas and a sprig on the roast.
    cyl(g, 0x785328, x, 0.789, 0.02, 0.145, 0.007)
    for (let j = 0; j < 16; j++) {
      const a = j * Math.PI / 8
      round(g, white, x + 0.129 * Math.cos(a), 0.8, 0.02 + 0.129 * Math.sin(a), 0.023, 0.013, 0.023)
      round(g, 0x457036, x - 0.035 + 0.055 * Math.cos(a), 0.818, 0.094 + 0.013 * Math.sin(a), 0.014)
    }
    for (let j = 0; j < 3; j++) round(g, 0xedcc74, x + 0.075, 0.825, j * 0.039 - 0.038, 0.047)
    bar(g, 0x32552a, [x - 0.05, 0.863, 0.028], [x + 0.028, 0.884, 0], 0.007)
    if (i) {
      box(g, 0x7d2623, x, 0.79, 0.312, 0.21, 0.01, 0.14).rotation.y = 0.12
      box(g, gold, x, 0.799, 0.312, 0.03, 0.01, 0.16).rotation.y = 0.12
    }
  }
  // The cord spirals away from the receiver and over the tablecloth.
  const path = new T.CatmullRomCurve3([
    [-0.13, 0.915, 0.25], [-0.24, 0.81, 0.31], [-0.35, 0.802, 0.24],
    [-0.46, 0.804, 0.35], [-0.36, 0.78, 0.49], [-0.34, 0.48, 0.51], [-0.45, 0, 0.55],
  ].map(p => new T.Vector3(...p)))
  const cord = []
  for (let i = 0; i <= 320; i++) {
    const p = path.getPointAt(i / 320)
    const a = i * Math.PI / 4
    cord.push(p.add(new T.Vector3(Math.cos(a), Math.sin(a), Math.sin(a)).multiplyScalar(0.012)))
  }
  g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(cord), 480, 0.005, 5), new T.MeshStandardMaterial({ color: ink })))
}

export function bathhouse(g) {
  const rnd = random(513)
  for (let i = 0; i < 80; i++) round(g, 0x694022, rnd() * 6.6 - 3.3, 0.1 + Math.floor(rnd() * 16) * 0.2, -1.794, 0.05 + rnd() * 0.13, 0.04, 0.012)
  for (const x of [-2.97, 2.39]) {
    box(g, walnut, x, 2.18, -1.75, 0.42, 0.69, 0.12)
    box(g, white, x, 2.18, -1.66, 0.31, 0.59, 0.08)
    for (let j = 0; j < 7; j++) box(g, 0x855536, x, 1.92 + j * 0.087, -1.59, 0.42, 0.038, 0.08)
    lamp(g, x, 2.18, -1.52, 0.72, 2.3)
  }
  // A thermometer deep in the red.
  for (const [r, z, color] of [[0.24, -1.72, walnut], [0.21, -1.68, gold], [0.19, -1.65, white]])
    cyl(g, color, -1.94, 2.64, z, r, 0.06).rotation.x = Math.PI / 2
  for (let i = -5; i <= 5; i++) {
    const a = i * 0.41
    box(g, ink, -1.94 + Math.sin(a) * 0.155, 2.64 + Math.cos(a) * 0.155, -1.614, 0.014, 0.04, 0.01).rotation.z = -a
  }
  bar(g, 0xb92813, [-1.94, 2.64, -1.6], [-1.78, 2.61, -1.6], 0.015)
  for (const [y, z] of [[0.45, -0.11], [1.07, -0.99]]) {
    box(g, 0xa46e43, -0.35, y, z, 5.6, 0.08, 0.03)
    for (let i = 0; i < 16; i++) round(g, dark, -3 + i * 0.35, y, z + 0.017, 0.018)
  }
  for (const x of [-2.96, 2.01]) {
    for (let i = 0; i < 3; i++) {
      box(g, i % 2 ? 0x819ca4 : white, x, 0.585 + i * 0.102, -0.39, 0.38, 0.1, 0.44)
      for (const s of [-1, 1]) box(g, dark, x + s * 0.14, 0.585 + i * 0.102, -0.39, 0.022, 0.103, 0.445)
    }
  }
  // Birch whisk and ladle beside the stove.
  for (let j = 0; j < 16; j++) {
    const x = 1.74 + rnd() * 0.42, y = 0.83 + rnd() * 0.39, z = 0.04 + rnd() * 0.18
    bar(g, walnut, [2.18, 0.21, 0.1], [x, y, z], 0.008)
    for (let k = 0; k < 5; k++) round(g, k % 2 ? 0x425931 : 0x75823b, x + 0.035 * Math.sin(k * 3), y - k * 0.064, z, 0.093, 0.15, 0.048).rotation.z = rnd() - 0.5
  }
  bar(g, 0xc58a44, [2.2, 0.26, 0.1], [2.48, 0.84, 0.12], 0.023)
  round(g, steel, 2.49, 0.86, 0.12, 0.19, 0.19, 0.1)
}

export function depot(g) {
  for (const z of [-5, -11, -17, -23]) {
    box(g, dark, 0, 7.07, z, 22, 0.13, 0.13)
    for (let i = -10; i <= 10; i++) box(g, steel, i, 7.69, z, 0.105, 1.65, 0.105).rotation.z = i % 2 ? 0.68 : -0.68
    for (const x of [-3.6, 3.6]) {
      cyl(g, dark, x, 6.65, z, 0.032, 0.84)
      cyl(g, dark, x, 6.25, z, 0.46, 0.19)
      cyl(g, white, x, 6.13, z, 0.405, 0.08)
      lanterns(g, [[x, 6.03, z]], 1.05)
    }
  }
  for (let z = -24; z < 0; z += 3) {
    box(g, 0x504b43, 0, 0.002, z, 21, 0.004, 0.025)
    for (const s of [-1, 1]) {
      box(g, gold, s * 2.43, 0.007, z, 0.125, 0.01, 2.7)
      box(g, 0x554f49, s * 0.95, 0.006, z, 0.16, 0.006, 3)
    }
  }
  for (const s of [-1, 1]) {
    box(g, dark, s * 3.6, 2.62, -25.42, 0.25, 5.24, 0.28)
    for (let i = 0; i < 12; i++) box(g, i % 2 ? gold : ink, s * 3.6, 0.2 + i * 0.4, -25.25, 0.25, 0.4, 0.07)
  }
  box(g, dark, 0, 5.24, -25.44, 14.5, 0.26, 0.29)
}
