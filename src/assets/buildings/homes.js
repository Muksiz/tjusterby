// The house styles' models (homeStyles.js), drawn instanced (world/scenery.js). Each is built at its nominal size,
// its front to +z, the ground at y = 0 and the walls on down to -SKIRT for sloping ground, in five parts:
//   wall  takes the house's wall paint (white here, shaded where a part should be darker)
//   roof  takes the house's roof paint
//   fixed keeps its own colours: plinth, dark windows, doors, chimneys, balconies
//   lit   the windows that light up at night
//   trim  close-up joinery: window frames, corner boards, cladding (drawn only near the camera)
import * as THREE from 'three/webgpu'
import { attribute, mix, varying, vec3 } from 'three/tsl'
import { standardMat } from '../../world/material.js'
import { merge, box, cyl, cone, NIGHT_MATS } from '../../world/kit.js'
import { sunGlass } from '../../world/glints.js'
import { KIND, facade, kindsOf } from '../../world/facade.js'
import { HOME_STYLES, roofMade, wallMade } from './homeStyles.js'

import {
  kit, poly, ALL_PARTS, SKIRT, PAINT, SHADE, TRIM, GLASS, PLINTH, STACK, CAP, DECK, METAL, CONCRETE, TIMBER_PANEL,
} from './homeKit.js'
import { variants } from './homeVariants.js'

export { SKIRT, HOME_PARTS } from './homeKit.js'

