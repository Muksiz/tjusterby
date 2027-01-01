// The inside of the player's estate (avant.js; cockpit.js puts it together): the steering wheel, all that stands still in one mesh
// (the upright dash with its red-lit console, the gear lever, the handbrake, the seats, the doors, the back seat and the load
// bay behind it) and the instruments, two round dials with a small red display between them. Charcoal under a pale roof lining,
// colours and light baked into the vertices. What is round the dash (the seats, the doors, the back and the roof) is the Passat's too
// (passatcabin.js), a little bigger: estateCabin.
import * as THREE from 'three/webgpu'
import { merge, part } from '../../world/kit.js'
import { KMH } from '../../world/walk.js'
import { AVANT } from '../../world/m5drive.js'
import { black, box, edge, mirrorGlass, nearEye, pillow, placed, ring, seenFrom, shadeCabin, sheet } from './cabinparts.js'
import { AVANT_GREEN } from './avant.js'

const soft = 0x24282c, dark = 0x1a1d20, cloth = 0x343a40, cloth2 = 0x2b3035, lining = 0x9a9b92, rubber = 0x101214, gloss = 0x0d0f11, satin = 0x6d757c, glow = 0xc43a22
const { cos, sin, PI } = Math
export const AVANT_EYE = [-.3, 1.185, -.35]
const COLUMN = [.13, .8, -.35]

export function avantSteeringWheel() {
  const parts = [
    part(new THREE.TorusGeometry(.178, .0145, 12, 72).rotateY(-PI / 2), dark),
    ring(rubber, 0, 0, .164, .002, -.01),
    // a big round-cornered cushion, the horn's seam round it
    pillow(rubber, -.012, -.008, 0, .03, .168, .204, .03, 0, 0, 0, 3), pillow(soft, -.021, -.008, 0, .032, .156, .192, .03, 0, 0, 0, 3),
  ]
  // four spokes: two level, two slanting down
  for (const s of [-1, 1]) parts.push(
    pillow(soft, -.004, .02, s * .13, .024, .052, .084, .012, 0, 0, 0, 2), pillow(soft, -.004, -.108, s * .078, .024, .1, .044, .012, 0, -s * .5, 0, 2),
    pillow(rubber, -.0165, .021, s * .118, .006, .026, .028, .003))
  return shadeCabin(parts.map(g => g.translate(0, 1, 0))).translate(0, -1, 0)
}

