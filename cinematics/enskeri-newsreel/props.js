// The newsreel's own props: drums with a skull on them, a gas mask, a wine glass, a telephone, a bather and a fish.
import * as T from 'three'
import { face } from '../arkivet-lib/crew.js'
import { group, box, cyl, round, bar, piece, steel, white, dark, red } from '../arkivet-lib/model.js'

const up = new T.Vector3(0, -1, 0)
// Turns an actor's arm so that the hand is at a point given in the body's own metres, and makes it as long as that takes.
export function reach(arm, x, y, z) {
  const d = new T.Vector3(x, y, z).sub(arm.position),
    l = d.length()
  arm.quaternion.setFromUnitVectors(up, d.normalize())
  arm.scale.y = l / 0.6
}
function painted(w, h, paint) {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h })
  paint(canvas.getContext('2d'))
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshStandardMaterial({ map, roughness: 0.9, side: T.DoubleSide })
}
let skull, smile
const skullPaint = () =>
  (skull ??= painted(256, 256, c => {
    c.fillStyle = '#f4ecd2'
    c.fillRect(0, 0, 256, 256)
    c.strokeStyle = '#14110f'
    c.lineWidth = 9
    c.strokeRect(9, 9, 238, 238)
    c.lineWidth = 19
    c.lineCap = 'round'
    for (const s of [-1, 1]) {
      c.beginPath()
      c.moveTo(128 - s * 84, 158)
      c.lineTo(128 + s * 84, 220)
      c.stroke()
    }
    c.fillStyle = '#14110f'
    c.beginPath()
    c.ellipse(128, 102, 66, 62, 0, 0, 7)
    c.fill()
    c.fillRect(92, 135, 72, 48)
    c.fillStyle = '#f4ecd2'
    for (const s of [-1, 1]) {
      c.beginPath()
      c.ellipse(128 + s * 27, 103, 18, 21, 0, 0, 7)
      c.fill()
    }
    c.beginPath()
    c.moveTo(128, 124)
    c.lineTo(117, 143)
    c.lineTo(139, 143)
    c.fill()
    for (let i = -1; i <= 1; i++) c.fillRect(125 + i * 18, 157, 6, 26)
  }))
const smilePaint = () =>
  (smile ??= painted(256, 256, c => {
    c.fillStyle = '#ffffff'
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#f7c625'
    c.beginPath()
    c.arc(128, 128, 104, 0, 7)
    c.fill()
    c.strokeStyle = c.fillStyle = '#14110f'
    c.lineWidth = 10
    c.stroke()
    for (const s of [-1, 1]) {
      c.beginPath()
      c.ellipse(128 + s * 36, 100, 12, 20, 0, 0, 7)
      c.fill()
    }
    c.lineWidth = 13
    c.beginPath()
    c.arc(128, 128, 64, 0.35, Math.PI - 0.35)
    c.stroke()
  }))
