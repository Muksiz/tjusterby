// The player's second car, a Toyota GR Supra (A90) in metallic baby blue with a double-bubble roof and ducktail.
// +X forward, +Z right, built at its real size (4.38 m long, 1.85 m wide, 1.29 m tall). Built once on first use:
// the paint and trim are one mesh each, body panels smoothed and nose/tail rounded in plan, all four wheels share
// one geometry, and reflections match the M5's studio shine.
import * as THREE from 'three/webgpu'
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { MAT, part, merge, mesh } from '../../world/kit.js'
import { standardMat } from '../../world/material.js'
import { addBeams } from './lights.js'
import { createBackfire } from './backfire.js'

// Baby blue metallic paint (sRGB vertex colour shaded by high-metalness clearcoat envMap, matching the M5's shine)
const babyBlue = 0x72c5f4, black = 0x0b0e12, gloss = 0x151a21, carbon = 0x22262e
const metal = 0xc8d2dc, glass = 0x1d3140, tyre = 0x141518, caliperRed = 0xd4222a, amber = 0xd97a16
const radius = .338, frontAxle = 1.28, rearAxle = -1.19, END = 2.19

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

// Sculpted A90 plan-view taper: sweeping nose cone curving back cleanly to the corners and muscular rounded tail.
export function roundSupra(x, y, z) {
  const t = Math.min(1, Math.max(0, (Math.abs(x) - 1.42) / (END - 1.42))), side = Math.min(1, Math.abs(z) / .94)
  const lean = Math.max(0, y - .56) * (x > 0 ? .22 : .14)
  return x - Math.sign(x) * t * t * (side ** 2.6 * (x > 0 ? .31 : .21) + lean * side)
}

// Sections along the car from sill to centreline, swept round each wheel arch with pinched coupe waist and wide rear haunches.
function shell(parts, s) {
  const sections = []
  function section(x, bottom, width, height, haunch = 0, crown = .018) {
    const low = Math.max(bottom + .05, .36), waist = Math.max(low + .06, height - .21)
    sections.push([
      [x, bottom, .54], [x, bottom, width - .06], [x, bottom + .022, width - .01],
      [x, low, width + .012], [x, waist, width + haunch], [x, Math.max(waist + .02, height - .095), width - .028 + haunch * .6],
      [x, height - .036, width - .085], [x, height - .004, width - .175], [x, height + .01, .52],
      [x, height + crown * 1.1, .36], [x, height + crown * .7, .2], [x, height + crown * .9, 0],
    ])
  }
  function arch(a, baseW, h, rear = false) {
    section(a - .44, .135, baseW, h, rear ? .02 : 0)
    for (let i = 0; i <= 24; i++) {
      const t = i * Math.PI / 24, flare = Math.sin(t)
      const fw = baseW + (rear ? .038 : .026) * flare
      section(a - .368 * Math.cos(t), radius + .368 * flare, fw, h + (rear ? .024 : .014) * flare, rear ? .028 * flare : .008 * flare)
    }
    section(a + .44, .135, baseW - (rear ? .03 : 0), h - (rear ? .02 : .005), rear ? .01 : 0)
  }
  // Rear bumper & upswept ducktail deck
  section(-2.18, .28, .79, .91, 0, .024)
  section(-2.13, .22, .86, .955, .008, .03)
  section(-2.0, .17, .915, .97, .016, .025)
  section(-1.76, .15, .93, .955, .022, .018)
  // Muscular rear haunch over rear axle
  arch(rearAxle, .915, .925, true)
  // Pinched Coke-bottle coupe waist & long doors
  section(-.58, .135, .86, .875, -.012, .012)
  section(-.15, .135, .85, .862, -.016, .012)
  section(.35, .135, .862, .865, -.01, .014)
  section(.72, .135, .885, .862, 0, .016)
  // Long front clamshell fender & front axle
  arch(frontAxle, .895, .845, false)
  // Low swooping nose cone
  section(1.82, .145, .885, .79, 0, .02)
  section(1.98, .15, .855, .745, 0, .022)
  section(2.1, .165, .815, .685, 0, .022)
  section(2.16, .195, .755, .625, 0, .02)

  for (let i = 1; i < sections.length; i++) {
    const a = sections[i - 1], b = sections[i]
    for (let j = 0; j < a.length - 1; j++) parts.push(panel(j ? babyBlue : black, s, a[j], b[j], b[j + 1], a[j + 1]))
  }
  // Coupe door shut lines (2-door: behind door at -0.58 and front of door at 0.72)
  for (const x of [-.58, .72]) {
    const row = sections.find(r => r[0][0] === x)
    for (let j = 2; j < 6; j++) {
      const edge = (i, dx) => [x + dx, row[i][1], row[i][2] + .004]
      parts.push(panel(gloss, s, edge(j, -.003), edge(j, .003), edge(j + 1, .003), edge(j + 1, -.003)))
    }
  }
  // Close rear and front end caps
  for (const row of [sections[0], sections.at(-1)]) {
    const outline = [[row[0][0], row[0][1], 0], ...row]
    if (row === sections.at(-1)) outline.reverse()
    parts.push(panel(babyBlue, s, ...outline))
  }
  // Integrated upswept ducktail spoiler on the rear boot lid (iconic Mk5 A90 silhouette)
  parts.push(
    panel(babyBlue, s, [-1.96, .958, 0], [-1.96, .958, .66], [-2.12, 1.008, .58], [-2.12, 1.022, 0]),
    panel(babyBlue, s, [-2.12, 1.022, 0], [-2.12, 1.008, .58], [-2.17, .965, .62], [-2.17, .972, 0]),
    panel(babyBlue, s, [-1.96, .958, .66], [-2.12, 1.008, .58], [-2.17, .965, .62], [-2.05, .945, .74]),
  )
}

