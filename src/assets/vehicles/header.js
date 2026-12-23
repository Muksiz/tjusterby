// The header a tractor cuts its field with: a long tray on two arms ahead of its front wheels, a turning reel over it.
// In the tractor's own units, its front along +x, 7.1 wide (z); the reel (userData.reel) turns round z.
import * as THREE from 'three/webgpu'
import { part, merge } from '../../world/kit.js'
import { standardMat } from '../../world/material.js'

const W = 7.1, RED = 0xc4242b, DARK = 0x2b2e31, STEEL = 0xa7adb1, YELLOW = 0xf0c419
const bar = (w, h, d) => new THREE.BoxGeometry(w, h, d)
let made = null
const parts = () => made ??= {
  mat: standardMat({ vertexColors: true, roughness: .7, metalness: 0 }),
  tray: merge([
    part(bar(.5, .1, W), STEEL, { x: 3.15, y: .24 }),
    part(bar(.1, .6, W), RED, { x: 2.88, y: .5 }),
    part(bar(.14, .06, W), DARK, { x: 3.45, y: .22 }),
    ...[-1, 1].flatMap(s => [
      part(bar(1.05, .75, .09), RED, { x: 3.3, y: .56, z: s * W / 2 }),
      part(bar(.95, .14, .14), DARK, { x: 2.5, y: .62, z: s * .42 }),
      part(bar(.8, .07, .07), DARK, { x: 3.15, y: 1.0, z: s * (W / 2 - .12), rz: .3 }),
    ]),
  ]),
  reel: merge([
    part(bar(.09, .09, W - .3), DARK),
    ...Array.from({ length: 5 }, (_, i) => { const a = i / 5 * Math.PI * 2; return part(bar(.07, .07, W - .3), YELLOW, { x: Math.cos(a) * .42, y: Math.sin(a) * .42 }) }),
    ...[-1, 0, 1].flatMap(s => Array.from({ length: 5 }, (_, i) => { const a = i / 5 * Math.PI * 2; return part(bar(.42, .04, .04), DARK, { x: Math.cos(a) * .21, y: Math.sin(a) * .21, z: s * (W / 2 - .3), rz: a }) })),
  ]),
}
export function header() {
  const P = parts(), g = new THREE.Group(), reel = new THREE.Mesh(P.reel, P.mat), tray = new THREE.Mesh(P.tray, P.mat)
  reel.position.set(3.42, 1.0, 0)
  tray.castShadow = true
  tray.receiveShadow = reel.receiveShadow = true
  // (the tractor's own box is what a click hits)
  tray.raycast = reel.raycast = () => {}
  g.add(tray, reel)
  g.userData.reel = reel
  return g
}
