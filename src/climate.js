// What time of day, season and weather it is in the whole game: the player's house, the map with Tycoon on it, and the levels.
// The player cannot change them. At first it is one summer day everywhere (PINNED), but for what the story does to it. From
// the morning after the first mission, when Tycoon starts, all three go round by themselves (RUNNING), at home and out on the
// map, on one clock the story keeps. No DOM, no three.js (tests/climate.test.js).
import { EVENING_T, MORNING_T, seasonAt, stepTod, targetOf } from './world/daytime.js'

// time: one of daytime.js TIME_MODES; season: one of its SEASONS; weather: one of weather.js WEATHER_MODES
export const PINNED = Object.freeze({ time: 'day', season: 'summer', weather: 'partly' })
export const RUNNING = Object.freeze({ time: 'cycle', season: 'cycle', weather: 'auto' })

// The clock that runs once Tycoon has started (the story's S.clock): the hour, and the seconds the year has run. It goes on
// while the player is at home (story/main.js) or out on the map (world/index.js, which takes it over there and hands it back)
export const freshClock = () => ({ tod: MORNING_T, year: 0 })
// the morning after, on a clock that may not have begun: the year goes on
export const morningAfter = clock => ({ ...clock ?? freshClock(), tod: MORNING_T })
export const readClock = k => k && k.tod >= 0 && k.tod < 1 && k.year >= 0 && Number.isFinite(k.year) ? { tod: k.tod, year: k.year } : null
export const seasonOf = clock => seasonAt(RUNNING.season, clock.year)
export function stepClock(clock, dt) {
  clock.tod = stepTod(clock.tod, RUNNING.time, dt, { season: seasonOf(clock) }).tod
  clock.year += dt
}

// What a level has of its own instead (tod: an hour between the named ones). Emsalö's wood and yard are modelled with
// their autumn leaves, and its light is baked for the last of the sun
export const LEVELS = Object.freeze({
  raffinaderi: { time: 'night' },
  datacenter: { time: 'night' },
  simmaren: { time: 'morning' },
  emsalo: { tod: EVENING_T - .035, season: 'autumn' },
})

// The climate in a place (its id in story/places.js; 'home' and 'ute', the map, have none of their own): { tod, season, weather }.
// set: the hour the story has it be (its S.tod), or null: at home, out on the map and in the refinery, which one comes back to
// by day (story/state.js hourOf, byDay). The other levels have their own hour whatever it is.
// clock: the running one, or null: it goes before all else at home and on the map
const HEEDS = ['home', 'ute', 'raffinaderi']
const RUNS = ['home', 'ute']
export function climateOf(id, set = null, clock = null) {
  if (clock && RUNS.includes(id)) return { tod: clock.tod, season: seasonOf(clock), weather: RUNNING.weather }
  const { time, season, weather, tod = targetOf(time) } = { ...PINNED, ...LEVELS[id] }
  return { tod: HEEDS.includes(id) ? set ?? tod : tod, season, weather }
}
