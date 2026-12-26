// What time of day, season and weather it is in the whole game: the player's house, the map with Tycoon on it, and the levels.
// The player cannot change them. For now it is one summer day everywhere (PINNED); this is the place for the story to
// change them from as it goes on. No DOM, no three.js (tests/climate.test.js).
import { EVENING_T, targetOf } from './world/daytime.js'

// time: one of daytime.js TIME_MODES; season: one of its SEASONS; weather: one of weather.js WEATHER_MODES
export const PINNED = Object.freeze({ time: 'day', season: 'summer', weather: 'partly' })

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
// by day (story/state.js hourOf, byDay). The other levels have their own hour whatever it is
const HEEDS = ['home', 'ute', 'raffinaderi']
export function climateOf(id, set = null) {
  const { time, season, weather, tod = targetOf(time) } = { ...PINNED, ...LEVELS[id] }
  return { tod: HEEDS.includes(id) ? set ?? tod : tod, season, weather }
}
