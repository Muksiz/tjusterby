import { eaves } from './country.js'
import {
  T,
  PI,
  range,
  cream,
  red,
  black,
  iron,
  steel,
  oak,
  lit,
  node,
  slab,
  oval,
  drum,
  rod,
  tube,
  light,
  form,
  surfaceMat,
  instances,
} from './workshop.js'
const clapboard = surfaceMat(0x9d3023, 'oak', 2, 0.76)
const roof = surfaceMat(0x393435, 'iron', 3, 0.63)
export function windowFrame(p, x, y, z, on = false, w = 1.09, h = 1.57) {
  const q = node(p, x, y, z)
  slab(q, cream, 0, 0, 0, w + 0.18, h + 0.18, 0.109)
  slab(q, on ? lit(0xffaf54, 1.98) : 0x213341, 0, 0, 0.065, w, h, 0.03)
  slab(q, cream, 0, 0, 0.109, 0.043, h, 0.042)
  for (const s of [-1, 1]) slab(q, cream, 0, (s * h) / 6, 0.102, w, 0.047, 0.044)
  slab(q, cream, 0, -h / 2 - 0.063, 0.088, w + 0.26, 0.074, 0.241)
}
export function cottage(p, x, z, litRoom = false, shed = false) {
  const h = node(p, x, 0, z)
  eaves(h, shed)
  slab(h, clapboard, 0, 2.1, 0, 7, 4.2, 6)
  const gable = new T.Shape()
  gable.moveTo(-3.5, 4.2)
  gable.lineTo(0, 6.53)
  gable.lineTo(3.5, 4.2)
  gable.lineTo(-3.5, 4.2)
  form(h, new T.ExtrudeGeometry(gable, { depth: 6, bevelEnabled: false }), clapboard, 0, 0, -3)
  for (const side of [-1, 1]) {
    const r = node(h, 1.91 * side, 5.318, 0)
    r.rotation.z = -side * 0.59
    slab(r, roof, 0, 0, 0, 4.718, 0.181, 6.694)
    slab(r, cream, 0, 0, 3.376, 4.74, 0.224, 0.103)
    instances(r, new T.BoxGeometry(4.715, 0.045, 0.026), iron, 24, (o, i) => {
      o.position.set(0, 0.098, i * 0.28 - 3.17)
    })
    slab(h, cream, side * 3.449, 2.028, 3.029, 0.187, 4.02, 0.101)
    if (!shed) windowFrame(h, side * 2, 2.041, 3.015, litRoom && side === 1)
    for (let j = 0; j < 2; j++) {
      const wall = node(h, 3.501 * side, 2.04, j * 2.7 - 1.42)
      wall.rotation.y = (side * PI) / 2
      windowFrame(wall, 0, 0, 0)
    }
  }
  slab(h, red, 1.25, 5.777, -1.19, 0.654, 2.5, 0.719)
  slab(h, black, 1.25, 7.035, -1.19, 0.801, 0.156, 0.821)
  slab(h, oak, 0, 1.355, 3.057, shed ? 3 : 1.381, 2.69, 0.122)
  if (shed) {
    for (const s of [-1, 1]) rod(h, iron, 0.076, [s * 1.436, 0.115, 3.152], [-s * 1.436, 2.62, 3.152])
  } else {
    windowFrame(h, 0, 4.89, 3.008, false, 0.667, 0.714)
    for (let j = 0; j < 3; j++) slab(h, oak, 0, 0.084 + j * 0.133, 3.816 - j * 0.315, 1.817, 0.154, 0.324)
  }
  return h
}
export function radio(p, x, y, z) {
  const r = node(p, x, y, z)
  slab(r, oak, 0, 0.112, 0, 0.396, 0.216, 0.147, 0.019)
  slab(r, 0x383024, 0, 0.112, 0.076, 0.365, 0.19, 0.015)
  for (let j = 0; j < 25; j++) slab(r, 0xb49666, -0.16 + j * 0.009, 0.107, 0.087, 0.004, 0.161, 0.006)
  slab(r, lit(0xfbbc56, 1.5), 0.117, 0.151, 0.087, 0.104, 0.037, 0.005)
  for (let j = 0; j < 11; j++) slab(r, black, 0.072 + j * 0.009, 0.155, 0.091, 0.002, 0.013, 0.002)
  for (let i = 0; i < 2; i++) drum(r, steel, 0.086 + i * 0.061, 0.069, 0.096, 0.021, 0.026, 'z')
  rod(r, steel, 0.002, [-0.12, 0.213, 0], [-0.416, 0.662, 0])
  light(r, 0xff9832, 0.039, 0.135, 0.134, 0.118)
  return r
}
export function mug(p, x, y, z) {
  const cup = node(p, x, y, z)
  turnCup(cup)
  return cup
}
function turnCup(p) {
  drum(p, cream, 0, 0.056, 0, 0.051, 0.112)
  drum(p, 0x2d1209, 0, 0.112, 0, 0.047, 0.001)
  tube(p, cream, 0.008, [0.046, 0.089, 0], [0.083, 0.081, 0], [0.079, 0.039, 0], [0.045, 0.023, 0])
}
export function pot(p, x, y, z) {
  const q = node(p, x, y, z)
  oval(q, steel, 0, 0.107, 0, 0.141, 0.123, 0.141)
  drum(q, black, 0, 0.208, 0, 0.087, 0.019)
  oval(q, black, 0, 0.23, 0, 0.025)
  tube(q, steel, 0.027, [-0.11, 0.107, 0], [-0.172, 0.152, 0], [-0.194, 0.213, 0])
  tube(q, black, 0.013, [-0.093, 0.16, 0], [-0.11, 0.318, 0], [0.11, 0.318, 0], [0.093, 0.154, 0])
  return q
}
export function skiff(p, x, z, color = cream) {
  const q = node(p, x, 0, z)
  // Frames, gunwales and individual clinker planks follow the same rising sheer.
  const rail = (s, h) =>
    range(11, (j) => {
      const a = j / 5 - 1
      return [a * 2.28, 0.071 + h + 0.234 * a ** 4, s * (0.589 + h * 0.44) * (1 - a * a) ** 0.62]
    })
  oval(q, oak, 0, 0.11, 0, 2.057, 0.154, 0.593)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 9; j++) tube(q, color, 0.035, ...rail(s, j * 0.05))
    tube(q, oak, 0.037, ...rail(s, 0.449))
  }
  for (const x of [-1.17, 0, 1.17]) slab(q, oak, x, 0.414, 0, 0.278, 0.047, 1.285)
  return q
}
