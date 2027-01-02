// The inside of the Passat (passat.js; cockpit.js puts it together): the steering wheel, a wide, level dash whose air vents run
// all the way across it with a small clock in the middle, the radio and the climate controls under it, the console with the
// gear selector, and the instruments, two dials drawn on a screen with what the car is doing between them. The seats, the doors,
// the back and the roof are the Avant's, a little bigger (avantcabin.js estateCabin). Colours and light are baked into the vertices.
import * as THREE from 'three/webgpu'
import { merge, part } from '../../world/kit.js'
import { KMH } from '../../world/walk.js'
import { PASSAT, PASSAT_DSC } from '../../world/m5drive.js'
import { estateCabin } from './avantcabin.js'
import { black, box, nearEye, pillow, placed, ring, seenFrom, shadeCabin } from './cabinparts.js'
import { PASSAT_SILVER } from './passat.js'

const soft = 0x25282c, dark = 0x1b1e21, rubber = 0x101214, gloss = 0x0c0e10, satin = 0x9aa4ad, wood = 0x6d5f50, lit = 0xe8eef4
const { cos, sin, PI } = Math
export const PASSAT_EYE = [-.28, 1.205, -.365]
export const PASSAT_COLUMN = { at: [.15, .815, -.365], tilt: -.3, size: .96 }

export function passatSteeringWheel() {
  const parts = [
    part(new THREE.TorusGeometry(.18, .0155, 12, 72).rotateY(-PI / 2), dark), ring(rubber, 0, 0, .165, .002, -.011),
    // a small round cushion, a bright ring on it
    pillow(rubber, -.014, 0, 0, .03, .118, .136, .05, 0, 0, 0, 3), pillow(soft, -.023, 0, 0, .03, .106, .124, .046, 0, 0, 0, 3), ring(satin, 0, 0, .021, .0018, -.0395),
    // the spoke pointing down, split in two
    ...[-1, 1].map(s => pillow(satin, -.006, -.112, s * .02, .016, .098, .012, .005)), pillow(rubber, -.002, -.112, 0, .014, .1, .03, .006),
  ]
  // the two level spokes, each with its keys
  for (const s of [-1, 1]) {
    parts.push(pillow(soft, -.006, .004, s * .118, .024, .062, .1, .014, 0, 0, 0, 2), pillow(satin, -.013, -.026, s * .118, .014, .006, .096, .003), pillow(gloss, -.0195, .008, s * .112, .006, .04, .058, .008))
    for (const [y, z] of [[.016, .098], [.016, .126], [0, .112]]) parts.push(box(lit, -.0235, y, s * z, .001, .0025, .008))
    parts.push(pillow(dark, .014, .034, s * .136, .008, .05, .03, .004))
  }
  return shadeCabin(parts.map(g => g.translate(0, 1, 0))).translate(0, -1, 0)
}

