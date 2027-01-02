// Headless tests for the rules in src/tycoon/game.js and the paper in src/tycoon/paper.js: run with `bun test`.
// An example to copy: import the module, set up a state with fresh(), act, and check the result.
import { describe, expect, test } from 'bun:test'
import { BUILD, PROJECTS, stopped, DONATION, fresh, donate, startMoney, tick, buy, buildCost, project, rate, income, IDLE, prize, restore, visibleProjects } from '../src/tycoon/game.js'
import { ITEMS, freshPaper, note, publish } from '../src/tycoon/paper.js'

test('only so many of a vehicle are ever sold: then it is gone from the shop, until one is lost', () => {
  for (const b of BUILD) {
    const S = Object.assign(fresh(), { money: 1e15, permits: 99 })
    if (b.route) S.route = b.route
    if (b.req) S.done[b.req] = true
    for (const k in b.need) S.own[k] = b.need[k]
    let n = 0; while (buy(S, b.id)) n++
    expect([b.id, n]).toEqual([b.id, b.max]); expect(stopped(S, b.id)).toBe(true)
    S.own[b.id]--; expect(stopped(S, b.id)).toBe(false)
  }
  // (and never fewer than the projects ask for)
  const most = id => BUILD.find(b => b.id === id).max
  for (const p of PROJECTS) { expect(p.dig ?? 0).toBeLessThanOrEqual(most('grav')); expect(p.haul ?? 0).toBeLessThanOrEqual(most('dumper')); for (const k in p.need) expect(p.need[k]).toBeLessThanOrEqual(most(k)) }
})

describe('game rules', () => {
  test('a new game starts with what one tractor costs, and nothing else', () => {
    const S = fresh()
    expect(S.money).toBe(buildCost(S, 'traktor'))
    expect(S.own.traktor).toBe(0)
  })

  test('a broken or an old save is made whole, and the game goes on', () => {
    const S = restore({ ...fresh(), paper: freshPaper() }, { money: null, inf: null, offer: { n: 2 }, own: { traktor: 3, dumper: null }, gravel: null, done: [], paper: { no: 4, since: { flags: ['flood'] } } })
    expect(S.own).toMatchObject({ traktor: 3, dumper: 0, sopbil: 0 }); expect(S).toMatchObject({ money: fresh().money, offer: { n: 2 }, done: {}, inf: fresh().inf, gravel: fresh().gravel })
    note(S.paper, 'buy', 'traktor'); note(S.paper, 'proj', 'p_press'); tick(S, 1)
    expect(S.paper.since).toMatchObject({ flags: ['flood'], buy: { traktor: 1 }, proj: ['p_press'] }); expect(S.money).toBeGreaterThan(fresh().money)
  })

  test('a game begins with money for one tractor, and the second can be had within half a minute', () => {
    const S = fresh(); expect(buy(S, 'traktor')).toBe(true); expect(buy(S, 'traktor')).toBe(false)
    let s = 0; while (!buy(S, 'traktor')) { tick(S, .1); s += .1 }
    expect(s).toBeLessThan(30)
    // (a save from when there was nothing at first, and only such a one)
    const old = restore(fresh(), { money: 0 }); startMoney(old); expect(buy(old, 'traktor')).toBe(true); startMoney(old); expect(buy(old, 'traktor')).toBe(false)
  })
  test('the donation is enough for the haulage yard and a tanker, and is given once, to an old save too', () => {
    const S = Object.assign(fresh(), { money: 0, earned: 1e3, naste: true }); expect(donate(S)).toBe(true); expect(donate(S)).toBe(false); expect(S.money).toBe(DONATION)
    expect(project(S, 'p_lastbil')).toBe(true); expect(buy(S, 'lastbil')).toBe(true)
    const old = restore(fresh(), { money: 7, clicks: 40, own: { traktor: 1 } }); donate(old); expect(old.money).toBe(7 + DONATION)
    expect(donate(restore(fresh(), JSON.parse(JSON.stringify(old))))).toBe(false)
  })
  test('none of it can be spent so that nothing ever earns, whatever is bought and in whatever order', () => {
    let seed = 5; const rnd = n => (seed = (seed * 16807) % 2147483647) % n
    for (let k = 0; k < 200; k++) {
      const S = fresh(); if (k % 2) { S.naste = true; donate(S) }
      for (let i = 0; i < 12; i++) [() => buy(S, BUILD[rnd(BUILD.length)].id), () => { const p = visibleProjects(S); if (p.length) project(S, p[rnd(p.length)].id) }][rnd(2)]()
      expect(rate(S) > 0 || S.money >= buildCost(S, 'traktor')).toBe(true)
    }
  })

  test('a tractor costs money, earns over time and makes the next one dearer', () => {
    const S = fresh()
    const first = buildCost(S, 'traktor')
    S.money = first
    expect(buy(S, 'traktor')).toBeTruthy()
    expect(S.own.traktor).toBe(1)
    expect(S.money).toBe(0)
    expect(buildCost(S, 'traktor')).toBeGreaterThan(first)
    tick(S, 10)
    expect(S.money).toBeGreaterThan(0)
  })

  test('a building cannot be bought without the money', () => {
    const S = Object.assign(fresh(), { money: 19 })
    expect(buy(S, 'traktor')).toBeFalsy()
    expect(S.own.traktor).toBe(0)
  })
})

