// Valkom's harbour cranes: drawn in Tinkercad (scripts/model-import.js --part: hamnkran-base.js, hamnkran-top.js,
// hamnkran-joints.js --tint e91d2d), a portal on four bogies and the top on it (the machinery house, the cab, the boom out
// over the water with its hook), joined by a blue pin at the slewing ring. The red is paint: each crane its own colour.
// Its origin is on the ring's axis, on the ground: userData.jib is the top, turned (rotation.y) to slew.
import * as THREE from 'three/webgpu'
import { mesh, MAT } from '../../world/kit.js'
import * as base from '../vehicles/hamnkran-base.js'
import * as top from '../vehicles/hamnkran-top.js'
import { JOINTS } from '../vehicles/hamnkran-joints.js'

// (each part moved so the ring's axis is at x = z = 0; made once, shared by every crane)
const [SX, , SZ] = JOINTS['base|top']
const about = g => g && g.clone().translate(-SX, 0, -SZ)
const BASE = about(base.rest), BASE_PAINT = about(base.paint), TOP = about(top.rest), TOP_PAINT = about(top.paint)

// a harbour crane in a colour of its own, its boom out along +x
function crane(color) {
  const paint = MAT.vcShiny.clone(); paint.color.set(color)
  const g = new THREE.Group()
  g.add(mesh(BASE, MAT.vcShiny), mesh(BASE_PAINT, paint))
  const jib = new THREE.Group()
  jib.add(mesh(TOP, MAT.vcShiny), mesh(TOP_PAINT, paint))
  g.add(jib)
  g.userData.jib = jib
  return g
}

export { crane }
