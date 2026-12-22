// Where Borgå simhall is entered from the main map (issue #427): the steps before the doors of the small building there.
// No DOM, no three.js (fpplaces.js).
import { SITES } from './land.js'

// its turn on the map (sites.js puts the model there), and its doors: straight out from its front, past the canopy's posts
export const HALL_TURN = .3
const DOOR = 8.4, STEP = 2.1, OUT = 14.5
const cos = Math.cos(HALL_TURN), sin = Math.sin(HALL_TURN)
const toMap = (u, v) => [SITES.swim[0] + u * cos + v * sin, SITES.swim[1] - u * sin + v * cos]
export const bathDoor = () => toMap(0, DOOR)
export function bathEntryAt(x, z) {
  const dx = x - SITES.swim[0], dz = z - SITES.swim[1], u = dx * cos - dz * sin, v = dx * sin + dz * cos
  const enter = Math.abs(u) < STEP && v > 6.5 && v < DOOR + 1.1
  return { enter, near: enter || Math.hypot(u, v - DOOR) < 6.5 }
}
export function bathExitPose() {
  const [x, z] = toMap(0, OUT)
  return { x, z, yaw: Math.atan2(-sin, -cos) }
}
