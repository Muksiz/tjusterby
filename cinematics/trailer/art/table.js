// Things laid out on the long table. Nobody sits at it.
import {
  T,
  node,
  slab,
  oval,
  drum,
  rod,
  tube,
  turn,
  form,
  light,
  lit,
  finish,
  surfaceMat,
  cream,
  red,
  black,
  brass,
  glass,
  steel,
  walnut,
  range,
  sin,
  cos,
  tau,
} from './workshop.js'

// An envelope with a working flap. Light comes out when it opens.
export function letter(p, glowColor = 0xffd08a) {
  const root = node(p)
  const paper = surfaceMat(0xe8d6b4, 'paper', 1, 0.9, 0.0008)
  const inner = surfaceMat(0xc79a6a, 'paper', 1, 0.9, 0.0008)
  inner.side = T.DoubleSide
  slab(root, paper, 0, 0.002, 0, 0.306, 0.004, 0.186, 0.0015)
  for (const s of [-1, 1]) rod(root, 0xa98a62, 0.0007, [s * 0.15, 0.0046, 0.09], [0, 0.0046, 0.004])
  const glow = slab(root, lit(glowColor, 0), 0, 0.0046, -0.086, 0.27, 0.001, 0.007)
  const flap = node(root, 0, 0.005, -0.092)
  const cut = new T.Shape()
  cut.moveTo(-0.151, 0)
  cut.lineTo(0.151, 0)
  cut.lineTo(0.012, 0.112)
  cut.quadraticCurveTo(0, 0.12, -0.012, 0.112)
  cut.lineTo(-0.151, 0)
  const sheet = form(flap, new T.ShapeGeometry(cut, 12), inner)
  sheet.rotation.x = Math.PI / 2
  const wax = drum(flap, red, 0, 0.003, 0.106, 0.021, 0.005)
  oval(flap, 0x7c1612, 0, 0.006, 0.106, 0.012, 0.002, 0.012)
  const lamp = light(root, glowColor, 0, 0, 0.06, -0.07)
  return {
    root,
    wax,
    open(k) {
      flap.rotation.x = -2.5 * k
      glow.material.color.set(glowColor).multiplyScalar(1.6 * k)
      lamp.intensity = 0.1 * k
    },
  }
}

export function supper(p) {
  const dish = node(p)
  turn(dish, cream, 0, 0, 0, [
    [0, 0],
    [0.112, 0.001],
    [0.182, 0.019],
    [0.195, 0.029],
    [0.19, 0.032],
    [0.122, 0.013],
    [0, 0.01],
  ])
  const shell = surfaceMat(0xe64219, 'shell', 1, 0.29, 0.001)
  for (let i = 0; i < 10; i++)
    oval(dish, shell, 0, 0.038, -0.135 + i * 0.021, 0.017 + i * 0.003, 0.018 + 0.002 * i, 0.022)
  const claws = [-1, 1].map((s) => {
    const claw = node(dish, 0.073 * s, 0.049, 0.084)
    claw.rotation.y = -s * 0.32
    oval(claw, shell, 0, 0, 0, 0.038, 0.024, 0.059)
    oval(claw, 0x972611, -s * 0.014, 0, 0.053, 0.012, 0.014, 0.036).rotation.y = -s * 0.24
    oval(claw, shell, s * 0.021, 0.005, 0.046, 0.017, 0.016, 0.047).rotation.y = -s * 0.36
    oval(dish, black, 0.019 * s, 0.067, 0.08, 0.008)
    for (let j = 0; j < 5; j++)
      tube(
        dish,
        shell,
        0.004,
        [0, 0.044, -0.066 + j * 0.021],
        [0.068 * s, 0.038, -0.078 + j * 0.021],
        [0.1 * s, 0.026, -0.09 + j * 0.021],
      )
    tube(dish, shell, 0.0017, [s * 0.019, 0.054, 0.084], [s * 0.036, 0.089, 0.129], [s * 0.1, 0.059, 0.188])
    oval(dish, 0xffdb37, s * 0.118, 0.05, -0.042, 0.029, 0.03, 0.021)
    return { claw, s }
  })
  return {
    dish,
    stir(t) {
      for (const { claw, s } of claws) claw.rotation.y = -s * (0.32 + 0.17 * sin(t * 3.1 + s))
    },
  }
}

