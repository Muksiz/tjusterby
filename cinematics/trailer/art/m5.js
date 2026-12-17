// Exact WebGL port of the game's BMW M5 (G90) exterior (src/assets/vehicles/m5.js),
// roundel (src/assets/vehicles/roundel.js), and cockpit (src/assets/vehicles/cockpit.js),
// enhanced for pre-rendered trailer lighting: pulsing amber alarm lights, welcome DRLs,
// red Start/Stop button, animated windshield wipers, twin laser headlights, and gloved driver hands.
import * as THREE from 'three'
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js'
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { M5, MODES, DSC } from '../../../src/world/m5drive.js'
import { buildHand } from '../../intro/gfx/hand.js'
import { radialGlowTex } from './introProps.js'

const _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _e = new THREE.Euler(),
  _s = new THREE.Vector3(),
  _p = new THREE.Vector3(),
  _c = new THREE.Color()

function part(geo, color, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1 } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k)
  _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz))
  g.applyMatrix4(_m)
  _c.set(color)
  const n = g.attributes.position.count,
    col = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    col[i * 3] = _c.r
    col[i * 3 + 1] = _c.g
    col[i * 3 + 2] = _c.b
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  return g
}

function merge(parts) {
  return mergeGeometries(parts.flat().filter(Boolean), false)
}

// ---------- Exact game BMW roundel (src/assets/vehicles/roundel.js) ----------
const rSilver = 0xd9dfe5,
  rWhite = 0xf6f8fc,
  rBlue = 0x1672c9
const rLetters = [
  [
    [-0.07, -0.096],
    [-0.07, 0.096],
    [0.025, 0.096],
    [0.06, 0.071],
    [0.06, 0.024],
    [0.025, 0],
    [-0.07, 0],
    [0.03, 0],
    [0.07, -0.024],
    [0.07, -0.07],
    [0.03, -0.096],
    [-0.07, -0.096],
  ],
  [
    [-0.084, -0.096],
    [-0.084, 0.096],
    [0, -0.024],
    [0.084, 0.096],
    [0.084, -0.096],
  ],
  [
    [-0.111, 0.096],
    [-0.065, -0.096],
    [0, 0.046],
    [0.065, -0.096],
    [0.111, 0.096],
  ],
]

function roundel(x, y, z, radius, ry = 0) {
  const parts = [
    part(new THREE.CircleGeometry(1, 40), rSilver),
    part(new THREE.CircleGeometry(0.937, 40), 0x06080c, { z: 0.016 }),
    part(new THREE.CircleGeometry(0.646, 40), rSilver, { z: 0.03 }),
  ]
  for (let i = 0; i < 4; i++) {
    parts.push(
      part(new THREE.CircleGeometry(0.613, 10, (i * Math.PI) / 2, Math.PI / 2), i % 2 ? rBlue : rWhite, { z: 0.044 }),
    )
  }
  rLetters.forEach((path, i) => {
    const angle = (1 - i) * 0.81
    for (let j = 1; j < path.length; j++) {
      const [a, b] = path[j - 1],
        [u, v] = path[j]
      const stroke = new THREE.PlaneGeometry(Math.hypot(u - a, v - b) + 0.022, 0.041)
      stroke
        .rotateZ(Math.atan2(v - b, u - a))
        .translate((a + u) / 2, 0.79 + (b + v) / 2, 0.036)
        .rotateZ(angle)
      parts.push(part(stroke, rWhite))
    }
  })
  return merge(parts).scale(radius, radius, radius).rotateY(ry).translate(x, y, z)
}

// ---------- Exact game BMW M5 (G90) exterior (src/assets/vehicles/m5.js) ----------
const green = 0x087663,
  black = 0x0b0e12,
  gloss = 0x151a21,
  carbon = 0x22262e
const metal = 0xc3ccd6,
  glass = 0x203443,
  tyre = 0x141518,
  gold = 0xc89a3a
const radius = 0.36,
  frontAxle = 1.6,
  rearAxle = -1.406,
  END = 2.548
const GREEN = new THREE.Color(green)

const block = (c, x, y, z, w, h, d, rz = 0, rx = 0, ry = 0) =>
  part(new THREE.BoxGeometry(w, h, d), c, { x, y, z, rz, rx, ry })
const disc = (c, x, y, z, r, depth, ry = 0) =>
  part(new THREE.CylinderGeometry(r, r, depth, 24).rotateX(Math.PI / 2), c, { x, y, z, ry })
const ball = (c, x, y, z, sx, sy, sz) => part(new THREE.SphereGeometry(1, 16, 10), c, { x, y, z, sx, sy, sz })

