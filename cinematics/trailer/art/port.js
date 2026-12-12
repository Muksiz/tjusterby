import {
  T,
  node,
  slab,
  rod,
  drum,
  oval,
  tube,
  form,
  lit,
  finish,
  iron,
  steel,
  cream,
  red,
  black,
  sin,
  cos,
  tau,
  type,
  instances,
  rng,
} from './workshop.js'
import { shipDetails } from './municipality.js'

// Plant coordinates are local to the quay. Keep the pilot at (-8,24,0) for both flame rigs.
export function refinery(p) {
  const rand = rng(413)
  const zinc = finish(0xb9bcbc, 0.46, 0.54),
    yellow = finish(0xd09728),
    sodium = lit(0xffc071, 3)
  const beams = [],
    pipes = [],
    lights = [],
    rails = []
  function post(list, x, y, z, w, h, d, angle = 0) {
    list.push([x, y, z, w, h, d, angle])
  }
  // Distillation trains, service platforms, caged ladders, overhead return pipes.
  for (const [x, z, h, r] of [
    [-34, -7, 15, 0.7],
    [-31, -7, 12, 0.51],
    [-24, -4, 23, 0.88],
    [-21, -5, 18, 0.64],
    [-18, -6, 16, 0.68],
    [-11, -5, 12, 0.53],
    [-4, -4, 21, 0.78],
    [0, -4, 26, 0.88],
    [4, -6, 13, 0.63],
    [13, -4, 16, 0.78],
    [16, -6, 19, 0.49],
    [21, -4, 13, 0.93],
    [33, -6, 15, 0.59],
  ]) {
    drum(p, zinc, x, h / 2, z, r, h)
    oval(p, zinc, x, h, z, r, 0.57 * r, r)
    const out = x + r + 0.65
    for (let y = 2; y < h; y += 2.31) {
      drum(p, iron, x, y, z, r + 0.49, 0.097)
      drum(p, zinc, x, y + 0.48, z, r + 0.015, 0.1)
      for (let j = 0; j < 12; j++) {
        const a = (tau * j) / 12
        post(rails, x + (r + 0.43) * cos(a), y + 0.32, z + (r + 0.43) * sin(a), 0.039, 0.64, 0.039)
      }
      form(p, new T.TorusGeometry(r + 0.43, 0.033, 5, 24).rotateX(1.571), yellow, x, y + 0.64, z)
      post(lights, x - r - 0.21, y + 0.79, z + 0.27, 0.14, 0.12, 0.17)
    }
    for (let j = 0; j < 2; j++) post(beams, out - 0.21 + j * 0.42, h / 2, z + 0.5, 0.052, h, 0.05)
    for (let j = 0.24; j < h; j += 0.31) post(beams, out, j, z + 0.5, 0.45, 0.041, 0.046)
    tube(
      p,
      zinc,
      0.162,
      [x, h, z],
      [x, h + 1, z],
      [x + 0.48, h + 1.36, z],
      [out, h + 1.36, z],
      [out + 0.68, h + 0.78, z],
      [out + 0.68, h - 2, z],
    )
    post(pipes, out + 0.68, h / 2, z, 0.33, h - 3.98, 0.33)
  }
  for (const [x, h] of [
    [-28, 32],
    [8, 23],
    [27, 29],
  ]) {
    for (let j = 0; j < 9; j++) drum(p, j % 2 ? cream : 0x903124, x, (h * (j + 0.5)) / 9, -14, 0.72 - j * 0.038, h / 9)
    drum(p, iron, x, h, -14, 0.53, 0.23)
    oval(p, lit(0xff3511, 4), x, h + 0.19, -14, 0.105)
  }
  // Pipe bridges in two tiers, with diagonal bracing and a lit inspection walk.
  for (const z of [-2, -13]) {
    for (let i = 0; i < 36; i++) {
      const x = -42 + 2.4 * i
      for (const y of [2, 4.6]) {
        post(beams, x, y, z, 0.12, 4, 0.13)
        post(beams, x + 1.2, y, z, 2.4, 0.15, 1.9)
        post(beams, x + 1.2, y + 1.25, z + 0.91, 0.084, 3.54, 0.08, i % 2 ? 0.75 : -0.75)
        post(lights, x, y + 0.2, z + 1, 0.18, 0.12, 0.14)
      }
    }
    for (let j = 0; j < 10; j++)
      drum(p, j % 4 ? zinc : yellow, 0, 2.3 + Math.floor(j / 5) * 2.6, z + ((j % 5) - 2) * 0.34, 0.154, 85, 'x')
  }
  for (let i = -6; i <= 6; i++) {
    const x = i * 6
    drum(p, 0xcacbc4, x, 3, 3, 2.81, 6)
    oval(p, zinc, x, 5.94, 3, 2.82, 0.38, 2.82)
    for (let j = 0; j < 5; j++) drum(p, zinc, x, 1.15 * j + 0.57, 3, 2.82, 0.034)
    for (const dx of [-0.21, 0.21]) post(beams, x + dx, 3.1, 5.85, 0.052, 6.2, 0.06)
    for (let j = 0; j < 22; j++) post(beams, x, 0.28 * j, 5.85, 0.45, 0.041, 0.05)
  }
  for (let i = 0; i < 24; i++) {
    const x = -43 + i * 3.7,
      h = 4 + rand() * 6
    slab(p, i % 2 ? 0x858681 : 0x6c7178, x, h / 2, -17, 3.65, h, 5)
    for (let j = 0; j < 5; j++) post(lights, x - 1.42 + j * 0.69, h - 0.53, -14.47, 0.45, 0.25, 0.1)
  }
  drum(p, iron, -8, 12, 0, 0.33, 24)
  for (const s of [-1, 1]) rod(p, steel, 0.037, [-8, 20, 0], [-8 + s * 7, 0, 1])
  for (const [list, m] of [
    [beams, iron],
    [pipes, zinc],
    [lights, sodium],
    [rails, yellow],
  ]) {
    instances(p, new T.BoxGeometry(), m, list.length, (o, i) => {
      const [x, y, z, w, h, d, a] = list[i]
      o.position.set(x, y, z)
      o.scale.set(w, h, d)
      o.rotation.z = a
    })
  }
}

