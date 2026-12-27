// The museum machinist's parts for table.js. Each assembly keeps its own instances so the camera
// can leave whole assemblies behind as it tracks the drop.
import * as T from 'three'
import { ball, blue, box, cream, cyl, dark, group, lathe, mesh, mustard, paint, pipe, plate, red, rod, route, sign, steel, white } from './kit.js'
import { ink } from './plan.js'
import { ramp } from './studio.js'

const { PI, cos, sin } = Math
const brass = paint(0xd99c46, { metal: 0.48, rough: 0.3 })
const nickel = paint(0xbcc6ca, { metal: 0.45, rough: 0.25 })
const enamel = paint(red, { coat: 0.7, rough: 0.25 })
const stud = new T.CylinderGeometry(1, 1, 1, 6)
const bar = new T.CylinderGeometry(1, 1, 1, 12)
function instances(g, geometry, material, count, place) {
  const part = new T.InstancedMesh(geometry, typeof material === 'number' ? paint(material) : material, count)
  const at = new T.Object3D()
  for (let i = 0; i < count; i++) {
    place(at, i)
    at.updateMatrix()
    part.setMatrixAt(i, at.matrix)
  }
  part.receiveShadow = true
  g.add(part)
}
function ring(g, mat, x, y, z, r, tube) {
  return mesh(g, new T.TorusGeometry(r, tube, 12, 72), mat, x, y, z)
}
function bolts(g, x, y, z, r, n, size) {
  instances(g, stud, nickel, n, (at, i) => {
    const a = i * 2 * PI / n
    at.position.set(x + r * cos(a), y, z + r * sin(a))
    at.scale.set(size, size, size)
    at.rotation.y = a
  })
}
function ladder(g, x, y, z, height, width) {
  for (const s of [-1, 1]) {
    const x0 = x + s * width / 2
    rod(g, mustard, [x0, y, z], [x0, y + height, z], 0.05)
    for (let k = 0.3; k < height; k += 1.8) rod(g, steel, [x0, y + k, z], [x0, y + k, z - 0.38], 0.045)
  }
  instances(g, bar, nickel, Math.floor(height / 0.36), (at, i) => {
    at.position.set(x, y + 0.23 + i * 0.36, z)
    at.rotation.z = PI / 2
    at.scale.set(0.038, width, 0.038)
  })
}
function rail(g, x, y, z, length, h) {
  const n = Math.ceil(length / 1.3)
  instances(g, bar, cream, n + 1, (at, i) => {
    at.position.set(x + i * length / n, y + h / 2, z)
    at.scale.set(0.034, h, 0.034)
  })
  for (const dy of [h / 2, h]) rod(g, cream, [x, y + dy, z], [x + length, y + dy, z], 0.035)
}
function valve(g, x, y, z, r) {
  const hub = group(g, x, y, z)
  hub.rotation.x = -0.36
  rod(hub, brass, [0, 0, -r * 1.6], [0, 0, 0], r * 0.2)
  ring(hub, enamel, 0, 0, 0, r, r * 0.13)
  for (let i = 0; i < 5; i++) {
    const a = i * 2 * PI / 5
    rod(hub, red, [0, 0, 0], [r * cos(a), r * sin(a), 0], r * 0.09)
  }
  cyl(hub, brass, 0, -r * 0.14, 0, r * 0.26, r * 0.28, r * 0.26, 6).rotation.x = PI / 2
}

