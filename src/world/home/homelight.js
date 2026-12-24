// The home's baked indirect light (issue #425): where the probes stand, how they are packed, and the lamps and fires
// they were baked from. scripts/homelight.js traces them, assets/home/surfaces.js reads them in the shader.
// No DOM, no three.js.
//
// Three grids share one set of probes: the open sky's light through the windows, the lamps', and the fires'. Each is
// kept apart so the game can fade it: the sky with the hour and the weather, the lamps with the dusk, the fires' flicker.

// The probes stand close together in the house and further apart in the yard. Each axis is three stretches, each
// [from, to, cells]: a position maps to a grid coordinate by adding up how far through each it is.
export const LIGHT_GRID = {
  x: [[-13.4, -5, 14], [-5, 5, 58], [5, 13, 20]],
  y: [[-.1, 3.1, 18], [3.1, 7.1, 14], [7.1, 9.1, 2]],
  z: [[-23.4, -6, 30], [-6, 6, 68], [6, 10, 8]],
}
const cells = axis => axis.reduce((n, s) => n + s[2], 0)
export const LIGHT_SIZE = [cells(LIGHT_GRID.x), cells(LIGHT_GRID.y), cells(LIGHT_GRID.z)]
export const LIGHT_COUNT = LIGHT_SIZE[0] * LIGHT_SIZE[1] * LIGHT_SIZE[2]
// bytes a probe: the sky and the lamps with a direction (x, y, z, amount) each, the fires' amount alone
export const LIGHT_BYTES = 9

// the grid coordinate (0..cells) of a position along an axis, and back to the middle of cell i
export const toGrid = (axis, p) => axis.reduce((n, [a, b, c]) => n + Math.min(1, Math.max(0, (p - a) / (b - a))) * c, 0)
export function probeAt(axis, i) {
  let u = i + .5
  for (const [a, b, c] of axis) { if (u <= c) return a + (b - a) * u / c; u -= c }
  return axis.at(-1)[1]
}

// Amounts are stored as a square root, so dark corners keep their steps. TOP: the brightest amount each grid holds.
export const LIGHT_TOP = { sky: 1, lamps: 1.2, fire: 1.2 }

// Smooth from probe to probe: the difference to the one before packs far better (scripts/homelight.js, board.js alike)
// (count: how many probes: the home's, or the cabin's, cabinlight.js)
export function packLight(raw, count = LIGHT_COUNT) {
  const out = new Uint8Array(raw.length)
  for (let c = 0, o = 0; c < LIGHT_BYTES; c++) {
    for (let i = 0, last = 0; i < count; i++, o++) { const v = raw[i * LIGHT_BYTES + c]; out[o] = v - last; last = v }
  }
  return out
}
// into the textures' own arrays: { sky, lamps: rgba, fire: r }
export function unpackLight(packed, count = LIGHT_COUNT) {
  if (packed.length !== count * LIGHT_BYTES) throw new Error('the baked light does not fit its grid')
  const sky = new Uint8Array(count * 4), lamps = new Uint8Array(count * 4), fire = new Uint8Array(count)
  for (let c = 0, o = 0; c < LIGHT_BYTES; c++) {
    const to = c < 4 ? sky : c < 8 ? lamps : fire, step = c < 8 ? 4 : 1, at = c < 8 ? c % 4 : 0
    for (let i = 0, last = 0; i < count; i++, o++) to[i * step + at] = last = last + packed[o] & 255
  }
  return { sky, lamps, fire }
}

// What shines, in metres: [x, y, z, strength, radius of the shade]
export const HOME_LAMPS = [
  [-2.12, 2.42, 1.48, 1.5, .16], // the rattan pendant over the table
  [1.05, 1.86, 4.72, 1.3, .16], // the floor lamp
  [1.4, 1.06, -5.36, .55, .1], [3.86, 1.06, -5.36, .55, .1], // the bedside lamps
  [2.42, 2.8, -5.42, .8, .2], // the painting's light
  [-3.55, 1.66, -1.9, .8, .2], // the bathroom's mirror
  [-.9, 3.85, 3.45, .7, .5], // the loft's string of lights
  [-1.58, 1.95, -6.1, .6, .08], [1.58, 1.95, -6.1, .6, .08], // the back door's lanterns
  [-2.62, 2.0, 6.1, .6, .08], [3.72, 2.0, 6.1, .6, .08], // the front door's
  [-3, 2.4, -8.1, .4, .3], [0, 2.35, -8.1, .4, .3], [3, 2.4, -8.1, .4, .3], [-7, 2.4, -7.95, .4, .3], [5.5, 2.4, -10.4, .4, .3], // festoon
  [9.2, 2.82, 2.7, 2.1, .5], // the garage's tube
]
export const HOME_FIRES = [
  [3.42, .82, .35, 1.5, .12], // the wood stove's window
  [-4.05, 1.14, -3.98, .6, .14], // the sauna's stones
  [-2.9, 1.06, -4.86, .8, .3], // the light under its bench
]
