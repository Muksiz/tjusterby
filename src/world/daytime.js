// The time of day (no three.js: world/index.js draws it). tod runs 0..1 round the clock: .34 is midday, .85 midnight,
// the sun is up until .7. Fixed times ease forward around the clock. A night cruise in Kreppelby
// holds it at night whatever the mode, then it returns to the mode (not in the story's game, whose hour is climate.js's).
export const MORNING_T = .032, DAY_T = .34, EVENING_T = .687, NIGHT_T = .85
export const CYCLE = 20 * 60
const DAYLIGHT_MINUTES = { spring: 12, summer: 15, autumn: 10, winter: 7 }
const DUSK = .7
export const EASE = .28
export const TIME_MODES = ['morning', 'day', 'evening', 'night', 'cycle']
// where the clock is headed in mode (null: on round, the cycle)
export const targetOf = (mode, cruise = false) => cruise || mode === 'night' ? NIGHT_T : mode === 'morning' ? MORNING_T :
  mode === 'day' ? DAY_T : mode === 'evening' ? EVENING_T : null
// one step of the clock: { tod, to } (to: where it is easing to, or null while it runs round)
export function stepTod(tod, mode, dt, { cruise = false, reduce = false, manual = false, season = 'summer' } = {}) {
  const to = targetOf(mode, cruise)
  if (to == null) {
    // Keep the sky phase continuous when seasons change. Step in seconds so a frame crossing
    // dusk or dawn spends its remaining time at the new rate.
    const day = DAYLIGHT_MINUTES[season] * 60, night = CYCLE - day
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

// How much brighter than by day everything is shown (times the renderer's exposure): the eye gets used to the night. The same
// lift on the map and in every first-person place, so this is where all nights are made lighter or darker. night: 0..1
export const NIGHT_LIFT = .2
export const nightExposure = night => 1 + NIGHT_LIFT * night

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

// Automatic seasons run independently of the time of day.
const YEAR = ['summer', 'autumn', 'winter', 'spring']
export const SEASONS = [...YEAR, 'cycle']
export const SEASON_DAYS = 2
export const seasonAt = (mode, t = 0) => mode === 'cycle' ? YEAR[Math.floor(t / (SEASON_DAYS * CYCLE)) % YEAR.length] : mode
