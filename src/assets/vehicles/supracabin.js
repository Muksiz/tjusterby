// The inside of the player's GR Supra (cockpit.js puts it together with its screen): the steering wheel, and all that stands
// still in one mesh: the dash, console, bucket seats, doors, mirrors, pedals, roof and the load bay behind the seats, so
// that looking over a shoulder shows no way out of the car. Colours and light are baked into the vertices.
import * as THREE from 'three/webgpu'
import { merge, part } from '../../world/kit.js'
import {
  alloy, black, box, button, edge, leather, mirrorGlass, pad, pillow, placed, ring, seam, seenFrom, shadeCabin, shadeTrim, sheet,
} from './cabinparts.js'

const carbon = 0x20242c, crimson = 0xd9232e, supraBlue = 0x5eb4e6, supraHi = 0x7acdf7
// (hide: the seats' and doors' smooth leather; suede: their middles and the roof; gloss: piano black)
const hide = 0x282d37, suede = 0x3d4451, gloss = 0x0f1218, satin = 0x78838f, rubber = 0x11141a, white = 0xe8edf3
const { cos, sin, PI } = Math
// the driver's eye
export const SUPRA_EYE = [-.36, 1.075, -.34]

// an arc of the wheel's rim, from a to b (0: the top, clockwise as the driver sees it), slightly thicker than the rim itself
const grip = (color, a, b, radius, width) =>
  part(new THREE.TorusGeometry(radius, width, 12, Math.ceil((b - a) * 9), b - a).rotateZ(PI / 2 - b).scale(-1, 1, -1).rotateY(PI / 2), color)
const dial = (color, x, y, z, r, depth, n = 28, r1 = r) => part(new THREE.CylinderGeometry(r, r1, depth, n), color, { x, y, z })

function emblem(x, y, z, r) {
  const oval = (up, sy, sz, w) => part(new THREE.TorusGeometry(1, w, 6, 28).rotateY(-PI / 2), satin, { x, y: y + up * r, z, sx: r, sy: sy * r, sz: sz * r })
  return [oval(0, .88, 1.32, .11), oval(.24, .34, .9, .13), oval(.02, .84, .34, .13)]
}

// (wider at the top than at the foot)
const shield = geo => {
  const { position } = geo.attributes
  for (let i = 0; i < position.count; i++) position.setZ(i, position.getZ(i) * (1 + 2.6 * position.getY(i)))
  return geo
}

export function supraSteeringWheel() {
  const parts = [
    part(new THREE.TorusGeometry(.165, .0185, 12, 72).rotateY(-PI / 2), hide),
    ring(edge, 0, 0, .1475, .0016, -.013),
    // the red marker at twelve o'clock, wrapped round the rim
    grip(crimson, -.055, .055, .165, .0192),
    // the airbag's cover: a soft shield with a rim round it
    ...[pillow(edge, -.013, 0, 0, .03, .108, .134, .014, 0, 0, 0, 3), pillow(pad, -.02, 0, 0, .032, .102, .128, .0145, 0, 0, 0, 3)].map(shield),
    ...seam(crimson, [-.0365, -.036, -.04], [-.0365, -.036, .04], 12, .0018),
    ...emblem(-.038, .008, 0, .021),
    // the split lower spoke and its GR badge
    pillow(satin, 0, -.108, -.021, .02, .09, .009, .004), pillow(satin, 0, -.108, .021, .02, .09, .009, .004),
    pillow(gloss, .003, -.1, 0, .016, .09, .036, .005),
    box(white, -.007, -.104, -.0072, .003, .012, .013), box(crimson, -.007, -.104, .0072, .003, .012, .013),
  ]
  // the seam round the inside of the rim: slanted stitches
  for (let i = 0; i < 96; i++) {
    const a = i * PI / 48
    parts.push(box(crimson, -.0135, .1525 * cos(a), .1525 * sin(a), .0024, .0018, .0062, 0, a + .3))
  }
  for (const s of [-1, 1]) {
    // punched leather where the hands are, and the thumb rests over the spokes
    const from = s > 0 ? PI * .3 : PI * 1.36, to = s > 0 ? PI * .64 : PI * 1.7
    parts.push(
      grip(suede, from, to, .165, .0196),
      pillow(pad, -.004, .05, s * .15, .034, .044, .03, .012, 0, -s * .3, 0, 2),
      // paddles behind the spokes, with their - and +
      pillow(gloss, .037, .048, s * .108, .008, .1, .036, .0035, 0, -s * .24),
      pillow(satin, .034, .05, s * .127, .008, .092, .004, .0018, 0, -s * .24),
      box(white, .0318, .08, s * .114, .002, .0028, .013),
      // a spoke: satin frame, gloss black inlay
      pillow(satin, .001, -.012, s * .108, .02, .05, .094, .007, 0, s * .1, 0, 2),
      pillow(gloss, -.006, -.011, s * .107, .016, .042, .084, .006, 0, s * .1),
    )
    // its buttons: a rocker over a four-way pad and one more below, each with a light mark on it
    for (const [y, z, h, w] of [[.0025, .092, .013, .022], [.0005, .122, .013, .024], [-.0215, .09, .011, .02], [-.0235, .119, .011, .024]]) {
      parts.push(pillow(suede, -.0145, y, s * z, .005, h, w, .002, 0, s * .1), box(alloy, -.0174, y, s * z, .0012, .0018, .008, 0, s * .1))
    }
    parts.push(part(new THREE.TorusGeometry(.0085, .0016, 6, 20).rotateY(-PI / 2), satin, { x: -.0165, y: -.0105, z: s * .1055 }),
      button(suede, -.0135, -.0105, s * .1055, .0075))
  }
  parts.push(box(white, .0318, .08, .114, .002, .013, .0028))
  return shadeCabin(parts.map(g => g.translate(0, 1, 0))).translate(0, -1, 0)
}

