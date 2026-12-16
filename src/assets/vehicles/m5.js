// The player's saloon, a BMW M5 (G90) in green with a black roof. +X forward, +Z right, built at its real size
// (5.10 m long). Build once on first use, with the trim batched into the shell and a single shared geometry for all
// four wheels.
import * as THREE from 'three/webgpu'
import { MAT, part, merge, mesh } from '../../world/kit.js'
import { addBeams } from './lights.js'

const green = 0x0d7a60, edge = 0x1c9a79, shadow = 0x08503f, black = 0x10141b
const carbon = 0x20242c, metal = 0xb4bec8, glass = 0x1d3038, tyre = 0x17181b
const radius = .36, frontAxle = 1.6, rearAxle = -1.406
const block = (c, x, y, z, w, h, d, rz = 0, rx = 0, ry = 0) =>
  part(new THREE.BoxGeometry(w, h, d), c, { x, y, z, rz, rx, ry })
const disc = (c, x, y, z, r, depth, ry = 0) =>
  part(new THREE.CylinderGeometry(r, r, depth, 32).rotateX(Math.PI / 2), c, { x, y, z, ry })

// Mirror a polygon on the right half, reversing its winding on the left.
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

// Transverse sections from sill to centreline. Sweep the lower edge around
// each tyre, returning it into the dark wheel well beneath the shoulder.
function shell(parts, s) {
  const sections = []
  function section(x, bottom, width, height) {
    const lip = bottom > .18 ? .014 : 0
    sections.push([
      [x, bottom, .65], [x, bottom, width - .025 + lip], [x, bottom + .03, width + lip],
      [x, .84 + (height - 1) * .6, width], [x, height - .055, width - .03],
      [x, height, width - .13], [x, height - .012, .6], [x, height + .014, .48],
      [x, height + .022, 0],
    ])
  }
  function arch(a, h) {
    section(a - .445, .16, .97, h)
    for (let i = 0; i <= 16; i++) {
      const t = i * Math.PI / 16
      section(a - .435 * Math.cos(t), radius + .435 * Math.sin(t), .965 + .02 * Math.sin(t), h + .012 * Math.sin(t))
    }
    section(a + .445, .16, .97, h)
  }
  section(-2.52, .24, .86, 1.085)
  section(-2.38, .2, .94, 1.11)
  arch(rearAxle, 1.07)
  section(-.6, .16, .945, .99)
  section(.6, .16, .945, .99)
  arch(frontAxle, .945)
  section(2.34, .17, .96, .885)
  section(2.51, .18, .89, .85)
  const colors = [black, shadow, green, edge, green, green, edge, green]
  for (let i = 1; i < sections.length; i++) {
    const a = sections[i - 1], b = sections[i]
    colors.forEach((c, j) => parts.push(panel(c, s, a[j], b[j], b[j + 1], a[j + 1])))
  }
  for (const row of [sections[0], sections.at(-1)]) {
    const outline = [[row[0][0], row[0][1], 0], ...row.slice(1)]
    if (row === sections.at(-1)) outline.reverse()
    parts.push(panel(green, s, ...outline))
  }
}

// the side of the glasshouse leans in: its half-width at height y
const side = y => .915 - (y - .97) * .45

