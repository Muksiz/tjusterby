// The player's saloon, a BMW M5 (G90) in metallic green with a black roof. +X forward, +Z right, built at its real size
// (5.10 m long). Built once, on first use: the paint and the trim are one mesh each, the body's panels smoothed and its
// nose and tail rounded in plan (round), and all four wheels share one geometry.
import * as THREE from 'three/webgpu'
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { MAT, part, merge, mesh } from '../../world/kit.js'
import { standardMat } from '../../world/material.js'
import { addBeams, amberGlow, noPick } from './lights.js'

const green = 0x0f8f6c, black = 0x0b0e12, gloss = 0x151a21, carbon = 0x22262e
const metal = 0xc3ccd6, glass = 0x16262e, tyre = 0x141518, gold = 0xc89a3a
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
  const lean = Math.max(0, y - .68) * (x > 0 ? .2 : .16)
  return x - Math.sign(x) * t * t * (side ** 3 * (x > 0 ? .3 : .2) + lean * side)
}

// Sections along the car from sill to centreline, swept round each wheel arch.
function shell(parts, s) {
  const sections = []
  function section(x, bottom, width, height) {
    const low = Math.max(bottom + .05, .42), waist = Math.max(low + .06, height - .24)
    sections.push([
      [x, bottom, .62], [x, bottom, width - .07], [x, bottom + .025, width - .012],
      [x, low, width + .008], [x, waist, width - .006], [x, Math.max(waist + .02, height - .1), width - .022],
      [x, height - .04, width - .065], [x, height - .006, width - .14], [x, height + .004, .58],
      [x, height + .036, .43], [x, height + .02, .27], [x, height + .042, 0],
    ])
  }
  function arch(a, h) {
    section(a - .5, .16, .965, h)
    for (let i = 0; i <= 24; i++) {
      const t = i * Math.PI / 24, flare = Math.sin(t)
      section(a - .415 * Math.cos(t), radius + .415 * flare, .97 + .024 * flare, h + .014 * flare)
    }
    section(a + .5, .16, .965, h)
  }
  section(-2.52, .3, .84, 1.06)
  section(-2.47, .23, .9, 1.095)
  section(-2.33, .2, .945, 1.11)
  section(-2.05, .18, .965, 1.105)
  arch(rearAxle, 1.07)
  section(-.6, .16, .945, .995)
  section(0, .16, .94, .985)
  section(.6, .16, .942, .985)
  arch(frontAxle, .95)
  section(2.2, .17, .965, .91)
  section(2.38, .175, .945, .885)
  section(2.47, .19, .92, .865)
  section(2.51, .22, .885, .84)
  for (let i = 1; i < sections.length; i++) {
    const a = sections[i - 1], b = sections[i]
    for (let j = 0; j < a.length - 1; j++) parts.push(panel(j ? green : black, s, a[j], b[j], b[j + 1], a[j + 1]))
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
const ROOF = new THREE.SplineCurve([[-1.9, 1.09], [-1.6, 1.215], [-1.25, 1.35], [-.85, 1.435], [-.3, 1.47],
  [.1, 1.45], [.38, 1.385], [.8, 1.18], [1.22, .975]].map(p => new THREE.Vector2(...p)))

function cabin(parts, s) {
  const line = ROOF.getPoints(32).map(p => [p.x, p.y])
  for (let i = 1; i < line.length; i++) {
    const [x, y] = line[i - 1], [u, v] = line[i], z = side(y), w = side(v), mid = (x + u) / 2
    const pane = mid < -1.05 || mid > .36 ? glass : black
    parts.push(panel(green, s, [x, y, z], [u, v, w], [u, v + .022, w - .075], [x, y + .022, z - .075]),
      panel(pane, s, [x, y + .022, z - .075], [u, v + .022, w - .075], [u, v + .046, w * .5], [x, y + .046, z * .5]),
      panel(pane, s, [x, y + .046, z * .5], [u, v + .046, w * .5], [u, v + .054, 0], [x, y + .054, 0]))
  }
  parts.push(panel(green, s, ...[[-1.9, .96], [1.22, .96], ...line.slice().reverse()].map(([x, y]) => [x, y, side(y)])))
  // three side windows in a gloss black surround, the rear one kinked at its foot
  const window = (c, lift, ...points) => panel(c, s, ...points.map(([x, y]) => [x, y, side(y) + lift]))
  parts.push(
    window(gloss, .008, [-1.42, 1.05], [-1.2, .992], [1.08, .985], [.82, 1.12], [.4, 1.34], [.1, 1.405], [-.3, 1.425], [-.8, 1.4], [-1.15, 1.32], [-1.36, 1.2]),
    window(glass, .017, [-.12, 1.018], [.96, 1.012], [.72, 1.142], [.36, 1.322], [.08, 1.382], [-.12, 1.395]),
    window(glass, .017, [-.98, 1.02], [-.2, 1.018], [-.2, 1.397], [-.77, 1.375], [-.98, 1.338]),
    window(glass, .017, [-1.29, 1.075], [-1.17, 1.025], [-1.06, 1.022], [-1.06, 1.312], [-1.22, 1.22]),
    // a bright strip under the glass
    window(metal, .022, [-1.2, .992], [1.08, .985], [1.07, .997], [-1.21, 1.004]))
  parts.push(
    // mirrors: a green foot, a black stalk and a rounded black cap with its glass
    block(black, .94, 1.0, s * .93, .09, .035, .16),
    ball(green, .9, 1.045, s * .985, .11, .04, .085),
    ball(gloss, .905, 1.09, s * .985, .12, .05, .092),
    block(metal, .79, 1.07, s * .985, .012, .06, .13),
    // flush door handles and the doors' shut lines
    block(black, -.02, .892, s * .958, .2, .045, .012), block(green, -.02, .9, s * .967, .17, .018, .012),
    block(black, -.94, .902, s * .958, .2, .045, .012), block(green, -.94, .91, s * .967, .17, .018, .012),
    block(black, .97, .665, s * .943, .008, .58, .006),
    block(black, -.15, .66, s * .943, .008, .62, .006),
    block(black, -1.0, .72, s * .944, .008, .46, .006, -.18),
    // the sill: a green blade over a black skirt
    block(green, .1, .265, s * .95, 2.1, .06, .05, 0, -s * .35),
    block(carbon, .1, .19, s * .936, 2.14, .09, .055),
    block(black, .1, .14, s * .9, 2.2, .025, .11),
    // the vent behind the front wheel
    panel(black, s, [1.08, .74, .949], [1.02, .74, .949], [.99, .46, .949], [1.1, .5, .949]),
    block(metal, 1.035, .62, s * .953, .012, .2, .006, -.12),
    // a wiper on the windscreen
    block(black, .98, 1.14, s * .22, .012, .012, .5, 0, 0, s * .5))
}

function nose(parts, lamps, s) {
  // Wide, eight-cornered kidneys meeting in the middle, in bright surrounds.
  const outline = [[.022, .762], [.095, .812], [.35, .805], [.44, .728], [.355, .548], [.285, .508], [.085, .505], [.022, .552]]
  const grille = (x, inset) => outline.map(([z, y]) => [x, .66 + (y - .66) * inset, .23 + (z - .23) * inset])
  const face = (c, x, ...points) => panel(c, s, ...points.map(([z, y]) => [x, y, z]))
  parts.push(panel(metal, s, ...grille(2.52, 1)), panel(black, s, ...grille(2.529, .88)))
  for (let i = 0; i < 5; i++) parts.push(block(carbon, 2.534, .576 + i * .042, s * .232, .008, .011, .33))
  for (let i = 0; i < 2; i++) parts.push(block(gloss, 2.537, .66, s * (.15 + i * .16), .006, .2, .012))
  parts.push(
    // headlight housings: a dark lens with two upright running lights, each with its foot
    face(gloss, 2.522, [.47, .8], [.63, .822], [.84, .826], [.865, .79], [.8, .722], [.55, .712]),
    face(metal, 2.527, [.5, .724], [.78, .734], [.775, .742], [.505, .732]),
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
    lamps.push(block(0xffffff, 2.536, .775, s * z, .008, .072, .015, 0, s * .2),
      block(0xffffff, 2.536, .737, s * (z + .032), .008, .012, .062))
    parts.push(disc(0x394b60, 2.53, .775, s * (z + .055), .026, .008, Math.PI / 2),
      disc(metal, 2.536, .775, s * (z + .055), .011, .006, Math.PI / 2))
  }
}

// where the four exhaust tips are (z, each side), and their height
const TIPS = [.47, .64], TIP_Y = .29

function tail(parts, lights, s) {
  parts.push(
    // slim lamps wrapping the corners, the lip on the boot, the diffuser and the tail pipes
    panel(gloss, s, [-2.53, 1.0, .87], [-2.53, 1.0, .25], [-2.53, .9, .3], [-2.53, .885, .85]),
    panel(0x8a1028, s, [-2.524, .9, .855], [-2.33, .93, .952], [-2.33, .985, .952], [-2.524, .995, .86]),
    block(gloss, -2.45, 1.14, s * .41, .13, .025, .82, -.16),
    panel(carbon, s, [-2.524, .47, 0], [-2.524, .2, 0], [-2.524, .2, .8], [-2.524, .47, .86]),
    block(black, -2.475, .162, s * .43, .146, .045, .86),
    block(0x7c0f1c, -2.536, .47, s * .74, .01, .025, .17))
  for (const z of [.11, .27]) parts.push(block(black, -2.515, .22, s * z, .05, .13, .016))
  lights.push(
    block(0xffffff, -2.541, .962, s * .59, .008, .022, .5),
    block(0xffffff, -2.541, .93, s * .815, .008, .06, .03),
    block(0xffffff, -2.541, .93, s * .62, .008, .009, .34))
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
    part(new THREE.TorusGeometry(.262, .013, 8, 36), metal, { z: .135 }),
    disc(black, 0, 0, -.03, .265, .02),
    disc(0x6d737c, 0, 0, .035, .2, .02),
    disc(gloss, 0, 0, .12, .068, .045),
    disc(metal, 0, 0, .146, .034, .008),
    disc(0x1668c4, 0, 0, .151, .024, .004),
  ]
  for (let i = 0; i < 7; i++) {
    const at = g => g.rotateZ(i * Math.PI * 2 / 7)
    parts.push(at(block(gloss, .085, 0, .127, .07, .046, .028)))
    for (const k of [-1, 1]) parts.push(
      at(block(gloss, .185, k * .033, .127, .158, .022, .024, k * .34)),
      at(block(metal, .185, k * .033, .1415, .15, .007, .004, k * .34)))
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
    k += 190 * Math.exp(-(((v - .54) / .035) ** 2))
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
  return _mats = { paint: mat(.2, .68, 1.25), trim: mat(.24, .4, .8), wheel: mat(.34, .55, .7) }
}

// the flames from the four tips, drawn as one mesh
function flames() {
  const parts = []
  for (const s of [-1, 1]) for (const z of TIPS) {
    const x = round(-2.545, TIP_Y, z)
    for (const [c, r, len] of [[0xff5a10, .06, .46], [0xffc94a, .042, .3], [0xbfe0ff, .026, .13]]) {
      parts.push(part(new THREE.ConeGeometry(r, len, 9, 1, true).rotateZ(Math.PI / 2).translate(-len / 2, 0, 0), c, { x, y: TIP_Y, z: s * z }))
    }
  }
  const geo = merge(parts)
  // (from the tips: scaling the mesh stretches them backwards from there)
  const from = round(-2.545, TIP_Y, .555)
  geo.translate(-from, 0, 0)
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .85, depthWrite: false, side: THREE.DoubleSide }))
  m.position.x = from
  m.scale.setScalar(1e-4)
  m.raycast = () => {}
  return m
}