// every style's builder, at its nominal size (w, d, h)
const BUILD = {
  ...variants,
  stuga(k, { w, d, h }) {
    k.walls(w, d, h)
    const f = k.faces(w, d)
    k.gableRoof(w, d, h, 1.3, { over: .4 })
    k.door(f.front, -.9, { w: .75 })
    k.win(f.front, .8, .9, 1.1, .9, { lit: true })
    k.win(f.right, 0, .95, .9, .8)
    k.win(f.left, 0, .95, .9, .8)
    k.win(f.back, 0, .95, 1, .8, { lit: true })
    k.boards(f.front, w, .35, h - .4, .42)
    for (const side of [f.right, f.left]) {
      k.boards(side, d, .34, h - .35, .41)
      k.win(side, 0, h + .19, .55, .46)
    }
    k.lamp(f.front, -.22, 1.31)
    k.planter(f.front, .8, .61, 1.22)
    k.corners(w, d, h)
    k.block('fixed', DECK, w * .8, .22, .9, 0, 0, d / 2 + .45)
    k.chimney(1.2, h + .5, -.5, 1.1)
  },
  aframe(k, { w, d, h }) {
    k.walls(w, d, h)
    // (the roof comes down to the low walls: its ridge front to back)
    const rise = 4.6
    k.gableRoof(d, w, h, rise, { ry: Math.PI / 2, over: .35, thick: .2 })
    const front = { x: 0, z: d / 2, ry: 0 }, back = { x: 0, z: -d / 2, ry: Math.PI }
    k.door(front, -.7, { w: .8 })
    k.win(front, .7, .35, 1.1, 1.5, { lit: true })
    k.win(front, 0, 2.35, 1.5, 1, { lit: true })
    k.win(back, 0, .6, 1.6, 1.2)
    k.win(back, 0, 2.4, 1, .8)
    const z = front.z + .055
    k.add('fixed', poly([[-.74, 3.55, z], [.74, 3.55, z], [0, 5, z]]), GLASS)
    k.bar(TRIM, front, 0, 3.53, .065, 1.48, .089)
    // Paired roof lights let daylight into the loft on the side opposite the chimney.
    for (const along of [-.94, .94]) {
      const rz = Math.atan(2 * rise / w)
      k.add('fixed', box(1.69, .13, 1.11).center(), METAL, { x: -1.26, y: h + rise / 2 + .19, z: along, rz })
      k.add('trim', box(1.53, .04, .98).center(), 0x587584, { x: -1.33, y: h + rise / 2 + .23, z: along, rz })
    }
    k.block('fixed', DECK, w, .25, 1.3, 0, 0, d / 2 + .65)
    k.bench(1.35, .25, front.z + .58, 1.3)
    k.lamp(front, -1.39, 1.26)
    k.chimney(.9, 3, -1, 1.5)
  },
  frontman(k, { w, d, h }) {
    k.walls(w, d, h)
    // (the gable to the street, the upper floor under it)
    k.gableRoof(d, w, h, 2.3, { ry: Math.PI / 2 })
    const f = k.faces(w, d)
    k.door(f.front, -1.45, { color: 0x425a48 })
    k.win(f.front, .9, .85, 1.6, 1.15, { lit: true })
    k.row(f.front, 2, w * .72, 2.5, .95, 1.05, { lit: i => i === 1 })
    k.win(f.front, 0, 4.25, .8, .8)
    for (const side of [f.right, f.left]) {
      k.row(side, 2, d * .8, .95, .95, 1.05)
      k.courses(side, d, .35, h - .45, .34)
      for (const u of [-1, 1]) k.panel('trim', GLASS, side, u, .1, .69, .18, .066)
      k.drain(side, -d / 2 + .23, h - .17)
    }
    k.row(f.back, 2, w * .75, .95, 1, 1.05, { lit: () => false })
    k.win(f.back, 0, 2.8, 1.3, 1, { lit: true })
    k.boards(f.front, w, .35, h - .35)
    k.bar(TRIM, f.front, 0, h - .12, w, .12, .085)
    k.planter(f.front, .9, .56, 1.39, 0xb83b44)
    k.lamp(f.front, -.69, 1.28)
    k.corners(w, d, h)
    k.porch(f.front, -1.45, { w: 1.7, d: 1 })
    k.chimney(.5, h + 1.4, -.4, 1.5)
  },
  allmoge(k, { w, d, h }) {
    k.walls(w, d, h)
    k.gableRoof(w, d, h, 1.9)
    const f = k.faces(w, d)
    k.row(f.front, 6, w * .92, .9, .9, 1.35, { skip: 2, lit: i => i === 0 || i === 4, six: true })
    k.door(f.front, -w * .92 / 2 + 2.5 * w * .92 / 6, { w: 1, h: 1.9 })
    k.row(f.back, 5, w * .9, .9, .9, 1.35, { lit: i => i === 1, six: true })
    for (const side of [f.right, f.left]) {
      k.row(side, 2, d * .8, .9, .9, 1.3, { lit: i => i === 0, six: true })
      k.win(side, 0, h + .35, .7, .7)
      k.bar(TRIM, side, 0, h - .16, d, .12, .1)
      k.boards(side, d, .35, h - .51, .38, 0x793725)
    }
    k.ladder(f.right, 1.86, h - .23)
    k.drain(f.front, -w / 2 + .24, h - .16)
    k.drain(f.front, w / 2 - .24, h - .16)
    k.planter(f.front, 2.3, .61, 1, 0xf0cd75)
    k.planter(f.front, 3.83, .61, 1, 0xf0cd75)
    k.porch(f.front, -w * .92 / 2 + 2.5 * w * .92 / 6, { w: 2, d: 1.1, h: 2.3 })
    k.boards(f.front, w, .35, h - .4)
    k.boards(f.back, w, .35, h - .4)
    k.corners(w, d, h)
    k.chimney(-2.4, h + 1.2, 0, 1.4)
    k.chimney(2.4, h + 1.2, 0, 1.4)
  },
  mansard(k, { w, d, h }) {
    k.walls(w, d, h)
    k.brokenRoof(w, d, h, 2.7)
    const f = k.faces(w, d)
    k.row(f.front, 5, w * .9, .9, .85, 1.4, { skip: 2, lit: i => i % 3 === 0 })
    k.door(f.front, 0, { w: 1.1, h: 2, color: 0x394f5a })
    k.win(f.front, 0, 2.4, .99, .32, { lit: true, cross: false })
    for (const u of [-.73, .73]) k.lamp(f.front, u, 1.63)
    for (const s of [-1, 1]) {
      k.drain(f.front, s * (w / 2 - .24), h - .23, .15)
      k.planter(f.front, s * 2.66, .61, .97)
    }
    k.row(f.back, 5, w * .9, .9, .85, 1.4, { lit: i => i === 3 })
    for (const side of [f.right, f.left]) {
      k.row(side, 2, d * .8, .9, .85, 1.4)
      k.win(side, 0, h + .4, 1.1, 1, { lit: true })
    }
    // dormers in the steep lower pitch
    for (const x of [-w * .26, w * .26]) {
      k.block('wall', PAINT, 1.1, 1.1, .9, x, h + .35, d / 2 - .5)
      k.gableRoof(.9, 1.1, h + 1.45, .5, { x, z: d / 2 - .5, ry: Math.PI / 2, over: .12, thick: .09 })
      k.win({ x, z: d / 2 - .05, ry: 0 }, 0, h + .5, .65, .8, { lit: x < 0 })
    }
    k.block('fixed', CONCRETE, 1.9, .22, .8, 0, 0, d / 2 + .4)
    k.boards(f.front, w, .35, h - .4, .7)
    k.corners(w, d, h - .13)
    k.chimney(-1.6, h + 1.8, 0, 1.3)
    k.chimney(1.6, h + 1.8, 0, 1.3)
  },
  gambrel(k, { w, d, h }) {
    k.walls(w, d, h)
    k.brokenRoof(w, d, h, 2.9, { over: .35 })
    const f = k.faces(w, d)
    k.row(f.front, 3, w * .88, .85, 1.05, 1.2, { skip: 0, lit: i => i === 1 })
    k.door(f.front, -w * .29)
    k.row(f.back, 3, w * .88, .85, 1.05, 1.2, { lit: i => i === 0 })
    for (const side of [f.right, f.left]) {
      k.row(side, 2, d * .75, .85, .95, 1.2)
      k.row(side, 2, d * .5, h + .35, .8, .95, { lit: i => i === 1 })
    }
    k.porch(f.front, -w * .29, { w: 1.6, d: .9, h: 2.05, pitched: false })
    k.bar(TRIM, f.front, 0, 2.46, w, .14, .09)
    k.planter(f.front, 0, .57, 1.17, 0xe9a957)
    k.drain(f.front, w / 2 - .2, h - .31, .18)
    k.drain(f.back, w / 2 - .2, h - .31, .18)
    k.lamp(f.front, -1.04, 1.33)
    k.boards(f.right, d, .35, h - .35)
    k.boards(f.left, d, .35, h - .35)
    k.corners(w, d, h - .14)
    k.chimney(1.3, h + 2, 0, 1.4)
  },
  jugend(k, { w, d, h }) {
    k.walls(w, d, h)
    k.gableRoof(w, d, h, 2.7, { over: .4 })
    // a cross gable over the front, off the middle
    k.walls(2.9, .7, h, -1.1, d / 2 + .1)
    k.gableRoof(2.6, 2.9, h, 1.9, { x: -1.1, z: d / 2 - .85, ry: Math.PI / 2, over: .2 })
    const f = k.faces(w, d), gf = { x: -1.1, z: d / 2 + .45, ry: 0 }
    k.win(gf, 0, .9, 1.7, 1.45, { lit: true })
    k.win(gf, 0, 2.9, 1.5, 1.1)
    k.win(gf, 0, h + .45, .65, .65, { lit: true })
    k.door(f.front, 1.3, { w: 1, h: 1.9 })
    k.win(f.front, 1.3, 2.85, .8, 1.2, { lit: true })
    for (const side of [f.right, f.left]) for (const y of [.9, 2.9]) k.row(side, 2, d * .75, y, .85, 1.2, { lit: i => y > 2 && i === 0 })
    k.row(f.back, 3, w * .85, .9, .95, 1.25, { lit: i => i === 2 })
    k.row(f.back, 3, w * .85, 2.9, .95, 1.1, { lit: i => i === 0 })
    // the corner tower and its spire
    const tx = w / 2 - .2, tz = d / 2 - .2, th = h + 1.7
    // Turn the octagon half a facet to centre each pane on a flat face.
    const tower = { x: tx, z: tz, ry: Math.PI / 8 }
    k.add('wall', cyl(1.15, 1.15, th + SKIRT, 8), PAINT, { ...tower, y: -SKIRT })
    k.add('fixed', cyl(1.22, 1.22, SKIRT + .34, 8), PLINTH, { ...tower, y: -SKIRT })
    k.add('roof', cone(1.5, 2.6, 8), PAINT, { ...tower, y: th })
    k.add('fixed', cyl(.03, .03, .8, 5), METAL, { x: tx, y: th + 2.45, z: tz })
    k.add('trim', new THREE.OctahedronGeometry(.15), 0xc89238, { x: tx, y: th + 2.98, z: tz })
    for (const y of [2.52, h, th - .14]) k.add('trim', cyl(1.24, 1.24, .14, 8), TRIM, { ...tower, y })
    for (const a of [0, Math.PI / 4, Math.PI / 2]) {
      const tf = { x: tx + Math.sin(a) * 1.07, z: tz + Math.cos(a) * 1.07, ry: a }
      k.win(tf, 0, 1, .6, 1.1)
      k.win(tf, 0, 3.1, .6, 1.1, { lit: true })
      k.win(tf, 0, h + .4, .55, .8, { lit: a === 0 })
    }
    k.porch(f.front, 1.3, { w: 1.54, d: 1, h: 2.2 })
    k.planter(gf, 0, .61, 1.8)
    k.bar(TRIM, gf, 0, 2.55, 2.93, .12, .12)
    k.bar(TRIM, gf, 0, h, 2.93, .12, .12)
    k.chimney(-1.8, h + 1.7, -.8, 1.6)
  },
  empire(k, { w, d, h }) {
    k.walls(w, d, h)
    k.hipRoof(w, d, h, 1.8)
    k.block('trim', TRIM, w + .18, .18, d + .18, 0, h - .16, 0)
    const f = k.faces(w, d)
    k.row(f.front, 5, w * .9, .9, .95, 1.75, { skip: 2, lit: i => i < 2, six: true })
    k.door(f.front, 0, { w: 1.2, h: 2.25, color: 0x335268 })
    k.row(f.back, 5, w * .9, .9, .95, 1.75, { lit: i => i === 3, six: true })
    for (const side of [f.right, f.left]) k.row(side, 3, d * .9, .9, .8, 1.75, { lit: i => i === 1, six: true })
    // a frontispiece over the door
    k.gableRoof(1, 2.6, h, .9, { z: d / 2 - .45, ry: Math.PI / 2, over: .12 })
    k.win(f.front, 0, 2.59, 1.14, .37, { lit: true, cross: false })
    for (const u of [-w * .45, -w * .103, w * .103, w * .45]) {
      k.bar(TRIM, f.front, u, .34, .21, h - .45, .13)
      for (const y of [.34, h - .41]) k.bar(TRIM, f.front, u, y, .33, .18, .2)
    }
    k.bar(TRIM, f.front, 0, h - .33, w, .1, .2)
    k.block('fixed', CONCRETE, 1.8, .22, .7, 0, 0, d / 2 + .35)
    k.corners(w, d, h)
    k.chimney(-2.2, h + 1.1, 0, 1.3)
    k.chimney(2.2, h + 1.1, 0, 1.3)
  },
  bungalow(k, { w, d, h }) {
    k.walls(w, d, h)
    k.gableRoof(w, d, h, 1.15, { over: .55 })
    const f = k.faces(w, d), dark = { frame: 0x5a4636, cross: false }
    k.win(f.front, -2.7, .55, 3, 1.55, { ...dark, lit: true })
    k.door(f.front, .1, { color: 0x6b4a32 })
    k.row({ ...f.front, x: 2.9 }, 2, 3.2, 1.25, 1.15, .85, { ...dark, lit: i => i === 0 })
    k.row(f.back, 3, w * .85, .8, 1.7, 1.3, { ...dark, lit: i => i === 1 })
    for (const side of [f.right, f.left]) k.win(side, 0, 1.1, 1.3, .95, { ...dark })
    k.panel('trim', dark.frame, f.front, -3.51, .55, .065, 1.55, .08)
    k.bar(dark.frame, f.front, -2.7, 2.2, 3.42, .15, .41)
    k.planter(f.front, 2.1, .95, 1.28, 0xf0bc4a)
    k.lamp(f.front, .84, 1.47)
    k.drain(f.front, -w / 2 + .22, h - .26, .53)
    k.drain(f.back, -w / 2 + .22, h - .26, .53)
    for (const side of Object.values(f)) k.courses(side, side.len, .34, h - .4)
    k.block('fixed', CONCRETE, 1.7, .18, 1, .1, 0, d / 2 + .5)
    k.block('fixed', STACK, 1.3, h + 1.7, .7, 1.8, 0, -.6)
    k.block('fixed', CAP, 1.45, .14, .85, 1.8, h + 1.7, -.6)
    for (const x of [1.52, 2.08]) k.block('trim', 0x232326, .42, .02, .44, x, h + 1.84, -.6)
    k.flue(1.8, h + 1.84, -.6)
  },
  lhouse(k, { w, d, h }) {
    // the living wing along the back and the bedroom wing coming forward, a garage door in its end
    const bd = d * .62, bz = -(d - bd) / 2, ww = w * .42, wx = (w - ww) / 2, wd = d - bd, wz = bd / 2
    k.walls(w, bd, h, 0, bz)
    k.walls(ww, wd, h, wx, wz)
    k.gableRoof(w, bd, h, 1.5, { z: bz, over: .4 })
    k.gableRoof(d - bd / 2, ww, h, 1.2, { x: wx, z: bd / 4, ry: Math.PI / 2, over: .3 })
    const back = k.faces(w, bd, 0, bz), wing = k.faces(ww, wd, wx, wz)
    k.win(back.front, -w / 2 + 1.3, .8, 1.5, 1.2, { lit: true })
    k.door(back.front, -w / 2 + 3.2, { color: 0x2f4a55 })
    k.bar(METAL, back.front, -.99, 2.12, 1.88, .11, 1.12)
    k.lamp(back.front, -.29, 1.48)
    k.panel('fixed', 0xd9d5cc, wing.front, 0, .03, ww * .8, 1.97, .07)
    k.casing(METAL, wing.front, 0, .03, ww * .8, 1.97)
    for (let v = .5; v < 1.9; v += .38) k.panel('trim', 0x9a968d, wing.front, 0, v, ww * .8, .04, .09)
    for (const u of [-.9, 0, .9]) k.panel('trim', GLASS, wing.front, u, 1.34, .68, .21, .09)
    k.bar(METAL, wing.front, 0, .66, .32, .055, .14)
    for (const y of [.12, .23, .34]) k.bar(METAL, wing.front, 0, h + y, .58, .08, .1)
    k.ramp(wx, wing.front.z, ww * .8)
    k.win(wing.left, 0, .9, 1.1, 1.1)
    k.win(wing.right, 0, .9, 1.1, 1.1, { lit: true })
    k.row(back.back, 4, w * .9, .8, 1.3, 1.2, { lit: i => i === 2 })
    for (const side of [back.left, back.right]) k.win(side, 0, .9, 1.3, 1.1, { lit: side === back.left })
    k.courses(back.back, w, .34, h - .4)
    k.courses(back.front, w, .34, h - .4)
    k.chimney(-.9, h + .7, bz, 1.4)
  },
  funkis(k, { w, d, h }) {
    k.walls(w, d, h)
    k.flatRoof(w, d, h)
    const f = k.faces(w, d), black = { frame: METAL, cross: false }
    k.win(f.front, 1.2, .4, 2.6, 1.8, { ...black, lit: true })
    k.door(f.front, -2.1, { color: 0x2f3436 })
    k.win(f.front, 1.6, 2.9, 1.8, 1.5, { ...black })
    k.win(f.front, -1.5, 3.1, 2, .8, { ...black, lit: true })
    k.win(f.back, -1.2, .4, 2.4, 1.8, { ...black })
    k.row(f.back, 3, w * .85, 3, 1.1, 1.2, { ...black, lit: i => i === 0 })
    for (const side of [f.right, f.left]) {
      k.win(side, -.9, 1, 1.2, 1.1, { ...black })
      k.win(side, .9, 2.8, .7, 1.7, { ...black, lit: side === f.right })
    }
    // a timber-clad bay by the door and a balcony over the big window
    k.panel('fixed', TIMBER_PANEL, f.front, -2.1, 1.95, 1.7, h - 2.1, .03)
    for (let i = 0; i < 9; i++) k.panel('trim', 0x724427, f.front, -2.82 + i * .18, 1.95, .04, h - 2.1, .038)
    k.balcony(f.front, 1.4, 2.6, 2.6, { d: .8, panel: 0x5c6a72 })
    k.planter({ ...f.front, z: f.front.z + .79 }, 1.97, 3.14, 1.14)
    k.lamp(f.front, -1.41, 1.43)
    k.block('fixed', METAL, 1.6, .1, .8, -2.1, 2, d / 2 + .4)
    k.block('trim', METAL, 1.76, .13, 1.23, .49, h + .39, .75)
    k.block('trim', 0x668392, 1.57, .025, 1.04, .49, h + .52, .75)
    k.block('fixed', METAL, .5, .5, .5, -1.6, h + .34, -1)
    k.flue(-1.6, h + .84, -1)
  },
  pulpet(k, { w, d, h }) {
    k.walls(w, d, h)
    // one pitch, high at the front
    const rise = 1.7
    k.shedRoof(w, d, h, rise, { over: .45 })
    const f = k.faces(w, d), black = { frame: METAL, cross: false }
    for (const [u, lit] of [[.3, true], [1.4, true], [2.5, false]]) {
      k.win(f.front, u, .35, .85, 2.2, { ...black, lit })
      k.win(f.front, u, 3, .85, 1.4, { ...black, lit: !lit })
    }
    k.door(f.front, -1.7, { color: 0xb8894e, h: 2 })
    k.win(f.front, -2.7, 1.1, .5, 1.3, { ...black })
    k.win(f.front, -1.73, 3.8, 2.12, .6, { ...black, lit: true })
    k.lamp(f.front, -.92, 1.62)
    k.row(f.back, 3, w * .85, 1.1, 1.2, 1, { ...black, lit: i => i === 1 })
    for (const side of [f.right, f.left]) k.win(side, .4, 1, 1.4, 1.2, { ...black, lit: side === f.left })
    k.boards(f.front, w, .35, h + rise - .5, .36)
    k.block('fixed', DECK, 3.6, .22, 1.4, 1.4, 0, d / 2 + .7)
    k.bench(2.82, .22, f.front.z + .7, 1.16, Math.PI / 2)
    k.block('fixed', METAL, 2, .12, .9, -1.7, 2.3, d / 2 + .45)
    k.add('fixed', cyl(.16, .16, 1.8, 8), METAL, { x: -1.2, y: h, z: -1 })
    k.add('trim', cyl(.24, .24, .08, 8), CAP, { x: -1.2, y: h + 1.72, z: -1 })
    k.flue(-1.2, h + 1.8, -1)
  },
  nordic(k, { w, d, h }) {
    k.walls(w, d, h)
    // (a steep roof without eaves)
    k.gableRoof(w, d, h, 2.5, { over: .05 })
    const f = k.faces(w, d), black = { frame: 0x1c1d1e, cross: false }
    // Glazing right into the gable, with timber mullions continuing the rhythm of the ground floor.
    k.row(f.right, 3, d * .8, .36, 1, 2.84, { ...black, lit: i => i < 2 })
    k.add('lit', poly([[0, 0, 1.75], [0, 0, -1.75], [0, 1.89, 0]]), 0x527282, { x: w / 2 + .039, y: h + .05 })
    k.bar(black.frame, f.right, 0, h - .04, 3.62, .09, .11)
    for (const u of [-.61, .61]) k.bar(TIMBER_PANEL, f.right, u, h + .05, .086, 1.25, .085)
    k.win(f.left, 0, 1, 1.2, 1.2, { ...black })
    k.win(f.left, 0, h + .3, .9, .9, { ...black })
    k.row(f.front, 3, w * .85, 1, .8, 1.7, { ...black, skip: 0, lit: i => i === 2 })
    k.door(f.front, -w * .28, { color: 0xb8894e, h: 2.1 })
    k.lamp(f.front, -1.2, 1.58)
    k.row(f.back, 4, w * .9, 1.5, .9, .9, { ...black, lit: i => i === 0 })
    k.boards(f.front, w, .35, h - .4, .34)
    k.boards(f.back, w, .35, h - .4, .34)
    k.block('fixed', DECK, 1.6, .25, d + .4, w / 2 + .8, 0, 0)
    k.bench(w / 2 + .8, .25, 2.12, 1.35)
    for (let i = 0; i < 6; i++) k.block('trim', TIMBER_PANEL, .14, 1.85, .09, w / 2 + .17 + .25 * i, .25, -2.28)
    k.block('trim', TIMBER_PANEL, 1.52, .08, .11, w / 2 + .76, 2.1, -2.28)
    k.add('fixed', cyl(.15, .15, 1.4, 8), METAL, { x: -1, y: h + 1.6, z: -.5 })
    k.flue(-1, h + 3, -.5)
  },
  parhus(k, { w, d, h }) {
    k.walls(w, d, h)
    k.gableRoof(w, d, h, 1.7)
    const f = k.faces(w, d)
    for (const s of [-1, 1]) {
      k.door(f.front, s * .85, { color: s < 0 ? 0x2f4a55 : 0x7a2e24 })
      k.porch(f.front, s * .85, { w: 1.4, d: .85, h: 2.05, pitched: false })
      k.win(f.front, s * 2.3, .85, 1, 1.25, { lit: s < 0 })
      k.win(f.front, s * 3.9, .85, 1, 1.25, { lit: s > 0 })
      k.planter(f.front, s * 3.9, .58, 1.13, s < 0 ? 0xf3bd59 : 0xe15251)
      k.drain(f.front, s * (w / 2 - .23), h - .18)
      // a gable dormer a side
      k.block('wall', PAINT, 1.8, 1.2, 1.2, s * 2.7, h + .2, d / 2 - .75)
      k.gableRoof(1.2, 1.8, h + 1.4, .7, { x: s * 2.7, z: d / 2 - .75, ry: Math.PI / 2, over: .15, thick: .1 })
      k.win({ x: s * 2.7, z: d / 2 - .1, ry: 0 }, 0, h + .4, 1, .85, { lit: s < 0 })
    }
    k.row(f.back, 6, w * .92, .85, 1, 1.25, { lit: i => i === 1 || i === 4 })
    for (const side of [f.right, f.left]) {
      k.row(side, 2, d * .8, .85, .9, 1.2)
      k.win(side, 0, h + .3, .7, .7)
    }
    // the party wall, seen in the trim
    k.panel('trim', TRIM, f.front, 0, .34, .16, h - .34, .03)
    k.lamp(f.front, 0, 2.49)
    for (const z of [.2, 1.14]) k.block('trim', TRIM, .09, 1.39 + SKIRT, .09, 0, -SKIRT, f.front.z + z)
    for (let i = 0; i < 7; i++) k.block('trim', TIMBER_PANEL, .08, .14, .94, 0, .19 + i * .17, f.front.z + .67)
    k.boards(f.front, w, .35, h - .4)
    k.corners(w, d, h)
    for (const x of [-1, 1]) k.chimney(x * 1.1, h + 1, -.3, 1.2)
  },
  radhus(k, { w, d, h }) {
    // three homes in a row, the middle one forward
    const u = w / 3
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * u, z = i === 1 ? .5 : -.2, paint = i === 1 ? SHADE : PAINT, high = i === 1 ? h + .25 : h
      k.walls(u, d, high, x, z, paint)
      k.gableRoof(u, d, high, 1.5, { x, z, over: .12 })
      const f = k.faces(u, d, x, z)
      k.door(f.front, -u * .28, { color: [0x2f4a55, 0x7a2e24, 0x36543c][i] })
      k.block('roof', PAINT, 1.3, .1, .75, x - u * .28, 2, f.front.z + .35)
      k.win(f.front, u * .2, .7, 1.7, 1.3, { lit: i === 0 })
      k.planter(f.front, u * .2, .42, 1.42, [0xe34f3c, 0xffc147, 0xdf7a92][i])
      k.bar(METAL, f.front, -.55, 1.08, .37, .42, .16)
      k.bar(0xa6a7a5, f.front, -.55, 1.44, .41, .075, .2)
      k.panel('trim', TRIM, f.front, -.55, 1.29, .21, .07, .17)
      k.bar(TRIM, f.front, 0, 2.14, u, .085, .08)
      k.row(f.front, 2, u * .8, 2.35, .95, .95, { lit: j => (i + j) % 2 === 0 })
      k.row(f.back, 2, u * .85, .6, 1.4, 1.45, { lit: j => i === 2 && j === 0 })
      k.row(f.back, 2, u * .8, 2.35, .95, .95, { lit: j => i === 1 && j === 1 })
      k.block('fixed', TIMBER_PANEL, .1, 1.1 + SKIRT, 1.1, x + u / 2, -SKIRT, f.front.z + .55)
      k.block('trim', TRIM, .15, .06, 1.13, x + u / 2, 1.1, f.front.z + .55)
      k.chimney(x + u * .25, high + .9, z, .95)
    }
    for (const [x, side] of [[-w / 2, -1], [w / 2, 1]]) {
      const f = { x, z: -.2, ry: side * Math.PI / 2 }
      k.row(f, 2, d * .7, .85, .9, 1.1, { lit: i => i === 0 })
      k.win(f, 0, 2.4, .9, .9)
    }
  },
  walkup(k, { w, d, h }) {
    k.walls(w, d, h)
    k.hipRoof(w, d, h, 1.9, { over: .45 })
    const f = k.faces(w, d)
    for (const y of [.8, 3.3]) {
      for (const x of [-3.06, 3.06]) k.row({ ...f.front, x }, 2, 3.3, y, .95, 1.3, { six: true, lit: i => i === +(x * (y - 2) > 0) })
      k.row(f.back, 4, w * .92, y, .95, 1.3, { lit: i => (i + (y > 2 ? 0 : 2)) % 3 === 0 })
      for (const side of [f.right, f.left]) k.row(side, 2, d * .8, y, .9, 1.3, { lit: i => y > 2 && i === 0 })
    }
    // a veranda tower over the entrance: two floors of glazing under its own gable
    k.walls(2.6, 1.2, h, 0, d / 2 + .5, SHADE)
    k.gableRoof(1.6, 2.6, h, 1.1, { z: d / 2 + .35, ry: Math.PI / 2, over: .18 })
    const v = { x: 0, z: d / 2 + 1.1, ry: 0 }
    k.door(v, 0, { w: 1.1, h: 1.9, color: 0x37534b })
    k.row(v, 3, 2.4, 2.85, .6, 1.8, { lit: () => true, six: true })
    for (const u of [-.9, .9]) k.lamp(v, u, 1.72)
    k.bar(TRIM, v, 0, 2.45, 2.7, .18, .16)
    k.bar(TRIM, v, 0, h - .13, 2.7, .13, .16)
    k.win({ ...v, z: v.z + .05 }, 0, h + .14, .45, .34, { cross: false })
    k.corners(2.6, 1.2, h, 0, d / 2 + .5)
    for (const u of [-3.89, 3.89]) k.planter(f.front, u, .52, 1.06, 0xf0b741)
    k.win({ x: 1.3, z: d / 2 + .5, ry: Math.PI / 2 }, 0, 2.85, .8, 1.8, { lit: true })
    k.win({ x: -1.3, z: d / 2 + .5, ry: -Math.PI / 2 }, 0, 2.85, .8, 1.8)
    k.block('fixed', CONCRETE, 2.2, .2, .7, 0, 0, d / 2 + 1.45)
    k.block('trim', TRIM, w + .14, .14, d + .14, 0, 2.6, 0)
    k.boards(f.front, w, .35, h - .4)
    k.corners(w, d, h)
    k.chimney(-2.4, h + 1, 0, 1.3)
    k.chimney(2.4, h + 1, 0, 1.3)
  },
  lamell(k, { w, d, h }) {
    k.walls(w, d, h)
    k.gableRoof(w, d, h, 1.5, { over: .4 })
    const f = k.faces(w, d), white = { frame: 0xeeece6, cross: false }
    const floor = i => .7 + i * 2.35
    for (let n = 0; n < 3; n++) {
      const y = floor(n)
      // two stairwells, balconies between them
      for (const i of [0, 2, 3, 5]) k.win(f.front, (i - 2.5) * w * .94 / 6, y, 1.15, 1.2, { ...white, lit: (i * 2 + n) % 5 < 2 })
      k.row(f.back, 6, w * .94, y, 1.15, 1.2, { ...white, lit: i => (i + n * 3) % 4 === 0 })
      for (const side of [f.right, f.left]) k.row(side, 2, d * .7, y, .9, 1.2, { ...white, lit: i => (i + n) % 3 === 0 })
      if (n) for (const u of [-w * .39, 0, w * .39]) k.balcony(f.back, u, y - .55, 2.1, { panel: 0xd8d4ca })
    }
    for (const u of [-w * .235, w * .235]) {
      k.panel('fixed', CONCRETE, f.front, u, .1, 1.5, h - .4, .06)
      const stair = { ...f.front, z: f.front.z + .08 }
      k.door(stair, u, { w: 1.1, h: 1.9, color: 0x3b4a56 })
      k.win(stair, u, 2.55, .91, 4.12, { frame: METAL, lit: true, cross: false })
      for (let i = 1; i < 6; i++) k.panel('trim', METAL, stair, u, 2.52 + i * .686, .91, .055, .074)
      k.lamp(f.front, u + .89, 1.62)
      k.block('fixed', METAL, 1.9, .14, 1, u, 2.15, d / 2 + .5)
    }
    for (const u of [-w / 2 + .23, w / 2 - .23]) k.drain(f.front, u, h - .19, .39)
    for (const side of Object.values(f)) k.courses(side, side.len, .34, h - .4, .62)
    for (const x of [-4, 0, 4]) k.chimney(x, h + .9, -.3, 1)
  },
  punkt(k, { w, d, h }) {
    k.walls(w, d, h)
    k.flatRoof(w, d, h)
    const f = k.faces(w, d), white = { frame: 0xeeece6, cross: false }
    for (let n = 0; n < 5; n++) {
      const y = .8 + n * 2.4
      for (const [i, side] of [f.front, f.right, f.back, f.left].entries()) {
        k.win(side, -2.5, y, 1.3, 1.25, { ...white, lit: (n + i * 2) % 5 < 2 })
        if (!(i === 0 && n === 0)) k.win(side, 0, y, 1, 1.25, { ...white, lit: (n * 2 + i) % 7 === 0 })
        k.win(side, 2.3, y, 1.3, 1.25, { ...white, lit: (n + i) % 4 === 0 })
        if (n) k.balcony(side, 2.3, y - .65, 2.6, { d: .75, panel: 0x6c7d86 })
      }
    }
    k.door(f.front, 0, { w: 1.4, h: 2, color: 0x3b4a56 })
    k.panel('fixed', 0x80969a, f.front, 0, 2.4, 1.66, h - 2.4, .024)
    for (const u of [-.98, .98]) k.lamp(f.front, u, 1.74)
    k.block('fixed', METAL, 2.4, .14, 1.1, 0, 2.3, d / 2 + .55)
    k.block('wall', SHADE, 2.6, 1.5, 2.6, -.8, h + .3, -.8)
    k.block('fixed', METAL, 2.8, .1, 2.8, -.8, h + 1.8, -.8)
    for (let i = 0; i < 5; i++) k.block('trim', METAL, 1.16, .08, .11, -.8, h + .76 + .15 * i, .52)
    k.add('fixed', cyl(.05, .05, 2.2, 5), METAL, { x: 2, y: h + .3, z: 1.5 })
    k.block('trim', METAL, 1.26, .05, .05, 2, h + 2.45, 1.5)
    for (let i = 0; i < 4; i++) k.block('trim', METAL, .047, .046, .9 - .13 * i, 1.44 + i * .37, h + 2.49, 1.5)
  },
  terrass(k, { w, d, h }) {
    // two full floors, and a smaller one set back on top with a terrace round it
    const low = h - 2.5, top = w * .66, deep = d * .72, x = -(w - top) / 2 + .3
    k.walls(w, d, low)
    k.flatRoof(w, d, low)
    k.block('wall', SHADE, top, 2.5, deep, x, low + .39, -.4)
    k.flatRoof(top, deep, low + 2.89, { x, z: -.4 })
    const f = k.faces(w, d), black = { frame: METAL, cross: false }
    for (let n = 0; n < 2; n++) {
      const y = .7 + n * 2.6
      k.row(f.front, 4, w * .94, y, 1.9, 1.6, { ...black, skip: n ? -1 : 1, lit: i => (i + n) % 3 === 0 })
      k.row(f.back, 5, w * .94, y, 1.3, 1.4, { ...black, lit: i => (i * 2 + n) % 5 === 0 })
      for (const side of [f.right, f.left]) k.row(side, 2, d * .75, y, 1.1, 1.4, { ...black, lit: i => (i + n) % 3 === 1 })
      if (n) for (const u of [-w * .352, w * .117, w * .352]) k.balcony(f.front, u, y - .5, 2.6, { d: .9, panel: 0x8fb0bb })
    }
    k.door(f.front, -w * .1175, { w: 1.3, h: 2.1, color: 0x3b4a56 })
    k.lamp(f.front, -.53, 1.67)
    k.block('fixed', TIMBER_PANEL, 2, .14, 1, -w * .1175, 2.4, d / 2 + .5)
    const up = k.faces(top, deep, x, -.4)
    k.row(up.front, 3, top * .92, low + .6, 1.8, 1.9, { ...black, lit: i => i !== 1 })
    k.win(up.right, 0, low + .9, 2, 1.4, { ...black, lit: true })
    // the terrace's glass railing
    k.block('fixed', 0x8fb0bb, w - .3, .7, .08, 0, low + .39, d / 2 - .2)
    k.block('fixed', 0x8fb0bb, .08, .7, d - .4, w / 2 - .2, low + .39, 0)
    k.block('trim', METAL, w - .3, .061, .12, 0, low + 1.09, d / 2 - .2)
    k.block('trim', METAL, .12, .061, d - .4, w / 2 - .2, low + 1.09, 0)
    for (let i = 0; i <= 8; i++) k.block('trim', METAL, .05, .7, .105, (w - .4) * (i / 8 - .5), low + .39, d / 2 - .2)
    for (let i = 0; i < 5; i++) k.block('trim', METAL, .105, .7, .05, w / 2 - .2, low + .39, (d - .4) * (i / 5 - .5))
    k.bench(3.21, low + .39, -.54, 2.5, Math.PI / 2)
    for (const u of [2.4, 5.41]) k.planter({ ...f.front, z: d / 2 - .16 }, u, low + .9, 1.29, 0xf9ae6a)
    k.block('fixed', METAL, .9, .6, .9, x, h + .8, -.4)
  },
}