// An ivory dial with a red sector and a pivoted needle, like the one on the tabletop boiler.
function gauge(g, x, y, z, r) {
  const face = group(g, x, y, z)
  rod(face, brass, [0, -r * 1.8, -0.13], [0, 0, -0.13], 0.09)
  cyl(face, dark, 0, -0.25, -0.16, r, 0.25).rotation.x = PI / 2
  ring(face, brass, 0, 0, 0.03, r, 0.068)
  plate(face, 2 * r, 2 * r, 384, (c, w) => {
    c.translate(w / 2, w / 2)
    c.fillStyle = '#fff2d6'
    c.beginPath()
    c.arc(0, 0, w / 2, 0, 2 * PI)
    c.fill()
    for (let i = 0; i <= 30; i++) {
      c.save()
      c.rotate((i - 15) * 0.15)
      c.fillStyle = i >= 25 ? '#bd3522' : '#312822'
      c.fillRect(-3, -166, 6, i % 5 ? 19 : 43)
      c.restore()
    }
  }, 0, 0, 0).material.transparent = true
  const needle = group(face, 0, 0, 0.04)
  box(needle, red, 0, -0.13, 0, 0.048, r * 0.99, 0.04)
  ball(face, brass, 0, 0, 0.08, 0.08)
  return needle
}

export function deck(s) {
  for (const side of [-1, 1]) {
    rail(s, -12.6, 3.14, side * 2.49, 18.4, 0.65)
    const edge = group(s, 5.8, 3.14, side * 2.49)
    edge.rotation.y = side * 0.2
    rail(edge, 0, 0, 0, 7.3, 0.65)
    for (const x of [-6.6, -3.2, 0.2, 2.8]) {
      box(s, steel, x, 3.1, side * 1.92, 0.2, 0.31, 0.55)
      cyl(s, brass, x, 3.43, side * 1.92, 0.2, 0.14).rotation.z = PI / 2
    }
    pipe(s, nickel, route([[2.9, 3.5, side * 1.92], [4.9, 3.5, side * 1.92], [4.9, 3.1, side * 1.92]], 0.25), 0.13, { seg: 30 })
    for (const x of [6.4, 10.1]) {
      box(s, dark, x, 3.12, side * 1.35, 1, 0.09, 0.52)
      for (const dx of [-0.29, 0.29]) lathe(s, dark, [[0.13, 0], [0.13, 0.35], [0.2, 0.35], [0.2, 0.42], [0, 0.42]], x + dx, 3.2, side * 1.35)
    }
  }
  for (const x of [-5.4, -2.2, 9.3]) {
    bolts(s, x, 3.5, 0, 0.49, 10, 0.065)
    valve(s, x, 3.69, 0.18, 0.29)
  }
  bolts(s, 3, 3.7, 0, 1.42, 24, 0.079)
  ring(s, brass, 3, 3.26, 0, 1.56, 0.06).rotation.x = PI / 2
  for (const x of [-4, 0.7]) valve(s, x, 3.74, 2.19, 0.38)
  for (const x of [-2, 7.6]) {
    ring(s, enamel, x, 3.53, 2.61, 0.38, 0.115)
    for (let j = 0; j < 4; j++) {
      const a = PI * j / 2
      const band = cyl(s, white, x + 0.38 * cos(a), 3.45 + 0.38 * sin(a), 2.61, 0.122, 0.16)
      band.rotation.z = a
    }
  }
  // Mooring winch and the little capstan on the foredeck.
  for (const z of [-0.54, 0.54]) cyl(s, blue, 12.6, 3.11, z, 0.38, 0.72)
  for (let i = 0; i < 4; i++) ring(s, cream, 12.6, 3.34 + 0.1 * i, 0.54, 0.4, 0.05).rotation.x = PI / 2
  ladder(s, -9.4, 3.16, 2.63, 4.9, 0.61)
  rail(s, -11.6, 7.8, 2.5, 2.7, 0.63)
}

export function tank(g, x, h, r, color, index) {
  const o = group(g, x, 0, -7.4)
  for (const y of [0.19, h * 0.4, h + 0.13, h + 0.94]) ring(o, y > h ? mustard : nickel, 0, y, 0, r + 0.05, 0.052).rotation.x = PI / 2
  instances(o, bar, mustard, 24, (at, i) => {
    at.position.set((r + 0.05) * sin(i * PI / 12), h + 0.5, (r + 0.05) * cos(i * PI / 12))
    at.scale.set(0.035, 0.87, 0.035)
  })
  ladder(o, -1.3, 0.2, r + 0.04, h + 0.8, 0.67)
  lathe(o, color, [[0.26, 0], [0.26, 0.68], [0.5, 0.68], [0.5, 0.77], [0, 0.96]], 0, h + 0.53, 0)
  sign(o, 'T–0' + (index + 1), 0.48, h * 0.7, r + 0.05, 1.46, 0.58, '#fff3d4', '#392d25')
}