function panel(c, s, ...points) {
  const vertices = []
  if (s < 0) points.reverse()
  for (let i = 2; i < points.length; i++) {
    for (const [x, y, z] of [points[0], points[i - 1], points[i]]) vertices.push(x, y, s * z)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geo.computeVertexNormals()
  return part(geo, c)
}

function round(x, y, z) {
  const t = Math.min(1, Math.max(0, (Math.abs(x) - 1.75) / (END - 1.75))),
    side = Math.min(1, Math.abs(z) / 0.98)
  const lean = Math.max(0, y - 0.68) * (x > 0 ? 0.175 : 0.15)
  return x - Math.sign(x) * t * t * (side ** 3 * (x > 0 ? 0.258 : 0.182) + lean * side)
}

function shell(parts, s) {
  const sections = []
  function section(x, bottom, width, height) {
    const low = Math.max(bottom + 0.05, 0.42),
      waist = Math.max(low + 0.06, height - 0.24)
    sections.push([
      [x, bottom, 0.62],
      [x, bottom, width - 0.07],
      [x, bottom + 0.025, width - 0.012],
      [x, low, width + 0.008],
      [x, waist, width - 0.006],
      [x, Math.max(waist + 0.02, height - 0.1), width - 0.022],
      [x, height - 0.04, width - 0.065],
      [x, height - 0.006, width - 0.14],
      [x, height + 0.008, 0.58],
      [x, height + 0.019, 0.43],
      [x, height + 0.012, 0.27],
      [x, height + 0.017, 0],
    ])
  }
  function arch(a, h) {
    section(a - 0.5, 0.16, 0.965, h)
    for (let i = 0; i <= 24; i++) {
      const t = (i * Math.PI) / 24,
        flare = Math.sin(t)
      section(a - 0.397 * Math.cos(t), radius + 0.397 * flare, 0.97 + 0.024 * flare, h + 0.014 * flare)
    }
    section(a + 0.5, 0.16, 0.965, h)
  }
  section(-2.52, 0.3, 0.84, 1.06)
  section(-2.47, 0.23, 0.9, 1.095)
  section(-2.33, 0.2, 0.945, 1.11)
  section(-2.05, 0.18, 0.965, 1.105)
  arch(rearAxle, 1.07)
  section(-0.81, 0.16, 0.955, 1.04)
  section(-0.6, 0.16, 0.945, 0.995)
  section(-0.15, 0.16, 0.942, 0.989)
  section(0, 0.16, 0.94, 0.985)
  section(0.6, 0.16, 0.942, 0.985)
  section(0.96, 0.16, 0.957, 0.97)
  arch(frontAxle, 0.95)
  section(2.2, 0.17, 0.965, 0.93)
  section(2.38, 0.175, 0.945, 0.906)
  section(2.47, 0.19, 0.92, 0.877)
  section(2.51, 0.22, 0.885, 0.84)
  for (let i = 1; i < sections.length; i++) {
    const a = sections[i - 1],
      b = sections[i]
    for (let j = 0; j < a.length - 1; j++) parts.push(panel(j ? green : black, s, a[j], b[j], b[j + 1], a[j + 1]))
  }
  for (const x of [-0.81, -0.15, 0.96]) {
    const row = sections.find((r) => r[0][0] === x)
    for (let j = 2; j < 6; j++) {
      const edge = (i, dx) => [x + dx, row[i][1], row[i][2] + 0.004]
      parts.push(panel(gloss, s, edge(j, -0.003), edge(j, 0.003), edge(j + 1, 0.003), edge(j + 1, -0.003)))
    }
  }
  for (const row of [sections[0], sections.at(-1)]) {
    const outline = [[row[0][0], row[0][1], 0], ...row]
    if (row === sections.at(-1)) outline.reverse()
    parts.push(panel(green, s, ...outline))
  }
}

const sideAt = (y) => 0.915 - (y - 0.97) * 0.45
const ROOF = new THREE.SplineCurve(
  [
    [-1.9, 1.09],
    [-1.6, 1.215],
    [-1.25, 1.35],
    [-0.85, 1.452],
    [-0.3, 1.47],
    [0.064, 1.457],
    [0.325, 1.39],
    [0.71, 1.176],
    [1.08, 0.954],
  ].map((p) => new THREE.Vector2(...p)),
)

function cabin(parts, s) {
  const line = ROOF.getPoints(32).map((p) => [p.x, p.y])
  for (let i = 1; i < line.length; i++) {
    const [x, y] = line[i - 1],
      [u, v] = line[i],
      z = sideAt(y),
      w = sideAt(v),
      mid = (x + u) / 2
    const pane = mid < -1.05 || mid > 0.31 ? glass : black
    parts.push(
      panel(green, s, [x, y, z], [u, v, w], [u, v + 0.022, w - 0.075], [x, y + 0.022, z - 0.075]),
      panel(pane, s, [x, y + 0.022, z - 0.075], [u, v + 0.022, w - 0.075], [u, v + 0.046, w * 0.5], [x, y + 0.046, z * 0.5]),
      panel(pane, s, [x, y + 0.046, z * 0.5], [u, v + 0.046, w * 0.5], [u, v + 0.054, 0], [x, y + 0.054, 0]),
    )
  }
  parts.push(
    panel(
      green,
      s,
      ...[
        [-1.9, 0.96],
        [1.08, 0.94],
        ...line.slice().reverse(),
      ].map(([x, y]) => [x, y, sideAt(y)]),
    ),
  )
  parts.push(
    panel(gloss, s, [1.114, 0.955, 0], [1.08, 1.008, 0], [1.08, 1, 0.461], [1.08, 0.976, 0.847], [1.114, 0.95, 0.847]),
  )
  parts.push(
    panel(gloss, s, [-1.9, 1.04, 0], [-1.9, 1.04, 0.786], [-1.9, 1.112, 0.786], [-1.9, 1.136, 0.43], [-1.9, 1.144, 0]),
  )
  const win = (c, lift, ...points) => panel(c, s, ...points.map(([x, y]) => [x, y, sideAt(y) + lift]))
  parts.push(
    win(
      gloss,
      0.008,
      [-1.42, 1.05],
      [-1.2, 0.992],
      [0.975, 0.985],
      [0.735, 1.12],
      [0.343, 1.34],
      [0.1, 1.405],
      [-0.3, 1.425],
      [-0.8, 1.4],
      [-1.15, 1.32],
      [-1.36, 1.2],
    ),
    win(glass, 0.017, [-0.12, 1.018], [0.873, 1.012], [0.633, 1.142], [0.303, 1.322], [0.08, 1.382], [-0.12, 1.395]),
    win(glass, 0.017, [-0.98, 1.02], [-0.2, 1.018], [-0.2, 1.397], [-0.77, 1.375], [-0.98, 1.338]),
    win(glass, 0.017, [-1.29, 1.075], [-1.17, 1.025], [-1.06, 1.022], [-1.06, 1.312], [-1.22, 1.22]),
    win(metal, 0.022, [-1.2, 0.992], [0.975, 0.985], [0.965, 0.997], [-1.21, 1.004]),
  )
  parts.push(
    block(black, 0.873, 1.0, s * 0.93, 0.09, 0.035, 0.16),
    ball(green, 0.833, 1.045, s * 0.985, 0.11, 0.04, 0.085),
    ball(gloss, 0.838, 1.09, s * 0.985, 0.12, 0.05, 0.092),
    block(metal, 0.723, 1.07, s * 0.985, 0.012, 0.06, 0.13),
    block(black, -0.015, 0.88, s * 0.924, 0.17, 0.05, 0.025),
    block(green, -0.015, 0.896, s * 0.936, 0.163, 0.024, 0.012),
    block(black, -0.67, 0.892, s * 0.936, 0.17, 0.05, 0.027),
    block(green, -0.67, 0.908, s * 0.95, 0.163, 0.024, 0.012),
    panel(green, s, [-0.99, 0.18, 0.985], [1.14, 0.18, 0.985], [1.1, 0.29, 0.95], [-0.82, 0.34, 0.955]),
    block(carbon, 0.08, 0.167, s * 0.942, 2.15, 0.058, 0.09),
    block(black, 0.1, 0.14, s * 0.906, 2.2, 0.025, 0.14),
    block(black, 1.027, 1.036, s * 0.318, 0.021, 0.016, 0.57, 0, s * 0.037),
  )
}

function nose(parts, lamps, s) {
  const outline = [
    [0.004, 0.756],
    [0.058, 0.813],
    [0.12, 0.821],
    [0.344, 0.816],
    [0.408, 0.791],
    [0.45, 0.747],
    [0.452, 0.698],
    [0.396, 0.606],
    [0.317, 0.527],
    [0.269, 0.51],
    [0.06, 0.51],
    [0.004, 0.56],
  ]
  const grille = (x, inset) => outline.map(([z, y]) => [x, 0.66 + (y - 0.66) * inset, 0.23 + (z - 0.23) * inset])
  const face = (c, x, ...points) => panel(c, s, ...points.map(([z, y]) => [x, y, z]))
  parts.push(panel(metal, s, ...grille(2.52, 1)), panel(black, s, ...grille(2.529, 0.933)))
  for (let i = 0; i < 3; i++) parts.push(block(carbon, 2.534, 0.604 + i * 0.05, s * 0.222, 0.008, 0.014, 0.31))
  for (let i = 0; i < 2; i++) parts.push(block(gloss, 2.537, 0.66, s * (0.15 + i * 0.16), 0.006, 0.2, 0.012))
  parts.push(
    face(gloss, 2.538, [0, 0.731], [0.104, 0.731], [0.104, 0.561], [0, 0.561]),
    face(gloss, 2.522, [0.45, 0.78], [0.64, 0.809], [0.862, 0.843], [0.883, 0.79], [0.802, 0.697], [0.533, 0.679]),
    face(metal, 2.527, [0.54, 0.69], [0.78, 0.707], [0.775, 0.714], [0.54, 0.696]),
    face(gloss, 2.522, [0, 0.478], [0.6, 0.478], [0.66, 0.45], [0.78, 0.2], [0, 0.2]),
    face(black, 2.53, [0, 0.46], [0.575, 0.46], [0.625, 0.44], [0.73, 0.212], [0, 0.212]),
    face(gloss, 2.522, [0.69, 0.5], [0.855, 0.53], [0.87, 0.25], [0.8, 0.22]),
    face(black, 2.53, [0.715, 0.475], [0.835, 0.5], [0.848, 0.27], [0.81, 0.248]),
    block(gloss, 2.537, 0.328, s * 0.645, 0.012, 0.3, 0.045, 0, -s * 0.48),
    block(metal, 2.54, 0.27, s * 0.56, 0.01, 0.13, 0.06, 0, -s * 0.3),
    block(metal, 2.54, 0.288, s * 0.035, 0.01, 0.17, 0.018),
    block(black, 2.42, 0.148, s * 0.43, 0.256, 0.038, 0.86),
  )
  for (let i = 0; i < 4; i++) parts.push(block(carbon, 2.536, 0.26 + i * 0.05, s * 0.3, 0.006, 0.009, 0.46))
  for (const z of [0.59, 0.73]) {
    lamps.push(
      block(0xffffff, 2.536, 0.75, s * z, 0.008, 0.092, 0.019, 0, s * 0.22),
      block(0xffffff, 2.536, 0.795, s * (z + 0.021), 0.008, 0.012, 0.032),
    )
    parts.push(
      disc(0x394b60, 2.53, 0.75, s * (z + 0.055), 0.026, 0.008, Math.PI / 2),
      disc(metal, 2.536, 0.75, s * (z + 0.055), 0.011, 0.006, Math.PI / 2),
    )
  }
}

const TIPS = [0.47, 0.64],
  TIP_Y = 0.29

function tail(parts, lights, s) {
  parts.push(
    panel(gloss, s, [-2.532, 0.98, 0.86], [-2.532, 0.981, 0.36], [-2.532, 0.944, 0.255], [-2.532, 0.861, 0.334], [-2.532, 0.857, 0.855]),
    panel(gloss, s, [-2.532, 0.857, 0.855], [-2.471, 0.881, 0.935], [-2.471, 0.98, 0.935], [-2.532, 0.98, 0.86]),
    panel(gloss, s, [-2.471, 0.881, 0.935], [-2.234, 0.906, 0.962], [-2.234, 0.962, 0.962], [-2.471, 0.98, 0.935]),
    block(carbon, -2.405, 0.229, s * 0.745, 0.211, 0.124, 0.169),
    block(gloss, -2.451, 1.106, s * 0.388, 0.132, 0.035, 0.776, -0.13),
    panel(carbon, s, [-2.527, 0.394, 0], [-2.527, 0.18, 0], [-2.527, 0.18, 0.84], [-2.527, 0.39, 0.74], [-2.527, 0.493, 0.61], [-2.527, 0.493, 0.28], [-2.527, 0.398, 0.21]),
    block(black, -2.475, 0.162, s * 0.43, 0.146, 0.045, 0.86),
    block(0x9a1023, -2.536, 0.521, s * 0.79, 0.01, 0.196, 0.018, 0, s * 0.16),
    block(gloss, -2.531, 0.605, s * 0.37, 0.005, 0.006, 0.74),
    block(gloss, -2.531, 0.737, s * 0.446, 0.005, 0.308, 0.006, 0, s * 0.52),
  )
  for (const z of [0.11, 0.22]) parts.push(block(black, -2.515, 0.24, s * z, 0.05, 0.17, 0.016))
  for (const y of [0.888, 0.95]) {
    lights.push(panel(0xffffff, s, [-2.541, y, 0.325], [-2.541, y, 0.854], [-2.541, y + 0.021, 0.854], [-2.541, y + 0.012, 0.36]))
    const end = 0.93 + (y - 0.92) * 0.46
    lights.push(
      panel(0xffffff, s, [-2.541, y, 0.854], [-2.477, y, 0.942], [-2.477, y + 0.021, 0.942], [-2.541, y + 0.021, 0.854]),
      panel(0xffffff, s, [-2.477, y, 0.942], [-2.264, end, 0.967], [-2.264, end + 0.012, 0.967], [-2.477, y + 0.021, 0.942]),
    )
  }
  for (const z of TIPS)
    parts.push(
      part(new THREE.CylinderGeometry(0.064, 0.064, 0.05, 24, 1, true).rotateZ(Math.PI / 2), metal, { x: -2.522, y: TIP_Y, z: s * z }),
      part(new THREE.TorusGeometry(0.059, 0.009, 8, 24).rotateY(Math.PI / 2), metal, { x: -2.539, y: TIP_Y, z: s * z }),
      disc(black, -2.532, TIP_Y, s * z, 0.051, 0.004, Math.PI / 2),
    )
}

function wheelGeometry() {
  const tube = [
    [0.268, -0.13],
    [0.315, -0.142],
    [0.348, -0.128],
    [0.36, -0.09],
    [0.36, 0.09],
    [0.348, 0.128],
    [0.315, 0.142],
    [0.268, 0.13],
  ]
  const parts = [
    part(new THREE.LatheGeometry(tube.map((p) => new THREE.Vector2(...p)), 36).rotateX(Math.PI / 2), tyre),
    part(new THREE.TorusGeometry(0.262, 0.008, 6, 36), metal, { z: 0.135 }),
    disc(black, 0, 0, -0.03, 0.265, 0.02),
    disc(0x494e58, 0, 0, 0.035, 0.2, 0.02),
    disc(gloss, 0, 0, 0.12, 0.068, 0.045),
    roundel(0, 0, 0.15, 0.035),
  ]
  for (let i = 0; i < 5; i++) {
    const at = (g) => g.rotateZ((i * Math.PI * 2) / 5)
    parts.push(at(block(gloss, 0.085, 0, 0.127, 0.07, 0.046, 0.028)))
    for (const k of [-1, 1])
      parts.push(
        at(block(gloss, 0.18, k * 0.042, 0.127, 0.173, 0.033, 0.024, k * 0.49)),
        at(block(metal, 0.18, k * 0.042, 0.1415, 0.17, 0.009, 0.004, k * 0.49)),
      )
  }
  return merge(parts)
}

function caliperGeometry() {
  const parts = []
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (0.78 + i * 0.11)
    parts.push(block(gold, 0.19 * Math.cos(a), 0.19 * Math.sin(a), 0.066, 0.056, 0.072, 0.042, a))
  }
  return merge(parts)
}