// Mooring dolphins, loading arms and the narrow service pier in front of the tank farm.
export function terminal(p) {
  slab(p, 0x514b44, 0, -0.8, -7, 99, 2.5, 28)
  slab(p, iron, 0, 1, 10, 87, 0.43, 2)
  for (let j = -14; j <= 14; j++) {
    const x = j * 3
    for (const z of [9.3, 10.7]) drum(p, iron, x, 0.06, z, 0.17, 2.6)
    slab(p, black, x, 0.87, 11.06, 0.53, 1.94, 0.39)
    drum(p, 0xe29d28, x, 1.4, 10.65, 0.18, 0.43)
    if (j % 3 === 0) {
      drum(p, steel, x, 3.55, 9.3, 0.063, 5)
      slab(p, lit(0xffdba0, 4), x, 6.1, 9.3, 0.38, 0.16, 0.28)
    }
  }
  for (let j = 0; j < 5; j++) {
    const x = 6 + j * 2
    drum(p, steel, x, 3.6, 10, 0.31, 5)
    rod(p, cream, 0.21, [x, 6, 10], [x, 10.2, 12])
    rod(p, cream, 0.22, [x, 10.2, 12], [x, 5.1, 14.4])
    rod(p, iron, 0.06, [x, 6, 10], [x, 5.1, 14.4])
    for (const [y, z] of [
      [6, 10],
      [10.2, 12],
      [5.1, 14.4],
    ])
      drum(p, red, x, y, z, 0.4, 0.55, 'x')
  }
}

