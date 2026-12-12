import {
  PI,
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
  drum,
  rod,
  tube,
  light,
  lit,
  finish,
  hoop,
  range,
  surfaceMat,
} from './workshop.js'

function bench(p, x, z) {
  const seat = node(p, x, 1.416, z)
  const plush = surfaceMat(0x935235, 'linen', 2, 0.95, 0.001)
  slab(seat, black, -0.247, 0.228, 0, 0.066, 0.542, 0.38)
  slab(seat, plush, -0.084, 0.492, 0, 0.557, 0.139, 0.545, 0.057)
  const back = node(seat, -0.312, 0.586, 0)
  back.rotation.z = 0.136
  slab(back, plush, 0, 0.34, 0, 0.127, 0.724, 0.577, 0.058)
  slab(back, cream, 0, 0.644, 0, 0.142, 0.159, 0.466, 0.044)
  slab(back, iron, -0.071, 0.294, 0, 0.062, 0.589, 0.532, 0.031)
  tube(back, steel, 0.016, [0, 0.611, -0.208], [0, 0.761, -0.193], [0, 0.761, 0.193], [0, 0.611, 0.208])
  for (const z of [-0.284, 0.284]) slab(seat, iron, -0.053, 0.734, z, 0.423, 0.059, 0.048, 0.022)
}

function driversSeat(bus) {
  bench(bus, 3.126, -0.687)
  const dash = node(bus, 3.861, 1.738, -0.686)
  slab(dash, iron, 0.082, 0.021, 0, 0.54, 0.717, 0.854, 0.078)
  slab(dash, black, -0.061, 0.406, 0, 0.291, 0.187, 0.736, 0.061)
  const column = node(dash, -0.196, 0.181, 0)
  column.rotation.z = 0.571
  drum(column, iron, 0, 0.197, 0, 0.047, 0.438)
  const wheel = node(column, 0, 0.411, 0)
  hoop(wheel, black, 0, 0, 0, 0.251, 0.024, 'y')
  drum(wheel, iron, 0, 0, 0, 0.077, 0.066)
  for (let i = 0; i < 3; i++) {
    const a = (i * PI * 2) / 3
    rod(wheel, black, 0.023, [0, 0, 0], [0.25 * sin(a), 0, 0.25 * cos(a)])
  }
  for (const s of [-1, 1]) {
    const dial = node(dash, -0.233, 0.438, s * 0.158)
    drum(dial, steel, 0, 0, 0, 0.107, 0.041, 'x')
    drum(dial, black, -0.024, 0, 0, 0.095, 0.013, 'x')
    rod(dial, red, 0.006, [-0.031, 0, 0], [-0.031, 0.066, 0.048])
  }
  for (let i = 0; i < 6; i++)
    slab(dash, lit(i === 1 ? 0x70ca9c : 0xff9744), -0.206, 0.423, 0.294 + i * 0.04, 0.03, 0.049, 0.025)
  const mirror = node(bus, 4.157, 3.11, 1.14)
  tube(mirror, iron, 0.027, [0, 0, 0], [0.263, 0.113, 0.111], [0.321, 0.103, 0.371], [0.24, -0.151, 0.411])
  slab(mirror, black, 0.237, -0.226, 0.414, 0.079, 0.297, 0.19, 0.037)
  slab(mirror, steel, 0.194, -0.226, 0.414, 0.011, 0.259, 0.162)
}

function ceiling(bus) {
  const stripe = finish(0xb77227, 0.32, 0.49)
  for (const s of [-1, 1]) {
    slab(bus, cream, -1.052, 3.12, s * 0.884, 10.22, 0.216, 0.507, 0.064)
    slab(bus, lit(0xffc882, 1.6), -0.979, 3.067, s * 0.573, 10.32, 0.081, 0.083)
    rod(bus, stripe, 0.021, [-5.864, 2.994, 0.351 * s], [2.931, 2.994, 0.351 * s])
  }
  for (let i = 0; i < 10; i++) {
    const x = -5.813 + 0.856 * i
    for (const s of [-1, 1]) {
      if (i % 3 === 0) drum(bus, stripe, x, 2.173, 0.356 * s, 0.023, 1.69)
      else {
        slab(bus, 0x423520, x, 2.873, 0.35 * s, 0.043, 0.249, 0.022)
        hoop(bus, 0xdbbc80, x, 2.692, 0.35 * s, 0.082, 0.013, 'x')
      }
    }
    bench(bus, x, -0.671)
    bench(bus, x, 0.733)
  }
  for (const x of [-4, 0, 2.379]) light(bus, 0xffac56, 3.81, x, 2.93, 0)
}