function plate(parts, x, y, dir) {
  const segments = [
    [0, 1, 4, 1],
    [0, 0, 4, 1],
    [0, -1, 4, 1],
    [1, 0.5, 1, 3],
    [1, -0.5, 1, 3],
    [0, 0, 1, 5],
    [-1, 0.5, 1, 3],
    [-1, -0.5, 1, 3],
  ]
  const two = [0, 1, 2, 3, 7],
    five = [0, 1, 2, 4, 6]
  const glyphs = [[0, 5], [2, 3, 4], [1], two, five, five]
  parts.push(block(0xe2e6df, x, y, 0, 0.008, 0.122, 0.5), block(0x1548a8, x + dir * 0.003, y, dir * 0.225, 0.008, 0.122, 0.05))
  glyphs.forEach((glyph, i) => {
    for (const index of glyph) {
      const [u, v, w, h] = segments[index]
      parts.push(block(black, x + dir * 0.007, y + 0.03 * v, -dir * (-0.165 + 0.065 * i + 0.018 * u), 0.004, 0.015 * h, 0.01 * w))
    }
  })
}

function badge(x, y, z, dir) {
  const parts = [0x4aa8e0, 0x1d3f8f, 0xc9252d].map((c, i) => block(c, x, y, z + dir * i * 0.017, 0.004, 0.036, 0.015, 0, dir * 0.34))
  const stroke = (u, v, w, h, a = 0) => parts.push(block(metal, x, y + v, z + dir * u, 0.004, h, w, 0, dir * a))
  stroke(0.052, 0, 0.007, 0.035, 0.18)
  stroke(0.063, 0.004, 0.007, 0.025, -0.48)
  stroke(0.077, 0.004, 0.007, 0.026, 0.6)
  stroke(0.086, 0, 0.007, 0.035, 0.18)
  for (const v of [-0.014, 0, 0.014]) stroke(0.111, v, 0.027, 0.006)
  stroke(0.1, 0.007, 0.006, 0.014)
  stroke(0.122, -0.007, 0.006, 0.014)
  return parts
}

