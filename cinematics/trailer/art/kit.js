// Small things that make a place look used: ground cover, fences, street furniture, boats' gear and birds.
// Anything repeated many times is instanced.
import { conifer, spruceGeometry } from './trees.js'
import { granite } from './village.js'
import {
  T,
  V,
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
  finish,
  lit,
  instances,
  surfaceMat,
  bitmap,
  oak,
  iron,
  steel,
  black,
  cream,
  red,
} from './workshop.js'

const box = new T.BoxGeometry()
const post = new T.CylinderGeometry(1, 1, 1, 8)
const blade = new T.ConeGeometry(0.5, 1, 3).translate(0, 0.5, 0)
const pebble = new T.IcosahedronGeometry(1, 0)
const leaf = new T.OctahedronGeometry(1)
const bud = new T.SphereGeometry(1, 8, 6)
const white = finish(0xffffff, 0.92)
const grey = surfaceMat(0x8f877a, 'oak', 1, 0.95, 0.006)

const tone = (color, rand, vary = 0.35) => new T.Color(color).multiplyScalar(1 - vary / 2 + rand() * vary)
// A spot in `area` = [x0, x1, z0, z1].
const spot = ([x0, x1, z0, z1], rand) => [x0 + rand() * (x1 - x0), z0 + rand() * (z1 - z0)]

