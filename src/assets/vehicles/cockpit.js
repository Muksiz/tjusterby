// Driver's view in M5 model space. +X is forward, +Z is the passenger side.
// Built on the first camera switch. Fixed trim, moving wheel and one screen.
import * as THREE from 'three/webgpu'
import { roundel } from './roundel.js'
import { merge, part } from '../../world/kit.js'
import { KMH, steerMax } from '../../world/walk.js'
import { M5, MODES, DSC } from '../../world/m5drive.js'

const leather = 0x191c23, black = 0x080a10, pad = 0x272d36, alloy = 0x8994a1, edge = 0x46525f
const red = 0xe82e3d, blue = 0x3889ec, ice = 0x6bbdff
const box = (color, x, y, z, w, h, d, rz = 0, rx = 0, ry = 0) =>
  part(new THREE.BoxGeometry(w, h, d), color, { x, y, z, rz, rx, ry })
const ring = (color, y, z, radius, width, x = 0) =>
  part(new THREE.TorusGeometry(radius, width, 8, 48).rotateY(-Math.PI / 2), color, { x, y, z })
const button = (color, x, y, z, radius) =>
  part(new THREE.CylinderGeometry(radius, radius, .008, 16).rotateZ(Math.PI / 2), color, { x, y, z })

// Bake soft cabin shading once. Avoid extra lights, shadows and shader
// variants for the instrument panel and controls.
function shadeTrim(parts) {
  const geo = merge(parts), { normal, color } = geo.attributes
  for (let i = 0; i < color.count; i++) {
    const k = .74 + .51 * normal.getY(i) - .16 * normal.getX(i)
    color.setXYZ(i, color.getX(i) * k, color.getY(i) * k, color.getZ(i) * k)
  }
  return geo
}

// Tinted mirror glass. Bake a soft sky/ground gradient into the vertices
// rather than drawing the whole world again for each mirror.
function mirror(x, y, z, width, height, angle) {
  const geo = part(new THREE.PlaneGeometry(width, height, 12, 12).rotateY(-Math.PI / 2),
    edge, { x, y, z, ry: angle })
  const { position, color } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const v = (position.getY(i) - y) / height, u = (position.getZ(i) - z) / width
    const light = (.1 + .085 * Math.tanh(10 * v) + .11 * Math.exp(-((v - .13) ** 2) * 28) +
      .048 * Math.exp(-((u + .22) ** 2) * 48)) * (1 - 1.6 * u * u)
    position.setY(i, y + v * height * (1 - .5 * u * u))
    color.setXYZ(i, light * .69, light * .89, light * 1.1)
  }
  return geo
}

function steeringWheel() {
  const parts = [
    ring(leather, 0, 0, .173, .022), ring(edge, 0, 0, .157, .002, -.015),
    box(red, -.001, .173, 0, .046, .044, .011),
    box(alloy, 0, -.119, 0, .028, .108, .05), box(black, -.01, -.119, 0, .02, .108, .038),
    button(edge, -.019, 0, 0, .077), button(pad, -.024, 0, 0, .073),
    roundel(-.033, 0, 0, .032, -Math.PI / 2),
  ]
  for (let i = 0; i < 80; i++) {
    const a = i * Math.PI / 40
    parts.push(box(i % 2 ? blue : red, -.018, .159 * Math.cos(a), .159 * Math.sin(a), .003, .002, .008, 0, a))
  }
  for (const s of [-1, 1]) {
    parts.push(
      box(edge, .038, .046, s * .11, .012, .104, .03, 0, -s * .28),
      box(alloy, .03, .078, s * .119, .004, .003, .014),
      box(alloy, 0, -.015, s * .114, .026, .063, .105, 0, s * .12),
      box(black, -.012, -.01, s * .114, .021, .055, .097, 0, s * .12),
      box(red, .002, .034, s * .123, .016, .034, .032, 0, -s * .3),
      box(pad, -.005, .051, s * .161, .039, .05, .033, 0, -s * .28),
      button(edge, -.023, -.006, s * .111, .014), button(alloy, -.028, -.006, s * .111, .008))
    for (const y of [-.018, .003]) for (const z of [.085, .137]) {
      parts.push(box(pad, -.024, y, s * z, .006, .016, .019), box(alloy, -.028, y, s * z, .002, .002, .009))
    }
  }
  parts.push(box(alloy, .03, .078, .119, .004, .014, .003))
  for (let i = 0; i < 3; i++) parts.push(box([ice, blue, red][i], -.022, -.107, (i - 1) * .008, .004, .016, .007, 0, .3))
  return shadeTrim(parts)
}