function body(parts) {
  const geo = new TessellateModifier(0.18, 8).modify(toCreasedNormals(merge(parts), Math.PI / 4.5))
  const p = geo.attributes.position,
    n = geo.attributes.normal,
    e = 1e-3,
    v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      at = round(x, y, z)
    const a = (round(x + e, y, z) - at) / e,
      b = (round(x, y + e, z) - at) / e,
      c = (round(x, y, z + e) - at) / e
    const nx = n.getX(i) / a
    v.set(nx, n.getY(i) - b * nx, n.getZ(i) - c * nx).normalize()
    n.setXYZ(i, v.x, v.y, v.z)
    p.setX(i, at)
  }
  return geo
}

function reflections() {
  const W = 128,
    H = 64,
    data = new Uint8Array(W * H * 4)
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const v = j / (H - 1),
        sky = v > 0.5
      let k = sky ? 225 - (v - 0.5) * 220 : 40 + v * 90
      k += 76 * Math.exp(-(((v - 0.54) / 0.035) ** 2))
      if (v > 0.66 && v < 0.82 && (i + 8) % 32 < 7) k = 255
      const o = (j * W + i) * 4
      data[o] = Math.min(255, k * 0.96)
      data[o + 1] = Math.min(255, k)
      data[o + 2] = Math.min(255, sky ? k * 1.08 : k * 0.9)
      data[o + 3] = 255
    }
  const map = new THREE.DataTexture(data, W, H)
  map.mapping = THREE.EquirectangularReflectionMapping
  map.colorSpace = THREE.SRGBColorSpace
  map.magFilter = map.minFilter = THREE.LinearFilter
  map.needsUpdate = true
  return map
}

