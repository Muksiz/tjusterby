// What time of day, season and weather it is in the whole game: the player's house, the map with Tycoon on it, and the levels.
// The player cannot change them (HOLDS: whoever tests the game can). All three go round by themselves (RUNNING), at home and out
// on the map, on one clock the story keeps, from the start of the game. Where there is no clock it is a summer day (PINNED).
// No DOM, no three.js (tests/climate.test.js).
import { EVENING_T, MORNING_T, seasonAt, stepTod, targetOf } from './world/daytime.js'
import { readNight } from './world/nightevents.js'
import { readFront } from './world/weather.js'

// time: one of daytime.js TIME_MODES; season: one of its SEASONS; weather: one of weather.js WEATHER_MODES
export const PINNED = Object.freeze({ time: 'day', season: 'summer', weather: 'partly' })
export const RUNNING = Object.freeze({ time: 'cycle', season: 'cycle', weather: 'auto' })

// The clock (the story's S.clock): the hour, and the seconds the year has run. It goes on
// while the player is at home (story/main.js) or out on the map (world/index.js, which takes it over there and hands it back).
// With it goes what the sky has come to, once there is any: front, the weather's forecast (weather.js), and rare, the rare
// night (nightevents.js), so that it is the same weather on both sides of the door
export const freshClock = () => ({ tod: MORNING_T, year: 0 })
// the morning after, on a clock that may not have begun: the year goes on
export const morningAfter = clock => ({ ...clock ?? freshClock(), tod: MORNING_T })
export function readClock(k) {
  if (!(k && k.tod >= 0 && k.tod < 1 && k.year >= 0 && Number.isFinite(k.year))) return null
  const front = readFront(k.front), rare = readNight(k.rare)
  return { tod: k.tod, year: k.year, ...front && { front }, ...rare && { rare } }
}
export const seasonOf = clock => seasonAt(RUNNING.season, clock.year)
export function stepClock(clock, dt, held = FREE) {
  clock.tod = held.time ? targetOf(held.time) : stepTod(clock.tod, RUNNING.time, dt, { season: held.season ?? seasonOf(clock) }).tod
  if (!held.season) clock.year += dt
}

// What developer mode's menu can hold still, at home and out on the map (story/devtools.js CLIMATE_ROWS; kept in the settings as
// prefs.hold): the game goes on by itself, from there, in what isn't held
export const HOLDS = Object.freeze({
  time: ['morning', 'day', 'evening', 'night'],
  season: ['summer', 'autumn', 'winter', 'spring'],
  weather: ['clear', 'partly', 'overcast', 'mist', 'rain', 'storm', 'snow'],
})
const FREE = Object.freeze({ time: null, season: null, weather: null })
// what is held by those settings (null, as outside developer mode: nothing), each a word of HOLDS or null
export const heldOf = prefs => Object.fromEntries(Object.entries(HOLDS).map(([k, words]) => [k, words.includes(prefs?.hold?.[k]) ? prefs.hold[k] : null]))
// how the map's world (world/index.js) starts, and what it goes on by: the running clock or null, and what is held
export function worldClimate(clock, held = FREE) {
  const own = clock ? RUNNING : PINNED, out = Object.fromEntries(Object.keys(own).map(k => [k, held[k] ?? own[k]]))
  return clock ? { ...out, clock: { ...clock, tod: held.time ? targetOf(held.time) : clock.tod } } : out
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
// clock: the running one, or null: it goes before all else at home and on the map; held: what is held there (heldOf), or null
const HEEDS = ['home', 'ute', 'raffinaderi']
const RUNS = ['home', 'ute']
export function climateOf(id, set = null, clock = null, held = null) {
  if (held && RUNS.includes(id)) {
    const own = climateOf(id, set, clock)
    return { tod: held.time ? targetOf(held.time) : own.tod, season: held.season ?? own.season, weather: held.weather ?? own.weather }
  }
  if (clock && RUNS.includes(id)) return { tod: clock.tod, season: seasonOf(clock), weather: RUNNING.weather }
  const { time, season, weather, tod = targetOf(time) } = { ...PINNED, ...LEVELS[id] }
  return { tod: HEEDS.includes(id) ? set ?? tod : tod, season, weather }
}
