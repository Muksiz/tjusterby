// The headlights' pattern on the road and their two tones, with no three.js or DOM (tested in tests/beam.test.js).
// vehicles.js draws one quad a vehicle ahead of its front lamps, BEAM_W times the lamps' distance from the middle wide,
// with beamAlpha as its texture.

// across the quad, where the two lamps sit (v from -1, the left edge, to 1, the right; the model's +z is its right)
export const LAMP_V = .28
// the quad's width over a lamp's distance from the middle: the lamps sit at ±LAMP_V of its half-width
export const BEAM_W = 2 / LAMP_V

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

// how lit the road is at u along the quad (0 at the lamps, 1 at its far end) and v across it, 0..1. The light fills a
// fan, narrow at the car and widening ahead, with a rounded far end (no rectangle shows). Inside it each lamp throws a
// cone that starts as a tight spot and widens, so close to the car the two spots are apart and further on they run
// together into one pool, over a faint spill that fills the fan; a dim glow lies on the road just at the lamps. The
// right lamp reaches a little further (a dipped European beam lights the verge).
export function beamAlpha(u, v) {
  if (u <= 0 || u >= 1 || Math.abs(v) >= 1) return 0
  const a = Math.abs(v)
  // the fan: its half-width at u, and its rounded end (the sides end sooner than the middle), further on the right
  const half = .32 + .66 * Math.sqrt(u)
  const reach = .95 + .15 * smooth(-.3, .8, v)
  const fan = (1 - smooth(.62, 1, a / half)) * (1 - smooth(.45 * reach, reach, u + .3 * v * v))
  // the two lamps' cones, and the spill between and round them
  const spread = .1 + .7 * u
  let cones = 0
  for (const v0 of [-LAMP_V, LAMP_V]) cones += Math.exp(-1.6 * ((v - v0) / spread) ** 2)
  const spill = .3 * smooth(.04, .3, u) * Math.exp(-((v / (.45 + .55 * u)) ** 2))
  // along: a quick rise off the bumper, a brighter pool a little ahead, a slow fade
  const along = smooth(0, .12, u) * (1 - .4 * u) * (1 + .6 * Math.exp(-(((u - .26) / .18) ** 2)))
  const glow = .22 * Math.exp(-((u / .05) ** 2)) * Math.exp(-(((a - LAMP_V) / .12) ** 2))
  return 1 - Math.exp(-1.6 * ((cones + spill) * along * fan + glow))
}

// Player low beams share one wide foreground pool. The long central
// lobe fades sooner on the oncoming side and sweeps up the right verge.
export function dippedAlpha(u, v) {
  if (u <= 0 || u >= 1 || Math.abs(v) >= 1) return 0
  const spread = .24 + .74 * Math.sqrt(u)
  const edge = 1 - smooth(.48, 1, Math.abs(v) / spread)
  const reach = .69 + .3 * smooth(-.12, .33, v)
  const cutoff = 1 - smooth(.55 * reach, reach, u + .26 * v * v)
  const core = Math.exp(-(((v - .07 * u) / (.21 + .25 * u)) ** 2))
  const pool = .6 * Math.exp(-(((u - .21) / .32) ** 2))
  return smooth(0, .085, u) * edge * cutoff * (pool + .38 * core)
}

// the tones: old cars' warm, yellowish halogen lamps, and the cool white of modern ones. lamp: the lamp's glass by day,
// glow: its emissive light, beam: the light on the road (and the glare)
export const TONE = {
  old: { lamp: 0xfff0c0, glow: 0xffc864, beam: 0xffcf78 },
  modern: { lamp: 0xf4f8ff, glow: 0xeef4ff, beam: 0xe4eeff },
}
// parking lights: a car standing in its bay dims its lamps (the glass glows at PARK.glass of its full light, the glare at
// PARK.glare) and puts out its beam; parkFade moves its parked share k (0 driving, 1 parked) towards where it is,
// in about PARK.T seconds
export const PARK = { glass: .22, glare: .4, T: .8 }
export function parkFade(k, parked, dt) {
  const to = parked ? 1 : 0, step = dt / PARK.T
  return k < to ? Math.min(to, k + step) : Math.max(to, k - step)
}
// the share of the background traffic that is old cars
export const OLD_SHARE = .3

// The beam on the road ahead, not a flat quad: the quad runs in BEAM_ROWS rows along it, each raised or lowered to the
// road where it lies (outH, in the vehicle's own up, added to the quad's), and each dimmed (outD, 0 lit .. 1 dark)
// where the lamps can't see the road there: past a crest, or behind a rise. e: the vehicle's matrix (three's
// Matrix4.elements, column major: its scale and pitch in it); x0 and len: where the quad starts and how long it is, along
// its x; lift: how high above the road it lies; lamp: [x, y], where the lamps are; ground(d): the road's height d ahead
// of the vehicle (its origin), in the world
export const BEAM_ROWS = 8
const DARK_FADE = .5 // (how far below the lamps' line of sight a row is when it is quite dark, world units)
export function beamGround(e, x0, len, lift, lamp, ground, outH, outD) {
  const sh = Math.hypot(e[0], e[2]) || 1, up = e[5] || 1
  const lampY = e[1] * lamp[0] + e[5] * lamp[1] + e[13], lampD = lamp[0] * sh
  let sight = -Infinity
  for (let k = 0; k < BEAM_ROWS; k++) {
    const x = x0 + len * k / (BEAM_ROWS - 1), d = x * sh, Y = ground(d) + lift * up
    // (the row's height in the vehicle's frame, less the quad's own lift)
    outH[k] = (Y - e[1] * x - e[13]) / up - lift
    // (the lamps' line of sight to the road there: below the steepest one so far, the road there is out of sight)
    const D = Math.max(.05, d - lampD), slope = (Y - lift * up - lampY) / D
    outD[k] = sight > slope ? Math.min(1, (sight - slope) * D / DARK_FADE) : 0
    if (slope > sight) sight = slope
  }
}