export function tufts(p, area, n, { h = 0.3, color = 0x5f7232, y = 0, seed = 7 } = {}) {
  const rand = rng(seed)
  let at
  const mesh = instances(p, blade, white, n * 5, (o, i) => {
    if (!(i % 5)) at = spot(area, rand)
    o.position.set(at[0] + (rand() - 0.5) * h * 0.5, y, at[1] + (rand() - 0.5) * h * 0.5)
    o.scale.set(h * 0.08, h * (0.5 + rand()), h * 0.08)
    o.rotation.set((rand() - 0.5) * 0.9, rand() * tau, (rand() - 0.5) * 0.9)
    return tone(color, rand, 0.6)
  })
  mesh.castShadow = false
  return mesh
}
export function stones(p, area, n, { r = 0.08, color = 0x8c867d, y = 0, seed = 11 } = {}) {
  const rand = rng(seed)
  return instances(p, pebble, white, n, (o) => {
    const [x, z] = spot(area, rand),
      s = r * (0.35 + 1.3 * rand() ** 3)
    o.position.set(x, y + s * 0.2, z)
    o.scale.set(s * (0.8 + rand()), s * 0.55, s)
    o.rotation.set(rand(), rand() * tau, rand())
    return tone(color, rand, 0.5)
  })
}
export function blooms(p, area, n, { colors = [0xf1ead8, 0xd9b23a, 0x8a74b5], h = 0.3, y = 0, seed = 13 } = {}) {
  const rand = rng(seed)
  const at = range(n, () => [...spot(area, rand), h * (0.5 + rand()), rand()])
  instances(p, post, finish(0x52702a, 0.9), n, (o, i) => {
    const [x, z, t] = at[i]
    o.position.set(x, y + t / 2, z)
    o.scale.set(0.006, t, 0.006)
  }).castShadow = false
  instances(p, bud, white, n, (o, i) => {
    const [x, z, t, c] = at[i]
    o.position.set(x, y + t, z)
    o.scale.set(h * 0.11, h * 0.06, h * 0.11)
    return new T.Color(colors[Math.floor(c * colors.length)])
  }).castShadow = false
}
// Juniper, willow or lilac: a clump of small leaves.
export function shrub(p, x, z, s = 0.6, color = 0x3f5a28, y = 0) {
  const rand = rng(Math.abs(Math.round(x * 71 + z * 37)) + 5)
  const q = node(p, x, y, z)
  instances(q, leaf, white, 260, (o) => {
    const a = rand() * tau,
      h = rand(),
      r = Math.cbrt(rand()) * s * sin(PI * (0.18 + 0.75 * h))
    o.position.set(r * cos(a), h * s * 1.35, r * sin(a))
    o.scale.set(s * 0.09, s * 0.045, s * 0.07)
    o.rotation.set(rand() * 6, rand() * 6, rand() * 6)
    return tone(color, rand, 0.7)
  })
  return q
}
export function reeds(p, area, n, { h = 1, y = -0.1, seed = 17, color = 0x8a8448 } = {}) {
  const rand = rng(seed)
  const at = range(n, () => [...spot(area, rand), h * (0.55 + 0.8 * rand()), (rand() - 0.5) * 0.25])
  instances(p, post, white, n, (o, i) => {
    const [x, z, t, lean] = at[i]
    o.position.set(x + (lean * t) / 2, y + t / 2, z)
    o.scale.set(0.009, t, 0.009)
    o.rotation.z = -lean
    return tone(color, rand, 0.55)
  }).castShadow = false
  instances(p, bud, finish(0x5b3a22, 0.95), Math.floor(n / 6), (o, i) => {
    const [x, z, t, lean] = at[i * 6]
    o.position.set(x + lean * t, y + t, z)
    o.scale.set(0.028, 0.11, 0.028)
  }).castShadow = false
}
export function lilies(p, area, n, { y = 0.03, seed = 19 } = {}) {
  const rand = rng(seed)
  const pad = new T.CircleGeometry(1, 14, 0.35, tau - 0.35).rotateX(-PI / 2)
  instances(p, pad, white, n, (o, i) => {
    const [x, z] = spot(area, rand)
    o.position.set(x, y + (i % 3) * 0.002, z)
    o.scale.setScalar(0.09 + 0.12 * rand())
    o.rotation.y = rand() * tau
    return tone(0x4b6b2c, rand, 0.5)
  }).castShadow = false
}
// Posts and two rails from one point to the other.
export function fence(p, from, to, { h = 0.9, y = 0, step = 2, m = grey } = {}) {
  const a = V(from[0], y, from[1]),
    d = V(to[0] - from[0], 0, to[1] - from[1])
  const n = Math.max(1, Math.round(d.length() / step))
  instances(p, box, m, n + 1, (o, i) => {
    o.position.copy(a).addScaledVector(d, i / n)
    o.position.y = y + h / 2
    o.scale.set(0.09, h, 0.09)
    o.rotation.y = sin(i * 5) * 0.3
  })
  for (const k of [0.55, 0.88]) rod(p, m, 0.028, [from[0], y + h * k, from[1]], [to[0], y + h * k, to[1]])
}
// Finnish reflector posts along a road that runs along x.
export function markers(p, x0, x1, z, step = 12, y = 0) {
  const n = Math.floor((x1 - x0) / step) + 1
  const place = (at, sx, sy, sz) => (o, i) => {
    o.position.set(x0 + i * step, y + at, z)
    o.scale.set(sx, sy, sz)
  }
  instances(p, box, finish(0xe6e4dc, 0.6), n, place(0.45, 0.06, 0.9, 0.09))
  instances(p, box, iron, n, place(0.78, 0.065, 0.13, 0.095))
  instances(p, box, lit(0xd9b56a, 0.7), n, place(0.78, 0.072, 0.06, 0.04)).castShadow = false
}
// Cracks, patches and grit on a road surface lying along x, or along z with `alongZ`.
export function wear(p, length, width, { y = 0.064, x = 0, z = 0, alongZ = false, seed = 23 } = {}) {
  const rand = rng(seed)
  const q = node(p, x, y, z)
  if (alongZ) q.rotation.y = PI / 2
  const tar = finish(0x1d1d20, 0.45)
  instances(q, box, tar, Math.round(length * 1.6), (o) => {
    o.position.set((rand() - 0.5) * length, 0, (rand() - 0.5) * width * 0.94)
    o.scale.set(0.3 + rand() * 1.1, 0.002, 0.014)
    o.rotation.y = (rand() - 0.5) * (rand() < 0.2 ? 3 : 0.5)
  }).castShadow = false
  instances(q, box, finish(0x2a2a2e, 0.9), Math.round(length / 14), (o) => {
    o.position.set((rand() - 0.5) * length, -0.001, (rand() - 0.5) * width * 0.6)
    o.scale.set(1 + rand() * 3, 0.002, 0.5 + rand() * 1.4)
  }).castShadow = false
  for (const s of [-1, 1])
    stones(q, [-length / 2, length / 2, s * width * 0.5, s * (width * 0.5 + 0.9)], Math.round(length * 7), {
      r: 0.035,
      y: -0.02,
      seed: seed + s + 2,
    })
}
export function bin(p, x, z, color = 0x3d5a45, y = 0) {
  const q = node(p, x, y, z)
  drum(q, color, 0, 0.45, 0, 0.26, 0.9)
  for (const h of [0.1, 0.5, 0.86]) hoop(q, iron, 0, h, 0, 0.265, 0.014, 'y')
  drum(q, iron, 0, 0.93, 0, 0.29, 0.06)
  slab(q, black, 0, 0.74, 0.255, 0.24, 0.09, 0.03)
  return q
}
export function bench(p, x, z, facing = 0, y = 0) {
  const q = node(p, x, y, z)
  q.rotation.y = facing
  const wood = surfaceMat(0x8a6642, 'oak', 1, 0.8)
  for (let i = 0; i < 4; i++) slab(q, wood, 0, 0.45, -0.17 + i * 0.11, 1.8, 0.035, 0.085)
  for (let i = 0; i < 3; i++) slab(q, wood, 0, 0.62 + i * 0.13, -0.24 - i * 0.02, 1.8, 0.1, 0.03)
  for (const s of [-0.72, 0.72]) {
    slab(q, iron, s, 0.22, 0, 0.06, 0.45, 0.42)
    slab(q, iron, s, 0.68, -0.27, 0.05, 0.5, 0.04)
  }
  return q
}
export function crate(p, x, y, z, s = 0.5, turn = 0) {
  const q = node(p, x, y, z)
  q.rotation.y = turn
  const wood = surfaceMat(0x9a7646, 'oak', 1, 0.9)
  slab(q, 0x4a3822, 0, s * 0.36, 0, s * 0.92, s * 0.64, s * 0.92)
  for (let k = 0; k < 3; k++)
    for (const [a, b, w, d] of [
      [0, 0.48, 1, 0.04],
      [0, -0.48, 1, 0.04],
      [0.48, 0, 0.04, 1],
      [-0.48, 0, 0.04, 1],
    ])
      slab(q, wood, a * s, s * (0.12 + k * 0.24), b * s, w * s, s * 0.18, d * s)
  for (const a of [-1, 1]) for (const b of [-1, 1]) slab(q, wood, a * s * 0.48, s * 0.36, b * s * 0.48, s * 0.09, s * 0.72, s * 0.09)
  return q
}
export function barrel(p, x, y, z, color = 0x6a4a2c, r = 0.3, h = 0.8) {
  const q = node(p, x, y, z)
  drum(q, color, 0, h / 2, 0, r, h)
  oval(q, color, 0, h / 2, 0, r * 1.09, h * 0.42, r * 1.09)
  for (const k of [0.08, 0.3, 0.7, 0.92]) hoop(q, iron, 0, h * k, 0, r * (k === 0.3 || k === 0.7 ? 1.08 : 1.01), 0.012, 'y')
  return q
}
export function bucket(p, x, y, z, color = 0xb8bfc0) {
  const q = node(p, x, y, z)
  form(q, new T.CylinderGeometry(0.17, 0.13, 0.3, 20, 1, true), finish(color, 0.35, 0.6, { side: T.DoubleSide }), 0, 0.15, 0)
  drum(q, iron, 0, 0.01, 0, 0.13, 0.015)
  hoop(q, steel, 0, 0.3, 0, 0.17, 0.008, 'y')
  tube(q, iron, 0.005, [-0.17, 0.29, 0], [-0.1, 0.42, 0.03], [0.1, 0.42, 0.03], [0.17, 0.29, 0])
  return q
}
export function coil(p, x, y, z, r = 0.22, color = 0xb59a6a) {
  const q = node(p, x, y, z)
  for (let i = 0; i < 6; i++) hoop(q, color, 0.008 * sin(i * 2), 0.02 + i * 0.022, 0.008 * cos(i * 3), r - i * 0.012, 0.016, 'y')
  return q
}
export function ladder(p, x, y, z, h = 2, m = oak) {
  const q = node(p, x, y, z)
  for (const s of [-0.22, 0.22]) rod(q, m, 0.03, [s, 0, 0], [s, h, 0])
  for (let k = 0.25; k < h; k += 0.28) rod(q, m, 0.018, [-0.22, k, 0], [0.22, k, 0])
  return q
}
export function cone(p, x, z, y = 0) {
  const q = node(p, x, y, z)
  slab(q, black, 0, 0.02, 0, 0.42, 0.04, 0.42, 0.01)
  form(q, new T.ConeGeometry(0.15, 0.65, 20), finish(0xc8521c, 0.6), 0, 0.36, 0)
  for (const [h, r] of [
    [0.3, 0.092],
    [0.46, 0.056],
  ])
    form(q, new T.CylinderGeometry(r - 0.013, r + 0.004, 0.08, 20, 1, true), finish(0xe8e6dc, 0.4), 0, h, 0)
  return q
}
export function hayBale(p, x, z, turn = 0, y = 0) {
  const q = node(p, x, y + 0.6, z)
  q.rotation.y = turn
  const hay = surfaceMat(0xb39a52, 'earth', 3, 0.98, 0.06)
  drum(q, hay, 0, 0, 0, 0.6, 1.15, 'x')
  for (const s of [-0.3, 0, 0.3]) hoop(q, 0x3a4a3a, s, 0, 0, 0.605, 0.008, 'x')
  for (const s of [-1, 1]) for (let r = 0.12; r < 0.55; r += 0.11) hoop(q, 0x8c7738, s * 0.578, 0, 0, r, 0.012, 'x')
  return q
}
// Split logs under a tin lid.
export function woodpile(p, x, z, turn = 0, y = 0) {
  const q = node(p, x, y, z)
  q.rotation.y = turn
  const rand = rng(41)
  const cut = surfaceMat(0xc7a26a, 'oak', 1, 0.9)
  instances(q, post, cut, 70, (o, i) => {
    o.position.set((i % 14) * 0.16 - 1.04 + (rand() - 0.5) * 0.03, 0.09 + Math.floor(i / 14) * 0.15, (rand() - 0.5) * 0.08)
    o.scale.set(0.075 + 0.012 * rand(), 0.42, 0.075 + 0.012 * rand())
    o.rotation.x = PI / 2
  })
  for (const s of [-1.16, 1.16]) slab(q, oak, s, 0.42, 0, 0.07, 0.84, 0.3)
  slab(q, finish(0x3b4042, 0.5, 0.5), 0, 0.86, 0, 2.5, 0.03, 0.56)
  return q
}
export function mailbox(p, x, z, color = 0x2f4a3a, y = 0) {
  const q = node(p, x, y, z)
  slab(q, oak, 0, 0.55, 0, 0.09, 1.1, 0.09)
  slab(q, color, 0, 1.22, 0, 0.36, 0.3, 0.46, 0.05)
  slab(q, steel, 0, 1.29, 0.235, 0.22, 0.025, 0.012)
  slab(q, cream, 0, 1.19, 0.235, 0.14, 0.07, 0.006)
  return q
}
// Red with a yellow stripe along it and one across it near the pole, in the proportions of the real one.
let pennant
function vimpel() {
  pennant ??= bitmap(1024, 96, (g, w, h) => {
    g.fillStyle = '#d21034'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#ffcc00'
    g.fillRect(0, h / 3, w, h / 3)
    g.fillRect(w * 0.067, 0, w * 0.033, h)
  })
  return pennant.clone()
}
export function flagpole(p, x, z, h = 9, y = 0) {
  const q = node(p, x, y, z)
  drum(q, 0xe4e2da, 0, h / 2, 0, 0.07, h)
  oval(q, 0xd9b45a, 0, h + 0.08, 0, 0.11)
  // the Swedish-speaking Finns' pennant, half the pole long, hanging in a light wind
  const L = h * 0.48,
    W = L / 10,
    N = 40
  const g = new T.PlaneGeometry(1, 1, N, 2)
  const cloth = form(q, g, finish(0xffffff, 0.85, 0, { map: vimpel(), side: T.DoubleSide }), 0.08, h - 0.12, 0)
  cloth.frustumCulled = false
  const at = g.attributes.position
  cloth.userData.wave = (t) => {
    let px = 0,
      py = -W / 2
    for (let i = 0; i <= N; i++) {
      const k = i / N
      const gust = 0.5 + 0.5 * sin(t * 0.9 + x)
      // steep from the hoist on, the tail lifted a little by each gust
      const a = -(1.42 - 0.16 * gust) * Math.min(1, k * 7) + (0.12 + 0.2 * gust) * k * k + 0.2 * sin(k * 8 - t * 3.2 + x) * k
      if (i) {
        px += (L / N) * cos(a)
        py += (L / N) * sin(a)
      }
      const wide = (W / 2) * (1 - 0.667 * k)
      const out = 0.16 * L * 0.5 * sin(k * 9 - t * 3.6 + x) * k
      for (let j = 0; j < 3; j++) at.setXYZ(j * (N + 1) + i, px - (1 - j) * wide * sin(a), py + (1 - j) * wide * cos(a), out)
    }
    at.needsUpdate = true
    g.computeVertexNormals()
  }
  cloth.userData.wave(0)
  rod(q, cream, 0.008, [0.09, h - 0.05, 0], [0.06, 1.2, 0.05])
  return q
}
export function bicycle(p, x, z, turn = 0, y = 0, color = 0x274c66) {
  const q = node(p, x, y, z)
  q.rotation.y = turn
  for (const s of [-0.55, 0.55]) {
    hoop(q, black, s, 0.34, 0, 0.33, 0.025)
    hoop(q, steel, s, 0.34, 0, 0.29, 0.008)
    for (let k = 0; k < 8; k++) {
      const a = (k * PI) / 8
      rod(q, steel, 0.0025, [s - 0.29 * cos(a), 0.34 - 0.29 * sin(a), 0], [s + 0.29 * cos(a), 0.34 + 0.29 * sin(a), 0])
    }
  }
  const frame = finish(color, 0.35, 0.4)
  for (const [a, b] of [
    [[-0.55, 0.34], [-0.05, 0.3]],
    [[-0.05, 0.3], [-0.2, 0.75]],
    [[-0.55, 0.34], [-0.2, 0.72]],
    [[-0.2, 0.7], [0.36, 0.74]],
    [[-0.05, 0.3], [0.38, 0.72]],
    [[0.55, 0.34], [0.34, 0.9]],
  ])
    rod(q, frame, 0.018, [...a, 0], [...b, 0])
  slab(q, black, -0.22, 0.8, 0, 0.25, 0.05, 0.1, 0.02)
  rod(q, steel, 0.014, [0.34, 0.92, -0.22], [0.34, 0.92, 0.22])
  drum(q, iron, -0.05, 0.3, 0, 0.09, 0.02, 'z')
  slab(q, iron, -0.6, 0.72, 0, 0.3, 0.02, 0.14)
  form(q, new T.CylinderGeometry(0.17, 0.13, 0.2, 10, 3, true), finish(0x8a6a3a, 0.9, 0, { wireframe: true }), 0.56, 0.84, 0)
  return q
}
// Low islands of granite with their own spruces.
export function skerry(p, x, z, w = 8, seed = 1) {
  const rand = rng(seed * 57)
  granite(p, x, z, w, w * 0.14, seed)
  granite(p, x + w * 0.6, z + w * 0.2, w * 0.45, w * 0.09, seed + 3)
  const n = Math.round(w * 1.6)
  instances(p, spruceGeometry((seed % 6) + 1), conifer, n, (o) => {
    const h = 2 + rand() * w * 0.42
    o.position.set(x + (rand() - 0.5) * w * 1.3, w * 0.05, z + (rand() - 0.5) * w * 0.6)
    o.scale.setScalar(h)
    o.rotation.y = rand() * tau
    return new T.Color().setScalar(0.8 + 0.5 * rand())
  })
  for (let i = 0; i < 5; i++) shrub(p, x + (rand() - 0.5) * w * 1.5, z + w * 0.45 * (rand() - 0.2), 0.4 + rand() * 0.5, 0x5a6630, 0.1)
}
// A spar buoy, red or green.
export function sparBuoy(p, x, z, color = red) {
  const q = node(p, x, 0, z)
  drum(q, color, 0, 0.55, 0, 0.06, 1.5)
  drum(q, black, 0, 1.34, 0, 0.075, 0.16)
  drum(q, cream, 0, 1.12, 0, 0.066, 0.12)
  return q
}
// Gulls or crows circling `at`. Returns a mover for the scene's clock.
export function flock(p, at, n = 7, { radius = 9, color = 0xe4e4e0, size = 0.5, speed = 0.22 } = {}) {
  const m = finish(color, 0.8, 0, { side: T.DoubleSide })
  const wingShape = new T.BufferGeometry()
  wingShape.setAttribute('position', new T.Float32BufferAttribute([0.18, 0, 0, -0.2, 0, 0, -0.14, 0, 1], 3))
  wingShape.computeVertexNormals()
  const birds = range(n, (i) => {
    const b = node(p)
    b.scale.setScalar(size * (0.75 + 0.5 * ((i * 0.618) % 1)))
    oval(b, m, 0, 0, 0, 0.3, 0.09, 0.09)
    oval(b, m, 0.3, 0.05, 0, 0.08)
    const wings = [-1, 1].map((s) => {
      const w = form(b, wingShape, m)
      w.scale.z = s
      w.castShadow = false
      return { w, s }
    })
    return { b, wings }
  })
  return (t) =>
    birds.forEach(({ b, wings }, i) => {
      const a = t * speed * (0.8 + 0.4 * ((i * 0.37) % 1)) + i * 2.4,
        r = radius * (0.5 + 0.7 * ((i * 0.618) % 1))
      b.position.set(at[0] + r * cos(a), at[1] + 0.18 * radius * sin(a * 1.7 + i), at[2] + r * 0.55 * sin(a))
      b.rotation.y = -a - PI / 2
      const beat = sin(t * 7 + i * 1.9) * (0.5 + 0.5 * sin(t * 0.7 + i))
      for (const { w, s } of wings) w.rotation.x = -s * beat * 0.55
    })
}
export function ducks(p, at, n = 5, { y = 0.04, seed = 3 } = {}) {
  const rand = rng(seed)
  const brown = finish(0x6a5038, 0.9),
    head = finish(0x1f4a3a, 0.5, 0.3)
  const all = range(n, (i) => {
    const d = node(p)
    oval(d, brown, 0, 0.07, 0, 0.19, 0.1, 0.12)
    oval(d, brown, -0.16, 0.11, 0, 0.09, 0.045, 0.06)
    oval(d, i % 3 ? brown : head, 0.15, 0.2, 0, 0.065)
    oval(d, 0xc8922c, 0.225, 0.185, 0, 0.045, 0.018, 0.03)
    for (const s of [-1, 1]) {
      oval(d, black, 0.18, 0.215, s * 0.055, 0.01)
      oval(d, 0x8a7a66, -0.03, 0.1, s * 0.095, 0.13, 0.055, 0.035)
    }
    return { d, x: at[0] + (rand() - 0.5) * 2.4, z: at[2] + (rand() - 0.5) * 1.6, way: rand() * 0.6 - 0.3 }
  })
  return (t) =>
    all.forEach(({ d, x, z, way }, i) => {
      const run = 0.09 * t % 30
      d.position.set(x + run * cos(way), y + 0.012 * sin(t * 2 + i), z - run * sin(way))
      d.rotation.y = way + 0.12 * sin(t + i)
    })
}
// A tiled or plank floor's loose ends: sheets of paper, lying about.
export function papers(p, area, n, { y = 0, w = 0.21, h = 0.297, color = 0xe9e3d2, seed = 29 } = {}) {
  const rand = rng(seed)
  instances(p, box, finish(color, 0.95), n, (o, i) => {
    const [x, z] = spot(area, rand)
    o.position.set(x, y + 0.001 + i * 0.00004, z)
    o.scale.set(w, 0.0008, h)
    o.rotation.y = rand() * tau
  })
}
