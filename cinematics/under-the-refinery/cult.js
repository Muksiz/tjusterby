// Cast and POV props for the film Under raffinaderiet: folded cult robes (with hi-vis vest & brass buckles),
// faceless 1966 committee silhouettes, pen-offering sleeve, player POV hand, and Bensa's ringed ginger tail.
// Robe geometry adapted locally from src/assets/people/robe.js; tail coat colours from src/assets/oil/cat.js.
import * as T from 'three'
import { random } from '../arkivet-lib/print.js'

const { sin, cos, PI, hypot, min, max, sqrt, exp } = Math
const TAU = PI * 2
const clamp = (x, a = 0, b = 1) => max(a, min(b, x))
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const mix = (a, b, k) => a + (b - a) * k

// Build a smooth parametric surface with vertex colours (sRGB -> linear).
function buildSheet(nu, nv, at, paint) {
  const pos = [],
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

const clothMat = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.86,
  metalness: 0.06,
  side: T.DoubleSide,
})
const voidMat = new T.MeshBasicMaterial({ color: 0x010102, side: T.DoubleSide })
const brassMat = new T.MeshStandardMaterial({ color: 0xc89e48, roughness: 0.26, metalness: 0.88 })
const sashMat = new T.MeshStandardMaterial({ color: 0x161c19, roughness: 0.82, metalness: 0.08 })
const hiVisMat = new T.MeshStandardMaterial({
  color: 0xd8f028,
  emissive: 0x2a3304,
  emissiveIntensity: 0.65,
  roughness: 0.58,
  metalness: 0.05,
  side: T.DoubleSide,
})
const reflectMat = new T.MeshStandardMaterial({
  color: 0xe6eef6,
  emissive: 0x3b4856,
  emissiveIntensity: 0.6,
  roughness: 0.24,
  metalness: 0.55,
  side: T.DoubleSide,
})
const goldMat = new T.MeshStandardMaterial({ color: 0xd9ae52, roughness: 0.24, metalness: 0.9 })
const dropMat = new T.MeshStandardMaterial({
  color: 0x5eff7a,
  emissive: 0x3ae85c,
  emissiveIntensity: 1.65,
  roughness: 0.2,
  metalness: 0.15,
})

function addBrassBuckle(parent, y, z, scale = 1) {
  const g = new T.Group()
  g.position.set(0, y, z)
  g.scale.setScalar(scale)
  // Rectangular brass frame + centre bar + pin
  const w = 0.078,
    h = 0.056,
    t = 0.011,
    d = 0.012
  for (const sy of [-1, 1]) {
    const bar = new T.Mesh(new T.BoxGeometry(w, t, d), brassMat)
    bar.position.y = (sy * (h - t)) / 2
    g.add(bar)
  }
  for (const sx of [-1, 1]) {
    const side = new T.Mesh(new T.BoxGeometry(t, h, d), brassMat)
    side.position.x = (sx * (w - t)) / 2
    g.add(side)
  }
  const mid = new T.Mesh(new T.BoxGeometry(t * 0.7, h - t, d * 0.75), brassMat)
  mid.position.x = -0.004
  g.add(mid)
  const pin = new T.Mesh(new T.BoxGeometry(w * 0.48, t * 0.5, d * 0.6), brassMat)
  pin.position.set(0.012, 0, 0.003)
  g.add(pin)
  parent.add(g)
  return g
}

