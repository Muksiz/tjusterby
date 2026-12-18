// The player's saloon, a BMW M5 (G90) in metallic green with a black roof. +X forward, +Z right, built at its real size
// (5.10 m long). Built once, on first use: the paint and the trim are one mesh each, the body's panels smoothed and its
// nose and tail rounded in plan (round), and all four wheels share one geometry.
import * as THREE from 'three/webgpu'
import { roundel } from './roundel.js'
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { MAT, part, merge, mesh } from '../../world/kit.js'
import { standardMat } from '../../world/material.js'
import { addBeams } from './lights.js'
import { createBackfire } from './backfire.js'

const green = 0x087663, black = 0x0b0e12, gloss = 0x151a21, carbon = 0x22262e
const metal = 0xc3ccd6, glass = 0x203443, tyre = 0x141518, gold = 0xc89a3a
const radius = .36, frontAxle = 1.6, rearAxle = -1.406, END = 2.548

const block = (c, x, y, z, w, h, d, rz = 0, rx = 0, ry = 0) =>
  part(new THREE.BoxGeometry(w, h, d), c, { x, y, z, rz, rx, ry })
const disc = (c, x, y, z, r, depth, ry = 0) =>
  part(new THREE.CylinderGeometry(r, r, depth, 24).rotateX(Math.PI / 2), c, { x, y, z, ry })
const ball = (c, x, y, z, sx, sy, sz) =>
  part(new THREE.SphereGeometry(1, 16, 10), c, { x, y, z, sx, sy, sz })

// A polygon (a fan from its first point), mirrored onto the left with its winding reversed.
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

// the nose and the tail drawn back towards the corners, so neither is a flat wall seen from above; the middle stays put
export function round(x, y, z) {
  const t = Math.min(1, Math.max(0, (Math.abs(x) - 1.75) / (END - 1.75))), side = Math.min(1, Math.abs(z) / .98)
  const lean = Math.max(0, y - .68) * (x > 0 ? .175 : .15)
  return x - Math.sign(x) * t * t * (side ** 3 * (x > 0 ? .258 : .182) + lean * side)
}

// Sections along the car from sill to centreline, swept round each wheel arch.
function shell(parts, s) {
  const sections = []
  function section(x, bottom, width, height) {
    const low = Math.max(bottom + .05, .42), waist = Math.max(low + .06, height - .24)
    sections.push([
      [x, bottom, .62], [x, bottom, width - .07], [x, bottom + .025, width - .012],
      [x, low, width + .008], [x, waist, width - .006], [x, Math.max(waist + .02, height - .1), width - .022],
      [x, height - .04, width - .065], [x, height - .006, width - .14], [x, height + .008, .58],
      [x, height + .019, .43], [x, height + .012, .27], [x, height + .017, 0],
    ])
  }
  function arch(a, h) {
    section(a - .5, .16, .965, h)
    for (let i = 0; i <= 24; i++) {
      const t = i * Math.PI / 24, flare = Math.sin(t)
      section(a - .397 * Math.cos(t), radius + .397 * flare, .97 + .024 * flare, h + .014 * flare)
    }
    section(a + .5, .16, .965, h)
  }
  section(-2.52, .3, .84, 1.06)
  section(-2.47, .23, .9, 1.095)
  section(-2.33, .2, .945, 1.11)
  section(-2.05, .18, .965, 1.105)
  arch(rearAxle, 1.07)
  section(-.81, .16, .955, 1.04)
  section(-.6, .16, .945, .995)
  section(-.15, .16, .942, .989)
  section(0, .16, .94, .985)
  section(.6, .16, .942, .985)
  section(.96, .16, .957, .97)
  arch(frontAxle, .95)
  section(2.2, .17, .965, .93)
  section(2.38, .175, .945, .906)
  section(2.47, .19, .92, .877)
  section(2.51, .22, .885, .84)
  for (let i = 1; i < sections.length; i++) {
    const a = sections[i - 1], b = sections[i]
    for (let j = 0; j < a.length - 1; j++) parts.push(panel(j ? green : black, s, a[j], b[j], b[j + 1], a[j + 1]))
  }
  // Follow the actual sill, waist and shoulder of each stamped door.
  for (const x of [-.81, -.15, .96]) {
    const row = sections.find(r => r[0][0] === x)
    for (let j = 2; j < 6; j++) {
      const edge = (i, dx) => [x + dx, row[i][1], row[i][2] + .004]
      parts.push(panel(gloss, s, edge(j, -.003), edge(j, .003), edge(j + 1, .003), edge(j + 1, -.003)))
    }
  }
  for (const row of [sections[0], sections.at(-1)]) {
    const outline = [[row[0][0], row[0][1], 0], ...row]
    if (row === sections.at(-1)) outline.reverse()
    parts.push(panel(green, s, ...outline))
  }
}

