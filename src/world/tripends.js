// The little of the E18 to Lovisa (e18trip.js) the main map needs to know before any of it is loaded: where it begins.
export const ROAD_OUT = { x: 2778.933, z: -227.273 }, ROAD_IN = { x: -227.273, z: 166.41 }
export const NEAR_ROAD = 1600
export const nearRoad = (x, z, where) => { const e = where === 'lovisa' ? ROAD_IN : ROAD_OUT; return Math.hypot(x - e.x, z - e.z) < NEAR_ROAD }
