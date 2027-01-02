// Nattskiftets bowling: its rules (story/bowling.js) and how long a button is held (story/charge.js).
import { describe, expect, test } from 'bun:test'
import { BARREL, BOWLERS, ROUNDS, bowlTable, createBowling } from '../src/story/bowling.js'
import { createCharge } from '../src/story/charge.js'
import { LANE } from '../src/world/oil/oilside.js'

// one throw, till the cones are counted; curve(t): A and D on the way
function roll(B, { side = 0, aim = 0, power = 1, fps = 60, curve = () => 0 } = {}) {
  B.side = side; B.steer(0, 0, aim); B.press(); B.charge.power = power; B.roll()
  for (let k = 0; k < fps * 15 && B.phase === 'rullar'; k++) B.step(1 / fps, curve(k / fps))
  return 10 - B.up
}
const game = (on = () => {}) => { const B = createBowling(on); B.start(); return B }
const SPOT = [-.3, -.25, -.2, -.15, .15, .2, .25, .3].find(side => roll(game(), { side }) === 10)

describe('the strength', () => {
  const held = () => { let sent = 0; const C = createCharge(1, () => { sent = C.power; C.drop() }); return { C, sent: () => sent } }
  test('held and let go of: as strong as it was held long, and weaker again past the top', () => {
    for (const [secs, want] of [[.5, .5], [1, 1], [1.25, .75]]) { const { C, sent } = held(); C.press(); C.step(secs); C.letGo(); expect(sent()).toBeCloseTo(want, 5); expect(C.on).toBe(false) }
  })
  test('tapped, it grows until the next tap', () => {
    const { C, sent } = held()
    C.press(); C.step(.05); C.letGo(); expect(C.on).toBe(true); C.step(.55); C.letGo(); expect(C.on).toBe(true)
    C.press(); expect(sent()).toBeCloseTo(.6, 5)
  })
  test('dropped, nothing is sent, nor when the button is let go of after', () => { const { C, sent } = held(); C.press(); C.step(.7); C.drop(); C.letGo(); expect(sent()).toBe(0) })
})

describe('the throws', () => {
  test('a strike can be thrown, strength tells, and the ditch takes none', () => {
    expect(SPOT).toBeDefined()
    const sum = power => [-.4, -.2, 0, .2, .4].reduce((n, side) => n + roll(game(), { side, power }), 0)
    expect(sum(1)).toBeGreaterThan(sum(.5)); expect(sum(.5)).toBeGreaterThan(sum(0)); expect(sum(0)).toBeGreaterThan(0)
    const B = game(); expect(roll(B, { aim: .15 })).toBe(0); expect(B.barrel.gone).toBe(true)
  })
  test('the same throw on slow and fast displays, and every cone comes to rest', () => {
    const ends = [30, 60, 144].map(fps => { const B = game(); roll(B, { side: .1, power: .8, fps }); return B.pins.map(p => p.down) })
    expect(ends[1]).toEqual(ends[0]); expect(ends[2]).toEqual(ends[0])
    const B = game(); roll(B, { side: SPOT })
    for (const p of B.pins) { expect(Number.isFinite(p.u + p.y + p.v)).toBe(true); expect(p.y).toBeGreaterThan(0); expect(p.y).toBeLessThan(.7); expect(p.u).toBeLessThan(LANE.l + .2) }
  })
  test('without A and D it follows the sight line; they turn it on its way', () => {
    const at = (curve, aim = .02) => { const B = game(); B.steer(0, 0, aim); B.press(); B.charge.power = 1; B.roll(); while (B.barrel.u < 18) B.step(1 / 60, curve); return B.barrel }
    const straight = at(0)
    expect(straight.v).toBeCloseTo((straight.u - BARREL.start) * Math.tan(.02), 4)
    expect(at(.4, 0).v).toBeGreaterThan(.2); expect(at(-.4, 0).v).toBeLessThan(-.2); expect(at(.4, 0).gone).toBe(false)
  })
  test('the sight line ends at the ditch where the barrel falls into it', () => {
    let edge
    const B = game(w => { if (w === 'ranna') edge = B.barrel.u })
    B.steer(.5, -1, -.12); const end = B.guideEnd
    expect(end).toBeLessThan(LANE.pins)
    B.press(); B.roll(); for (let k = 0; k < 200 && !edge; k++) B.step(1 / 60)
    expect(Math.abs(edge - end)).toBeLessThan(.1)
  })
  test('time goes slowly as it strikes, and as usual again after', () => {
    const B = game(), rates = []
    B.press(); B.charge.power = 1; B.roll(); expect(B.rate).toBe(1)
    while (B.phase === 'rullar') { B.step(1 / 60); rates.push(B.rate) }
    expect(Math.min(...rates)).toBeLessThan(.5); expect(rates.at(-1)).toBe(1)
  })
})

describe('the count', () => {
  test('a strike is 20 and a new round; a second throw meets only what stands, and a spare is 5 more', () => {
    const B = game()
    roll(B, { side: SPOT }); expect(B.points).toBe(20); expect(B.rows[0]).toEqual(['X']); B.step(1.6); expect([B.round, B.throw]).toEqual([2, 1])
    roll(B, { side: -1, power: .3 }); const left = B.up; expect(left).toBeGreaterThan(0); B.step(1.6)
    expect([B.round, B.throw]).toEqual([2, 2]); expect(B.pins.filter(p => p.cleared).length).toBe(10 - left)
    // (the rest right in the barrel's way)
    B.pins.filter(p => !p.cleared).forEach((p, i) => { p.u = LANE.pins + i * .5; p.v = 0 })
    roll(B); expect(B.rows[1][1]).toBe('/'); expect(B.points).toBe(20 + 10 + 5)
  })
  test('it ends after its rounds with the points, and can be left and begun again at any time', () => {
    let last = null
    const B = game((w, a) => { if (w === 'klar') last = a })
    for (let k = 0; k < ROUNDS * 2 && B.playing; k++) { roll(B, { side: .5, power: .6 }); B.step(1.6) }
    expect(B.playing).toBe(false); expect(last).toBe(B.points); expect(B.rows.length).toBe(ROUNDS)
    B.start(); roll(B, { side: .5 }); B.stop(); B.start()
    expect([B.points, B.side, B.aim, B.power, B.barrel.u, B.barrel.stopped, B.hit, B.up, B.rate]).toEqual([0, 0, 0, 0, BARREL.start, false, false, 10, 1])
    expect(roll(B, { side: SPOT })).toBe(10)
  })
  test('the board ranks the most points first', () => { expect(bowlTable(BOWLERS[0].points + 1)[0].you).toBe(true); expect(bowlTable(1).at(-1).you).toBe(true) })
})
