// The player's two-door. +X forward, +Z right. Build once on first use, with
// the trim batched into the shell and a single shared geometry for all four wheels.
import * as THREE from 'three/webgpu'
import { MAT, part, merge, mesh } from '../../world/kit.js'
import { addBeams } from './lights.js'

const blue = 0x1261cf, edge = 0x348aec, shadow = 0x103b85, black = 0x10141b
const carbon = 0x242932, metal = 0xa2adb9, glass = 0x203445, tyre = 0x191a1e
const radius = .35, axle = 1.35
const block = (c, x, y, z, w, h, d, rz = 0, rx = 0) =>
  part(new THREE.BoxGeometry(w, h, d), c, { x, y, z, rz, rx })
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
    const lip = bottom > .18 ? .018 : 0
    sections.push([
      [x, bottom, .62], [x, bottom, width - .025 + lip], [x, bottom + .035, width + lip],
      [x, .78 + (height - .9) * .75, width], [x, height - .065, width - .025],
      [x, height, width - .13], [x, height - .012, .57], [x, height + .014, .46],
      [x, height + .025, 0],
    ])
  }
  section(-2.24, .21, .83, .95)
  section(-2.13, .16, .955, .96)
  for (const a of [-axle, axle]) {
    const h = a < 0 ? .94 : .86
    section(a - .405, .15, .965, h)
    for (let i = 0; i <= 16; i++) {
      const t = i * Math.PI / 16
      section(a - .395 * Math.cos(t), radius + .395 * Math.sin(t), .97 + .03 * Math.sin(t), h + .025 * Math.sin(t))
    }
    section(a + .405, .15, .965, h)
    if (a < 0) section(0, .15, .925, .89)
  }
  section(2.11, .15, .94, .8)
  section(2.24, .16, .83, .765)
  const colors = [black, shadow, blue, edge, blue, blue, edge, blue]
  for (let i = 1; i < sections.length; i++) {
    const a = sections[i - 1], b = sections[i]
    colors.forEach((c, j) => parts.push(panel(c, s, a[j], b[j], b[j + 1], a[j + 1])))
  }
  for (const row of [sections[0], sections.at(-1)]) {
    const outline = [[row[0][0], row[0][1], 0], ...row.slice(1)]
    if (row === sections.at(-1)) outline.reverse()
    parts.push(panel(blue, s, ...outline))
  }
}

function cabin(parts, s) {
  // Rear glass, black roof and raked windscreen with painted rails.
  const stations = [
    [-1.76, .95, .825], [-1.41, 1.105, .775], [-.91, 1.316, .694],
    [-.56, 1.353, .68], [.02, 1.337, .685], [.26, 1.284, .7], [.97, .87, .83],
  ]
  const panes = [glass, 0x304858, carbon, carbon, carbon, 0x395366]
  for (let i = 1; i < stations.length; i++) {
    const [x, y, z] = stations[i - 1], [u, v, w] = stations[i]
    const a = [x, y, z], b = [u, v, w], c = [u, v + .02, w - .08], d = [x, y + .02, z - .08]
    parts.push(panel(blue, s, a, b, c, d),
      panel(panes[i - 1], s, d, c, [u, v + .04, 0], [x, y + .04, 0]))
    const base = ([px, py, pz]) => [px, .81, pz + (py - .81) * .41]
    const side = i <= 2 ? blue : i === 3 ? 0x192a3b : glass
    parts.push(panel(side, s, base(a), base(b), b, a))
  }
  parts.push(
    panel(0x192a3b, s, [-1.26, .955, .848], [-.91, .923, .862], [-.91, 1.316, .694], [-1.307, 1.07, .815]),
    block(black, -.565, 1.11, s * .784, .061, .485, .021, 0, -s * .39),
    block(blue, .622, 1.07, s * .769, .863, .049, .076, -.528, -s * .16),
    block(carbon, .68, .952, s * .945, .086, .064, .254, 0, s * .26),
    part(new THREE.SphereGeometry(1, 12, 8), black, { x: .66, y: 1, z: s * 1.075, sx: .103, sy: .075, sz: .146 }),
    block(metal, .584, 1, s * 1.078, .017, .077, .18),
    block(black, -.53, .765, s * .958, .182, .044, .024),
    block(edge, -.53, .774, s * .974, .156, .022, .018),
    block(carbon, 0, .143, s * .943, 1.93, .058, .092),
    block(shadow, 0, .22, s * .937, 1.88, .096, .058),
    block(black, .835, .521, s * .962, .085, .322, .024, -.29),
    block(metal, .791, .651, s * .977, .19, .023, .017))
}