// ---------- the dash ----------
function dash() {
  const P = [
    // the bonnet outside, and the wipers' well
    box(PASSAT_SILVER, 1.74, .865, 0, 1.3, .07, 1.5, -.085), box(black, 1.1, .915, 0, .16, .06, 1.5),
    // the top: a long soft slab up to the windscreen, a low hood over the instruments
    pillow(soft, .79, .9, 0, .68, .07, 1.52, .03, .03, 0, 0, 2), pillow(soft, .46, .885, 0, .16, .1, 1.5, .035, .06, 0, 0, 2),
    pillow(soft, .44, 1.058, -.365, .24, .034, .46, .016, -.05, 0, 0, 3), pillow(soft, .48, .965, -.365, .18, .19, .45, .03, 0, 0, 0, 2),
    box(gloss, .381, .968, -.365, .012, .156, .4), ...[-1, 1].map(s => pillow(soft, .376, .972, -.365 + s * .212, .1, .17, .026, .012, 0, 0, 0, 2)),
    // the lower half with the glove box: its lid's gap and its latch
    pillow(dark, .46, .64, 0, .2, .3, 1.5, .05, 0, 0, 0, 2), pillow(dark, .365, .645, .44, .05, .17, .5, .02, .1, 0, 0, 2), box(rubber, .341, .735, .44, .012, .004, .5), pillow(satin, .338, .7, .44, .01, .014, .09, .004),
    // the band across the whole of it: a dark slot, the trim under it
    pillow(rubber, .395, .838, .2, .03, .072, 1.02, .01), pillow(rubber, .395, .838, -.66, .03, .072, .16, .01), pillow(wood, .385, .782, .2, .016, .03, 1.02, .006), pillow(wood, .385, .782, -.66, .016, .03, .16, .006),
    box(satin, .376, .7995, .2, .006, .004, 1.02), box(satin, .376, .7995, -.66, .006, .004, .16),
  ]
  for (let i = 0; i < 4; i++) for (const [z, w] of [[.2, 1.0], [-.66, .145]]) P.push(box(satin, .379, .815 + i * .0155, z, .004, .0035, w))
  // the clock in the middle of it
  P.push(part(new THREE.CylinderGeometry(.033, .035, .016, 28).rotateZ(PI / 2), satin, { x: .378, y: .838, z: .03 }), part(new THREE.CylinderGeometry(.029, .029, .018, 28).rotateZ(PI / 2), gloss, { x: .3765, y: .838, z: .03 }),
    box(lit, .3665, .847, .03, .001, .018, .0025), box(lit, .3665, .8345, .037, .001, .0025, .014), ...[0, 1, 2, 3].map(i => box(lit, .3668, .838 + cos(i * PI / 2) * .024, .03 + sin(i * PI / 2) * .024, .001, i % 2 ? .002 : .005, i % 2 ? .005 : .002)))
  // the radio in its black panel: a knob at each side, the disc's slot, six keys for the stations and a row of small ones
  const radio = [pillow(gloss, 0, 0, 0, .012, .135, .262, .008), pillow(satin, -.006, .045, 0, .004, .013, .136, .002), box(black, -.0085, .045, 0, .001, .006, .126)]
  for (const z of [-.096, .096]) {
    radio.push(ring(satin, 0, z, .0285, .0016, -.0065), part(new THREE.CylinderGeometry(.0225, .025, .024, 28).rotateZ(PI / 2), soft, { x: -.018, z }), ring(satin, 0, z, .0215, .0014, -.03), box(lit, -.0305, .0125, z, .001, .011, .0025))
    for (const a of [-2.2, -1.1, 0, 1.1, 2.2]) radio.push(box(lit, -.0065, cos(a) * .0345, z + sin(a) * .0345, .001, .003, .003))
  }
  for (const y of [.014, -.014]) for (const z of [-.038, 0, .038]) radio.push(pillow(soft, -.009, y, z, .008, .022, .033, .003), box(lit, -.0135, y, z, .001, .0025, .009))
  for (const z of [-.096, -.048, 0, .048, .096]) radio.push(pillow(dark, -.008, -.049, z, .006, .014, .038, .003), box(z ? lit : 0xd03a2a, -.0115, -.049, z, .001, .0025, .01))
  P.push(pillow(soft, .37, .69, .03, .1, .16, .29, .02, .12, 0, 0, 2), ...placed(radio, { x: .318, y: .698, z: .03, rz: .12 }))
  // the climate: three knobs with what they are set to, and a row of keys
  P.push(pillow(gloss, .318, .583, .03, .03, .056, .25, .01, .12))
  for (const z of [-.06, .03, .12]) P.push(part(new THREE.CylinderGeometry(.019, .021, .02, 24).rotateZ(PI / 2 + .12), dark, { x: .296, y: .585, z }), ring(satin, 0, 0, .0195, .0015).rotateZ(.12).translate(.2865, .586, z), box(lit, .285, .599, z, .001, .008, .002, .12))
  for (const z of [-.02, .008, .052, .08]) P.push(box(lit, .302, .588, z, .001, .002, .01, .12))
  // the light switch, the stalks and the column's shroud
  P.push(part(new THREE.CylinderGeometry(.024, .026, .018, 24).rotateZ(PI / 2 + .1), rubber, { x: .362, y: .725, z: -.63 }), box(lit, .352, .738, -.63, .001, .004, .002))
  P.push(pillow(dark, .26, .765, -.365, .26, .09, .1, .03, -.24, 0, 0, 2)); for (const s of [-1, 1]) P.push(pillow(rubber, .22, .81, -.365 + s * .12, .014, .016, .15, .007, 0, -s * .12, 0, 2), pillow(dark, .22, .818, -.365 + s * .185, .018, .022, .03, .008, 0, -s * .12))
  return P
}