export function countryBus(bus) {
  const trim = finish(0x731a13, 0.298, 0.36)
  // The near wall breaks for the stairwell. Leave the driver's controls visible from the curb.
  slab(bus, trim, -1.751, 0.913, 0, 8.981, 0.977, 2.392, 0.119)
  slab(bus, trim, 3.472, 0.922, -0.433, 1.677, 1.068, 1.411, 0.068)
  slab(bus, cream, -1, 3.347, 0, 10.69, 0.258, 2.5, 0.119)
  slab(bus, cream, -1, 1.44, -1.136, 10.527, 0.129, 0.114)
  slab(bus, cream, -1.712, 1.466, 1.191, 8.81, 0.076, 0.085)
  slab(bus, steel, -1.712, 1.314, 1.191, 8.81, 0.031, 0.056)
  slab(bus, iron, -1.712, 0.541, 1.203, 8.81, 0.141, 0.032)
  slab(bus, iron, -1, 1.424, -0.154, 10.462, 0.061, 1.37)
  slab(bus, cream, -6.217, 2.019, 0, 0.19, 2.743, 2.26)
  slab(bus, trim, 4.195, 0.961, 0, 0.216, 1.119, 2.419, 0.066)
  slab(bus, glass, 4.241, 2.361, 0, 0.051, 1.712, 2.251)
  for (let i = 0; i < 8; i++) {
    const x = -6.166 + i * 1.097
    for (const s of [-1, 1]) {
      slab(bus, iron, x, 2.36, s * 1.19, 0.079, 1.779, 0.109)
      slab(bus, glass, x + 0.554, 2.36, s * 1.19, 1.021, 1.719, 0.041)
      slab(bus, iron, x + 0.552, 2.863, s * 1.19, 1.063, 0.041, 0.067)
    }
    slab(bus, lit(0xffb560, 2), x, 3.214, 0, 0.861, 0.059, 0.322)
  }
  for (const x of [2.623, 4.139]) slab(bus, cream, x, 2.33, 1.158, 0.187, 1.926, 0.12)
  for (const x of [-4.06, 1.941]) {
    drum(bus, black, x, 0.52, 1.127, 0.524, 0.271, 'z')
    drum(bus, steel, x, 0.52, 1.284, 0.318, 0.041, 'z')
    drum(bus, iron, x, 0.52, 1.318, 0.227, 0.091, 'z')
    for (let j = 0; j < 10; j++)
      drum(bus, steel, x + 0.181 * cos(j * 0.628), 0.52 + 0.181 * sin(j * 0.628), 1.376, 0.019, 0.032, 'z')
  }
  slab(bus, iron, 3.423, 0.411, 0.944, 1.427, 0.161, 0.839)
  for (let j = 0; j < 5; j++) {
    const z = 1.279 - j * 0.171,
      y = 0.481 + j * 0.219
    slab(bus, black, 3.42, y, z, 1.437, 0.211, 0.187)
    slab(bus, steel, 3.42, y + 0.088, z + 0.079, 1.413, 0.059, 0.084)
    slab(bus, lit(0xffb244, 0.92), 3.42, y + 0.087, z + 0.123, 1.306, 0.016, 0.005)
  }
  for (const x of [2.818, 4.039]) {
    tube(bus, 0xf2bc49, 0.026, [x, 0.884, 1.136], [x, 1.664, 1.136], [x, 2.192, 0.463], [x, 3.241, 0.463])
  }
  ceiling(bus)
  driversSeat(bus)
  light(bus, 0xff9a34, 4.69, 3.33, 2.693, 0.36)
  const doors = range(2, (i) => {
    const panel = node(bus, 3.42 + (2 * i - 1) * 0.349, 1.83, 1.49)
    for (const s of [-1, 1]) slab(panel, iron, s * 0.313, 0, 0, 0.064, 2.72, 0.071)
    for (const y of [-1.312, 0.131, 1.314]) slab(panel, iron, 0, y, 0, 0.667, 0.107, 0.071)
    slab(panel, finish(0x35312d, 0.36, 0.25), 0, -0.619, 0.003, 0.608, 1.356, 0.051)
    slab(panel, glass, 0, 0.726, 0.002, 0.593, 1.034, 0.03)
    return panel
  })
  return (a) =>
    doors.forEach((d, i) => {
      d.position.x = 3.42 + (2 * i - 1) * (0.342 + 0.668 * a)
      d.position.z = 1.361 + 0.137 * Math.sin((a * PI) / 2)
    })
}