// the side of the glasshouse leans in: its half-width at height y
const side = y => .915 - (y - .97) * .45
// the roof's line from the boot to the foot of the windscreen
const ROOF = new THREE.SplineCurve([[-1.9, 1.09], [-1.6, 1.215], [-1.25, 1.35], [-.85, 1.452], [-.3, 1.47],
  [.064, 1.457], [.325, 1.39], [.71, 1.176], [1.08, .954]].map(p => new THREE.Vector2(...p)))

function cabin(parts, s) {
  const line = ROOF.getPoints(32).map(p => [p.x, p.y])
  for (let i = 1; i < line.length; i++) {
    const [x, y] = line[i - 1], [u, v] = line[i], z = side(y), w = side(v), mid = (x + u) / 2
    const pane = mid < -1.05 || mid > .31 ? glass : black
    parts.push(panel(green, s, [x, y, z], [u, v, w], [u, v + .022, w - .075], [x, y + .022, z - .075]),
      panel(pane, s, [x, y + .022, z - .075], [u, v + .022, w - .075], [u, v + .046, w * .5], [x, y + .046, z * .5]),
      panel(pane, s, [x, y + .046, z * .5], [u, v + .046, w * .5], [u, v + .054, 0], [x, y + .054, 0]))
  }
  parts.push(panel(green, s, ...[[-1.9, .96], [1.08, .94], ...line.slice().reverse()].map(([x, y]) => [x, y, side(y)])))
  // The cowl joins the curved lower windscreen to the longer bonnet.
  parts.push(panel(gloss, s, [1.114, .955, 0], [1.08, 1.008, 0], [1.08, 1, .461], [1.08, .976, .847], [1.114, .95, .847]))
  // Close the gap under the crowned rear glass at the boot.
  parts.push(panel(gloss, s, [-1.9, 1.04, 0], [-1.9, 1.04, .786], [-1.9, 1.112, .786], [-1.9, 1.136, .43], [-1.9, 1.144, 0]))
  // three side windows in a gloss black surround, the rear one kinked at its foot
  const window = (c, lift, ...points) => panel(c, s, ...points.map(([x, y]) => [x, y, side(y) + lift]))
  parts.push(
    window(gloss, .008, [-1.42, 1.05], [-1.2, .992], [.975, .985], [.735, 1.12], [.343, 1.34], [.1, 1.405], [-.3, 1.425], [-.8, 1.4], [-1.15, 1.32], [-1.36, 1.2]),
    window(glass, .017, [-.12, 1.018], [.873, 1.012], [.633, 1.142], [.303, 1.322], [.08, 1.382], [-.12, 1.395]),
    window(glass, .017, [-.98, 1.02], [-.2, 1.018], [-.2, 1.397], [-.77, 1.375], [-.98, 1.338]),
    window(glass, .017, [-1.29, 1.075], [-1.17, 1.025], [-1.06, 1.022], [-1.06, 1.312], [-1.22, 1.22]),
    // a bright strip under the glass
    window(metal, .022, [-1.2, .992], [.975, .985], [.965, .997], [-1.21, 1.004]))
  parts.push(
    // mirrors: a green foot, a black stalk and a rounded black cap with its glass
    block(black, .873, 1.0, s * .93, .09, .035, .16),
    ball(green, .833, 1.045, s * .985, .11, .04, .085),
    ball(gloss, .838, 1.09, s * .985, .12, .05, .092),
    block(metal, .723, 1.07, s * .985, .012, .06, .13),
    // flush door handles and the doors' shut lines
    block(black, -.015, .88, s * .924, .17, .05, .025), block(green, -.015, .896, s * .936, .163, .024, .012),
    block(black, -.67, .892, s * .936, .17, .05, .027), block(green, -.67, .908, s * .95, .163, .024, .012),
    panel(green, s, [-.99, .18, .985], [1.14, .18, .985], [1.1, .29, .95], [-.82, .34, .955]),
    block(carbon, .08, .167, s * .942, 2.15, .058, .09),
    block(black, .1, .14, s * .906, 2.2, .025, .14),
    // Wipers tucked against the cowl.
    block(black, 1.027, 1.036, s * .318, .021, .016, .57, 0, s * .037))
}