// a label bent round a drum
const bent = new T.CylinderGeometry(0.302, 0.302, 0.46, 12, 1, true, -0.76, 1.52)
export const label = (g, y = 0.46, happy = false) => {
  const m = new T.Mesh(bent, happy ? smilePaint() : skullPaint())
  m.position.y = y
  g.add(m)
  return m
}
export function drum(parent, x = 0, y = 0, z = 0) {
  const g = group(parent, x, y, z)
  cyl(g, 0x9c4929, 0, 0.435, 0, 0.295, 0.865)
  for (const h of [0.02, 0.16, 0.76, 0.865]) cyl(g, 0x483e38, 0, h, 0, 0.308, 0.026)
  cyl(g, steel, 0.17, 0.884, 0, 0.04, 0.019)
  label(g)
  return g
}
// the skulls on a whole row of drums (arkivet-lib/actors.js drums), as one mesh
export function skulls(parent, points) {
  const m = new T.InstancedMesh(bent, skullPaint(), points.length),
    at = new T.Matrix4()
  points.forEach((p, i) => m.setMatrixAt(i, at.makeTranslation(...p)))
  m.computeBoundingSphere()
  parent.add(m)
  return m
}
export function mask(parent, k = 1) {
  const g = group(parent)
  g.scale.setScalar(k)
  round(g, 0x303535, 0, 0, 0, 0.27, 0.25, 0.16)
  for (const s of [-1, 1]) {
    round(g, 0xb9c2c6, s * 0.062, 0.045, 0.058, 0.112, 0.1, 0.055)
    round(g, 0x141d2a, s * 0.062, 0.045, 0.07, 0.088, 0.08, 0.05)
    round(g, 0xe2ffff, s * 0.062 - 0.014, 0.06, 0.094, 0.018)
  }
  bar(g, dark, [0, -0.025, 0.05], [0, -0.065, 0.14], 0.058)
  bar(g, 0x9a9774, [0, -0.065, 0.14], [0, -0.09, 0.19], 0.068)
  for (let j = -2; j <= 2; j++) box(g, dark, j * 0.018, -0.09, 0.195, 0.009, 0.082 - Math.abs(j) * 0.012, 0.008).rotation.x = 0.46
  return g
}
const bowl = new T.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58),
  clear = new T.MeshStandardMaterial({ color: 0xdfe9ea, transparent: true, opacity: 0.4, roughness: 0.1, side: T.DoubleSide })
