import {
  T,
  PI,
  tau,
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
  light,
  lit,
  finish,
  form,
  hoop,
  range,
  surfaceMat,
  instances,
  surface,
  rng,
  motes,
  E,
} from './workshop.js'

// Perch in summer colours. Thin fins should pick up the sunset on either side.
export function perch(parent) {
  const fish = node(parent)
  const scales = finish(0xffffff, 0.36, 0.19, { vertexColors: true, side: T.DoubleSide })
  const skin = surface(112, 60, (u, v) => {
    const a = tau * v
    const fullness = sin(PI * u) ** 0.726 * (0.514 + 0.621 * u)
    const taper = 1 - 0.63 * Math.exp(-(((u - 0.126) / 0.169) ** 2))
    return [(u - 0.5) * 0.564, 0.111 * cos(a) * fullness * taper, 0.064 * sin(a) * fullness * taper]
  })
  const colors = []
  const pos = skin.attributes.position
  const rand = rng(3111)
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i)
    const c = new T.Color(0xc9b58e)
    c.lerp(new T.Color(0x536750), E(y, -0.068, 0.026))
    c.lerp(new T.Color(0x243b32), 0.58 * E(y, -0.071, 0.023) * (1 + cos(84 * x + 3 * y)) * 0.5)
    c.multiplyScalar(0.94 + rand() * 0.162)
    colors.push(c.r, c.g, c.b)
  }
  skin.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  form(fish, skin, scales)
  const fin = finish(0xb64920, 0.63, 0, { side: T.DoubleSide })
  const tail = node(fish, -0.237, 0, 0)
  form(
    tail,
    surface(24, 16, (u, v) => {
      const t = u * 2 - 1
      const spread = 0.021 + 0.068 * v
      return [-0.131 * v + 0.047 * v * (1 - t * t), t * spread, 0.004 * sin(61 * u) + 0.003]
    }),
    fin,
  )
  for (const side of [-1, 1]) {
    const flank = node(fish, 0, 0, 0)
    flank.scale.z = side
    oval(flank, 0x966437, 0.191, 0.02, 0.034, 0.027, 0.027, 0.009)
    oval(flank, black, 0.191, 0.02, 0.041, 0.016, 0.016, 0.008)
    oval(flank, lit(cream), 0.197, 0.025, 0.048, 0.004)
    tube(flank, 0x483e30, 0.002, [0.134, 0.054, 0.04], [0.104, -0.003, 0.061], [0.132, -0.063, 0.028])
    tube(flank, 0xd1bb93, 0.002, [0.18, 0.002, 0.048], [0.069, -0.01, 0.058], [-0.138, 0.007, 0.041])
    form(
      flank,
      surface(18, 9, (u, v) => [0.076 - 0.115 * v, -0.03 + u * 0.026 - 0.077 * v, 0.031 + 0.053 * v]),
      fin,
    )
  }
  const spines = finish(0x625e40, 0.72, 0, { side: T.DoubleSide })
  form(
    fish,
    surface(82, 9, (u, v) => {
      const curve = 0.082 * sin(u * PI)
      return [
        -0.166 + 0.281 * u - 0.026 * v,
        0.035 + curve + v * (0.049 - 0.01 * cos(tau * 11 * u)),
        0.003 * sin(67 * u),
      ]
    }),
    spines,
  )
  const lure = node(fish, 0.281, 0, 0)
  hoop(lure, iron, 0.002, 0, 0, 0.014, 0.002)
  oval(lure, red, 0.02, 0, 0, 0.019, 0.008, 0.007)
  const splash = motes(parent, 0xffddb4, 0.028, 219, (i, u) => {
    const a = (u - 0.51 - 0.038 * sin(i)) * 7
    if (a < 0 || a > 1) return [0, -5, 0]
    return [1.971 + 0.65 * a * cos(i), a * (3.174 + 0.98 * sin(11 * i) - 4.32 * a), 0.37 + 0.65 * sin(i) * a]
  })
  const wake = rings(parent, 1.947, 0.351, 3)
  return {
    fish,
    move(t, u) {
      tail.rotation.y = 0.928 * sin(t * 24)
      tail.rotation.z = 0.211 * cos(t * 18)
      splash(u)
      wake((u - 0.499) * 3)
    },
  }
}
export function rings(p, x, z, count) {
  const circles = range(count, (j) => {
    const m = finish(0xe4f0e2, 0.191, 0.29, { transparent: true, opacity: 0.38, depthWrite: false })
    const ring = hoop(p, m, x, 0.013 + j * 0.0006, z, 1, 0.011, 'y')
    ring.castShadow = false
    return ring
  })
  return (u) =>
    circles.forEach((ring, i) => {
      const a = u - 0.066 * i
      ring.visible = a >= 0 && a < 1
      if (!ring.visible) return
      ring.scale.setScalar(0.204 + 1.663 * a)
      ring.material.opacity = 0.514 * (1 - a) ** 2
    })
}

