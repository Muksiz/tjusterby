// The tower crane: drawn in Tinkercad (scripts/model-import.js --part: crane-mast.js, crane-top.js, crane-joints.js), its
// mast and its top (the jib, the cab, the counterweight, the trolley and its hook) joined by a green block at the
// slewing ring. Its origin is on the ring's axis, on the ground: userData.jib is the top, turned (rotation.y) to slew.
// A red warning lamp on the top of it, lit as tail lights are (brighter at night).
import * as THREE from 'three/webgpu'
import { mesh, MAT } from '../../world/kit.js'
import * as mast from '../vehicles/crane-mast.js'
import * as top from '../vehicles/crane-top.js'
import { JOINTS } from '../vehicles/crane-joints.js'

// (each part moved so the ring's axis is at x = z = 0; made once, shared by every crane)
const [SX, , SZ] = JOINTS['mast|top']
const about = g => g && g.clone().translate(-SX, 0, -SZ)
const MAST = about(mast.rest), TOP = about(top.rest), LAMP = about(top.rear)

function crane() {
  const g = new THREE.Group()
  g.add(mesh(MAST, MAT.vcShiny))
  const jib = new THREE.Group()
  jib.add(mesh(TOP, MAT.vcShiny))
  if (LAMP) { const l = new THREE.Mesh(LAMP, MAT.red); l.castShadow = false; jib.add(l) }
  g.add(jib)
  g.userData.jib = jib
  return g
}

export { crane }
