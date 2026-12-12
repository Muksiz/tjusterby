import {
  T,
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
  hoop,
  surfaceMat,
  instances,
  range,
  tau,
  PI,
  form,
} from './workshop.js'

function workbench(p) {
  const bench = node(p, -2.889, 0, -2.931)
  slab(bench, 0x1d5153, 0, 0.481, 0, 3.519, 0.947, 0.741, 0.044)
  slab(bench, oak, 0, 1.036, 0, 3.631, 0.114, 0.831)
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 5; j++) {
      const drawer = node(bench, -1.301 + i * 0.876, 0.126 + j * 0.17, 0.411)
      slab(drawer, 0x1e4845, 0, 0, 0, 0.842, 0.156, 0.064, 0.017)
      slab(drawer, steel, 0, 0.031, 0.061, 0.377, 0.027, 0.049)
    }
  }
  const pegboard = node(bench, 0, 1.951, -0.318)
  slab(pegboard, 0x825c43, 0, 0, 0, 3.45, 1.59, 0.046)
  instances(pegboard, new T.CircleGeometry(0.011, 8), black, 51 * 23, (o, i) => {
    o.position.set(-1.589 + (i % 51) * 0.064, -0.688 + Math.floor(i / 51) * 0.061, 0.026)
  })
  for (let j = 0; j < 8; j++) {
    const key = node(pegboard, -1.31 + j * 0.167, 0.493, 0.05)
    key.rotation.z = 0.116 * sin(j * 6)
    key.scale.setScalar(1 + j * 0.092)
    hoop(key, steel, 0, 0, 0, 0.026, 0.008)
    slab(key, steel, 0, -0.139, 0, 0.023, 0.24, 0.011)
    hoop(key, steel, 0, -0.277, 0, 0.033, 0.011)
  }
  for (let i = 0; i < 4; i++) {
    const pliers = node(pegboard, 0.371 + i * 0.26, 0.18, 0.067)
    for (const s of [-1, 1]) {
      rod(pliers, steel, 0.016, [s * 0.021, 0.062, 0], [-s * 0.043, -0.102, 0])
      rod(pliers, red, 0.023, [-s * 0.043, -0.102, 0], [-s * 0.064, -0.246, 0])
    }
  }
  slab(bench, lit(0xcbedff, 1.1), 0, 2.77, 0.223, 3.331, 0.069, 0.089)
}
function jack(p, x, z) {
  const q = node(p, x, 0, z)
  for (const s of [-1, 1]) {
    rod(q, red, 0.024, [s * 0.182, 0.017, 0.103], [0, 0.331, 0])
    rod(q, red, 0.024, [s * 0.182, 0.017, -0.103], [0, 0.331, 0])
    slab(q, black, s * 0.182, 0.015, 0, 0.063, 0.029, 0.323)
  }
  drum(q, red, 0, 0.178, 0, 0.051, 0.267)
  drum(q, steel, 0, 0.373, 0, 0.033, 0.141)
  slab(q, iron, 0, 0.437, 0, 0.158, 0.036, 0.106)
}
export function mechanicBay(p) {
  workbench(p)
  for (let i = 0; i < 6; i++) slab(p, steel, -7.941 + i * 2.821, 4.622, 0, 0.127, 0.278, 18)
  for (let j = -2; j < 2; j++) {
    const lamp = node(p, 3.132 * j, 3.794, 1.97)
    for (const s of [-1, 1]) drum(lamp, steel, s * 0.821, 0.398, 0, 0.008, 0.808)
    slab(lamp, iron, 0, 0, 0, 2.33, 0.127, 0.396)
    for (const s of [-1, 1]) drum(lamp, lit(0xffedb5, 1.334), 0, -0.074, s * 0.091, 0.037, 2.127, 'x')
  }
  for (let j = 0; j < 4; j++) {
    const wheel = node(p, -4.74, j * 0.241 + 0.126, 1.21)
    hoop(wheel, black, 0, 0, 0, 0.277, 0.118, 'y')
    drum(wheel, iron, 0, 0.029, 0, 0.213, 0.169)
  }
  const cabinet = node(p, 3.555, 0, -2.926)
  slab(cabinet, 0xb12b1c, 0, 0.573, 0, 0.867, 1.057, 0.632, 0.058)
  for (let j = 0; j < 5; j++) {
    slab(cabinet, red, 0, 0.184 + j * 0.172, 0.328, 0.766, 0.153, 0.045)
    slab(cabinet, steel, 0, 0.218 + j * 0.172, 0.381, 0.665, 0.026, 0.046)
  }
  const reel = node(p, 1.929, 0.284, -2.939)
  drum(reel, black, 0, 0, 0, 0.248, 0.456, 'z')
  for (let j = 0; j < 16; j++) hoop(reel, 0xc57826, 0, 0, j * 0.023 - 0.162, 0.245, 0.016)
  tube(
    reel,
    0xc57826,
    0.011,
    [0, 0, 0.121],
    [0.158, -0.26, 0.381],
    [0.152, -0.269, 1.481],
    [-0.654, -0.269, 2.131],
    [-1.42, -0.269, 1.111],
  )
  for (const z of [-1.564, -0.32]) for (const x of [-2.143, -0.582]) jack(p, x, z)
  const lightBox = light(p, 0xffd69a, 4.41, -1.498, 2.911, 1.236)
  lightBox.castShadow = true
  lightBox.shadow.mapSize.set(1024, 1024)
  lightBox.shadow.bias = -0.00038
  lightBox.shadow.normalBias = 0.003
  const mat = finish(0x282625, 0.194, 0.23)
  const stain = node(p, 0.763, 0.004, 0.191)
  for (let i = 0; i < 19; i++) oval(stain, mat, 0.369 * sin(i * 7), 0, 0.227 * cos(i), 0.103, 0.002, 0.117)
}

