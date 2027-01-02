// What the Tycoon menu offers (src/tycoon/game.js visibleProjects, nextStep, unlocked): one step of the way at a time and a few
// other projects, the next opened by what has been bought, so nothing floods the menu and no save gets stuck
import { describe, expect, test } from 'bun:test'
import { BUILD, PROJECTS, SIDE_MAX, DESK_EVERY, FIRST_EARNED, fresh, restore, tick, buy, project, unlocked, visibleProjects, nextStep, canProject, nasteDue, unitRate } from '../src/tycoon/game.js'
import { play } from '../scripts/lib/simplayer.js'

const past = S => Object.assign(S, { naste: true })
const ids = S => visibleProjects(S).map(p => p.id)
const side = S => visibleProjects(S).filter(p => S.desk.includes(p.id)).map(p => p.id)
const rich = (S = past(fresh())) => Object.assign(S, { money: 1e12, earned: 1e12, passed: Object.fromEntries(PROJECTS.filter(p => p.vote).map(p => [p.id, 1])) })
const wait = (S, s) => { for (let t = 0; t < s; t++) tick(S, 1) }

describe('the way through the game', () => {
  test('each building opens by itself, by how many of the one before have been bought', () => {
    const S = rich(), open = () => BUILD.filter(b => unlocked(S, b.id)).map(b => b.id)
    expect(open()).toEqual(['traktor'])
    project(S, 'p_lastbil'); expect(open()).toEqual(['traktor', 'lastbil'])
    for (let n = 0; n < 3; n++) buy(S, 'lastbil')
    expect(project(S, 'p_verkstad')).toBe(false); expect(nextStep(S)).toEqual({ id: 'p_verkstad', after: null, need: ['lastbil', 4] })
    // (the lorry workshop comes between the tankers and the excavators, and makes the tankers earn more)
    buy(S, 'lastbil'); const before = unitRate(S, 'lastbil')
    expect(nextStep(S)).toEqual({ id: 'p_schakt', after: 'p_verkstad', need: null })
    expect(project(S, 'p_verkstad')).toBe(true); expect(unitRate(S, 'lastbil')).toBeGreaterThan(before)
    buy(S, 'lastbil'); buy(S, 'lastbil'); expect(project(S, 'p_schakt')).toBe(false)
    expect(nextStep(S)).toEqual({ id: 'p_schakt', after: null, need: ['lastbil', 7] })
    buy(S, 'lastbil'); expect(buy(S, 'grav')).toBe(false)
    expect(project(S, 'p_schakt')).toBe(true); expect(open()).toEqual(['traktor', 'lastbil', 'grav'])
    expect(ids(S)).not.toContain('p_buss')
    buy(S, 'grav'); expect(project(S, 'p_buss')).toBe(false); expect(nextStep(S)).toEqual({ id: 'p_buss', after: null, need: ['grav', 3] })
    buy(S, 'grav'); buy(S, 'grav'); expect(project(S, 'p_buss')).toBe(true)
    expect(open()).not.toContain('dumper')
    buy(S, 'buss'); buy(S, 'buss'); expect(open()).toContain('dumper')
    expect(nextStep(S)).toEqual({ id: 'fork', after: null, need: ['buss', 4] })
    buy(S, 'buss'); buy(S, 'buss')
    expect(ids(S)).toEqual(expect.arrayContaining(['p_ostbanan', 'p_googol'])); expect(nextStep(S)).toBe(null)
  })

  test('the locked row says what opens it: money first, then the step before, then how many', () => {
    const S = past(fresh())
    expect(nextStep(S)).toEqual({ id: 'p_lastbil', after: null, need: null })
    S.earned = FIRST_EARNED
    expect(ids(S)).toContain('p_lastbil'); expect(nextStep(S)).toEqual({ id: 'p_verkstad', after: 'p_lastbil', need: null })
    S.route = 'ostbanan'; S.own.tag = 13
    expect(ids(S)).toContain('p_station'); expect(ids(S)).not.toContain('p_godstag')
    expect(nextStep(S)).toMatchObject({ id: 'p_godstag', after: 'p_station' })
    S.done.p_station = true
    expect(ids(S)).toContain('p_godstag')
  })
})

