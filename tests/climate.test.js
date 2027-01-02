import { describe, test, expect } from 'bun:test'
import { HOLDS, LEVELS, PINNED, RUNNING, climateOf, freshClock, heldOf, readClock, stepClock, worldClimate } from '../src/climate.js'
import { CYCLE, DAY_T, MORNING_T, NIGHT_T, SEASONS, SEASON_DAYS, TIME_MODES } from '../src/world/daytime.js'
import { daylight } from '../src/world/sky.js'
import { createNightEvents } from '../src/world/nightevents.js'
import { rng } from '../src/world/geo.js'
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
  test('developer mode holds the hour, the season and the weather at home and on the map, each by itself, and lets them go again', () => {
    const none = heldOf(null), snow = heldOf({ hold: { season: 'winter', weather: 'snow' } })
    for (const id of ['home', 'ute', ...Object.keys(LEVELS)]) for (const clock of [null, freshClock()]) expect(climateOf(id, null, clock, none)).toEqual(climateOf(id, null, clock))
    expect(climateOf('home', null, null, snow)).toEqual({ ...climateOf('home'), season: 'winter', weather: 'snow' })
    expect(climateOf('emsalo', null, null, snow)).toEqual(climateOf('emsalo'))
    // (the hour held stands still while the year goes on, and the other way about)
    const night = freshClock(), winter = freshClock()
    stepClock(night, 60, heldOf({ hold: { time: 'night' } })); expect(night).toEqual({ tod: NIGHT_T, year: 60 })
    stepClock(winter, 60, snow); expect(winter.year).toBe(0); expect(winter.tod).toBeGreaterThan(MORNING_T)
    expect(worldClimate(null, none)).toEqual({ ...PINNED }); expect(worldClimate(winter, snow)).toEqual({ time: 'cycle', season: 'winter', weather: 'snow', clock: winter })
    expect(worldClimate(freshClock(), heldOf({ hold: { time: 'evening' } })).clock.tod).toBe(climateOf('ute', null, null, heldOf({ hold: { time: 'evening' } })).tod)
    // (an unknown word, or one of another row's, holds nothing)
    expect(heldOf({ hold: { time: 'winter', season: '', weather: 7 } })).toEqual(none)
  })
  test('every word in it is one the world knows', () => {
    for (const [k, all] of [['time', TIME_MODES], ['season', SEASONS], ['weather', WEATHER_MODES]]) for (const w of HOLDS[k]) expect(all).toContain(w)
    for (const c of [PINNED, RUNNING, ...Object.values(LEVELS)]) {
      if (c.time) expect(TIME_MODES).toContain(c.time)
      if (c.season) expect(SEASONS).toContain(c.season)
      if (c.weather) expect(WEATHER_MODES).toContain(c.weather)
    }
    for (const id of ['home', 'ute', ...Object.keys(LEVELS)]) expect(climateOf(id).tod).toBeNumber()
  })
  test('the weather goes on through the door: the same showers, mist, thunder and snow as on the side one came from', () => {
    // (one sky that never changes hands, and one handed on every five minutes, through a save, to a weather that has run on its own)
    for (const season of ['summer', 'autumn', 'winter', 'spring']) {
      const one = createWeather(rng(7)), roll = rng(7), clock = freshClock()
      let other = createWeather(roll), rained = 0
      for (let i = 0; i < 6000; i++) {
        stepClock(clock, .5)
        one.update(.5, clock.tod, season); other.update(.5, clock.tod, season)
        for (const k of ['rain', 'cloud', 'wet', 'mist', 'flash', 'snow', 'time']) expect(other[k], k).toBe(one[k])
        rained = Math.max(rained, one.rain)
        if (i % 600) continue
        other.keep(clock.front = {})
        const kept = readClock(JSON.parse(JSON.stringify(clock)))
        const next = createWeather(roll); next.restore(kept.front); other = next
      }
      expect(rained > .9).toBe(season !== 'winter')
    }
  })
  test('so does a rare night, and a broken save has neither', () => {
    const a = createNightEvents(() => 0), b = createNightEvents(() => .999)
    for (let i = 0; i < 100; i++) a(.1, 1)
    const { rare } = readClock(JSON.parse(JSON.stringify({ ...freshClock(), rare: a.keep() })))
    b.restore(rare); expect(b(.1, 1)).toEqual({ blood: 1, aurora: 0, meteors: 0 })
    for (const front of [7, {}, { time: 1, t: null, duration: 3 }, { time: 1, t: 1, duration: -3 }]) expect(readClock({ tod: .2, year: 3, front })).toEqual({ tod: .2, year: 3 })
    expect(readClock({ tod: .2, year: 3, rare: { tonight: 'x', since: -1 } }).rare).toEqual({ tonight: null, since: null, was: false })
    expect(readClock({ tod: 2, year: 3 })).toBeNull()
  })
})