// Fastback glasshouse leans sharply inward towards the double-bubble roof.
const side = y => .805 - (y - .86) * .48
const ROOF = new THREE.SplineCurve([
  [-1.92, .965], [-1.62, 1.072], [-1.25, 1.185], [-.82, 1.255], [-.42, 1.272],
  [-.06, 1.264], [.22, 1.21], [.54, 1.045], [.84, .855],
].map(p => new THREE.Vector2(...p)))

function cabin(parts, s) {
  const line = ROOF.getPoints(32).map(p => [p.x, p.y])
  for (let i = 1; i < line.length; i++) {
    const [x, y] = line[i - 1], [u, v] = line[i], z = side(y), w = side(v), mid = (x + u) / 2
    const isRoof = mid >= -.94 && mid <= .16
    const pane = isRoof ? babyBlue : glass
    // Double-bubble contour across the roof: raised dome over each seat with a subtle central valley at z = 0
    const bubble = isRoof ? Math.sin(Math.min(1, Math.max(0, (mid + .94) / 1.1)) * Math.PI) * .028 : 0
    const crown = isRoof ? .012 : .032
    // Gloss black A-pillars wrapping the windscreen (signature A90 look), baby blue roof rails behind
    const pillar = mid > .14 ? gloss : babyBlue
    parts.push(
      panel(pillar, s, [x, y, z], [u, v, w], [u, v + .018, w - .065], [x, y + .018, z - .065]),
      panel(pane, s, [x, y + .018, z - .065], [u, v + .018, w - .065], [u, v + .034 + bubble, w * .52], [x, y + .034 + bubble, z * .52]),
      panel(pane, s, [x, y + .034 + bubble, z * .52], [u, v + .034 + bubble, w * .52], [u, v + crown, 0], [x, y + crown, 0]),
    )
  }
  // Side glasshouse backing panel
  parts.push(panel(babyBlue, s, ...[[-1.92, .91], [.84, .845], ...line.slice().reverse()].map(([x, y]) => [x, y, side(y)])))
  // Cowl joining curved windscreen base to long clamshell bonnet
  parts.push(panel(gloss, s, [.875, .856, 0], [.84, .892, 0], [.84, .886, .42], [.84, .87, .75], [.875, .852, .75]))
  // Close gap under rear hatch glass at ducktail
  parts.push(panel(gloss, s, [-1.92, .93, 0], [-1.92, .93, .69], [-1.92, .982, .69], [-1.92, .995, .36], [-1.92, 1.0, 0]))

  // Compact coupe side window + teardrop rear quarter window in gloss black surround
  const win = (c, lift, ...points) => panel(c, s, ...points.map(([x, y]) => [x, y, side(y) + lift]))
  parts.push(
    win(gloss, .008, [-1.18, .945], [-.94, .902], [.74, .884], [.48, 1.035], [.18, 1.185], [-.1, 1.235], [-.48, 1.242], [-.88, 1.205], [-1.14, 1.11]),
    win(glass, .016, [-.6, .912], [.62, .9], [.39, 1.035], [.13, 1.165], [-.12, 1.212], [-.56, 1.215]),
    win(glass, .016, [-1.07, .962], [-.92, .922], [-.68, .918], [-.68, 1.2], [-.92, 1.155], [-1.05, 1.07]),
    // Slim dark trim strip under side window
    win(gloss, .02, [-.95, .902], [.74, .884], [.73, .894], [-.96, .912]),
  )

  // Signature A90 scalloped door-to-haunch air intake scoop, side skirts, black mirrors, door handles & wipers
  parts.push(
    // Gloss-black side mirrors on slim stalks (matching reference photos)
    block(gloss, .55, .915, s * .835, .075, .03, .13),
    ball(gloss, .52, .962, s * .895, .105, .048, .085),
    block(metal, .42, .952, s * .895, .01, .052, .118),
    // Sculpted door handle
    block(black, -.4, .805, s * .848, .155, .042, .022),
    block(babyBlue, -.4, .818, s * .859, .148, .022, .012),
    // Scalloped rear fender side intake vent right behind door seam
    panel(gloss, s, [-.72, .34, .898], [-.61, .36, .878], [-.61, .71, .878], [-.75, .76, .908]),
    panel(black, s, [-.7, .37, .904], [-.63, .39, .885], [-.63, .68, .885], [-.72, .72, .909]),
    // Sculpted lower rocker & carbon aero side skirt with rear kick-up blade
    panel(babyBlue, s, [-.75, .155, .89], [.84, .155, .895], [.81, .25, .87], [-.64, .29, .865]),
    block(carbon, .05, .145, s * .86, 1.66, .048, .088),
    block(gloss, -.72, .195, s * .89, .18, .105, .024, .35),
    block(black, .06, .125, s * .82, 1.72, .022, .13),
    // Front fender vertical breather vent & amber side marker
    block(gloss, .82, .67, s * .892, .028, .17, .016, -.12),
    block(amber, 1.68, .44, s * .895, .095, .024, .012),
    // Wipers tucked cleanly against the cowl
    block(black, .795, .91, s * .28, .018, .014, .51, 0, s * .035),
  )
}