function nose(parts, lamps, s) {
  // Wide, eight-cornered kidneys meeting in the middle, in bright surrounds.
  const outline = [[.004, .756], [.058, .813], [.12, .821], [.344, .816], [.408, .791], [.45, .747], [.452, .698], [.396, .606], [.317, .527], [.269, .51], [.06, .51], [.004, .56]]
  const grille = (x, inset) => outline.map(([z, y]) => [x, .66 + (y - .66) * inset, .23 + (z - .23) * inset])
  const face = (c, x, ...points) => panel(c, s, ...points.map(([z, y]) => [x, y, z]))
  parts.push(panel(metal, s, ...grille(2.52, 1)), panel(black, s, ...grille(2.529, .933)))
  for (let i = 0; i < 3; i++) parts.push(block(carbon, 2.534, .604 + i * .05, s * .222, .008, .014, .31))
  for (let i = 0; i < 2; i++) parts.push(block(gloss, 2.537, .66, s * (.15 + i * .16), .006, .2, .012))
  parts.push(
    face(gloss, 2.538, [0, .731], [.104, .731], [.104, .561], [0, .561]),
    // headlight housings: a dark lens with two upright running lights, each with its foot
    face(gloss, 2.522, [.45, .78], [.64, .809], [.862, .843], [.883, .79], [.802, .697], [.533, .679]),
    face(metal, 2.527, [.54, .69], [.78, .707], [.775, .714], [.54, .696]),
    // the lower intake: a wide mouth in a gloss frame with slats and fins, and the outer breathers
    face(gloss, 2.522, [0, .478], [.6, .478], [.66, .45], [.78, .2], [0, .2]),
    face(black, 2.53, [0, .46], [.575, .46], [.625, .44], [.73, .212], [0, .212]),
    face(gloss, 2.522, [.69, .5], [.855, .53], [.87, .25], [.8, .22]),
    face(black, 2.53, [.715, .475], [.835, .5], [.848, .27], [.81, .248]),
    block(gloss, 2.537, .328, s * .645, .012, .3, .045, 0, -s * .48),
    block(metal, 2.54, .27, s * .56, .01, .13, .06, 0, -s * .3),
    block(metal, 2.54, .288, s * .035, .01, .17, .018),
    // the splitter, ending where the car does
    block(black, 2.42, .148, s * .43, .256, .038, .86))
  for (let i = 0; i < 4; i++) parts.push(block(carbon, 2.536, .26 + i * .05, s * .3, .006, .009, .46))
  for (const z of [.59, .73]) {
    lamps.push(block(0xffffff, 2.536, .75, s * z, .008, .092, .019, 0, s * .22),
      block(0xffffff, 2.536, .795, s * (z + .021), .008, .012, .032))
    parts.push(disc(0x394b60, 2.53, .75, s * (z + .055), .026, .008, Math.PI / 2),
      disc(metal, 2.536, .75, s * (z + .055), .011, .006, Math.PI / 2))
  }
}

// where the four exhaust tips are (z, each side), and their height
const TIPS = [.47, .64], TIP_Y = .29

