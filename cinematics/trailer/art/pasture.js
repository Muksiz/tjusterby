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
  glass,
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
} from './workshop.js'

function fieldGate(p, x, z) {
  const gate = node(p, x, 0, z)
  const wood = surfaceMat(0x7d5633, 'oak', 2)
  for (let j = 0; j <= 6; j++) {
    const post = node(gate, j * 2.613 - 7.838, 0, 0.068 * sin(11 * j))
    post.rotation.z = 0.058 * sin(j * 6.28 + 0.57 * j)
    slab(post, wood, 0, 0.587, 0, 0.171, 1.193, 0.149)
    if (j === 6) break
    for (let k = 0; k < 3; k++) {
      const board = slab(post, wood, 1.307, 0.29 + 0.371 * k, 0.097, 2.597, 0.142, 0.053)
      board.rotation.z = 0.022 * cos(j * 2.3)
      drum(post, iron, 0.049, 0.289 + 0.371 * k, 0.13, 0.017, 0.024, 'z')
    }
  }
}
function dots(p, x, z, n, seed) {
  const random = rng(seed)
  const spray = node(p, x, 0, z)
  const stem = surface(6, 7, (u, v) => {
    const a = tau * u
    return [0.008 * sin(a) + v * v * 0.129, v * 0.42, 0.008 * cos(a)]
  })
  const flower = surface(24, 16, (u, v) => {
    const a = tau * u,
      r = 0.061 * v * (0.881 + 0.149 * sin(9 * a))
    return [r * cos(a) + 0.129, 0.418 + 0.013 * v * v + 0.021 * v ** 3 * cos(a * 9), r * sin(a)]
  })
  const petals = finish(cream, 0.974, 0, { side: T.DoubleSide })
  const stalks = finish(0x5d7823, 0.99, 0, { side: T.DoubleSide })
  const loc = range(n, () => [random() * 19 - 8, 0.44 + random() * 0.83, random() * 7 - 3, random() * tau])
  function pose(o, i) {
    const [x, h, z, a] = loc[i]
    o.position.set(x, 0, z)
    o.scale.setScalar(h)
    o.rotation.y = a
  }
  instances(spray, stem, stalks, n, pose)
  instances(spray, flower, petals, n, (o, i) => {
    pose(o, i)
    return new T.Color([0xffc521, cream, 0xe39c30, 0x8973ab][i % 4])
  })
}
export function paddock(p) {
  fieldGate(p, 0, -3.67)
  dots(p, 0, -3.61, 420, 17)
  for (const x of [-3.923, 4.918]) {
    const bin = node(p, x, 0, -1.69)
    drum(bin, steel, 0, 0.45, 0, 0.363, 0.881)
    for (const h of [0.029, 0.775, 0.876]) hoop(bin, iron, 0, h, 0, 0.359, 0.023, 'y')
  }
}
export function cowDetail(parent, jaw) {
  const rand = rng(276)
  const snout = finish(0x6a453b, 0.68, 0.028)
  const hair = surface(4, 4, (u, v) => [
    0.0014 * cos(tau * u) * (1 - 0.9 * v),
    v * 0.043,
    -0.004 * v * v + 0.0014 * sin(tau * u),
  ])
  instances(parent, hair, 0xbe906c, 411, (o, i) => {
    const angle = rand() * 0.63 - 0.3
    o.position.set(0.131 * sin(i), 0.247 + 0.034 * rand(), 0.181 + 0.029 * cos(i * 71))
    o.rotation.set(0.303 * rand(), angle, 0.41 + rand() * 0.63)
    o.scale.set(0.67, 1 + rand() * 1.274, 0.75)
  })
  for (const s of [-1, 1]) {
    const cheek = node(jaw, s * 0.13, 0.013, 0.126)
    instances(cheek, new T.SphereGeometry(0.0031, 6, 6), snout, 42, (o, i) => {
      const x = 0.056 * cos(i * 2.4) * Math.sqrt(i / 42)
      const y = 0.046 * sin(i * 2.4) * Math.sqrt(i / 42)
      const z = 0.161 * Math.sqrt(Math.max(0, 1 - ((x + s * 0.13) / 0.226) ** 2 - ((y + 0.013) / 0.139) ** 2))
      o.position.set(x, y, z - 0.125)
    })
    tube(parent, 0x47312c, 0.008, [s * 0.101, 0.091, 0.231], [s * 0.158, 0.113, 0.227], [s * 0.205, 0.079, 0.208])
  }
  const tag = node(parent, 0.324, 0.161, 0.072)
  tag.rotation.z = 0.242
  slab(tag, 0xeeb51d, 0, -0.041, 0, 0.074, 0.109, 0.008, 0.004)
  drum(tag, steel, 0, 0.005, 0.006, 0.013, 0.009, 'z')
  tube(jaw, 0x542019, 0.006, [-0.149, -0.072, 0.081], [0, -0.093, 0.119], [0.149, -0.072, 0.081])
  return (t) => (tag.rotation.x = 0.114 * cos(t * 7))
}
export function elkDetail(p, body, head) {
  const coarseness = surfaceMat(0x352a24, 'hide', 1, 0.933, 0.001)
  const mane = surface(20, 54, (u, v) => {
    const x = (u - 0.5) * 0.49
    const r = sin(PI * v) ** 0.576
    const y = 0.289 * r * (1 - (u - 0.5) ** 2 * 2)
    return [x * r, 1.827 + 0.224 * v + y + 0.009 * sin(u * 46 + v * 11), -0.821 + v * 1.871]
  })
  coarseness.side = T.DoubleSide
  form(body, mane, coarseness)
  const beard = node(head, 0, -0.253, 0.077)
  form(
    beard,
    surface(28, 16, (u, v) => {
      const a = u * tau,
        r = 0.139 * (1 - v) ** 0.741
      return [r * cos(a), -0.381 * v + 0.041 * sin(a * 7) * v, r * sin(a)]
    }),
    coarseness,
  )
  const bone = surfaceMat(0xb49867, 'antler', 2)
  bone.side = T.DoubleSide
  for (const s of [-1, 1]) {
    form(
      head,
      surface(46, 27, (u, v) => {
        const point = 0.265 + 0.541 * u
        const blade = sin(u * PI) ** 0.416
        const tip = 0.11 + 0.089 * (0.5 + 0.5 * cos(u * 34))
        return [
          s * (point + v * tip * 0.671),
          0.243 + 0.267 * u + 0.205 * blade * v,
          0.151 * blade * (v - 0.5) + 0.028 * u,
        ]
      }),
      bone,
    )
    const ear = node(head, 0.304 * s, 0.154, 0.052)
    oval(ear, 0x65443e, 0, 0.013, 0.006, 0.114, 0.046, 0.023).rotation.z = s * 0.48
    tube(head, coarseness, 0.021, [0.119 * s, 0.021, 0.434], [0.166 * s, 0.043, 0.461], [0.221 * s, 0.052, 0.377])
    oval(head, black, 0.171 * s, 0.017, 0.453, 0.028, 0.021, 0.014)
    oval(head, lit(0xe4ccb8, 0.81), 0.166 * s, 0.024, 0.469, 0.006)
  }
  dots(p, 2, -8, 311, 21)
  return (t) => (beard.rotation.x = 0.071 * sin(t * 4))
}

