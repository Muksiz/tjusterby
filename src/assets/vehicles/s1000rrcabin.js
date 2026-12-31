// First-person rider cockpit for the BMW S1000RR (s1000rr.js; assembled by cockpit.js):
// sculpted M Motorsport fuel tank, CNC triple clamp, pivoting clip-on handlebars with levers & fluid cup,
// tinted double-bubble windscreen frame, dual mirrors, and a live 6.5" BMW M TFT instrument screen
// showing speed, gear, 14,600 rpm rev bar, live lean angle, WHEELIE angle badge, DTC and grip.
import * as THREE from 'three/webgpu'
import { part } from '../../world/kit.js'
import { KMH } from '../../world/walk.js'
import { S1000RR, S1000RR_DSC } from '../../world/m5drive.js'
import { alloy, black, blue, box, button, edge, mirrorGlass, nearEye, pad, placed, red, shadeTrim } from './cabinparts.js'
import { roundel } from './roundel.js'
import { MOTO, S1000RR_BLUE, S1000RR_CYAN, S1000RR_RED, S1000RR_WHITE } from './s1000rr.js'

const GOLD = 0xc99c38, CARBON = 0x1a1e24, TANK = S1000RR_WHITE, SCREEN_EDGE = 0x162230
const DEG = 180 / Math.PI

export const S1000RR_EYE = MOTO.eye
export const S1000RR_COLUMN = { at: [.46, .91, 0], tilt: MOTO.rake, size: 1, steerAxis: 'y' }

// Pivoting steering head: CNC upper triple clamp, gold fork caps, BMW roundel stem nut, clip-on bars,
// grips, switchgear pods, levers and front brake fluid reservoir. Built around (0, 0, 0) in steering-head space.
export function s1000rrHandlebars() {
  const parts = [
    // CNC upper triple clamp bridge
    box(CARBON, 0, 0, 0, .078, .022, .23),
    box(alloy, 0, .012, 0, .062, .004, .21),
    // Steering stem nut with tiny BMW roundel
    part(new THREE.CylinderGeometry(.021, .023, .016, 16), alloy, { x: -.005, y: .018, z: 0 }),
    roundel(0, 0, 0, .014, 0).rotateX(-Math.PI / 2).translate(-.005, .027, 0),
    // Key ignition barrel in front of clamp
    part(new THREE.CylinderGeometry(.016, .018, .026, 14), black, { x: .042, y: .006, z: 0 }),
    part(new THREE.CylinderGeometry(.011, .011, .028, 12), alloy, { x: .042, y: .007, z: 0 }),
  ]
  for (const s of [-1, 1]) {
    // Gold anodized USD fork tops + blue/red DDC preload adjusters
    parts.push(
      part(new THREE.CylinderGeometry(.026, .026, .042, 14), GOLD, { x: 0, y: .014, z: s * .096 }),
      part(new THREE.CylinderGeometry(.016, .016, .012, 12), s > 0 ? blue : red, { x: 0, y: .038, z: s * .096 }),
      // Clip-on clamp + angled bar tube + textured black grip + bar end
      box(CARBON, -.022, -.016, s * .115, .046, .028, .045),
      box(CARBON, -.068, -.024, s * .215, .024, .024, .22, 0, s * .06, -s * .28),
      box(black, -.096, -.032, s * .305, .034, .034, .145, 0, s * .06, -s * .28),
      box(alloy, -.114, -.036, s * .375, .026, .026, .022, 0, s * .06, -s * .28),
      // Switchgear pod (M red start/kill switch on right, mode buttons on left)
      box(pad, -.066, -.022, s * .21, .042, .046, .046, 0, 0, -s * .24),
      button(s > 0 ? red : blue, -.088, -.012, s * .21, .009),
      button(edge, -.088, -.032, s * .21, .007),
      // Brake / clutch lever ahead of grip
      box(alloy, -.032, -.028, s * .285, .012, .014, .145, 0, 0, -s * .14),
    )
  }
  // Translucent brake fluid reservoir cup on right clip-on
  parts.push(
    part(new THREE.CylinderGeometry(.022, .020, .044, 14), 0xd8cfb4, { x: -.015, y: .048, z: .165 }),
    part(new THREE.CylinderGeometry(.023, .023, .012, 14), black, { x: -.015, y: .072, z: .165 }),
    box(CARBON, -.018, .018, .155, .01, .045, .012, .2),
  )
  return shadeTrim(parts)
}