// A single-car wing, shared across styles. The front sits proud of the plinth. An `open` one has its door rolled up
// and a car inside, its paint a part of its own (car)
export function garageGeos({ w, d, h }, open = false) {
  const k = kit(), front = k.faces(w, d).front
  if (open) openGarage(k, w, d, h)
  else k.walls(w, d, h)
  k.gableRoof(d, w, h, .86, { ry: Math.PI / 2, over: .22 })
  k.casing(TRIM, front, 0, 0, 2.94, 2.17)
  if (!open) {
    k.panel('fixed', METAL, front, 0, 0, 2.92, 2.16, .08)
    for (let i = 0; i < 5; i++) k.panel('fixed', 0xd9d5cc, front, 0, .04 + i * .42, 2.86, .395, .095)
    for (const x of [-.92, 0, .92]) {
      k.panel('fixed', GLASS, front, x, 1.37, .7, .24, .11)
      k.casing(TRIM, front, x, 1.37, .7, .24)
    }
    k.block('fixed', METAL, .34, .065, .08, 0, .64, d / 2 + .12)
  }
  k.ramp(0, d / 2, 3.1)
  return partsOf(k)
}

// A hall (a halli) beside a farmhouse (world/homestead.js): w across its front, d deep, h to the eaves, the roof rising
// `rise` to a ridge along its depth. One tall sectional door in the front gable, a small window over it, a row of
// windows down each long side and two in the back gable
export function hallGeos({ w, d, h, rise }) {
  const k = kit('hall'), f = k.faces(w, d)
  k.walls(w, d, h)
  k.gableRoof(d, w, h, rise, { ry: Math.PI / 2, over: .3 })
  // (the door: 3.6 wide and 3.4 high, its sections, and a band of panes across it)
  const dw = 3.6, dh = 3.4
  k.casing(TRIM, f.front, 0, 0, dw + .02, dh + .01)
  k.panel('fixed', METAL, f.front, 0, 0, dw - .02, dh, .08)
  for (let i = 0; i < 7; i++) k.panel('fixed', 0xd9d5cc, f.front, 0, .04 + i * dh / 7, dw - .08, dh / 7 - .03, .095)
  for (const x of [-1.2, 0, 1.2]) {
    k.panel('fixed', GLASS, f.front, x, dh * 5 / 7 + .1, .95, .3, .11)
    k.casing(TRIM, f.front, x, dh * 5 / 7 + .1, .95, .3)
  }
  k.block('fixed', METAL, .4, .07, .08, 0, .7, d / 2 + .12)
  k.win(f.front, 0, h + .3, .8, .8, { cross: false })
  // (the windows: high on the long sides, out of the way of what stands along the walls inside)
  for (const side of [f.left, f.right]) k.row(side, 3, d * .8, 2.3, 1.1, .85, { cross: false, lit: () => false })
  k.row(f.back, 2, w * .6, 2.3, 1.1, .85, { cross: false, lit: () => false })
  k.ramp(0, d / 2, dw + .4)
  k.corners(w, d, h)
  return partsOf(k)
}

