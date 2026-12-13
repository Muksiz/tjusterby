// Box Schakt's low-loader (lavett): a semi-trailer for the Skaanja tractor unit (tanker.js dragbil, hitch), which carries
// the excavator to a building site (vehicles.dumpers' kit). Drawn in Tinkercad and imported with the Skaanja
// (lavett-trailer.js, lavett-trailer-ramp.js: scripts/model-import.js --trailer --ramp --only-trailer, sized as the
// tanker), with its loading ramps at the back, hinged at a blue pin (the trailer's drawn grey): they stand up for the road
// and swing RAMP_DOWN back to the ground to drive the excavator off and on (userData.ramp(f): 0 up, 1 down).
import * as THREE from 'three/webgpu'
import { MAT, mesh } from '../../world/kit.js'
import { trailerUnit, sortAmber, shadowBox } from './tanker.js'
import * as L from './lavett-trailer.js'
import { rest as rampGeo, RAMP_PIVOT } from './lavett-trailer-ramp.js'

// drawn about its kingpin (the green cylinder, HINGE in the import's frame)
const K = L.HINGE[0]
const at = g => g && g.clone().translate(-K, 0, 0)
const T = { rest: at(L.rest), rear: at(L.rear), drl: at(L.drl), axle: L.TRAILER_AXLE - K }
T.amber = Object.fromEntries(Object.entries(sortAmber(L.blink, L.rest, L.rear)).map(([k, g]) => [k, at(g)]))
T.shadow = shadowBox(T.rest)
// the ramps: about their pin, across the trailer; turned up to 110° back, onto the ground
export const RAMP_DOWN = 110 * Math.PI / 180
const PIVOT = [RAMP_PIVOT[0] - K, RAMP_PIVOT[1], RAMP_PIVOT[2]]
const RAMP = rampGeo.clone().translate(-RAMP_PIVOT[0], -RAMP_PIVOT[1], -RAMP_PIVOT[2])
// the deck the excavator rides on (from its kingpin: the flat between the gooseneck and the ramps, its top DECK_Y) and
// the foot of the ramps when down (where the excavator drives off onto the ground), both in its own frame
export const DECK_Y = 1.38, DECK_X = -2.4 - K
RAMP.computeBoundingBox()
const RAMP_LEN = RAMP.boundingBox.max.y
export const RAMP_FOOT = PIVOT[0] - Math.sin(RAMP_DOWN) * RAMP_LEN
export const LAVETT_AXLE = T.axle

export const lavett = () => {
  const g = trailerUnit(T)
  const ramp = new THREE.Group(); ramp.position.set(...PIVOT); g.add(ramp)
  ramp.add(mesh(RAMP, MAT.vc))
  g.userData.ramp = f => { ramp.rotation.z = Math.max(0, Math.min(1, f)) * RAMP_DOWN }
  g.userData.rampGroup = ramp
  return g
}