// Toyota oval emblem: outer ring + horizontal + vertical inner ovals in bright chrome.
function toyotaEmblem(x, y, z, radius, ry = 0) {
  const parts = [
    part(new THREE.TorusGeometry(1, .11, 8, 28), metal, { sx: 1.38, sy: .92, sz: .4 }),
    part(new THREE.TorusGeometry(.72, .1, 8, 24), metal, { y: .22, sx: 1.15, sy: .34, sz: .4 }),
    part(new THREE.TorusGeometry(.72, .1, 8, 24), metal, { sx: .34, sy: 1.05, sz: .4 }),
  ]
  return merge(parts).scale(radius, radius, radius).rotateY(ry).translate(x, y, z)
}

// Gazoo Racing (GR) rear badge: black/white/red motorsport emblem on the lower right bumper/trunk.
function grBadge(x, y, z) {
  return [
    block(gloss, x, y, z, .006, .046, .092),
    block(0xf2f5f8, x - .003, y, z - .022, .004, .036, .038),
    block(caliperRed, x - .003, y, z + .022, .004, .036, .038),
    block(black, x - .005, y, z - .022, .003, .018, .018),
  ]
}

function nose(parts, lamps, s) {
  const face = (c, x, ...points) => panel(c, s, ...points.map(([z, y]) => [x, y, z]))
  parts.push(
    // Central F1 nose bridge pillar & wide central lower intake
    face(gloss, 2.162, [0, .44], [.32, .44], [.35, .17], [0, .17]),
    face(black, 2.17, [0, .42], [.295, .42], [.32, .185], [0, .185]),
    // Huge trapezoidal outer lower air intakes flanking the nose cone (iconic Mk5 front)
    face(gloss, 2.162, [.41, .43], [.79, .47], [.83, .21], [.44, .18]),
    face(black, 2.17, [.435, .41], [.765, .445], [.8, .225], [.46, .195]),
    // Side vertical air curtain slots under headlights
    face(black, 2.166, [.78, .56], [.85, .58], [.85, .48], [.79, .47]),
    // Aggressive front carbon splitter with outer winglet fins
    block(carbon, 2.08, .135, s * .42, .22, .036, .84),
    block(gloss, 2.09, .18, s * .84, .15, .095, .022),
    // Swept-back triangular dark LED headlight housing
    face(gloss, 2.164, [.38, .55], [.55, .645], [.82, .7], [.85, .62], [.76, .545], [.46, .52]),
    // Multi-element internal chrome bezel
    face(metal, 2.169, [.46, .545], [.77, .585], [.76, .595], [.46, .553]),
  )
  // Horizontal mesh slats inside central & outer intakes
  for (let i = 0; i < 3; i++) {
    parts.push(
      block(carbon, 2.175, .23 + i * .06, s * .15, .006, .009, .26),
      block(carbon, 2.175, .24 + i * .06, s * .61, .006, .009, .32),
    )
  }
  // Sharp L-shaped continuous white LED DRL strip & 3-lens LED projectors
  lamps.push(
    panel(0xffffff, s, [2.175, .53, .42], [2.175, .572, .77], [2.175, .586, .765], [2.175, .544, .425]),
    panel(0xffffff, s, [2.175, .572, .77], [2.175, .635, .83], [2.175, .642, .815], [2.175, .586, .765]),
  )
  for (const [z, y] of [[.53, .595], [.63, .615], [.72, .632]]) {
    parts.push(
      disc(0x3a4d62, 2.171, y, s * z, .024, .008, Math.PI / 2),
      disc(metal, 2.176, y, s * z, .01, .006, Math.PI / 2),
    )
  }
}

