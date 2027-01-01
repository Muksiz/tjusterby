// Luck in the rules (src/tycoon/game.js luck): the random events draw from a bag per kind, so luck evens out over a game and
// one playthrough takes about as long as the next. Checked with seeded playthroughs of the simulated player
// (scripts/lib/simplayer.js, as `bun run sim`).
import { describe, expect, test, beforeEach, afterEach } from 'bun:test'
import { fresh, luck, buy, jokeritStep, LUCK_N, JOK_TRIP, JOK_CRASH, HAX_BREAK } from '../src/tycoon/game.js'
import { play } from '../scripts/lib/simplayer.js'

// Math.random seeded (a Park–Miller generator), restored after each test
let rnd
const seed = s => { Math.random = () => ((s = (s * 16807) % 2147483647) / 2147483647) }
beforeEach(() => { rnd = Math.random })
afterEach(() => { Math.random = rnd })

describe('luck', () => {
  test('each bag of draws takes every slice of 0..1 once, in a random order', () => {
    seed(3)
    const S = fresh(), orders = new Set()
    for (let b = 0; b < 20; b++) {
      const got = Array.from({ length: LUCK_N }, () => luck(S, 'x'))
      for (const v of got) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(1) }
      expect(got.map(v => Math.floor(v * LUCK_N)).sort()).toEqual([...Array(LUCK_N).keys()])
      orders.add(got.map(v => Math.floor(v * LUCK_N)).join())
    }
    expect(orders.size).toBeGreaterThan(5)
  })

  test('an event with chance p comes out exactly p of every bag, however the luck runs', () => {
    // (the Hax road: of every ten trips there, three break an axle)
    for (const s of [1, 7, 99]) {
      seed(s)
      const S = fresh()
      for (let b = 0; b < 5; b++) {
        let broke = 0
        for (let i = 0; i < 10; i++) if (luck(S, 'haxBreak', 10) < HAX_BREAK) broke++
        expect(broke).toBe(3)
      }
    }
  })

  test('kinds keep bags of their own, and a saved game from before (no S.luck) starts them', () => {
    seed(5)
    const S = fresh()
    delete S.luck
    luck(S, 'a'); luck(S, 'a'); luck(S, 'b', 3)
    expect(S.luck.a.length).toBe(LUCK_N - 2)
    expect(S.luck.b.length).toBe(2)
  })
})

describe('Jokerit', () => {
  // the first dump truck bought gets the sticker (Math.random 0: the JOK_STEP chance comes out), then the luck is the
  // worst there is (Math.random just under 1: a JOK_CRASH chance never would)
  const stickered = () => {
    const S = fresh()
    S.done.p_buss = true; S.own.buss = 2; S.money = 1e6
    Math.random = () => 0
    expect(buy(S, 'dumper')).toBe(true)
    expect(S.jokIdx).toEqual([0])
    Math.random = () => .999
    return S
  }

  test('Pedro sabotages the Jokerit truck half to one and a half times the average wait after the sticker shows up', () => {
    const mean = JOK_TRIP / JOK_CRASH
    const S = stickered()
    let t = 0
    while (!jokeritStep(S, .1).crash) { t += .1; if (t > 2 * mean) break }
    expect(t).toBeGreaterThanOrEqual(mean * .5 - .2)
    expect(t).toBeLessThanOrEqual(mean * 1.5 + .2)
    expect(S.own.dumper).toBe(0)
    expect(S.jokBust).toBe(true)
  })
})

describe('two playthroughs take about as long', () => {
  // (seeded: the same seeds every run; the spread over many seeds is in docs/game-design.md)
  const SEEDS = [11, 23, 37, 41, 53, 67]
  for (const route of ['ostbanan', 'googol']) {
    test(`${route}: every playthrough ends the same way, within a small margin of the others`, () => {
      const times = SEEDS.map(s => {
        seed(s)
        const { S, openAt } = play({ route })
        // (no prison: a careful player buys the ad in time, whatever the luck)
        expect(S.jailed).toBe(false)
        // (the Googol route has no ending for now: it is over once its last project is bought)
        if (route === 'ostbanan') expect(S.won).toBe(true)
        else expect(openAt).toBeGreaterThan(0)
        return openAt || S.t
      }).sort((a, b) => a - b)
      const median = times[times.length >> 1]
      expect((times.at(-1) - times[0]) / median).toBeLessThan(.15)
    }, 60000)
  }
})
