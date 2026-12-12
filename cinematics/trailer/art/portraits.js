import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import {
  T,
  PI,
  tau,
  sin,
  cos,
  node,
  form,
  slab,
  oval,
  drum,
  rod,
  tube,
  hoop,
  black,
  brass,
  rng,
  finish,
  surface,
  mix,
} from './workshop.js'

// Cross sections are [height, half width, depth in front of ears, back of skull].
// Keep the jaw and temples flat, with more curvature across the crown and cheek.
const sections = [
  [0.143, 0.001, 0.005, 0.006],
  [0.137, 0.041, 0.039, 0.061],
  [0.124, 0.068, 0.064, 0.091],
  [0.104, 0.082, 0.077, 0.113],
  [0.077, 0.089, 0.083, 0.124],
  [0.046, 0.091, 0.088, 0.128],
  [0.029, 0.091, 0.094, 0.126],
  [0.013, 0.09, 0.089, 0.122],
  [-0.004, 0.092, 0.087, 0.118],
  [-0.022, 0.094, 0.094, 0.109],
  [-0.039, 0.091, 0.096, 0.097],
  [-0.057, 0.087, 0.098, 0.077],
  [-0.073, 0.084, 0.1, 0.049],
  [-0.089, 0.074, 0.098, 0.024],
  [-0.103, 0.065, 0.099, 0.004],
  [-0.114, 0.054, 0.099, -0.033],
  [-0.124, 0.038, 0.097, -0.058],
  [-0.128, 0.021, 0.089, -0.072],
  [-0.129, 0.001, 0.081, -0.08],
]
const looks = [
  // complexion, hair, width, jaw, brow, hairline, nose projection
  [0xc39277, 0x3c2b21, 0.95, 0.94, 0, 0.064, 0.025],
  [0xc28b6a, 0x673c24, 1.02, 1.02, -0.004, 0.075, 0.031],
  [0xd19c7a, 0x9e7447, 0.979, 0.908, 0.001, 0.071, 0.027],
  [0xb98970, 0x585352, 1.066, 1.054, -0.004, 0.096, 0.035],
  [0x9e6d54, 0x282320, 1.02, 1.06, -0.002, 0.073, 0.028],
  [0xc58a6d, 0x542a20, 0.97, 0.81, 0.003, 0.072, 0.022],
  // three in their late teens
  [0xcf9d80, 0x6b4a2c, 0.93, 0.86, 0.003, 0.062, 0.021],
  [0xd3a387, 0xa37b4a, 0.92, 0.78, 0.005, 0.064, 0.018],
  [0xa9775a, 0x1f1a18, 0.94, 0.88, 0.002, 0.06, 0.022],
]
const young = (id) => id > 5
const bell = (x, w) => Math.exp(-((x / w) ** 2))
const ramp = (x, a, b) => T.MathUtils.smoothstep(x, a, b)
function section(y) {
  const j = sections.findIndex((s) => s[0] <= y)
  if (j < 0) return sections.at(-1)
  if (j === 0) return sections[0]
  const lo = sections[j],
    hi = sections[j - 1]
  return lo.map((n, k) => mix(n, hi[k], (y - lo[0]) / (hi[0] - lo[0])))
}
function bone(id, a, y) {
  const [, , , jaw, , , nose] = looks[id]
  const [, width, front, back] = section(y)
  const f = cos(a),
    d = sin(a)
  const x = width * Math.sign(d) * Math.abs(d) ** 0.914 * mix(jaw, 1, ramp(y, -0.109, -0.03))
  const center = (front - back) * 0.5
  const depth = (front + back) * 0.5
  let z = center + depth * Math.sign(f) * Math.abs(f) ** 0.727
  if (f > 0) {
    const q = Math.abs(x)
    const socket = bell(q - 0.038, 0.027) * bell(y - 0.004, 0.013)
    const brow = bell(q - 0.038, 0.03) * bell(y - 0.023, 0.012)
    const cheek = bell(q - 0.056, 0.027) * bell(y + 0.023, 0.017)
    const muzzle = bell(q, 0.043) * bell(y + 0.068, 0.031)
    const bridge = bell(x, 0.009 + 0.003 * bell(y + 0.033, 0.019)) * bell(y + 0.021, 0.042)
    const tip = bell(x, 0.0138) * bell(y + 0.036, 0.013)
    const ala = bell(q - 0.014, 0.007) * bell(y + 0.042, 0.008)
    const crease = bell(q - 0.032 + y * 0.072, 0.003) * bell(y + 0.059, 0.021)
    z +=
      f *
      (0.005 * brow -
        0.006 * socket +
        0.008 * cheek +
        0.006 * muzzle +
        nose * (0.592 * bridge + 0.622 * tip + 0.299 * ala) -
        0.0018 * crease)
  }
  return [x, y, z]
}
const heads = new Map()
function skinMesh(id) {
  if (heads.has(id)) return heads.get(id)
  const [tone] = looks[id]
  const rand = rng(399 + id)
  const g = surface(180, 120, (u, v) => bone(id, tau * (u - 0.5), 0.143 - 0.272 * v))
  const pos = g.attributes.position
  const rgb = new Float32Array(pos.count * 3)
  const age = id === 3 ? 1 : young(id) ? 0 : 0.27
  for (let j = 0; j < pos.count; j++) {
    const y = pos.getY(j),
      x = Math.abs(pos.getX(j)),
      z = pos.getZ(j)
    const c = new T.Color(tone)
    if (z > 0.036) {
      const sockets = bell(x - 0.037, 0.026) * bell(y - 0.004, 0.018)
      const shadow = bell(y + 0.011, 0.005) * bell(x - 0.04, 0.022)
      const cheeks = bell(x - 0.054, 0.027) * bell(y + 0.032, 0.022)
      const beard = (1 - ramp(y, -0.087, -0.048)) * (0.91 - 0.81 * bell(x, 0.034) * bell(y + 0.074, 0.013))
      const wrinkles = age * (bell(y - 0.048, 0.00091) + bell(y - 0.058, 0.00088)) * bell(x, 0.05)
      c.lerp(new T.Color(0x9e513f), 0.28 * cheeks)
      c.lerp(new T.Color(0x583937), (young(id) ? 0.22 : 0.43) * sockets + (young(id) ? 0.05 : 0.18) * shadow)
      c.multiplyScalar(1 - 0.17 * wrinkles)
      if (id < 5) c.lerp(new T.Color(0x453531), beard * (0.096 + 0.26 * rand()) * (id === 4 ? 1.67 : 1))
    }
    c.multiplyScalar(0.958 + 0.074 * rand())
    c.toArray(rgb, 3 * j)
  }
  g.setAttribute('color', new T.BufferAttribute(rgb, 3))
  heads.set(id, g)
  return g
}
const matte = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
const wool = (color) => new T.MeshLambertMaterial({ color, side: T.DoubleSide })
const sclera = wool(0xbcb3a6)
const ink = wool(0x1e1714)
const lipColor = wool(0x884a40)
const mouthColor = wool(0x391d1b)
const tooth = wool(0xcbbca0)
const glint = new T.MeshBasicMaterial({ color: 0xb8cede })