function tail(parts, lights, revLights, s) {
  parts.push(
    // slim lamps wrapping the corners, the lip on the boot, the diffuser and the tail pipes
    panel(gloss, s, [-2.532, .98, .86], [-2.532, .981, .36], [-2.532, .944, .255], [-2.532, .861, .334], [-2.532, .857, .855]),
    panel(gloss, s, [-2.532, .857, .855], [-2.471, .881, .935], [-2.471, .98, .935], [-2.532, .98, .86]),
    panel(gloss, s, [-2.471, .881, .935], [-2.234, .906, .962], [-2.234, .962, .962], [-2.471, .98, .935]),
    block(carbon, -2.405, .229, s * .745, .211, .124, .169),
    block(gloss, -2.451, 1.106, s * .388, .132, .035, .776, -.13),
    panel(carbon, s, [-2.527, .394, 0], [-2.527, .18, 0], [-2.527, .18, .84], [-2.527, .39, .74], [-2.527, .493, .61], [-2.527, .493, .28], [-2.527, .398, .21]),
    block(black, -2.475, .162, s * .43, .146, .045, .86),
    block(0x9a1023, -2.536, .521, s * .79, .01, .196, .018, 0, s * .16),
    block(gloss, -2.531, .605, s * .37, .005, .006, .74),
    block(gloss, -2.531, .737, s * .446, .005, .308, .006, 0, s * .52))
  for (const z of [.11, .22]) parts.push(block(black, -2.515, .24, s * z, .05, .17, .016))
  for (const y of [.888, .95]) {
    lights.push(panel(0xffffff, s, [-2.541, y, .325], [-2.541, y, .854], [-2.541, y + .021, .854], [-2.541, y + .012, .36]))
    const end = .93 + (y - .92) * .46
    lights.push(
      panel(0xffffff, s, [-2.541, y, .854], [-2.477, y, .942], [-2.477, y + .021, .942], [-2.541, y + .021, .854]),
      panel(0xffffff, s, [-2.477, y, .942], [-2.264, end, .967], [-2.264, end + .012, .967], [-2.477, y + .021, .942]))
  }
  // Slim white LED reverse strips nested between the dual red light bars.
  revLights.push(panel(0xffffff, s, [-2.541, .916, .35], [-2.541, .916, .54], [-2.541, .935, .54], [-2.541, .935, .35]))
  // (each tip a short tube with a rounded lip, black down inside: nothing lies on the same plane as anything else)
  for (const z of TIPS) parts.push(
    part(new THREE.CylinderGeometry(.064, .064, .05, 24, 1, true).rotateZ(Math.PI / 2), metal, { x: -2.522, y: TIP_Y, z: s * z }),
    part(new THREE.TorusGeometry(.059, .009, 8, 24).rotateY(Math.PI / 2), metal, { x: -2.539, y: TIP_Y, z: s * z }),
    disc(black, -2.532, TIP_Y, s * z, .051, .004, Math.PI / 2))
}

// Twin spokes in a bright lip round a dark barrel, the brake behind; open enough to see the caliper through.
function wheelGeometry() {
  const tube = [[.268, -.13], [.315, -.142], [.348, -.128], [.36, -.09], [.36, .09], [.348, .128], [.315, .142], [.268, .13]]
  const parts = [
    part(new THREE.LatheGeometry(tube.map(p => new THREE.Vector2(...p)), 36).rotateX(Math.PI / 2), tyre),
    part(new THREE.TorusGeometry(.262, .008, 6, 36), metal, { z: .135 }),
    disc(black, 0, 0, -.03, .265, .02),
    disc(0x494e58, 0, 0, .035, .2, .02),
    disc(gloss, 0, 0, .12, .068, .045),
    roundel(0, 0, .15, .035),
  ]
  for (let i = 0; i < 5; i++) {
    const at = g => g.rotateZ(i * Math.PI * 2 / 5)
    parts.push(at(block(gloss, .085, 0, .127, .07, .046, .028)))
    for (const k of [-1, 1]) parts.push(
      at(block(gloss, .18, k * .042, .127, .173, .033, .024, k * .49)),
      at(block(metal, .18, k * .042, .1415, .17, .009, .004, k * .49)))
  }
  return merge(parts)
}

function caliperGeometry() {
  const parts = []
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (.78 + i * .11)
    parts.push(block(gold, .19 * Math.cos(a), .19 * Math.sin(a), .066, .056, .072, .042, a))
  }
  return merge(parts)
}

// Reflective plates reading TJ-255, at the back and the front. Strokes share the trim's draw call.
function plate(parts, x, y, dir) {
  const segments = [[0, 1, 4, 1], [0, 0, 4, 1], [0, -1, 4, 1], [1, .5, 1, 3], [1, -.5, 1, 3], [0, 0, 1, 5], [-1, .5, 1, 3], [-1, -.5, 1, 3]]
  const two = [0, 1, 2, 3, 7], five = [0, 1, 2, 4, 6]
  const glyphs = [[0, 5], [2, 3, 4], [1], two, five, five]
  parts.push(block(0xe2e6df, x, y, 0, .008, .122, .5),
    block(0x1548a8, x + dir * .003, y, dir * .225, .008, .122, .05))
  glyphs.forEach((glyph, i) => {
    for (const index of glyph) {
      const [u, v, w, h] = segments[index]
      // (dir 1 faces forward, where the text reads towards -z)
      parts.push(block(black, x + dir * .007, y + .03 * v, -dir * (-.165 + .065 * i + .018 * u), .004, .015 * h, .01 * w))
    }
  })
}