export function glassware(p, x, z) {
  turn(p, glass, x, 0, z, [
    [0, 0],
    [0.043, 0.003],
    [0.005, 0.014],
    [0.004, 0.088],
    [0.038, 0.106],
    [0.049, 0.152],
    [0.04, 0.205],
  ])
  return turn(p, 0x560e20, x, 0, z, [
    [0, 0.098],
    [0.033, 0.107],
    [0.043, 0.13],
    [0, 0.131],
  ])
}
export function cutlery(p, x, z) {
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++)
      rod(p, steel, 0.0016, [x + 0.24 * s + 0.004 * j, 0.008, z - 0.07], [x + 0.24 * s + 0.004 * j, 0.008, z - 0.01])
    rod(p, steel, 0.005, [x + 0.246 * s, 0.007, z - 0.01], [x + 0.246 * s, 0.006, z + 0.15])
  }
}
export function candle(p, x, z, real = true) {
  const c = node(p, x, 0, z)
  drum(c, brass, 0, 0.014, 0, 0.046, 0.026)
  drum(c, cream, 0, 0.109, 0, 0.022, 0.17)
  rod(c, black, 0.0016, [0, 0.19, 0], [0.002, 0.206, 0])
  const flame = node(c, 0, 0.2, 0)
  oval(flame, lit(0xffbb56, 6), 0, 0.017, 0, 0.008, 0.023, 0.009)
  oval(flame, lit(0xfff2c8, 8), 0, 0.011, 0, 0.004, 0.011, 0.004)
  const glow = real ? light(flame, 0xffa251, 0.48, 0, 0.03, 0) : null
  return {
    root: c,
    burn(t, k = 1) {
      flame.visible = k > 0.01
      flame.scale.set(k, k * (1 + 0.13 * sin(t * 9 + x * 31)), k)
      flame.rotation.z = 0.08 * sin(t * 4 + x * 7)
      if (glow) glow.intensity = 0.48 * k * (1 + 0.1 * sin(t * 13 + z * 17))
    },
  }
}

// A tall-backed boardroom chair. It is always a little too large for the table.
export function throne(p, x, z, facing = 0) {
  const c = node(p, x, 0, z)
  c.rotation.y = facing
  const hide = surfaceMat(0xd8434a, 'leather', 2, 0.42, 0.002)
  slab(c, hide, 0, -0.2, 0, 0.56, 0.13, 0.52, 0.05)
  const back = node(c, 0, -0.16, -0.25)
  back.rotation.x = -0.08
  slab(back, walnut, 0, 0.46, -0.03, 0.66, 1.06, 0.06, 0.028)
  slab(back, hide, 0, 0.46, 0.015, 0.55, 0.94, 0.09, 0.042)
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 4; j++)
      oval(back, brass, (i - 1) * 0.15 + (j % 2) * 0.04 - 0.02, 0.14 + j * 0.21, 0.061, 0.009, 0.009, 0.005)
  for (const s of [-1, 1]) {
    oval(back, brass, 0.3 * s, 1.03, -0.02, 0.029)
    slab(c, walnut, 0.31 * s, 0.03, 0.02, 0.07, 0.05, 0.46, 0.02)
    rod(c, walnut, 0.02, [0.31 * s, -0.2, 0.2], [0.31 * s, 0.02, 0.2])
    for (const z1 of [-0.22, 0.22]) rod(c, walnut, 0.024, [0.23 * s, -0.24, z1], [0.25 * s, -0.71, z1 * 1.08])
  }
  return c
}

// The municipal stamp, with a brass collar and a turned handle.
export function stamp(p) {
  const s = node(p)
  drum(s, 0x8f1a1a, 0, 0.005, 0, 0.05, 0.01)
  drum(s, brass, 0, 0.019, 0, 0.056, 0.02)
  turn(s, surfaceMat(0x4b2417, 'oak', 1, 0.21, 0.0008), 0, 0.028, 0, [
    [0, 0],
    [0.05, 0.002],
    [0.046, 0.018],
    [0.02, 0.037],
    [0.016, 0.074],
    [0.03, 0.112],
    [0.033, 0.134],
    [0.021, 0.155],
    [0, 0.16],
  ])
  return s
}
// What the stamp leaves: a smile.
export function seal(p, color = 0xe8443a) {
  const mark = node(p)
  const ink = finish(color, 0.6, 0, { transparent: true, opacity: 0.9 })
  const arc = (r, a, b, w) =>
    tube(
      mark,
      ink,
      w,
      ...range(25, (i) => {
        const q = a + ((b - a) * i) / 24
        return [r * cos(q), 0, r * sin(q)]
      }),
    )
  arc(0.041, 0, tau, 0.0022)
  arc(0.025, 0.35, Math.PI - 0.35, 0.0024)
  for (const s of [-1, 1]) oval(mark, ink, s * 0.014, 0, -0.011, 0.0042, 0.001, 0.0062)
  return mark
}