function trim() {
  const parts = [
    box(pad, .42, .902, 0, .217, .077, 1.78, .1),
    box(leather, .42, .905, 0, .232, .051, 1.78, .1),
    // Cowl, bonnet and the stitched upper dash.
    box(0x086957, 1.68, .908, 0, 1.48, .092, 1.76, -.074),
    box(black, .82, .932, 0, .59, .105, 1.82),
    box(pad, .78, .925, 0, .506, .113, 1.73, .055),
    box(leather, .58, .68, 0, .45, .405, 1.79),
    box(edge, .352, .851, 0, .02, .045, 1.77),
    box(blue, .34, .859, 0, .008, .006, 1.77),
    box(ice, .34, .866, 0, .008, .002, 1.77),
    box(black, .343, .802, 0, .03, .046, 1.74),
    box(black, .53, 1.028, -.142, .046, .174, .882),
    box(alloy, .53, .94, -.142, .046, .004, .882),
    box(leather, .313, .883, -.36, .29, .137, .162, -.22),
    box(black, .263, .939, -.36, .023, .017, .51),
    box(leather, .38, .956, .534, .088, .009, .412),
    box(edge, .38, .962, .534, .076, .004, .393),
    ...Array.from({ length: 26 }, (_, i) => box(black, .38, .965, .347 + i * .015, .069, .002, .01)),
    box(red, .321, .85, 0, .024, .023, .039),
    // Centre tunnel, drive selector and iDrive dial.
    box(leather, .035, .581, 0, .75, .202, .32),
    box(edge, .075, .686, 0, .52, .012, .276),
    box(black, .075, .696, 0, .507, .01, .264),
    box(alloy, .163, .72, -.063, .08, .036, .035, -.23),
    part(new THREE.CylinderGeometry(.048, .052, .023, 28), alloy, { x: .073, y: .713, z: .051 }),
    part(new THREE.CylinderGeometry(.043, .043, .008, 28), black, { x: .073, y: .728, z: .051 }),
    box(black, -.18, .385, 0, 1.68, .14, 1.77),
    box(leather, -.214, .51, .436, .54, .16, .533),
    box(pad, -.214, .58, .436, .48, .072, .357),
    box(leather, -.504, .855, .436, .14, .72, .541, .15),
    box(edge, -.38, 1.226, .436, .02, .036, .153),
    // Headliner and mirror surround.
    box(leather, -.28, 1.507, 0, 1.225, .08, 1.5),
    box(black, .55, 1.396, 0, .06, .115, .052),
    box(black, .485, 1.33, 0, .047, .084, .255, 0, 0, .17),
    mirror(.458, 1.33, -.005, .239, .069, .17),
  ]
  for (const s of [-1, 1]) {
    parts.push(
      box(pad, -.203, .612, .436 + s * .22, .486, .113, .091),
      box(0x127c6b, 1.68, .968, s * .48, 1.45, .011, .038, -.074, 0, s * .1),
      box(black, 1.035, .995, s * .38, .025, .02, .701),
      box(leather, .762, 1.222, s * .79, 1.054, .081, .097, -.49, 0, -s * .19),
      box(black, .762, 1.229, s * .837, 1.08, .087, .035, -.49, 0, -s * .19),
      box(leather, -.27, 1.421, s * .703, 1.33, .09, .09),
      box(leather, -.19, .729, s * .854, 1.65, .494, .132),
      box(pad, -.19, .957, s * .842, 1.65, .055, .162),
      box(blue, -.19, .861, s * .783, 1.6, .006, .01),
      box(alloy, .064, .842, s * .776, .156, .018, .024, .19),
      box(black, .575, .995, s * .928, .108, .058, .2),
      part(new THREE.SphereGeometry(1, 16, 8), black, { x: .596, y: 1.064, z: s * 1.04, sx: .071, sy: .081, sz: .143 }),
      box(black, .498, 1.065, s * 1.015, .022, .131, .237, 0, 0, -s * .32),
      mirror(.481, 1.065, s * 1.02, .212, .106, -s * .32))
    parts.push(box(leather, .26, .939, -.36 + .228 * s, .037, .033, .087))
    for (let i = 0; i < 3; i++) parts.push(box(alloy, .24, .939, -.36 + s * (.222 + .007 * i), .003, .014, .002))
    for (let i = 0; i < 51; i++) parts.push(box(edge, .303, .911, s * (.009 + i * .017), .003, .002, .009))
    for (let i = 0; i < 3; i++) parts.push(box(edge, .324, .789 + i * .013, s * .433, .009, .004, .839))
    for (let i = 0; i < 4; i++) parts.push(box(pad, .31, .852, s * (.04 + .036 * i), .035, .019, .03))
  }
  return shadeTrim(parts)
}

