// Board-scale equivalents of the intro driver's face and hands. All parts go
// into the caller's vertex-colour batch, including the thin spectacle rims of
// the few who wear glasses (wearsGlasses).
import * as THREE from 'three/webgpu'
import { part } from '../../world/kit.js'

const ink = 0x231e1d
const ball = () => new THREE.SphereGeometry(1, 6, 4)
// whether the i:th of a kind of people wears glasses: about one in four, on no beat with skin, hair or shirts
export const wearsGlasses = i => [1, 4, 8].includes(i % 11)
export const HAIR = [0x6b4a2a, 0xc9a25a, 0x2e2420, 0x9a4f26, 0x8d8a86]

export function features(skin, y, radius, yaw = 0, surprised = false, glasses = false) {
  const parts = [
    part(ball(), skin, { y: -.12, z: .97, sx: .15, sy: .13, sz: .19 }),
    part(ball(), 0x75392e, { y: -.45, z: .9, sx: .23, sy: surprised ? .21 : .045, sz: .055 }),
  ]
  // (the bridge over the nose)
  if (glasses) parts.push(part(new THREE.BoxGeometry(.24, .047, .05), ink, { y: .12, z: 1.08 }))
  for (const s of [-1, 1]) {
    const x = s * .37
    parts.push(
      part(ball(), skin, { x: s * .95, sx: .13, sy: .24, sz: .16 }),
      part(ball(), 0xf6f3eb, { x, y: .1, z: .93, sx: .15, sy: .15, sz: .09 }),
      part(ball(), 0x243546, { x, y: .1, z: 1, sx: .078, sy: .078, sz: .05 }),
    )
    if (glasses) parts.push(
      part(new THREE.TorusGeometry(.24, .032, 3, 10), ink, { x, y: .1, z: 1.08 }),
      part(new THREE.BoxGeometry(.044, .044, 1.12), ink, { x: s * .79, y: .1, z: .55, ry: -s * .32 }),
    )
  }
  return parts.map(g => g.scale(radius, radius, radius).rotateY(yaw).translate(0, y, 0))
}

export function hand(color, x, y, z, size, side) {
  const parts = [
    part(ball(), color, { sx: .87, sy: .76, sz: .56 }),
    part(ball(), color, { x: -.79 * side, y: -.21, z: .29, sx: .32, sy: .56, sz: .29, rz: -.48 * side }),
  ]
  for (let i = 0; i < 4; i++) {
    parts.push(part(ball(), color, { x: side * (i - 1.5) * .38, y: -.59, z: .14, sx: .21, sy: [.44, .54, .49, .35][i], sz: .29, rx: -.36 }))
  }
  return parts.map(g => g.scale(size, size, size).translate(x, y, z))
}