// A bucket seat at z: side (1: the passenger's, -1: the driver's) says where its belt buckle is, towards the tunnel
function seat(z, side) {
  const base = [], back = []
  // the squab: a carbon-look shell, a channelled suede middle, bolsters and a rolled front edge
  base.push(
    pillow(rubber, 0, -.075, 0, .5, .07, .4, .02), pillow(gloss, -.02, -.055, 0, .5, .05, .47, .02),
    pillow(hide, .222, .012, 0, .075, .09, .3, .034, .1, 0, 0, 2))
  for (let i = 0; i < 4; i++) base.push(pillow(suede, .135 - i * .092, .012 - i * .007, 0, .09, .075, .286, .022, .06, 0, 0, 2))
  for (const s of [-1, 1]) {
    base.push(pillow(hide, .015, .032, s * .186, .47, .115, .088, .036, .05, s * .2, 0, 2),
      ...seam(crimson, [.225, .064, s * .1495], [-.2, .042, s * .1495], 26, .0028))
  }
  // the backrest, built upright: shell, channels, bolsters round the ribs and the shoulders, the belt slots and the headrest
  back.push(pillow(gloss, -.062, .3, 0, .045, .62, .44, .02), pillow(gloss, -.06, .62, 0, .045, .26, .3, .02),
    pillow(hide, -.012, .515, 0, .085, .1, .32, .03, 0, 0, 0, 2))
  for (let i = 0; i < 5; i++) back.push(pillow(suede, -.004, .055 + i * .088, 0, .08, .086, .27, .022, 0, 0, 0, 2))
  for (const s of [-1, 1]) {
    back.push(
      pillow(hide, .025, .2, s * .182, .15, .4, .088, .038, 0, 0, s * .28, 2),
      pillow(hide, .002, .478, s * .172, .1, .2, .11, .038, 0, s * .16, s * .2, 2),
      pillow(rubber, .024, .575, s * .074, .03, .026, .078, .01, 0, s * .1),
      ...seam(crimson, [.0385, .02, s * .1395], [.0385, .47, s * .1395], 28, .0028))
  }
  back.push(
    pillow(hide, -.01, .69, 0, .085, .2, .245, .036, -.05, 0, 0, 2), pillow(suede, .014, .69, 0, .05, .15, .165, .02, -.05, 0, 0, 2),
    // GR, stitched into the headrest
    box(white, .0405, .7, -.013, .003, .02, .022, -.05), box(crimson, .0405, .7, .013, .003, .02, .022, -.05))
  return [
    ...placed(base, { x: -.29, y: .455, z }), ...placed(back, { x: -.57, y: .475, z, rz: .2 }),
    // the belt's buckle beside the tunnel
    pillow(gloss, -.44, .57, z - side * .225, .026, .1, .02, .006, .25), box(crimson, -.452, .6215, z - side * .225, .018, .006, .013, .25),
  ]
}