describe('Borgåbladet', () => {
  test('an edition reports what was bought and resets the notes', () => {
    const S = fresh()
    const P = freshPaper()
    S.own.traktor = 2
    note(P, 'buy', 'traktor')
    note(P, 'buy', 'traktor')
    const ed = publish(S, P)
    expect(ed.no).toBe(1)
    expect(ed.head).toBeTruthy()
    expect(ed.letters.length).toBe(1)
    expect(P.since.buy).toEqual({})
    expect(P.list).toHaveLength(1)
  })

  test('a full edition keeps to three short news items, and the ad the player paid for is one of them', () => {
    const S = fresh(), P = freshPaper()
    for (const id of ['p_press', 'p_turbo', 'p_buss', 'p_diesel', 'p_hockey']) note(P, 'proj', id)
    note(P, 'annons'); note(P, 'kuvert'); note(P, 'dinner')
    const { head, items } = publish(S, P), heads = items.map(x => x.h)
    expect(items).toHaveLength(ITEMS)
    expect(heads).toContain('Helsidesannons'); expect(heads).not.toContain(head)
  })
  test('the number about Hammars sinking has a letter from under the water, and can be found again', () => {
    const S = fresh(), P = freshPaper()
    publish(S, P); note(P, 'flags', 'flood'); publish(S, P, true); publish(S, P)
    expect(P.list.map(ed => ed.flood)).toEqual([false, true, false]); expect(P.list[1].letters[0].s).toBe('Hammarsbo')
  })

  test('the same game gives the same paper', () => {
    const a = publish(fresh(), freshPaper()), b = publish(fresh(), freshPaper())
    expect(a).toEqual(b)
  })
})

describe('a business nobody looks after', () => {
  test('earns half after a few minutes and a tenth after half an hour, until the player is back; prices and prizes stay as they were', () => {
    const S = fresh(); S.own.buss = 10
    const full = rate(S), got = s => { const was = S.money; for (let i = 0; i < s; i++) tick(S, 1); return (S.money - was) / s }
    expect(got(IDLE[0][0])).toBeCloseTo(full, 5); expect(got(60)).toBeCloseTo(full * .5, 5)
    const price = [prize(S), prize(S, true)]
    for (let i = S.idle; i < 1800; i++) tick(S, 1)
    expect(income(S)).toBeCloseTo(full * .1, 5); expect(rate(S)).toBe(full); expect([prize(S), prize(S, true)]).toEqual(price)
    S.idle = 0; expect(income(S)).toBe(full)
  })
  test('the airport needs no more than twenty excavators', () => {
    expect(Math.max(...PROJECTS.map(p => p.dig ?? 0))).toBe(20); expect(BUILD.find(b => b.id === 'grav').max).toBe(20)
  })
})