export function drum(g, r, l) {
  for (const s of [-1, 1]) {
    const joint = group(g, s * (l / 2 - 0.24), 0, 0)
    joint.rotation.z = s * PI / 2
    lathe(joint, brass, [[r, -0.12], [r + 0.24, -0.12], [r + 0.24, 0.11], [r, 0.11], [r, -0.12]])
    bolts(joint, 0, 0.15, 0, r + 0.13, 24, 0.103)
    ring(joint, blue, 0, 0.33, 0, r, 0.065).rotation.x = PI / 2
  }
}

export function washer(w, { r, l, saddles }) {
  drum(w, r, l)
  const needle = gauge(w, 3.55, r + 0.68, 0, 0.53)
  pipe(w, ink.water, route([[-4.3, -4.1, -2], [-4.3, r + 0.54, -2], [-4.3, r + 0.54, 0], [-1, r + 0.54, 0], [-1, r - 0.43, 0]], 0.36), 0.15, { rings: 2, ring: brass })
  valve(w, -2.35, r + 0.71, 0.47, 0.4)
  sign(w, 'VATTEN', 0.66, r + 0.54, 0.23, 2.12, 0.57)
  rod(w, nickel, [-1, r + 0.54, 0], [1.73, r + 0.54, 0], 0.056)
  for (const x of [-3, -1, 1, 3]) {
    ring(w, brass, x, r - 0.68, 0, 0.33, 0.048).rotation.x = PI / 2
    cyl(w, blue, x, r - 0.45, 0, 0.14, 0.19)
  }
  for (const x of saddles) {
    box(w, dark, x, -4.18, 0, 1.5, 0.21, 4.5)
    valve(w, x, -2.94, 2.36, 0.34)
  }
  return t => { needle.rotation.z = 1.7 - 2.4 * ramp(t, 11.6, 13) + 0.04 * sin(t * 19) }
}

export function firebox(o, h) {
  rail(o, -5.3, h + 0.3, 2.92, 10.6, 0.91)
  ladder(o, -5.83, -1.42, 2.68, h + 2.55, 0.65)
  for (const y of [2, 4.7, 7.3]) {
    ring(o, nickel, 1.4, h + y, -0.6, 1.04, 0.083).rotation.x = PI / 2
  }
  for (const s of [-1, 1]) {
    box(o, dark, s * 4.83, 0.38, -2.29, 0.32, 7.57, 0.44)
    instances(o, stud, brass, 13, (at, i) => {
      at.position.set(s * 4.83, 0.7 + 0.57 * i, -2.05)
      at.rotation.x = PI / 2
      at.scale.setScalar(0.1)
    })
    // Tube hangers come forward from the refractory wall, behind the glass coil.
    for (const y of [1.8, 3.3, 4.8]) {
      const x = s * 2.53
      rod(o, dark, [x, y - 0.67, -2.65], [x, y - 0.67, 0.64], 0.065)
      rod(o, dark, [x, y - 1.2, -2.65], [x, y - 0.67, -0.5], 0.06)
      const cradle = mesh(o, new T.TorusGeometry(0.654, 0.071, 12, 36, PI), brass, x, y, 0.6)
      cradle.rotation.set(0, PI / 2, PI)
    }
  }
  for (let i = 0; i < 6; i++) {
    const x = -4 + 1.6 * i
    ring(o, nickel, x, 0.55, 1.5, 0.51, 0.067).rotation.x = PI / 2
    bolts(o, x, 0.47, 1.5, 0.62, 10, 0.075)
  }
  pipe(o, red, route([[-5.65, -1.32, 2.5], [-5.65, -0.52, 2.5], [4, -0.52, 2.5], [4, 0, 1.5]], 0.28), 0.135, { rings: 1.6, ring: brass })
  for (let i = 0; i < 5; i++) {
    const x = -4 + i * 1.6
    rod(o, nickel, [x, -0.52, 2.5], [x, 0, 1.5], 0.1)
    valve(o, x, -0.47, 2.9, 0.23)
  }
}

