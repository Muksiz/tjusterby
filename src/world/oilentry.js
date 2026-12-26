// Where Sköldvik's refinery is entered from the main map by its main gate, at the end of Hamnvägen (refineryplan.js GATE), once
// the story lets one in (story/drive.js), on foot or at the wheel, and where the car waits meanwhile.
// No DOM, no three.js (fpplaces.js).
import { GATE, STAFF_BAYS } from './refineryplan.js'

export const oilDoor = () => [GATE.x, GATE.z]
export function oilEntryAt(x, z) {
  const u = x - GATE.x, v = z - GATE.z, across = Math.abs(v) < (GATE.z1 - GATE.z0) / 2
  const enter = across && u > -2.2 && u < 8
  return { enter, near: enter || across && u > -16 && u < 8 }
}
// the same at the wheel: its nose (NOSE ahead of its middle, h: its heading, walk.js) is in the gateway
const NOSE = 2.6
export const oilDriveIn = (x, z, h) => Math.cos(h) > .4 && oilEntryAt(x + Math.cos(h) * NOSE, z - Math.sin(h) * NOSE).enter
// the car park's bay by its way out is the player's: { x, z, h }, its nose out
const BAY = STAFF_BAYS[7]
export const OIL_PARKED = { x: BAY.x, z: BAY.z, h: -Math.PI / 2, board: 'main' }
export const oilExitPose = () => ({ x: GATE.x - 5, z: GATE.z + 1.4, yaw: Math.PI / 2 })
