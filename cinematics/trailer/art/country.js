import {
  T,
  PI,
  tau,
  rng,
  cos,
  sin,
  cream,
  red,
  black,
  iron,
  steel,
  oak,
  node,
  slab,
  oval,
  drum,
  rod,
  tube,
  hoop,
  instances,
  surfaceMat,
  form,
  finish,
  surface,
  range,
} from './workshop.js'

// Details seen looking down through the morning fog.
function lane(parent, points, width) {
  const center = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0.007, z)))
  const section = (u, v) => {
    const at = center.getPointAt(u),
      tangent = center.getTangentAt(u)
    const k = width * (v - 0.5)
    return [at.x - k * tangent.z, 0.005 + 0.036 * sin(PI * v), at.z + k * tangent.x]
  }
  const gravel = surfaceMat(0x9b8166, 'sand', 8, 0.98)
  gravel.side = T.DoubleSide
  form(parent, surface(130, 20, section), gravel)
  for (const s of [-1, 1]) {
    const mark = surface(130, 6, (u, v) => {
      const [x, y, z] = section(u, 0.5 + s * 0.221 + (v - 0.5) * 0.064)
      return [x, y + 0.002, z]
    })
    form(parent, mark, finish(0xb99f79, 0.93, 0, { side: T.DoubleSide }))
  }
}
function palings(p, x, z, length, angle) {
  const fence = node(p, x, 0, z)
  fence.rotation.y = angle
  for (let j = 0; j <= length; j++) {
    const y = 0.472 + 0.054 * sin(j * 3.1)
    slab(fence, oak, j * 1.17, y, 0, 0.098, 2 * y, 0.098)
    slab(fence, cream, j * 1.17, y * 2, 0, 0.121, 0.046, 0.128)
    if (j === 0) continue
    for (let k = 0; k < 2; k++) {
      slab(fence, 0x9e8866, (j - 0.5) * 1.17, y - 0.143 + k * 0.317, 0.059, 1.168, 0.109, 0.04)
    }
  }
}
function wash(parent, x, z) {
  const p = node(parent, x, 0, z)
  const textiles = [0x92a6ae, 0xdebea4, cream, 0xe9ddd1, 0x526271, 0xac5c3c]
  for (const s of [-1, 1]) {
    drum(p, oak, s * 2.7, 0.98, 0, 0.054, 1.96)
    rod(p, steel, 0.016, [s * 2.7, 1.761, 0], [s * 3.36, 0.1, 0])
  }
  const height = (x) => 1.861 - 0.293 * (1 - (x / 2.7) ** 2)
  tube(p, cream, 0.013, ...range(13, (i) => [(i - 6) * 0.45, height((i - 6) * 0.45), 0]))
  const linen = textiles.map((color, i) => {
    const peg = node(p, i * 0.832 - 2.108, height(i * 0.832 - 2.108), 0)
    const cloth = surfaceMat(color, 'linen', 2, 0.95, 0.002)
    cloth.side = T.DoubleSide
    form(
      peg,
      surface(24, 18, (u, v) => {
        const x = 0.71 * (u - 0.5)
        return [x, -(0.782 + 0.33 * sin(i * 7)) * v - 0.044 * sin(u * PI), 0.039 * cos(5 * PI * u) + 0.106 * sin(v * 4)]
      }),
      cloth,
    )
    for (const side of [-1, 1]) slab(peg, oak, side * 0.294, -0.017, 0, 0.031, 0.104, 0.045)
    return peg
  })
  return (t) => linen.forEach((cloth, i) => (cloth.rotation.x = 0.248 + 0.128 * cos(3 * t - i * 0.29)))
}
function birchStack(p) {
  const split = surfaceMat(0xbaa37a, 'oak', 1, 0.84)
  const ends = finish(0xf0cd91)
  for (let row = 0; row < 8; row++) {
    for (let j = 0; j < 16 - row; j++) {
      const x = (j + row * 0.5) * 0.182 - 1.42
      const y = 0.106 + 0.157 * row
      const r = 0.092 + 0.009 * cos(j * 412 + row)
      const z = 0.059 * sin(17 * j + row)
      drum(p, split, x, y, z, r, 0.712, 'z')
      drum(p, ends, x, y, z + 0.356, r * 0.872, 0.006, 'z')
    }
  }
}
export function farm(env, parent) {
  lane(
    parent,
    [
      [-68, 0],
      [-46, -1],
      [-28, -5],
      [-16, -3],
      [0, -9],
      [17, -3],
      [42, 1],
      [58, -6],
    ],
    3.907,
  )
  lane(
    parent,
    [
      [-21, 38],
      [-12, 19],
      [-5, 4],
      [0, -8],
      [0, -17],
    ],
    3.52,
  )
  palings(parent, 3.8, -13.21, 6, -0.224)
  palings(parent, -13.4, -10.65, 7, 0.319)
  palings(parent, 11.1, -11.93, 9, PI / 2)
  palings(parent, 6.42, -0.01, 13, -0.123)
  palings(parent, -32.12, -0.07, 18, 0.041)
  birchStack(node(parent, -2.116, 0, -17.671))
  env.tick.push(wash(parent, 6.776, -15.492))
  const rand = rng(411)
  const pasture = surfaceMat(0xa98240, 'straw', 6, 0.98)
  instances(parent, new T.BoxGeometry(0.37, 0.27, 44), pasture, 124, (o, i) => {
    o.position.set(6 + 0.608 * i, -0.044, 27 + 0.31 * cos(i))
    return new T.Color(0.75 + 0.25 * rand(), 0.73 + 0.27 * rand(), 0.6 + 0.32 * rand())
  })
  // The sag belongs to the line between the two insulators.
  const poles = range(7, (i) => [i * 16 - 48, 6.41, 3.4 + sin(i)])
  poles.forEach(([x, y, z], i) => {
    drum(parent, oak, x, y * 0.5, z, 0.127, y)
    slab(parent, oak, x, y, z, 0.17, 0.146, 1.997)
    for (const side of [-1, 1]) {
      drum(parent, cream, x, y + 0.091, z + side * 0.811, 0.076, 0.146)
      if (i === 0) continue
      const prev = poles[i - 1]
      tube(
        parent,
        black,
        0.018,
        ...range(10, (j) => {
          const a = j / 9
          return [prev[0] + 16 * a, y + 0.172 - 1.691 * a * (1 - a), prev[2] * (1 - a) + z * a + side * 0.811]
        }),
      )
    }
  })
}