// Two big round exhaust tips (one per side), wider and lower than the M5's quad tips.
const TIPS = [.55], TIP_Y = .255

function tail(parts, lights, s) {
  parts.push(
    // Sculpted wrapping dark taillight housing (slim swept teardrop)
    panel(gloss, s, [-2.182, .835, .84], [-2.182, .855, .38], [-2.182, .81, .28], [-2.182, .755, .36], [-2.182, .748, .835]),
    panel(gloss, s, [-2.182, .748, .835], [-2.12, .77, .91], [-2.12, .845, .91], [-2.182, .835, .84]),
    panel(gloss, s, [-2.12, .77, .91], [-1.9, .8, .935], [-1.9, .84, .935], [-2.12, .845, .91]),
    // Vertical rear fender aero outlet vents (clearly seen in uploaded_media_1)
    panel(black, s, [-2.165, .71, .84], [-2.165, .44, .82], [-2.13, .45, .88], [-2.13, .72, .89]),
    // Aggressive gloss-black rear diffuser with side fins & central F1 rain light surround
    panel(gloss, s, [-2.176, .395, 0], [-2.176, .165, 0], [-2.176, .165, .82], [-2.176, .355, .76], [-2.176, .435, .62], [-2.176, .435, .25], [-2.176, .41, .16]),
    block(carbon, -2.11, .155, s * .41, .16, .042, .82),
    // Diffuser vertical aero strakes
    block(black, -2.17, .23, s * .22, .055, .155, .016),
    block(black, -2.17, .23, s * .34, .055, .155, .016),
    // Slim horizontal red rear bumper reflectors above exhausts
    block(0xa81224, -2.185, .405, s * .46, .01, .022, .18),
    // Recessed license plate pocket lines
    block(gloss, -2.18, .51, s * .29, .005, .006, .58),
    block(gloss, -2.18, .62, s * .34, .005, .24, .006, 0, s * .42),
    // Red rear side marker on quarter panel
    block(0xa81224, -1.68, .44, s * .925, .095, .024, .012),
  )
  // Signature A90 red LED ring taillight strip wrapping cleanly around the corners
  lights.push(
    panel(0xffffff, s, [-2.19, .782, .33], [-2.19, .775, .835], [-2.19, .808, .835], [-2.19, .804, .36]),
    panel(0xffffff, s, [-2.19, .822, .44], [-2.19, .818, .835], [-2.19, .836, .835], [-2.19, .836, .46]),
    panel(0xffffff, s, [-2.19, .775, .835], [-2.128, .795, .916], [-2.128, .83, .916], [-2.19, .818, .835]),
    panel(0xffffff, s, [-2.128, .795, .916], [-1.92, .812, .94], [-1.92, .832, .94], [-2.128, .83, .916]),
  )
  // Big single round brushed-chrome exhaust tip per side
  for (const z of TIPS) parts.push(
    part(new THREE.CylinderGeometry(.076, .076, .06, 24, 1, true).rotateZ(Math.PI / 2), metal, { x: -2.172, y: TIP_Y, z: s * z }),
    part(new THREE.TorusGeometry(.071, .011, 8, 24).rotateY(Math.PI / 2), metal, { x: -2.192, y: TIP_Y, z: s * z }),
    disc(black, -2.182, TIP_Y, s * z, .06, .004, Math.PI / 2),
  )
}

