// Where Borgå simhall is entered from the main map (issue #427): the steps before the doors of the small building there.
// No DOM, no three.js (fpplaces.js).
import { SITES } from './land.js'

// its turn on the map (sites.js puts the model there), and its doors: straight out from its front, past the canopy's posts
export const HALL_TURN = .423
const DOOR = 8.4, STEP = 2.1, OUT = 14.5
// (or as the map editor turned it)
const way = () => { const a = SITES.swimA ?? HALL_TURN; return [Math.cos(a), Math.sin(a)] }
const toMap = (u, v) => { const [cos, sin] = way(); return [SITES.swim[0] + u * cos + v * sin, SITES.swim[1] - u * sin + v * cos] }
export const bathDoor = () => toMap(0, DOOR)
export function bathEntryAt(x, z) {
  const [cos, sin] = way(), dx = x - SITES.swim[0], dz = z - SITES.swim[1], u = dx * cos - dz * sin, v = dx * sin + dz * cos
  const enter = Math.abs(u) < STEP && v > 6.5 && v < DOOR + 1.1
  return { enter, near: enter || Math.hypot(u, v - DOOR) < 6.5 }
}
// where the car waits for whoever travelled there from the map: on the grass before it, to the left of the way in, its nose to the street
export function bathParked() { const [x, z] = toMap(-9, 14), [cos, sin] = way(); return { x, z, h: Math.atan2(-cos, sin), board: 'main' } }
export function bathExitPose() {
  const [x, z] = toMap(0, OUT), [cos, sin] = way()
  return { x, z, yaw: Math.atan2(-sin, -cos) }
}
