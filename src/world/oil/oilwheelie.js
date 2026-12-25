// The bicycle's wheelie: Shift held lifts the front wheel, let go it comes down, and held too long the bicycle goes over
// backwards, falls on its side and gets up again with the rider still on it. oildrive.js runs it for the bicycle that is
// ridden, assets/oil/rides.js draws it (q.up: the front's angle, q.tip: lying over to the left, or right if below 0).
// No DOM, no three.js (tests/oilwheelie.test.js).
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t) }

// over: the angle there is no coming back from; from: the least speed the front is lifted at, keep: and held up at
export const WHEELIE = { over: 1.1, from: 1.6, keep: .9, lie: 1.3, past: .25 }
// the fall, in seconds from its start: over the top, on the ground, begins to rise, up again
export const FALL = { top: .3, down: .75, rise: 1.45, up: 2.4 }

export const freshWheelie = () => ({ up: 0, upV: 0, tip: 0, fall: 0, side: 1, spent: false })
export const steady = q => Object.assign(q, freshWheelie())
export const falling = q => q.fall > 0

// one frame. held: Shift; braking: on the brakes; sideOf(): which way there is room to fall, 1 left or -1 right.
// Into e: land: how hard the front wheel came down (0: it didn't), fell: true as the bicycle strikes the ground
export function stepWheelie(q, held, braking, dt, sideOf, e) {
  e.land = 0; e.fell = false
  // (after a fall, or getting on with Shift down, it has to be pressed again)
  if (!held) q.spent = false
  if (q.fall > 0) {
    const t = q.fall += dt
    q.up = t < FALL.top ? WHEELIE.over + WHEELIE.past * Math.sin(t / FALL.top * Math.PI / 2) : (WHEELIE.over + WHEELIE.past) * (1 - smooth((t - FALL.top) / (FALL.down - FALL.top)))
    q.tip = q.side * WHEELIE.lie * (t < FALL.rise ? clamp((t - .1) / (FALL.down - .1), 0, 1) ** 2 : 1 - smooth((t - FALL.rise) / (FALL.up - FALL.rise)))
    if (t >= FALL.down && t - dt < FALL.down) e.fell = true
    if (t >= FALL.up) { steady(q); q.spent = held }
    return
  }
  const pull = held && !q.spent && !braking && q.v > (q.up > 0 ? WHEELIE.keep : WHEELIE.from)
  if (!pull && q.up <= 0) return
  // (quick off the ground, slower towards the balance, so there is time to let go; it falls back the faster the lower it is)
  const want = pull ? .38 + 1.1 * Math.exp(-3 * q.up) : -(braking ? 3.6 : .7 + 1.5 * (1 - q.up / WHEELIE.over))
  q.upV += (want - q.upV) * (1 - Math.exp(-dt * 9)); q.up += q.upV * dt
  if (q.up >= WHEELIE.over) { q.up = WHEELIE.over; q.upV = 0; q.fall = 1e-6; q.side = sideOf(); q.spent = true }
  else if (q.up <= 0) { if (q.upV < 0) e.land = -q.upV; q.up = q.upV = 0 }
}

// one that nobody rides any more: down on both wheels
export function settleWheelie(q, dt) {
  if (!q.up && !q.tip) return
  const k = Math.exp(-dt * 7)
  q.fall = q.upV = 0; q.up = q.up < .01 ? 0 : q.up * k; q.tip = Math.abs(q.tip) < .01 ? 0 : q.tip * k
}