function cabin(parts, s) {
  // Rear window, black roof and raked windscreen with painted rails.
  const stations = [
    [-1.84, 1.1], [-1.32, 1.34], [-.85, 1.45], [-.25, 1.47], [.3, 1.435], [1.2, .975],
  ].map(([x, y]) => [x, y, side(y)])
  const panes = [glass, 0x2c444c, black, black, 0x34545c]
  for (let i = 1; i < stations.length; i++) {
    const [x, y, z] = stations[i - 1], [u, v, w] = stations[i]
    const a = [x, y, z], b = [u, v, w], c = [u, v + .02, w - .08], d = [x, y + .02, z - .08]
    parts.push(panel(green, s, a, b, c, d),
      panel(panes[i - 1], s, d, c, [u, v + .04, 0], [x, y + .04, 0]))
  }
  parts.push(panel(green, s, ...[[-1.84, .97], [1.2, .97], ...stations.slice().reverse()].map(([x, y]) => [x, y, side(y)])))
  // three side windows over the black surround, the rear one kinked at its foot
  const window = (c, lift, ...points) => panel(c, s, ...points.map(([x, y]) => [x, y, side(y) + lift]))
  parts.push(
    window(black, .004, [-1.37, 1.045], [-1.16, .995], [1.02, .985], [.31, 1.382], [-.3, 1.42], [-.83, 1.4], [-1.22, 1.31]),
    window(glass, .008, [-.12, 1.02], [.93, 1.012], [.29, 1.362], [-.12, 1.388]),
    window(0x182830, .008, [-.97, 1.022], [-.2, 1.02], [-.2, 1.39], [-.82, 1.375], [-.97, 1.34]),
    window(glass, .008, [-1.27, 1.07], [-1.15, 1.028], [-1.06, 1.023], [-1.06, 1.318], [-1.19, 1.274]))
  parts.push(
    // mirrors
    block(black, .93, 1.015, s * .935, .1, .055, .15),
    part(new THREE.SphereGeometry(1, 12, 8), black, { x: .91, y: 1.075, z: s * .985, sx: .12, sy: .072, sz: .092 }),
    // flush door handles and the doors' shut lines
    block(black, -.02, .895, s * .963, .19, .038, .012), block(edge, -.02, .907, s * .969, .17, .012, .012),
    block(black, -.93, .905, s * .963, .19, .038, .012), block(edge, -.93, .917, s * .969, .17, .012, .012),
    block(shadow, .98, .66, s * .947, .012, .6, .008),
    block(shadow, -.15, .66, s * .947, .012, .62, .008),
    block(shadow, -1.0, .72, s * .947, .012, .46, .008, -.18),
    // sill: a green blade over black
    block(green, .1, .262, s * .955, 2.14, .072, .058),
    block(carbon, .1, .18, s * .942, 2.14, .1, .056),
    // the hood's creases
    block(edge, 1.77, .965, s * .33, 1.12, .022, .022, -.062, 0, s * .1))
}

function nose(parts, lamps, s) {
  // Wide, eight-cornered kidneys meeting in the middle, in bright surrounds.
  const outline = [[.035, .755], [.11, .8], [.37, .79], [.45, .71], [.34, .535], [.27, .5], [.08, .5], [.035, .545]]
  const grille = (x, inset) => outline.map(([z, y]) => [x, .65 + (y - .65) * inset, .235 + (z - .235) * inset])
  parts.push(panel(metal, s, ...grille(2.522, 1)), panel(black, s, ...grille(2.528, .86)))
  for (let i = 0; i < 3; i++) parts.push(block(carbon, 2.532, .585 + i * .06, s * .235, .012, .016, .3))
  parts.push(
    // headlight housings, each with two upright running lights
    panel(black, s, [2.518, .805, .47], [2.518, .815, .87], [2.518, .725, .84], [2.518, .715, .53]),
    // the lower intake: a middle mouth with a fin at each side, and the outer breathers
    panel(black, s, [2.524, .445, 0], [2.524, .445, .6], [2.524, .2, .75], [2.524, .2, 0]),
    panel(black, s, [2.524, .47, .72], [2.524, .5, .86], [2.524, .24, .875], [2.524, .22, .8]),
    block(carbon, 2.532, .328, s * .65, .024, .29, .04, 0, -s * .54),
    block(metal, 2.534, .27, s * .575, .018, .15, .07, 0, -s * .3),
    block(metal, 2.534, .29, s * .04, .018, .2, .022),
    // splitter, ending where the car does
    block(black, 2.415, .148, s * .43, .266, .042, .86))
  for (const z of [.6, .75]) {
    lamps.push(block(0xffffff, 2.536, .765, s * z, .012, .07, .018, 0, s * .22),
      block(0xffffff, 2.536, .732, s * (z + .035), .012, .014, .07))
    parts.push(disc(0x46586c, 2.522, .768, s * (z + .055), .028, .012, Math.PI / 2))
  }
}

function tail(parts, lights, s) {
  parts.push(
    // slim lamps wrapping the corners, the lip on the boot, the diffuser and four tail pipes
    block(black, -2.525, .945, s * .59, .016, .1, .52),
    panel(0x86122a, s, [-2.522, .91, .855], [-2.34, .93, .945], [-2.34, .99, .945], [-2.522, .99, .855]),
    block(black, -2.45, 1.128, s * .4, .14, .035, .8, -.14),
    block(carbon, -2.5, .33, s * .42, .06, .24, .84),
    block(black, -2.45, .175, s * .42, .15, .06, .84),
    block(black, -2.5, .2, s * .2, .08, .14, .022))
  lights.push(
    block(0xffffff, -2.537, .962, s * .6, .012, .026, .48),
    block(0xffffff, -2.537, .925, s * .81, .012, .07, .035))
  for (const z of [.47, .63]) parts.push(
    disc(metal, -2.513, .29, s * z, .068, .07, Math.PI / 2),
    disc(black, -2.546, .29, s * z, .052, .004, Math.PI / 2))
}