// ---------- the dash ----------
function dash() {
  const P = [
    // the bonnet outside, its two creases and the wipers' well
    box(AVANT_GREEN, 1.62, .865, 0, 1.2, .07, 1.42, -.092), box(black, 1.02, .905, 0, .16, .06, 1.44),
    // the top: a long soft slab up to the windscreen, a hood over the dials, the shelf's edge
    pillow(soft, .74, .9, 0, .62, .07, 1.44, .03, .03, 0, 0, 2), pillow(soft, .44, .83, 0, .14, .2, 1.42, .04, .12, 0, 0, 2),
    pillow(soft, .43, 1.042, -.35, .25, .04, .48, .019, -.05, 0, 0, 3), pillow(soft, .47, .95, -.35, .18, .19, .47, .03, 0, 0, 0, 2),
    box(gloss, .376, .955, -.35, .012, .156, .41), ...[-1, 1].map(s => pillow(soft, .37, .96, -.35 + s * .219, .1, .17, .03, .012, 0, 0, 0, 2)),
    // the lower half with the glove box, its lid's gap and its latch, and a thin strip of trim over it
    pillow(dark, .45, .64, 0, .2, .3, 1.42, .05, 0, 0, 0, 2), pillow(dark, .355, .655, .4, .05, .17, .46, .02, .1, 0, 0, 2), box(rubber, .331, .745, .4, .012, .004, .46), pillow(gloss, .328, .715, .4, .012, .022, .08, .005),
    box(0x4a3226, .366, .785, .42, .012, .026, .5, .1), box(0x4a3226, .366, .785, -.62, .012, .026, .14, .1),
    // the console turned a little to the driver: two vents, the hazard switch, the radio, the climate panel, the ashtray
    pillow(dark, .36, .72, .02, .14, .42, .25, .02, .09, 0, 0, 2), box(gloss, .287, .745, .02, .006, .33, .212, .09),
  ]
  for (const z of [-.035, .075]) { P.push(pillow(rubber, .302, .9, z, .02, .062, .1, .008, .09)); for (let i = 0; i < 4; i++) P.push(box(edge, .2905, .88 + i * .0135, z, .003, .0025, .086, .09)) }
  P.push(pillow(0x9c2018, .291, .852, .02, .01, .014, .024, .003, .09))
  // (the radio: its window, eight keys and two knobs)
  P.push(pillow(rubber, .283, .8, .02, .012, .058, .19, .004, .09), box(0x3a0d08, .2765, .813, .02, .002, .018, .1, .09)); for (let i = 0; i < 6; i++) P.push(box(glow, .2752, .813, -.02 + i * .016, .001, .008, .007, .09), box(dark, .2768, .785, -.03 + i * .02, .004, .014, .016, .09), box(glow, .2745, .785, -.03 + i * .02, .001, .0025, .006, .09))
  for (const z of [-.06, .1]) P.push(part(new THREE.CylinderGeometry(.014, .015, .014, 20).rotateZ(PI / 2 + .09), dark, { x: .275, y: .802, z }))
  // (the climate panel: its window between six keys)
  P.push(pillow(rubber, .278, .735, .02, .012, .045, .19, .004, .09), box(0x3a0d08, .2712, .738, .02, .002, .02, .07, .09)); for (const z of [.002, .014, .032]) P.push(box(glow, .27, .738, z, .001, .011, .006, .09)); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) P.push(box(dark, .2715, .738, .02 + s * (.05 + i * .017), .004, .028, .014, .09), box(glow, .2692, .738, .02 + s * (.05 + i * .017), .001, .0025, .006, .09))
  P.push(pillow(dark, .276, .68, .02, .012, .046, .19, .006, .09), box(satin, .269, .694, .02, .002, .003, .05, .09))
  // the vents at the ends, the light switch, the stalks and the column's shroud
  for (const [z, w] of [[-.64, .11], [.62, .11]]) { P.push(pillow(rubber, .372, .85, z, .03, .07, w, .01, .1)); for (let i = 0; i < 4; i++) P.push(box(edge, .3555, .828 + i * .0145, z, .003, .003, w - .014, .1)) }
  P.push(part(new THREE.CylinderGeometry(.022, .023, .016, 24).rotateZ(PI / 2 + .1), rubber, { x: .35, y: .75, z: -.6 }), box(glow, .341, .765, -.6, .002, .003, .004))
  P.push(pillow(dark, .24, .75, -.35, .26, .09, .1, .03, -.24, 0, 0, 2)); for (const s of [-1, 1]) P.push(pillow(rubber, .2, .795, -.35 + s * .12, .014, .016, .15, .007, 0, -s * .12, 0, 2), pillow(dark, .2, .803, -.35 + s * .185, .018, .022, .03, .008, 0, -s * .12))
  return P
}

function tunnel() {
  const P = [
    pillow(dark, -.12, .46, 0, .98, .2, .24, .03, 0, 0, 0, 2), pillow(dark, .2, .555, .01, .28, .09, .22, .03, .32, 0, 0, 2),
    // the gear lever in its boot, a round knob with a pale top; behind it the handbrake
    pillow(rubber, .07, .585, 0, .15, .03, .13, .012, .1), part(new THREE.CylinderGeometry(.013, .05, .1, 16), 0x17191b, { x: .07, y: .635, z: 0 }), part(new THREE.CylinderGeometry(.006, .007, .1, 10), satin, { x: .062, y: .71, z: 0, rz: .1 }),
    part(new THREE.SphereGeometry(.027, 20, 14), dark, { x: .056, y: .768, z: 0, sy: 1.1 }), part(new THREE.CylinderGeometry(.013, .015, .004, 20), satin, { x: .053, y: .7965, z: 0, rz: .1 }),
    pillow(rubber, -.13, .572, .0, .12, .02, .1, .008), pillow(dark, -.24, .6, -.035, .3, .035, .032, .014, .13, 0, 0, 2), pillow(satin, -.098, .622, -.035, .02, .018, .018, .006, .13),
    // the switches beside it and the armrest folded down between the seats
    ...[0, 1, 2].map(i => pillow(rubber, -.05 - i * .028, .578, .052, .022, .014, .03, .003)), pillow(cloth, -.52, .66, .02, .34, .07, .15, .03, 0, 0, 0, 2),
  ]
  for (let i = 0; i < 6; i++) P.push(ring(0x0c0d0e, 0, 0, .024 + i * .0045, .0018).rotateZ(PI / 2).translate(.07, .672 - i * .015, 0))
  return P
}

