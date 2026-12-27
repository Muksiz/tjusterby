// Archive cast and recurring props. Joint angles are set from shot time, including on seeks.
import * as T from 'three'
import { face } from './crew.js'
import { group, box, cyl, round, bar, piece, steel, white, dark, blue, red, yellow } from './model.js'
import { panel, sign } from './fabrication.js'

export function actor(parent, x, z, i = 0, mode = 'plant', yaw = 0) {
  const g = group(parent, x, 0, z),
    head = group(g, 0, 1.4),
    office = mode === 'office',
    coat = office ? [dark, 0x6a4839, 0x353943][i % 3] : blue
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
    cyl(leg, coat, 0, -0.36, 0, 0.099, 0.78)
    box(leg, 0x181b24, 0, -0.75, 0.033, 0.2, 0.16, 0.313)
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
export function cup(g, x, y, z) {
  const mug = group(g, x, y, z)
  cyl(mug, white, 0, 0.054, 0, 0.043, 0.108)
  cyl(mug, blue, 0, 0.102, 0, 0.044, 0.007)
  cyl(mug, 0x36231a, 0, 0.109, 0, 0.039, 0.002)
  piece(mug, new T.TorusGeometry(0.031, 0.007, 8, 24), white, 0.045, 0.054, 0, 1, 1, 1)
  sign(mug, 'NÄSTE', 0, 0.055, 0.044, 0.059, 0.02, 0, null, '#194380')
  return mug
}
export function truck(parent, x, z, label) {
  const g = group(parent, x, 0, z)
  box(g, dark, 0, 0.7, 0, 8, 0.35, 2.1)
  box(g, white, 2.83, 1.65, 0, 2.26, 2, 2.36)
  box(g, 0x263346, 2.87, 2.23, 0, 2.23, 0.7, 2.4)
  box(g, steel, 3.98, 1.37, 0, 0.05, 0.61, 1.65)
  for (const s of [-1, 1]) {
    for (const a of [-3.24, -2.16, 2.81]) {
      bar(g, 0x18181e, [a, 0.53, s * 0.76], [a, 0.53, s * 1.22], 0.525)
      bar(g, steel, [a, 0.53, s * 1.22], [a, 0.53, s * 1.25], 0.28)
    }
    box(g, yellow, 4, 1, s * 0.92, 0.1, 0.25, 0.38)
    box(g, blue, 2.8, 1.46, s * 1.19, 2.2, 0.21, 0.03)
  }
  if (label) {
    bar(g, white, [-3.67, 1.97, 0], [1.15, 1.97, 0], 1.041)
    for (const a of [-3.6, -2, 0, 1]) bar(g, steel, [a, 1.97, 0], [a + 0.08, 1.97, 0], 1.053)
    sign(g, label, -1.23, 1.99, 1.07, 3, 0.65)
  } else box(g, steel, -1.2, 0.94, 0, 5.5, 0.15, 2.45)
  return g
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
export function ledger(g, lines, number) {
  box(g, 0x593224, 0, -0.11, 0, 3, 0.2, 2)
  box(g, 0xa21810, 0, 0.014, 0, 0.766, 0.043, 0.46)
  box(g, 0xe2c993, 0, 0.053, 0, 0.684, 0.044, 0.397)
  box(g, 0xa28761, 0, 0.076, 0, 0.01, 0.004, 0.398)
  ;[-1, 1].forEach(s =>
    panel(
      g,
      s * 0.17,
      0.077,
      0,
      0.328,
      0.39,
      c => {
        c.fillStyle = '#ffedbc'
        c.fillRect(0, 0, 1024, 640)
        c.fillStyle = '#867859'
        c.font = 'bold 34px serif'
        c.fillText(s < 0 ? 'N Ä S T E' : 'P R O T O K O L L', 105, 63)
        for (let j = 0; j < 12; j++) c.fillRect(77, 114 + j * 43, 874, 1)
        c.fillStyle = '#b87359'
        c.fillRect(161, 20, 2, 599)
        if (s < 0) for (let j = 0; j < 10; j++) for (let k = 0; k < 8 - (j % 3); k++) c.fillRect(188 + k * 89, 98 + j * 43, 54, 4)
      },
      0,
      -Math.PI / 2,
    ),
  )
  const ink = lines.map((l, i) =>
    panel(
      g,
      0.176,
      0.078,
      -0.07 + i * 0.054,
      0.286,
      0.037,
      c => {
        c.fillStyle = ['#203777', '#203831', '#222441', '#4b3a2c', '#26305c'][number - 4] ?? '#222441'
        c.font = (number === 5 ? '500' : '700') + ' 458px Handfont, cursive'
        c.save()
        c.transform(1, 0.01 * (number - 5), -0.012 * (number - 4), 1, 0, 0)
        const w = c.measureText(l).width
        c.scale(Math.min(0.26, 910 / w), 1)
        c.fillText(l, 54 * Math.max(1 / 0.26, w / 910), 431)
        c.restore()
        if (l.includes('BEHÖVS')) for (const y of [509, 574]) c.fillRect(607, y, 365, 22)
      },
      0,
      -Math.PI / 2,
    ),
  )
  for (const entry of ink) {
    entry.renderOrder = 1
    entry.material.depthWrite = false
  }
  bar(g, dark, [0.393, 0.009, -0.15], [0.454, 0.009, 0.05], 0.008)
  return p => {
    ink.at(-1).visible = p > 0.45
    // Keep the edge of the binding in frame after pushing in on the entry.
    return [0.131, 0.728 - 0.071 * Math.min(1, p * 2), 0.079]
  }
}
