// Indoor clutter: what gets left on tables and hung on walls.
import { study } from './gallery.js'
import { mug } from './town.js'
import {
  T,
  PI,
  tau,
  sin,
  cos,
  rng,
  node,
  slab,
  oval,
  drum,
  rod,
  tube,
  hoop,
  turn,
  form,
  finish,
  lit,
  bitmap,
  type,
  glass,
  brass,
  steel,
  iron,
  black,
  cream,
  red,
  surfaceMat,
  instances,
} from './workshop.js'

export function cup(p, x, y, z, turnBy = 0) {
  const q = node(p, x, y, z)
  q.rotation.y = turnBy
  turn(q, cream, 0, 0, 0, [
    [0, 0],
    [0.05, 0.001],
    [0.078, 0.011],
    [0.079, 0.014],
    [0.05, 0.008],
    [0, 0.007],
  ])
  mug(q, 0, 0.008, 0)
  rod(q, steel, 0.0026, [0.045, 0.014, 0.03], [0.1, 0.016, 0.062])
  oval(q, steel, 0.045, 0.014, 0.03, 0.011, 0.004, 0.015)
  return q
}
export function pencil(p, x, y, z, angle = 0, color = 0xd7a528) {
  const q = node(p, x, y + 0.0045, z)
  q.rotation.y = angle
  drum(q, color, 0, 0, 0, 0.0045, 0.165, 'x')
  form(q, new T.ConeGeometry(0.0045, 0.018, 8), finish(0xc9a577, 0.8), 0.0915, 0, 0).rotation.z = -PI / 2
  drum(q, steel, -0.086, 0, 0, 0.0048, 0.012, 'x')
  drum(q, 0xb86a62, -0.098, 0, 0, 0.0046, 0.014, 'x')
  return q
}
// A manila folder with a few sheets creeping out of it, and a label.
export function folder(p, x, y, z, angle = 0, color = 0x8b6f46, label = 'PROTOKOLL') {
  const q = node(p, x, y, z)
  q.rotation.y = angle
  for (let i = 0; i < 4; i++)
    slab(q, 0xe9e4d6, 0.004 * sin(i * 3), 0.003 + i * 0.0012, 0.006 * cos(i * 2), 0.205, 0.001, 0.29).rotation.y = 0.02 * sin(i)
  slab(q, color, 0, 0.001, 0, 0.23, 0.002, 0.31)
  slab(q, color, 0.002, 0.009, 0, 0.23, 0.002, 0.31)
  slab(q, color, 0.06, 0.009, -0.165, 0.08, 0.002, 0.025)
  type(q, label, 0.13, 0.034, 0, 0.0102, -0.06, '#2a2622', '#e9e4d6').rotation.x = -PI / 2
  return q
}
export function carafe(p, x, y, z) {
  turn(p, glass, x, y, z, [
    [0, 0],
    [0.065, 0.004],
    [0.074, 0.06],
    [0.052, 0.125],
    [0.024, 0.17],
    [0.022, 0.215],
    [0.033, 0.232],
  ])
  turn(p, finish(0x9fc4cc, 0.05, 0.2, { transparent: true, opacity: 0.35, depthWrite: false }), x, y + 0.004, z, [
    [0, 0],
    [0.06, 0.004],
    [0.069, 0.055],
    [0.053, 0.11],
    [0, 0.112],
  ])
}
export function tumbler(p, x, y, z) {
  turn(p, glass, x, y, z, [
    [0, 0],
    [0.03, 0.002],
    [0.034, 0.05],
    [0.037, 0.1],
  ])
}
export function bottle(p, x, y, z, color = 0x23381f) {
  const skin = finish(color, 0.08, 0.3)
  turn(p, skin, x, y, z, [
    [0, 0],
    [0.038, 0.002],
    [0.038, 0.19],
    [0.026, 0.225],
    [0.013, 0.25],
    [0.012, 0.31],
    [0, 0.312],
  ])
  drum(p, 0xd9cfb4, x, y + 0.11, z, 0.039, 0.09)
  drum(p, red, x, y + 0.3, z, 0.014, 0.03)
}
export function spectacles(p, x, y, z, angle = 0) {
  const q = node(p, x, y + 0.004, z)
  q.rotation.y = angle
  for (const s of [-1, 1]) {
    hoop(q, brass, s * 0.035, 0, 0, 0.027, 0.0024, 'y')
    rod(q, brass, 0.0018, [s * 0.062, 0, 0], [s * 0.066, 0, -0.11])
  }
  rod(q, brass, 0.0018, [-0.009, 0, 0], [0.009, 0, 0])
  return q
}
export function inkPad(p, x, y, z) {
  const q = node(p, x, y, z)
  slab(q, iron, 0, 0.012, 0, 0.16, 0.024, 0.1, 0.006)
  slab(q, 0x8a1c18, 0, 0.0245, 0, 0.13, 0.003, 0.074)
  slab(q, iron, 0, 0.04, -0.075, 0.16, 0.01, 0.09, 0.004).rotation.x = 0.7
}
export function bread(p, x, y, z) {
  const q = node(p, x, y, z)
  turn(q, finish(0x8a6a3a, 0.95), 0, 0, 0, [
    [0, 0],
    [0.09, 0.004],
    [0.13, 0.055],
    [0.135, 0.06],
    [0.12, 0.052],
    [0, 0.012],
  ])
  const crust = surfaceMat(0xa8682c, 'earth', 2, 0.8, 0.004)
  for (let i = 0; i < 5; i++)
    oval(q, crust, 0.05 * sin(i * 2.4), 0.047 + 0.012 * (i % 2), 0.05 * cos(i * 2.4), 0.055, 0.028, 0.036).rotation.y = i
  return q
}
export function cruet(p, x, y, z) {
  for (const [dx, top] of [
    [-0.025, 0xe9e7df],
    [0.025, 0x3a302a],
  ]) {
    drum(p, glass, x + dx, y + 0.035, z, 0.018, 0.07)
    drum(p, top, x + dx, y + 0.025, z, 0.015, 0.045)
    drum(p, steel, x + dx, y + 0.076, z, 0.019, 0.015)
  }
}
export function napkin(p, x, y, z, color = 0x7a2a28, angle = 0) {
  const q = node(p, x, y, z)
  q.rotation.y = angle
  slab(q, surfaceMat(color, 'linen', 3, 0.95, 0.001), 0, 0.006, 0, 0.11, 0.012, 0.19, 0.004)
  slab(q, brass, 0, 0.007, 0, 0.116, 0.016, 0.026, 0.004)
}
// One of the gallery's oil studies in a gilt frame. Which one follows from the seed and the place on the wall, so it
// is the same however the sets are built.
export function picture(p, x, y, z, w = 0.8, h = 0.55, seed = 1) {
  const q = node(p, x, y, z)
  const map = study(Math.abs(Math.round(seed * 4 + x * 3 + z * 2)), w / h)
  form(q, new T.PlaneGeometry(w, h), finish(0xffffff, 0.6, 0, { map }), 0, 0, 0.022)
  const gilt = finish(0x9a7a34, 0.35, 0.75)
  for (const s of [-1, 1]) {
    slab(q, gilt, 0, (s * (h + 0.07)) / 2, 0.025, w + 0.14, 0.075, 0.05, 0.015)
    slab(q, gilt, (s * (w + 0.07)) / 2, 0, 0.025, 0.075, h, 0.05, 0.015)
    slab(q, brass, 0, (s * h) / 2, 0.035, w, 0.012, 0.03)
    slab(q, brass, (s * w) / 2, 0, 0.035, 0.012, h, 0.03)
  }
  return q
}
export function clock(p, x, y, z, r = 0.2) {
  const q = node(p, x, y, z)
  drum(q, iron, 0, 0, 0, r * 1.12, 0.06, 'z')
  drum(q, cream, 0, 0, 0.032, r, 0.01, 'z')
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    slab(q, black, r * 0.82 * sin(a), r * 0.82 * cos(a), 0.04, r * 0.04, r * 0.14, 0.003).rotation.z = -a
  }
  rod(q, black, r * 0.035, [0, 0, 0.045], [-r * 0.45, r * 0.2, 0.045])
  rod(q, black, r * 0.022, [0, 0, 0.05], [r * 0.2, -r * 0.7, 0.05])
  return q
}
// Hanging folds, from a rod.
export function curtain(p, x, y, z, w, h, color = 0x5a2a28) {
  const q = node(p, x, y, z)
  const cloth = surfaceMat(color, 'linen', 6, 0.97, 0.002)
  const n = Math.max(3, Math.round(w / 0.07))
  for (let i = 0; i < n; i++) drum(q, cloth, (i / (n - 1) - 0.5) * w, -h / 2, 0.025 * sin(i * 2.2), w / n / 1.6, h)
  rod(q, brass, 0.022, [-w * 0.62, 0.03, 0], [w * 0.62, 0.03, 0])
  return q
}
// A notice pinned up, in Swedish.
export function notice(p, lines, x, y, z, w = 0.5, h = 0.66, paper = '#e9e3d2') {
  const map = bitmap(384, 512, (g, W, H) => {
    g.fillStyle = paper
    g.fillRect(0, 0, W, H)
    g.fillStyle = '#23201c'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = '600 62px Inter'
    g.fillText(lines[0], W / 2, 70, W - 40)
    g.fillRect(40, 122, W - 80, 5)
    g.font = '500 36px Inter'
    lines.slice(1).forEach((l, i) => g.fillText(l, W / 2, 190 + i * 62, W - 50))
    g.fillStyle = 'rgba(35,32,28,0.35)'
    for (let i = 0; i < 4; i++) g.fillRect(50, 410 + i * 22, W - 100 - (i % 2) * 60, 5)
  })
  const q = form(p, new T.PlaneGeometry(w, h), finish(0xffffff, 0.8, 0, { map }), x, y, z)
  return q
}
// A shelf of ring binders.
export function binders(p, x, y, z, w = 1, seed = 5) {
  const q = node(p, x, y, z)
  const rand = rng(seed)
  slab(q, surfaceMat(0x6a4a2c, 'oak', 1, 0.6), 0, 0, 0, w, 0.035, 0.3)
  const colors = [0x26364a, 0x5a2a24, 0x3b4a38, 0x6a6258, 0x1f2124]
  let at = -w / 2 + 0.06
  while (at < w / 2 - 0.06) {
    const t = 0.045 + rand() * 0.035,
      h = 0.27 + rand() * 0.05
    const lean = rand() < 0.08 ? 0.22 : 0
    const b = node(q, at + t / 2, h / 2 + 0.02, 0)
    b.rotation.z = -lean
    slab(b, colors[Math.floor(rand() * colors.length)], 0, 0, 0, t, h, 0.25, 0.004)
    slab(b, cream, 0, 0.06, 0.127, t * 0.66, 0.08, 0.002)
    drum(b, black, 0, -0.08, 0.127, 0.011, 0.004, 'z')
    at += t + 0.006 + lean * 0.2
  }
  return q
}
export function pottedPlant(p, x, y, z, s = 1) {
  const q = node(p, x, y, z)
  q.scale.setScalar(s)
  turn(q, finish(0x9a5238, 0.85), 0, 0, 0, [
    [0, 0],
    [0.11, 0.004],
    [0.16, 0.26],
    [0.175, 0.3],
    [0.14, 0.29],
    [0, 0.27],
  ])
  const leaf = new T.SphereGeometry(1, 12, 8)
  instances(q, leaf, finish(0x2f4a24, 0.7), 90, (o, i) => {
    const a = i * 2.4,
      h = i / 90,
      r = 0.24 * sin(PI * (0.15 + 0.8 * h))
    o.position.set(r * cos(a), 0.34 + h * 0.56, r * sin(a))
    o.scale.set(0.075, 0.009, 0.038)
    o.rotation.set(0.3 * sin(i), -a, 0.5 - h)
  })
  rod(q, 0x4a3a24, 0.012, [0, 0.27, 0], [0, 0.85, 0])
  return q
}
const flame = lit(0xffb060, 1.6)
export function sconce(p, x, y, z) {
  const q = node(p, x, y, z)
  slab(q, brass, 0, 0, 0, 0.09, 0.26, 0.025, 0.01)
  tube(q, brass, 0.009, [0, -0.06, 0], [0, -0.08, 0.09], [0, 0, 0.13])
  drum(q, cream, 0, 0.05, 0.13, 0.014, 0.1)
  oval(q, flame, 0, 0.125, 0.13, 0.012, 0.03, 0.012)
  return q
}