// a front seat at z: a flat, square 1990s one in cloth, its bolsters and its open headrest
function seat(z, tunnelSide) {
  const base = [pillow(rubber, 0, -.08, 0, .5, .06, .44, .02), pillow(cloth, 0, 0, 0, .52, .12, .3, .045, .06, 0, 0, 2), pillow(cloth2, .23, -.005, 0, .09, .12, .47, .04, .06, 0, 0, 2)]
  const back = [pillow(cloth, 0, .32, 0, .11, .58, .29, .045, 0, 0, 0, 2), pillow(cloth2, -.05, .32, 0, .06, .62, .46, .03, 0, 0, 0, 2), pillow(cloth2, .01, .59, 0, .1, .12, .44, .04, 0, 0, 0, 2)]
  for (const s of [-1, 1]) { base.push(pillow(cloth2, -.01, .025, s * .2, .5, .13, .1, .04, .06, s * .12, 0, 2)); back.push(pillow(cloth2, .025, .27, s * .195, .14, .5, .095, .04, 0, 0, s * .2, 2), part(new THREE.CylinderGeometry(.006, .006, .1, 8), satin, { x: -.01, y: .68, z: s * .05 })) }
  for (let i = 0; i < 4; i++) back.push(box(rubber, .0565, .14 + i * .11, 0, .001, .003, .27)); back.push(pillow(cloth2, .005, .765, 0, .09, .15, .26, .035, 0, 0, 0, 2))
  return [...placed(base, { x: -.24, y: .53, z }), ...placed(back, { x: -.5, y: .55, z, rz: .24 }), pillow(gloss, -.42, .63, z - tunnelSide * .245, .024, .09, .02, .006, .25), box(0xa82018, -.43, .675, z - tunnelSide * .245, .016, .005, .013, .25)]
}
// the back seat over the whole width, its headrests, and the load bay: carpet, cover, the tailgate's inside
function rear() {
  const P = [pillow(cloth, -1.22, .52, 0, .5, .16, 1.26, .05, .06, 0, 0, 2), pillow(cloth, -1.5, .8, 0, .15, .52, 1.26, .05, .22, 0, 0, 2), box(cloth2, -1.86, .62, 0, .62, .04, 1.1), box(black, -1.84, .905, 0, .56, .012, 1.12), box(dark, -2.14, .76, 0, .05, .4, 1.2)]
  for (const z of [-.42, .42]) P.push(pillow(cloth2, -1.6, 1.09, z, .07, .11, .24, .03, .2, 0, 0, 2))
  for (const s of [-1, 1]) P.push(box(dark, -1.75, .7, s * .66, .8, .42, .16))
  return P
}

// (lit: the colour its switches glow in)
function door(s, lit) {
  const at = z => s * z, P = [box(dark, -.345, .63, at(.77), .2, .58, .09)]
  // (the pillar's foot; the front door, and the rear one after it)
  for (const [x, w] of [[.18, 1.0], [-.86, .98]]) P.push(box(dark, x, .62, at(.755), w, .5, .12), pillow(soft, x, .895, at(.735), w, .06, .13, .025, 0, 0, 0, 2), pillow(cloth, x, .74, at(.69), w * .84, .13, .018, .008, 0, 0, 0, 2), pillow(soft, x - .06, .635, at(.668), w * .62, .055, .08, .022, 0, 0, 0, 2), pillow(satin, x + .2, .765, at(.678), .09, .018, .014, .006), pillow(dark, x + .04, .7, at(.655), .16, .03, .03, .012), pillow(rubber, x, .44, at(.68), w * .8, .1, .05, .016))
  for (let i = 0; i < 4; i++) P.push(pillow(rubber, .2 - i * .034, .668, at(.655), .024, .012, .024, .004), box(lit, .2 - i * .034, .6746, at(.655), .006, .001, .002))
  return P
}