function eyeSocket(parent, id, s) {
  const frame = node(parent, s * 0.036, 0.005, 0.0785)
  frame.rotation.y = 0.266 * s
  const eye = node(frame)
  const lid = wool(new T.Color(looks[id][0]).multiplyScalar(0.69))
  // Almond profile with a raised outer canthus. The irises turn before the head does.
  const line = (u) => 0.0019 * (u - 0.5) * s
  const panel = surface(32, 14, (u, v) => {
    const radius = Math.sin(PI * u) ** 0.73
    return [
      0.039 * u - 0.0195,
      line(u) + (0.0074 - 0.0129 * v) * radius,
      0.0031 + 0.0028 * radius + 0.0009 * sin(PI * v),
    ]
  })
  form(eye, panel, sclera)
  const iris = node(eye, 0, 0.0007, 0.0066)
  const hue = [0x3a4948, 0x433322, 0x304550, 0x3d4744, 0x352b24, 0x573724, 0x4a5a5c, 0x4d6470, 0x32241c][id]
  oval(iris, wool(hue), 0, 0, 0, 0.0056, 0.0059, 0.0015)
  oval(iris, ink, 0, 0, 0.0013, 0.0033, 0.0037, 0.001)
  oval(iris, glint, -0.0016, 0.0017, 0.0022, 0.00072)
  const path = Array.from({ length: 11 }, (_, i) => {
    const f = i / 10
    return [0.039 * f - 0.0195, line(f) + 0.0074 * sin(PI * f) ** 0.73, 0.0056]
  })
  tube(eye, ink, 0.00087, ...path)
  tube(eye, lid, 0.0012, ...path.map(([x, y, z]) => [x, y + 0.002, z - 0.001]))
  const brow = node(parent, 0.038 * s, 0.025, 0.089)
  brow.rotation.y = 0.289 * s
  const shade = wool(looks[id][1])
  form(
    brow,
    surface(34, 7, (u, v) => {
      const q = sin(PI * u) ** 0.51
      return [
        s * (u - 0.5) * 0.053,
        0.0049 * q - 0.0049 * u + (0.004 - 0.008 * v) * q,
        0.0052 * q + 0.001 * sin(PI * v) - 0.006 * u * u,
      ]
    }),
    shade,
  )
  return (t, gaze, blink, lift, smile) => {
    eye.scale.y = Math.max(0.083, blink * (1 - 0.336 * smile + 0.147 * lift))
    iris.position.x = 0.0068 * gaze
    brow.position.y = 0.024 + looks[id][4] + lift * 0.008 + 0.0011 * sin(t * 2.7 + s)
    brow.rotation.z = -s * (0.14 * lift + 0.042 * smile)
  }
}
function expression(h) {
  const pieces = [mouthColor, lipColor, lipColor, tooth].map((m) => {
    const g = new T.PlaneGeometry(1, 1, 32, 5)
    return form(h, g, m)
  })
  return (smile, open) => {
    const gape = 0.0017 + 0.009 * open
    const w = 0.024 + 0.009 * smile
    for (const [j, obj] of pieces.entries()) {
      obj.visible = j !== 3 || (smile > 0.25 && open > 0.157)
      if (!obj.visible) continue
      const a = obj.geometry.attributes.position
      for (let i = 0; i < a.count; i++) {
        const u = (i % 33) / 16 - 1,
          v = Math.floor(i / 33) / 5
        const q = Math.max(0, 1 - u * u)
        const mid = -0.071 + 0.011 * smile * u * u - 0.002 * open
        const top = mid + gape * q,
          bot = mid - gape * q
        const cupid = 0.0032 + 0.0013 * bell(Math.abs(u) - 0.273, 0.133)
        const ys = [
          [top, bot],
          [top + cupid * q, top],
          [bot, bot - 0.0039 * q],
          [top, top - gape * q * 0.81],
        ]
        const z = 0.1113 - 0.0084 * u * u + (j === 1 || j === 2 ? 0.00149 * sin(PI * v) : 0)
        a.setXYZ(i, w * u, mix(...ys[j], v), z + (j === 3 ? 0.00057 : 0))
      }
      a.needsUpdate = true
      obj.geometry.computeVertexNormals()
    }
  }
}
function hairline(id, a) {
  const edge = looks[id][5]
  const x = Math.abs(a)
  return mix(edge + 0.008 * sin(a * 4 + id) + 0.011 * bell(x - 0.74, 0.22), -0.057, ramp(x, 0.774, 2.13))
}
function haircut(parent, id, cap) {
  const color = new T.Color(looks[id][1])
  const mat = wool(color)
  const random = rng(582 + id)
  const base = surface(116, 51, (u, v) => {
    const a = tau * (u - 0.5)
    const y = mix(0.14295, hairline(id, a), v)
    const [x, , z] = bone(id, a, y)
    return [x * 1.04, y + 0.007 * (1 - v), z * 1.048]
  })
  form(parent, base, mat)
  const crest = node(parent)
  if (!cap) {
    const locks = []
    const ribbons = 144
    for (let i = 0; i < ribbons; i++) {
      const theta = 2.49 * (random() - 0.5)
      const c = color.clone().multiplyScalar(0.67 + 0.63 * random())
      if (id === 3 && random() < 0.13) c.lerp(new T.Color(0xc5c1b6), 0.42)
      const height = (0.009 + 0.013 * random()) * (id === 3 ? 0.38 : 1)
      const length = 0.33 + random() * 0.43
      const curl = 0.33 + random() * 0.128
      const tuft = surface(4, 22, (u, v) => {
        const w = 0.11 * (0.242 + sin(PI * v) ** 0.47)
        const a = theta + (u - 0.5) * w * 2.15 + v * (id % 2 ? 1 : -1) * curl
        const y = mix(hairline(id, theta) - 0.006, 0.1427, Math.min(1, length * v * 1.543))
        const [x, , z] = bone(id, a, y)
        const lift = height * sin(PI * v) ** 0.79 + 0.003 * sin(u * PI)
        return [x * 1.052, y + lift, z * 1.07 + lift * 0.43]
      })
      const values = new Float32Array(tuft.attributes.position.count * 3)
      for (let k = 0; k < values.length; k += 3) c.toArray(values, k)
      tuft.setAttribute('color', new T.BufferAttribute(values, 3))
      locks.push(tuft)
    }
    form(crest, mergeGeometries(locks), matte)
  }
  if (id === 5 || id === 7) {
    const lengths = []
    for (let j = 0; j < 57; j++) {
      const a = 1.19 + random() * (tau - 2.38)
      const h = 0.125 + 0.122 * random()
      const ribbon = surface(6, 23, (u, v) => {
        const angle = a + 0.171 * (u - 0.5) + 0.113 * v
        const r = 0.108 + 0.021 * sin(v * PI) - 0.029 * v * v
        return [sin(angle) * r, 0.088 - (h + 0.108) * v, cos(angle) * r - 0.075 * v + 0.012 * sin(6 * v)]
      })
      lengths.push(ribbon)
    }
    form(crest, mergeGeometries(lengths), mat)
  }
  return crest
}
function cap(h, uniform) {
  const hat = node(h, 0, 0.061, -0.008)
  hat.rotation.x = 0.066
  const base = wool(uniform ? 0x1c2736 : 0x91251c)
  const seam = wool(uniform ? 0x101827 : 0x6a211b)
  drum(hat, base, 0, 0.01, 0, 0.104, 0.047)
  oval(hat, base, 0, 0.035, -0.003, 0.108, 0.068, 0.119)
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3
    tube(
      hat,
      seam,
      0.0011,
      ...Array.from({ length: 10 }, (_, k) => {
        const b = (k * PI) / 18
        return [0.109 * cos(a) * sin(b), 0.035 + 0.069 * cos(b), 0.12 * sin(a) * sin(b) - 0.003]
      }),
    )
  }
  const brim = surface(42, 14, (u, v) => {
    const a = u * 2 - 1
    return [a * 0.099, -0.008 - 0.015 * a * a - v * 0.014, 0.049 + 0.128 * v * Math.sqrt(1 - a * a)]
  })
  form(hat, brim, uniform ? wool(black) : base)
  if (uniform) {
    drum(hat, brass, 0, 0.007, 0, 0.106, 0.007)
    oval(hat, brass, 0, 0.034, 0.116, 0.014, 0.017, 0.003)
    for (let i = -1; i <= 1; i++) slab(hat, brass, i * 0.009, 0.019, 0.118, 0.007, 0.012, 0.002)
  } else oval(hat, seam, 0, 0.104, 0, 0.008, 0.005, 0.008)
}