// Fixed cockpit surroundings: sculpted fuel tank, front fairing cowl, windscreen surround, mirrors and TFT bezel.
export function s1000rrTrim() {
  const parts = [
    // Fuel tank crest visible at bottom of rider view + carbon centre spine + CNC aluminum fuel cap
    part(new THREE.SphereGeometry(1, 16, 12), TANK, { x: .15, y: .91, z: 0, sx: .31, sy: .14, sz: .205, rz: -.14 }),
    box(CARBON, .22, 1.028, 0, .18, .024, .125, -.1),
    part(new THREE.CylinderGeometry(.044, .048, .014, 16), alloy, { x: .20, y: 1.044, z: 0, rz: -.1 }),
    part(new THREE.CylinderGeometry(.028, .028, .016, 14), black, { x: .20, y: 1.046, z: 0, rz: -.1 }),

    // Continuous dark nose inner shroud & TFT dash binnacle (completely clear of the TFT screen!)
    box(CARBON, .66, .935, 0, .10, .14, .44, -.48),
    box(TANK, .72, .97, 0, .09, .06, .46, -.36),
    box(black, .585, .982, 0, .028, .122, .208, -.52), // TFT bezel
    box(edge, .572, 1.040, 0, .016, .009, .202, -.52), // top glare hood

    // Continuous curved windscreen brow trim frame
    box(SCREEN_EDGE, .65, 1.158, 0, .016, .012, .24, -.65),
  ]
  for (const s of [-1, 1]) {
    parts.push(
      // Flush M Motorsport stripes along sculpted tank shoulders
      box(S1000RR_BLUE, .16, 1.005, s * .105, .20, .006, .020, -.16, s * .42, s * .12),
      box(S1000RR_CYAN, .16, .992, s * .124, .20, .006, .016, -.16, s * .46, s * .12),
      box(S1000RR_RED, .16, .978, s * .140, .20, .006, .014, -.16, s * .50, s * .12),
      // Fairing nose cheeks cleanly outside the TFT display, anchoring windscreen & mirrors
      box(TANK, .67, .96, s * .225, .26, .075, .095, -.34, s * .14, -s * .28),
      box(CARBON, .52, .90, s * .235, .22, .055, .055, -.22, s * .1, -s * .16),
      // Windscreen side trim struts anchored from fairing shoulder up to top brow
      box(SCREEN_EDGE, .66, 1.06, s * .158, .016, .22, .016, -.32, -s * .32),
      // Aero wing mirrors anchored firmly into the fairing shoulder with reflective glass facing the rider
      box(CARBON, .675, 1.045, s * .275, .018, .155, .020, -.10, -s * .52),
      box(CARBON, .680, 1.120, s * .355, .042, .064, .118, 0, 0, -s * .30),
      ...placed([mirrorGlass(.105, .052)], { x: .656, y: 1.120, z: s * .352, ry: -s * .30 }),
    )
  }
  return shadeTrim(parts)
}

