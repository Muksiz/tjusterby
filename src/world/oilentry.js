// Where Sköldvik's refinery is entered from the main map: its main gate at the end of Hamnvägen (refineryplan.js GATE).
// No DOM, no three.js (fpplaces.js).
import { GATE } from './refineryplan.js'

export const oilDoor = () => [GATE.x, GATE.z]
export function oilEntryAt(x, z) {
  const u = x - GATE.x, v = z - GATE.z, across = Math.abs(v) < (GATE.z1 - GATE.z0) / 2
  const enter = across && u > -2.2 && u < 8
  return { enter, near: enter || across && u > -16 && u < 8 }
}
export const oilExitPose = () => ({ x: GATE.x - 13, z: GATE.z + 1.4, yaw: Math.PI / 2 })
