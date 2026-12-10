// The time of day (no three.js: world/index.js draws it). tod runs 0..1 round the clock: .34 is midday, .85 midnight,
// the sun is up until .7. The player picks one of TIME_MODES with the sun/moon button (main.js), in turn: day, night,
// or the cycle (CYCLE seconds a day, the default in normal play). Switching to day or night eases forward through dusk or
// dawn (EASE of the clock a second); a night cruise in Kreppelby (cruise) holds it at night whatever the mode.
export const DAY_T = .34, NIGHT_T = .85
export const CYCLE = 480
export const EASE = .28
export const TIME_MODES = ['day', 'night', 'cycle']
// the mode the button goes to next
export const nextMode = mode => TIME_MODES[(TIME_MODES.indexOf(mode) + 1) % TIME_MODES.length]
// where the clock is headed in mode (null: on round, the cycle)
export const targetOf = (mode, cruise = false) => cruise || mode === 'night' ? NIGHT_T : mode === 'day' ? DAY_T : null
// one step of the clock: { tod, to } (to: where it is easing to, or null while it runs round)
export function stepTod(tod, mode, dt, { cruise = false, reduce = false } = {}) {
  const to = targetOf(mode, cruise)
  if (to == null) return { tod: (tod + dt / CYCLE) % 1, to }
  if (tod === to) return { tod, to }
  const left = (to - tod + 1) % 1, step = reduce ? 1 : dt * EASE
  return { tod: step >= left ? to : (tod + step) % 1, to }
}
