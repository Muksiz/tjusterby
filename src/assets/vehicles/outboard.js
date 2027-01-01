// The player's boat out on the map (world/boatride.js): the clinker rowing boat (nature/rowboat.js) with its outboard, as big
// beside the cars as a boat is. Bow along +x, its waterline at y = 0.
import * as THREE from 'three/webgpu'
import { rowboat } from '../nature/rowboat.js'
import { angler } from '../../world/fishing.js'
import { BOAT } from '../../world/boatride.js'

// (userData.driver: the player at the motor, for when they are seen from outside)
// the eyes of whoever sits at the motor, in the model
export const BOAT_EYE = [-1.3, 1.42, 0]
export function playerBoat() {
  const g = new THREE.Group()
  g.name = 'player boat'; g.add(rowboat(0, true)); g.scale.setScalar(BOAT.size)
  g.rotation.order = 'YZX'
  const who = angler(0x2b4a6b, false, .55)
  who.userData.rod.visible = who.visible = false; who.position.x = -1.4
  g.add(who); g.userData.driver = who
  return g
}
