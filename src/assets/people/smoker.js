// Someone having a smoke, a cigarette at their mouth, its end glowing: smoker is one of the townspeople (person.js, out
// on the balconies), workerSmoker one of Näste's in workwear (worker.js, by the hole in the refinery's fence).
import * as THREE from 'three/webgpu'
import { part, box, mesh, merge } from '../../world/kit.js'
import { HAIR } from './features.js'
import { person, skin, shirts, HUMAN_H } from './person.js'
import { workerParts, WORKER_MOUTH } from './worker.js'
import { MOUTH } from '../../world/balconies.js'

const s = HUMAN_H / 3.65
let ember = null
// the glowing end (unlit: it shows in the dark)
function glow(x, y, z, size) {
  const tip = new THREE.Mesh(box(size, size, size), ember ??= new THREE.MeshBasicMaterial({ color: 0xff7a2a }))
  tip.position.set(x, y, z)
  return tip
}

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
  g.add(glow(.035, MOUTH.y, MOUTH.z, .035))
  return g
}

// three who are easy to tell apart: a beard under a yellow hard hat; bareheaded, fair; glasses and grey hair under a white one
export const CREW = [
  { hat: 0xf2c61f, glasses: false, hair: HAIR[2], beard: HAIR[2] },
  { hat: false, glasses: false, hair: HAIR[1] },
  { hat: 0xf4f4f0, glasses: true, hair: HAIR[4] },
]
export function workerSmoker(i) {
  const g = new THREE.Group(), { y, z } = WORKER_MOUTH
  g.name = 'worker-smoker'
  g.add(mesh(merge([
    ...workerParts(i, 'smoke', CREW[i % CREW.length]),
    part(new THREE.CylinderGeometry(.009, .009, .07, 6).rotateX(Math.PI / 2), 0xf4f2ec, { x: .012, y, z: z - .035 }),
  ])), glow(.012, y - .009, z, .018))
  return g
}