function addHiVisVest(parent) {
  // Sleeveless safety vest fitted over the upper robe (y = 0.88..1.45), with silver reflective bands.
  const vest = new T.Group()
  const vestGeo = buildSheet(
    44,
    14,
    (u, v) => {
      const y = mix(0.88, 1.44, v)
      const a = u * TAU - PI
      const r = wideAt(y) * 1.11 + 0.014
      const deep = mix(0.88, 0.72, smooth(0.9, 1.4, y))
      // Cut out a V-neck at the upper front (u near 0.5)
      const frontDist = Math.abs(u - 0.5)
      const yCut = v > 0.72 && frontDist < 0.09 ? mix(y, 1.24, (1 - frontDist / 0.09) * ((v - 0.72) / 0.28)) : y
      return [sin(a) * r * (1 + 0.14 * smooth(1.1, 1.38, y)), yCut, cos(a) * r * deep]
    },
    () => [216, 240, 40],
  )
  vest.add(new T.Mesh(vestGeo, hiVisMat))
  // Two horizontal silver reflective bands round the torso
  for (const yBand of [1.0, 1.17]) {
    const bandGeo = buildSheet(
      44,
      2,
      (u, v) => {
        const y = yBand + (v - 0.5) * 0.052
        const a = u * TAU - PI
        const r = wideAt(y) * 1.125 + 0.019
        const deep = mix(0.88, 0.72, smooth(0.9, 1.4, y))
        return [sin(a) * r * (1 + 0.14 * smooth(1.1, 1.38, y)), y, cos(a) * r * deep]
      },
      () => [232, 240, 248],
    )
    vest.add(new T.Mesh(bandGeo, reflectMat))
  }
  // Two vertical reflective shoulder straps sitting flush on the vest
  for (const s of [-1, 1]) {
    const strap = new T.Mesh(new T.BoxGeometry(0.044, 0.22, 0.26), reflectMat)
    strap.position.set(s * 0.135, 1.29, 0.01)
    vest.add(strap)
  }
  // Dark centre zipper strip
  const zip = new T.Mesh(new T.BoxGeometry(0.012, 0.42, 0.018), sashMat)
  zip.position.set(0, 1.09, 0.228)
  vest.add(zip)
  parent.add(vest)
  return vest
}

