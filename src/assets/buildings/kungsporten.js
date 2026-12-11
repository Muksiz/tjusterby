// Kungsporten's stores along the back, their signs and the pylon by the E18.
import * as THREE from 'three/webgpu'
import { part, merge, box, cyl, MAT, mesh, signMesh } from '../../world/kit.js'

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
