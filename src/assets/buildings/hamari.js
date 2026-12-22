// Hamarin SEO. Terrace level is y=0, quay at z=12. Batch the fixed parts and the seasonal fleet separately.
import * as THREE from 'three/webgpu'
import * as gs from '../vehicles/gs.js'
import { box, cyl, gable, part, merge, mesh, signMesh, MAT } from '../../world/kit.js'
import { BERTHS, PIER_X, SCREEN_X } from '../../world/hamari.js'
import { derbyCanvas } from '../../world/badges.js'
import { standardMat } from '../../world/material.js'

const red = 0x983932, trim = 0xf6efda, iron = 0x30363c, wood = 0xb68b60, blue = 0x193454
const block = parts => (color, x, y, z, w, h, d, rx = 0) => parts.push(part(box(w, h, d), color, { x, y, z, rx }))

function restaurant(parts, windows) {
  const b = block(parts)
  b(red, 0, -.45, 0, 16, 4.65, 8)
  parts.push(part(gable(16, 8, 1.8), red, { y: 4.2 }))
  const slope = Math.atan(.45)
  for (const side of [-1, 1]) {
    const z = side * 4
    for (let x = -7.8; x < 8; x += .4) b(0x782d29, x, 0, z, .065, 4.1, .1)
    for (const x of [-7.95, 7.95]) b(trim, x, 0, z, .19, 4.2, .2)
    for (const x of [-6, -3, 0, 3, 6]) {
      const sill = x ? .95 : .04
      b(trim, x, sill, z * 1.02, 2.4, 3.2 - sill, .14)
      windows.push(part(box(2.16, 2.96 - sill, .16), trim, { x, y: sill + .12, z: z * 1.02 }))
      b(trim, x, sill, z * 1.04, .09, 3.2 - sill, .09)
      b(trim, x, 2.48, z * 1.04, 2.3, .1, .09)
    }
    // White fascia, standing seam roof and two banks of photovoltaic modules.
    const tilt = side * slope
    b(trim, 0, 4.85, side * 2.25, 16.8, .16, 4.94, tilt)
    b(iron, 0, 5, side * 2.25, 16.96, .13, 5, tilt)
    for (let i = -7; i <= 7; i++) for (const v of [1.32, 3.04]) {
      b(blue, i, 6.18 - v * .45, side * v, .95, .09, 1.82, tilt)
    }
    b(trim, side * 8.24, 3.52, 0, .54, 1.04, 5.06)
    b(trim, side * 8, 1, 0, .18, 2, 2.4)
    for (const v of [-.7, 0, .7]) b(blue, side * 8.1, 1.14, v, .07, 1.72, .6)
  }
  b(iron, 0, 6.04, 0, 17, .18, .26)
  b(iron, -4, 5.7, 0, .85, 1.65, .78)
  b(0x737880, -4, 7.35, 0, 1.08, .14, 1)
}

// The motorcycle parked by the terrace, front wheel along +x: drawn in Tinkercad (scripts/model-import.js, gs.js), already
// leaning on its side stand. It only stands there, so its lamps are never lit: all of it is body.
export const forecourtBike = () => merge([gs.rest.clone(), gs.rear.clone()]).rotateY(-.1).translate(10.85, -.21, 4.6)