// ---------- the mirrors ----------
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const SKY = [.13, .175, .22], HAZE = [.3, .34, .37], LAND = [.035, .047, .038], TAR = [.062, .066, .074], DARK = [.012, .014, .019]
// (what is behind: the sky, a bright horizon at v0, dark land and the road running off to a point at u0)
function behind(u, v, u0, v0) {
  const d = v0 - v
  if (d < 0) return mix(HAZE, SKY, step(0, .8, -d))
  const road = step(.12, 0, Math.abs(u - u0 - d * .1) - d * .62)
  return mix(mix(LAND, TAR, road), HAZE, step(.09, 0, d) * .55)
}
// the wing mirror's: the car's own blue flank at its inner edge, s: which side of the car
const wingView = s => (u, v) => {
  const inner = -s * u, flank = .6 + .22 * step(-.9, .5, -v), k = step(-.05, .05, inner - flank)
  return mix(behind(s * u, v, -.1, .16), mix([.05, .13, .19], [.16, .42, .6], step(-.7, .35, v) * step(.75, .3, v)), k)
}
// the inside one's: the rear window between the dark pillars, a headrest up on each side of it
function cabinView(u, v) {
  const window = step(.05, -.05, Math.abs(u) - .8 + .16 * v) * step(.08, -.08, Math.abs(v - .1) - .56)
  const rest = Math.max(...[-.52, .5].map(at => step(.07, -.07, Math.abs(u - at) - .15) * step(.1, -.1, v + .02)))
  return mix(DARK, behind(u * 1.5, v, .05, .12).map(c => c * .8), window * (1 - rest))
}

// the wing mirror on side s, built round its glass, which faces the driver
function wingMirror(s) {
  const parts = [
    // the cap in the car's blue over a black foot, the turn signal's strip along it, the frame and the glass
    pillow(supraBlue, .046, .008, s * .004, .088, .124, .226, .036, 0, 0, 0, 2),
    pillow(gloss, .038, -.044, s * .002, .09, .036, .222, .016, 0, 0, 0, 2),
    pillow(0xe89a2c, .066, -.018, s * .1, .05, .008, .04, .003),
    pillow(gloss, .006, 0, 0, .022, .126, .23, .01, 0, 0, 0, 2),
    mirrorGlass(.206, .1, 24, 16, wingView(s), s * .05).translate(-.0062, 0, 0),
    // the blind spot's warning lamp, in the glass's outer corner
    box(0xb98a35, -.0068, .03, s * .087, .001, .008, .004, 0, .4), box(0xb98a35, -.0068, .03, s * .08, .001, .008, .004, 0, -.4),
  ]
  return placed(parts, { x: .358, y: .908, z: s * .912, ry: -s * .32 })
}

function insideMirror() {
  const parts = [
    pillow(gloss, .016, 0, 0, .034, .074, .238, .016, 0, 0, 0, 2), pillow(edge, .0005, 0, 0, .006, .0725, .2365, .0028),
    mirrorGlass(.23, .066, 44, 14, cabinView).translate(-.0031, 0, 0),
    pillow(gloss, .004, -.0375, 0, .014, .008, .05, .003), box(0x54c878, -.0035, -.0375, .016, .002, .0025, .004),
  ]
  return [
    ...placed(parts, { x: .322, y: 1.125, z: -.005, ry: .17 }),
    // its ball joint and stalk, up to the camera's housing on the glass
    part(new THREE.SphereGeometry(.014, 12, 8), gloss, { x: .358, y: 1.13, z: 0 }), box(gloss, .345, 1.158, 0, .014, .06, .018, .35),
    pillow(gloss, .312, 1.187, 0, .15, .034, .09, .014, -.55, 0, 0, 2), pillow(rubber, .28, 1.198, 0, .1, .03, .13, .012, -.55),
  ]
}