function tunnel() {
  const P = [
    pillow(dark, -.12, .47, 0, .98, .2, .25, .03, 0, 0, 0, 2), pillow(dark, .2, .53, .02, .28, .08, .25, .03, .14, 0, 0, 2), pillow(gloss, .03, .572, 0, .36, .014, .2, .006), box(satin, .03, .577, .103, .36, .006, .004), box(satin, .03, .577, -.103, .36, .006, .004),
    // the gear selector in its gate, the handbrake's switch beside it
    pillow(rubber, .07, .583, -.02, .13, .012, .07, .005), part(new THREE.CylinderGeometry(.008, .01, .07, 12), satin, { x: .07, y: .62, z: -.02, rz: .12 }), pillow(dark, .06, .672, -.02, .05, .07, .046, .02, .12, 0, 0, 3), pillow(satin, .0365, .678, -.02, .006, .04, .02, .003, .12),
    ...[0, 1, 2, 3].map(i => box(i === 3 ? lit : 0x6d757c, .115 - i * .03, .5905, .026, .008, .001, .006)), pillow(dark, -.03, .583, -.055, .034, .014, .03, .005), box(0xd03a2a, -.03, .5905, -.055, .008, .001, .008),
    // two cups' holders, and the armrest
    ...[-.045, .045].map(z => part(new THREE.CylinderGeometry(.036, .033, .012, 24), black, { x: -.12, y: .576, z })), pillow(soft, -.43, .665, 0, .36, .07, .19, .03, 0, 0, 0, 2),
  ]
  return P
}

export const passatTrim = () => seenFrom(PASSAT_EYE, merge([shadeCabin([...dash(), ...tunnel(), ...estateCabin(PASSAT_SILVER, lit).map(g => g.scale(1.03, 1.02, 1.04))])]))

