import {
  T,
  PI,
  tau,
  cos,
  sin,
  cream,
  brass,
  black,
  iron,
  form,
  node,
  slab,
  oval,
  drum,
  rod,
  tube,
  hoop,
  surface,
  surfaceMat,
} from './workshop.js'

const denim = surfaceMat(0x2a455b, 'linen', 2, 0.96, 0.0016)
const navy = surfaceMat(0x1c2a39, 'linen', 2, 0.99, 0.001)
const cotton = surfaceMat(0xebe0cb, 'linen', 1, 0.98, 0.0011)
const stitch = 0x9a7341
const jacket = surfaceMat(0x3e3029, 'leather', 2, 0.77, 0.001)
const tie = surfaceMat(0x77262a, 'linen', 2, 0.91, 0.0014)
const pin = 0x99978c
const jersey = surfaceMat(0xb9a988, 'linen', 2, 0.96, 0.001)
const lining = 0x2c2320

function cut(p, material, points) {
  const geo = new T.BufferGeometry()
  const positions = points.flat()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setIndex(points.slice(2).flatMap((_, i) => [0, i + 1, i + 2]))
  geo.computeVertexNormals()
  const uv = points.flatMap(([x, y]) => [x * 3, y * 3])
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const panel = material.clone()
  panel.side = T.DoubleSide
  return form(p, geo, panel)
}

function lapels(body, uniform) {
  cut(body, cotton, [
    [-0.093, 0.486, 0.091],
    [0, 0.49, 0.132],
    [0.093, 0.486, 0.091],
    [0, 0.156, 0.132],
  ])
  const knot = node(body, 0, 0.444, 0.139)
  slab(knot, tie, 0, 0, 0, 0.048, 0.036, 0.021, 0.009)
  cut(knot, tie, [
    [-0.012, -0.014, 0.001],
    [0.012, -0.014, 0.001],
    [0.028, -0.269, 0.012],
    [0, -0.309, 0.008],
    [-0.028, -0.269, 0.012],
  ])
  for (const s of [-1, 1]) {
    const flap = node(body)
    flap.scale.x = s
    cut(flap, cotton, [
      [0.005, 0.467, 0.129],
      [0.067, 0.509, 0.058],
      [0.093, 0.432, 0.101],
      [0.051, 0.389, 0.137],
    ])
    cut(flap, navy, [
      [0.078, 0.495, 0.094],
      [0.162, 0.451, 0.072],
      [0.119, 0.417, 0.112],
      [0.155, 0.401, 0.089],
      [0.012, 0.12, 0.143],
    ])
    tube(flap, lining, 0.002, [0.147, 0.396, 0.095], [0.091, 0.284, 0.142], [0.014, 0.132, 0.149])
    if (uniform) {
      slab(flap, navy, 0.166, 0.474, 0.006, 0.132, 0.027, 0.064, 0.007).rotation.z = -0.143
      for (let i = 0; i < 3; i++) slab(flap, brass, 0.163 + i * 0.014, 0.494 - i * 0.002, 0.007, 0.007, 0.005, 0.054)
    }
  }
  for (let i = 0; i < 3; i++) oval(body, uniform ? brass : black, 0, 0.151 - 0.049 * i, 0.139, 0.009, 0.009, 0.005)
  const breast = node(body, 0.116, 0.341, 0.113)
  breast.rotation.y = 0.54
  slab(breast, navy, 0, 0, 0, 0.097, 0.019, 0.008, 0.003)
  if (uniform) {
    for (let j = 0; j < 4; j++)
      slab(breast, [0x16747f, cream, 0xbb2c21, 0xc0ad32][j], 0.014 * j - 0.025, 0.022, 0.006, 0.014, 0.017, 0.007)
  } else
    cut(breast, cotton, [
      [-0.037, 0.009, 0],
      [0.008, 0.029, 0],
      [0.036, 0.01, 0],
    ])
}
function shirtFront(body, m, id) {
  const contrast = id === 0 || id === 2 ? denim : m
  for (const s of [-1, 1]) {
    const wing = node(body)
    wing.scale.x = s
    cut(wing, contrast, [
      [0.013, 0.456, 0.135],
      [0.071, 0.512, 0.045],
      [0.104, 0.458, 0.101],
      [0.069, 0.397, 0.148],
    ])
    tube(wing, lining, 0.0015, [0.012, 0.456, 0.126], [0.068, 0.398, 0.137], [0.101, 0.456, 0.103])
  }
  tube(body, contrast, 0.008, [0, 0.428, 0.14], [0, 0.277, 0.137], [0, 0.064, 0.119])
  for (let i = 0; i < 5; i++) {
    const y = 0.403 - 0.076 * i
    const z = 0.146 - 0.004 * i
    oval(body, cream, 0, y, z, 0.005, 0.005, 0.0028)
  }
  const pocket = node(body, 0.099, 0.311, 0.123)
  pocket.rotation.y = 0.445
  cut(pocket, contrast, [
    [-0.044, 0.05, 0.009],
    [0.043, 0.05, 0.004],
    [0.043, -0.043, 0.004],
    [0, -0.061, 0.009],
    [-0.044, -0.043, 0.009],
  ])
  rod(pocket, stitch, 0.001, [-0.043, 0.038, 0.011], [0.039, 0.038, 0.01])
  if (id === 1 || id === 2) {
    rod(pocket, 0xc58a21, 0.004, [0.016, 0.046, 0.008], [0.022, 0.114, 0.008])
    rod(pocket, 0x35312d, 0.004, [0.023, 0.047, 0.006], [0.027, 0.1, 0.006])
  }
}
export function waist(p, short) {
  const band = drum(p, short ? cream : jacket, 0, 0.028, 0, 0.179, 0.044)
  band.scale.z = 0.124
  if (short) return
  slab(p, iron, 0, 0.03, 0.127, 0.069, 0.049, 0.008, 0.004)
  slab(p, pin, 0, 0.03, 0.131, 0.054, 0.032, 0.006, 0.002)
  for (let j = 0; j < 7; j++) {
    const a = (tau * (j + 0.5)) / 7
    const loop = slab(p, denim, 0.18 * sin(a), 0.024, 0.127 * cos(a), 0.022, 0.06, 0.008)
    loop.rotation.y = a
  }
}

