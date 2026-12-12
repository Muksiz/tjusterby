import {
  T,
  tau,
  cos,
  sin,
  cream,
  red,
  black,
  iron,
  steel,
  oak,
  brass,
  finish,
  lit,
  node,
  slab,
  oval,
  drum,
  rod,
  tube,
  instances,
  light,
  range,
  rng,
  surfaceMat,
  hoop,
} from './workshop.js'

// Pieces on the zoning model. The same thickness of brass is used for the town boundary,
// rail corridor, highway and the signet. The houses are carved out of two kinds of wood.
export function zoning(p) {
  const rand = rng(754)
  const table = node(p, 0, 0.002, 0)
  const base = surfaceMat(0x69795a, 'map', 1, 0.67, 0.001)
  const pine = surfaceMat(0xbf9964, 'oak', 1, 0.61, 0.001)
  slab(table, oak, 0, -0.013, 0, 1.93, 0.028, 1.22, 0.009)
  slab(table, base, 0, 0.003, 0, 1.858, 0.006, 1.158)
  for (const s of [-1, 1]) {
    slab(table, brass, 0, 0.003, s * 0.59, 1.919, 0.009, 0.01)
    slab(table, brass, 0.94 * s, 0.003, 0, 0.009, 0.01, 1.16)
  }
  slab(table, iron, 0, 0.006, 0, 1.853, 0.002, 0.112)
  for (let i = -9; i <= 9; i++) slab(table, cream, i * 0.094, 0.0076, 0, 0.043, 0.001, 0.003)
  for (let j = 0; j < 7; j++) {
    const x = (j - 3) * 0.233
    slab(table, pine, x, 0.006, 0, 0.024, 0.002, 1.158)
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const home = node(table, x + 0.041 + rand() * 0.094, 0.007, s * (0.119 + 0.123 * k))
        const w = 0.041 + rand() * 0.041
        const h = 0.037 + rand() * 0.029
        slab(home, pine, 0, h / 2, 0, w, h, 0.067)
        for (const a of [-1, 1]) {
          const roof = slab(home, j % 2 ? red : oak, (a * w) / 4, h + 0.007, 0, w * 0.668, 0.007, 0.079)
          roof.rotation.z = -a * 0.54
        }
        slab(home, brass, 0, h * 0.36, -0.034, w * 0.22, h * 0.68, 0.003)
      }
    }
  }
  const stretch = range(22, (i) => [-0.862 + i * 0.081, 0.014, -0.337 + 0.106 * cos(i * 0.294)])
  tube(table, brass, 0.003, ...stretch)
  for (const [x, y, z] of stretch) slab(table, iron, x, y, z, 0.009, 0.003, 0.026)
  instances(table, new T.ConeGeometry(0.017, 0.07, 20, 6), finish(0x203e33), 99, (o, i) => {
    o.position.set(rand() * 1.74 - 0.87, 0.04, (i % 2 ? -1 : 1) * (0.18 + 0.336 * rand()))
    o.scale.setScalar(0.6 + 0.59 * rand())
  })
  return table
}

export function harbour(p) {
  const safety = finish(0xc39533, 0.41, 0.38)
  const area = node(p, 0, 0, 0)
  const truss = node(area, 0, 6.314, 0.46)
  const count = 21
  for (const y of [0, 1.6]) for (const z of [-0.72, 0.72]) rod(truss, iron, 0.072, [-31, y, z], [31, y, z])
  for (let i = 0; i < count; i++) {
    const x = 3 * i - 30
    for (const s of [-1, 1]) {
      rod(truss, steel, 0.053, [x - 1.42, 0, 0.694 * s], [x + 1.42, 1.62, 0.694 * s])
      rod(truss, iron, 0.114, [x, -6, 0.712 * s], [x, 1.672, 0.712 * s])
    }
  }
  for (let j = 0; j < 4; j++) drum(truss, j % 2 ? iron : steel, 0, 0.626, (j - 1.5) * 0.371, 0.128, 64, 'x')
  for (let j = 0; j < 6; j++) {
    const rack = node(area, j * 10.4 - 26, 0, -10)
    const h = 13 + (j % 3) * 3.411
    for (const x of [-1.241, 1.241]) {
      for (const z of [-1, 1]) drum(rack, iron, x, h / 2, z, 0.131, h)
    }
    for (let k = 0; k < h - 2; k += 2.52) {
      slab(rack, steel, 0, k + 1, 0, 3.126, 0.119, 2.428)
      for (const s of [-1, 1]) {
        rod(rack, iron, 0.067, [-1.24, k, s], [1.24, k + 2.52, s])
        rod(rack, safety, 0.034, [-1.56, k + 1.72, s * 1.23], [1.56, k + 1.72, s * 1.23])
        for (let b = -2; b <= 2; b++) drum(rack, safety, b * 0.669, k + 1.36, s * 1.23, 0.019, 0.78)
      }
      slab(rack, lit(0xff9a22, 5), 0.822, k + 1.25, 1.42, 0.27, 0.15, 0.13)
    }
    drum(rack, steel, 0, h * 0.51, 0, 0.964, h)
    oval(rack, steel, 0, h, 0, 0.941, 0.788, 0.941)
    for (let i = 0; i < 5; i++) hoop(rack, iron, 0, 1 + (i * h) / 5, 0, 0.979, 0.072, 'y')
  }
  for (let i = 0; i < 13; i++) {
    const tank = node(area, 6 * i - 36, 6.154, 3)
    hoop(tank, iron, 0, 0.46, 0, 2.599, 0.026, 'y')
    instances(tank, new T.CylinderGeometry(0.019, 0.019, 0.581, 8), steel, 27, (o, k) => {
      o.position.set(2.59 * sin((tau * k) / 27), 0.232, 2.59 * cos((tau * k) / 27))
    })
    tube(tank, iron, 0.073, [1.34, 0.156, 0], [0.86, 0.946, 2.19], [0.71, 0.671, 2.991], [0.71, -5, 2.997])
  }
}