export function harbourGull(p, size) {
  const bird = node(p)
  bird.scale.setScalar(size)
  const wingbone = finish(0x9ca6b7, 0.84, 0, { side: T.DoubleSide })
  const wingtip = finish(0x3c4658, 0.94, 0, { side: T.DoubleSide })
  oval(bird, cream, 0, 0, 0, 0.226, 0.069, 0.076)
  oval(bird, cream, -0.191, 0.031, 0, 0.074, 0.071, 0.071)
  oval(bird, 0xc28b39, -0.27, 0.022, 0, 0.062, 0.019, 0.031)
  const wings = [-1, 1].map((side) => {
    const pivot = node(bird, 0.026, 0.016, 0.052 * side)
    oval(bird, black, -0.215, 0.041, 0.063 * side, 0.011, 0.01, 0.006)
    const arm = surface(28, 16, (u, v) => {
      const width = 0.176 - 0.036 * u
      return [width * (v - 0.5) - 0.085 * u, 0.051 * sin(PI * u) + 0.016 * sin(PI * v), side * u * 0.343]
    })
    form(pivot, arm, wingbone)
    const hand = node(pivot, -0.085, 0, side * 0.341)
    for (let j = 0; j < 9; j++) {
      const t = j / 8
      const feather = surface(10, 18, (u, v) => {
        const w = 0.026 * sin(PI * v) ** 0.57
        return [
          (u - 0.5) * 2 * w + 0.184 * t - 0.089 + v * (0.172 - 0.086 * t),
          -0.044 * v * v + 0.006 * t,
          side * (0.351 - 0.163 * t) * v,
        ]
      })
      form(hand, feather, j < 4 ? wingtip : wingbone)
    }
    return { pivot, hand, side }
  })
  return {
    bird,
    fly(t) {
      const phase = t * 5.91
      const flap = 0.34 + 0.32 * cos(0.916 * t)
      for (const { pivot, hand, side } of wings) {
        pivot.rotation.x = -side * (0.119 + flap * sin(phase))
        hand.rotation.x = side * (0.33 + 0.36 * sin(phase - 1.026))
      }
    },
  }
}