// Road-side parking and the blue and white marine fuel dispenser beside the terrace.
function forecourt(parts) {
  const b = block(parts)
  parts.push(forecourtBike())
  b(0x65696b, 11.25, -.82, 1, 6.5, .61, 10)
  for (let z = -3.8; z <= 5.9; z += 2.4) b(trim, 10.6, -.21, z, 4.5, .025, .09)
  for (let i = 0; i < 3; i++) b(wood, 8.8 + .5 * i, -.38, 6.9, .55, .38 - .105 * i, 1.8)
  b(0x7d8184, 10.7, -.83, 8.5, 3.9, .58, 5)
  b(blue, 11, -.25, 9.5, 1.2, 1.35, .76)
  b(trim, 11, 1.1, 9.5, 1.32, .9, .84)
  b(iron, 11, 1.33, 9.94, .88, .48, .06)
  for (const x of [10.26, 11.74]) {
    b(iron, x, .24, 9.5, .09, 2.24, .12)
    b(0xffbf39, x, .72, 9.64, .13, .52, .22)
  }
  b(0x1265ac, 11, 2.44, 9.5, 2.6, .35, 1.46)
  b(trim, 9.3, -.25, 10.5, .11, 6.8, .11)
  b(trim, 10.24, 5.18, 10.5, 1.84, 1.36, .055)
  b(0x1265ac, 10.24, 5.7, 10.5, 1.86, .32, .06)
  b(0x1265ac, 9.94, 5.18, 10.5, .32, 1.36, .06)
}

function terrace(parts, lamps) {
  const b = block(parts)
  b(0x745138, 0, -.57, 8, 17, .48, 8)
  for (let i = 0; i < 32; i++) b(i % 3 ? wood : 0xc49970, 0, -.1, 4.125 + i / 4, 17, .1, .235)
  for (const x of [-8.35, 0, 8.35]) {
    for (const z of [8, 11.7]) b(iron, x, -4, z, .34, 3.5, .34)
    if (!x) continue
    for (const z of [4, 6, 8, 10, 11.9]) b(trim, x, 0, z, .14, 1.12, .14)
    for (const y of [.35, .68, 1.03]) {
      b(trim, x, y, 10, .13, .09, 4)
      b(trim, x, y, 5, .13, .09, 2)
      if (x < 0) b(trim, x, y, 7, .13, .09, 2)
    }
  }
  for (const x of [-6, -4, -2, 0, 2, 4.65, 7.35]) b(trim, x, 0, 11.9, .12, 1.12, .12)
  for (const y of [.35, .68, 1.03]) {
    b(trim, -1.85, y, 11.9, 13, .09, .12)
    b(trim, 7.85, y, 11.9, 1, .09, .12)
  }
  for (const x of [-6.25, -2.35, 2, 6]) {
    for (const z of [6.25, 9.35]) {
      if (x === 6 && z > 9) continue
      parts.push(part(cyl(.74, .74, .12), wood, { x, y: .84, z }))
      b(iron, x, 0, z, .14, .84, .14)
      for (const s of [-1, 1]) {
        b(iron, x + s, 0, z, .4, .45, .55)
        b(wood, x + s, .45, z, .58, .12, .65)
        b(wood, x + s * 1.26, .5, z, .1, .6, .65)
      }
      if (z < 7 && x !== -2.35) {
        b(iron, x, .96, z, .085, 2.25, .085)
        parts.push(part(cyl(.12, 1.85, .62, 8), 0x23252b, { x, y: 2.7, z }))
        b(trim, x, 3.32, z, .15, .12, .15)
      }
    }
  }
  for (const x of [-8.3, 8.3]) b(iron, x, 0, 8, .1, 3.95, .1)
  b(iron, 0, 3.85, 8, 16.6, .05, .05)
  for (let x = -8; x <= 8; x++) lamps.push(part(cyl(.09, .12, .2, 6), trim, { x, y: 3.65, z: 8 }))
}

function screen(parts) {
  const b = block(parts)
  for (const x of [SCREEN_X - 3.6, SCREEN_X + 3.6]) {
    b(iron, x, 0, 11, .33, 7.6, .38)
    b(0x707579, x, 0, 11, .86, .28, .9)
  }
  b(0x121419, SCREEN_X, 2.15, 11, 9.98, 5.78, .46)
  for (let i = -3; i <= 3; i++) {
    for (const y of [2.4, 4.18, 5.96]) b(iron, SCREEN_X + i * 1.36, y, 11.26, 1.29, 1.69, .16)
  }
  for (const y of [3, 6.9]) b(0x626569, SCREEN_X, y, 11.4, 9.7, .14, .16)
  b(iron, SCREEN_X, 7.93, 11, 10.1, .12, .82)
}