// ---------- what stands still ----------
// (the dash and the bonnet over it, with the shading they have always had)
function dash() {
  const parts = [
    // Low sculpted driver-focused dashboard & stitched brow
    box(pad, .26, .748, 0, .21, .068, 1.56, .09),
    box(leather, .26, .752, 0, .225, .046, 1.56, .09),
    // Long baby-blue clamshell bonnet visible ahead through the low windscreen
    box(supraBlue, 1.38, .755, 0, 1.38, .086, 1.54, -.085),
    box(black, .66, .775, 0, .52, .092, 1.6),
    box(pad, .62, .77, 0, .44, .1, 1.52, .05),
    box(leather, .44, .56, 0, .42, .35, 1.58),
    // Continuous horizontal air-vent trim bar + red accent line
    box(edge, .205, .705, 0, .018, .038, 1.55),
    box(crimson, .195, .714, 0, .007, .005, 1.55),
    box(black, .198, .662, 0, .028, .04, 1.52),
    // Recessed instrument binnacle & floating center display backing
    box(black, .39, .862, -.13, .042, .156, .8),
    box(alloy, .39, .783, -.13, .042, .004, .8),
    box(leather, .17, .735, -.34, .27, .122, .152, -.22),
    box(black, .125, .784, -.34, .02, .016, .46),
    // Red start/stop button beside wheel
    button(crimson, .188, .705, -.145, .015),
  ]
  for (const s of [-1, 1]) {
    parts.push(
      // Raised baby-blue front fender humps flanking the long clamshell bonnet
      box(supraHi, 1.36, .818, s * .46, 1.28, .022, .11, -.085, 0, s * .12),
      box(black, .84, .838, s * .34, .022, .016, .62),
      box(leather, .125, .784, -.34 + .205 * s, .034, .03, .078),
    )
    for (let i = 0; i < 42; i++) parts.push(box(crimson, .165, .756, s * (.009 + i * .017), .003, .002, .008))
    for (let i = 0; i < 3; i++) parts.push(box(edge, .182, .65 + i * .012, s * .38, .008, .004, .74))
  }
  return shadeTrim(parts)
}

// the tunnel between the seats: carbon weave, the gear lever, the dial with its buttons, and the armrest
function tunnel() {
  const parts = [
    box(leather, -.08, .48, 0, .74, .185, .29), box(leather, -.72, .47, 0, .56, .16, .27),
    pillow(satin, .02, .577, -.005, .44, .016, .244, .006), pillow(gloss, .02, .5805, 0, .432, .016, .246, .006),
  ]
  // (a twill: each row's light threads one on from the row before)
  const nx = 34, nz = 19, weave = part(new THREE.PlaneGeometry(.42, .234, nx, nz).rotateX(-PI / 2), 0x1b1e26, { x: .02, y: .5897 }), light = new THREE.Color(0x262a33)
  for (let i = 0; i < nx * nz; i++) if ((i % nx + Math.floor(i / nx)) % 4 < 2) for (let k = i * 6; k < i * 6 + 6; k++) weave.attributes.color.setXYZ(k, light.r, light.g, light.b)
  parts.push(weave)
  parts.push(
    // the gear lever: its gate, boot and leaning grip with a satin blade and the P button
    pillow(satin, .07, .591, -.055, .13, .008, .074, .003), pillow(gloss, .07, .593, -.055, .122, .008, .066, .003),
    pillow(rubber, .07, .603, -.055, .05, .026, .04, .01, 0, 0, 0, 2),
    pillow(satin, .062, .645, -.055, .034, .088, .03, .009, .22, 0, 0, 2), pillow(hide, .05, .668, -.055, .056, .062, .041, .018, .22, 0, 0, 2),
    pillow(satin, .023, .673, -.055, .006, .034, .02, .0025, .22), box(crimson, .0195, .676, -.055, .003, .006, .008, .22),
    // the dial, knurled round its edge
    dial(gloss, -.085, .591, .045, .056, .008, 32), dial(satin, -.085, .603, .045, .04, .022, 32, .043),
    dial(gloss, -.085, .6145, .045, .035, .004, 32), part(new THREE.TorusGeometry(.036, .0016, 6, 32).rotateX(PI / 2), white, { x: -.085, y: .6155, z: .045 }),
    // the tray for a phone, ribbed rubber
    pillow(satin, .165, .5895, .05, .108, .006, .1, .002), box(rubber, .165, .5925, .05, .1, .003, .092),
    // the armrest between the seats, its seams and its latch
    pillow(hide, -.4, .602, 0, .39, .062, .236, .026, 0, 0, 0, 2), pillow(satin, -.201, .598, 0, .008, .012, .05, .003),
  )
  for (let i = 0; i < 30; i++) { const a = i * PI / 15; parts.push(box(alloy, -.085 + .0415 * cos(a), .603, .045 + .0415 * sin(a), .003, .02, .003, 0, 0, -a)) }
  for (let i = 0; i < 6; i++) parts.push(box(suede, .125 + i * .016, .5948, .05, .004, .002, .086))
  for (const s of [-1, 1]) parts.push(...seam(crimson, [-.23, .6325, s * .085], [-.57, .6325, s * .085], 24, .0026))
  // the row of buttons by the dial, and the parking brake's behind the lever
  for (let i = 0; i < 4; i++) parts.push(pillow(suede, -.012 - i * .03, .594, -.045, .024, .01, .034, .003), box(i === 1 ? crimson : alloy, -.012 - i * .03, .5995, -.045, .003, .001, .014))
  // the grab handle on the passenger's side of it (the A90's own), padded and sewn
  parts.push(
    pillow(hide, .04, .642, .147, .47, .14, .052, .022, .16, 0, 0, 2), pillow(rubber, .06, .63, .174, .26, .05, .008, .003, .16),
    box(crimson, .04, .713, .148, .4, .005, .01, .16))
  return parts
}