// the walls round an open door, the floor, and the car that stands in there, its back to the street
function openGarage(k, w, d, h) {
  const t = .16, gap = 2.94, jamb = (w - gap) / 2
  const wall = (ww, wd, x, z) => {
    k.block('wall', PAINT, ww, h + SKIRT, wd, x, -SKIRT, z)
    k.block('fixed', PLINTH, ww + .1, SKIRT + .34, wd + .1, x, -SKIRT, z)
  }
  wall(w, t, 0, -(d - t) / 2)
  for (const s of [-1, 1]) {
    wall(t, d - t, s * (w - t) / 2, t / 2)
    wall(jamb - t, t, s * (gap + jamb - t) / 2, (d - t) / 2)
  }
  k.block('wall', PAINT, gap, h - 2.17, t, 0, 2.17, (d - t) / 2)
  k.block('fixed', PLINTH, w - .1, SKIRT + .03, d - .1, 0, -SKIRT, 0)
  k.block('wall', SHADE, w - t, .06, d - t, 0, h - .06, 0)
  // (the door, rolled up under the lintel)
  k.block('fixed', 0xd9d5cc, gap - .04, .24, .1, 0, 1.93, d / 2 - .12)
  k.panel('lit', PAINT, { x: 0, z: -d / 2 + t, ry: 0 }, -.9, 1.7, .5, .16, .02)

  const x = 0, z = .5, y = .03
  k.block('car', PAINT, 1.55, .5, 3.3, x, y + .24, z)
  k.block('fixed', GLASS, 1.4, .42, 1.75, x, y + .74, z - .1)
  k.block('car', PAINT, 1.44, .09, 1.45, x, y + 1.16, z - .1)
  for (const s of [-1, 1]) {
    for (const along of [-1.05, 1.05]) {
      k.add('fixed', new THREE.CylinderGeometry(.3, .3, .2, 12).rotateZ(Math.PI / 2), 0x1c1c1e, { x: x + s * .72, y: y + .3, z: z + along })
    }
    k.block('fixed', 0xb02a22, .28, .14, .04, x + s * .55, y + .52, z + 1.66)
  }
  k.block('fixed', 0xe8e6de, .42, .12, .03, x, y + .4, z + 1.66)
}