// ---------- the roof and what stands and hangs round it ----------
const LEAN = .4, SILL = .92
const pillar = (s, color, outline) => sheet(color, outline, s * .75, .05, s * LEAN, SILL)
// (paint: the car's colour, on the mirrors)
function shell(paint, lit) {
  const P = [
    box(black, -.72, .36, 0, 2.9, .1, 1.5), pillow(lining, -.72, 1.4, 0, 2.1, .05, 1.14, .02, 0, 0, 0, 2), pillow(lining, .3, 1.375, 0, .14, .03, 1.1, .012, -.1),
    // the lamps over the mirror, the mirror
    pillow(0x83857d, .2, 1.366, 0, .12, .02, .2, .008), pillow(0xdcdac8, .2, 1.3545, -.05, .05, .003, .05, .001), pillow(0xdcdac8, .2, 1.3545, .05, .05, .003, .05, .001),
    ...placed([pillow(gloss, .016, 0, 0, .034, .074, .25, .016, 0, 0, 0, 2), mirrorGlass(.238, .064).translate(-.0031, 0, 0)], { x: .33, y: 1.285, z: -.01, ry: .18 }), box(gloss, .365, 1.32, 0, .014, .07, .02, .5),
    pillow(cloth2, -1.74, 1.36, 0, .1, .05, 1.06, .02),
  ]
  for (const s of [-1, 1]) {
    P.push(
      // windscreen pillars, the pillars between the windows and the rails over them
      box(lining, .715, 1.15, s * .632, .86, .05, .06, -.555, 0, -s * .19), box(black, .72, 1.155, s * .668, .88, .055, .03, -.555, 0, -s * .19),
      pillow(lining, -.7, 1.355, s * .56, 2.12, .05, .07, .02),
      pillar(s, soft, [[-.24, .9], [-.37, .9], [-.37, 1.36], [-.27, 1.36]]), pillar(s, soft, [[-1.12, .9], [-1.24, .9], [-1.2, 1.36], [-1.06, 1.36]]),
      pillar(s, soft, [[-1.88, .9], [-2.12, .9], [-1.78, 1.36], [-1.66, 1.36]]),
      // sun visors, handles, the belts
      pillow(lining, .24, 1.352, s * .33, .16, .02, .4, .008, -.06, 0, 0, 2), ...(s > 0 ? [pillow(0x83857d, -.05, 1.33, .535, .2, .018, .018, .008, 0, 0, 0, 2)] : []), pillow(0x83857d, -.92, 1.33, s * .535, .2, .018, .018, .008, 0, 0, 0, 2),
      box(0x1f2327, -.4, .97, s * .665, .046, .62, .004, .1, s * .2),
      // the wing mirrors on their triangles, green caps and glass
      sheet(gloss, [[.62, .92], [.86, .92], [.66, 1.06]], s * .755, .02, s * .3, .92),
      ...placed([pillow(paint, .05, .004, 0, .1, .128, .19, .035, 0, 0, 0, 2), pillow(gloss, .008, 0, 0, .02, .124, .188, .012, 0, 0, 0, 2), mirrorGlass(.168, .102, s * .04).translate(-.0042, 0, 0)], { x: .7, y: 1.005, z: s * .9, ry: -s * .3 }), pillow(gloss, .74, .955, s * .8, .06, .034, .1, .012),
      ...door(s, lit))
  }
  return P
}
function pedals() {
  // (three of them: this one is changed by hand)
  const P = [box(rubber, .02, .415, -.35, .6, .008, .46), box(rubber, .02, .415, .4, .6, .008, .46)]
  for (const [z, w, h] of [[-.5, .062, .05], [-.4, .07, .05], [-.29, .042, .12]]) P.push(box(black, .32, .55, z, .012, .16, .014), pillow(rubber, .3, .49, z, .014, h, w, .005, -.35, 0, 0, 2))
  return P
}

// all of an estate's cabin but the dash and what is between the seats
export const estateCabin = (paint, lit) => [...seat(.37, 1), ...seat(-.37, -1), ...rear(), ...shell(paint, lit), ...pedals()]
export const avantTrim = () => seenFrom(AVANT_EYE, merge([shadeCabin([...dash(), ...tunnel(), ...estateCabin(AVANT_GREEN, glow)])]))

