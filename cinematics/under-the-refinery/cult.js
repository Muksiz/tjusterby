// Robes adapted from src/assets/people/robe.js and the gloved hand that signs the book in main.js.
import * as T from 'three'
import { group, round } from '../arkivet-lib/model.js'
import { finish, slab, tube, hoop, drum, oval, surfaceMat } from '../trailer/art/workshop.js'

const { sin, cos, PI, hypot, min, max } = Math
const TAU = PI * 2
const clamp = (x, a = 0, b = 1) => max(a, min(b, x))
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const mix = (a, b, k) => a + (b - a) * k

// Build a smooth parametric surface with vertex colours (sRGB -> linear).
function buildSheet(nu, nv, at, paint) {
  const uv = [], pos = [],
    nrm = [],
    col = [],
    idx = []
  const e = 1e-3,
    c = new T.Color()
  for (let j = 0; j <= nv; j++) {
    for (let i = 0; i <= nu; i++) {
      const u = i / nu,
        v = j / nv
      const p = at(u, v)
      const a = at(u + e, v),
        b = at(u - e, v)
      const d1 = at(u, min(1, v + e)),
        d0 = at(u, max(0, v - e))
      const tx = [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
      const ty = [d1[0] - d0[0], d1[1] - d0[1], d1[2] - d0[2]]
      let nx = ty[1] * tx[2] - ty[2] * tx[1],
        ny = ty[2] * tx[0] - ty[0] * tx[2],
        nz = ty[0] * tx[1] - ty[1] * tx[0]
      const l = hypot(nx, ny, nz)
      if (l < 1e-6) {
        nx = 0
        ny = 1
        nz = 0
      } else {
        nx /= l
        ny /= l
        nz /= l
      }
      uv.push(u, v)
      pos.push(p[0], p[1], p[2])
      nrm.push(nx, ny, nz)
      const rgb = paint(u, v)
      c.setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, T.SRGBColorSpace)
      col.push(c.r, c.g, c.b)
      if (i < nu && j < nv) {
        const q = j * (nu + 1) + i
        idx.push(q, q + nu + 1, q + 1, q + 1, q + nu + 1, q + nu + 2)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(nrm, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  g.setIndex(idx)
  return g
}

// Robe width profile at height y (m), adapted from src/assets/people/robe.js.
const WIDE = [
  [0, 0.43],
  [0.05, 0.42],
  [0.5, 0.33],
  [0.95, 0.255],
  [1.2, 0.245],
  [1.38, 0.235],
  [1.47, 0.17],
  [1.52, 0.125],
]
function wideAt(y) {
  for (let i = 1; i < WIDE.length; i++) {
    if (y <= WIDE[i][0]) {
      const [a, r] = WIDE[i - 1],
        [b, q] = WIDE[i]
      return mix(r, q, smooth(a, b, y))
    }
  }
  return 0.12
}

const clothMat = surfaceMat(0xffffff, 'linen', 1, .77, .001)
clothMat.setValues({
  vertexColors: true,
  roughness: 0.86,
  metalness: 0.06,
  side: T.DoubleSide,
})
const voidMat = new T.MeshBasicMaterial({ color: 0x010102, side: T.DoubleSide })
const goldMat = new T.MeshStandardMaterial({ color: 0xd9ae52, roughness: 0.24, metalness: 0.9 })

// Sweep back from the mouth of the cowl, over the brow to the nape.
// The lining returns into the opening. It stays black even at candle height.
function cowl(hood, leader, cloth, hem) {
  function surface(u, v) {
    const a = u * TAU, x = sin(a), y = cos(a)
    const th = .52 + v * (PI - .52)
    const pleat = sin(th) * (.009 * cos(a * 9 + v * 3) + .004 * cos(a * 16 - v * 8))
    const fold = pleat * smooth(0, .34, v)
    const point = Math.max(y, 0) ** 9
    const front = 1 - smooth(0, .42, v)
    const r = sin(th)
    return [
      x * (r * .191 + fold) * (1 - y * .135),
      .144 + y * (r * .216 + fold) + front * (.049 * point - .014),
      .022 + .215 * cos(th) + front * (.014 * y - .02 * x * x),
    ]
  }
  const geo = buildSheet(leader ? 128 : 64, leader ? 64 : 32, surface, (u, v) => {
    if (v < .048) return hem
    const k = .9 + .16 * cos(u * TAU * 9 + 3 * v)
    return cloth.map(c => c * k)
  })
  hood.add(new T.Mesh(geo, clothMat))
  const lining = buildSheet(72, 4, (u, v) => {
    const [x, y, z] = surface(u, 0)
    return [x * (1 - v), mix(y, .14, v), z - .095 * v]
  }, () => [0, 0, 0])
  hood.add(new T.Mesh(lining, voidMat))
  if (!leader) return
  const curve = v => new T.CatmullRomCurve3(Array.from({ length: 96 }, (_, i) => new T.Vector3(...surface(i / 96, v))), true)
  for (const v of [0, .037, .065]) hood.add(new T.Mesh(new T.TubeGeometry(curve(v), 144, v ? .0021 : .0037, 8, true), goldMat))
  const trim = curve(.019)
  for (let i = 0; i < 80; i++) {
    const at = trim.getPointAt(i / 80)
    round(hood, i % 4 ? 0x855322 : 0xffdb83, ...at, .0045, .0045, .0056)
  }
  // Brass cabochon at the peak.
  const [x, y, z] = surface(0, .043)
  slab(hood, goldMat, x, y, z, .023, .023, .007, .002).rotation.z = PI / 4
  oval(hood, 0x064536, x, y, z + .006, .006, .009, .004)
}

function vestments(root, leader, cloth, hem) {
  const fall = (u, v) => {
    const a = u * TAU
    const r = .127 + .205 * Math.sin(v * 1.52) + (.006 + .009 * v) * cos(13 * a + v * 3)
    return [sin(a) * r, 1.52 - .243 * v - .082 * cos(a) ** 4 * v, cos(a) * (.124 + .09 * v + .009 * cos(11 * a))]
  }
  const cape = buildSheet(leader ? 114 : 60, 25, fall, (_u, v) => v > .94 ? hem : cloth)
  root.add(new T.Mesh(cape, clothMat))
  if (!leader) return
  for (const side of [-1, 1]) {
    const path = [[.21 * side, 1.443, .05], [.18 * side, 1.385, .157], [.096 * side, 1.327, .22], [0, 1.267, .237]]
    tube(root, goldMat, .003, ...path)
    const line = new T.CatmullRomCurve3(path.map(q => new T.Vector3(...q)))
    for (let i = 0; i < 19; i++) round(root, i % 3 ? 0xad7731 : 0xffde90, ...line.getPointAt(i / 19), .013)
  }
  drum(root, goldMat, 0, 1.265, .237, .049, .016, 'z')
  drum(root, 0x09261e, 0, 1.265, .246, .041, .005, 'z')
  hoop(root, goldMat, 0, 1.265, .249, .033, .0023)
  oval(root, goldMat, 0, 1.258, .25, .014, .016, .006)
  tube(root, goldMat, .006, [0, 1.28, .25], [-.005, 1.266, .25], [0, 1.259, .25])
}

function nozzle(root) {
  const g = group(root, .36, 0, .3)
  const enamel = finish(0xab251a, .34, .3)
  const nickel = finish(0xd6dadc, .28, .7)
  drum(g, 0x553321, 0, .871, 0, .018, 1.74)
  for (const y of [.04, .09, 1.02, 1.28, 1.59, 1.66]) drum(g, goldMat, 0, y, 0, .025, .027)
  for (let i = 0; i < 14; i++) drum(g, 0x222326, 0, 1.32 + .018 * i, 0, .022, .016)
  slab(g, enamel, 0, 1.736, .04, .071, .095, .176, .026).rotation.x = -.3
  tube(g, nickel, .014, [0, 1.753, .12], [0, 1.79, .19], [0, 1.778, .223], [0, 1.732, .327])
  const opening = group(g, 0, 1.732, .327)
  opening.rotation.x = .415
  drum(opening, nickel, 0, 0, 0, .016, .014, 'z')
  drum(opening, voidMat, 0, 0, .0075, .011, .001, 'z')
  tube(g, nickel, .009, [0, 1.71, .105], [0, 1.627, .132], [0, 1.602, .108], [0, 1.626, 0])
  tube(g, 0x161924, .009, [0, 1.704, .073], [0, 1.673, .074], [0, 1.64, .034])
  drum(g, goldMat, 0, 1.734, .057, .018, .078, 'x')
}

// Returns a THREE.Group (feet at y=0, looking along +z, 1.85 m tall) with .userData.hood for head turns.
export function robeMesh({ leader = false, reaching = false, empty = false } = {}) {
  const root = new T.Group()
  const cloth = leader ? [21, 65, 50] : [30, 32, 36]
  const hem = leader ? [204, 158, 68] : [30, 88, 56]
  vestments(root, leader, cloth, hem)

  // Body robe with vertical folds
  const bodyGeo = buildSheet(
    leader ? 108 : 56,
    40,
    (u, v) => {
      const y = v * 1.52
      const a = u * TAU - PI
      const fall = 1 - .7 * smooth(0.7, 1.4, y)
      const fold = 1 + fall * (0.075 * cos(a * 11 + sin(y * 2.1) * 0.5) + 0.045 * cos(a * 7 + 1.3))
      const r = wideAt(y) * fold
      const deep = mix(0.86, 0.66, smooth(0.9, 1.4, y))
      return [
        sin(a) * r * (1 + 0.22 * smooth(1.1, 1.36, y) * (1 - smooth(1.42, 1.52, y))),
        y,
        cos(a) * r * deep,
      ]
    },
    (u, v) => {
      const front = Math.abs(u - 0.5) < 0.014 || v < 0.03
      return front ? hem : cloth
    },
  )
  root.add(new T.Mesh(bodyGeo, clothMat))

  // Hood in its own pivot group at neck height (y = 1.50) so hoods can turn eerily toward the camera
  const hoodGroup = new T.Group()
  hoodGroup.position.set(0, 1.5, 0)
  cowl(hoodGroup, leader, cloth, hem)
  root.add(hoodGroup)

  // Wide drooping bell sleeves
  const sleevesGroup = new T.Group()
  for (const e of [-1, 1]) {
    if (reaching && e < 0) continue
    const path = empty
      ? [
          [0.2, 1.37, 0],
          [0.29, 1.12, 0.08],
          [0.25, 0.94, 0.24],
          [0.14, 0.88, 0.4],
        ]
      : [
          [0.2, 1.37, 0],
          [0.285, 1.16, 0.05],
          [0.235, 1.03, 0.17],
          [0.045, 1.09, 0.275],
        ]
    const rad = [0.075, 0.092, 0.105, 0.118]
    const on = t => {
      const q = min(2.999, max(0, t * 3)),
        i = q | 0,
        f = q - i,
        s = f * f * (3 - 2 * f)
      return [0, 1, 2].map(k => mix(path[i][k], path[i + 1][k], mix(f, s, 0.5)))
    }
    const sleeveGeo = buildSheet(
      32,
      22,
      (u, v) => {
        const p = on(v),
          a = on(min(1, v + 0.02)),
          b = on(max(0, v - 0.02))
        let d = [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
        const l = hypot(d[0], d[1], d[2]) || 1
        d = [d[0] / l, d[1] / l, d[2] / l]
        const sx = hypot(d[2], d[0]) || 1
        const sv = [d[2] / sx, 0, -d[0] / sx]
        const w = [d[1] * sv[2] - d[2] * sv[1], d[2] * sv[0] - d[0] * sv[2], d[0] * sv[1] - d[1] * sv[0]]
        const q = min(2.999, v * 3)
        const r = mix(rad[q | 0], rad[(q | 0) + 1], q % 1) * (1 + 0.06 * cos(u * TAU * 5 + v * 4))
        const ang = -u * TAU * e
        const c = cos(ang) * r
        const h = sin(ang) * r * (1 + 0.5 * smooth(0.6, 1, v) * (sin(ang) < 0 ? 1 : 0))
        return [(p[0] + sv[0] * c + w[0] * h) * e, p[1] + sv[1] * c + w[1] * h, p[2] + sv[2] * c + w[2] * h]
      },
      (_u, v) => (v > 0.92 ? hem : cloth),
    )
    sleevesGroup.add(new T.Mesh(sleeveGeo, clothMat))
  }
  root.add(sleevesGroup)

  if (leader) nozzle(root)

  root.userData.hood = hoodGroup
  root.userData.sleeves = sleevesGroup
  return root
}

// Fountain pen prop (gleaming black lacquer + brass trim + gold nib).
export function fountainPen() {
  const pen = new T.Group()
  const lacquer = new T.MeshStandardMaterial({ color: 0x101116, roughness: 0.16, metalness: 0.35 })
  const barrel = new T.Mesh(new T.CylinderGeometry(0.0068, 0.0052, 0.115, 14), lacquer)
  barrel.rotation.z = PI / 2
  pen.add(barrel)
  const ring = new T.Mesh(new T.CylinderGeometry(0.0073, 0.0073, 0.011, 14), goldMat)
  ring.rotation.z = PI / 2
  ring.position.x = -0.02
  pen.add(ring)
  const clip = new T.Mesh(new T.BoxGeometry(0.048, 0.003, 0.004), goldMat)
  clip.position.set(0.022, 0.0085, 0)
  pen.add(clip)
  const grip = new T.Mesh(new T.CylinderGeometry(0.0045, 0.0064, 0.026, 12), lacquer)
  grip.rotation.z = PI / 2
  grip.position.x = -0.068
  pen.add(grip)
  const nib = new T.Mesh(new T.ConeGeometry(0.0046, 0.026, 8), goldMat)
  nib.rotation.z = PI / 2
  nib.position.x = -0.092
  nib.scale.set(.4, 1, 1.18)
  pen.add(nib)
  oval(pen, voidMat, -.087, .0015, 0, .0012)
  tube(pen, voidMat, .00022, [-.087, .0015, 0], [-.098, .00066, 0], [-.105, 0, 0])
  for (const x of [-.079, -.056, -.031, .053]) drum(pen, goldMat, x, 0, 0, x < -.07 ? .0051 : .00687, .0019, 'x')
  return pen
}

// The leader’s gloved right hand holding a fountain pen to write in the red book.
export function glovedHand() {
  const g = new T.Group()
  const skinMat = new T.MeshStandardMaterial({ color: 0x242126, roughness: 0.68, metalness: 0.02 })
  const cuffMat = new T.MeshStandardMaterial({ color: 0x262a32, roughness: 0.84, metalness: 0.05 })
  const shirtMat = new T.MeshStandardMaterial({ color: 0xe6dfd0, roughness: 0.78 })

  // Smooth tapered coat sleeve & shirt cuff
  const cuff = new T.Mesh(new T.CylinderGeometry(0.042, 0.052, 0.24, 18), cuffMat)
  cuff.rotation.z = PI / 2
  cuff.position.set(0.225, 0.024, 0.022)
  g.add(cuff)
  const shirt = new T.Mesh(new T.CylinderGeometry(0.036, 0.039, 0.036, 18), shirtMat)
  shirt.rotation.z = PI / 2
  shirt.position.set(0.102, 0.02, 0.018)
  g.add(shirt)

  // Rounded wrist tapering into sculpted ellipsoid palm
  const wrist = new T.Mesh(new T.CapsuleGeometry(0.024, 0.036, 8, 14), skinMat)
  wrist.rotation.z = PI / 2
  wrist.scale.set(0.75, 1.0, 1.15)
  wrist.position.set(0.078, 0.017, 0.016)
  g.add(wrist)

  const palm = new T.Mesh(new T.SphereGeometry(0.046, 18, 14), skinMat)
  palm.scale.set(1.08, 0.44, 0.88)
  palm.position.set(0.034, 0.015, 0.012)
  palm.rotation.set(0.14, 0.14, -0.18)
  g.add(palm)

  // Rounded thumb pad (thenar eminence) + two-segment opposable thumb pressing pen barrel
  const thumbPad = new T.Mesh(new T.SphereGeometry(0.022, 14, 10), skinMat)
  thumbPad.scale.set(1.15, 0.65, 0.92)
  thumbPad.position.set(0.02, 0.008, 0.036)
  g.add(thumbPad)

  const thumbBase = new T.Mesh(new T.CapsuleGeometry(0.0105, 0.028, 6, 12), skinMat)
  thumbBase.position.set(0.0, 0.012, 0.042)
  thumbBase.rotation.set(0.32, 0.35, 1.15)
  g.add(thumbBase)
  const thumbTip = new T.Mesh(new T.CapsuleGeometry(0.0088, 0.024, 6, 12), skinMat)
  thumbTip.position.set(-0.022, 0.014, 0.034)
  thumbTip.rotation.set(0.12, 0.65, 1.32)
  g.add(thumbTip)

  // Four articulated curved fingers (knuckle -> proximal phalanx -> curved fingertip)
  const fingerSpecs = [
    // index: arched cleanly over the pen grip
    { z: 0.022, y: 0.02, len1: 0.032, len2: 0.024, r: 0.0088, pitch1: 0.95, pitch2: 1.55 },
    // middle: supporting beneath the pen grip
    { z: 0.004, y: 0.015, len1: 0.034, len2: 0.024, r: 0.0086, pitch1: 1.05, pitch2: 1.65 },
    // ring: curled softly beneath
    { z: -0.014, y: 0.008, len1: 0.03, len2: 0.022, r: 0.008, pitch1: 1.18, pitch2: 1.85 },
    // pinky: tucked smoothly underneath
    { z: -0.03, y: 0.002, len1: 0.024, len2: 0.018, r: 0.0072, pitch1: 1.28, pitch2: 1.95 },
  ]
  for (const f of fingerSpecs) {
    const knuckle = new T.Mesh(new T.SphereGeometry(f.r * 1.12, 10, 8), skinMat)
    knuckle.position.set(-0.008, f.y, f.z)
    g.add(knuckle)
    const prox = new T.Mesh(new T.CapsuleGeometry(f.r, f.len1, 6, 10), skinMat)
    prox.position.set(-0.024, f.y - 0.004, f.z + 0.004)
    prox.rotation.set(0.18, 0.16, f.pitch1)
    g.add(prox)
    const dist = new T.Mesh(new T.CapsuleGeometry(f.r * 0.86, f.len2, 6, 10), skinMat)
    dist.position.set(-0.042, f.y - 0.016, f.z + 0.008)
    dist.rotation.set(0.14, 0.22, f.pitch2)
    g.add(dist)
  }

  const pen = fountainPen()
  pen.position.set(-.011, .036, .023)
  pen.rotation.set(0.14, .25, .6)
  g.add(pen)
  g.userData.pen = pen
  return g
}