// ---------- the instruments ----------
// one screen: revs to the left, speed to the right, and the gear, the speed in figures, the ground and what is on between them
const W = 1024, H = 384
export function passatDisplay() {
  const canvas = document.createElement('canvas')
  canvas.width = W; canvas.height = H
  const c = canvas.getContext('2d'), texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace; texture.generateMipmaps = false; texture.minFilter = THREE.LinearFilter
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(.384, .144), nearEye(new THREE.MeshBasicMaterial({ map: texture })))
  screen.rotation.y = -PI / 2; screen.position.set(.372, .968, -.365)
  const ink = '#eef4fa', dim = '#8a97a5', sky = '#58b4ff', amber = '#ffb020', R = 158, FROM = PI * .75, SWEEP = PI * 1.5, RX = 190, SX = W - 190, DY = 200
  const text = (v, x, y, size, color = ink, w = 500) => { c.font = `${w} ${size}px sans-serif`; c.fillStyle = color; c.fillText(v, x, y) }
  // what of a dial never changes, drawn once
  function face(g, x, max, step, each, name, hot = Infinity) {
    g.strokeStyle = '#26323f'; g.lineWidth = 12; g.beginPath(); g.arc(x, DY, R - 4, FROM, FROM + SWEEP); g.stroke()
    for (let v = 0; v <= max + 1e-6; v += each) {
      const a = FROM + SWEEP * v / max, big = Math.abs(v / step - Math.round(v / step)) < 1e-6, r = R - 14
      g.strokeStyle = v >= hot ? '#ff5148' : ink; g.lineWidth = big ? 4 : 2; g.beginPath(); g.moveTo(x + cos(a) * r, DY + sin(a) * r); g.lineTo(x + cos(a) * (r - (big ? 16 : 9)), DY + sin(a) * (r - (big ? 16 : 9))); g.stroke()
      if (big && (max < 100 || Math.round(v / step) % 2 === 0)) { g.font = `500 ${max > 100 ? 21 : 27}px sans-serif`; g.fillStyle = v >= hot ? '#ff5148' : ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(v, x + cos(a) * (r - 38), DY + sin(a) * (r - 38)) }
    }
    g.textBaseline = 'alphabetic'; g.font = '500 16px sans-serif'; g.fillStyle = dim; g.fillText(name, x, DY + R * .72)
  }
  const back = document.createElement('canvas'); back.width = W; back.height = H
  const b0 = back.getContext('2d'); b0.fillStyle = '#05080c'; b0.fillRect(0, 0, W, H); b0.textAlign = 'center'
  face(b0, RX, 7, 1, .5, '1/min x 1000', PASSAT.redline / 1000 - .2); face(b0, SX, 240, 20, 10, 'km/h')
  // a dial's hand, and the ring filled up to it
  function hand(x, k) {
    const a = FROM + SWEEP * Math.min(1, Math.max(0, k))
    c.strokeStyle = sky; c.lineWidth = 12; c.beginPath(); c.arc(x, DY, R - 4, FROM, a); c.stroke()
    c.strokeStyle = ink; c.lineWidth = 6; c.beginPath(); c.moveTo(x + cos(a) * 62, DY + sin(a) * 62); c.lineTo(x + cos(a) * (R - 12), DY + sin(a) * (R - 12)); c.stroke()
  }
  function paint(car, flashOn = false) {
    const b = car.box, kmh = Math.abs(car.v) * KMH
    c.drawImage(back, 0, 0); c.textAlign = 'center'; c.lineCap = 'butt'
    hand(RX, b.rpm / 7000); hand(SX, kmh / 240)
    text((b.rpm / 1000).toFixed(1), RX, DY + 16, 44); text(Math.round(kmh), SX, DY + 18, 52, ink, 600)
    text(b.launch ? 'LAUNCH' : b.gear < 0 ? 'R' : (b.manual ? 'M' : 'D') + b.gear, 512, 118, b.launch ? 40 : 76, ink, 600)
    text(car.surface === 'asphalt' ? car.winter > .5 ? 'SNOW' : car.wet > .3 ? 'WET ROAD' : 'DRY ROAD' : car.winter > .5 ? 'SNOW' : car.surface === 'gravel' ? 'GRAVEL' : 'OFF-ROAD', 512, 172, 22, dim)
    text('SLIP', 460, 212, 16, dim); text('GRIP', 460, 238, 16, dim)
    c.fillStyle = '#26323f'; c.fillRect(490, 201, 96, 9); c.fillRect(490, 227, 96, 9)
    c.fillStyle = amber; c.fillRect(490, 201, 96 * Math.min(1, Math.max(Math.abs(car.slip) / .8, car.spin || 0)), 9); c.fillStyle = sky; c.fillRect(490, 227, 96 * car.grip, 9)
    text(PASSAT_DSC[b.dsc], 512, 290, 22, b.dsc || b.cut > .01 && flashOn ? amber : dim)
    if (b.cruise > 0) text(`CC ${b.cruise}`, 512, 322, 22, '#6fe9ac')
    if (car.abs && flashOn) text('ABS', 512, 358, 24, amber, 700)
    texture.needsUpdate = true
  }
  return { screen, paint }
}