// parts → one geometry: the normals smoothed across the panels but not over a sharp edge, then cut fine enough to bend,
// and the nose and tail rounded, each normal turned as its surface was (smoothing after the cutting would ripple)
function body(parts) {
  const geo = new TessellateModifier(.18, 8).modify(toCreasedNormals(merge(parts), Math.PI / 4.5))
  const p = geo.attributes.position, n = geo.attributes.normal, e = 1e-3, v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), at = round(x, y, z)
    const a = (round(x + e, y, z) - at) / e, b = (round(x, y + e, z) - at) / e, c = (round(x, y, z + e) - at) / e
    const nx = n.getX(i) / a
    v.set(nx, n.getY(i) - b * nx, n.getZ(i) - c * nx).normalize()
    n.setXYZ(i, v.x, v.y, v.z)
    p.setX(i, at)
  }
  return geo
}

// What the paint and the glass reflect: a sky over a dark ground with a bright horizon and a few lamps of a studio, in
// a small picture of its own, so it shines alike at every quality
function reflections() {
  const W = 128, H = 64, data = new Uint8Array(W * H * 4)
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    // (row 0 is straight down)
    const v = j / (H - 1), sky = v > .5
    let k = sky ? 225 - (v - .5) * 220 : 40 + v * 90
    k += 76 * Math.exp(-(((v - .54) / .035) ** 2))
    if (v > .66 && v < .82 && (i + 8) % 32 < 7) k = 255
    const o = (j * W + i) * 4
    data[o] = Math.min(255, k * .96); data[o + 1] = Math.min(255, k); data[o + 2] = Math.min(255, sky ? k * 1.08 : k * .9); data[o + 3] = 255
  }
  const map = new THREE.DataTexture(data, W, H)
  map.mapping = THREE.EquirectangularReflectionMapping
  map.colorSpace = THREE.SRGBColorSpace
  map.magFilter = map.minFilter = THREE.LinearFilter
  map.needsUpdate = true
  return map
}

// the car's own materials: it is always out driving, so no snow settles on it
let _mats = null
function materials() {
  if (_mats) return _mats
  const envMap = reflections()
  const mat = (roughness, metalness, envMapIntensity) => {
    const m = standardMat({ vertexColors: true, roughness, metalness, envMap, envMapIntensity })
    m.userData.noSnow = true
    m.userData.shine = envMapIntensity
    return m
  }
  return _mats = { paint: mat(.245, .67, 1.05), trim: mat(.24, .4, .8), wheel: mat(.34, .55, .7) }
}

// Slanted M stripes and the two small chrome letters, facing outwards.
function badge(x, y, z, dir) {
  const parts = [0x4aa8e0, 0x1d3f8f, 0xc9252d].map((c, i) =>
    block(c, x, y, z + dir * i * .017, .004, .036, .015, 0, dir * .34))
  const stroke = (u, v, w, h, a = 0) => parts.push(block(metal, x, y + v, z + dir * u, .004, h, w, 0, dir * a))
  stroke(.052, 0, .007, .035, .18)
  stroke(.063, .004, .007, .025, -.48)
  stroke(.077, .004, .007, .026, .6)
  stroke(.086, 0, .007, .035, .18)
  for (const v of [-.014, 0, .014]) stroke(.111, v, .027, .006)
  stroke(.1, .007, .006, .014)
  stroke(.122, -.007, .006, .014)
  return parts
}