export function hinges(leaf, r, top, s) {
  for (let i = 0; i < 5; i++) {
    const y = 2.4 + 4.8 * i
    cyl(leaf, brass, s * r, y, 0, 0.16, 1.6)
    for (const dy of [0, 0.75, 1.5]) cyl(leaf, dark, s * r, y + dy, 0, 0.18, 0.12)
  }
  for (const x of [0.19, r - 0.12]) {
    const z = Math.sqrt((r + 0.02) ** 2 - x ** 2)
    instances(leaf, stud, brass, 44, (at, i) => {
      at.position.set(x * s, 1.56 + i * (top - 2) / 43, z)
      at.rotation.set(PI / 2, 0, -s * Math.asin(x / r))
      at.scale.set(0.079, 0.17, 0.079)
    })
  }
}

// Five enlarged cuts through the column. Liquid spills down at the sides while vapour
// rises through the centre. Leave the front of each tray free for the drop and its toy.
export function trays(o, floors, r) {
  const returns = []
  floors.forEach(({ y, id, at }, i) => {
    const color = ink[id]
    ring(o, brass, 0, y - 0.24, 0, r - 0.036, 0.065).rotation.x = PI / 2
    ring(o, color, 0, y - 0.074, 0, r - 0.036, 0.085).rotation.x = PI / 2
    if (i === 0 || id === 'gas') return
    const side = i % 2 ? -1 : 1, x = side * 2.78, low = floors[i - 1].y
    // A row of domed bubble caps around the vapour riser.
    const cap = new T.LatheGeometry([[0.18, 0], [0.18, 0.24], [0.24, 0.24], [0.24, 0.46], [0.21, 0.52], [0, 0.57]].map(p => new T.Vector2(...p)), 24)
    instances(o, cap, brass, 9, (p, j) => {
      const a = (j - 4) * 0.48
      p.position.set(1.51 * sin(a), y, -1.51 * cos(a))
    })
    ring(o, nickel, 0, y + 0.51, 0, 1.07, 0.064).rotation.x = PI / 2
    for (const dy of [low + 0.39, y - 0.56]) {
      cyl(o, brass, x, dy, -0.68, 0.32, 0.18)
      cyl(o, dark, x, dy + 0.07, -0.68, 0.33, 0.043)
    }
    for (const dx of [-0.22, 0.22]) rod(o, nickel, [x + dx, low + 0.5, -0.68], [x + dx, y, -0.68], 0.037)
    const beads = group(o, x, 0, -0.68)
    for (let k = 0; k < 5; k++) ball(beads, paint(color, { coat: 1 }), 0, 0, 0, 0.134).scale.y = 1.4
    returns.push({ at, y, low, beads })
  })
  return t => {
    for (const { at, y, low, beads } of returns) {
      beads.visible = t > at + 0.35 && t < 42
      if (!beads.visible) continue
      for (let i = 0; i < beads.children.length; i++) {
        const f = (t - at - 0.35) * 0.83 - i / 5
        beads.children[i].visible = f >= 0
        beads.children[i].position.y = y - 0.48 - (f % 1) * (y - low - 0.98)
      }
    }
  }
}

