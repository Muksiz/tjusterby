// Headless tests for the Sköldvik tanker's voyages (src/world/voyage.js): the ship lies at the berth, leaves now and
// then down the fjord and off the board, and the next one sails in and docks. Run with `bun test`.
import { describe, expect, test, beforeAll } from 'bun:test'
import { MAIN, buildLand } from '../src/world/land.js'
import { BOARD } from '../src/world/geo.js'
import { makeVoyage, run, hullPoint, offBoard, BERTH, HULL, DOCK, AWAY } from '../src/world/voyage.js'

const V = makeVoyage()
// the first two ships' whole visits, and the third one's arrival
const END = V.visit(2).t0 + 5
const angle = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))

describe('the tanker at Sköldvik', () => {
  let L
  beforeAll(() => { L = buildLand(MAIN) })

  test('the berth is where the tanker has always lain, and it lies there when the game starts', () => {
    const p = V.pose(0)
    expect(p.phase).toBe('docked')
    expect([p.x, p.z, p.a]).toEqual([BERTH.x, BERTH.z, BERTH.a])
    expect(p.on).toBe(true)
    expect(V.pose(DOCK[0] - 1).phase).toBe('docked')
  })

  test('the whole hull stays in open water, all the way off the board and back', () => {
    const aground = []
    for (let t = 0; t < END; t += 1) {
      const p = V.pose(t)
      if (!p.on) continue
      for (let u = -HULL.AFT + 1; u <= HULL.FORE - 1; u += 2) for (const w of [-HULL.BEAM / 2 + .5, 0, HULL.BEAM / 2 - .5]) {
        const [x, z] = hullPoint(p, u, w)
        if (z <= BOARD.z1 && L.sdf(x, z) > -2) aground.push({ t, phase: p.phase, x: Math.round(x), z: Math.round(z) })
      }
    }
    expect(aground).toEqual([])
  })

  test('it moves smoothly: no jumps in place or heading, at any change of phase', () => {
    let q = V.pose(0)
    const phases = new Set()
    for (let t = .5; t < END; t += .5) {
      const p = V.pose(t)
      phases.add(p.phase)
      if (p.on && q.on) {
        expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(1.5)
        expect(angle(p.a, q.a)).toBeLessThan(.06)
      }
      q = p
    }
    expect([...phases].sort()).toEqual(['away', 'back', 'docked', 'in', 'out', 'turn'])
  })

  test('it backs off the berth, turns round in the wide water and sails out bow first', () => {
    const t0 = V.visit(0).dock, { back, turn, out } = V.times
    const b = V.pose(t0 + back / 2), o = V.pose(t0 + back + turn + out / 2)
    expect(b.phase).toBe('back')
    expect(o.phase).toBe('out')
    // backing: heading still roughly as at the berth (bow north) while it moves south
    expect(angle(b.a, BERTH.a)).toBeLessThan(.6)
    expect(b.z).toBeGreaterThan(BERTH.z)
    // out: the bow points south, the way it goes
    expect(Math.sin(o.a)).toBeLessThan(-.5)
    // turned round: about half a turn between backing and sailing out
    expect(angle(V.pose(t0 + back).a, V.pose(t0 + back + turn).a)).toBeGreaterThan(2.6)
  })

  test('it is off the board when it vanishes, and comes back from off it', () => {
    const v1 = V.visit(1)
    const last = V.pose(v1.t0 - V.times.in - V.visit(0).away - .01), first = V.pose(v1.t0 - V.times.in + .01)
    expect(last.phase).toBe('out')
    expect(offBoard(last)).toBe(true)
    expect(first.phase).toBe('in')
    expect(offBoard(first)).toBe(true)
    expect(V.pose(v1.t0 - V.times.in - 10).on).toBe(false)
  })

  test('the next ship is another one, and it docks at the berth bow first', () => {
    const v1 = V.visit(1), p = V.pose(v1.t0)
    expect(p.phase).toBe('docked')
    expect(p.ship).toBe(1)
    expect([p.x, p.z, p.a]).toEqual([BERTH.x, BERTH.z, BERTH.a])
    const coming = V.pose(v1.t0 - 30)
    expect(coming.phase).toBe('in')
    expect(coming.ship).toBe(1)
    expect(angle(coming.a, BERTH.a)).toBeLessThan(.6)
    expect(coming.v).toBeGreaterThan(0)
  })

  test('it is rare: at most two departures in a 45 minute game, and the berth is busy most of the time', () => {
    let departures = 0, moving = 0, prev = 'docked'
    for (let t = 0; t < 2700; t += 1) {
      const p = V.pose(t)
      if (p.phase === 'back' && prev === 'docked') departures++
      if (p.phase !== 'docked' && p.phase !== 'away') moving++
      prev = p.phase
    }
    expect(departures).toBeGreaterThanOrEqual(1)
    expect(departures).toBeLessThanOrEqual(2)
    expect(moving / 2700).toBeLessThan(.5)
    for (let n = 0; n < 6; n++) {
      const v = V.visit(n)
      expect(v.dock).toBeGreaterThanOrEqual(DOCK[0]); expect(v.dock).toBeLessThanOrEqual(DOCK[1])
      expect(v.away).toBeGreaterThanOrEqual(AWAY[0]); expect(v.away).toBeLessThanOrEqual(AWAY[1])
    }
  })

  test('it moves really slowly', () => {
    for (let t = 0; t < END; t += 2) expect(V.pose(t).v).toBeLessThanOrEqual(2)
    expect(V.times.out + V.times.back + V.times.turn).toBeGreaterThan(300)
  })

  test('the same world time always gives the same pose', () => {
    const W = makeVoyage()
    for (const t of [0, 700, 900, 1234.5, 2500, 4000, 9000]) expect(W.pose(t)).toEqual(V.pose(t))
    // asked out of order, too
    expect(makeVoyage().pose(4000)).toEqual(V.pose(4000))
  })
})

describe('a run that speeds up, cruises and slows down', () => {
  test('it covers the whole length in its time, never faster than its speed', () => {
    const r = run(100, 2, .05)
    expect(r.at(0)).toBe(0)
    expect(r.at(r.T)).toBeCloseTo(100, 6)
    expect(r.speed(0)).toBe(0)
    expect(r.speed(r.T)).toBe(0)
    for (let t = 0; t < r.T; t += .5) { expect(r.speed(t)).toBeLessThanOrEqual(2); expect(r.at(t + .5)).toBeGreaterThanOrEqual(r.at(t)) }
  })

  test('a run too short to reach its speed still stops at its end', () => {
    const r = run(10, 2, .05)
    expect(r.at(r.T)).toBeCloseTo(10, 6)
    expect(Math.max(...Array.from({ length: 50 }, (_, i) => r.speed(i * r.T / 50)))).toBeLessThan(2)
  })
})