export function buildGameM5(parent) {
  const car = new THREE.Group()
  parent.add(car)

  const parts = [],
    lamps = [],
    lights = []
  parts.push(
    block(black, 0, 0.48, 0, 4.7, 0.56, 1.24),
    roundel(-2.537, 1.036, 0, 0.051, -Math.PI / 2),
    ...badge(-2.537, 1.023, 0.485, 1),
    roundel(2.538, 0.843, 0, 0.046, Math.PI / 2),
    ball(gloss, -0.944, 1.475, 0, 0.108, 0.058, 0.033),
    ...badge(2.546, 0.665, -0.17, -1),
    block(black, 1.04, 0.84, -0.955, 0.15, 0.13, 0.006),
    block(green, 1.04, 0.84, -0.959, 0.132, 0.112, 0.006),
  )
  plate(parts, -2.536, 0.72, -1)
  plate(parts, 2.538, 0.415, 1)

  const envMap = reflections()
  const paintMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.22,
    metalness: 0.66,
    clearcoat: 1,
    clearcoatRoughness: 0.07,
    envMap,
    envMapIntensity: 0.52,
  })
  const trimMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.24,
    metalness: 0.4,
    envMap,
    envMapIntensity: 0.42,
  })
  const wheelMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.34,
    metalness: 0.55,
    envMap,
    envMapIntensity: 0.42,
  })
  const rearMat = new THREE.MeshStandardMaterial({
    color: 0xcc1812,
    emissive: 0xff1c14,
    emissiveIntensity: 0.35,
    roughness: 0.25,
  })
  const frontMat = new THREE.MeshStandardMaterial({
    color: 0xf4f9ff,
    emissive: 0xeef6ff,
    emissiveIntensity: 0,
    roughness: 0.18,
  })

  const wheelGeo = wheelGeometry(),
    caliperGeo = caliperGeometry(),
    wheels = []
  for (const s of [-1, 1]) {
    shell(parts, s)
    cabin(parts, s)
    nose(parts, lamps, s)
    tail(parts, lights, s)
    for (const x of [frontAxle, rearAxle]) {
      const pivot = new THREE.Group(),
        spinGroup = new THREE.Group()
      const rim = new THREE.Mesh(wheelGeo, wheelMat)
      const grip = new THREE.Mesh(caliperGeo, wheelMat)
      pivot.position.set(x, radius, s * 0.835)
      if (s < 0) rim.rotation.y = grip.rotation.y = Math.PI
      spinGroup.add(rim)
      pivot.add(spinGroup, grip)
      car.add(pivot)
      wheels.push(spinGroup)
    }
  }

  const painted = (c) =>
    Math.abs(c.getAttribute('color').getX(0) - GREEN.r) < 1e-3 && Math.abs(c.getAttribute('color').getY(0) - GREEN.g) < 1e-3
  const paintMesh = new THREE.Mesh(body(parts.filter(painted)), paintMat)
  const trimMesh = new THREE.Mesh(body(parts.filter((g) => !painted(g))), trimMat)
  const rearMesh = new THREE.Mesh(body(lights), rearMat)
  const frontMesh = new THREE.Mesh(body(lamps), frontMat)
  paintMesh.castShadow = trimMesh.castShadow = true
  paintMesh.receiveShadow = trimMesh.receiveShadow = true
  car.add(paintMesh, trimMesh, rearMesh, frontMesh)

  // Pulsing amber car-thief alarm hazard flashers + real amber point lights + storm-fog bloom halo!
  const glowTex = radialGlowTex([
    [0, 'rgba(255,225,130,1)'],
    [0.24, 'rgba(255,138,20,0.84)'],
    [0.6, 'rgba(255,86,0,0.22)'],
    [1, 'rgba(255,60,0,0)'],
  ])
  const spriteMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffa020,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const hazardSprites = [
    [2.54, 0.76, -0.84],
    [2.54, 0.76, 0.84],
    [-2.52, 0.92, -0.88],
    [-2.52, 0.92, 0.88],
  ].map(([x, y, z]) => {
    const sp = new THREE.Sprite(spriteMat)
    sp.position.set(x, y, z)
    sp.scale.set(2.1, 2.1, 1)
    car.add(sp)
    return sp
  })
  const fogHaloMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xff7b14,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const fogHalo = new THREE.Sprite(fogHaloMat)
  fogHalo.position.set(0.2, 1.35, 0)
  fogHalo.scale.set(14, 9.5, 1)
  car.add(fogHalo)

  const frontAlarm = new THREE.PointLight(0xff8414, 0, 34, 1.45)
  frontAlarm.position.set(3.2, 1.15, 0)
  const rearAlarm = new THREE.PointLight(0xff6f10, 0, 28, 1.5)
  rearAlarm.position.set(-3.1, 1.15, 0)
  car.add(frontAlarm, rearAlarm)

  // Welcome DRL & laser headlight wake-up on key fob unlock!
  const hlTex = radialGlowTex([
    [0, 'rgba(255,255,255,1)'],
    [0.25, 'rgba(215,236,255,0.75)'],
    [1, 'rgba(150,200,255,0)'],
  ])
  const hlSpriteMat = new THREE.SpriteMaterial({
    map: hlTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  for (const s of [-1, 1]) {
    const sp = new THREE.Sprite(hlSpriteMat)
    sp.position.set(2.58, 0.75, s * 0.72)
    sp.scale.set(0.9, 0.65, 1)
    car.add(sp)
  }
  const welcomeSpot = new THREE.SpotLight(0xeef6ff, 0, 48, 0.65, 0.6, 1.3)
  welcomeSpot.position.set(2.55, 0.76, 0)
  welcomeSpot.target.position.set(20, -0.4, 0)
  car.add(welcomeSpot, welcomeSpot.target)

  // Subtle blue-orange quad exhaust backfire flames & glow (visible on hard upshifts at night!).
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0xff9b38,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const flameCoreMat = new THREE.MeshBasicMaterial({
    color: 0x7acbff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const flameCones = []
  const flameGeo = new THREE.ConeGeometry(0.052, 0.36, 10).rotateZ(Math.PI / 2)
  const coreGeo = new THREE.ConeGeometry(0.032, 0.22, 8).rotateZ(Math.PI / 2)
  for (const s of [-1, 1]) {
    for (const z of TIPS) {
      const f = new THREE.Mesh(flameGeo, flameMat)
      f.position.set(-2.72, TIP_Y, s * z)
      f.visible = false
      const fc = new THREE.Mesh(coreGeo, flameCoreMat)
      fc.position.set(-2.65, TIP_Y, s * z)
      fc.visible = false
      car.add(f, fc)
      flameCones.push(f, fc)
    }
  }
  const backfireLight = new THREE.PointLight(0xff8428, 0, 14, 1.6)
  backfireLight.position.set(-2.85, 0.34, 0)
  car.add(backfireLight)

  function setLights({ alarm = 0, unlock = 0 }) {
    spriteMat.opacity = alarm * 0.95
    fogHaloMat.opacity = alarm * 0.34
    frontAlarm.intensity = alarm * 38
    rearAlarm.intensity = alarm * 26
    for (const sp of hazardSprites) sp.visible = alarm > 0.01
    fogHalo.visible = alarm > 0.01

    frontMat.emissiveIntensity = unlock * 4.5
    rearMat.emissiveIntensity = 0.28 + unlock * 2.8
    hlSpriteMat.opacity = unlock * 0.62
    welcomeSpot.intensity = unlock * 65
  }

  function spin(distance) {
    const a = -distance / radius
    for (const w of wheels) w.rotation.z = a
  }

  function setBackfire(amount) {
    const on = amount > 0.02
    flameMat.opacity = amount * 0.92
    flameCoreMat.opacity = amount * 0.98
    backfireLight.intensity = amount * 26
    for (const m of flameCones) {
      m.visible = on
      m.scale.set(0.65 + 0.75 * amount, 0.8 + 0.35 * amount, 0.8 + 0.35 * amount)
    }
  }

  return { car, setLights, spin, setBackfire }
}

// ---------- Exact game BMW M5 (G90) cockpit (src/assets/vehicles/cockpit.js) + gloved hands & wipers ----------
const cLeather = 0x191c23,
  cBlack = 0x080a10,
  cPad = 0x272d36,
  cAlloy = 0x8994a1,
  cEdge = 0x46525f
const cRed = 0xe82e3d,
  cBlue = 0x3889ec,
  cIce = 0x6bbdff

const cBox = (color, x, y, z, w, h, d, rz = 0, rx = 0, ry = 0) =>
  part(new THREE.BoxGeometry(w, h, d), color, { x, y, z, rz, rx, ry })
const cRing = (color, y, z, r, width, x = 0) =>
  part(new THREE.TorusGeometry(r, width, 10, 56).rotateY(-Math.PI / 2), color, { x, y, z })
const cButton = (color, x, y, z, r) =>
  part(new THREE.CylinderGeometry(r, r, 0.008, 20).rotateZ(Math.PI / 2), color, { x, y, z })

function shadeTrim(parts) {
  const geo = merge(parts),
    { normal, color } = geo.attributes
  for (let i = 0; i < color.count; i++) {
    const k = 0.74 + 0.51 * normal.getY(i) - 0.16 * normal.getX(i)
    color.setXYZ(i, color.getX(i) * k, color.getY(i) * k, color.getZ(i) * k)
  }
  return geo
}

function mirrorGeo(x, y, z, width, height, angle) {
  const geo = part(new THREE.PlaneGeometry(width, height, 12, 12).rotateY(-Math.PI / 2), cEdge, { x, y, z, ry: angle })
  const { position, color } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const v = (position.getY(i) - y) / height,
      u = (position.getZ(i) - z) / width
    const light =
      (0.1 +
        0.085 * Math.tanh(10 * v) +
        0.11 * Math.exp(-((v - 0.13) ** 2) * 28) +
        0.048 * Math.exp(-((u + 0.22) ** 2) * 48)) *
      (1 - 1.6 * u * u)
    position.setY(i, y + v * height * (1 - 0.5 * u * u))
    color.setXYZ(i, light * 0.69, light * 0.89, light * 1.1)
  }
  return geo
}

function steeringWheelGeo() {
  const parts = [
    cRing(cLeather, 0, 0, 0.173, 0.022),
    cRing(cEdge, 0, 0, 0.157, 0.002, -0.015),
    cBox(cRed, -0.001, 0.173, 0, 0.046, 0.044, 0.011),
    cBox(cAlloy, 0, -0.119, 0, 0.028, 0.108, 0.05),
    cBox(cBlack, -0.01, -0.119, 0, 0.02, 0.108, 0.038),
    cButton(cEdge, -0.019, 0, 0, 0.077),
    cButton(cPad, -0.024, 0, 0, 0.073),
    roundel(-0.033, 0, 0, 0.032, -Math.PI / 2),
  ]
  for (let i = 0; i < 80; i++) {
    const a = (i * Math.PI) / 40
    parts.push(cBox(i % 2 ? cBlue : cRed, -0.018, 0.159 * Math.cos(a), 0.159 * Math.sin(a), 0.003, 0.002, 0.008, 0, a))
  }
  for (const s of [-1, 1]) {
    parts.push(
      cBox(cEdge, 0.038, 0.046, s * 0.11, 0.012, 0.104, 0.03, 0, -s * 0.28),
      cBox(cAlloy, 0.03, 0.078, s * 0.119, 0.004, 0.003, 0.014),
      cBox(cAlloy, 0, -0.015, s * 0.114, 0.026, 0.063, 0.105, 0, s * 0.12),
      cBox(cBlack, -0.012, -0.01, s * 0.114, 0.021, 0.055, 0.097, 0, s * 0.12),
      cBox(cRed, 0.002, 0.034, s * 0.123, 0.016, 0.034, 0.032, 0, -s * 0.3),
      cBox(cPad, -0.005, 0.051, s * 0.161, 0.039, 0.05, 0.033, 0, -s * 0.28),
      cButton(cEdge, -0.023, -0.006, s * 0.111, 0.014),
      cButton(cAlloy, -0.028, -0.006, s * 0.111, 0.008),
    )
    for (const y of [-0.018, 0.003])
      for (const z of [0.085, 0.137]) {
        parts.push(cBox(cPad, -0.024, y, s * z, 0.006, 0.016, 0.019), cBox(cAlloy, -0.028, y, s * z, 0.002, 0.002, 0.009))
      }
  }
  parts.push(cBox(cAlloy, 0.03, 0.078, 0.119, 0.004, 0.014, 0.003))
  for (let i = 0; i < 3; i++)
    parts.push(cBox([cIce, cBlue, cRed][i], -0.022, -0.107, (i - 1) * 0.008, 0.004, 0.016, 0.007, 0, 0.3))
  return shadeTrim(parts)
}

function cockpitTrimGeo() {
  const parts = [
    cBox(cPad, 0.42, 0.902, 0, 0.217, 0.077, 1.78, 0.1),
    cBox(cLeather, 0.42, 0.905, 0, 0.232, 0.051, 1.78, 0.1),
    cBox(0x086957, 1.68, 0.908, 0, 1.48, 0.092, 1.76, -0.074),
    cBox(cBlack, 0.82, 0.932, 0, 0.59, 0.105, 1.82),
    cBox(cPad, 0.78, 0.925, 0, 0.506, 0.113, 1.73, 0.055),
    cBox(cLeather, 0.58, 0.68, 0, 0.45, 0.405, 1.79),
    cBox(cEdge, 0.352, 0.851, 0, 0.02, 0.045, 1.77),
    cBox(cBlue, 0.34, 0.859, 0, 0.008, 0.006, 1.77),
    cBox(cIce, 0.34, 0.866, 0, 0.008, 0.002, 1.77),
    cBox(cBlack, 0.343, 0.802, 0, 0.03, 0.046, 1.74),
    cBox(cBlack, 0.53, 1.028, -0.142, 0.046, 0.174, 0.882),
    cBox(cAlloy, 0.53, 0.94, -0.142, 0.046, 0.004, 0.882),
    cBox(cLeather, 0.313, 0.883, -0.36, 0.29, 0.137, 0.162, -0.22),
    cBox(cBlack, 0.263, 0.939, -0.36, 0.023, 0.017, 0.51),
    cBox(cLeather, 0.38, 0.956, 0.534, 0.088, 0.009, 0.412),
    cBox(cEdge, 0.38, 0.962, 0.534, 0.076, 0.004, 0.393),
    ...Array.from({ length: 26 }, (_, i) => cBox(cBlack, 0.38, 0.965, 0.347 + i * 0.015, 0.069, 0.002, 0.01)),
    cBox(cRed, 0.321, 0.85, 0, 0.024, 0.023, 0.039),
    cBox(cLeather, 0.035, 0.581, 0, 0.75, 0.202, 0.32),
    cBox(cEdge, 0.075, 0.686, 0, 0.52, 0.012, 0.276),
    cBox(cBlack, 0.075, 0.696, 0, 0.507, 0.01, 0.264),
    cBox(cAlloy, 0.163, 0.72, -0.063, 0.08, 0.036, 0.035, -0.23),
    part(new THREE.CylinderGeometry(0.048, 0.052, 0.023, 28), cAlloy, { x: 0.073, y: 0.713, z: 0.051 }),
    part(new THREE.CylinderGeometry(0.043, 0.043, 0.008, 28), cBlack, { x: 0.073, y: 0.728, z: 0.051 }),
    cBox(cBlack, -0.18, 0.385, 0, 1.68, 0.14, 1.77),
    cBox(cLeather, -0.214, 0.51, 0.436, 0.54, 0.16, 0.533),
    cBox(cPad, -0.214, 0.58, 0.436, 0.48, 0.072, 0.357),
    cBox(cLeather, -0.504, 0.855, 0.436, 0.14, 0.72, 0.541, 0.15),
    cBox(cEdge, -0.38, 1.226, 0.436, 0.02, 0.036, 0.153),
    cBox(cLeather, -0.28, 1.507, 0, 1.225, 0.08, 1.5),
    cBox(cBlack, 0.55, 1.43, 0, 0.055, 0.09, 0.048),
    cBox(cBlack, 0.485, 1.375, 0, 0.042, 0.072, 0.235, 0, 0, 0.17),
    mirrorGeo(0.461, 1.375, -0.005, 0.218, 0.06, 0.17),
  ]
  for (const s of [-1, 1]) {
    parts.push(
      cBox(cPad, -0.203, 0.612, 0.436 + s * 0.22, 0.486, 0.113, 0.091),
      cBox(0x127c6b, 1.68, 0.968, s * 0.48, 1.45, 0.011, 0.038, -0.074, 0, s * 0.1),
      cBox(cLeather, 0.762, 1.222, s * 0.79, 1.054, 0.081, 0.097, -0.49, 0, -s * 0.19),
      cBox(cBlack, 0.762, 1.229, s * 0.837, 1.08, 0.087, 0.035, -0.49, 0, -s * 0.19),
      cBox(cLeather, -0.27, 1.421, s * 0.703, 1.33, 0.09, 0.09),
      cBox(cLeather, -0.19, 0.729, s * 0.854, 1.65, 0.494, 0.132),
      cBox(cPad, -0.19, 0.957, s * 0.842, 1.65, 0.055, 0.162),
      cBox(cBlue, -0.19, 0.861, s * 0.783, 1.6, 0.006, 0.01),
      cBox(cAlloy, 0.064, 0.842, s * 0.776, 0.156, 0.018, 0.024, 0.19),
      cBox(cBlack, 0.575, 0.995, s * 0.928, 0.108, 0.058, 0.2),
      part(new THREE.SphereGeometry(1, 16, 8), cBlack, { x: 0.596, y: 1.064, z: s * 1.04, sx: 0.071, sy: 0.081, sz: 0.143 }),
      cBox(cBlack, 0.498, 1.065, s * 1.015, 0.022, 0.131, 0.237, 0, 0, -s * 0.32),
      mirrorGeo(0.481, 1.065, s * 1.02, 0.212, 0.106, -s * 0.32),
    )
    parts.push(cBox(cLeather, 0.26, 0.939, -0.36 + 0.228 * s, 0.037, 0.033, 0.087))
    for (let i = 0; i < 3; i++) parts.push(cBox(cAlloy, 0.24, 0.939, -0.36 + s * (0.222 + 0.007 * i), 0.003, 0.014, 0.002))
    for (let i = 0; i < 51; i++) parts.push(cBox(cEdge, 0.303, 0.911, s * (0.009 + i * 0.017), 0.003, 0.002, 0.009))
    for (let i = 0; i < 3; i++) parts.push(cBox(cEdge, 0.324, 0.789 + i * 0.013, s * 0.433, 0.009, 0.004, 0.839))
    for (let i = 0; i < 4; i++) parts.push(cBox(cPad, 0.31, 0.852, s * (0.04 + 0.036 * i), 0.035, 0.019, 0.03))
  }
  return shadeTrim(parts)
}

export function buildGameM5Cockpit(parent) {
  const root = new THREE.Group()
  parent.add(root)

  const trimMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.56, metalness: 0.12 })
  const wheelMesh = new THREE.Mesh(steeringWheelGeo(), trimMat)
  const column = new THREE.Group()
  column.position.set(0.17, 0.9, -0.36)
  column.rotation.z = -0.26
  wheelMesh.scale.setScalar(0.955)
  column.add(wheelMesh)
  root.add(new THREE.Mesh(cockpitTrimGeo(), trimMat), column)

  // Glowing red Start/Stop button on the center console + glowing M ambient bar strip!
  const startMat = new THREE.MeshStandardMaterial({ color: 0xff2a24, emissive: 0xff2a24, emissiveIntensity: 0.6, roughness: 0.3 })
  const startBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.008, 20), startMat)
  startBtn.position.set(0.225, 0.703, -0.056)
  const barGlow = new THREE.MeshStandardMaterial({ color: 0x3889ec, emissive: 0x3889ec, emissiveIntensity: 0, roughness: 0.2 })
  const barStrip = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.007, 1.76), barGlow)
  barStrip.position.set(0.335, 0.86, 0)
  root.add(startBtn, barStrip)

  // Exact game BMW Curved Display (1024×192, matching src/assets/vehicles/cockpit.js!).
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 192
  const c = canvas.getContext('2d')
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.generateMipmaps = false
  texture.minFilter = THREE.LinearFilter
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.864, 0.162), new THREE.MeshBasicMaterial({ map: texture }))
  screen.rotation.y = -Math.PI / 2
  screen.position.set(0.505, 1.028, -0.142)
  root.add(screen)

  const white = '#edf7ff',
    muted = '#9bb3ca',
    cyan = '#5adffa',
    alertCol = '#ff534d',
    amber = '#ffb020'
  function label(value, x, y, size, color = white) {
    c.font = 'bold ' + size + 'px sans-serif'
    c.fillStyle = color
    c.fillText(value, x, y)
  }
  const shade = c.createLinearGradient(0, 0, 0, 192)
  shade.addColorStop(0, '#18253a')
  shade.addColorStop(1, '#040710')

  function paintDisplay({ on, speedKmh, box, snow, flashOn }) {
    c.fillStyle = '#03050a'
    c.fillRect(0, 0, 1024, 192)
    if (on < 0.02) {
      texture.needsUpdate = true
      return
    }
    c.save()
    c.globalAlpha = Math.min(1, on)
    c.fillStyle = shade
    c.fillRect(0, 0, 1024, 192)
    c.textAlign = 'center'
    const rpm = box.electric ? 0 : box.rpm
    const gear = box.gear
    for (let i = 0; i < 48; i++) {
      c.fillStyle = i >= 42 ? alertCol : i < (rpm / M5.redline) * 48 ? cyan : '#354761'
      c.fillRect(41 + 9 * i, 19, 7, 9 + i * 0.22)
    }
    label(Math.round(Math.abs(speedKmh)), 255, 118, 87)
    label('km/h', 255, 144, 20, muted)
    label(gear === 0 ? 'P' : gear < 0 ? 'R' : (box.manual ? 'M' : 'D') + gear, 92, 113, 48)
    for (let i = 0; i < 3; i++) {
      c.fillStyle = i === 0 ? cyan : i === 1 ? '#325cd9' : alertCol
      c.beginPath()
      c.moveTo(52 + i * 10, 149)
      c.lineTo(60 + i * 10, 129)
      c.lineTo(68 + i * 10, 129)
      c.lineTo(60 + i * 10, 149)
      c.fill()
    }
    label('M5', 109, 149, 26)
    label(Math.round(rpm / 10) * 10, 413, 108, 38)
    label('RPM', 413, 139, 21, muted)

    c.fillStyle = '#354761'
    c.fillRect(511, 20, 2, 152)
    c.textAlign = 'left'
    label(MODES[box.mode].toUpperCase(), 546, 44, 23, cyan)
    label(DSC[box.dsc], 109, 179, 20, box.dsc ? amber : muted)
    if (box.cut > 0.01 && flashOn) label('DSC', 413, 177, 24, amber)
    label((box.electric ? 'EV' : 'V8') + '  ' + Math.round(box.charge * 100) + '%', 546, 175, 20, cyan)
    const charging = box.regen > 0
    label(charging ? 'REGEN' : 'POWER', 800, 176, 16, muted)
    c.fillStyle = '#354761'
    c.fillRect(872, 164, 115, 10)
    c.fillStyle = charging ? '#6fe9ac' : cyan
    c.fillRect(872, 164, 115 * Math.min(1, charging ? box.regen / 1.6 : box.drive * (1 - box.cut)), 10)
    label(snow > 0.35 ? 'Snow' : 'Dry', 546, 91, 29)
    label('Asphalt', 546, 135, 26, muted)
    label('GRIP', 800, 44, 19, muted)
    label('SLIP', 800, 115, 19, muted)
    c.fillStyle = '#354761'
    c.fillRect(800, 58, 187, 14)
    c.fillRect(800, 130, 187, 14)
    c.fillStyle = cyan
    c.fillRect(800, 58, (0.72 + 0.25 * (1 - snow)) * 187, 14)
    c.fillStyle = alertCol
    c.fillRect(800, 130, Math.min(1, box.shiftKick * 0.45 + 0.08 * snow * box.pedal) * 187, 14)
    c.restore()
    texture.needsUpdate = true
  }

  // Animated twin windshield wipers sweeping snow off the glass!
  const wiperMat = new THREE.MeshStandardMaterial({ color: 0x0b0e12, roughness: 0.4, metalness: 0.3 })
  const wipers = [-0.52, 0.12].map((pz) => {
    const pivot = new THREE.Group()
    pivot.position.set(1.03, 0.99, pz)
    pivot.rotation.z = -0.52
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.016, 0.64), wiperMat)
    blade.position.set(0, 0.01, 0.32)
    pivot.add(blade)
    root.add(pivot)
    return pivot
  })

  // Articulated 3D gloved driver hands gripping & steering the wheel (and pressing Start!).
  const gloveMat = new THREE.MeshStandardMaterial({ color: 0x1b1d22, roughness: 0.68, metalness: 0.08 })
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x232933, roughness: 0.92, metalness: 0.02 })
  function makeGlovedHand(side, pose) {
    const { hand } = buildHand(gloveMat, side, pose)
    hand.traverse((o) => {
      if (o.isMesh && o.name === 'nail') o.material = gloveMat
    })
    return hand
  }
  function makeWheelHand(side) {
    const mount = new THREE.Group()
    mount.position.set(-0.022, 0.018, side * 0.172)
    mount.rotation.set(side * 0.2, side * 0.15, -0.25)
    const hand = makeGlovedHand(side, 'grip')
    hand.scale.set(0.92, 0.92, side * 0.92)
    hand.position.set(0.01, 0, 0)
    mount.add(hand)
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.054, 0.32, 12).rotateZ(Math.PI / 2), sleeveMat)
    arm.position.set(-0.18, -0.06, side * 0.03)
    arm.rotation.set(0, -side * 0.18, 0.22)
    mount.add(arm)
    wheelMesh.add(mount)
    return mount
  }
  const leftHand = makeWheelHand(-1)
  const rightWheelHand = makeWheelHand(1)

  const startHandMount = new THREE.Group()
  startHandMount.position.set(0.05, 0.74, -0.16)
  const startHand = makeGlovedHand(1, 'relaxed')
  startHand.scale.setScalar(0.92)
  startHandMount.add(startHand)
  const startArm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.054, 0.34, 12).rotateZ(Math.PI / 2), sleeveMat)
  startArm.position.set(-0.18, -0.03, -0.04)
  startArm.rotation.set(0, 0.24, 0.15)
  startHandMount.add(startArm)
  root.add(startHandMount)

  // Soft interior dash & wheel lighting so the cabin reads crisply in the blizzard night & glows in dawn!
  const cabinLight = new THREE.PointLight(0x5caeff, 0, 2.8, 1.6)
  cabinLight.position.set(0.32, 1.06, -0.22)
  const wheelRim = new THREE.PointLight(0x88b4e8, 0.55, 2.2, 1.6)
  wheelRim.position.set(-0.18, 1.32, -0.32)
  root.add(cabinLight, wheelRim)

  // Real twin shadow-casting laser headlight SpotLights + subtle volumetric snow cones!
  const spots = []
  const cones = []
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xe6f2ff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  })
  for (const sz of [-0.72, 0.72]) {
    const sp = new THREE.SpotLight(0xf2f7ff, 0, 185, 0.62, 0.58, 1.15)
    sp.position.set(2.45, 0.76, sz)
    sp.target.position.set(42, -0.6, sz * 1.5)
    sp.castShadow = sz < 0
    if (sp.castShadow) {
      sp.shadow.mapSize.set(2048, 2048)
      sp.shadow.bias = -0.0004
      sp.shadow.camera.near = 1.5
      sp.shadow.camera.far = 140
    }
    root.add(sp, sp.target)
    spots.push(sp)

    const coneGeo = new THREE.ConeGeometry(4.8, 34, 24, 1, true)
    coneGeo.translate(0, -17, 0)
    coneGeo.rotateZ(Math.PI / 2)
    const cone = new THREE.Mesh(coneGeo, beamMat)
    cone.position.set(2.55, 0.74, sz)
    cone.rotation.z = -0.025
    root.add(cone)
    cones.push(cone)
  }

  function update({ steer = 0, on = 0, headlights = 0, wiperPhase = 0, speedKmh = 0, box, snow = 1, startReach = 0, t = 0 }) {
    wheelMesh.rotation.x = steer
    barGlow.emissiveIntensity = on * 2.4
    startMat.emissiveIntensity = 0.55 + on * 2.4
    cabinLight.intensity = on * 1.15
    paintDisplay({ on, speedKmh, box, snow, flashOn: Math.floor(t * 6) % 2 === 0 })

    const showStart = startReach > 0.01
    startHandMount.visible = showStart
    rightWheelHand.visible = !showStart
    if (showStart) {
      const press = Math.sin(Math.PI * Math.min(1, startReach))
      startHandMount.position.set(0.06 + 0.13 * press, 0.78 - 0.045 * press, -0.18 + 0.11 * press)
      startHandMount.rotation.set(0.15, -0.35 * press, -0.25 * press)
    }
    leftHand.visible = true

    for (let i = 0; i < wipers.length; i++) wipers[i].rotation.x = -0.05 + wiperPhase * (i === 0 ? 1.18 : 1.05)
    for (const sp of spots) sp.intensity = headlights * 165
    beamMat.opacity = headlights * Math.max(0.008, 0.036 * snow)
    for (const cn of cones) cn.visible = beamMat.opacity > 0.005
  }

  return { root, wheel: wheelMesh, update }
}