export function portrait(body, id, style) {
  const h = node(body, 0, 0.676, 0)
  h.scale.set(looks[id][2] * 0.94, 1, 1)
  form(h, skinMesh(id), matte)
  const tissue = wool(looks[id][0])
  const beard = wool(looks[id][1])
  const eyes = []
  const glasses = style === 'shades' || id === 0
  for (const s of [-1, 1]) {
    const ear = node(h, 0.093 * s, -0.013, -0.012)
    ear.rotation.z = -s * 0.217
    oval(ear, tissue, 0, 0, 0, 0.014, 0.032, 0.018)
    oval(ear, wool(0x985e49), 0, 0.003, 0.008, 0.011, 0.022, 0.009)
    oval(ear, tissue, -s * 0.005, -0.017, 0.009, 0.009, 0.011, 0.007)
    oval(h, wool(0x602f27), s * 0.0133, -0.047, 0.104, 0.0049, 0.0021, 0.0035)
    eyes.push(eyeSocket(h, id, s))
    if (id === 3 || id === 1) {
      form(
        h,
        surface(27, 14, (u, v) => [
          s * (u * 0.033 + 0.0011),
          -0.052 - 0.009 * u - 0.009 * v * (1 - u * 0.31),
          0.1125 - 0.007 * u * u + 0.003 * sin(v * PI),
        ]),
        beard,
      )
    }
    if (glasses) {
      const ring = hoop(h, black, 0.038 * s, 0.007, 0.104, 0.028, 0.0019)
      ring.scale.y = style === 'shades' ? 0.78 : 0.869
      ring.rotation.y = 0.193 * s
      if (style === 'shades')
        oval(h, finish(0x15222e, 0.284, 0.45), 0.038 * s, 0.007, 0.104, 0.028, 0.0216, 0.004).rotation.y = 0.193 * s
      tube(
        h,
        black,
        0.002,
        [0.065 * s, 0.014, 0.099],
        [0.085 * s, 0.016, 0.063],
        [0.102 * s, 0.007, -0.014],
        [0.099 * s, -0.014, -0.04],
      )
    }
  }
  if (glasses) rod(h, black, 0.0024, [-0.011, 0.012, 0.11], [0.011, 0.012, 0.11])
  const hat = style === 'master' || style === 'baseball'
  const locks = haircut(h, id, hat)
  if (hat) cap(h, style === 'master')
  const mouth = expression(h)
  return {
    head: h,
    play(t, { yaw = 0, pitch = 0, roll = 0, gaze = 0, smile = 0, open = 0, brow = 0, wind = 0 }) {
      h.rotation.set(pitch + 0.015 * sin(3 * t + id), yaw, roll, 'YXZ')
      locks.rotation.x = wind * (0.057 * sin(23 * t) + 0.028 * cos(31 * t))
      const blink = 1 - 0.96 * Math.max(0, cos(2.07 * t + id * 13)) ** 154
      eyes.forEach((pose) => pose(t, gaze, blink, brow, smile))
      mouth(smile, open)
    },
  }
}