export function playerCar() {
  const car = new THREE.Group(), exterior = new THREE.Group(), parts = [], lamps = [], lights = [], revLights = [], wheels = []
  car.rotation.order = 'YZX'
  parts.push(block(black, 0, .48, 0, 4.7, .56, 1.24),
    // roundels at both ends, and the roof's aerial fin
    roundel(-2.537, 1.036, 0, .051, -Math.PI / 2),
    ...badge(-2.537, 1.023, .485, 1),
    roundel(2.538, .843, 0, .046, Math.PI / 2),
    ball(gloss, -.944, 1.475, 0, .108, .058, .033),
    ...badge(2.546, .665, -.17, -1),
    // the charge flap, on the left front wing
    block(black, 1.04, .84, -.955, .15, .13, .006),
    block(green, 1.04, .84, -.959, .132, .112, .006))
  plate(parts, -2.536, .72, -1)
  plate(parts, 2.538, .415, 1)
  const M = materials(), wheel = wheelGeometry(), caliper = caliperGeometry()
  for (const s of [-1, 1]) {
    shell(parts, s)
    cabin(parts, s)
    nose(parts, lamps, s)
    tail(parts, lights, revLights, s)
    for (const x of [frontAxle, rearAxle]) {
      const pivot = new THREE.Group(), spin = new THREE.Group()
      const rim = mesh(wheel, M.wheel, { shadow: false }), grip = mesh(caliper, M.wheel, { shadow: false })
      pivot.position.set(x, radius, s * .835)
      if (s < 0) rim.rotation.y = grip.rotation.y = Math.PI
      spin.add(rim)
      pivot.add(spin, grip)
      pivot.userData.spin = spin
      exterior.add(pivot)
      wheels.push(pivot)
    }
  }
  const rear = MAT.red.clone()
  rear.userData.noSnow = true
  const reverse = standardMat({ color: 0xdce6f0, emissive: 0xffffff, emissiveIntensity: 0, roughness: .22 })
  reverse.userData.noSnow = true
  const painted = c => Math.abs(c.getAttribute('color').getX(0) - GREEN.r) < 1e-3 && Math.abs(c.getAttribute('color').getY(0) - GREEN.g) < 1e-3
  const fire = createBackfire([-1, 1].flatMap(s => TIPS.map(z => [round(-2.545, TIP_Y, z), TIP_Y, s * z])))
  car.add(...fire.glow)
  const paintMesh = mesh(body(parts.filter(painted)), M.paint)
  const trimMesh = mesh(body(parts.filter(g => !painted(g))), M.trim)
  const rearMesh = new THREE.Mesh(body(lights), rear)
  const revMesh = new THREE.Mesh(body(revLights), reverse)
  const front = new THREE.Mesh(body(lamps), MAT.ledLamp)
  exterior.add(paintMesh, trimMesh, rearMesh, revMesh)
  car.add(front)
  car.add(exterior, fire.mesh)
  Object.assign(car.userData, {
    exterior, rear, reverse, wheels, fire, flames: fire.mesh, glow: fire.glow, materials: M, reflective: Object.values(M),
    damageMeshes: [paintMesh, trimMesh, rearMesh, revMesh, front], damaged: false, brokenFront: false, brokenRear: false,
  })
  addBeams(car, 2.348, .66, .775, false, 2.54, true)
  // Lamp glare faces outside. Keep only the road illumination in the cabin.
  exterior.add(front, ...car.userData.flare)
  return car
}
const GREEN = new THREE.Color(green)

// Snapshot rest geometry once before first crumple, so zero cost until a collision happens.
function ensureRest(car) {
  const meshes = car.userData.damageMeshes
  if (!meshes || car.userData.restGeo) return
  car.userData.restGeo = meshes.map(m => {
    const g = m.geometry
    return {
      pos: new Float32Array(g.attributes.position.array),
      norm: g.attributes.normal ? new Float32Array(g.attributes.normal.array) : null,
      col: g.attributes.color ? new Float32Array(g.attributes.color.array) : null,
    }
  })
}