// one style's geometry by part ({ wall, roof, fixed, lit, trim }), at its nominal size
export function homeGeos(name) {
  return partsOf(styled(name))
}

// Draw all the opaque surfaces of a style in a single batch. Each vertex takes either the wall paint, the roof
// paint or its own colour. Windows keep their night material and only nearby houses get their joinery.
const FIXED = [[PLINTH, KIND.stone], [STACK, KIND.brick], [CONCRETE, KIND.plaster]]
export function homeModel(name, items) {
  const k = styled(name)
  const { wall, roof, fixed, lit, trim } = k.out, juts = jutsOf(k, HOME_STYLES[name])
  const body = merge([wall, roof, fixed])
  // which paint each vertex takes (1 in x: the walls', in y: the roof's) and, for what has neither, what it is made of (z);
  // what the walls and the roof are made of is with each house's paints
  const paint = new THREE.BufferAttribute(new Float32Array(body.attributes.position.count * 3), 3)
  const c = new THREE.Color(), made = { wall: h => wallMade(name, h.wall), roof: h => roofMade(h.roof) }
  let start = 0
  for (const [part, axis] of [['wall', 0], ['roof', 1]]) {
    const end = k.out[part].reduce((count, geo) => count + geo.attributes.position.count, start)
    for (let i = start; i < end; i++) paint.setComponent(i, axis, 1)
    start = end
    const tint = new THREE.InstancedBufferAttribute(new Float32Array(items.length * 4), 4)
    items.forEach((h, i) => { c.setHex(h[part]).toArray(tint.array, i * 4); tint.array[i * 4 + 3] = KIND[made[part](h)] })
    body.setAttribute(part + 'Paint', tint)
  }
  kindsOf(body.attributes.color.array, FIXED).forEach((kind, i) => { if (i >= start) paint.setZ(i, kind) })
  body.setAttribute('homePaint', paint)
  return { body, lit: merge(lit), trim: merge(trim), flues: k.stacks, balconies: k.balconies, juts }
}