// Forged 10-spoke twin-blade GR Supra wheels (gloss black + machined silver highlights) with centre cap.
function wheelGeometry() {
  const tube = [[.248, -.128], [.295, -.14], [.326, -.126], [.338, -.088], [.338, .088], [.326, .126], [.295, .14], [.248, .128]]
  const parts = [
    part(new THREE.LatheGeometry(tube.map(p => new THREE.Vector2(...p)), 36).rotateX(Math.PI / 2), tyre),
    part(new THREE.TorusGeometry(.244, .008, 6, 36), metal, { z: .132 }),
    disc(black, 0, 0, -.028, .248, .02),
    disc(0x4b505a, 0, 0, .035, .188, .02),
    disc(gloss, 0, 0, .118, .058, .04),
    disc(metal, 0, 0, .141, .028, .006),
  ]
  for (let i = 0; i < 5; i++) {
    const at = g => g.rotateZ(i * Math.PI * 2 / 5)
    for (const k of [-1, 1]) parts.push(
      at(block(gloss, .142, k * .034, .124, .195, .022, .022, k * .32)),
      at(block(metal, .142, k * .034, .137, .19, .008, .004, k * .32)),
    )
  }
  return merge(parts)
}

// Bright red 4-piston Brembo / GR front & rear brake calipers visible behind the open 10-spoke wheels.
function caliperGeometry() {
  const parts = []
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (.78 + i * .11)
    parts.push(block(caliperRed, .178 * Math.cos(a), .178 * Math.sin(a), .064, .052, .068, .04, a))
  }
  return merge(parts)
}

// Reflective plates reading TJ-090 (Tjusterby A90), at the back and the front.
function plate(parts, x, y, dir) {
  const segments = [[0, 1, 4, 1], [0, 0, 4, 1], [0, -1, 4, 1], [1, .5, 1, 3], [1, -.5, 1, 3], [0, 0, 1, 5], [-1, .5, 1, 3], [-1, -.5, 1, 3]]
  const zero = [0, 2, 3, 4, 6, 7], nine = [0, 1, 2, 3, 4, 6]
  const glyphs = [[0, 5], [2, 3, 4], [1], zero, nine, zero]
  parts.push(block(0xe2e6df, x, y, 0, .008, .118, .48),
    block(0x1548a8, x + dir * .003, y, dir * .215, .008, .118, .048))
  glyphs.forEach((glyph, i) => {
    for (const index of glyph) {
      const [u, v, w, h] = segments[index]
      parts.push(block(black, x + dir * .007, y + .029 * v, -dir * (-.158 + .062 * i + .017 * u), .004, .014 * h, .01 * w))
    }
  })
}