export function eaves(h, warehouse) {
  const white = warehouse ? 0x733125 : 0xdbd1b3
  const battens = surfaceMat(0x83271d, 'oak', 2)
  instances(h, new T.BoxGeometry(0.022, 4.099, 0.028), battens, 60, (o, i) => {
    o.position.set((i - 29.5) * 0.114, 2.079, 3.011)
  })
  slab(h, 0x595854, 0, 0.178, 0.028, 7.05, 0.351, 6.081)
  for (const s of [-1, 1]) {
    const side = node(h, s * 3.785, 0, 0)
    drum(side, iron, 0, 3.989, 0, 0.084, 6.67, 'z')
    tube(
      side,
      white,
      0.056,
      [0, 3.954, 2.761],
      [0, 3.568, 2.761],
      [-s * 0.205, 3.259, 2.761],
      [-s * 0.205, 0.612, 2.761],
      [-s * 0.45, 0.286, 2.761],
    )
    for (const y of [0.901, 3.173]) hoop(side, iron, -s * 0.205, y, 2.761, 0.061, 0.009, 'y')
  }
  slab(h, white, 0, 2.748, 3.163, warehouse ? 3.261 : 1.55, 0.137, 0.186)
  const gap = warehouse ? 1.573 : 0.747
  for (const s of [-1, 1]) {
    slab(h, white, s * gap, 1.449, 3.152, 0.107, 2.682, 0.121)
    for (let j = 0; j < 3; j++) {
      const clasp = node(h, s * (gap - 0.184), 0.483 + 0.89 * j, 3.199)
      slab(clasp, iron, 0, 0, 0, 0.374, 0.066, 0.032)
      drum(clasp, steel, s * 0.191, 0, 0, 0.032, 0.144)
    }
  }
  if (!warehouse) {
    slab(h, iron, 0.45, 1.22, 3.164, 0.102, 0.251, 0.049)
    slab(h, brassHandle, 0.413, 1.301, 3.231, 0.149, 0.032, 0.051)
    for (const s of [-1, 1]) {
      const planter = node(h, s * 2, 1.012, 3.216)
      slab(planter, oak, 0, 0, 0, 1.202, 0.202, 0.258)
      for (let j = 0; j < 16; j++) {
        const x = (j - 7.5) * 0.071
        const y = 0.154 + 0.119 * sin(j * 12.37)
        rod(planter, 0x445025, 0.011, [x, 0.077, 0], [x, y, 0.11])
        oval(planter, j % 3 ? cream : red, x, y, 0.113, 0.048)
      }
    }
  } else {
    const pulley = node(h, 0, 4.918, 3.031)
    slab(pulley, black, 0, 0, 0, 1.13, 1.016, 0.087)
    for (const s of [-1, 1]) {
      const shutter = node(pulley, s * 0.587, 0, 0.071)
      shutter.rotation.y = -s * 2.916
      slab(shutter, oak, -s * 0.292, 0, 0, 0.581, 1.031, 0.066)
    }
    slab(pulley, oak, 0, 0.584, 0.442, 0.132, 0.122, 1.057)
    drum(pulley, iron, 0, 0.397, 0.794, 0.151, 0.117, 'x')
    for (let j = 0; j < 2; j++) drum(pulley, 0xb3936b, 0, -0.331, 0.651 + 0.269 * j, 0.016, 1.596)
  }
}
const brassHandle = finish(0xa58550, 0.27, 0.68)

