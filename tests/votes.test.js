// The council's votes (src/tycoon/votes.js): the odds, what raises them, what a vote costs and does, and Borgåbladet
import { describe, expect, test } from 'bun:test'
import { PROJECTS, benkkuStep, buy, canProject, fresh, project, restore, tick } from '../src/tycoon/game.js'
import { ALL_OFF, COUNCIL, JAIL, KEEP, LOT, MOST, PERMIT_REST, advertise, bribe, canMove, chance, chances, dine, favour, majority, motion, needsVote, odds, order, priceOf, vote, voteCost } from '../src/tycoon/votes.js'

const rich = (more = {}) => Object.assign(fresh(), { naste: true, money: 1e12, earned: 1e12 }, more)
// where the bus permit waits for the council
const bus = () => { const S = rich(); S.done.p_lastbil = S.done.p_schakt = true; S.own.lastbil = 3; S.own.grav = 1; return S }
const googol = () => { const S = rich({ route: 'googol' }); S.done.p_googol = S.done.p_buss = true; return S }
// (the five votes, then whether Borgåbladet finds out)
const draws = (...v) => () => v.shift()
const YES = 0, NO = .999
const pass = (S, id) => vote(S, id, draws(YES, YES, YES, NO, NO, NO)), fall = (S, id) => vote(S, id, draws(YES, YES, NO, NO, NO, NO))

describe('the odds', () => {
  test('a majority is three of five, and counts what has been said already', () => {
    expect(majority([1, 1, 1, 0, 0])).toBe(1); expect(majority([1, 1, 0, 0, 0])).toBe(0); expect(majority([.5, .5, .5, .5, .5])).toBeCloseTo(.5)
    expect(majority([.3], 2)).toBeCloseTo(.3); expect(majority([.3], 1)).toBe(0); expect(majority([], 3)).toBe(1)
  })
  test('what is shown is how often it goes through', () => {
    let seed = 9; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
    const S = bus(); bribe(S, 'p_buss', 0); bribe(S, 'p_buss', 1)
    const shown = odds(S, 'p_buss'), n = 4000; let yes = 0
    for (let k = 0; k < n; k++) if (vote(structuredClone(S), 'p_buss', rnd).passed) yes++
    expect(yes / n).toBeCloseTo(shown, 1)
  })
  test('they are low with nothing given, and high, but never sure, with a lot', () => {
    const S = bus(); expect(odds(S, 'p_buss')).toBeLessThan(.3)
    for (let k = 0; k < 30; k++) for (let i = 0; i < 4; i++) bribe(S, 'p_buss', i)
    expect(odds(S, 'p_buss')).toBeGreaterThan(.9); expect(Math.max(...chances(S, 'p_buss'))).toBeLessThanOrEqual(MOST)
  })
  test('an envelope helps with the one who gets it only, each less than the last and dearer, and Greta takes none', () => {
    const S = bus(), at = i => chance(S, 'p_buss', i), before = chances(S, 'p_buss'), paid = []
    const gains = [0, 1, 2].map(() => { const c = at(1), m = S.money; expect(bribe(S, 'p_buss', 1)).toBe(true); paid.push(m - S.money); return at(1) - c })
    expect(gains[0]).toBeGreaterThan(gains[1]); expect(gains[1]).toBeGreaterThan(gains[2]); expect(paid[2]).toBeGreaterThan(paid[0])
    for (const i of [0, 2, 3, 4]) expect(at(i)).toBe(before[i])
    expect(bribe(S, 'p_buss', 4)).toBe(false); S.money = 0; expect(bribe(S, 'p_buss', 0)).toBe(false)
  })
  test('a dinner helps with all five, Pirjo the most, and is held once for each motion', () => {
    const S = bus(), before = chances(S, 'p_buss'); expect(dine(S, 'p_buss')).toBe(true); expect(dine(S, 'p_buss')).toBe(false)
    const more = chances(S, 'p_buss').map((c, i) => c - before[i])
    for (const m of more) expect(m).toBeGreaterThan(0)
    expect(more.indexOf(Math.max(...more))).toBe(1)
  })
  test('the order they vote in is by how sure they are, the closest last', () => expect(order([.9, .5, .1, .7, .45])).toEqual([0, 2, 3, 4, 1]))
})