function jetty(parts, sea) {
  const b = block(parts), x = PIER_X, deck = sea + .46
  const tilt = Math.atan2(-deck, 8), length = Math.hypot(deck, 8)
  b(wood, x, deck / 2 - .18, 16, 2.6, .18, length, tilt)
  for (const side of [-1, 1]) {
    const u = x + side * 1.22
    for (let i = 0; i <= 4; i++) b(trim, u, deck * i / 4 - .15, 12 + i * 2, .1, 1.19, .1)
    b(iron, u, deck / 2 + 1, 16, .12, .1, length, tilt)
  }
  b(iron, x, sea - .22, 30.5, 2.55, .55, 21)
  for (let i = 0; i < 70; i++) b(i % 4 ? wood : 0xc69e78, x, deck - .14, 20.15 + i * .3, 2.8, .14, .29)
  for (const z of [...BERTHS, 42]) {
    for (const side of [-1, 1]) {
      const u = x + side * 1.28
      parts.push(part(cyl(.14, .14, 1.36, 8), iron, { x: u, y: sea - .32, z: z - 2 }))
      b(trim, u, sea + 1.04, z - 2, .28, .11, .28)
    }
    b(wood, x + 3.7, sea + .14, z - 2, 4.65, .25, .46)
  }
}

// Bows point towards the pontoon. A tapered hull, rubbing strake, windscreen and outboard on each launch.
function launches(sea) {
  const parts = [], b = block(parts)
  BERTHS.forEach((z, i) => {
    const x = PIER_X + 5.6, accent = [blue, red, 0x36797e, 0x443b32, blue][i]
    const hull = (y, h, color, scale) => {
      const shape = box(6.7, h, 2.38), p = shape.attributes.position
      for (let j = 0; j < p.count; j++) {
        const bow = p.getX(j) < 0
        p.setZ(j, p.getZ(j) * scale * (bow ? .35 : 1) * (p.getY(j) ? 1 : .86))
      }
      shape.computeVertexNormals()
      parts.push(part(shape, color, { x, y: sea + y, z }))
    }
    hull(-.42, 1.12, trim, 1)
    hull(.52, .16, accent, 1.04)
    b(accent, x + .65, sea + .7, z, 4.3, .12, 1.43)
    b(0x73a5bd, x - .5, sea + .82, z, .24, .73, 1.32)
    b(iron, x + 3.6, sea - .22, z, .62, 1.35, .63)
    if (i % 2 === 0) {
      b(blue, x + .6, sea + .82, z, 2, .75, 1.35)
      b(trim, x + .6, sea + 1.57, z, 2.55, .17, 1.68)
    }
  })
  return mesh(merge(parts))
}

export function hamari(height) {
  const bar = new THREE.Group(), parts = [], windows = [], lamps = []
  restaurant(parts, windows)
  forecourt(parts)
  terrace(parts, lamps)
  screen(parts)
  jetty(parts, -height)
  const boats = launches(-height)
  bar.add(mesh(merge(parts)), mesh(merge(windows), MAT.glass), mesh(merge(lamps), MAT.lamp), boats)
  const sign = signMesh('SEO', 3.6, 1.2, { fg: '#063779', border: '#1783c0', font: '900 58px Rubik, sans-serif' })
  sign.position.set(0, 4.1, 4.6)
  bar.add(sign)
  for (const side of [-1, 1]) {
    const name = signMesh('HAMMARS  SEO', 5, 1, { fg: '#113c73', border: '#154b82', font: '900 32px Rubik, sans-serif' })
    name.position.set(side * 8.52, 4.04, 0)
    name.rotation.y = side * Math.PI / 2
    bar.add(name)
  }
  const tex = new THREE.CanvasTexture(derbyCanvas())
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  const face = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 5.4), standardMat({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .55 }))
  face.position.set(SCREEN_X, 5.04, 10.75)
  face.rotation.y = Math.PI
  bar.add(face)
  return { bar, boats }
}