// Smooth creased normals, tessellate cleanly, and apply the A90 plan-view rounding with analytic normal transform.
function body(parts) {
  const geo = new TessellateModifier(.16, 8).modify(toCreasedNormals(merge(parts), Math.PI / 4.5))
  const p = geo.attributes.position, n = geo.attributes.normal, e = 1e-3, v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), at = roundSupra(x, y, z)
    const a = (roundSupra(x + e, y, z) - at) / e, b = (roundSupra(x, y + e, z) - at) / e, c = (roundSupra(x, y, z + e) - at) / e
    const nx = n.getX(i) / a
    v.set(nx, n.getY(i) - b * nx, n.getZ(i) - c * nx).normalize()
    n.setXYZ(i, v.x, v.y, v.z)
    p.setX(i, at)
  }
  return geo
}

// Same studio reflection map recipe as the M5 so the baby blue clearcoat shines just as brightly at every quality.
function reflections() {
  const W = 128, H = 64, data = new Uint8Array(W * H * 4)
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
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

export function supraCar() {
  const car = new THREE.Group(), exterior = new THREE.Group(), parts = [], lamps = [], lights = [], wheels = []
  car.rotation.order = 'YZX'
  parts.push(
    // Underbody tray
    block(black, 0, .4, 0, 4.05, .48, 1.18),
    // Toyota emblems front & rear
    toyotaEmblem(2.178, .645, 0, .048, Math.PI / 2),
    toyotaEmblem(-2.186, .895, 0, .052, -Math.PI / 2),
    // Supra script chrome accent below rear emblem + GR badge on lower right
    block(metal, -2.185, .805, 0, .005, .016, .22),
    ...grBadge(-2.184, .635, .44),
    // Central F1-style rear rain light housing inside diffuser (white reverse LED bar is its own mesh)
    block(black, -2.182, .275, 0, .016, .135, .135),
    block(0x9a1023, -2.189, .295, 0, .008, .065, .078),
  )
  plate(parts, -2.185, .615, -1)
  plate(parts, 2.178, .335, 1)
  const M = materials(), wheel = wheelGeometry(), caliper = caliperGeometry()
  for (const s of [-1, 1]) {
    shell(parts, s)
    cabin(parts, s)
    nose(parts, lamps, s)
    tail(parts, lights, s)
    for (const x of [frontAxle, rearAxle]) {
      const pivot = new THREE.Group(), spin = new THREE.Group()
      const rim = mesh(wheel, M.wheel, { shadow: false }), grip = mesh(caliper, M.wheel, { shadow: false })
      pivot.position.set(x, radius, s * (x < 0 ? .81 : .785))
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
  const painted = c => Math.abs(c.getAttribute('color').getX(0) - BLUE.r) < 1e-3 && Math.abs(c.getAttribute('color').getY(0) - BLUE.g) < 1e-3 && Math.abs(c.getAttribute('color').getZ(0) - BLUE.b) < 1e-3
  const fire = createBackfire([-1, 1].flatMap(s => TIPS.map(z => [roundSupra(-2.195, TIP_Y, z), TIP_Y, s * z])))
  car.add(...fire.glow)
  const paintMesh = mesh(body(parts.filter(painted)), M.paint)
  const trimMesh = mesh(body(parts.filter(g => !painted(g))), M.trim)
  const rearMesh = new THREE.Mesh(body(lights), rear)
  const revMesh = new THREE.Mesh(body([block(0xffffff, -2.19, .235, 0, .008, .028, .07)]), reverse)
  const front = new THREE.Mesh(body(lamps), MAT.ledLamp)
  exterior.add(paintMesh, trimMesh, rearMesh, revMesh)
  car.add(front)
  car.add(exterior, fire.mesh)
  Object.assign(car.userData, {
    exterior, rear, reverse, wheels, fire, flames: fire.mesh, glow: fire.glow, materials: M, reflective: Object.values(M),
    damageMeshes: [paintMesh, trimMesh, rearMesh, revMesh, front], damaged: false, brokenFront: false, brokenRear: false,
    wheelRadius: radius, halfLen: END, roofY: 1.08,
  })
  addBeams(car, 2.02, .56, .68, false, 2.18, true)
  // Lamp glare faces outside. Keep only the road illumination in the cabin.
  exterior.add(front, ...car.userData.flare)
  return car
}
const BLUE = new THREE.Color(babyBlue)