// What stands out from the walls of a w by d house at the ground, higher than SILL and lower than a person: its porch,
// deck, steps, bay or drive, as rectangles [x0, x1, z0, z1] in its own frame, those that touch taken together;
// and the way in to each front door, out over its steps and the edge of the plot: { rect, way: true }
const SILL = .1, OVERHEAD = 1.4, FLUSH = .25, WAY = [.6, 4]
function jutsOf(k, { w, d }) {
  const out = []
  for (const g of [...k.out.wall, ...k.out.fixed]) {
    g.computeBoundingBox()
    const { min, max } = g.boundingBox
    if (max.y < SILL || min.y > OVERHEAD) continue
    if (min.x > -w / 2 - FLUSH && max.x < w / 2 + FLUSH && min.z > -d / 2 - FLUSH && max.z < d / 2 + FLUSH) continue
    let r = [min.x, max.x, min.z, max.z]
    // (only what is outside the walls)
    if (r[2] > -d / 2 && r[3] > d / 2) r[2] = Math.max(r[2], d / 2)
    for (let i = 0; i < out.length; i++) {
      const o = out[i]
      if (o[0] > r[1] || o[1] < r[0] || o[2] > r[3] || o[3] < r[2]) continue
      r = [Math.min(o[0], r[0]), Math.max(o[1], r[1]), Math.min(o[2], r[2]), Math.max(o[3], r[3])]
      out.splice(i, 1); i = -1
    }
    out.push(r)
  }
  return [...out.map(rect => ({ rect })), ...k.flights.map(f => ({ rect: [f.x - WAY[0], f.x + WAY[0], f.z0, f.z0 + WAY[1]], way: true }))]
}
export const homeJuts = name => jutsOf(styled(name), HOME_STYLES[name])