function block(p) {
  const engine = node(p, 1.559, 0.838, -0.013)
  const casting = surfaceMat(0x636463, 'iron', 1, 0.51, 0.002)
  slab(engine, casting, 0, 0.055, 0, 0.512, 0.163, 0.877, 0.052)
  slab(engine, black, 0.069, 0.151, 0, 0.298, 0.078, 0.764, 0.022)
  for (let i = 0; i < 4; i++) {
    const z = (i - 1.5) * 0.177
    drum(engine, iron, 0.047, 0.193, z, 0.047, 0.031)
    tube(
      engine,
      0x281e1b,
      0.013,
      [0.047, 0.209, z],
      [-0.013, 0.245, z],
      [-0.144, 0.208, z * 0.6],
      [-0.179, 0.162, 0.116],
    )
    tube(
      engine,
      steel,
      0.041,
      [0.141, 0.089, z],
      [0.274, 0.136, z],
      [0.326, 0.051, z * 0.96],
      [0.332, -0.038, z * 0.68],
    )
  }
  const battery = node(engine, 0.031, 0.064, -0.598)
  slab(battery, black, 0, 0, 0, 0.317, 0.166, 0.183, 0.017)
  for (const s of [-1, 1]) {
    drum(battery, s < 0 ? red : steel, 0.104 * s, 0.091, 0, 0.023, 0.039)
    tube(
      battery,
      black,
      0.011,
      [0.104 * s, 0.097, 0],
      [0.103 * s, 0.136, 0.043],
      [0.173 * s, 0.059, 0.136],
      [0.263 * s, 0.004, 0.123],
    )
  }
  const cap = node(engine, -0.051, 0.176, 0.541)
  drum(cap, cream, 0, -0.059, 0, 0.091, 0.111)
  drum(cap, 0x263e83, 0, 0.018, 0, 0.051, 0.041)
  return engine
}