// ---------- the instruments ----------
// one canvas: revs to the left, speed to the right, fuel and heat small above the display that shows the gear, what is on, and
// what the wheels stand on
const W = 1024, H = 384
export function avantDisplay() {
  const canvas = document.createElement('canvas')
  canvas.width = W; canvas.height = H
  const c = canvas.getContext('2d'), texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace; texture.generateMipmaps = false; texture.minFilter = THREE.LinearFilter
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(.392, .147), nearEye(new THREE.MeshBasicMaterial({ map: texture })))
  screen.rotation.y = -PI / 2; screen.position.set(.366, .956, -.35)
  const ink = '#f1efe6', red = '#ff3d22', dim = '#8e8c84', R = 152, FROM = PI * .78, SWEEP = PI * 1.44
  const text = (v, x, y, size, color = ink, w = 600) => { c.font = `${w} ${size}px sans-serif`; c.fillStyle = color; c.fillText(v, x, y) }
  // what of a dial never changes, drawn once
  function face(g, x, y, r, max, step, each, name, hot = Infinity, scale = 1) {
    const at = v => FROM + SWEEP * v / max
    g.fillStyle = '#0a0b0c'; g.beginPath(); g.arc(x, y, r, 0, PI * 2); g.fill(); g.strokeStyle = '#4b4f53'; g.lineWidth = 5; g.stroke()
    for (let v = 0; v <= max + 1e-6; v += each) {
      const a = at(v), big = Math.abs(v / step - Math.round(v / step)) < 1e-6
      g.strokeStyle = v >= hot ? red : ink; g.lineWidth = big ? 5 : 2.5; g.beginPath(); g.moveTo(x + cos(a) * (r - 8), y + sin(a) * (r - 8)); g.lineTo(x + cos(a) * (r - (big ? 28 : 20)), y + sin(a) * (r - (big ? 28 : 20))); g.stroke()
      if (big && (max < 100 || Math.round(v / step) % 2 === 0)) { g.font = `600 ${max > 100 ? 23 : 30}px sans-serif`; g.fillStyle = v >= hot ? red : ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(v / scale, x + cos(a) * (r - 48), y + sin(a) * (r - 48)) }
    }
    g.textBaseline = 'alphabetic'; g.font = '500 17px sans-serif'; g.fillStyle = dim; g.fillText(name, x, y + r * .56)
  }
  const back = document.createElement('canvas'); back.width = W; back.height = H
  const b0 = back.getContext('2d'); b0.fillStyle = '#0d0f11'; b0.fillRect(0, 0, W, H); b0.textAlign = 'center'
  const RX = 188, SX = W - 188, DY = 200
  face(b0, RX, DY, R, 7, 1, .25, '1/min x 1000', AVANT.redline / 1000 - .1); face(b0, SX, DY, R, 260, 20, 10, 'km/h')
  function needle(x, y, k, r) {
    const a = FROM + SWEEP * Math.min(1, Math.max(0, k))
    c.strokeStyle = red; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - cos(a) * 22, y - sin(a) * 22); c.lineTo(x + cos(a) * r, y + sin(a) * r); c.stroke()
    c.fillStyle = '#17191b'; c.beginPath(); c.arc(x, y, 20, 0, PI * 2); c.fill()
  }
  function small(x, y, name, k) {
    c.strokeStyle = '#4b4f53'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 40, PI * 1.12, PI * 1.88); c.stroke()
    const a = PI * (1.14 + .72 * k); c.strokeStyle = red; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + cos(a) * 38, y + sin(a) * 38); c.stroke(); text(name, x, y + 20, 14, dim)
  }
  function paint(car, flashOn = false) {
    const b = car.box
    c.drawImage(back, 0, 0); c.textAlign = 'center'
    needle(RX, DY, b.rpm / 7000, R - 26); needle(SX, DY, Math.abs(car.v) * KMH / 260, R - 26)
    small(462, 74, 'FUEL', .72); small(562, 74, 'TEMP', .5)
    // the display, red on black
    c.fillStyle = '#1b0605'; c.fillRect(404, 112, 216, 214)
    text(b.launch ? 'LAUNCH' : b.gear < 0 ? 'R' : (b.manual ? 'M' : 'D') + b.gear, 512, 186, b.launch ? 42 : 68, red, 700)
    text(`${Math.round(Math.abs(car.v) * KMH)} km/h`, 512, 226, 28, red)
    text(car.surface === 'asphalt' ? car.winter > .5 ? 'SNOW' : car.wet > .3 ? 'WET ROAD' : 'DRY ROAD' : car.winter > .5 ? 'SNOW' : car.surface === 'gravel' ? 'GRAVEL' : 'OFF-ROAD', 512, 260, 20, '#c73421')
    // (how much each pair of wheels spins or slides: front over rear)
    for (const [i, k] of [car.workF, car.workR].entries()) { const w = Math.min(1, Math.max(car.spin, (k - .6) * .6, 0)); c.fillStyle = '#4a120c'; c.fillRect(436, 272 + i * 14, 152, 9); c.fillStyle = red; c.fillRect(436, 272 + i * 14, 152 * w, 9) }
    text(b.cruise > 0 ? `CC ${b.cruise}` : '4WD', 512, 320, 17, '#c73421')
    if (car.abs && flashOn) text('ABS', 512, 356, 24, '#ffb020', 700)
    texture.needsUpdate = true
  }
  return { screen, paint }
}
export const AVANT_COLUMN = { at: COLUMN, tilt: -.3, size: .95 }
