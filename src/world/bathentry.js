// Where Borgå simhall is entered from the main map (issue #427): the steps before the doors of the small building there.
// No DOM, no three.js (fpplaces.js).
import { SITES } from './land.js'

// its turn on the map (sites.js puts the model there), and its doors: straight out from its front, past the canopy's posts
export const HALL_TURN = .4525
const DOOR = 8.4, STEP = 2.1, OUT = 14.5
// (or as the map editor turned it)
const way = () => { const a = SITES.swimA ?? HALL_TURN; return [Math.cos(a), Math.sin(a)] }
// (swimK: the building that many times its size, the Borgå draft's a little smaller)
const size = () => SITES.swimK ?? 1
const toMap = (u0, v0) => { const [cos, sin] = way(), u = u0 * size(), v = v0 * size(); return [SITES.swim[0] + u * cos + v * sin, SITES.swim[1] - u * sin + v * cos] }
export const bathDoor = () => toMap(0, DOOR)
export function bathEntryAt(x, z) {
  const [cos, sin] = way(), k = size(), dx = (x - SITES.swim[0]) / k, dz = (z - SITES.swim[1]) / k, u = dx * cos - dz * sin, v = dx * sin + dz * cos
  const enter = Math.abs(u) < STEP && v > 6.5 && v < DOOR + 1.1
  return { enter, near: enter || Math.hypot(u, v - DOOR) < 6.5 }
}
export function bathExitPose() {
  const [x, z] = toMap(0, OUT), [cos, sin] = way()
  return { x, z, yaw: Math.atan2(-sin, -cos) }
}