describe('a vote', () => {
  test('a big project waits for it, and for nothing else once it is through', () => {
    const S = bus(), p = PROJECTS.find(p => p.id === 'p_buss')
    expect(project(S, p.id)).toBe(false); expect(pass(S, p.id)).toMatchObject({ passed: true, yes: 3, all: false })
    expect(canMove(S, p.id)).toBe(false); expect(vote(S, p.id)).toBe(null)
    const had = S.money; expect(project(S, p.id)).toBe(true); expect(had - S.money).toBe(p.m)
  })
  test('can be held before there is money for the project', () => {
    const S = bus(); S.money = 0; expect(pass(S, 'p_buss').passed).toBe(true)
    const p = PROJECTS.find(p => p.id === 'p_buss'); expect(canProject(S, p)).toBe(false); S.money = p.m; expect(canProject(S, p)).toBe(true)
  })
  test('is free the first time; a revote costs, more each time, and the odds are never worse for it', () => {
    const S = bus(), id = 'p_buss', before = odds(S, id); expect(voteCost(S, id)).toBe(0)
    const had = S.money; expect(fall(S, id)).toMatchObject({ passed: false, yes: 2 }); expect(S.money).toBe(had)
    expect(needsVote(S, id)).toBe(true); const first = voteCost(S, id); expect(first).toBeGreaterThan(0); expect(odds(S, id)).toBeGreaterThan(before)
    fall(S, id); expect(had - S.money).toBe(first); expect(voteCost(S, id)).toBeGreaterThan(first)
    S.money = 0; expect(vote(S, id)).toBe(null)
  })
  test('what has been given stays through a no, and is half forgotten after a yes', () => {
    const S = bus(); bribe(S, 'p_buss', 0); fall(S, 'p_buss'); expect(S.inf[0]).toBe(1); pass(S, 'p_buss'); expect(S.inf[0]).toBe(KEEP)
  })
  test('all five make it cheaper', () => {
    const S = bus(), p = PROJECTS.find(p => p.id === 'p_buss'); expect(vote(S, p.id, draws(YES, YES, YES, YES, YES, NO)).all).toBe(true)
    expect(priceOf(S, p)).toBe(p.m * (1 - ALL_OFF)); const had = S.money; project(S, p.id); expect(had - S.money).toBe(p.m * (1 - ALL_OFF))
  })
  test('a save in the middle of it all is the same after a load', () => {
    const S = bus(); bribe(S, 'p_buss', 3); fall(S, 'p_buss')
    const T = restore(fresh(), JSON.parse(JSON.stringify(S)))
    expect(chances(T, 'p_buss')).toEqual(chances(S, 'p_buss')); expect(voteCost(T, 'p_buss')).toBe(voteCost(S, 'p_buss'))
  })
})

test('data centres are built a permit at a time, and the council rests between two permits', () => {
  const S = googol(); expect(buy(S, 'dc')).toBe(false); pass(S, 'dc')
  for (let n = 0; n < LOT; n++) expect(buy(S, 'dc')).toBe(true)
  expect(buy(S, 'dc')).toBe(false); expect(canMove(S, 'dc')).toBe(false)
  for (let t = 0; t < PERMIT_REST; t++) tick(S, 1)
  expect(canMove(S, 'dc')).toBe(true)
})

describe('Borgåbladet', () => {
  const leak = S => vote(S, 'p_buss', draws(NO, NO, NO, NO, NO, 0))
  test('finds out only when something has been given since the last vote, and then it is all forgotten', () => {
    const S = bus(); expect(leak(S).leaked).toBe(false)
    bribe(S, 'p_buss', 0); expect(S.heat).toBeGreaterThan(0); expect(leak(S).leaked).toBe(true)
    expect(S).toMatchObject({ exposed: 1, heat: 0, jailed: false }); expect(Math.max(...S.inf)).toBe(0)
    expect(leak(S).leaked).toBe(false)
  })
  test('the last exposé ends in prison, unless an ad has made the editor forget one', () => {
    for (const ad of [false, true]) {
      const S = bus(); S.exposed = JAIL - 1; if (ad) { expect(advertise(S)).toBe(true); expect(advertise(S)).toBe(false) }
      bribe(S, 'p_buss', 0); expect(leak(S).jailed).toBe(!ad); expect(S.jailed).toBe(!ad)
    }
  })
})

test('a favour goes to those who take envelopes, and never below nothing', () => {
  const S = fresh(); favour(S, 2); expect(S.inf).toEqual(COUNCIL.map(c => c.kuvert ? 2 : 0)); favour(S, -Infinity); expect(Math.max(...S.inf)).toBe(0)
})

test("Benkku's statue needs a vote, and always brings its price back", () => {
  const p = PROJECTS.find(p => p.id === 'p_benkku')
  for (const r of [0, .5, .999]) {
    const S = rich(), rnd = Math.random; expect(project(S, p.id)).toBe(false); pass(S, p.id); expect(project(S, p.id)).toBe(true)
    let paid = 0
    try { Math.random = () => r; while (!S.benkkuDown) paid += benkkuStep(S, .1).paid || 0 } finally { Math.random = rnd }
    expect(paid).toBeGreaterThanOrEqual(p.m)
  }
  expect(motion(rich(), p.id).lost).toBe(0)
})