function nose(parts, lamps, s) {
  // Clipped kidney surrounds, upright slats and paired angular running lights.
  function grille(x, inset) {
    return [[.061, .723], [.38, .713], [.406, .635], [.32, .474], [.068, .474], [.025, .69]]
      .map(([z, y]) => [x, .6 + (y - .6) * inset, .211 + (z - .211) * inset])
  }
  parts.push(panel(metal, s, ...grille(2.25, 1)), panel(black, s, ...grille(2.255, .89)),
    block(black, 2.24, .29, s * .254, .039, .179, .513),
    block(carbon, 2.24, .315, s * .695, .047, .223, .259),
    block(black, 2.24, .622, s * .625, .04, .144, .423),
    block(black, 2.183, .133, s * .44, .269, .05, .885))
  for (let i = 0; i < 6; i++) parts.push(block(0x444953, 2.261, .6, s * (.087 + i * .046), .016, .199, .013))
  for (let i = 0; i < 3; i++) parts.push(block(black, 2.27, .255 + .057 * i, s * .695, .024, .023, .247))
  for (const z of [.526, .711]) {
    parts.push(disc(0x405265, 2.266, .631, s * z, .052, .017, Math.PI / 2))
    lamps.push(block(0xffffff, 2.28, .583, s * z, .016, .022, .113))
    for (const k of [-1, 1]) lamps.push(block(0xffffff, 2.28, .614, s * (z + k * .063), .016, .075, .021, 0, s * k * .32))
  }
}

function tail(parts, lights, s) {
  parts.push(
    block(black, -2.242, .759, s * .565, .034, .16, .536),
    block(0x7d0f23, -2.263, .765, s * .568, .014, .136, .508),
    panel(0x86122a, s, [-2.276, .7, .82], [-2.13, .714, .962], [-2.13, .824, .962], [-2.276, .832, .82]),
    panel(0x86122a, s, [-2.13, .714, .962], [-1.944, .777, .972], [-1.944, .82, .972], [-2.13, .824, .962]),
    block(metal, -2.276, .739, s * .421, .015, .027, .159),
    block(carbon, -2.218, .243, s * .445, .141, .197, .89),
    block(0xad1121, -2.25, .446, s * .74, .03, .038, .168),
    block(black, -2.155, 1.002, s * .405, .148, .063, .819, -.16))
  lights.push(panel(0xffffff, s, [-2.289, .792, .812], [-2.13, .79, .966], [-2.13, .812, .966], [-2.289, .82, .812]),
    block(0xffffff, -2.28, .806, s * .57, .018, .029, .492),
    block(0xffffff, -2.28, .767, s * .787, .019, .096, .037),
    block(0xffffff, -2.28, .72, s * .692, .019, .023, .218))
  for (const z of [.467, .625]) parts.push(
    disc(metal, -2.29, .253, s * z, .074, .131, Math.PI / 2),
    disc(black, -2.357, .253, s * z, .058, .008, Math.PI / 2))
  for (const z of [.12, .316, .794]) parts.push(block(black, -2.21, .159, s * z, .252, .126, .023, .16))
}

function wheelGeometry() {
  const parts = [disc(tyre, 0, 0, 0, radius, .261), disc(metal, 0, 0, .132, .268, .014),
    disc(black, 0, 0, .141, .252, .009), disc(0x656972, 0, 0, .147, .197, .008),
    disc(0xb22a19, 0, 0, .156, .102, .01),
    disc(carbon, 0, 0, .179, .063, .034), disc(blue, 0, 0, .2, .032, .01)]
  for (let i = 0; i < 5; i++) {
    const t = i * Math.PI * .4
    for (const s of [-1, 1]) parts.push(
      block(metal, .15, .029 * s, .174, .222, .023, .024, .23 * s).rotateZ(t))
    parts.push(disc(metal, .048, 0, .198, .008, .01).rotateZ(t))
  }
  return merge(parts)
}

// Small reflective plate, TJ-331. Strokes share the body draw call.
function plate(parts) {
  const segments = [[0, 1, 4, 1], [0, 0, 4, 1], [0, -1, 4, 1], [1, .5, 1, 3], [1, -.5, 1, 3], [0, 0, 1, 5]]
  const glyphs = [[0, 5], [2, 3, 4], [1], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4], [5]]
  glyphs.forEach((glyph, i) => {
    for (const index of glyph) {
      const [x, y, w, h] = segments[index]
      parts.push(block(black, -2.28, .534 + .036 * y, -.147 + .067 * i + .021 * x, .01, .018 * h, .012 * w))
    }
  })
}

export function playerCar() {
  const car = new THREE.Group(), parts = [], lamps = [], lights = [], wheels = []
  car.rotation.order = 'YZX'
  parts.push(block(black, 0, .45, 0, 4.36, .572, 1.26),
    block(black, -2.246, .534, 0, .037, .182, .554),
    block(0xe2e6df, -2.269, .534, 0, .014, .143, .503),
    block(blue, -2.28, .534, -.221, .012, .143, .05),
    disc(metal, -2.26, .821, 0, .061, .055, Math.PI / 2),
    disc(blue, -2.292, .821, 0, .043, .013, Math.PI / 2))
  plate(parts)
  const wheel = wheelGeometry()
  for (const s of [-1, 1]) {
    shell(parts, s)
    cabin(parts, s)
    nose(parts, lamps, s)
    tail(parts, lights, s)
    for (const x of [axle, -axle]) {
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
  addBeams(car, 2.08, .62, .62, false, 2.3)
  return car
}

export function poseCoupe(car, distance, steer, braking) {
  car.userData.rear.emissiveIntensity = braking ? 4 : MAT.red.emissiveIntensity
  for (const wheel of car.userData.wheels) {
    if (wheel.position.x > 0) wheel.rotation.y = steer
    wheel.rotation.z -= distance / radius
  }
}