// Returns a THREE.Group (feet at y=0, looking along +z, 1.85 m tall) with .userData.hood for head turns.
export function robeMesh({ leader = false, hiVis = false, buckle = true, sitting = false, empty = false } = {}) {
  const root = new T.Group()
  const cloth = leader ? [18, 44, 30] : [30, 32, 36]
  const hem = leader ? [204, 158, 68] : [30, 88, 56]
  const void_ = [2, 2, 3]

  // Body robe with vertical folds
  const bodyGeo = buildSheet(
    48,
    24,
    (u, v) => {
      const y = v * 1.52
      const a = u * TAU - PI
      const fall = 1 - smooth(0.7, 1.4, y)
      const fold = 1 + fall * (0.075 * cos(a * 11 + sin(y * 2.1) * 0.5) + 0.045 * cos(a * 7 + 1.3))
      const r = wideAt(y) * fold
      const deep = mix(0.86, 0.66, smooth(0.9, 1.4, y))
      const seatZ = sitting ? smooth(0.45, 0.82, y) * (1 - smooth(0.85, 1.15, y)) * 0.18 : 0
      return [
        sin(a) * r * (1 + 0.22 * smooth(1.1, 1.36, y) * (1 - smooth(1.42, 1.52, y))),
        y,
        cos(a) * r * deep + seatZ,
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
  const hoodGeo = buildSheet(
    48,
    22,
    (u, v) => {
      const a = u * TAU - PI
      const th = v * PI * 0.985
      const y0 = 0.155
      const up = cos(PI - th)
      const R = sin(th)
      const open = exp(-((a / 0.62) ** 4)) * exp(-(((up + 0.1) / 0.62) ** 4))
      const rx = 0.168 * R * (1 + 0.24 * max(0, -up))
      const rz = (cos(a) > 0 ? 0.215 : 0.19) * R
      const k = 1 - open * 0.62
      return [
        sin(a) * rx * mix(1, 0.84, open),
        y0 + up * (up > 0 ? 0.235 : 0.2) + (up > 0 ? 0.03 * R * max(0, cos(a)) : 0),
        cos(a) * rz * k + 0.02,
      ]
    },
    (u, v) => {
      const a = u * TAU - PI
      const up = cos(PI - v * PI * 0.985)
      const open = exp(-((a / 0.62) ** 4)) * exp(-(((up + 0.1) / 0.62) ** 4))
      return open > 0.3 ? void_ : open > 0.1 ? hem : cloth
    },
  )
  hoodGroup.add(new T.Mesh(hoodGeo, clothMat))
  // Pitch-black recessed inner shadow so the empty hood stays completely faceless under any light
  const voidDisk = new T.Mesh(new T.CircleGeometry(0.115, 20), voidMat)
  voidDisk.position.set(0, 0.14, 0.095)
  hoodGroup.add(voidDisk)
  root.add(hoodGroup)

  // Wide drooping bell sleeves
  const sleevesGroup = new T.Group()
  for (const e of [-1, 1]) {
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
      16,
      12,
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

  // Waist sash & brass buckles (collar + waist)
  if (buckle && !hiVis) {
    const sash = new T.Mesh(new T.CylinderGeometry(0.258, 0.264, 0.052, 28), sashMat)
    sash.scale.set(1.03, 1, 0.8)
    sash.position.y = 1.04
    root.add(sash)
    addBrassBuckle(root, 1.04, 0.214, 1.05)
    addBrassBuckle(root, 1.44, 0.145, 0.62)
  }

  // Optional hi-vis reflective vest worn over the robe (Beat 1)
  if (hiVis) addHiVisVest(root)

  // Leader regalia: gold chain, glowing green oil-drop pendant, fuel-nozzle sceptre
  if (leader) {
    const chainPts = []
    for (let i = 0; i <= 24; i++) {
      const t = (i / 24 - 0.5) * 2
      chainPts.push(new T.Vector3(t * 0.17, 1.42 - (1 - t * t) * 0.24, 0.17 + (1 - t * t) * 0.048))
    }
    const chainGeo = new T.TubeGeometry(new T.CatmullRomCurve3(chainPts), 28, 0.009, 8, false)
    root.add(new T.Mesh(chainGeo, goldMat))

    const dropGeo = buildSheet(
      14,
      12,
      (u, v) => {
        const a = u * TAU
        const r = 0.052 * sqrt(max(0, sin(v * PI))) * mix(1, 0.45, v)
        return [sin(a) * r, 1.13 + v * 0.13, 0.24 + cos(a) * r * 0.45]
      },
      () => [90, 255, 120],
    )
    root.add(new T.Mesh(dropGeo, dropMat))

    // Fuel-nozzle sceptre
    const sceptre = new T.Group()
    const woodMat = new T.MeshStandardMaterial({ color: 0x604830, roughness: 0.65, metalness: 0.1 })
    const redNozMat = new T.MeshStandardMaterial({ color: 0xc82820, roughness: 0.35, metalness: 0.45 })
    const chromeMat = new T.MeshStandardMaterial({ color: 0xd6dadc, roughness: 0.18, metalness: 0.92 })
    const staff = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 1.7, 10), woodMat)
    staff.position.set(0.36, 0.87, 0.3)
    sceptre.add(staff)
    const body = new T.Mesh(new T.BoxGeometry(0.058, 0.09, 0.18), redNozMat)
    body.position.set(0.36, 1.74, 0.34)
    body.rotation.x = -0.3
    sceptre.add(body)
    const spout = new T.Mesh(new T.CylinderGeometry(0.013, 0.015, 0.24, 10), chromeMat)
    spout.position.set(0.36, 1.74, 0.51)
    spout.rotation.x = PI / 2 + 0.32
    sceptre.add(spout)
    const guard = new T.Mesh(new T.BoxGeometry(0.022, 0.05, 0.12), chromeMat)
    guard.position.set(0.36, 1.65, 0.36)
    sceptre.add(guard)
    root.add(sceptre)
  }

  root.userData.hood = hoodGroup
  root.userData.sleeves = sleevesGroup
  return root
}

// 1966 staff committee member: overcoat + brimmed fedora hat, seen from behind/side (NO face!).
export function committeeMember(i = 0) {
  const g = new T.Group()
  const coats = [0x2a2d33, 0x3b352c, 0x262e36, 0x352c28, 0x2f332e]
  const coatMat = new T.MeshStandardMaterial({ color: coats[i % coats.length], roughness: 0.88, metalness: 0.04 })
  const hatMat = new T.MeshStandardMaterial({ color: 0x1c1c20, roughness: 0.82, metalness: 0.05 })
  const ribbonMat = new T.MeshStandardMaterial({ color: 0x0d0e11, roughness: 0.7 })
  const shoeMat = new T.MeshStandardMaterial({ color: 0x141312, roughness: 0.55 })
  const shadowHeadMat = new T.MeshStandardMaterial({ color: 0x161413, roughness: 0.95 })

  // Legs & shoes
  for (const s of [-1, 1]) {
    const leg = new T.Mesh(new T.CylinderGeometry(0.072, 0.062, 0.62, 10), shoeMat)
    leg.position.set(s * 0.1, 0.31, 0)
    g.add(leg)
    const shoe = new T.Mesh(new T.BoxGeometry(0.11, 0.08, 0.24), shoeMat)
    shoe.position.set(s * 0.1, 0.04, 0.03)
    g.add(shoe)
  }
  // Long wool overcoat
  const coat = new T.Mesh(new T.CylinderGeometry(0.19, 0.27, 1.02, 16), coatMat)
  coat.scale.set(1.18, 1, 0.78)
  coat.position.y = 0.95
  g.add(coat)
  // Broad shoulders & upturned collar
  const shoulders = new T.Mesh(new T.SphereGeometry(0.24, 14, 10), coatMat)
  shoulders.scale.set(1.15, 0.52, 0.75)
  shoulders.position.y = 1.41
  g.add(shoulders)
  const collar = new T.Mesh(new T.CylinderGeometry(0.135, 0.15, 0.09, 14), coatMat)
  collar.position.y = 1.49
  g.add(collar)

  // Shadowed faceless head + brimmed 1966 hat
  const head = new T.Group()
  head.position.set(0, 1.56, 0)
  const skull = new T.Mesh(new T.SphereGeometry(0.105, 14, 12), shadowHeadMat)
  skull.scale.set(0.92, 1.08, 0.96)
  skull.position.y = 0.05
  head.add(skull)
  const brim = new T.Mesh(new T.CylinderGeometry(0.195, 0.205, 0.016, 20), hatMat)
  brim.scale.set(0.95, 1, 1.12)
  brim.position.y = 0.115
  brim.rotation.x = 0.08
  head.add(brim)
  const crown = new T.Mesh(new T.CylinderGeometry(0.108, 0.128, 0.115, 16), hatMat)
  crown.scale.set(0.94, 1, 1.08)
  crown.position.y = 0.175
  crown.rotation.x = 0.06
  head.add(crown)
  const hatBand = new T.Mesh(new T.CylinderGeometry(0.127, 0.129, 0.024, 16), ribbonMat)
  hatBand.scale.set(0.94, 1, 1.08)
  hatBand.position.y = 0.135
  head.add(hatBand)
  g.add(head)

  // Arms
  const arms = []
  for (const s of [-1, 1]) {
    const arm = new T.Group()
    arm.position.set(s * 0.24, 1.38, 0)
    const sleeve = new T.Mesh(new T.CylinderGeometry(0.062, 0.054, 0.56, 10), coatMat)
    sleeve.position.y = -0.26
    arm.add(sleeve)
    const glove = new T.Mesh(new T.SphereGeometry(0.046, 10, 8), shoeMat)
    glove.position.y = -0.56
    arm.add(glove)
    arm.rotation.z = s * 0.08
    g.add(arm)
    arms.push(arm)
  }

  // Carry a steel thermos or folder
  if (i === 0 || i === 3) {
    const thermos = new T.Group()
    const steelM = new T.MeshStandardMaterial({ color: 0xb8c2cc, roughness: 0.28, metalness: 0.85 })
    const capM = new T.MeshStandardMaterial({ color: 0xb83624, roughness: 0.4, metalness: 0.2 })
    thermos.add(new T.Mesh(new T.CylinderGeometry(0.048, 0.048, 0.29, 14), steelM))
    const cap = new T.Mesh(new T.CylinderGeometry(0.046, 0.049, 0.065, 14), capM)
    cap.position.y = 0.165
    thermos.add(cap)
    thermos.position.set(0, -0.58, 0.06)
    thermos.rotation.x = 0.35
    arms[1].add(thermos)
    arms[1].rotation.x = -0.45
  } else if (i === 1 || i === 5) {
    const folder = new T.Mesh(
      new T.BoxGeometry(0.032, 0.29, 0.22),
      new T.MeshStandardMaterial({ color: 0x9b7c4e, roughness: 0.8 }),
    )
    folder.position.set(0.04, -0.52, 0.06)
    arms[0].add(folder)
    arms[0].rotation.x = -0.35
  }

  g.userData.head = head
  g.userData.arms = arms
  return g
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
  pen.add(nib)
  return pen
}

// Dark robe sleeve extending from right/center holding out a gleaming fountain pen (Beat 7).
export function sleeveWithPen() {
  const g = new T.Group()
  const sleeveGeo = buildSheet(
    20,
    14,
    (u, v) => {
      const a = u * TAU
      const x = mix(0.65, 0.0, v)
      const r = mix(0.09, 0.135, v) * (1 + 0.06 * cos(a * 5 + v * 3))
      const droop = sin(a) < 0 ? 1 + 0.55 * v : 1
      return [x, sin(a) * r * droop, cos(a) * r]
    },
    (_u, v) => (v > 0.9 ? [30, 88, 56] : [30, 32, 36]),
  )
  g.add(new T.Mesh(sleeveGeo, clothMat))
  // Dark interior of the empty sleeve cuff
  const darkCuff = new T.Mesh(new T.CircleGeometry(0.11, 16), voidMat)
  darkCuff.rotation.y = -PI / 2
  darkCuff.position.set(0.03, -0.02, 0)
  g.add(darkCuff)
  // Fountain pen held out from the sleeve mouth
  const pen = fountainPen()
  pen.position.set(-0.07, -0.015, 0.01)
  pen.rotation.set(0.05, 0.25, -0.14)
  g.add(pen)
  g.userData.pen = pen
  return g
}

// Articulated POV right hand holding a fountain pen to write in the red book (Beat 8).
export function playerHand() {
  const g = new T.Group()
  const skinMat = new T.MeshStandardMaterial({ color: 0xd9a786, roughness: 0.68, metalness: 0.02 })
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
  pen.position.set(0.015, 0.046, 0.022)
  pen.rotation.set(0.14, 0.12, 0.72)
  g.add(pen)
  g.userData.pen = pen
  return g
}

// Bensa's curved furry ginger-and-cinnamon ringed tabby tail (matching src/assets/oil/cat.js).
export function bensaTail() {
  const g = new T.Group()
  const RED = [214, 134, 62],
    STRIPE = [140, 72, 28],
    CREAM = [240, 214, 176]
  const pts = [
    new T.Vector3(-0.32, 0.0, 0.0),
    new T.Vector3(-0.2, 0.04, 0.02),
    new T.Vector3(-0.06, 0.09, 0.03),
    new T.Vector3(0.08, 0.13, 0.01),
    new T.Vector3(0.2, 0.11, -0.02),
    new T.Vector3(0.28, 0.05, -0.03),
    new T.Vector3(0.34, 0.01, -0.02),
  ]
  const curve = new T.CatmullRomCurve3(pts)
  const tailGeo = buildSheet(
    18,
    40,
    (u, v) => {
      const a = u * TAU
      const p = curve.getPoint(v)
      const t = curve.getTangent(v).normalize()
      const up = new T.Vector3(0, 1, 0)
      const s = new T.Vector3().crossVectors(t, up).normalize()
      const w = new T.Vector3().crossVectors(s, t).normalize()
      const taper = 1 - smooth(0.75, 1.0, v) * 0.68
      const r = (0.027 + 0.008 * sin(v * PI)) * taper
      return [
        p.x + (s.x * cos(a) + w.x * sin(a)) * r,
        p.y + (s.y * cos(a) + w.y * sin(a)) * r,
        p.z + (s.z * cos(a) + w.z * sin(a)) * r,
      ]
    },
    (u, v) => {
      const band = clamp((sin(v * 36) - 0.15) * 3.2)
      const under = clamp(-sin(u * TAU) * 0.5 - 0.1)
      const base = [mix(RED[0], CREAM[0], under), mix(RED[1], CREAM[1], under), mix(RED[2], CREAM[2], under)]
      const k = v > 0.88 ? 1 : band * 0.92
      return [mix(base[0], STRIPE[0], k), mix(base[1], STRIPE[1], k), mix(base[2], STRIPE[2], k)]
    },
  )
  const furMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0.02 })
  g.add(new T.Mesh(tailGeo, furMat))

  // Soft fine silhouette fur tufts combed along the ringed tail
  const rnd = random(708)
  const tuftGeo = new T.ConeGeometry(0.0042, 0.022, 4)
  const tuftMat = new T.MeshStandardMaterial({ roughness: 0.94, metalness: 0.0 })
  const count = 220
  const tufts = new T.InstancedMesh(tuftGeo, tuftMat, count)
  const dummy = new T.Object3D(),
    col = new T.Color()
  for (let i = 0; i < count; i++) {
    const v = 0.04 + rnd() * 0.93
    const a = rnd() * TAU
    const p = curve.getPoint(v)
    const taper = 1 - smooth(0.75, 1.0, v) * 0.65
    const r = (0.024 + 0.006 * sin(v * PI)) * taper
    dummy.position.set(p.x, p.y + sin(a) * r, p.z + cos(a) * r)
    dummy.rotation.set(a * 0.35, (rnd() - 0.5) * 0.3, -1.15 + (rnd() - 0.5) * 0.25)
    const sc = (0.65 + rnd() * 0.45) * taper
    dummy.scale.set(sc, sc, sc)
    dummy.updateMatrix()
    tufts.setMatrixAt(i, dummy.matrix)
    const isBand = v > 0.88 || sin(v * 36) > 0.2
    const rgb = isBand ? STRIPE : RED
    col.setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, T.SRGBColorSpace)
    tufts.setColorAt(i, col)
  }
  g.add(tufts)
  return g
}
