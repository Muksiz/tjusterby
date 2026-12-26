import { describe, test, expect } from 'bun:test'
import { LEVELS, PINNED, climateOf } from '../src/climate.js'
import { DAY_T, MORNING_T, NIGHT_T, SEASONS, TIME_MODES } from '../src/world/daytime.js'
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
  test('every word in it is one the world knows', () => {
    for (const c of [PINNED, ...Object.values(LEVELS)]) {
      if (c.time) expect(TIME_MODES).toContain(c.time)
      if (c.season) expect(SEASONS).toContain(c.season)
      if (c.weather) expect(WEATHER_MODES).toContain(c.weather)
    }
    for (const id of ['home', 'ute', ...Object.keys(LEVELS)]) expect(climateOf(id).tod).toBeNumber()
  })
})
