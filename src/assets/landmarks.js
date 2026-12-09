// Landmark models, each built at the origin (the world places and turns it: world/towns.js): Borgå cathedral with its
// bell tower, the yellow manor, and Kungsporten's row of big-box stores with their signs and the pylon by the E18.
import * as THREE from 'three'
import { part, merge, box, cyl, cone, gable, MAT, mesh, signMesh } from '../world/kit.js'

// the cathedral, and its bell tower apart to the south-west
export function cathedral() {
  const g = new THREE.Group()
  const stone = 0xf1ece0, roofC = 0x3a3d41
  const body = merge([
    part(box(30, 10, 13), stone, { y: -2 }),
    part(gable(30, 13, 12, .4), roofC, { y: 8 }),
    part(box(8, 8, 15), stone, { x: 9, y: -2, ry: Math.PI / 2 }),
    part(box(6, 13, 6), stone, { x: -17, y: -2 }),
    part(cone(4.8, 9, 4), roofC, { x: -17, y: 11, ry: Math.PI / 4 }),
    part(box(1.2, 4.6, .3), 0x5a4a3a, { x: -17, y: -1.8, z: 3.05 }),
    ...[-9, -3, 3, 9].map(u => part(box(1.4, 3.6, .3), 0x4c6a8a, { x: u, y: 2.5, z: 6.55 })),
    ...[-9, -3, 3, 9].map(u => part(box(1.4, 3.6, .3), 0x4c6a8a, { x: u, y: 2.5, z: -6.55 })),
    part(box(6.5, 9, .4), stone, { x: 15.2, y: 8, rx: 0 }),
  ])
  g.add(mesh(body))
  // separate bell tower
  const bell = merge([
    part(box(6, 11, 6), 0xf4f0e6, { y: -2 }),
    part(cone(4.8, 8, 4), roofC, { y: 9, ry: Math.PI / 4 }),
    part(cyl(.15, .15, 4, 4), 0x333333, { y: 16.5 }),
    part(box(2.4, .25, .25), 0x333333, { y: 19 }),
    part(box(1.8, 2.4, .3), 0x2e2a26, { y: 5, z: 3.05 }),
  ])
  const bt = mesh(bell); bt.position.set(-24, 0, 14)
  g.add(bt)
  return g
}

// the manor: yellow with white corners, a porch on columns
export function manor() {
  return mesh(merge([
    part(box(16, 7.5, 9), 0xe9c35a, { y: -1.5 }),
    part(box(.6, 7.5, 9.2), 0xfbf8ef, { x: -8, y: -1.5 }), part(box(.6, 7.5, 9.2), 0xfbf8ef, { x: 8, y: -1.5 }),
    part(gable(16, 9, 5, .5), 0x2f2b2a, { y: 6 }),
    ...[-5.5, -2, 2, 5.5].map(u => part(box(1.4, 2, .2), 0x3b4a55, { x: u, y: 2.2, z: 4.55 })),
    ...[-5.5, 5.5].map(u => part(box(1.4, 2, .2), 0x3b4a55, { x: u, y: -.6 + 1.5, z: 4.55 })),
    part(box(2, 3.2, .2), 0x6a5040, { y: 0, z: 4.6 }),
    part(box(4, .4, 2.4), 0xfbf8ef, { y: 3, z: 5.6 }),
    part(cyl(.18, .18, 3, 6), 0xfbf8ef, { x: -1.7, y: 0, z: 6.5 }), part(cyl(.18, .18, 3, 6), 0xfbf8ef, { x: 1.7, y: 0, z: 6.5 }),
    part(box(1.1, 3, 1.1), 0xfbf8ef, { x: 4, y: 9.5 }),
  ]))
}

// Kungsporten's stores along the back, their fronts at z = KUNGS_FRONT; [x, width, depth, height, wall, fascia, sign, sign colour]
// (Motonet, the car-parts store, at the east end). ground: how high the car park's top stands (Motonet's tyres stand on it)
export const KUNGS_FRONT = -2.6
export const KUNGS_STORES = [
  [-12.3, 14.6, 10.5, 7.5, 0xe9e6df, 0xd63f2e, 'KORVKUNGEN', '#fff'],
  [2.1, 13.6, 10.5, 6.9, 0xd9d2c4, 0x2f6fb3, 'BYGG-BOSSE', '#fff'],
  [13.3, 7.6, 9, 5.6, 0xe4e7ea, 0x1f3f8f, 'MOTONET', '#fff'],
]
export function kungsportenStores({ ground = 0 } = {}) {
  const g = new THREE.Group(), F = KUNGS_FRONT, stores = KUNGS_STORES
  const parts = []
  for (const [sx, w, d, h, wall, fascia] of stores) {
    parts.push(
      part(box(w, h + 1.5, d), wall, { x: sx, y: -1.5, z: F - d / 2 }),
      part(box(w + .2, .3, d + .2), 0x7c7f80, { x: sx, y: h - .1, z: F - d / 2 }),
      part(box(w + .3, 1.5, .3), fascia, { x: sx, y: h - 1.25, z: F }),
      part(box(w * .9, .25, 2.1), fascia, { x: sx, y: 3.1, z: F + .95 }),
    )
  }
  // Motonet's tyres out front, in stacks by its door
  for (const [tx, tz, n] of [[10.6, -1.7, 4], [11.5, -1.7, 3], [16.2, -1.7, 5]]) for (let i = 0; i < n; i++) parts.push(part(cyl(.42, .42, .28, 10), 0x1d1f21, { x: tx, y: ground + i * .28, z: tz }))
  // the pylon sign by the motorway, in the car park's front corner, and the lamp posts down the aisle
  parts.push(part(box(.6, 12, .6), 0x5d6468, { x: 13.6, z: 12.6 }), part(box(.6, 12, .6), 0x5d6468, { x: 16.4, z: 12.6 }))
  const lamps = [[-14.6, 13.6], [-3.8, 13.6], [7, 13.6]] // (on the lines between the front row's bays, at their far end)
  for (const [lx, lz] of lamps) parts.push(part(box(.25, 6, .25), 0x5d6468, { x: lx, z: lz }))
  g.add(mesh(merge(parts)))
  // shop windows and lamps that light up at night
  for (const [sx, w] of stores) { const gl = new THREE.Mesh(new THREE.PlaneGeometry(w * .8, 2.4), MAT.glass); gl.position.set(sx, 1.4, F + .05); g.add(gl) }
  for (const [lx, lz] of lamps) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.1, .3, .55), MAT.lamp); l.position.set(lx, 6, lz); g.add(l) }
  for (const [sx, w, , h, , fascia, text, fg] of stores) {
    const sign = signMesh(text, w * .8, 1.3, { w: 512, h: 80, bg: '#' + fascia.toString(16).padStart(6, '0'), fg, font: '800 56px Rubik, sans-serif' })
    sign.position.set(sx, h - .55, F + .2)
    g.add(sign)
  }
  const pylon = signMesh('KUNGSPORTEN\nKUNINKAANPORTTI', 5.6, 2.8, { w: 512, h: 256, bg: '#16221d', fg: '#f3d38a', font: '800 44px Rubik, sans-serif', border: '#f3d38a', double: true, shadow: true })
  pylon.position.set(15, 10.4, 12.95)
  g.add(pylon)
  return g
}
