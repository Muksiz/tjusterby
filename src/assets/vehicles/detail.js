// Close-up detail for the trucks and the bus: rounder tyres with hubs, mirrors, grille bars, steps, roof marker lamps, a
// fuel tank, the tanker's bands and ladder. Each model's detail is one merged geometry (shared by every vehicle of that
// model), shown only near the camera: addDetail puts it in a THREE.LOD, which the renderer switches by distance as it
// draws, so far off (most of the map, most of the time) it costs nothing, and nothing per frame in vehicles.js.
import * as THREE from 'three/webgpu'
import { part, merge, box, MAT, mesh } from '../../world/kit.js'
import { BLACK, CHROME } from './parts.js'

// how near the camera (world units, to the vehicle) the detail shows
export const DETAIL_NEAR = 110
const RIM = 0x9aa0a5, CAP = 0x5d6268, AMBER = 0xffa53a, STEEL = 0x6f7478, TANK = 0xb8bcc0
// a disc facing ±z (a wheel's), seg sides
const disc = (r, w, seg) => new THREE.CylinderGeometry(r, r, w, seg).rotateX(Math.PI / 2)

// each wheel of parts.js wheels(xs, z, r, w, y) rounder (a 20-sided tyre over the 12-sided one) with a rim and a cap on its
// outer face
export function hubs(xs, z, r, w, y = r) {
  return xs.flatMap(x => [1, -1].flatMap(sd => {
    const f = sd * (z + w / 2)
    return [
      part(disc(r, w * .98, 20), BLACK, { x, y, z: sd * z }),
      part(disc(r * .62, .04, 16), RIM, { x, y, z: f + sd * .02 }),
      part(disc(r * .22, .06, 10), CAP, { x, y, z: f + sd * .05 }),
    ]
  }))
}
// a mirror on an arm out from each side of a cab (at x, the arm at height y from the cab's side at ±z)
export const mirrors = (x, y, z) => [1, -1].flatMap(sd => [
  part(box(.07, .07, .34), STEEL, { x, y, z: sd * (z + .17) }),
  part(box(.1, .55, .2), BLACK, { x, y: y - .35, z: sd * (z + .36) }),
  part(box(.02, .45, .14), 0x9fb6c4, { x: x + .055, y: y - .3, z: sd * (z + .36) }),
])
// n chrome bars across a front at x, from y0 up, w wide
export const grille = (x, y0, w, n, gap = .15) => Array.from({ length: n }, (_, i) => part(box(.06, .06, w), CHROME, { x, y: y0 + i * gap }))
// n small amber marker lamps along the front edge of a roof (at x, y), over the width ±z
export const roofLamps = (x, y, z, n) => Array.from({ length: n }, (_, i) => part(box(.12, .09, .14), AMBER, { x, y, z: -z + 2 * z * i / (n - 1) }))
// a step on each side under a cab door (at x, its top at y, by the side at ±z)
export const steps = (x, y, z) => [1, -1].map(sd => part(box(.5, .07, .3), STEEL, { x, y, z: sd * z }))
// a fuel tank on the right of a chassis, along x from x0 to x1, its middle at height y, z out
export const fuelTank = (x0, x1, y, z, r = .3) => [part(new THREE.CylinderGeometry(r, r, x1 - x0, 14).rotateZ(Math.PI / 2), TANK, { x: (x0 + x1) / 2, y, z })]

const lods = new Set()
let isLow = false

// toggle all close-up vehicle detail LODs live (and remember the state for vehicles built later)
export function setDetailLow(low) {
  isLow = !!low
  for (const lod of lods) lod.visible = !isLow
}

// the detail (geometry: a merged one, one for each model) on parent (the vehicle's group, or a part of it that moves on
// its own: the tanker's trailer), near the camera only
export function addDetail(parent, geo) {
  const lod = new THREE.LOD()
  lod.addLevel(mesh(geo, MAT.vcShiny), 0)
  lod.addLevel(new THREE.Object3D(), DETAIL_NEAR)
  lod.visible = !isLow
  lods.add(lod)
  parent.add(lod)
  return lod
}
export const detailGeo = list => merge(list)
