// A dairy cow, 1.45 m at the withers, facing +z. It has no expression and does very little.
import { T, PI, tau, sin, cos, node, form, oval, drum, tube, finish, surface, mix, rng, black } from './workshop.js'
import { noise2 } from '../../intro/lib/rand.js'

// Cross sections from tail to neck: [z, centre height, half width, half height above, half height below]
const barrel = [
  [-1.17, 1.22, 0.02, 0.03, 0.03],
  [-1.14, 1.2, 0.13, 0.15, 0.17],
  [-1.04, 1.16, 0.235, 0.235, 0.29],
  [-0.84, 1.12, 0.3, 0.285, 0.33],
  [-0.55, 1.07, 0.315, 0.31, 0.36],
  [-0.2, 1.03, 0.355, 0.335, 0.4],
  [0.2, 1.03, 0.345, 0.345, 0.4],
  [0.5, 1.07, 0.285, 0.33, 0.39],
  [0.72, 1.14, 0.22, 0.27, 0.36],
  [0.92, 1.23, 0.15, 0.2, 0.28],
  [1.1, 1.32, 0.115, 0.165, 0.2],
  [1.3, 1.41, 0.1, 0.14, 0.14],
]
// Poll to muzzle, along the face: [distance, half width, forehead side, jaw side]
const skull = [
  [-0.07, 0.03, 0.03, 0.04],
  [-0.04, 0.085, 0.07, 0.1],
  [0.03, 0.108, 0.085, 0.135],
  [0.11, 0.108, 0.083, 0.14],
  [0.2, 0.087, 0.073, 0.115],
  [0.3, 0.071, 0.064, 0.086],
  [0.39, 0.073, 0.06, 0.077],
  [0.45, 0.083, 0.056, 0.078],
  [0.5, 0.074, 0.044, 0.062],
  [0.525, 0.02, 0.02, 0.022],
]
export const curve = (rows) => {
  const c = rows[0].map((_, k) => rows.map((r) => r[k]))
  return (u) => {
    const x = u * (rows.length - 1),
      i = Math.min(rows.length - 2, Math.floor(x)),
      f = x - i
    return c.map((v) => {
      const [a, b, d, e] = [v[Math.max(0, i - 1)], v[i], v[i + 1], v[Math.min(v.length - 1, i + 2)]]
      return b + 0.5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a)))
    })
  }
}
const hide = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, side: T.DoubleSide })
export function paint(g, pick) {
  const a = g.attributes.position,
    rgb = new Float32Array(a.count * 3),
    c = new T.Color(),
    rand = rng(8)
  for (let i = 0; i < a.count; i++) {
    pick(c, a.getX(i), a.getY(i), a.getZ(i))
    c.multiplyScalar(0.94 + 0.1 * rand()).toArray(rgb, i * 3)
  }
  g.setAttribute('color', new T.BufferAttribute(rgb, 3))
  return g
}
const dark = new T.Color(0x191513),
  pale = new T.Color(0xd8cfc0),
  flesh = new T.Color(0x8d6a5e)
const built = new Map()
function shapes(seed) {
  if (built.has(seed)) return built.get(seed)
  const along = curve(barrel),
    face = curve(skull)
  const body = surface(150, 130, (u, v) => {
    const [z, y, w, top, low] = along(v),
      a = tau * u,
      c = cos(a),
      s = sin(a)
    // a flat back with a ridge, and a belly that hangs
    const h = c > 0 ? top * c ** 0.78 : -low * Math.abs(c) ** 0.92
    return [w * Math.sign(s) * Math.abs(s) ** 0.84, y + h + 0.014 * Math.exp(-((s * 6) ** 2)) * (c > 0), z]
  })
  paint(body, (c, x, y, z) => {
    const n = noise2(z * 1.7 + seed * 3.7, y * 1.5 + Math.sign(x) * 4.1 + seed) + 0.25 * noise2(z * 7, y * 7 + x)
    c.copy(pale).lerp(dark, T.MathUtils.smoothstep(n, 0.02, 0.07))
    if (y < 0.75) c.lerp(pale, T.MathUtils.smoothstep(0.75 - y, 0, 0.06))
  })
  const head = surface(200, 150, (u, v) => {
    const [z, w, top, low] = face(v),
      a = tau * u,
      c = cos(a),
      s = sin(a)
    const flat = c > 0 ? top * c ** 0.6 : -low * Math.abs(c) ** 0.8
    const socket = 0.012 * Math.exp(-(((z - 0.12) / 0.04) ** 2)) * Math.exp(-(((c - 0.5) / 0.3) ** 2))
    return [(w - socket) * Math.sign(s) * Math.abs(s) ** 0.8, flat, z]
  })
  paint(head, (c, x, y, z) => {
    const blaze = Math.abs(x) < 0.036 + 0.018 * sin(z * 12 + seed) && y > 0
    c.copy(blaze ? pale : dark)
    c.lerp(flesh, T.MathUtils.smoothstep(z, 0.4, 0.45))
  })
  const set = { body, head }
  built.set(seed, set)
  return set
}