function styled(name) {
  const k = kit(name)
  BUILD[name](k, HOME_STYLES[name])
  k.stairs()
  return k
}

// one style's steps up to its front doors, at its nominal size: [{ x, z0, z1, top }], from the deck at z0 out to z1
export const homeSteps = name => styled(name).flights

function partsOf(k) {
  return Object.fromEntries(ALL_PARTS.filter(p => k.out[p].length).map(p => [p, merge(k.out[p])]))
}

// where one can stand on a style's balconies, at its nominal size: [{ x, y, z, ry }] (none on most styles)
export const homeBalconies = name => styled(name).balconies
// the lamps on a style's walls, at its nominal size: [{ x, y, z }] (some styles have none)
export const homeLamps = name => styled(name).lamps

// where one style's smoke comes out, at its nominal size: [[x, y, z], …] (none on some styles)
export function homeFlues(name) {
  const k = kit(name)
  BUILD[name](k, HOME_STYLES[name])
  return k.stacks
}

// the materials every style shares (made once; the lit windows registered for the night)
let _mats = null
export function homeMats() {
  if (!_mats) {
    const painted = () => standardMat({ vertexColors: true, roughness: .8 })
    const body = painted()
    const paint = attribute('homePaint', 'vec3'), walls = attribute('wallPaint', 'vec4'), roofs = attribute('roofPaint', 'vec4')
    body.colorNode = varying(mix(mix(vec3(1), walls.xyz, paint.x), roofs.xyz, paint.y))
    facade(body, walls.w.mul(paint.x).add(roofs.w.mul(paint.y)).add(paint.z))
    const lit = standardMat({ vertexColors: true, roughness: .25, metalness: .3, emissive: 0xffca72, emissiveIntensity: 0 })
    NIGHT_MATS.push([lit, 0, 1.05])
    sunGlass(lit)
    _mats = { body, wall: painted(), roof: standardMat({ vertexColors: true, roughness: .7 }), fixed: painted(), trim: painted(), lit }
  }
  return _mats
}
