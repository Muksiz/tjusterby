// The swap's maths, with no three.js (swap.js draws it, tests/hdswap.test.js checks it): the share of the high-detail set at
// a distance, the dither it is compared with, the levels of detail inside the high-detail set, and which chunks of the
// map to keep built.

const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v
export const smoothstep = (a, b, v) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t) }

// how much of the high-detail set shows at distance d from the focus: 1 inside `near`, 0 beyond `far`, `blend` the dial
export const hdAmount = (d, blend, near, far) => blend * (1 - smoothstep(near, far, d))

// the dither: Jimenez's interleaved gradient noise at pixel (x, y), 0..1 (the shader's own)
const fract = v => v - Math.floor(v)
export const dither = (x, y) => fract(52.9829189 * fract(x * .06711056 + y * .00583715))
// a pixel shows the high-detail set when its dither is under the amount, the old set otherwise: exactly one of the two
export const showsHd = (x, y, amount) => dither(x, y) < amount

// Levels of detail inside the high-detail set, by distance from the eye, each with a hysteresis so a thing at a boundary
// does not flicker between two levels as the camera sways: tiers[i] is the distance out to which level i is used.
// level(d, was) → the level now. Moving out a level needs d past the tier by `h`, moving in needs d under it by `h`.
export function levelOf(d, tiers, was = 0, h = 2) {
  let lv = was
  while (lv < tiers.length && d > tiers[lv] + h) lv++
  while (lv > 0 && d < tiers[lv - 1] - h) lv--
  return lv
}

// the chunks (a square grid, `size` units a side) to keep built round a focus: those whose nearest point is within
// `reach`; and the ones to let go of: those beyond reach + `slack` (so a chunk on the edge is not built and dropped
// again and again). Returns { want: Set of 'i,j' keys }
export const chunkKey = (i, j) => i + ',' + j
export function chunksNear(x, z, reach, size) {
  const want = []
  const i0 = Math.floor((x - reach) / size), i1 = Math.floor((x + reach) / size), j0 = Math.floor((z - reach) / size), j1 = Math.floor((z + reach) / size)
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const dx = Math.max(i * size - x, 0, x - (i + 1) * size), dz = Math.max(j * size - z, 0, z - (j + 1) * size)
    if (Math.hypot(dx, dz) <= reach) want.push([i, j])
  }
  return want
}
export function chunkKept(i, j, x, z, size, reach, slack) {
  const dx = Math.max(i * size - x, 0, x - (i + 1) * size), dz = Math.max(j * size - z, 0, z - (j + 1) * size)
  return Math.hypot(dx, dz) <= reach + slack
}