export function shipDetails(ship) {
  const bridge = node(ship, -23, 10, 0)
  slab(bridge, cream, 0, -0.192, 0.18, 8.631, 0.3, 7.77)
  for (const x of [-2.91, 2.91]) {
    rod(bridge, steel, 0.053, [x, 0, 1.421], [0, 2.92, 0])
    drum(bridge, black, x, 0.71, -1.207, 0.641, 1.46)
    drum(bridge, red, x, 1.219, -1.207, 0.656, 0.363)
  }
  for (let i = 0; i < 3; i++) rod(bridge, steel, 0.062, [-1.767, 0.871 + i, 0], [1.767, 0.871 + i, 0])
  oval(bridge, lit(0xff4120, 5), 0, 3.175, 0, 0.091)
  rod(ship, steel, 0.127, [23, 3, 0], [23, 7.9, 0])
  rod(ship, iron, 0.043, [22.927, 7.741, 0], [28, 3.167, 0.137])
  rod(ship, iron, 0.048, [23, 7.5, 0], [16, 3.919, 0])
  for (const z of [-2.074, 2.074]) {
    rod(ship, iron, 0.161, [-17, 4.918, z], [22, 4.918, z])
    for (let j = 0; j < 8; j++) {
      const x = 4.88 * j - 15
      drum(ship, steel, x, 4.361, z, 0.11, 1.339)
      drum(ship, black, x, 5.104, z, 0.061, 0.399)
      hoop(ship, red, x, 5.339, z, 0.22, 0.031, 'y')
    }
  }
}

