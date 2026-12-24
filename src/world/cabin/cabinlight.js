// The cabin's baked indirect light: where its probes stand and how many they are. The rest is the home's
// (homelight.js: the axes, the amounts, the packing). scripts/cabinlight.js traces them, assets/cabin/surfaces.js reads them.
// No DOM, no three.js.
// Close together in the house, further apart in the yard: stretches of [from, to, cells] along each axis
export const CABIN_GRID = {
  x: [[-22, -7.3, 18], [-7.3, 7.3, 84], [7.3, 22, 26]],
  y: [[-3, -.6, 4], [-.6, 2.7, 17], [2.7, 6.7, 16], [6.7, 9, 2]],
  z: [[-32, -21, 6], [-21, -8.2, 22], [-8.2, 5.2, 74], [5.2, 9, 8], [9, 24, 8]],
}
const cells = axis => axis.reduce((n, s) => n + s[2], 0)
export const CABIN_SIZE = [cells(CABIN_GRID.x), cells(CABIN_GRID.y), cells(CABIN_GRID.z)]
export const CABIN_COUNT = CABIN_SIZE[0] * CABIN_SIZE[1] * CABIN_SIZE[2]
