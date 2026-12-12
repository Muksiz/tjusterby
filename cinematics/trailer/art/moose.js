// A bull moose, 2 m at the hump, facing +z. Same construction as the cow: lofted sections, jointed legs.
import { curve, paint } from './cow.js'
import { T, PI, tau, sin, cos, node, form, oval, finish, surface, mix, black } from './workshop.js'

// Tail to neck: [z, centre height, half width, above, below]
const trunk = curve([
  [-1.22, 1.5, 0.02, 0.03, 0.03],
  [-1.17, 1.48, 0.16, 0.17, 0.2],
  [-0.98, 1.46, 0.26, 0.25, 0.32],
  [-0.65, 1.46, 0.3, 0.29, 0.33],
  [-0.2, 1.47, 0.34, 0.33, 0.38],
  [0.25, 1.49, 0.35, 0.43, 0.45],
  [0.6, 1.54, 0.3, 0.47, 0.46],
  [0.9, 1.62, 0.22, 0.36, 0.38],
  [1.15, 1.74, 0.165, 0.25, 0.28],
  [1.38, 1.86, 0.14, 0.19, 0.2],
  [1.5, 1.91, 0.1, 0.13, 0.14],
])
// Poll to muzzle: long, with a swollen overhanging nose.
const skull = curve([
  [-0.1, 0.03, 0.03, 0.04],
  [-0.06, 0.1, 0.09, 0.12],
  [0.04, 0.122, 0.1, 0.15],
  [0.16, 0.115, 0.09, 0.15],
  [0.3, 0.085, 0.075, 0.115],
  [0.44, 0.078, 0.085, 0.09],
  [0.57, 0.098, 0.105, 0.095],
  [0.67, 0.105, 0.085, 0.115],
  [0.74, 0.085, 0.05, 0.1],
  [0.77, 0.02, 0.01, 0.03],
])
const loft = (rows, flat, n = 110) =>
  surface(n, n, (u, v) => {
    const [z, ...r] = rows(v),
      [y, w, up, low] = flat ? [0, ...r] : r
    const c = cos(tau * u),
      s = sin(tau * u)
    return [w * Math.sign(s) * Math.abs(s) ** 0.86, y + (c > 0 ? up * c ** 0.85 : -low * Math.abs(c) ** 0.9), z]
  })
const brown = new T.Color(0x2a1d15),
  grey = new T.Color(0x6a5b4c),
  hide = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: T.DoubleSide })

export function moose(p) {
  const root = node(p)
  const shag = (c, x, y, z) => {
    c.copy(brown).multiplyScalar(1 + 0.2 * sin(y * 47 + z * 9) * sin(x * 31 + z * 23))
    c.lerp(grey, 0.35 * T.MathUtils.smoothstep(y, 1.75, 2))
  }
  form(root, paint(loft(trunk), shag), hide)
  const pale = finish(0x75685a, 0.95),
    coat = finish(0x2a1d15, 0.95),
    horn = finish(0x7c6547, 0.75, 0, { side: T.DoubleSide })
  pale.side = T.DoubleSide
  for (const s of [-1, 1]) {
    for (const path of [
      [[0.17, 1.4, 0.62, 0.15], [0.17, 0.98, 0.64, 0.1], [0.165, 0.62, 0.66, 0.062], [0.16, 0.3, 0.64, 0.043], [0.16, 0.07, 0.67, 0.05]],
      [[0.19, 1.45, -0.8, 0.22], [0.2, 1.08, -0.74, 0.15], [0.18, 0.72, -0.99, 0.068], [0.17, 0.34, -0.95, 0.045], [0.17, 0.07, -0.92, 0.052]],
    ]) {
      const line = new T.CatmullRomCurve3(path.map(([x, y, z]) => new T.Vector3(s * x, y, z)))
      const leg = surface(20, 40, (u, v) => {
        const at = line.getPoint(v),
          i = Math.min(3, Math.floor(v * 4)),
          r = mix(path[i][3], path[i + 1][3], T.MathUtils.smoothstep(v * 4 - i, 0, 1))
        return [at.x - r * 0.78 * sin(tau * u), at.y, at.z + r * cos(tau * u)]
      })
      paint(leg, (c, _x, y) => c.copy(grey).lerp(brown, T.MathUtils.smoothstep(y, 0.7, 1.1)))
      form(root, leg, hide)
      const foot = path[4]
      for (const t of [-1, 1]) oval(root, black, s * foot[0] + t * 0.03, 0.045, foot[2] + 0.04, 0.034, 0.05, 0.085)
    }
  }
  oval(root, coat, 0, 1.5, -1.2, 0.045, 0.1, 0.04)
  const head = node(root, 0, 1.98, 1.46)
  form(
    head,
    paint(loft(skull, true, 90), (c, x, y, z) => {
      shag(c, x, y, z)
      c.lerp(grey, 0.7 * T.MathUtils.smoothstep(z, 0.5, 0.72))
    }),
    hide,
  )
  // the bell under the throat
  const bell = oval(head, coat, 0, -0.27, 0.06, 0.04, 0.17, 0.06)
  const lids = []
  const ears = []
  for (const s of [-1, 1]) {
    const eye = node(head, s * 0.112, 0.035, 0.15)
    eye.rotation.y = s * 1.15
    oval(eye, finish(0x0b0807, 0.12), 0, 0, 0, 0.026, 0.022, 0.014)
    lids.push(oval(eye, coat, 0, 0.017, 0.002, 0.034, 0.014, 0.018))
    oval(head, black, s * 0.062, 0.005, 0.725, 0.024, 0.034, 0.02).rotation.y = s * 0.6
    const ear = node(head, s * 0.1, 0.06, -0.06)
    const leaf = surface(14, 16, (u, v) => {
      const a = u * 2 - 1,
        w = 0.058 * sin(PI * Math.min(1, v * 0.9 + 0.1)) ** 0.7
      return [s * 0.16 * v, 0.17 * v + a * w * 0.7, -0.03 * (1 - a * a) - a * w * 0.5]
    })
    form(ear, leaf, pale)
    ears.push(ear)
    // A palm with six points along its outer edge.
    const palm = surface(90, 14, (u, v) => {
      const a = -0.5 + 2.25 * u
      const point = Math.max(0, sin(u * PI * 12)) ** 1.6
      const far = 0.56 + 0.06 * sin(u * PI) + 0.17 * point * (0.6 + 0.4 * sin(u * PI))
      const r = mix(0.08, far, v)
      return [
        s * (0.34 + r * cos(a) * 0.95),
        0.18 + r * sin(a) * 0.62 + 0.16 * v * v,
        -0.02 - 0.24 * u * v + 0.1 * (v - 0.5) ** 2,
      ]
    })
    form(head, palm, horn)
    const beam = new T.CatmullRomCurve3([new T.Vector3(s * 0.07, 0.07, 0), new T.Vector3(s * 0.22, 0.12, 0), new T.Vector3(s * 0.42, 0.21, -0.05)])
    form(head, new T.TubeGeometry(beam, 16, 0.034, 10), horn)
  }
  head.rotation.x = 0.62
  return {
    root,
    look(t, yaw) {
      head.rotation.set(0.62 + 0.012 * sin(t * 1.1), yaw, 0, 'YXZ')
      bell.rotation.x = 0.06 * sin(t * 1.3)
      const blink = Math.max(0, sin(t * 1.4 + 1)) ** 60
      lids.forEach((l) => (l.position.y = 0.017 - 0.016 * blink))
      ears[0].rotation.y = 0.4 * Math.max(0, sin(t * 1.7)) ** 20
    },
  }
}