function door(s) {
  const at = z => s * z, parts = [
    box(leather, -.28, .61, s * .76, 1.44, .44, .118), box(black, -.28, .372, s * .745, 1.44, .06, .12),
    pillow(pad, -.28, .81, s * .748, 1.44, .056, .148, .02, 0, 0, 0, 2),
    ...seam(crimson, [.4, .8175, at(.6738)], [-.96, .8175, at(.6738)], 80, .0026),
    // the suede middle under a carbon strip with the red light along it, and the armrest with its pull
    pillow(suede, -.2, .652, at(.7), 1.12, .1, .02, .008, 0, 0, 0, 2),
    pillow(carbon, -.2, .745, at(.699), 1.2, .034, .014, .005), box(crimson, -.28, .722, at(.695), 1.38, .005, .01),
    pillow(hide, -.36, .575, at(.665), .62, .05, .085, .02, 0, 0, 0, 2), ...seam(crimson, [-.08, .6005, at(.645)], [-.64, .6005, at(.645)], 34, .0026),
    pillow(gloss, .0, .603, at(.668), .19, .012, .05, .004), pillow(hide, -.03, .655, at(.655), .035, .13, .035, .015, .3, 0, 0, 2),
    // the handle in its cup
    pillow(gloss, .06, .69, at(.697), .15, .044, .016, .006), pillow(satin, .06, .693, at(.684), .115, .015, .012, .005, .1, 0, 0, 2),
    // the pocket along the foot
    pillow(rubber, -.36, .455, at(.68), .74, .09, .05, .016), pillow(hide, -.36, .505, at(.664), .76, .014, .022, .006),
  ]
  // the switches for the windows
  for (let i = 0; i < 3; i++) parts.push(pillow(suede, .055 - i * .045, .61, at(.668), .03, .012, .026, .004), box(alloy, .055 - i * .045, .6165, at(.668), .003, .001, .012))
  // the speaker: a satin ring round a dark grille
  const speaker = [.0, .02, .038, .055].map((r, i) => part(r ? new THREE.TorusGeometry(r, .0035, 5, 28) : new THREE.SphereGeometry(.012, 10, 6), i ? edge : satin, { x: .125, y: .5, z: at(.692) }))
  parts.push(part(new THREE.CylinderGeometry(.072, .072, .012, 32).rotateX(PI / 2), rubber, { x: .125, y: .5, z: at(.699) }),
    part(new THREE.TorusGeometry(.071, .004, 6, 36), satin, { x: .125, y: .5, z: at(.692) }), ...speaker)
  return parts
}