export function rackFurniture(p, odd) {
  const neon = lit(0xbde7fa, 1.47)
  const tray = finish(0x435463, 0.36, 0.58)
  const wires = [0x963321, 0x166bc8, 0x172b33, 0xbf8426]
  const n = odd ? 22 : 8
  // The cable ladder spans the whole moving shot. The services below the camera repeat
  // at a different interval from the rack bays, making the acceleration visible.
  for (const s of [-1, 1]) {
    for (const x of [0.443, 0.954]) rod(p, tray, 0.024, [x * s, 2.848, 13], [x * s, 2.848, -69])
    for (let i = 0; i < 4; i++) {
      const x = (0.532 + 0.102 * i) * s
      rod(p, wires[i], 0.036, [x, 2.86, 13], [x, 2.86, -69])
    }
    instances(p, new T.BoxGeometry(0.61, 0.041, 0.039), steel, n * 13, (o, i) => {
      o.position.set(s * 0.703, 2.824, 13 - i * 0.282)
    })
    for (let i = 0; i < n; i++) {
      const z = 11 - 3.63 * i
      slab(p, steel, 0.948 * s, 2.922, z, 0.04, 0.522, 0.05)
      tube(p, wires[i % 4], 0.033, [s * 0.771, 2.913, z], [s * 0.893, 2.773, z - 0.261], [s * 1.167, 2.39, z - 0.44])
    }
  }
  for (let i = 0; i < 10; i++) {
    const x = i * 3.11 - 13.995
    slab(p, neon, x, 3.122, 12.027, 1.76, 0.064, 0.12)
  }
  if (!odd) {
    for (let i = -2; i <= 2; i++) light(p, 0x71b9ff, 5, i * 6, 2.89, 12)
    for (let i = 0; i < 10; i++) {
      const x = i * 3.11 - 13.995
      slab(p, iron, x, 1.3, 11.715, 1.094, 2.583, 0.069)
      for (let j = 0; j < 11; j++) slab(p, steel, x, 2.37 - j * 0.188, 11.76, 0.946, 0.078, 0.073)
      rod(p, neon, 0.016, [x - 0.397, 0.136, 11.814], [x - 0.397, 2.393, 11.814])
    }
  }
}
export function schoolDesk(p, x, z) {
  const desk = node(p, x, 0, z)
  const ply = surfaceMat(0xc79462, 'oak', 1, 0.46, 0.0017)
  slab(desk, ply, 0, 0.761, 0, 1.273, 0.041, 0.626, 0.015)
  for (const s of [-1, 1]) {
    const frame = node(desk, 0.486 * s, 0, 0)
    tube(frame, iron, 0.022, [0, 0.761, -0.211], [0, 0.05, -0.211], [0, 0.023, 0.211], [0, 0.76, 0.211])
    oval(frame, black, 0, 0.017, 0.219, 0.031, 0.018, 0.036)
  }
  slab(desk, iron, 0, 0.597, -0.199, 1.017, 0.201, 0.039)
  const chair = node(desk, 0, 0, -0.579)
  slab(chair, ply, 0, 0.437, 0, 0.512, 0.033, 0.464, 0.014)
  slab(chair, ply, 0, 0.769, -0.241, 0.504, 0.213, 0.047, 0.017).rotation.x = -0.14
  for (const s of [-1, 1]) {
    rod(chair, iron, 0.018, [s * 0.193, 0, -0.21], [s * 0.193, 0.83, -0.239])
    rod(chair, iron, 0.018, [s * 0.211, 0, 0.216], [s * 0.192, 0.427, 0.167])
  }
  return desk
}

export function notebook(p, x, y, z) {
  const book = node(p, x, y, z)
  book.rotation.y = 0.173
  slab(book, 0x643a32, 0, 0, 0, 0.407, 0.012, 0.301, 0.004)
  for (const side of [-1, 1]) {
    const page = node(book)
    page.rotation.z = side * 0.032
    slab(page, cream, side * 0.1, 0.008, 0, 0.198, 0.006, 0.292)
    for (let i = 0; i < 18; i++) slab(page, 0x748591, side * 0.107, 0.0111, 0.127 - 0.015 * i, 0.158, 0.0001, 0.0006)
  }
  for (let i = 0; i < 14; i++) hoop(book, iron, 0, 0.009, i * 0.02 - 0.127, 0.007, 0.0012)
  rod(book, 0xe89c34, 0.005, [-0.111, 0.021, 0.087], [0.061, 0.021, 0.043])
  rod(book, black, 0.003, [0.061, 0.021, 0.043], [0.069, 0.021, 0.041])
}

export function railDetails(set) {
  const tint = finish(0x526369, 0.16, 0.41)
  for (let j = 0; j < 5; j++) {
    const x = -13 * j
    const roof = node(set, x, 3.823, 0)
    slab(roof, iron, 0, 0.137, 0, 3.876, 0.193, 1.429, 0.088)
    for (let k = 0; k < 13; k++) slab(roof, steel, -1.622 + k * 0.27, 0.226, 0, 0.053, 0.027, 1.206)
    for (const s of [-1, 1]) {
      for (let i = -4; i <= 4; i++) {
        const f = node(set, x + 1.317 * i, 2.441, s * 1.482)
        for (const side of [-1, 1]) {
          rod(f, steel, 0.019, [side * 0.576, -0.661, 0], [side * 0.576, 0.661, 0])
          rod(f, iron, 0.021, [-0.576, side * 0.654, 0], [0.576, side * 0.654, 0])
        }
        slab(f, tint, 0, 0.513, 0, 1.11, 0.227, 0.029)
      }
      slab(set, iron, x, 0.634, s * 1.373, 11.982, 0.143, 0.081)
    }
  }
  const mast = node(set, -12, 4.077, 0)
  for (const s of [-1, 1]) {
    rod(mast, iron, 0.04, [-0.77, 0, s * 0.422], [0.45, 0.541, s * 0.422])
    rod(mast, iron, 0.04, [0.45, 0.541, s * 0.422], [-0.44, 1.39, s * 0.422])
  }
  rod(mast, steel, 0.048, [-0.44, 1.39, -1.143], [-0.44, 1.39, 1.143])
}