// its foot at the group's origin; fill(0..1) pours
export function glass(parent, x, y, z) {
  const g = group(parent, x, y, z),
    cup = new T.Mesh(bowl, clear),
    wine = new T.Mesh(bowl, new T.MeshStandardMaterial({ color: 0x6d1020, roughness: 0.35 }))
  cyl(g, white, 0, 0.004, 0, 0.034, 0.007)
  cyl(g, white, 0, 0.045, 0, 0.005, 0.085)
  cup.scale.set(0.042, 0.062, 0.042)
  cup.position.y = 0.143
  wine.position.y = 0.14
  g.add(cup, wine)
  return { g, fill: k => (wine.scale.set(0.039, 0.057 * k + 0.0001, 0.039), (wine.position.y = 0.085 + 0.055 * k)) }
}
export function telephone(parent, x, y, z) {
  const g = group(parent, x, y, z),
    set = group(g, 0, 0.14, -0.02)
  box(g, 0x1c1d22, 0, 0.045, 0, 0.25, 0.09, 0.21)
  cyl(g, steel, 0, 0.093, 0.03, 0.079, 0.012)
  for (let i = 0; i < 10; i++) cyl(g, 0x101116, 0.06 * Math.cos(0.58 * i), 0.1, 0.03 + 0.06 * Math.sin(0.58 * i), 0.012, 0.008)
  bar(set, 0x1c1d22, [-0.13, 0, 0], [0.13, 0, 0], 0.024)
  for (const s of [-1, 1]) cyl(set, 0x1c1d22, s * 0.13, -0.015, 0, 0.044, 0.075)
  return { g, set }
}
// A minister in the sauna: a bench height of 0.45 under him, a towel, and the tie still on.
const SKIN = [0xf0c6a4, 0xe0b08a, 0xf3d2b8]
export function bather(parent, x, y, z, i, glasses) {
  const g = group(parent, x, y, z),
    skin = SKIN[i % 3],
    head = group(g, 0, 0.72),
    wide = 1 + 0.16 * ((i * 2) % 3)
  head.add(face(i % 3, false))
  // (a felt hat against the heat)
  if (i % 2) {
    cyl(head, 0xc9c1ab, 0, 0.27, 0, 0.13, 0.12)
    cyl(head, 0xc9c1ab, 0, 0.215, 0, 0.175, 0.02)
  }
  if (glasses) round(head, white, 0, 0.05, 0.115, 0.17, 0.07, 0.06)
  round(g, skin, 0, 0.58, 0, 0.48 * wide, 0.28, 0.31)
  round(g, skin, 0, 0.33, 0.025, 0.46 * wide, 0.52, 0.36 * wide)
  // towel and knees
  round(g, 0xf4f1e6, 0, 0.09, 0.08, 0.55 * wide, 0.27, 0.5)
  box(g, 0xf4f1e6, 0, 0.06, 0.3, 0.45 * wide, 0.2, 0.3)
  for (const s of [-1, 1]) {
    bar(g, skin, [s * 0.12, 0.05, 0.4], [s * 0.13, -0.4, 0.47], 0.066)
    round(g, skin, s * 0.13, -0.41, 0.54, 0.13, 0.09, 0.26)
  }
  const tie = [red, 0x2a4478, 0x35603b, 0x5a3a6a][i % 4],
    out = 0.176 * wide
  box(g, tie, 0, 0.625, 0.135, 0.066, 0.06, 0.05)
  box(g, tie, 0, 0.47, out + 0.022, 0.06, 0.3, 0.02).rotation.x = -0.1
  box(g, tie, 0, 0.29, out + 0.036, 0.082, 0.11, 0.02)
  const arms = [-1, 1].map(s => {
    const arm = group(g, s * 0.22 * wide, 0.6)
    round(arm, skin, 0, 0, 0, 0.16)
    cyl(arm, skin, 0, -0.27, 0, 0.06, 0.54)
    round(arm, skin, 0, -0.587, 0, 0.13, 0.16, 0.13)
    return arm
  })
  return { g, head, arms }
}
// Swims towards +x. Its mask sits on a group of its own at the snout, so it can come from elsewhere.
const cone = new T.ConeGeometry(0.5, 1, 4)
export function fish(parent, k = 1, tint = 0xe58a3a) {
  const g = group(parent),
    tail = group(g, -0.44, 0),
    fins = [-1, 1].map(s => group(g, 0.02, -0.06, s * 0.11)),
    gear = group(g, 0.36, 0.015)
  g.scale.setScalar(k)
  round(g, tint, 0, 0, 0, 1, 0.56, 0.3)
  round(g, 0xf4e7c4, 0.02, -0.08, 0, 0.86, 0.38, 0.27)
  round(g, tint, 0.3, 0.02, 0, 0.42, 0.42, 0.29)
  for (const x of [-0.2, 0.05]) round(g, 0xfaf4e4, x, 0.02, 0, 0.07, 0.5, 0.305)
  piece(tail, cone, tint, -0.12, 0, 0, 0.5, 0.36, 0.06).rotation.z = -Math.PI / 2
  piece(g, cone, tint, -0.05, 0.3, 0, 0.46, 0.24, 0.05)
  fins.forEach((f, i) => (round(f, tint, -0.08, -0.05, 0, 0.24, 0.13, 0.03), (f.rotation.y = i ? -0.7 : 0.7)))
  for (const s of [-1, 1]) {
    round(g, 0xffffff, 0.33, 0.1, s * 0.115, 0.15, 0.15, 0.09)
    round(g, 0x0c0d10, 0.35, 0.1, s * 0.152, 0.075, 0.085, 0.04)
  }
  round(g, 0x8a3b28, 0.485, -0.04, 0, 0.06, 0.07, 0.11)
  const face_ = mask(gear, 1.75)
  face_.rotation.y = Math.PI / 2
  face_.position.set(0.05, 0.02, 0)
  const strap = piece(gear, new T.TorusGeometry(0.2, 0.014, 5, 24), dark, -0.09, 0, 0, 1, 1.05, 1)
  strap.rotation.y = Math.PI / 2
  return {
    g,
    gear,
    swim(t) {
      tail.rotation.y = 0.5 * Math.sin(t * 9)
      fins.forEach((f, i) => (f.rotation.x = (i ? 1 : -1) * (0.3 + 0.3 * Math.sin(t * 7))))
    },
  }
}
