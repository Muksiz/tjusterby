import { describe, test, expect } from 'bun:test'
import { MORNING_T, DAY_T, EVENING_T, NIGHT_T, CYCLE, TIME_MODES, nextMode, targetOf, stepTod, starLapse, SEASONS, SEASON_DAYS, nextSeason, seasonAt, winterAt } from '../src/world/daytime.js'

describe('time of day', () => {
  test('the button goes from morning through night, then back to the cycle', () => {
    expect(nextMode('morning')).toBe('day')
    expect(nextMode('day')).toBe('evening')
    expect(nextMode('evening')).toBe('night')
    expect(nextMode('night')).toBe('cycle')
    expect(nextMode('cycle')).toBe('morning')
    expect(TIME_MODES.map(nextMode).sort()).toEqual([...TIME_MODES].sort())
  })

  for (const [mode, time] of [['morning', MORNING_T], ['evening', EVENING_T]]) {
    test(mode + ' holds after a switch, yields to a cruise and releases to automatic daylight', () => {
      expect(targetOf(mode)).toBe(time)
      expect(targetOf(mode, true)).toBe(NIGHT_T)
      expect(stepTod(DAY_T, mode, .016, { reduce: true }).tod).toBe(time)
      let t = NIGHT_T
      for (let i = 0; i < 300; i++) t = stepTod(t, mode, .02, { manual: true }).tod
      expect(t).toBe(time)
      expect(stepTod(t, mode, 120).tod).toBe(time)
      expect(stepTod(t, 'cycle', .1).tod).toBeGreaterThan(t)
    })
  }

  test('day and night ease forward to their time and stay there', () => {
    let tod = DAY_T
    for (let i = 0; i < 400; i++) tod = stepTod(tod, 'night', .05).tod
    expect(tod).toBe(NIGHT_T)
    // (forward through dawn, never back)
    let t = NIGHT_T, wrapped = false
    for (let i = 0; i < 400; i++) { const n = stepTod(t, 'day', .05).tod; if (n < t) wrapped = true; t = n }
    expect(t).toBe(DAY_T)
    expect(wrapped).toBe(true)
  })

  test('manual dusk and dawn sweep forward with trails only while dark', () => {
    for (const [start, mode] of [[DAY_T, 'night'], [NIGHT_T, 'day']]) {
      let tod = start, angle = -Infinity, frames = 0
      for (let i = 0; i < 240; i++) {
        tod = stepTod(tod, mode, 1 / 60, { manual: true }).tod
        const lapse = starLapse(start, tod, mode)
        if (!lapse) continue
        expect(tod).toBeGreaterThan(.7)
        expect(lapse.angle).toBeGreaterThan(angle)
        expect(lapse.trail).toBeGreaterThan(0)
        angle = lapse.angle
        frames++
      }
      expect(frames).toBeGreaterThan(60)
      expect(tod).toBe(targetOf(mode))
      expect(starLapse(start, tod, mode)).toBeNull()
    }
  })

  test('automatic cycling cancels trails and cruise or reduced motion bypasses the slowdown', () => {
    expect(starLapse(DAY_T, .78, 'cycle')).toBeNull()
    expect(starLapse(null, .78, 'night')).toBeNull()
    for (const options of [{ cruise: true }, { reduce: true }]) {
      expect(stepTod(.78, 'night', .05, { ...options, manual: true })).toEqual(stepTod(.78, 'night', .05, options))
    }
    expect(stepTod(.78, 'cycle', .05, { manual: true })).toEqual(stepTod(.78, 'cycle', .05))
  })

  for (const [season, day, night] of [['summer', 360, 240], ['autumn', 330, 270], ['winter', 300, 300], ['spring', 345, 255]]) {
    test(`automatic ${season} lasts ${day} seconds by day and ${night} by night`, () => {
      const advance = (tod, dt) => stepTod(tod, 'cycle', dt, { winter: winterAt(season), autumn: season === 'autumn', spring: season === 'spring' }).tod
      expect(advance(0, day)).toBeCloseTo(.7)
      expect(advance(.7, night)).toBeCloseTo(0)
      expect(advance(0, day + night / 2)).toBeCloseTo(NIGHT_T)
      expect(advance(NIGHT_T, night / 2 + day / 2)).toBeCloseTo(.35)
      let tod = DAY_T
      for (let i = 0; i < 6000; i++) tod = advance(tod, .1)
      expect(tod).toBeCloseTo(DAY_T, 7)
    })
  }

  test('changing season keeps the current sky phase and only changes automatic speed', () => {
    const summer = stepTod(0, 'cycle', 180).tod
    expect(stepTod(summer, 'cycle', 150, { winter: true }).tod).toBeCloseTo(.7)
    for (const mode of ['night', 'day']) {
      expect(stepTod(.78, mode, .05, { winter: true, manual: true })).toEqual(stepTod(.78, mode, .05, { manual: true }))
    }
  })

  test('a night cruise holds it at night whatever the mode', () => {
    expect(targetOf('cycle', true)).toBe(NIGHT_T)
    expect(targetOf('day', true)).toBe(NIGHT_T)
    expect(targetOf('cycle')).toBeNull()
    let tod = .5
    for (let i = 0; i < 400; i++) tod = stepTod(tod, 'cycle', .05, { cruise: true }).tod
    expect(tod).toBe(NIGHT_T)
  })

  test('with reduced motion a switch is at once', () => {
    expect(stepTod(DAY_T, 'night', .016, { reduce: true }).tod).toBe(NIGHT_T)
  })
})

describe('seasons', () => {
  test('the button goes summer, autumn, winter, spring, cycle and round again', () => {
    expect(nextSeason('summer')).toBe('autumn')
    expect(nextSeason('autumn')).toBe('winter')
    expect(nextSeason('winter')).toBe('spring')
    expect(nextSeason('spring')).toBe('cycle')
    expect(nextSeason('cycle')).toBe('summer')
  })

  test('manual seasons hold; the cycle takes turns, SEASON_DAYS days each, summer first', () => {
    const SEASON = SEASON_DAYS * CYCLE
    expect(winterAt('summer', 5 * SEASON)).toBe(false)
    expect(winterAt('winter', 0)).toBe(true)
    expect(winterAt('cycle', 0)).toBe(false)
    expect(winterAt('cycle', SEASON - 1)).toBe(false)
    expect(seasonAt('autumn', 3 * SEASON)).toBe('autumn')
    expect(seasonAt('cycle', SEASON)).toBe('autumn')
    expect(winterAt('cycle', SEASON + 1)).toBe(false)
    expect(winterAt('cycle', 2 * SEASON + 1)).toBe(true)
    expect(seasonAt('cycle', 3 * SEASON)).toBe('spring')
    expect(seasonAt('cycle', 4 * SEASON)).toBe('summer')
    expect(SEASONS).toEqual(['summer', 'autumn', 'winter', 'spring', 'cycle'])
  })
})
