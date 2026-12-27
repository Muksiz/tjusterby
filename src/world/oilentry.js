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
// the car park's bay by its way out is the player's: { x, z, h }, its nose out; and the next free ones for whoever has another
// vehicle standing there (cars: where they stand)
const BAYS = [7, 5, 2].map(i => ({ x: STAFF_BAYS[i].x, z: STAFF_BAYS[i].z, h: -Math.PI / 2, board: 'main' }))
export const OIL_PARKED = BAYS[0]
// (the truck, longer than any bay: along the forecourt's south side, out of the way in, its nose to the road)
export const OIL_TRUCK = { x: GATE.x - 8, z: GATE.z + 6.9, h: Math.PI, board: 'main' }
export const oilParked = (cars = [], kind = null) => kind === 'truck' ? OIL_TRUCK : BAYS.find(b => cars.every(c => !c || c.board === 'lovisa' || Math.hypot(c.x - b.x, c.z - b.z) > 2.6)) ?? OIL_PARKED
export const oilExitPose = () => ({ x: GATE.x - 5, z: GATE.z + 1.4, yaw: Math.PI / 2 })
// and where one of Näste's vehicles has come to that is driven out by it: where the forecourt ends, in the lane out, its nose down Hamnvägen (and a trailer behind it clear of the gate)
export const OIL_OUT = { x: GATE.x - 11, z: GATE.z - .2, h: Math.PI, board: 'main' }
