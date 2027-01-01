// Where everything is in the game under the video (runner.js draws it): the obstacles, the cow's way past them, the coins and the score.
// No three.js, so that mix.js can hear the coins.
import { rng } from '../intro/lib/rand.js'
import { ease as E } from '../trailer/film.js'
import { start } from './film.js'

const { PI, sin } = Math, mix = (a, b, k) => a + (b - a) * k, range = (n, make) => Array.from({ length: n }, (_, i) => make(i))
export const LANE = 1.9, CRASH = start('dig')
const PACE = 15, GAP = 10.5
export const at = (t) => t * PACE
// obstacle i stands at (i + 1) * GAP in one lane; the cow is in another, or jumps it. The last one it doesn't see.
const LAST = Math.round(at(CRASH) / GAP), SHIFT = at(CRASH) + 1.7 - LAST * GAP
const rand = rng(21)
export const rows = range(LAST, (i) => ({ z: (i + 1) * GAP + SHIFT, lane: [0, 1, -1, 0, -1, 1][i % 6], low: i % 3 === 1 && i < LAST - 1 }))
const lanes = rows.map(({ lane, low }, i) => (low || i === LAST - 1 ? lane : lane === 0 ? (rand() < 0.5 ? -1 : 1) : 0))

// where the cow is t seconds in: across, up
export function ride(t) {
  const z = at(t), i = rows.findIndex((r) => r.z > z - 1), n = i < 0 ? LAST - 1 : i, from = lanes[Math.max(0, n - 1)]
  const x = mix(from, lanes[n], E(z, rows[n].z - GAP * 0.72, rows[n].z - GAP * 0.38)) * LANE
  const k = (z - rows[n].z + 4) / 8
  return [x, rows[n].low && k > 0 && k < 1 ? 2 * sin(PI * k) : 0, z]
}
// when a coin is taken, for the score and the sound
export const COINS = range(LAST - 1, (i) => range(3, (k) => ({ z: rows[i].z + GAP * (0.34 + 0.15 * k) })).map((c) => ({ ...c, t: c.z / PACE })))
  .flat().map((c) => ({ ...c, x: ride(c.t)[0], y: ride(c.t)[1] })).filter((c) => c.t < CRASH - 0.15)
export const score = (t) => [Math.floor(at(t) * 137), COINS.filter((c) => c.t <= t).length]