export function sauna(p) {
  // The slatted guard rims the stove, with a dipper in a stave bucket.
  const stove = node(p, -1.363, 0, 1.054)
  const charcoal = surfaceMat(0x333333, 'stone', 2, 0.94, 0.003)
  drum(stove, iron, 0, 0.366, 0, 0.338, 0.733)
  drum(stove, lit(0xe94e1f, 0.783), 0, 0.579, 0, 0.345, 0.141)
  for (let i = 0; i < 27; i++) {
    const a = (tau * i) / 27
    drum(stove, steel, 0.361 * sin(a), 0.429, 0.361 * cos(a), 0.018, 0.731)
  }
  for (let j = 0; j < 6; j++) hoop(stove, steel, 0, 0.141 + j * 0.121, 0, 0.368, 0.013, 'y')
  const rand = rng(41)
  instances(stove, new T.IcosahedronGeometry(0.056, 3), charcoal, 103, (o, i) => {
    const a = 2.411 * i,
      r = 0.035 * Math.sqrt(i)
    o.position.set(r * cos(a), 0.878 - 0.449 * r + 0.053 * rand(), r * sin(a))
    o.rotation.y = a
    o.scale.set(1 + 0.423 * rand(), 0.89, 1.33)
  })
  light(stove, 0xff5d21, 1.91, 0.198, 0.79, 0.193)
  const bucket = node(p, 1.381, 0.278, 0.961)
  for (let i = 0; i < 19; i++) {
    const a = (tau * i) / 19
    const stave = slab(bucket, oak, 0.218 * sin(a), 0.193, 0.218 * cos(a), 0.069, 0.393, 0.029)
    stave.rotation.y = a
  }
  for (const y of [0.077, 0.291]) hoop(bucket, steel, 0, y, 0, 0.234, 0.017, 'y')
  drum(bucket, 0x4d7180, 0, 0.239, 0, 0.201, 0.011)
  oval(bucket, steel, 0, 0.227, 0, 0.083, 0.061, 0.084)
  rod(bucket, oak, 0.02, [0, 0.228, 0], [0.318, 0.61, 0.087])
  for (let j = 0; j < 18; j++) {
    slab(p, oak, 0, 0.218 * j, -0.866, 4.063, 0.208, 0.089)
  }
  for (let j = -1; j < 2; j++) {
    for (let i = 0; i < 6; i++) slab(p, oak, j * 1.387, 0.744, 0.142 * i - 0.337, 1.368, 0.031, 0.127)
  }
  for (const x of [-1.322, 1.322]) {
    for (let j = -3; j <= 3; j++) slab(p, oak, x + j * 0.038, 1.937, -0.787, 0.017, 0.441, 0.061)
    slab(p, oak, x, 2.139, -0.804, 0.311, 0.04, 0.161)
  }
}

export function pier(p) {
  for (let j = 0; j < 29; j++) slab(p, oak, 2, 0.368, -5.43 + 0.242 * j, 1.862, 0.043, 0.236)
  for (let j = 0; j < 4; j++)
    for (const s of [-1, 1]) {
      const post = node(p, 2 + s * 0.785, 0, 1.276 - 2.116 * j)
      drum(post, oak, 0, 0.262, 0, 0.087, 1.152)
      drum(post, steel, 0, 0.864, 0, 0.096, 0.039)
      for (let i = 0; i < 4; i++) hoop(post, 0xb9975a, 0, 0.488 + 0.023 * i, 0, 0.1, 0.014, 'y')
    }
  const ladder = node(p, 1.923, 0, 1.551)
  for (const s of [-1, 1]) {
    const x = 0.314 * s
    tube(
      ladder,
      steel,
      0.028,
      [x, -1.531, 0],
      [x, 0.367, 0],
      [x, 0.927, -0.124],
      [x, 0.949, -0.439],
      [x, 0.388, -0.619],
    )
  }
  for (let j = 0; j < 4; j++) slab(ladder, oak, 0, 0.267 - 0.294 * j, 0, 0.637, 0.048, 0.134)
  const marker = node(p, 2.709, 0.488, -1.961)
  drum(marker, oak, 0, 0.683, 0, 0.071, 1.445)
  hoop(marker, red, 0, 1.051, 0.142, 0.366, 0.071)
  for (let i = 0; i < 4; i++) {
    const a = (PI * i) / 2 + PI / 4
    drum(marker, cream, 0.366 * cos(a), 1.051 + 0.366 * sin(a), 0.143, 0.073, 0.102).rotation.z = a
  }
}