describe('the first mission', () => {
  test('is asked for with four tractors and the press, and nothing new is sold until it is done', () => {
    const S = Object.assign(rich(fresh()), { kuvert: 9 })
    expect(nextStep(S)).toEqual({ id: 'naste', after: null, need: ['traktor', 4] }); wait(S, 300); expect(ids(S)).toEqual([])
    for (let n = 0; n < 4; n++) buy(S, 'traktor')
    wait(S, DESK_EVERY + 1); expect(ids(S)).toEqual(['p_press']); expect(nextStep(S)).toEqual({ id: 'naste', after: 'p_press', need: null }); expect(nasteDue(S)).toBe(false)
    project(S, 'p_press'); expect(nasteDue(S)).toBe(true); expect(nextStep(S)).toBe(null)
    for (let n = 0; n < 4; n++) expect(buy(S, 'traktor')).toBe(true)
    wait(S, 300); expect(ids(S)).toEqual([]); expect(project(S, 'p_lastbil')).toBe(false)
    S.naste = true; expect(nasteDue(S)).toBe(false); expect(ids(S)).toContain('p_lastbil'); wait(S, DESK_EVERY + 1); expect(ids(S)).toContain('p_turbo')
  })
  test('a save that was past it before there was one is not asked', () => {
    for (const kept of [{ done: { p_lastbil: true } }, { route: 'googol' }]) expect(nasteDue(restore(fresh(), { own: { traktor: 6 }, ...kept, done: { p_press: true, ...kept.done } }))).toBe(false)
  })
})

describe('the other projects', () => {
  const late = () => { const S = rich(); S.route = 'ostbanan'; for (const b of BUILD) S.own[b.id] = 8; S.done.p_buss = true; return S }

  test('come one by one, the cheapest first, and at most a few at once', () => {
    const S = late()
    tick(S, 1); expect(side(S).length).toBe(1)
    const first = side(S)[0]
    wait(S, DESK_EVERY + 1); expect(side(S).length).toBe(2)
    wait(S, DESK_EVERY * 5); expect(side(S).length).toBe(SIDE_MAX); expect(side(S)).toContain(first)
  })

  test('a bought one is replaced only after a while, and what waits cannot be bought', () => {
    const S = late(); wait(S, DESK_EVERY * 4)
    const [a, b] = side(S), waits = PROJECTS.find(p => !p.fork && !p.useless && !p.dig && !p.vote && !ids(S).includes(p.id) && p.when?.(S))
    expect(canProject(S, waits)).toBe(false); expect(project(S, waits.id)).toBe(false)
    wait(S, DESK_EVERY); S.money = 1e12
    expect(project(S, a)).toBe(true); tick(S, 1)
    S.money = 1e12; expect(project(S, b)).toBe(true); tick(S, 1)
    expect(side(S).length).toBe(1)
    wait(S, DESK_EVERY + 1); expect(side(S).length).toBe(2)
  })

  test('a gamble is only there when there is room for it', () => {
    const S = late(); S.kuvert = 9
    expect(ids(S)).toContain('p_ville')
    wait(S, DESK_EVERY * 3); expect(ids(S)).not.toContain('p_ville')
  })
})

describe('saves from before', () => {
  test('keep what they own, and can still get the machines the big projects need', () => {
    // (two tankers, which are sold no more by then, and no excavator)
    const S = restore(fresh(), { route: 'googol', own: { lastbil: 2, buss: 1, dc: 9 }, done: { p_lastbil: true, p_buss: true, p_googol: true } })
    delete S.desk; delete S.deskT
    const T = restore(fresh(), JSON.parse(JSON.stringify(S)))
    expect(unlocked(T, 'grav')).toBe(true); expect(unlocked(T, 'dumper')).toBe(true)
    const early = restore(fresh(), { own: { lastbil: 1, dumper: 1 }, done: { p_lastbil: true, p_buss: true } })
    expect(unlocked(early, 'dumper')).toBe(true)
  })
  test('that have Box Schakt already are not sent back for the lorry workshop', () => {
    const S = restore(fresh(), { own: { lastbil: 5, grav: 2 }, done: { p_lastbil: true, p_schakt: true } })
    expect(unlocked(S, 'grav')).toBe(true); expect(ids(S)).not.toContain('p_verkstad')
    expect(nextStep(S)).toEqual({ id: 'p_buss', after: null, need: ['grav', 3] })
  })
})

test('the whole game through, on both routes, the menu stays short and every step gets taken', () => {
  for (const route of ['ostbanan', 'googol']) {
    let most = 0
    const { S } = play({ route, each: S => { most = Math.max(most, visibleProjects(S).length) } })
    expect(most).toBeLessThanOrEqual(SIDE_MAX + 2)
    expect(nextStep(S)).toBe(null)
    expect(S.done[route === 'googol' ? 'p_val' : 'p_flyg']).toBe(true)
  }
}, 60000)
