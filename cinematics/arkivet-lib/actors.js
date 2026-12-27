// Archive cast and recurring props. Joint angles are set from shot time, including on seeks.
import * as T from 'three'
import { face } from './crew.js'
import { group, box, cyl, round, bar, piece, steel, white, dark, blue, red, yellow } from './model.js'
import { sign } from './fabrication.js'

export function actor(parent, x, z, i = 0, mode = 'plant', yaw = 0) {
  const g = group(parent, x, 0, z),
    head = group(g, 0, 1.4),
    office = mode === 'office',
    coat = office ? [dark, 0x6a4839, 0x353943][i % 3] : blue
  if (mode === 'kneeling') g.position.y = -.35
  g.rotation.y = yaw
  head.add(face(i % 3, office ? false : [yellow, white, red][i % 3]))
  if (mode === 'mask') {
    round(head, 0x303535, 0, 0.115, 0.115, 0.26, 0.23, 0.15)
    for (const s of [-1, 1]) {
      round(head, steel, s * 0.061, 0.16, 0.173, 0.108, 0.095, 0.052)
      round(head, 0x141d2a, s * 0.061, 0.16, 0.184, 0.087, 0.08, 0.05)
    }
    bar(head, dark, [0, 0.09, 0.16], [0, 0.05, 0.255], 0.058)
    bar(head, 0x787653, [0, 0.05, 0.255], [0, 0.025, 0.303], 0.066)
  }
  round(g, coat, 0, 1.27, 0, 0.53, 0.27, 0.325)
  cyl(g, coat, 0, 1.06, 0, 0.22, 0.52).scale.z = 0.33
  if (office) {
    box(g, white, 0, 1.24, 0.167, 0.15, 0.25, 0.025)
    box(g, red, 0, 1.18, 0.19, 0.047, 0.34, 0.024)
  } else {
    for (const y of [0.89, 1.065]) cyl(g, yellow, 0, y, 0, 0.225, 0.053).scale.z = 0.34
    box(g, white, 0.112, 1.25, 0.148, 0.085, 0.044, 0.023)
  }
  const arms = [],
    legs = []
  for (const s of [-1, 1]) {
    const leg = group(g, s * 0.115, 0.83),
      arm = group(g, s * 0.248, 1.29)
    legs.push(leg)
    arms.push(arm)
    if (mode === 'kneeling') {
      // The shins rest on the ground, with the boots folded back behind the knees.
      bar(leg, coat, [0, 0, 0], [0, -.38, .11], .1)
      round(leg, coat, 0, -.38, .11, .206)
      bar(leg, coat, [0, -.38, .11], [0, -.38, -.28], .098)
      box(leg, 0x181b24, 0, -.375, -.35, .19, .2, .26)
    } else {
      cyl(leg, coat, 0, -0.36, 0, 0.099, 0.78)
      box(leg, 0x181b24, 0, -0.75, 0.033, 0.2, 0.16, 0.313)
    }
    round(arm, coat, 0, 0, 0, 0.172)
    cyl(arm, coat, 0, -0.271, 0, 0.088, 0.54)
    if (!office) cyl(arm, yellow, 0, -0.43, 0, 0.091, 0.045)
    round(arm, office ? 0xe0a375 : 0xd29132, 0, -0.587, 0.016, 0.155, 0.19, 0.17)
    arm.rotation.z = s * 0.11
  }
  return {
    g,
    head,
    arms,
    walk(t) {
      legs[0].rotation.x = Math.sin(t) * 0.43
      legs[1].rotation.x = -legs[0].rotation.x
      arms[0].rotation.x = legs[1].rotation.x
      arms[1].rotation.x = legs[0].rotation.x
    },
  }
}
export function cup(g, x, y, z, open = false) {
  const mug = group(g, x, y, z)
  if (open) {
    const wall = new T.Mesh(new T.CylinderGeometry(.043, .043, .108, 40, 1, true),
      new T.MeshStandardMaterial({ color: white, side: T.DoubleSide }))
    wall.position.y = .054
    mug.add(wall)
    piece(mug, new T.TorusGeometry(.041, .003, 8, 40).rotateX(Math.PI / 2), blue, 0, .108, 0, 1, 1, 1)
  } else {
    cyl(mug, white, 0, 0.054, 0, 0.043, 0.108)
    cyl(mug, blue, 0, 0.102, 0, 0.044, 0.007)
    cyl(mug, 0x36231a, 0, 0.109, 0, 0.039, 0.002)
  }
  piece(mug, new T.TorusGeometry(0.031, 0.007, 8, 24), white, 0.045, 0.054, 0, 1, 1, 1)
  sign(mug, 'NÄSTE', 0, 0.055, 0.044, 0.059, 0.02, 0, null, '#194380')
  return mug
}
// Keep a whole cargo in one instance buffer. Remove rows in reverse loading order.
export function drums(g, x, y, z, n, cols, spacing = 0.68) {
  const pile = group(g, x, y, z)
  for (let i = 0; i < n; i++) {
    const a = (i % cols) * spacing,
      b = Math.floor(i / cols) * spacing
    cyl(pile, i % 10 === 2 ? 0x783c26 : 0x9c4929, a, 0.435, b, 0.295, 0.865)
    for (const h of [0.02, 0.29, 0.58, 0.865]) cyl(pile, 0x483e38, a, h, b, 0.306, 0.025)
    cyl(pile, 0xb98a42, a, 0.694, b, 0.298, 0.135)
    cyl(pile, steel, a + 0.172, 0.884, b, 0.04, 0.019)
  }
  return {
    pile,
    count(k) {
      const mesh = pile.children[0]
      mesh.count = Math.round(k) * (mesh.instanceMatrix.count / n)
    },
  }
}