// Live 6.5" BMW M Motorsport TFT display: sweeping 14.6k rpm bar, giant speed, gear, lean angle & WHEELIE badge!
export function s1000rrDisplay() {
  const canvas = document.createElement('canvas')
  canvas.width = 640; canvas.height = 384
  const c = canvas.getContext('2d'), texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.generateMipmaps = false
  texture.minFilter = THREE.LinearFilter
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(.188, .106), nearEye(new THREE.MeshBasicMaterial({ map: texture })))
  screen.rotation.order = 'YXZ'
  screen.rotation.y = -Math.PI / 2
  screen.rotation.x = -.52 // tilted cleanly up toward rider's eyes
  screen.position.set(.568, .982, 0)

  const white = '#f4f8ff', muted = '#8fa4be', cyan = '#4cc8ff', blueHex = '#2374e8', redHex = '#ff383c', amber = '#ffb020', green = '#5de69c'
  const label = (value, x, y, size, color = white) => {
    c.font = 'bold ' + size + 'px sans-serif'
    c.fillStyle = color
    c.fillText(value, x, y)
  }
  const bg = c.createLinearGradient(0, 0, 0, 384)
  bg.addColorStop(0, '#101724')
  bg.addColorStop(1, '#05070c')

  function paint(car, flashOn = false) {
    c.fillStyle = bg
    c.fillRect(0, 0, 640, 384)

    const b = car.box, rpm = b.rpm, gear = b.gear
    const kmh = Math.round(Math.abs(car.v) * KMH)
    const upDeg = Math.round((car.up || 0) * DEG)
    const leanDeg = Math.round((car.lean || 0) * DEG)

    // Top shift-light bar (flashes red/white above 13,400 rpm!)
    if (rpm > 13400 && flashOn) {
      c.fillStyle = redHex
      c.fillRect(20, 10, 600, 12)
    } else {
      c.fillStyle = '#1b2434'
      c.fillRect(20, 10, 600, 8)
    }

    // Sweeping 14,600 rpm tachometer bar (48 segments rising smoothly across the top)
    const segs = 48
    const lit = Math.round(rpm / S1000RR.redline * segs)
    for (let i = 0; i < segs; i++) {
      const hot = i >= 41
      const mid = i >= 33
      c.fillStyle = i < lit ? (hot ? redHex : mid ? amber : i >= 22 ? blueHex : cyan) : (hot ? '#421a20' : '#253145')
      const h = 18 + Math.min(34, i * .85)
      c.fillRect(24 + i * 12.4, 88 - h, 9.5, h)
    }
    // Tachometer scale numbers (2, 4, 6, 8, 10, 12, 14)
    c.textAlign = 'center'
    for (let k = 2; k <= 14; k += 2) {
      const x = 24 + (k * 1000 / S1000RR.redline) * (segs * 12.4)
      label(String(k), x, 112, 18, k >= 14 ? redHex : muted)
    }

    // M Motorsport 3-stripe badge top-left under tach
    for (let i = 0; i < 3; i++) {
      c.fillStyle = i === 0 ? cyan : i === 1 ? blueHex : redHex
      c.beginPath()
      c.moveTo(28 + i * 13, 162); c.lineTo(39 + i * 13, 134)
      c.lineTo(50 + i * 13, 134); c.lineTo(39 + i * 13, 162)
      c.fill()
    }
    c.textAlign = 'left'
    label('S1000RR', 80, 158, 26, white)

    // Giant Speed readout (centre)
    c.textAlign = 'center'
    label(String(kmh), 320, 258, 122, white)
    label('km/h', 320, 290, 24, muted)

    // Gear indicator box (right)
    c.fillStyle = b.launch ? '#3d280c' : '#162133'
    c.fillRect(492, 136, 122, 126)
    c.strokeStyle = b.launch ? amber : cyan
    c.lineWidth = 3
    c.strokeRect(492, 136, 122, 126)
    const gTxt = b.launch ? 'LC' : gear < 0 ? 'R' : (b.manual ? 'M' : 'D') + gear
    label(gTxt, 553, 218, 68, b.launch ? amber : white)
    label(Math.round(rpm / 100) * 100 + ' RPM', 553, 252, 18, muted)

    // Left telemetry box: Live WHEELIE badge or LEAN ANGLE gauge!
    if (upDeg >= 4) {
      c.fillStyle = '#3c1420'
      c.fillRect(24, 178, 168, 96)
      c.strokeStyle = redHex
      c.lineWidth = 3
      c.strokeRect(24, 178, 168, 96)
      label('WHEELIE', 108, 214, 24, redHex)
      label(upDeg + '°', 108, 260, 44, white)
    } else {
      c.fillStyle = '#111a28'
      c.fillRect(24, 178, 168, 96)
      c.strokeStyle = '#293a52'
      c.lineWidth = 2
      c.strokeRect(24, 178, 168, 96)
      label('LEAN', 108, 208, 18, muted)
      const dir = leanDeg > 1 ? 'L ' : leanDeg < -1 ? 'R ' : ''
      label(dir + Math.abs(leanDeg) + '°', 108, 254, 40, Math.abs(leanDeg) >= 35 ? cyan : white)
    }

    // Bottom status bar: DTC, Cruise, ABS/DTC flash, surface & grip
    c.fillStyle = '#1c283a'
    c.fillRect(20, 310, 600, 2)
    c.textAlign = 'left'
    label(S1000RR_DSC[b.dsc], 28, 356, 24, b.dsc ? amber : cyan)
    if (b.cruise > 0) label('CC ' + b.cruise, 152, 356, 24, green)
    else if (car.abs && flashOn) label('ABS', 165, 356, 26, amber)
    else if (b.cut > .01 && flashOn) label('DTC', 165, 356, 26, amber)

    c.textAlign = 'right'
    const cond = car.winter > .5 ? 'SNOW' : car.wet > .3 ? 'WET' : 'DRY'
    label(cond + ' · ' + (car.surface === 'asphalt' ? 'RACE' : car.surface === 'gravel' ? 'GRAVEL' : 'OFF'), 470, 356, 22, muted)
    // Grip bar bottom right
    c.fillStyle = '#243146'
    c.fillRect(490, 336, 124, 20)
    c.fillStyle = car.grip < .55 ? amber : cyan
    c.fillRect(490, 336, 124 * Math.min(1, car.grip), 20)

    texture.needsUpdate = true
  }
  return { screen, paint }
}
