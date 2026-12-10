// The refinery's models, each at the origin (where they stand on the map is world/towns.js, refinery): the storage
// tanks and their lids (unit, scaled per tank), the cluster of process units, a pipe rack, the flare stack with its
// flame, the chimney, the harbour pier and the sign.
import * as THREE from 'three'
import { part, merge, box, cyl, MAT, mesh, signMesh } from '../../world/kit.js'

// a tank (unit cylinder) and its lid, each with its material; the tanks' whites
export const tankGeo = () => cyl(1, 1, 1, 20)
export const tankMat = () => new THREE.MeshStandardMaterial({ roughness: .3, metalness: .3 })
export const lidGeo = () => new THREE.CylinderGeometry(.85, 1, 1, 20).translate(0, .5, 0)
export const lidMat = () => new THREE.MeshStandardMaterial({ roughness: .5 })
export const TANK_WHITES = [0xf2f3f1, 0xe9ecec, 0xdfe4e6]

// distillation columns, the cracker and a pipe rack, round the origin; COLUMNS: [x, z, height, radius] of each column
export const COLUMNS = [[-8, 8, 30, 1.6], [1, 3, 36, 2], [10, 10, 26, 1.4], [18, 0, 22, 2.6], [-13, -2, 18, 1.2]]
export function processUnits() {
  const proc = []
  for (const [x, z, h, rr] of COLUMNS) {
    proc.push(part(cyl(rr, rr, h, 12), 0xc9cfd2, { x, z }))
    proc.push(part(cyl(rr * 1.05, rr * 1.05, 1.2, 12), 0xd63f2e, { x, z, y: h - 1.2 }))
    for (let k = 4; k < h - 2; k += 5) proc.push(part(cyl(rr * 1.25, rr * 1.25, .35, 12), 0x8f989d, { x, z, y: k }))
  }
  proc.push(part(box(30, 6, 12), 0xa9b2b6, { x: -2, z: -2, y: -1 }))
  proc.push(part(box(34, 1, 2), 0x6f787c, { x: -2, z: 8, y: 7 }), part(box(2, 7, 2), 0x6f787c, { x: -18, z: 8, y: 0 }), part(box(2, 7, 2), 0x6f787c, { x: 14, z: 8, y: 0 }))
  for (let k = 0; k < 4; k++) proc.push(part(cyl(.35, .35, 34, 6), [0xd8c25a, 0x9aa3a8, 0xc85a3a, 0x9aa3a8][k], { x: -19, z: 6.5 + k * .9, y: 8, rz: -Math.PI / 2 }))
  return mesh(merge(proc), MAT.vcShiny)
}

// a pipe rack len long, centred on the origin along x: three pipes on a deck on legs every 8 or so
export function pipeRack(len) {
  const n = Math.floor(len / 8)
  const g = [part(box(len, .5, 2.4), 0x6f787c, { y: 3.4 })]
  for (let k = 0; k < 3; k++) g.push(part(cyl(.3, .3, len, 6), [0xd8c25a, 0x9aa3a8, 0xc85a3a][k], { y: 4.2, z: -.8 + k * .8, rz: Math.PI / 2, x: len / 2 }))
  for (let k = 0; k <= n; k++) g.push(part(box(.4, 3.4, 2.4), 0x6f787c, { x: -len / 2 + k * len / n }))
  return mesh(merge(g), MAT.vcShiny)
}

// the flare stack (FLARE_H high), and its flame: an outer and an inner cone, to set at the stack's top and flicker
export const FLARE_H = 40
export function flareStack() {
  return mesh(merge([
    part(cyl(.7, 1, 40, 8), 0xb8bec2), part(cyl(.9, .9, 1.4, 8), 0xd63f2e, { y: 38.6 }),
    part(box(.2, 40, .2), 0x777777, { x: 1.4 }), part(box(.2, 40, .2), 0x777777, { x: -1.4 }),
  ]), MAT.vcShiny)
}
export function flame() {
  const outer = new THREE.Mesh(new THREE.ConeGeometry(1.4, 7, 8, 1, true).translate(0, 3.5, 0), new THREE.MeshBasicMaterial({ color: 0xffa23a, transparent: true, opacity: .9, toneMapped: false }))
  const inner = new THREE.Mesh(new THREE.ConeGeometry(.8, 4.5, 8).translate(0, 2.2, 0), new THREE.MeshBasicMaterial({ color: 0xfff0a0, toneMapped: false }))
  return { outer, inner }
}

// the chimney (28 high, two red bands)
export const CHIMNEY_H = 28
export const chimney = () => mesh(merge([part(cyl(1.6, 2.2, 28, 12), 0xd9dcdc), part(cyl(1.65, 1.65, 2, 12), 0xd63f2e, { y: 22 }), part(cyl(1.65, 1.65, 2, 12), 0xd63f2e, { y: 26 })]), MAT.vcShiny)

// the harbour pier: a deck on five piles, its top 1 above the origin's y + 1
export const pier = () => mesh(merge([part(box(44, 1, 4), 0xb8b2a5), ...[0, 1, 2, 3, 4].map(k => part(box(1, 4, 1), 0x6f6a5f, { x: -20 + k * 10, y: -3.5 }))]))

// the refinery's sign, and its two posts (to stand just behind it)
export const refinerySign = () => signMesh('SKÖLDVIK\nOLJERAFFINADERI', 18, 6, { w: 512, h: 170, bg: '#1f4b7a', fg: '#fff', font: '700 46px Rubik, sans-serif', double: true, shadow: true })
export const signPosts = () => mesh(merge([part(box(.5, 4, .5), 0x555555, { x: -6 }), part(box(.5, 4, .5), 0x555555, { x: 6 })]))
