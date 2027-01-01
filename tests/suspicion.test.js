// Prison and the ad (src/tycoon/game.js): a burst of envelopes can't jail the player at once, and the ad's help wears off
import { describe, expect, test } from 'bun:test'
import { fresh, tick, bribe, advertise, project, moodRate, benkkuStep, exposeDue, EXPOSE_GAP, SUSP_AD_TIME, SUSP_KUVERT, PROJECTS } from '../src/tycoon/game.js'

const rich = () => Object.assign(fresh(), { naste: true, money: 1e12, earned: 1e12 })
// envelopes until the paper has its story
const burst = S => { for (let i = 0; i < 40 && S.susp < 100; i++) bribe(S) }
const wait = (S, t) => { for (let i = 0; i < t * 10; i++) tick(S, .1) }

describe('prison', () => {
  test('the second exposé waits EXPOSE_GAP seconds after the first, then jails', () => {
    const S = rich()
    burst(S); expect(exposeDue(S)).toBe(true)
    burst(S); expect(exposeDue(S)).toBe(false)
    expect(S.jailed).toBe(false)
    wait(S, EXPOSE_GAP - 1); burst(S); expect(exposeDue(S)).toBe(false)
    wait(S, 1.1); burst(S); expect(exposeDue(S)).toBe(true)
    expect(S.jailed).toBe(true)
  })
  test('a player who stops during the wait is not jailed when it ends', () => {
    const S = rich()
    burst(S); exposeDue(S); burst(S)
    wait(S, EXPOSE_GAP + 1)
    expect(exposeDue(S)).toBe(false)
  })
})

describe('the ad', () => {
  const gain = S => { const s = S.susp; bribe(S); return S.susp - s }
  test('halves what an envelope adds for SUSP_AD_TIME seconds, then no longer, and is sold once', () => {
    const S = rich()
    S.susp = 50; expect(advertise(S)).toBe(true)
    expect(gain(S)).toBeCloseTo(SUSP_KUVERT / 2)
    wait(S, SUSP_AD_TIME + 1)
    expect(gain(S)).toBeCloseTo(SUSP_KUVERT)
    S.susp = 50; expect(advertise(S)).toBe(false)
  })
})

test('the council still sours by itself with free train passes, only slower', () => {
  const S = fresh(), before = moodRate(S)
  S.done.p_arskort = true
  expect(moodRate(S)).toBeLessThan(0)
  expect(moodRate(S)).toBeGreaterThan(before)
})

test("Benkku's statue needs influence, and always brings its price back", () => {
  const S = rich(), p = PROJECTS.find(p => p.id === 'p_benkku')
  expect(project(S, p.id)).toBe(false)
  for (const r of [0, .5, .999]) {
    const S = rich(), rnd = Math.random
    S.infl = 100; expect(project(S, p.id)).toBe(true)
    expect(S.infl).toBeLessThan(100)
    let paid = 0
    try { Math.random = () => r; while (!S.benkkuDown) paid += benkkuStep(S, .1).paid || 0 } finally { Math.random = rnd }
    expect(paid).toBeGreaterThanOrEqual(p.m)
  }
})