// A single emissive display at dashboard cadence. The left instrument
// cluster is centred on the driver's eye. The right pane shows tyre data.
function display() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024; canvas.height = 192
  const c = canvas.getContext('2d'), texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.generateMipmaps = false
  texture.minFilter = THREE.LinearFilter
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(.864, .162), new THREE.MeshBasicMaterial({ map: texture }))
  screen.rotation.y = -Math.PI / 2
  screen.position.set(.505, 1.028, -.142)
  const white = '#edf7ff', muted = '#9bb3ca', cyan = '#5adffa', alert = '#ff534d', amber = '#ffb020'
  function label(value, x, y, size, color = white) {
    c.font = 'bold ' + size + 'px sans-serif'
    c.fillStyle = color
    c.fillText(value, x, y)
  }
  const shade = c.createLinearGradient(0, 0, 0, 192)
  shade.addColorStop(0, '#18253a'); shade.addColorStop(1, '#040710')
  function paint(car, flashOn = false) {
    c.fillStyle = shade; c.fillRect(0, 0, 1024, 192)
    c.textAlign = 'center'
    const b = car.box, rpm = b.electric ? 0 : b.rpm, gear = b.gear
    for (let i = 0; i < 48; i++) {
      c.fillStyle = i >= 42 ? alert : i < rpm / M5.redline * 48 ? cyan : '#354761'
      c.fillRect(41 + 9 * i, 19, 7, 9 + i * .22)
    }
    label(Math.round(Math.abs(car.v) * KMH), 255, 118, 87)
    label('km/h', 255, 144, 20, muted)
    label(car.box.launch ? 'LAUNCH' : gear < 0 ? 'R' : (b.manual ? 'M' : 'D') + gear, 92, 113, car.box.launch ? 29 : 48)
    for (let i = 0; i < 3; i++) {
      c.fillStyle = i === 0 ? cyan : i === 1 ? '#325cd9' : alert
      c.beginPath()
      c.moveTo(52 + i * 10, 149); c.lineTo(60 + i * 10, 129)
      c.lineTo(68 + i * 10, 129); c.lineTo(60 + i * 10, 149)
      c.fill()
    }
    label('M5', 109, 149, 26)
    label(Math.round(rpm / 10) * 10, 413, 108, 38)
    label('RPM', 413, 139, 21, muted)
    if (car.abs && flashOn) {
      // Flashing amber ABS telltale inside the instrument cluster
      c.strokeStyle = amber; c.lineWidth = 3
      c.beginPath(); c.arc(255, 169, 16, -.65, .65); c.stroke()
      c.beginPath(); c.arc(255, 169, 16, Math.PI - .65, Math.PI + .65); c.stroke()
      c.beginPath(); c.arc(255, 169, 11, 0, Math.PI * 2); c.stroke()
      label('ABS', 255, 174, 13, amber)
    }
    c.fillStyle = '#354761'; c.fillRect(511, 20, 2, 152)
    c.textAlign = 'left'
    label(MODES[b.mode].toUpperCase(), 546, 44, 23, cyan)
    label(DSC[b.dsc], 109, 179, 20, b.dsc ? amber : muted)
    if (b.cut > .01 && flashOn) label('DSC', 413, 177, 24, amber)
    label((b.electric ? 'EV' : 'V8') + '  ' + Math.round(b.charge * 100) + '%' +
      (b.creep && !b.manual ? '  CREEP' : ''), 546, 175, 20, cyan)
    const charging = b.regen > 0
    label(charging ? 'REGEN' : 'POWER', 800, 176, 16, muted)
    c.fillStyle = '#354761'; c.fillRect(872, 164, 115, 10)
    c.fillStyle = charging ? '#6fe9ac' : cyan
    c.fillRect(872, 164, 115 * (charging ? b.regen / 1.6 : b.drive * (1 - b.cut)), 10)
    label(car.winter > .5 ? 'Snow' : car.wet > .3 ? 'Wet' : 'Dry', 546, 91, 29)
    label(car.surface === 'asphalt' ? 'Asphalt' : car.surface === 'gravel' ? 'Gravel' : 'Off-road', 546, 135, 26, muted)
    label('GRIP', 800, 44, 19, muted)
    label('SLIP', 800, 115, 19, muted)
    c.fillStyle = '#354761'; c.fillRect(800, 58, 187, 14); c.fillRect(800, 130, 187, 14)
    c.fillStyle = cyan; c.fillRect(800, 58, car.grip * 187, 14)
    c.fillStyle = alert; c.fillRect(800, 130, Math.min(1, Math.max(Math.abs(car.slip) / .8, car.spin || 0)) * 187, 14)
    texture.needsUpdate = true
  }
  return { screen, paint }
}

export function createCockpit() {
  const group = new THREE.Group(), material = new THREE.MeshBasicMaterial({ vertexColors: true })
  const wheel = new THREE.Mesh(steeringWheel(), material), column = new THREE.Group()
  column.position.set(.17, .9, -.36)
  column.rotation.z = -.26
  wheel.scale.setScalar(.955)
  column.add(wheel)
  const { screen, paint } = display()
  group.add(new THREE.Mesh(trim(), material), column, screen)
  let clock = 1, flashT = 0
  function update(car, dt, night = 0) {
    material.color.setScalar(1 - .72 * night)
    wheel.rotation.x = -car.steer / Math.max(.055, steerMax(car.v)) * 1.7
    clock += dt
    flashT = car.abs || car.box.cut > .01 ? flashT + dt : 0
    if (clock >= .08) { paint(car, Math.floor(flashT * 6) % 2 === 0); clock = 0 }
  }
  return { group, update, wheel, screen }
}
