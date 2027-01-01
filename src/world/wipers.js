// The windscreen wipers' timing and the water on the glass, with no three.js or DOM (the glass and its drops are drawn by
// assets/vehicles/windscreen.js, whose shader works out sinceWipe() for each point the same way).
// On the glass x runs across it (+ to the passenger's side) and y up along it, in model units.

// a sweep up and back (s), and the pause after it in light and in heavy rain
export const SWEEP = 1.15, PAUSE = { light: 2.4, heavy: .12 }
// the blades' angle from lying across the glass: at rest, and at the top
export const ARC = [.02, 1.6]
// each car's two wipers: the pivot and the part of the radius the blade covers
export const WIPERS = {
  m5: [{ x: -.62, y: .05, r0: .1, r1: .7 }, { x: .02, y: .05, r0: .1, r1: .68 }],
  avant: [{ x: -.52, y: .04, r0: .09, r1: .64 }, { x: .04, y: .04, r0: .09, r1: .56 }],
  passat: [{ x: -.55, y: .04, r0: .09, r1: .68 }, { x: .04, y: .04, r0: .09, r1: .6 }],
  supra: [{ x: -.56, y: .05, r0: .09, r1: .62 }, { x: .02, y: .05, r0: .09, r1: .6 }],
}
// how fast the glass gets wet and dries (s)
const WET = 2.5, DRY = 14

// c: seconds since the last sweep began; gap: how long the one before it had been going then; n: the sweeps so far;
// water: how wet the glass is, 0..1; flow: how far the running drops have come (up the glass in the airflow, down at rest)
export const createWipers = () => ({ c: 60, gap: 60, n: 0, water: 0, flow: 0, run: -1 })

export function stepWipers(w, dt, rain, kmh) {
  w.water = rain > w.water ? Math.min(rain, w.water + dt / WET) : Math.max(rain, w.water - dt / DRY)
  w.c = Math.min(600, w.c + dt)
  const pause = rain > .55 || (rain > .15 && kmh > 90) ? PAUSE.heavy : PAUSE.light
  // (once more or so after the rain, then they rest)
  if (w.c >= SWEEP + pause && (rain > .04 || w.water > .6)) { w.gap = w.c; w.c = 0; w.n = (w.n + 1) % 64 }
  const run = Math.max(-1, Math.min(3, kmh / 45 - 1))
  w.run += (run - w.run) * (1 - Math.exp(-2 * dt))
  w.flow += w.run * dt * w.water
  return w
}

// how far up the blades are c seconds into a sweep: 0 at rest, 1 at the top
export const wiperAt = c => c >= SWEEP ? 0 : .5 - .5 * Math.cos(2 * Math.PI * c / SWEEP)

// Seconds since a blade last passed the angle q (0 at rest, 1 at the top): on the way back down, on the way up, or in
// the sweep before
export function sinceWipe(q, c, gap) {
  const up = Math.acos(1 - 2 * Math.min(1, Math.max(0, q))) * SWEEP / (2 * Math.PI), down = SWEEP - up
  return c >= down ? c - down : c >= up ? c - up : c + gap - down
}