// the light a backfire throws after dark: a glow round the tips and a pool of it on the road behind
function fireGlow() {
  const map = amberGlow()
  const look = { map, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial(look))
  halo.position.set(-2.75, TIP_Y, 0)
  halo.scale.set(2.8, 1.5, 1)
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial(look))
  pool.position.set(-3.2, .06, 0)
  halo.raycast = pool.raycast = noPick
  return [halo, pool]
}

export function playerCar() {
  const car = new THREE.Group(), parts = [], lamps = [], lights = [], wheels = []
  car.rotation.order = 'YZX'
  parts.push(block(black, 0, .48, 0, 4.7, .56, 1.24),
    // roundels at both ends, and the roof's aerial fin
    disc(metal, -2.532, 1.04, 0, .056, .008, Math.PI / 2),
    disc(0x1668c4, -2.54, 1.04, 0, .04, .006, Math.PI / 2),
    disc(metal, 2.524, .84, 0, .047, .008, Math.PI / 2),
    disc(0xf2f4f6, 2.532, .84, 0, .036, .004, Math.PI / 2),
    block(0x1668c4, 2.537, .854, -.014, .004, .026, .026), block(0x1668c4, 2.537, .826, .014, .004, .026, .026),
    ball(gloss, -1.18, 1.452, 0, .14, .05, .025),
    // the M5 badge's stripes on the right kidney
    block(0x4aa8e0, 2.546, .665, .2, .004, .028, .018),
    block(0x1d3f8f, 2.546, .665, .22, .004, .028, .018),
    block(0xc9252d, 2.546, .665, .24, .004, .028, .018),
    block(metal, 2.546, .665, .29, .004, .028, .055),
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
    tail(parts, lights, s)
    for (const x of [frontAxle, rearAxle]) {
      const pivot = new THREE.Group(), spin = new THREE.Group()
      const rim = mesh(wheel, M.wheel, { shadow: false }), grip = mesh(caliper, M.wheel, { shadow: false })
      pivot.position.set(x, radius, s * .835)
      if (s < 0) rim.rotation.y = grip.rotation.y = Math.PI
      spin.add(rim)
      pivot.add(spin, grip)
      pivot.userData.spin = spin
      car.add(pivot)
      wheels.push(pivot)
    }
  }
  const rear = MAT.red.clone()
  rear.userData.noSnow = true
  const painted = c => Math.abs(c.getAttribute('color').getX(0) - GREEN.r) < 1e-3 && Math.abs(c.getAttribute('color').getY(0) - GREEN.g) < 1e-3
  const fire = flames(), glow = fireGlow()
  car.add(...glow)
  car.add(mesh(body(parts.filter(painted)), M.paint), mesh(body(parts.filter(g => !painted(g))), M.trim),
    new THREE.Mesh(body(lamps), MAT.ledLamp), new THREE.Mesh(body(lights), rear), fire)
  Object.assign(car.userData, { rear, wheels, flames: fire, glow, materials: M })
  addBeams(car, 2.348, .66, .775, false, 2.54)
  return car
}
const GREEN = new THREE.Color(green)

// distance: rolled since last time (model units); flame: 0..1, how strong the backfire burns now; night: 0..1
export function poseM5(car, distance, steer, braking, flame = 0, night = 0) {
  const { rear, wheels, flames, materials } = car.userData
  rear.emissiveIntensity = braking ? 4 : MAT.red.emissiveIntensity
  for (const wheel of wheels) {
    if (wheel.position.x > 0) wheel.rotation.y = steer
    wheel.userData.spin.rotation.z -= distance / radius
  }
  // (never hidden, only shrunk to nothing: its shader is then ready before the first backfire)
  // (after dark they reach further, burn solid and light up what is round them)
  if (flame > 0) flames.scale.set(flame * (.7 + .5 * Math.random()) * (1 + .5 * night), (.8 + .4 * flame) * (1 + .35 * night), 1 + .35 * night)
  else flames.scale.setScalar(1e-4)
  flames.material.opacity = .75 + .25 * night
  for (const g of car.userData.glow) g.material.opacity = flame * night
  // (less to reflect after dark)
  for (const m of Object.values(materials)) m.envMapIntensity = m.userData.shine * (1 - .82 * night)
}
