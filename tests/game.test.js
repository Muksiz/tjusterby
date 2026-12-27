// Headless tests for the rules in src/tycoon/game.js and the paper in src/tycoon/paper.js: run with `bun test`.
// An example to copy: import the module, set up a state with fresh(), act, and check the result.
import { describe, expect, test } from 'bun:test'
import { fresh, tick, click, buy, buildCost, restore } from '../src/tycoon/game.js'
import { freshPaper, note, publish } from '../src/tycoon/paper.js'

describe('game rules', () => {
  test('a new game starts with nothing', () => {
    const S = fresh()
    expect(S.money).toBe(0)
    expect(S.own.traktor).toBe(0)
  })

  test('a broken or an old save is made whole, and the game goes on', () => {
    const S = restore({ ...fresh(), paper: freshPaper() }, { money: null, cm: null, offer: { n: 2 }, own: { traktor: 3, dumper: null }, gravel: null, done: [], paper: { no: 4, since: { flags: ['flood'] } } })
    expect(S.own).toMatchObject({ traktor: 3, dumper: 0, sopbil: 0 }); expect(S).toMatchObject({ money: 0, offer: { n: 2 }, done: {}, cm: fresh().cm, gravel: fresh().gravel })
    note(S.paper, 'buy', 'traktor'); note(S.paper, 'proj', 'p_press'); tick(S, 1)
    expect(S.paper.since).toMatchObject({ flags: ['flood'], buy: { traktor: 1 }, proj: ['p_press'] }); expect(S.money).toBeGreaterThan(0)
  })

  test('clicking the bale earns money', () => {
    const S = fresh()
    click(S)
    expect(S.money).toBeGreaterThan(0)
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
    const S = fresh()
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
    expect(ed.letters.length).toBe(2)
    expect(P.since.buy).toEqual({})
    expect(P.list).toHaveLength(1)
  })

  test('the same game gives the same paper', () => {
    const a = publish(fresh(), freshPaper()), b = publish(fresh(), freshPaper())
    expect(a).toEqual(b)
  })
})