export function waterways(p) {
  const q = node(p, 0, 0, -0.205)
  for (let i = -5; i <= 5; i++) {
    const x = i * 4
    const post = node(q, x, 0.588, 0.221)
    for (let j = 0; j < 6; j++) {
      hoop(post, 0xc7976b, 0, 0.203 + j * 0.021, 0, 0.152, 0.013, 'y')
    }
    drum(post, steel, 0, 0.598, 0, 0.161, 0.078)
    if (i < 5) tube(post, 0xbfa882, 0.022, [0, 0.265, 0], [2, -0.357, 0.23], [4, 0.265, 0])
    if (i % 2 === 0) {
      const tire = node(q, x, 0, 0.47)
      tire.rotation.y = 0.31 * cos(i)
      hoop(tire, black, 0, 0, 0, 0.389, 0.137)
      hoop(tire, iron, 0, 0, 0.118, 0.334, 0.014)
      for (let j = 0; j < 54; j++) {
        const a = (tau * j) / 54
        slab(tire, black, 0.507 * cos(a), 0.507 * sin(a), 0, 0.052, 0.034, 0.181).rotation.z = a + 0.071
      }
    }
  }
  const ladder = node(q, 3.134, 0, 0.545)
  for (const side of [-1, 1]) {
    const x = 0.341 * side
    tube(ladder, steel, 0.036, [x, -1, 0], [x, 0.052, 0], [x, 0.739, -0.078], [x, 0.78, -0.503], [x, 0.014, -0.744])
  }
  for (let i = 0; i < 5; i++) rod(ladder, steel, 0.028, [-0.34, 0.4 - i * 0.28, 0], [0.34, 0.4 - i * 0.28, 0])
}

export function kitchen(p) {
  const pane = node(p, 1.049, 0, -1.056)
  for (const s of [-1, 1]) {
    slab(pane, cream, s * 0.744, 1.376, 0.093, 0.132, 2.752, 0.156)
    slab(pane, oak, s * 1.926, 0.274, 0.097, 2.21, 0.107, 0.116)
  }
  slab(pane, cream, 0, 2.744, 0.093, 1.621, 0.149, 0.159)
  slab(pane, oak, 0, 0.116, 0.093, 1.59, 0.096, 0.264)
  slab(pane, 0x715235, 0.633, 1.136, -0.646, 0.046, 0.166, 0.084)
  tube(pane, steel, 0.019, [0.588, 1.174, -0.661], [0.51, 1.174, -0.661], [0.51, 1.174, -0.81])
  const backsplash = node(p, -0.357, 0, -1)
  slab(backsplash, oak, 0, 1.632, 0.13, 1.009, 0.033, 0.168)
  for (let i = 0; i < 5; i++) {
    const glass = node(backsplash, 0.182 * i - 0.36, 1.654, 0.123)
    drum(glass, i % 2 ? 0xa28559 : 0x5b4530, 0, 0.062, 0, 0.068, 0.124)
    drum(glass, cream, 0, 0.131, 0, 0.071, 0.019)
  }
  const crumbs = instances(p, new T.IcosahedronGeometry(0.0031, 0), 0xc99c5b, 83, (o, i) => {
    o.position.set(0.033 + 0.079 * cos(i) * sin(i * 0.18), 0.843, 0.41 + 0.083 * sin(i))
    o.scale.set(1 + 0.6 * sin(i), 0.5, 1.7)
  })
  crumbs.castShadow = false
  const saucer = node(p, 0.127, 0.848, 0.388)
  drum(saucer, cream, 0, 0, 0, 0.093, 0.011)
  hoop(saucer, 0x324764, 0, 0.006, 0, 0.079, 0.001, 'y')
  const spoon = node(p, 0.24, 0.848, 0.35)
  spoon.rotation.y = -0.276
  oval(spoon, steel, 0, 0, 0, 0.016, 0.005, 0.024)
  slab(spoon, steel, 0, 0.002, 0.071, 0.01, 0.004, 0.119)
}