// Crumple the M5's exterior panels around an impact point (lx, lz in world car units), skewing the nearest wheel
// and darkening scuffed paint. Runs only on impact events, never per frame.
export function damageM5(car, impact, damageState) {
  if (!car?.userData?.damageMeshes || !impact) return
  ensureRest(car)
  const sev = Math.min(1, Math.max(.12, impact.severity ?? .5))
  const halfLen = car.userData.halfLen ?? 2.55
  const roofY = car.userData.roofY ?? 1.24
  // Model space (+X forward, +Z right; car is scaled by CAR_SIZE = 0.9)
  const mx = Math.max(-halfLen, Math.min(halfLen, (impact.lx ?? 2.0) / .9))
  const mz = Math.max(-.98, Math.min(.98, (impact.lz ?? 0) / .9))
  const R = .85 + sev * 1.05, R2 = R * R
  const depth = .14 + sev * .44
  for (const m of car.userData.damageMeshes) {
    const g = m.geometry, pos = g.attributes.position, col = g.attributes.color
    let dirty = false
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
      // Protect cabin roof/glass slightly unless extreme crash
      if (y > roofY && sev < .75) continue
      const dx = x - mx, dy = (y - .68) * .8, dz = z - mz
      const d2 = dx * dx + dy * dy + dz * dz
      if (d2 >= R2) continue
      dirty = true
      const f = (1 - Math.sqrt(d2) / R) ** 1.55
      const w = Math.sin(x * 11.3 + z * 7.7) * .5 + Math.cos(y * 14.9 - x * 8.3) * .5
      const push = f * depth * (.68 + .32 * Math.abs(w))
      // Push inward toward car core, with bonnet/boot buckling slightly upward
      const nx = x - Math.sign(x || mx) * push * (Math.abs(mx) > 1.0 ? 1.0 : .42)
      const nz = z - Math.sign(z || mz) * push * (Math.abs(mz) > .45 ? .9 : .36)
      const buckle = (x > .95 || x < -1.15) && y > .68 ? f * depth * .32 * (.55 + .45 * w) : -f * depth * .08 * w
      const ny = Math.max(.14, y + buckle)
      pos.setXYZ(i, nx, ny, nz)
      if (col && f > .22) {
        const scuff = 1 - Math.min(.62, f * (.42 + .35 * sev))
        col.setXYZ(i, col.getX(i) * scuff, col.getY(i) * scuff, col.getZ(i) * scuff)
      }
    }
    if (dirty) {
      pos.needsUpdate = true
      if (col) col.needsUpdate = true
      g.computeVertexNormals()
    }
  }
  // Skew nearest wheel on heavy impact
  if (sev > .35) {
    let best = null, bestD = Infinity
    for (const wheel of car.userData.wheels) {
      const d = Math.hypot(wheel.position.x - mx, wheel.position.z - mz)
      if (d < bestD) { bestD = d; best = wheel }
    }
    if (best && bestD < 2.2) {
      const side = Math.sign(best.position.z) || 1
      best.rotation.x = Math.max(-.32, Math.min(.32, best.rotation.x + side * sev * .24))
      best.rotation.z = Math.max(-.18, Math.min(.18, best.rotation.z + (best.position.x > 0 ? 1 : -1) * sev * .14))
    }
  }
  car.userData.damaged = true
  if (damageState) {
    car.userData.brokenFront = damageState.front > .45
    car.userData.brokenRear = damageState.rear > .45
  }
}

export function resetM5Damage(car) {
  if (!car?.userData?.damaged) return
  const meshes = car.userData.damageMeshes, rest = car.userData.restGeo
  if (meshes && rest) {
    for (let i = 0; i < meshes.length; i++) {
      const g = meshes[i].geometry, r = rest[i]
      g.attributes.position.array.set(r.pos)
      g.attributes.position.needsUpdate = true
      if (r.norm && g.attributes.normal) { g.attributes.normal.array.set(r.norm); g.attributes.normal.needsUpdate = true }
      if (r.col && g.attributes.color) { g.attributes.color.array.set(r.col); g.attributes.color.needsUpdate = true }
    }
  }
  for (const wheel of car.userData.wheels) wheel.rotation.x = wheel.rotation.z = 0
  car.userData.damaged = false
  car.userData.brokenFront = false
  car.userData.brokenRear = false
}

// distance: front wheel roll (model units); rearDistance: rear wheel roll (differs during RWD/AWD wheelspin);
// box: the gearbox while driven (its last backfire and gear); night: 0..1
export function poseM5(car, distance, steer, braking, box = null, night = 0, rearDistance = distance) {
  const { rear, reverse, wheels, fire, brokenRear, wheelRadius = radius } = car.userData
  rear.emissiveIntensity = brokenRear ? 0 : (braking ? 4 : MAT.red.emissiveIntensity)
  if (reverse) reverse.emissiveIntensity = brokenRear ? 0 : (box?.gear < 0 ? 4.5 : 0)
  for (const wheel of wheels) {
    const isFront = wheel.position.x > 0
    if (isFront) wheel.rotation.y = steer
    wheel.userData.spin.rotation.z -= (isFront ? distance : rearDistance) / wheelRadius
  }
  fire.burn(box?.bangs ? box.bangAge : 1, box?.bangs ?? 0, night, box?.intensity)
  // (less to reflect after dark)
  for (const m of car.userData.reflective) m.envMapIntensity = m.userData.shine * (1 - .82 * night)
}
