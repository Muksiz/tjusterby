// Someone having a smoke: a person with a cigarette at their mouth, its end glowing.
import * as THREE from 'three/webgpu'
import { part, box, mesh, merge } from '../../world/kit.js'
import { person, skin, shirts, HUMAN_H } from './person.js'
import { MOUTH } from '../../world/balconies.js'

const s = HUMAN_H / 3.65
let ember = null

export function smoker(i) {
  const g = person(i, false)
  g.name = 'smoker'
  // the hand raised to the mouth, the cigarette in it, the forearm up to it from the elbow at the side
  const elbow = new THREE.Vector3(.68 * s, 1.75 * s, .08), wrist = new THREE.Vector3(.22 * s, MOUTH.y - .2 * s, MOUTH.z - .07)
  const along = wrist.clone().sub(elbow)
  const forearm = new THREE.CylinderGeometry(.11 * s, .13 * s, along.length(), 6)
    .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.normalize()))
    .translate((elbow.x + wrist.x) / 2, (elbow.y + wrist.y) / 2, (elbow.z + wrist.z) / 2)
  g.add(mesh(merge([
    part(box(.2 * s, .2 * s, .2 * s), skin[i % 3], { x: .2 * s, y: MOUTH.y - .15 * s, z: MOUTH.z - .06 }),
    part(forearm, shirts[i % shirts.length], {}),
    part(box(.05, .022, .022), 0xf4f2ec, { x: .03, y: MOUTH.y, z: MOUTH.z - .03, ry: Math.PI / 2.4 }),
  ])))
  // (unlit: it shows in the dark)
  ember ??= new THREE.MeshBasicMaterial({ color: 0xff7a2a })
  const tip = new THREE.Mesh(box(.035, .035, .035), ember)
  tip.position.set(.035, MOUTH.y, MOUTH.z)
  g.add(tip)
  return g
}
