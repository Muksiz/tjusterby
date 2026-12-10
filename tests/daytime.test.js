import { describe, test, expect } from 'bun:test'
import { DAY_T, NIGHT_T, CYCLE, TIME_MODES, nextMode, targetOf, stepTod, SEASONS, SEASON_DAYS, nextSeason, winterAt } from '../src/world/daytime.js'

describe('time of day', () => {
  test('the button goes day, night, cycle and round again', () => {
    expect(nextMode('day')).toBe('night')
    expect(nextMode('night')).toBe('cycle')
    expect(nextMode('cycle')).toBe('day')
    expect(TIME_MODES.map(nextMode).sort()).toEqual([...TIME_MODES].sort())
  })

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

  test('the cycle runs round once in CYCLE seconds', () => {
    let tod = DAY_T, night = 0
    const dt = .5
    for (let k = 0; k < CYCLE / dt; k++) { tod = stepTod(tod, 'cycle', dt).tod; if (tod > .7) night++ }
    expect(tod).toBeCloseTo(DAY_T, 5)
    // (the sun is down for about 30 % of it)
    expect(night * dt / CYCLE).toBeGreaterThan(.25)
    expect(night * dt / CYCLE).toBeLessThan(.35)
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
  test('the button goes summer, winter, cycle and round again', () => {
    expect(nextSeason('summer')).toBe('winter')
    expect(nextSeason('winter')).toBe('cycle')
    expect(nextSeason('cycle')).toBe('summer')
  })

  test('summer and winter hold; the cycle takes turns, SEASON_DAYS days each, summer first', () => {
    const SEASON = SEASON_DAYS * CYCLE
    expect(winterAt('summer', 5 * SEASON)).toBe(false)
    expect(winterAt('winter', 0)).toBe(true)
    expect(winterAt('cycle', 0)).toBe(false)
    expect(winterAt('cycle', SEASON - 1)).toBe(false)
    expect(winterAt('cycle', SEASON + 1)).toBe(true)
    expect(winterAt('cycle', 2 * SEASON + 1)).toBe(false)
    expect(SEASONS).toEqual(['summer', 'winter', 'cycle'])
  })
})