export function reactor(o, r, y, h) {
  ladder(o, -r - 0.51, 0.2, 0.16, h + y + 0.83, 0.66)
  for (const dy of [y, y + h]) {
    bolts(o, 0, dy + 0.21, 0, r + 0.12, 36, 0.099)
    for (const s of [-1, 1]) ring(o, brass, 0, dy + s * 0.22, 0, r + 0.02, 0.056).rotation.x = PI / 2
  }
  for (const s of [-1, 1]) {
    const x = s * (r - 0.045)
    rod(o, nickel, [x, y, 0.51], [x, y + h, 0.51], 0.13)
    for (let i = 0; i < 6; i++) cyl(o, brass, x, y + 0.5 + i * 1.69, 0.51, 0.19, 0.21)
  }
  // Heat shield ribs and the catalyst circulation leg.
  for (let i = 0; i < 12; i++) {
    const a = (i + 0.5) * PI / 12
    cyl(o, 0x984422, (r - 0.15) * cos(a), y, -(r - 0.15) * sin(a), 0.1, h, 0.1, 16)
  }
  pipe(o, ink.diesel, route([[-1, y - 0.4, 0], [-4.25, y - 0.4, 0], [-4.25, y + h - 1, 0], [-2.5, y + h - 1, 0]], 0.65), 0.31, { rings: 2, ring: brass })
  const split = molecule(o)
  const needle = gauge(o, 3.43, 8.19, 0.45, 0.59)
  rod(o, nickel, [2.57, 7.15, 0.45], [3.43, 7.15, 0.45], 0.105)
  return t => {
    split(t)
    needle.rotation.z = 1 - 2.5 * ramp(t, 42, 45) + 2 * ramp(t, 45, 46) + 0.05 * sin(t * 27)
  }
}

export function recovery(o, r, l) {
  drum(o, r, l)
  // Hydrogen enters the treating vessel. The little brass converter on the outlet
  // represents the separate sulphur recovery plant.
  pipe(o, blue, route([[-3.1, -3.72, -1.7], [-3.1, 3.1, -1.7], [-1.52, 3.1, -1.7], [-1.52, 3.1, 0], [-1.52, 1.42, 0]], 0.43), 0.17, { rings: 1.5, ring: nickel })
  valve(o, -3.1, 2.6, -1.09, 0.38)
  sign(o, 'VÄTGAS', -2.57, 3.37, 0.23, 2.18, 0.57)
  cyl(o, brass, 0, 1.93, 0, 0.67, 1.08)
  for (const y of [1.96, 2.88]) cyl(o, dark, 0, y, 0, 0.73, 0.09)
  sign(o, 'H₂S', 0, 2.48, 0.7, 1.22, 0.6, '#473322')
  for (const x of [-2.4, 2.4]) {
    box(o, dark, x, -3.86, 0, 1.1, 0.19, 3.1)
    valve(o, x, -2.55, 1.68, 0.32)
  }
}

export function forecourt(o) {
  for (const x of [-3.4, 3.4]) {
    for (let i = 0; i < 3; i++) cyl(o, red, x, 0.35 + i * 0.4, 0.4, 0.218, 0.2)
    for (const z of [-0.85, 2.1]) box(o, paint(0xffedb2, { glow: 0.65 }), x * 0.73, 4.88, z, 2.42, 0.16, 0.39)
  }
  for (let i = 0; i < 5; i++) box(o, cream, -0.95 + i * 1.27, 0.91, -3.69, 0.074, 1.49, 0.1)
  for (let i = 0; i < 14; i++) box(o, i % 2 ? cream : red, -1.36 + i * 0.45, 2.42, -3.36, 0.456, 0.26, 0.96)
  sign(o, 'ÖPPET', 1.64, 1.79, -3.61, 1.22, 0.46, '#b8402c')
  sign(o, '95', 0, 1.72, 1.68, 0.77, 0.56, '#fff0cd', '#25252b')
  for (let i = 0; i < 5; i++) box(o, dark, 0, 0.49 + i * 0.108, 1.61, 0.76, 0.045, 0.04)
  for (const x of [-1.34, 1.34]) {
    cyl(o, mustard, x, 0.16, 1.31, 0.11, 0.97)
    ball(o, mustard, x, 1.13, 1.31, 0.11)
    cyl(o, dark, x, 0.79, 1.31, 0.117, 0.19)
  }
}