// A panel across the shoulders gives the shirt a yoke and less volume around the waist.
// The seam relief is in metres so it survives both long lenses and the garage inserts.
export function torso(body, base, id, short, uniform, suit) {
  const m = uniform || suit ? navy : short ? base : id === 2 ? jersey : base
  const geom = surface(112, 60, (u, v) => {
    const a = tau * (u - 0.5)
    const y = 0.521 - 0.557 * v
    const w = 0.17 + 0.042 * Math.exp(-(((v - 0.2) / 0.296) ** 2)) - 0.139 * Math.max(0, 1 - v * 6) ** 2
    const depth = 0.112 + 0.023 * Math.exp(-(((v - 0.23) / 0.351) ** 2)) - 0.059 * Math.max(0, 1 - v * 5) ** 2
    const fold = short ? 0 : 0.004 * sin(11 * a + v * 4) + 0.0032 * cos(28 * v + sin(7 * a)) * sin(PI * v)
    return [Math.sign(sin(a)) * Math.abs(sin(a)) ** 0.81 * (w + fold), y, cos(a) * (depth + fold)]
  })
  form(body, geom, m)
  if (!short) {
    const collar = hoop(body, m, 0, 0.49, 0, 0.078, 0.013, 'y')
    collar.scale.x = 1.168
    if (uniform || suit) lapels(body, uniform)
    else shirtFront(body, m, id)
    for (const s of [-1, 1]) tube(body, m, 0.002, [s * 0.066, 0.496, 0], [s * 0.133, 0.477, 0], [s * 0.193, 0.451, 0])
  }
  return m
}

export function shoes(p) {
  slab(p, black, 0, -0.078, 0.043, 0.115, 0.026, 0.267, 0.012)
  slab(p, jacket, 0, -0.042, 0.047, 0.116, 0.067, 0.259, 0.032)
  slab(p, jacket, 0, -0.023, -0.006, 0.115, 0.081, 0.132, 0.027)
  for (let i = 0; i < 4; i++)
    rod(p, lining, 0.002, [-0.03, 0.016 - 0.005 * i, 0.036 + i * 0.012], [0.03, 0.017 - 0.005 * i, 0.04 + i * 0.012])
}

export function watch(wrist) {
  const band = node(wrist, 0, -0.042, 0)
  drum(band, jacket, 0, 0, 0, 0.038, 0.024)
  drum(band, brass, 0, 0, -0.042, 0.022, 0.009, 'z')
  drum(band, black, 0, 0, -0.047, 0.019, 0.003, 'z')
  for (const a of [1.32, -0.53]) rod(band, cream, 0.001, [0, 0, -0.049], [0.015 * cos(a), 0.015 * sin(a), -0.049])
  return band
}
export function cuff(p, material, uniform) {
  const result = node(p)
  drum(result, material, 0, 0, 0, 0.051, 0.041)
  if (uniform) for (const y of [-0.013, 0.011]) drum(result, brass, 0, y, 0, 0.052, 0.006)
  return result
}