// the roof and all that hangs from it, the pillars, and the load bay under the rear window
const LEAN = .31, SILL = .82
const pillar = (s, color, outline) => sheet(color, outline, s * .735, .05, s * LEAN, SILL)
function shell() {
  const parts = [
    box(black, -.72, .29, 0, 2.36, .12, 1.56),
    pillow(suede, -.36, 1.287, 0, 1.08, .066, 1.32, .02),
    // the lamps over the windscreen
    pillow(gloss, .06, 1.25, 0, .15, .022, .17, .008, 0, 0, 0, 2), pillow(0x8f9490, .06, 1.2385, -.045, .034, .004, .03, .0018), pillow(0x8f9490, .06, 1.2385, .045, .034, .004, .03, .0018),
    pillow(crimson, .09, 1.2385, 0, .022, .005, .02, .002),
    // the wall behind the seats with the brace across it, the load floor and the tail
    box(leather, -1.02, .54, 0, .05, .44, 1.44), pillow(edge, -.985, .73, 0, .03, .034, 1.3, .012, 0, 0, 0, 2),
    box(suede, -1.44, .7, 0, .84, .04, 1.4), box(leather, -1.88, .72, 0, .08, .5, 1.44),
    pillow(suede, -.93, 1.24, 0, .12, .05, 1.24, .018),
  ]
  for (const s of [-1, 1]) {
    parts.push(
      // A-pillars, as ever, and the roof's side rails
      box(leather, .59, 1.032, s * .69, .92, .07, .084, -.52, 0, -s * .2),
      box(black, .59, 1.038, s * .732, .94, .075, .03, -.52, 0, -s * .2),
      pillow(leather, -.35, 1.208, s * .615, 1.2, .078, .078, .02),
      // the belt's pillar, the small rear window, the broad pillar behind it and the wall below them
      pillar(s, hide, [[-.66, .8], [-.82, .8], [-.86, 1.22], [-.74, 1.22]]),
      pillar(s, hide, [[-1.16, .8], [-1.98, .8], [-1.98, .95], [-.98, 1.24], [-.94, 1.17]]),
      pillar(s, rubber, [[-.9, 1.19], [-.9, 1.25], [-1.98, .99], [-1.98, .93]]),
      box(leather, -1.45, .6, s * .74, .94, .46, .1), pillow(pad, -1.45, .826, s * .735, .94, .03, .12, .012),
      // the sun visor and its clip
      pillow(hide, .06, 1.243, s * .34, .15, .02, .36, .008, .1, 0, 0, 2), ...seam(crimson, [.0, 1.2275, s * .34 - .16], [.0, 1.2275, s * .34 + .16], 20, .002),
      // the black foot the wing mirror stands on, in the window's corner
      sheet(gloss, [[.3, .83], [.58, .83], [.36, .97]], s * .745, .02, s * .2, .83),
      pillow(gloss, .43, .858, s * .82, .075, .034, .17, .014, 0, s * -.12, 0, 2),
      // the belt from its pillar down to the seat's outer side
      pillow(gloss, -.735, 1.08, s * .628, .036, .06, .022, .008, 0, s * .3),
      box(edge, -.64, .8, s * .632, .046, .58, .004, .34, s * .05),
      ...wingMirror(s), ...door(s))
  }
  // the passenger's handle in the roof
  parts.push(pillow(hide, -.32, 1.166, .575, .2, .018, .018, .008, 0, 0, 0, 2), pillow(gloss, -.225, 1.18, .585, .024, .032, .028, .008), pillow(gloss, -.415, 1.18, .585, .024, .032, .028, .008))
  return parts
}

function footwells() {
  const parts = [
    // mats with a red edge
    pillow(crimson, -.02, .352, -.42, .46, .008, .46, .003), pillow(rubber, -.02, .3545, -.42, .446, .008, .446, .003),
    pillow(crimson, -.02, .352, .42, .46, .008, .46, .003), pillow(rubber, -.02, .3545, .42, .446, .008, .446, .003),
    // the pedals: a hanging brake, a long throttle and the rest for the left foot
    box(black, .2, .5, -.33, .012, .14, .014), pillow(satin, .178, .45, -.33, .012, .06, .086, .005, -.35, 0, 0, 2),
    pillow(satin, .175, .425, -.225, .012, .13, .046, .005, -.35, 0, 0, 2), pillow(satin, .175, .42, -.57, .012, .14, .062, .005, -.35, 0, 0, 2),
  ]
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) parts.push(box(rubber, .1705 + (i - 1) * .006, .45 + (i - 1) * .017, -.33 + (j - 1.5) * .019, .006, .008, .011, -.35))
  for (let i = 0; i < 5; i++) for (const z of [-.225, -.57]) parts.push(box(rubber, .1675 + (i - 2) * .008, .425 + (i - 2) * .022, z, .006, .009, .036, -.35))
  // the stalks behind the wheel
  for (const s of [-1, 1]) parts.push(pillow(gloss, .105, .765, -.34 + s * .13, .016, .017, .12, .007, 0, -s * .14, 0, 2), pillow(satin, .105, .7735, -.34 + s * .183, .018, .018, .008, .003, 0, -s * .14))
  return parts
}

export function supraTrim() {
  return seenFrom(SUPRA_EYE, merge([dash(), shadeCabin([...shell(), ...insideMirror(), ...tunnel(), ...footwells(), ...seat(.41, 1), ...seat(-.385, -1)])]))
}