export function hatch(car, paint = 0x364755) {
  const blue = finish(paint, 0.255, 0.41)
  const engine = block(car)
  const lid = node(car, 1.117, 0.917, 0)
  lid.rotation.z = 1.179
  slab(lid, blue, 0.531, 0, 0, 1.101, 0.064, 1.564, 0.031)
  slab(lid, black, 0.535, -0.046, 0, 0.994, 0.034, 1.385, 0.016)
  for (const s of [-1, 1]) {
    slab(lid, blue, 0.502, -0.067, 0.646 * s, 0.951, 0.038, 0.057, 0.017)
    rod(lid, blue, 0.019, [0.175, -0.074, 0], [0.921, -0.071, 0.641 * s])
    rod(car, steel, 0.009, [1.821, 0.797, s * 0.669], [1.407, 1.544, s * 0.667])
    slab(car, blue, 1.639, 0.795, 0.716 * s, 0.88, 0.083, 0.167, 0.037)
    slab(car, iron, 2.151, 0.229, s * 0.419, 0.056, 0.076, 0.476, 0.022)
    slab(car, iron, -0.612, 1.092, s * 0.751, 0.094, 0.517, 0.064)
    slab(car, blue, -1.736, 1.119, s * 0.739, 0.204, 0.531, 0.078, 0.028)
    for (const x of [-1.234, -0.473]) slab(car, black, x, 0.774, s * 0.868, 0.136, 0.026, 0.031)
    for (let j = 0; j < 2; j++) {
      const z = s * (0.466 + j * 0.189)
      drum(car, steel, 2.121, 0.567, z, 0.097, 0.026, 'x')
      hoop(car, black, 2.139, 0.567, z, 0.093, 0.007, 'x')
    }
  }
  const lamps = lit(0xb9a997, 0.2)
  for (const s of [-1, 1])
    for (let i = 0; i < 2; i++) drum(car, lamps, 2.143, 0.568, s * (0.466 + 0.189 * i), 0.086, 0.014, 'x')
  hoop(car, steel, 2.138, 0.551, 0, 0.076, 0.009, 'x')
  for (const s of [-1, 1]) rod(car, steel, 0.007, [2.149, 0.607, 0.042 * s], [2.149, 0.526, 0])
  const starter = light(car, 0xffdfa3, 0, 2.278, 0.553, 0)
  return (u, t, ignition) => {
    const crank = ignition * (0.878 + 0.122 * cos(t * 72))
    lamps.color.setRGB(0.22 + 3 * crank, 0.197 + 2.644 * crank, 0.179 + 2.124 * crank)
    starter.intensity = 2.61 * crank
    engine.position.y = 0.838 + 0.015 * sin(t * 93) * crank
    lid.rotation.z = 1.179 + 0.014 * sin(t * 49) * crank - 0.052 * u
  }
}
function gear(p, r, n) {
  const part = node(p)
  drum(part, iron, 0, 0.006, 0, r, 0.032)
  drum(part, steel, 0, 0.017, 0, r * 0.783, 0.037)
  drum(part, iron, 0, 0.039, 0, r * 0.39, 0.019)
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n
    slab(part, steel, r * cos(a), 0.008, r * sin(a), 0.024, 0.029, 0.013).rotation.y = -a
  }
  return part
}
function piston(p) {
  const part = node(p)
  drum(part, steel, 0, 0.037, 0, 0.049, 0.071)
  for (let i = 0; i < 3; i++) hoop(part, iron, 0, 0.067 - 0.008 * i, 0, 0.049, 0.002, 'y')
  slab(part, iron, 0.062, 0.032, 0, 0.131, 0.021, 0.022)
  hoop(part, steel, 0.144, 0.034, 0, 0.029, 0.011, 'y')
  return part
}
function plug(p) {
  const part = node(p)
  drum(part, cream, 0, 0.026, 0, 0.018, 0.052)
  form(part, new T.CylinderGeometry(0.026, 0.026, 0.019, 6), steel, 0, 0.049, 0)
  for (let i = 0; i < 8; i++) hoop(part, steel, 0, 0.05 + 0.004 * i, 0, 0.014, 0.002, 'y')
  drum(part, steel, 0, 0.064, 0, 0.012, 0.05)
  return part
}
export function teardown(p) {
  const parts = range(39, (i) => {
    if (i % 13 > 8) return plug(p)
    return i % 4 === 0 ? piston(p) : gear(p, 0.044 + 0.012 * (i % 3), 13 + (i % 6))
  })
  return (u, ease) =>
    parts.forEach((part, i) => {
      const travel = ease(u, 0.181 + i * 0.0037, 0.254 + i * 0.0037) - ease(u, 0.405 + i * 0.0033, 0.47 + i * 0.0033)
      const x = -0.68 + 0.154 * (i % 13)
      const y = 0.962 + 0.015 * cos(i)
      const z = 1.237 + 0.174 * Math.floor(i / 13)
      part.position.set(0.13 + (x - 0.13) * travel, y + 1.156 * sin(travel * PI), -0.722 + (z + 0.722) * travel)
      part.rotation.x = 2 * PI * travel
      part.rotation.y = travel * (i * 0.811)
      part.visible = travel > 0.001
    })
}