// A dark wheel with ten thin spokes inside a bright rim.
function wheelGeometry() {
  const parts = [disc(tyre, 0, 0, 0, radius, .28), disc(metal, 0, 0, .142, .278, .012),
    disc(black, 0, 0, .149, .258, .008), disc(0x4a4e57, 0, 0, .152, .19, .006),
    disc(carbon, 0, 0, .17, .07, .03), disc(metal, 0, 0, .186, .034, .008),
    disc(0x1668c4, 0, 0, .191, .018, .005)]
  for (let i = 0; i < 10; i++) parts.push(block(0x707782, .155, 0, .164, .19, .024, .018).rotateZ(i * Math.PI / 5))
  return merge(parts)
}

// Reflective plates reading TJ-255, at the back and the front. Strokes share the body draw call.
function plate(parts, x, y, dir) {
  const segments = [[0, 1, 4, 1], [0, 0, 4, 1], [0, -1, 4, 1], [1, .5, 1, 3], [1, -.5, 1, 3], [0, 0, 1, 5], [-1, .5, 1, 3], [-1, -.5, 1, 3]]
  const two = [0, 1, 2, 3, 7], five = [0, 1, 2, 4, 6]
  const glyphs = [[0, 5], [2, 3, 4], [1], two, five, five]
  parts.push(block(0xe2e6df, x, y, 0, .012, .122, .5),
    block(0x1548a8, x + dir * .004, y, dir * .225, .012, .122, .05))
  glyphs.forEach((glyph, i) => {
    for (const index of glyph) {
      const [u, v, w, h] = segments[index]
      // (dir 1 faces forward, where the text reads towards -z)
      parts.push(block(black, x + dir * .009, y + .03 * v, -dir * (-.165 + .065 * i + .018 * u), .006, .015 * h, .01 * w))
    }
  })
}

export function playerCar() {
  const car = new THREE.Group(), parts = [], lamps = [], lights = [], wheels = []
  car.rotation.order = 'YZX'
  parts.push(block(black, 0, .48, 0, 4.9, .6, 1.3),
    block(black, -2.524, .72, 0, .012, .16, .56),
    // roundels at both ends and on the roof's aerial fin
    disc(metal, -2.526, 1.035, 0, .055, .012, Math.PI / 2),
    disc(0x1668c4, -2.534, 1.035, 0, .038, .008, Math.PI / 2),
    disc(metal, 2.515, .835, 0, .045, .012, Math.PI / 2),
    disc(0x1668c4, 2.523, .835, 0, .031, .008, Math.PI / 2),
    block(black, -1.12, 1.45, 0, .22, .07, .04, .15),
    // the M5 badge's stripes on the right kidney
    block(0x4aa8e0, 2.538, .665, .22, .006, .028, .018),
    block(0x1d3f8f, 2.538, .665, .24, .006, .028, .018),
    block(0xc9252d, 2.538, .665, .26, .006, .028, .018),
    block(metal, 2.538, .665, .31, .006, .028, .055),
    // the charge flap, on the left front wing
    block(shadow, 1.02, .84, -.966, .15, .13, .008),
    block(green, 1.02, .84, -.969, .128, .108, .008))
  plate(parts, -2.536, .72, -1)
  plate(parts, 2.536, .415, 1)
  const wheel = wheelGeometry()
  for (const s of [-1, 1]) {
    shell(parts, s)
    cabin(parts, s)
    nose(parts, lamps, s)
    tail(parts, lights, s)
    for (const x of [frontAxle, rearAxle]) {
      const pivot = new THREE.Group(), rim = mesh(wheel, MAT.vcShiny, { shadow: false })
      pivot.position.set(x, radius, s * .835)
      if (s < 0) rim.rotation.y = Math.PI
      pivot.add(rim)
      car.add(pivot)
      wheels.push(pivot)
    }
  }
  const rear = MAT.red.clone()
  car.userData.rear = rear
  car.add(mesh(merge(parts), MAT.vcShiny), new THREE.Mesh(merge(lamps), MAT.ledLamp), new THREE.Mesh(merge(lights), rear))
  car.userData.wheels = wheels
  addBeams(car, 2.348, .68, .765, false, 2.56)
  return car
}

export function poseM5(car, distance, steer, braking) {
  car.userData.rear.emissiveIntensity = braking ? 4 : MAT.red.emissiveIntensity
  for (const wheel of car.userData.wheels) {
    if (wheel.position.x > 0) wheel.rotation.y = steer
    wheel.rotation.z -= distance / radius
  }
}