// A ball-and-stick carbon backbone over the anvil. The centre bond breaks on the
// impact beat. The halves clear the centre before the five little drops jump up.
function molecule(o) {
  const chain = group(o, 0, 8.33, 1.38)
  const halves = [group(chain), group(chain)]
  const point = i => [(i - 4.5) * 0.39, (i % 2 - 0.5) * 0.28, 0]
  for (let i = 0; i < 10; i++) {
    const half = halves[i < 5 ? 0 : 1]
    ball(half, paint(0x33262a, { coat: 1 }), ...point(i), 0.163)
    if (i !== 4 && i !== 9) rod(half, cream, point(i), point(i + 1), 0.061)
  }
  const link = rod(chain, mustard, point(4), point(5), 0.072)
  return t => {
    chain.visible = t > 43.68 && t < 45.94
    if (!chain.visible) return
    const apart = ramp(t, 45, 45.51)
    chain.scale.setScalar(ramp(t, 43.68, 43.99) * (1 - ramp(t, 45.53, 45.94)))
    link.visible = t < 45
    for (let i = 0; i < 2; i++) {
      const s = i * 2 - 1
      halves[i].position.set(s * apart * 0.59, apart * 0.94, 0)
      halves[i].rotation.z = s * apart * 0.24
    }
  }
}

export function trim(body) {
  for (const s of [-1, 1]) {
    const z = s * 0.856
    box(body, nickel, 0, 1.064, z, 3.31, 0.043, 0.035)
    box(body, nickel, -0.46, 0.92, z, 0.24, 0.072, 0.066)
    box(body, nickel, 0.18, 0.92, z, 0.24, 0.072, 0.066)
    box(body, dark, 0, 0.46, z, 1.45, 0.085, 0.064)
    rod(body, nickel, [0.76, 1.17, z], [0.76, 1.31, s * 1.002], 0.034)
    ball(body, nickel, 0.76, 1.32, s * 1.008, 0.122).scale.x = 0.42
    for (const x of [-1.2, 1.24]) {
      const lip = mesh(body, new T.TorusGeometry(0.495, 0.029, 8, 36, PI), nickel, x, 0.43, z)
      lip.castShadow = false
    }
    ball(body, mustard, 1.86, 0.84, z, 0.073).scale.z = 0.4
  }
  rod(body, dark, [-1.58, 0.37, 0.57], [-2.26, 0.37, 0.57], 0.07)
  for (let i = 0; i < 3; i++) box(body, dark, 2.114, 0.69 + i * 0.085, 0, 0.038, 0.05, 0.69)
}

export function tanker(g) {
  ladder(g, -3.48, 0.68, 0.97, 2.54, 0.46)
  rail(g, -3.51, 2.98, -0.38, 4.12, 0.49)
  box(g, nickel, -1.45, 2.89, -0.37, 4.23, 0.089, 0.37)
  for (const x of [-2.52, -0.22]) cyl(g, nickel, x, 2.89, 0, 0.34, 0.17)
  for (const s of [-1, 1]) {
    box(g, nickel, 2.18, 1.54, s * 1.01, 0.24, 0.063, 0.06)
    box(g, nickel, 2.54, 1.12, s * 1.01, 1.65, 0.093, 0.05)
    box(g, cream, 2.98, 1.75, s * 1.04, 0.078, 0.64, 0.04)
    box(g, dark, 3.24, 1.81, s * 1.15, 0.18, 0.37, 0.18)
    box(g, mustard, 3.23, 1.29, s * 0.99, 0.24, 0.15, 0.09)
    rod(g, brass, [-3.88, 1.27, s * 0.83], [0.86, 1.27, s * 0.83], 0.06)
  }
  box(g, nickel, 3.39, 0.7, 0, 0.23, 0.2, 2.01)
}
