// The time of day (no three.js: world/index.js draws it). tod runs 0..1 round the clock: .34 is midday, .85 midnight,
// the sun is up until .7. The player picks one of TIME_MODES with the sun/moon button (main.js), in turn: day, night,
// or the cycle (CYCLE seconds a day, the default in normal play). Switching to day or night eases forward through dusk or
// dawn (EASE of the clock a second); a night cruise in Kreppelby (cruise) holds it at night whatever the mode.
export const DAY_T = .34, NIGHT_T = .85
export const CYCLE = 10 * 60
const DUSK = .7
export const EASE = .28
export const TIME_MODES = ['day', 'night', 'cycle']
// the mode the button goes to next
export const nextMode = mode => TIME_MODES[(TIME_MODES.indexOf(mode) + 1) % TIME_MODES.length]
// where the clock is headed in mode (null: on round, the cycle)
export const targetOf = (mode, cruise = false) => cruise || mode === 'night' ? NIGHT_T : mode === 'day' ? DAY_T : null
// one step of the clock: { tod, to } (to: where it is easing to, or null while it runs round)
export function stepTod(tod, mode, dt, { cruise = false, reduce = false, manual = false, winter = false } = {}) {
  const to = targetOf(mode, cruise)
  if (to == null) {
    // Keep the sky phase continuous when seasons change. Step in seconds so a frame crossing
    // dusk or dawn spends its remaining time at the new rate.
    const day = winter ? 5 * 60 : 6 * 60, night = CYCLE - day
    const elapsed = tod < DUSK ? tod / DUSK * day : day + (tod - DUSK) / (1 - DUSK) * night
    const t = (elapsed + dt) % CYCLE
    return { tod: t < day ? t / day * DUSK : DUSK + (t - day) / night * (1 - DUSK), to }
  }
  if (tod === to) return { tod, to }
  // Give the trails about 1.5 seconds on the dark half of each manual switch.
  const rate = manual && !cruise && tod >= .7 ? .1 : EASE
  const left = (to - tod + 1) % 1, step = reduce ? 1 : dt * rate
  return { tod: step >= left ? to : (tod + step) % 1, to }
}

// Only a manual choice starts an exposure. The visible part of the clock runs from dusk through midnight
// to dawn. Stop the rotation at the normal star positions at midnight, and start there again for dawn.
export function starLapse(start, tod, mode) {
  if (start == null || mode === 'cycle' || tod === targetOf(mode) || tod <= .7) return null
  const dusk = mode === 'night' && tod < NIGHT_T
  const end = dusk ? NIGHT_T : 1
  const from = start > tod ? .7 : Math.max(.7, start)
  if (tod <= from || tod >= end) return null
  const span = end - from, t = (tod - from) / span
  // A full night sweeps nine hours of sky, as in the intro. Grow the exposure behind each star,
  // then let the tail catch up as the motion eases to a stop.
  const sweep = span / .3 * 9 * Math.PI / 12
  const progress = t * t * (3 - 2 * t)
  return { angle: sweep * (progress - (dusk ? 1 : 0)), trail: sweep * Math.min(progress, 2 * (1 - progress), .5) }
}

// The season, likewise: the leaf/snowflake button goes summer, winter, or the cycle (the default), where summer and winter
// take turns, SEASON_DAYS days (of CYCLE s) each. The cycle's clock (t, seconds) runs in world/index.js whatever the
// time-of-day mode, and stands still once everything has become paperclips.
export const SEASONS = ['summer', 'winter', 'cycle']
export const SEASON_DAYS = 2
export const nextSeason = mode => SEASONS[(SEASONS.indexOf(mode) + 1) % SEASONS.length]
// is it winter in mode, t seconds into the cycle (summer first)?
export const winterAt = (mode, t = 0) => mode === 'winter' || (mode === 'cycle' && Math.floor(t / (SEASON_DAYS * CYCLE)) % 2 === 1)