export function eagle(ship) {
  ship.name = 'Eagle S'
  shipDetails(ship)
  // Loft the hull around its waterline. The stem rakes out, the transom stays square.
  const stations = [
    [-32, 2.1],
    [-31, 3.53],
    [-29, 4.2],
    [-25, 4.5],
    [21, 4.5],
    [24, 4.38],
    [27, 3.8],
    [30, 2.38],
    [32, 0.85],
    [32.7, 0],
  ]
  function band(y, h, m, scale, top) {
    const outline = new T.Shape()
    outline.moveTo(-32, 2.1)
    for (const s of [1, -1])
      for (const [x, z] of s > 0 ? stations : stations.slice().reverse()) outline.lineTo(x, s * z)
    outline.closePath()
    const g = new T.ExtrudeGeometry(outline, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2)
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const k = scale + ((top - scale) * pos.getY(i)) / h
      pos.setX(i, pos.getX(i) * k)
      pos.setZ(i, pos.getZ(i) * k)
    }
    g.computeVertexNormals()
    form(ship, g, m, 0, y, 0)
  }
  band(-1.6, 2.46, 0x812d22, 0.93, 0.991)
  band(0.86, 2.61, 0x1e2529, 0.991, 1)
  band(3.47, 0.08, 0x663c30, 1, 1)
  for (const s of [-1, 1]) {
    const name = type(ship, 'EAGLE S', 6.3, 1.41, 19.1, 2.17, s * 4.52, '#fff6dd', 'transparent')
    name.rotation.y = s < 0 ? Math.PI : 0
    name.material.alphaTest = 0.42
    name.castShadow = false
    for (let j = 0; j < 12; j++) slab(ship, cream, 23.14, 1.1 + j * 0.16, s * 4.42, j % 2 ? 0.14 : 0.26, 0.046, 0.048)
    for (let j = -29; j < 29; j++) {
      const rail = (x) => s * (4.17 - 0.028 * Math.max(0, Math.abs(x) - 22) ** 2)
      drum(ship, steel, j, 3.9, rail(j), 0.025, 0.74)
      for (const y of [3.91, 4.26]) rod(ship, steel, 0.019, [j, y, rail(j)], [j + 1, y, rail(j + 1)])
    }
    for (let j = 0; j < 9; j++) {
      const x = j * 4.7 - 16
      drum(ship, iron, x, 3.67, s * 2.9, 0.54, 0.27)
      drum(ship, 0x984534, x, 3.83, s * 2.9, 0.58, 0.094)
      slab(ship, cream, x, 4.03, 0, 0.18, 0.2, 3.28)
    }
    const boat = node(ship, -26, 5.23, s * 3.48)
    oval(boat, 0xe95115, 0, 0, 0, 1.59, 0.48, 0.56)
    slab(boat, 0xe76b29, 0, 0.35, 0, 1.65, 0.59, 0.78, 0.18)
    for (const x of [-1, 1]) rod(boat, cream, 0.063, [x, 1.26, -s * 0.75], [x, 0.18, 0])
  }
  for (let i = -4; i <= 4; i++) drum(ship, i % 3 ? steel : 0xb88642, 3, 4.24, i * 0.32, 0.126, 41, 'x')
  for (let j = 0; j < 5; j++) {
    const y = 4.18 + j * 1.18
    slab(ship, cream, -23, y, 0, 6.9, 1.18, 5.61)
    slab(ship, 0xe4e1d4, -23, y + 0.52, 0, 7.27, 0.14, 6.36)
    for (let i = 0; i < 8; i++)
      slab(ship, (i + j) % 7 ? 0x293d43 : lit(0xffd292, 1.4), -25.89 + i * 0.82, y + 0.06, 0, 0.44, 0.47, 5.65)
  }
  slab(ship, cream, -22, 10.65, 0, 4, 1.14, 8.52)
  for (let j = 0; j < 13; j++) slab(ship, 0x20343d, -22, 10.76, (j - 6) * 0.62, 4.07, 0.59, 0.51)
  for (let j = 0; j < 6; j++) slab(ship, 0x20343d, -23.51 + j * 0.6, 10.76, 0, 0.51, 0.59, 8.6)
  drum(ship, cream, -22, 12.7, 0, 0.11, 4)
  for (let j = 0; j < 3; j++) slab(ship, cream, -22, 12 + j, 0, 0.09, 0.08, 3.3 - 0.46 * j)
  oval(ship, cream, -21, 11.76, 1.3, 0.48)
  slab(ship, iron, -29, 6, 0, 2.15, 5, 2.46, 0.27)
  slab(ship, red, -29, 7.22, 0, 2.18, 0.69, 2.49)
}
