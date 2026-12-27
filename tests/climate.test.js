import { describe, test, expect } from 'bun:test'
import { LEVELS, PINNED, RUNNING, climateOf, freshClock, stepClock } from '../src/climate.js'
import { CYCLE, DAY_T, MORNING_T, NIGHT_T, SEASONS, SEASON_DAYS, TIME_MODES } from '../src/world/daytime.js'
import { daylight } from '../src/world/sky.js'
import { WEATHER_MODES, createWeather } from '../src/world/weather.js'

describe('the climate', () => {
  test('a dry summer day at home and out on the map', () => {
    for (const id of ['home', 'ute']) expect(climateOf(id)).toEqual({ tod: DAY_T, season: 'summer', weather: PINNED.weather })
    expect(daylight(climateOf('home').tod).night).toBe(0)
    const w = createWeather(() => .5); w.setMode(PINNED.weather)
    for (let i = 0; i < 7200; i++) { w.update(.5, DAY_T, PINNED.season); expect([w.rain, w.wet, w.mist, w.flash, w.snow]).toEqual([0, 0, 0, 0, 0]) }
  })
  test('levels keep their own hour', () => {
    expect(climateOf('raffinaderi').tod).toBe(NIGHT_T); expect(climateOf('datacenter').tod).toBe(NIGHT_T); expect(climateOf('simmaren').tod).toBe(MORNING_T)
    expect(climateOf('raffinaderi').season).toBe('summer'); expect(climateOf('simmaren').season).toBe('summer')
  })
  test('the hour the story has it be is heard of at home, on the map and in the refinery, midnight or 0 alike', () => {
    expect(climateOf('ute', NIGHT_T).tod).toBe(NIGHT_T); expect(climateOf('ute', 0).tod).toBe(0)
    expect(climateOf('home', NIGHT_T).tod).toBe(NIGHT_T); expect(climateOf('raffinaderi', DAY_T).tod).toBe(DAY_T); expect(climateOf('simmaren', NIGHT_T).tod).toBe(MORNING_T)
  })
  test('once the clock runs, hour, season and weather go round at home and on the map, not in the levels', () => {
    const clock = freshClock(), seasons = [], hours = new Set()
    for (let t = 0; t < 4 * SEASON_DAYS * CYCLE; t += 5) {
      const c = climateOf('ute', NIGHT_T, clock)
      expect(climateOf('home', null, clock)).toEqual(c)
      if (seasons.at(-1) !== c.season) seasons.push(c.season)
      hours.add(Math.floor(c.tod * 10)); stepClock(clock, 5)
    }
    expect(seasons).toEqual(['summer', 'autumn', 'winter', 'spring']); expect(hours.size).toBe(10); expect(climateOf('ute', null, clock)).toMatchObject({ season: 'summer', weather: 'auto' })
    for (const id of Object.keys(LEVELS)) expect(climateOf(id, null, clock)).toEqual(climateOf(id))
  })
  test('every word in it is one the world knows', () => {
    for (const c of [PINNED, RUNNING, ...Object.values(LEVELS)]) {
      if (c.time) expect(TIME_MODES).toContain(c.time)
      if (c.season) expect(SEASONS).toContain(c.season)
      if (c.weather) expect(WEATHER_MODES).toContain(c.weather)
    }
    for (const id of ['home', 'ute', ...Object.keys(LEVELS)]) expect(climateOf(id).tod).toBeNumber()
  })
})