export function cow(p, seed = 1) {
  const root = node(p)
  const { body, head: mask } = shapes(seed)
  form(root, body, hide)
  const white = finish(0xd3cabb, 0.93),
    night = finish(0x1c1715, 0.9),
    hoof = finish(0x38312a, 0.6),
    skin = finish(0xb08a7b, 0.8)
  for (const s of [-1, 1]) {
    // Front legs are columns; hind legs bend back at the hock.
    const front = [
      [s * 0.17, 1.02, 0.52],
      [s * 0.17, 0.7, 0.53],
      [s * 0.165, 0.46, 0.54],
      [s * 0.16, 0.22, 0.52],
      [s * 0.16, 0.07, 0.54],
    ]
    const hind = [
      [s * 0.2, 1.1, -0.86],
      [s * 0.21, 0.84, -0.82],
      [s * 0.19, 0.56, -1.03],
      [s * 0.18, 0.28, -0.99],
      [s * 0.18, 0.07, -0.96],
    ]
    for (const [path, radii] of [
      [front, [0.115, 0.088, 0.06, 0.043, 0.048]],
      [hind, [0.17, 0.14, 0.066, 0.046, 0.05]],
    ]) {
      const line = new T.CatmullRomCurve3(path.map((q) => new T.Vector3(...q)))
      const leg = surface(24, 40, (u, v) => {
        const c = line.getPoint(v),
          k = v * 4,
          i = Math.min(3, Math.floor(k)),
          r = mix(radii[i], radii[i + 1], T.MathUtils.smoothstep(k - i, 0, 1)),
          a = -tau * u
        return [c.x + r * 0.8 * sin(a), c.y, c.z + r * cos(a)]
      })
      form(root, leg, white).material.side = T.DoubleSide
      const [fx, , fz] = path[4]
      for (const t of [-1, 1]) oval(root, hoof, fx + t * 0.026, 0.035, fz + 0.025, 0.031, 0.045, 0.062)
      oval(root, white, path[2][0], path[2][1], path[2][2], 0.055, 0.07, 0.064)
    }
  }
  oval(root, skin, 0, 0.66, -0.62, 0.17, 0.15, 0.22)
  for (const s of [-1, 1]) for (const z of [-0.7, -0.53]) drum(root, skin, s * 0.075, 0.51, z, 0.015, 0.07)
  const tail = node(root, 0, 1.32, -1.15)
  tube(tail, white, 0.02, [0, 0, 0.03], [0, -0.1, -0.06], [0, -0.45, -0.07], [0, -0.78, -0.04])
  oval(tail, night, 0, -0.88, -0.03, 0.045, 0.14, 0.045)
  const head = node(root, 0, 1.5, 1.25)
  form(head, mask, hide)
  const eyes = []
  const ears = [-1, 1].map((s) => {
    // Eyes sit on the sides, large and dark, under a straight heavy lid.
    const eye = node(head, s * 0.094, 0.03, 0.115)
    eye.rotation.y = s * 1.12
    oval(eye, finish(0x0d0a09, 0.12), 0, 0, 0, 0.027, 0.021, 0.014)
    const lid = oval(eye, night, 0, 0.015, 0.001, 0.034, 0.015, 0.018)
    oval(eye, night, 0, -0.019, 0, 0.031, 0.008, 0.015)
    eyes.push(lid)
    oval(head, black, s * 0.038, -0.004, 0.5, 0.017, 0.011, 0.014).rotation.z = s * 0.5
    const ear = node(head, s * 0.095, 0.02, -0.005)
    const leaf = surface(16, 16, (u, v) => {
      const w = 0.052 * sin(PI * Math.min(1, v * 0.93 + 0.07)) ** 0.7,
        a = (u - 0.5) * 2
      return [s * 0.19 * v, a * w + 0.01 * v, -0.028 * (1 - a * a) * sin(PI * v) - 0.02 * v]
    })
    form(ear, leaf, night).material.side = T.DoubleSide
    ear.rotation.z = -s * 0.16
    if (s > 0) {
      const tag = form(ear, new T.PlaneGeometry(0.05, 0.062), finish(0xb59a3a, 0.5, 0, { side: T.DoubleSide }))
      tag.position.set(0.1, -0.035, 0.012)
    }
    return ear
  })
  return {
    root,
    head,
    // Seconds in, pose out. `down` lowers the head to graze.
    live(t, down = 0, turn = 0) {
      head.rotation.set(0.82 + 0.6 * down + 0.012 * sin(t * 0.9), turn, 0.012 * sin(t * 2.1), 'YXZ')
      head.position.set(0, 1.5 - 1.02 * down, 1.25 + 0.16 * down)
      const flick = Math.max(0, sin(t * 1.9 + seed)) ** 24
      ears[0].rotation.y = 0.5 * flick
      const blink = Math.max(0, sin(t * 1.3 + seed * 2)) ** 60
      eyes.forEach((l) => (l.position.y = 0.015 - 0.015 * blink))
      tail.rotation.z = 0.22 * sin(t * 1.1 + seed)
    },
    // The neck is part of the body, so a grazing animal gets a second one that reaches the grass.
    neck(down) {
      return tube(root, night, 0.11, [0, 1.24, 0.95], [0, 1.24 - 0.5 * down, 1.16], [0, 1.46 - 1 * down, 1.3 + 0.1 * down])
    },
  }
}
