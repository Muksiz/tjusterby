// Headless tests for the Sköldvik tanker's voyages (src/world/voyage.js): the ship lies at the berth, leaves now and
// then down the fjord and off the board, and the next one sails in and docks. The voyages on the main map's harbour
// (sea.js harbour, as index.js lays it), the lane in the ice on the board's own. Run with `bun test`.
import { describe, expect, test, afterAll } from 'bun:test'
import { BOARD } from '../src/world/geo.js'
import { oldAt } from '../src/world/land.js'
import { harbour } from '../src/world/sea.js'
import { makeVoyage, run, hullPoint, offBoard, iceLane, laneOpen, laneFloes, laneOutline, LANE_SIDE, BERTH, HULL, DOCK, AWAY, LANE, ROUTE } from '../src/world/voyage.js'
import { mainSea, restoreMap } from './mainmap.js'

const angle = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))
// the board's own voyage, for what asks no land (the run's speeds, the lane in the ice)
const V = makeVoyage()

describe('the tanker at Sköldvik', () => {
  afterAll(restoreMap)
  // the harbour on the main map's coast where the board has it, and the voyage on it, as index.js makes them (k: an
  // old board unit in the map's)
  const { L } = mainSea()
  const k = Math.hypot(oldAt(100, 0)[0] - oldAt(0, 0)[0], oldAt(100, 0)[1] - oldAt(0, 0)[1]) / 100
  const port = harbour(L.sdf, oldAt(368, 548), ROUTE.slice(2).map(p => oldAt(...p)))
  const plan = { berth: port.berth, route: port.route, turn: 3, k }, B = port.berth
  const V = makeVoyage(undefined, plan)
  // the first two ships' whole visits, and the third one's arrival
  const END = V.visit(2).t0 + 5

  test('the berth is where the tanker has always lain, and it lies there when the game starts', () => {
    const p = V.pose(0)
    expect(p.phase).toBe('docked')
    expect([p.x, p.z, p.a]).toEqual([B.x, B.z, B.a])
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

  // (fails on the map until #195 is fixed: then drop .failing)
  test.failing('it moves smoothly: no jumps in place or heading, at any change of phase', () => {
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

  // (fails on the map until #195 is fixed: then drop .failing)
  test.failing('it backs off the berth, turns round in the wide water and sails out bow first', () => {
    const t0 = V.visit(0).dock, { back, turn, out } = V.times
    const b = V.pose(t0 + back / 2), o = V.pose(t0 + back + turn + out / 2)
    expect(b.phase).toBe('back')
    expect(o.phase).toBe('out')
    // backing: heading still roughly as at the berth (bow north) while it moves south
    expect(angle(b.a, B.a)).toBeLessThan(.6)
    expect(b.z).toBeGreaterThan(B.z)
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
    expect([p.x, p.z, p.a]).toEqual([B.x, B.z, B.a])
    const coming = V.pose(v1.t0 - 30)
    expect(coming.phase).toBe('in')
    expect(coming.ship).toBe(1)
    expect(angle(coming.a, B.a)).toBeLessThan(.6)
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
    // (2 units a second on the board: k times that in the map's units)
    for (let t = 0; t < END; t += 2) expect(V.pose(t).v).toBeLessThanOrEqual(2 * k)
    expect(V.times.out + V.times.back + V.times.turn).toBeGreaterThan(300)
  })

  test('the same world time always gives the same pose', () => {
    const W = makeVoyage(undefined, plan)
    for (const t of [0, 700, 900, 1234.5, 2500, 4000, 9000]) expect(W.pose(t)).toEqual(V.pose(t))
    // asked out of order, too
    expect(makeVoyage(undefined, plan).pose(4000)).toEqual(V.pose(4000))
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

describe('the lane the tanker breaks in the ice', () => {
  const leave = V.visit(0).dock, { back, turn } = V.times

  test('at the berth it lies in one open pool round the ship', () => {
    const lane = iceLane(V, 300)
    expect(lane.length).toBe(1)
    expect(lane[0]).toMatchObject({ x: BERTH.x, z: BERTH.z, a: BERTH.a, age: 0, open: 1 })
  })

  test('under way it leaves a lane along its track, the newest piece where the ship is', () => {
    const t = leave + back + turn + 60, p = V.pose(t), lane = iceLane(V, t)
    expect(lane[0]).toMatchObject({ x: p.x, z: p.z, age: 0 })
    // the berth, the way it backed out, the turn and the way out so far
    expect(lane.length).toBeGreaterThan((back + turn + 60) / LANE.step * .8)
    const past = V.pose(leave + back / 2)
    expect(lane.some(q => Math.hypot(q.x - past.x, q.z - past.z) < 2)).toBe(true)
    // turning on the spot breaks a pool all round: pieces at many headings in the turning place
    const turning = lane.filter(q => Math.hypot(q.x - V.pose(leave + back + 1).x, q.z - V.pose(leave + back + 1).z) < .5)
    expect(turning.length).toBeGreaterThan(turn / LANE.step * .8)
  })

  test('the lane stays open a while, then freezes over and is gone', () => {
    expect(laneOpen(0)).toBe(1)
    expect(laneOpen(LANE.hold)).toBe(1)
    const mid = laneOpen((LANE.hold + LANE.life) / 2)
    expect(mid).toBeGreaterThan(0); expect(mid).toBeLessThan(1)
    expect(laneOpen(LANE.life)).toBe(0)
    for (let a = 0; a < LANE.life; a += 5) expect(laneOpen(a + 5)).toBeLessThanOrEqual(laneOpen(a))
    // long after it has sailed off the board the water is whole again
    const gone = V.visit(0).dock + back + turn + V.times.out + LANE.life + 1
    expect(V.pose(gone).phase).toBe('away')
    expect(iceLane(V, gone)).toEqual([])
    // and no piece is ever older than the lane lasts
    for (const t of [leave + 500, leave + 900, V.visit(1).t0 + 10]) for (const q of iceLane(V, t)) expect(q.age).toBeLessThan(LANE.life)
  })

  test('the pieces stay put as time passes, floes and all', () => {
    const t = leave + 400, a = iceLane(V, t), b = iceLane(V, t + .5)
    const old = a.filter(q => q.age > LANE.step)
    for (const q of old) {
      const r = b.find(o => o.seed === q.seed)
      expect(r).toBeDefined()
      expect([r.x, r.z, r.a]).toEqual([q.x, q.z, q.a])
      expect(laneFloes(r)).toEqual(laneFloes(q))
    }
  })

  test('the floes float inside the lane', () => {
    for (const q of iceLane(V, leave + 400)) for (const [x, z] of laneFloes(q)) {
      const c = Math.cos(q.a), s = Math.sin(q.a), dx = x - q.x, dz = z - q.z
      const u = dx * c - dz * s, w = dx * s + dz * c
      expect(u).toBeGreaterThanOrEqual(-HULL.AFT - LANE.pad - 1e-9)
      expect(u).toBeLessThanOrEqual(HULL.FORE + LANE.pad + 1e-9)
      expect(Math.abs(w)).toBeLessThanOrEqual(HULL.BEAM / 2 + LANE.pad)
    }
  })

  test('the lane is as wide as the hull: the ice comes right up to the ship', () => {
    expect(LANE.pad).toBeLessThanOrEqual(.5)
    const q = iceLane(V, leave + 400)[0], h = HULL.BEAM / 2 + LANE.pad, pts = laneOutline(q, h)
    for (const [, w] of pts) expect(Math.abs(w)).toBeLessThanOrEqual(h + 1e-9)
    // alongside, it reaches out at least near the hull's side everywhere
    for (const [, w] of pts.slice(0, LANE_SIDE)) expect(Math.abs(w)).toBeGreaterThan(HULL.BEAM / 2 * .85)
  })

  test("the lane's edges are ragged, not straight, and the same every time for the same piece", () => {
    const q = iceLane(V, leave + 400)[0], h = HULL.BEAM / 2 + LANE.pad, pts = laneOutline(q, h)
    expect(pts.length).toBe(LANE_SIDE * 2 + 2)
    const ws = pts.slice(0, LANE_SIDE).map(([, w]) => w)
    expect(Math.max(...ws) - Math.min(...ws)).toBeGreaterThan(h * .05)
    expect(laneOutline(q, h)).toEqual(pts)
    // another salt, another outline (the rim round the slush)
    expect(laneOutline(q, h, .12, 1)).not.toEqual(pts)
    // with no roughness it is straight-sided again
    for (const [, w] of laneOutline(q, h, 0).slice(0, LANE_SIDE)) expect(w).toBeCloseTo(-h, 9)
  })

  test("the outline runs round the ship's middle, so a fan from it covers the piece", () => {
    const q = iceLane(V, leave + 400)[0], pts = laneOutline(q, HULL.BEAM / 2 + LANE.pad)
    // down the left side from the stern, round the bow, back up the right: every turn the same way round the middle
    for (let i = 0; i < pts.length; i++) {
      const [u0, w0] = pts[i], [u1, w1] = pts[(i + 1) % pts.length]
      expect(u0 * w1 - w0 * u1).toBeGreaterThanOrEqual(0)
    }
  })
})
