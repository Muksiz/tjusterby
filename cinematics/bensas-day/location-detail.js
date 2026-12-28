// Film-only additions to the gate, service rack and tank. The game's oil kit applies ground height to these parts.
import * as T from 'three/webgpu'
import { PAINT as C, paint } from '../../src/world/oil/oilkit.js'
import { lift } from '../../src/world/oil/oilplan.js'

const { cos, sin, PI } = Math

// Cover the raised badge on the existing cab with a slatted radiator guard and two chrome rails.
export function grille(truck) {
  const shape = new T.BoxGeometry()
  const dark = new T.MeshStandardMaterial({ color: 0x1d2529, roughness: .48 })
  const chrome = new T.MeshStandardMaterial({ color: 0xa2abb1, roughness: .32, metalness: .28 })
  function slat(x, y, z, w, h, d, material, parent = truck) {
    const part = new T.Mesh(shape, material)
    part.position.set(x, y, z)
    part.scale.set(w, h, d)
    parent.add(part)
  }
  // The tank lettering is moulded into the curved shell. Fit a reflective side panel over it.
  const trailer = truck.userData.trailer
  const enamel = new T.MeshStandardMaterial({ color: 0xe9ebe2, roughness: .34 })
  const amber = new T.MeshStandardMaterial({ color: 0xf89a20 })
  for (const side of [-1, 1]) {
    const x = -4 - trailer.position.x
    slat(x, 2.64, side * 1.248, 4.86, 1.22, .038, chrome, trailer)
    slat(x, 2.64, side * 1.269, 4.78, 1.14, .012, enamel, trailer)
    for (let i = -5; i <= 5; i++) slat(x + i * .42, 2.16, side * 1.28, .36, .061, .016, amber, trailer)
  }
  slat(6.738, 1.68, 0, .018, .27, 1.32, dark)
  for (let i = -3; i <= 3; i++) slat(6.757, 1.68 + i * .041, 0, .032, .014, 1.34, Math.abs(i) === 3 ? chrome : dark)
  for (const z of [-.61, -.25, .25, .61]) slat(6.761, 1.68, z, .023, .26, .019, chrome)
}

export function fittings(site, stairs) {
  const brushed = paint(0x687579, .55, { tex: 'brushed' })
  site.chunk('bensa-service').rust(false)
  // Drain channels on both sides of the crossing and small reflective road studs.
  for (const x of [-231.2, -229.4]) {
    site.box(x, .078, -6.8, .21, .012, 8, C.dark)
    for (let j = 0; j < 104; j++) site.box(x, .088, -10.7 + .076 * j, .218, .008, .034, brushed)
  }
  for (let j = 0; j < 12; j++) {
    site.box(-232 + .82 * j, .081, -6, .12, .016, .077, C.dark)
    site.box(-232 + .82 * j, .099, -6, .102, .012, .059, C.yellow)
  }
  // Twin cable runs, clamps on the insulation, and a perforated service tray over the corridor.
  for (const side of [-1, 1]) {
    const x = -88.8 + side * 2.65
    for (let i = 0; i < 3; i++) {
      const px = x + side * (.34 + i * .066)
      site.bar(px, 2.33, -69, px, 2.33, -128, .044, i ? C.dark : C.orange)
    }
    for (let z = -72; z > -126; z -= 2) {
      for (let i = 0; i < 5; i++) {
        const y = 1.15 + i * .37
        site.flange(x, y, z + .52, .083, brushed, 'z')
        site.box(x, y - .125, z + .52, .32, .029, .113, C.dark)
        for (const k of [-1, 1]) site.cyl(x + k * .135, y - .118, z + .52, .018, .04, C.alu, { seg: 6 })
      }
      site.bar(x, 2.28, z, x + side * .56, 2.28, z, .038, C.steel)
      site.bar(x, 3.8, z, x - side * .84, 4.65, z, .083, C.steel)
    }
  }

  site.chunk('bensa-stairs')
  const { x, z, r0, r1, a0, turn, y0, y1 } = stairs
  const steps = Math.round((y1 - y0) / .2), bottom = y0 - lift(x, z)
  // Raised grip bars on the treads, with contrasting nosings and the pair of bolt heads at each end.
  for (let i = 0; i < steps; i++) {
    const h = bottom + (y1 - y0) * (i + 1) / steps
    for (let j = -2; j <= 2; j++) {
      const a = a0 + turn * (i + .5 + j * .197) / steps
      site.bar(x + cos(a) * r0, h + .004, z + sin(a) * r0, x + cos(a) * r1, h + .004, z + sin(a) * r1,
        j === -2 ? .037 : .014, j === -2 ? C.yellow : brushed, { h: .008 })
    }
    for (const r of [r0 + .058, r1 - .058]) {
      const a = a0 + turn * (i + .5) / steps
      site.cyl(x + r * cos(a), h, z + r * sin(a), .019, .016, C.dark, { seg: 6 })
    }
  }
  // Level lines, service brackets and a return line on the exposed side of the tank.
  for (const a of [1.35, 1.38, 1.415]) {
    const px = x + r0 * cos(a), pz = z + r0 * sin(a)
    site.cyl(px, bottom, pz, .084, y1 - y0, brushed)
    for (let y = .4; y < y1 - y0; y += 1.9) site.flange(px, bottom + y, pz, .084, C.dark, 'y')
  }
  for (let i = 0; i < 96; i++) {
    const a = i * PI / 48, r = r0 - .075
    site.cyl(x + r * cos(a), y1 - lift(x, z) + .015, z + r * sin(a), .036, .036, C.dark, { seg: 6 })
  }
}