function workLight(p, x, y, z) {
  const housing = node(p, x, y, z)
  slab(housing, iron, 0, 0, 0, 0.173, 0.133, 0.162, 0.026)
  slab(housing, cream, 0.081, 0, 0, 0.025, 0.104, 0.136, 0.01)
  for (let j = 0; j < 4; j++) slab(housing, glass, 0.096, 0, 0.026 * j - 0.039, 0.006, 0.091, 0.015)
}
export function cabin(machine, paint) {
  const vinyl = finish(0x33231e, 0.49)
  const frame = node(machine, -0.682, 0.918, 0)
  slab(frame, black, 0, 0, 0, 1.523, 0.17, 1.412, 0.041)
  slab(frame, vinyl, -0.171, 0.29, 0, 0.679, 0.097, 0.58, 0.047)
  slab(frame, iron, -0.212, 0.159, 0, 0.462, 0.232, 0.419, 0.038)
  rod(frame, iron, 0.049, [0.293, 0.074, 0], [0.191, 0.676, 0])
  const wheel = node(frame, 0.191, 0.674, 0)
  wheel.rotation.z = 0.362
  hoop(wheel, black, 0, 0, 0, 0.211, 0.024, 'y')
  for (let j = 0; j < 3; j++) {
    const a = (tau * j) / 3
    rod(wheel, iron, 0.013, [0, 0, 0], [0.211 * cos(a), 0, 0.211 * sin(a)])
  }
  for (const s of [-1, 1]) {
    const side = node(frame, 0, 0, s * 0.723)
    slab(side, paint, -0.68, 1.083, 0, 0.074, 1.138, 0.061)
    slab(side, paint, 0.636, 1.066, 0, 0.077, 1.149, 0.066)
    rod(side, black, 0.026, [-0.792, 0.682, 0], [0.747, 0.682, 0])
    tube(side, iron, 0.019, [0.534, 1.618, 0], [0.459, 1.619, s * 0.361], [0.434, 1.429, s * 0.417])
    slab(side, iron, 0.436, 1.387, s * 0.433, 0.061, 0.274, 0.161, 0.027)
    slab(side, steel, 0.399, 1.387, s * 0.433, 0.014, 0.238, 0.139)
    slab(side, glass, 0.012, 1.159, 0, 1.236, 0.908, 0.034)
    for (let j = 0; j < 3; j++) {
      const step = node(side, 0.368, -0.551 + j * 0.189, 0.167 * s)
      slab(step, iron, 0, 0, 0, 0.431, 0.046, 0.219)
      for (let k = 0; k < 8; k++) slab(step, steel, -0.181 + 0.053 * k, 0.023, 0, 0.014, 0.009, 0.169)
    }
    rod(side, steel, 0.019, [0.171, -0.528, s * 0.223], [0.17, 0.493, s * 0.11])
    workLight(frame, 0.868, 1.64, 0.6 * s)
    oval(side, red, -0.971, 0.851, 0.311 * s, 0.083, 0.05, 0.083)
    for (let j = 0; j < 15; j++) {
      slab(machine, black, 0.389 + 0.079 * j, 1.32, s * 0.571, 0.031, 0.288, 0.017).rotation.z = 0.199
    }
    tube(
      machine,
      iron,
      0.035,
      [0.181, 0.774, s * 0.511],
      [0.131, 1.128, s * 0.59],
      [0.672, 1.081, s * 0.587],
      [0.918, 0.716, s * 0.541],
    )
  }
  drum(frame, black, 0.152, 1.865, -0.565, 0.107, 0.041)
  drum(frame, 0xea7316, 0.152, 1.958, -0.565, 0.078, 0.147)
  const beacon = light(frame, 0xff8419, 0.21, 0.152, 2.001, -0.565)
  const flare = oval(frame, lit(0xff8214, 1.14), 0.152, 2.039, -0.565, 0.083, 0.047, 0.083)
  return (t) => {
    const flash = Math.max(0, cos(t * 6)) ** 9
    beacon.intensity = 0.073 + 2 * flash
    flare.material.color.setRGB(1 + flash * 6, 0.258 + flash * 2, 0.031)
  }
}
