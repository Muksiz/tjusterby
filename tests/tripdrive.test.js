// The whole drive from the main map to Lovisa and back (src/world/tripdrive.js), with the car's real driving (walk.js) on
// the real corridor (e18trip.js): nothing is loaded before its time, and the boards change once each way without a jolt.
import { test, expect, describe, beforeAll } from 'bun:test'
import { createTripDrive, GATE, AWAY } from '../src/world/tripdrive.js'
import * as rules from '../src/world/e18trip.js'
import { ROAD_OUT, ROAD_IN, nearRoad } from '../src/world/tripends.js'
import { createTripTraffic, SLOW } from '../src/world/triptraffic.js'
import { createSurface, solidGrid, createCar, driveStep, KMH } from '../src/world/walk.js'
import { MAPS } from '../src/world/scale.js'
import { rng } from '../src/world/geo.js'

const { LEN, OFFSET, along, project, roadY } = rules, RECT = MAPS.main
let plan
beforeAll(() => { plan = rules.buildTrip({ mainEdge: () => 7.8 }) })
const tick = () => new Promise(r => setTimeout(r, 0))

// the world as index.js has it, without its drawing; lovisa: how it loads
function world({ mainLoad = async () => {}, load = async () => {}, traffic = true } = {}) {
  const W = { where: 'main', car: null, ready: false, log: [], rests: [], freed: 0, env: null, hold: false, loads: 0, trips: 0, mainReady: true, mainLoads: 0, kept: [] }
  // (each board flat to the corridor's road at its edge, its own road running straight on in)
  const flat = { main: rules.EXIT.y - .12, lovisa: rules.ENTRY.y - .12 }
  const road = { main: [[2600, -105, flat.main + .12], [2778.933, -227.273, 7.952]], lovisa: [[-227.273, 166.41, 3.397], [-60, 182.5, 3.397]] }
  const env = () => {
    const w = W.where, line = road[w].map(p => Object.assign([p[0], p[1]], { y: p[2], w: 14.8 }))
    return D.join({ surface: createSurface({ ground: () => flat[w], roads: [{ line, w: 14.8 }] }), solids: solidGrid([]), water: () => false, bounds: { x0: RECT.x0 + 4, z0: RECT.z0 + 4, x1: RECT.x1 - 4, z1: RECT.z1 - 4 }, vehicles: null, onVehicleHit: null, parkedCar: null, wet: 0, winter: 0 })
  }
  const group = { visible: false }
  const D = createTripDrive({
    rect: RECT, where: () => W.where, scene: w => w,
    body: () => W.car && { x: W.car.x, y: W.car.y, z: W.car.z, h: W.car.h, v: W.car.v, driving: true },
    load: async () => {
      W.trips++
      const T = createTripTraffic({ rnd: rng(3), count: traffic ? 26 : 0 }), off = [0, 0]
      return { rules, trip: { group, plan, off, traffic: T, surface: createSurface({ ground: plan.ground, roads: plan.land.roads, segments: plan.N.segs }), solids: solidGrid(plan.solids),
        hang(scene, w) { off[0] = w === 'lovisa' ? -OFFSET[0] : 0; off[1] = w === 'lovisa' ? -OFFSET[1] : 0; W.hung = scene },
        free() { W.freed++ },
        place: (x, z, o) => project(x - off[0], z - off[1], o),
        update(dt, v) { T.update(dt, v.player?.s ?? 0, v.player ?? null) } } }
    },
    lovisa: { ready: () => W.ready, load: async () => { W.loads++; await load(); W.ready = true }, unload() { if (W.ready) { W.ready = false; W.kept.push(['lovisa gone', D.s]) } } },
    main: { ready: () => W.mainReady, load: async () => { W.mainLoads++; await mainLoad(); W.mainReady = true }, unload() { if (W.mainReady) { W.mainReady = false; W.kept.push(['main gone', D.s]) } } },
    show: to => { W.log.push([to, D.s]); W.where = to },
    shift(dx, dz) { W.car.x += dx; W.car.z += dz; W.env = env() },
    renew() { W.env = env() }, rest: (board, on) => W.rests.push([board, on, D.s]),
    hold: on => { W.hold = on }, failed: () => { W.failed = (W.failed ?? 0) + 1; W.car = null }, arrived() {},
  })
  W.D = D
  W.place = (s, u, way = 1) => {
    const a = along(s), off = W.where === 'lovisa' ? OFFSET : [0, 0]
    W.car = createCar(a.x - a.dz * u - off[0], a.z + a.dx * u - off[1], roadY(s), Math.atan2(-a.dz * way, a.dx * way))
    W.env = env()
  }
  // in the corridor's coordinates whatever the board
  W.at = () => { const off = W.where === 'lovisa' ? OFFSET : [0, 0]; return project(W.car.x + off[0], W.car.z + off[1]) }
  // one frame: the car steered along its lane, as fast as `kmh`
  W.drive = (way, { kmh = 200, u = SLOW } = {}) => {
    D.before(1 / 60)
    if (!D.holding && W.car) {
      const at = W.at(), look = along(at.s + way * 28), tu = u * way, off = W.where === 'lovisa' ? OFFSET : [0, 0]
      const tx = look.x - look.dz * tu - off[0] - W.car.x, tz = look.z + look.dx * tu - off[1] - W.car.z
      const err = Math.atan2(Math.sin(Math.atan2(-tz, tx) - W.car.h), Math.cos(Math.atan2(-tz, tx) - W.car.h))
      driveStep(W.car, { f: Math.abs(W.car.v) * KMH < kmh ? 1 : 0, s: err > .012 ? -1 : err < -.012 ? 1 : 0, handbrake: false }, 1 / 60, W.env)
    }
    D.update(1 / 60, { eye: W.car, target: W.car, dist: 8, night: 0 })
  }
  return W
}

describe('the drive to Lovisa', () => {
  test('out of the main map, through the corridor into Lovisa, and back: no jolt, one change of board each way', async () => {
    const W = world({ traffic: false })
    W.place(-30, SLOW)
    W.drive(1); await tick()
    expect(W.trips).toBe(1); expect(W.loads).toBe(0)
    for (const way of [1, -1]) {
      if (way < 0) W.place(LEN + 30, -SLOW, -1)
      let before = W.at(), y = W.car.y, jolt = 0, jump = 0, n = 0, crash = false, wide = 0
      const done = () => way > 0 ? W.at().s > LEN + 25 : W.at().s < -25
      while (!done() && n++ < 60 * 700) {
        W.drive(way)
        if (n % 20 === 0) await tick()
        const at = W.at(), ds = Math.abs(at.s - before.s)
        jump = Math.max(jump, ds); jolt = Math.max(jolt, Math.abs(W.car.y - y)); crash ||= W.car.crashed; wide = Math.max(wide, Math.abs(at.u - SLOW * way))
        before = at; y = W.car.y
        if (way > 0 && at.s < rules.LOAD_AT - 5) expect(W.loads).toBe(0)
      }
      expect(done()).toBe(true); expect(crash).toBe(false)
      expect(jump).toBeLessThan(1.6); expect(jolt).toBeLessThan(.25); expect(wide).toBeLessThan(3)
      expect(W.where).toBe(way > 0 ? 'lovisa' : 'main')
      // (thirteen and a half minutes a way at 120)
      expect(n / 60 * 200 / 120).toBeGreaterThan(780)
    }
    expect(W.log.map(l => l[0])).toEqual(['lovisa', 'main'])
    // (each board put to rest behind and woken ahead, in time: one of them at rest at a time, and none at the end)
    expect(W.rests.map(r => r[0] + (r[1] ? ' rests' : ' wakes'))).toEqual(['main rests', 'main wakes', 'lovisa rests', 'lovisa wakes', 'lovisa rests', 'lovisa wakes', 'main rests', 'main wakes'])
    expect(W.rests[0][2]).toBeGreaterThan(rules.REST - 200); expect(W.rests[0][2]).toBeLessThan(rules.LOAD_AT)
    expect(W.rests[3][2]).toBeGreaterThan(LEN - rules.WAKE - 50); expect(W.D.resting).toBe(null)
    // (each let go of once the other is the nearer by far, and back before it is needed)
    expect(W.kept.map(k => k[0])).toEqual(['main gone', 'lovisa gone'])
    expect(W.kept[0][1]).toBeGreaterThan(LEN - rules.UNLOAD_AT - 5); expect(W.kept[1][1]).toBeLessThan(rules.UNLOAD_AT + 5)
    expect(W.mainLoads).toBe(1); expect(W.mainReady).toBe(true); expect(W.ready).toBe(false)
    expect(W.loads).toBe(1); expect(W.trips).toBe(1); expect(W.hung).toBe('main')
  }, 60000)

  test('the road can be made ready before anybody is near it, for whoever is put back out on it', async () => {
    const W = world({ traffic: false })
    expect(await W.D.open()).toBe(true); expect(await W.D.open()).toBe(true)
    expect(W.trips).toBe(1); expect(W.hung).toBe('main')
    W.place(900, SLOW); W.D.before(1 / 60)
    expect(W.D.s).toBeCloseTo(900, 0); expect(W.loads).toBe(0)
  })

  test('the river blocks walking off the bridge in both boards’ coordinates', async () => {
    const W = world()
    W.place(0, SLOW); W.drive(1); await tick()
    for (const where of ['main', 'lovisa']) {
      if (where === 'lovisa') {
        W.place(rules.LOAD_AT + 50, SLOW); W.drive(1); await tick()
        W.place(rules.MIDDLE + rules.TURN + 1, SLOW); W.drive(1)
      }
      expect(W.where).toBe(where)
      for (const u of [SLOW, 25]) {
        W.place(rules.RIVER, u)
        const { x, z } = W.car, { surface, water } = W.env
        expect(water(x, z)).toBe(true)
        expect(surface.deck(surface.at(x, z), x, z)).toBe(u === SLOW)
      }
    }
  })
  test('waits by Lovisa if it is still loading, then goes in', async () => {
    let finish
    const W = world({ load: () => new Promise(r => { finish = r }), traffic: false })
    W.place(0, SLOW); W.drive(1); await tick()
    W.place(rules.LOAD_AT + 50, SLOW); W.drive(1); await tick()
    W.place(rules.WAIT_AT + 5, SLOW); W.drive(1)
    expect(W.hold).toBe(true); expect(W.where).toBe('main')
    const s = W.at().s; for (let i = 0; i < 30; i++) W.drive(1); expect(W.at().s).toBe(s)
    finish(); await tick(); W.drive(1)
    expect(W.hold).toBe(false); expect(W.where).toBe('lovisa')
  })

  test('waits by the main map too if that is still loading', async () => {
    let finish
    const W = world({ mainLoad: () => new Promise(r => { finish = r }), traffic: false })
    W.place(0, SLOW); W.drive(1); await tick()
    W.ready = true; W.where = 'lovisa'; W.D.moved(); expect(W.hung).toBe('lovisa')
    W.place(LEN - 300, -SLOW, -1); W.drive(-1); expect(W.mainReady).toBe(false)
    W.place(LEN - rules.LOAD_AT - 50, -SLOW, -1); W.drive(-1); await tick(); expect(W.mainLoads).toBe(1)
    W.place(3000, -SLOW, -1); W.drive(-1); expect(W.where).toBe('lovisa'); expect(W.hold).toBe(false)
    W.place(rules.WAIT - 5, -SLOW, -1); W.drive(-1); expect(W.hold).toBe(true)
    finish(); await tick(); W.drive(-1)
    expect(W.hold).toBe(false); expect(W.where).toBe('main')
  })

  test('turning round in the middle loads nothing twice; off the road only the board one is on is kept', async () => {
    const W = world({ traffic: false })
    W.place(0, SLOW); W.drive(1); await tick()
    for (const s of [rules.LOAD_AT + 50, 9000, 10400, 9000, 10400, 9000]) { W.place(s, SLOW); W.drive(1); await tick() }
    expect(W.loads).toBe(1); expect(W.mainLoads).toBe(0); expect(W.kept).toEqual([])
    W.car = null; W.D.before(); expect(W.ready).toBe(W.where === 'lovisa'); expect(W.mainReady).toBe(W.where === 'main')
  })

  test('if Lovisa cannot be loaded the drive ends there, and may be tried again', async () => {
    let bad = true
    const error = console.error; console.error = () => {}
    const W = world({ load: async () => { if (bad) throw new Error('no network') }, traffic: false })
    W.place(0, SLOW); W.drive(1); await tick()
    W.place(rules.LOAD_AT + 50, SLOW); W.drive(1); await tick()
    W.place(rules.WAIT_AT + 5, SLOW); W.D.before(); await tick()
    expect(W.failed).toBe(1); expect(W.where).toBe('main')
    console.error = error; bad = false
    W.D.before()
    W.place(rules.LOAD_AT + 50, SLOW); W.drive(1); await tick(); W.drive(1)
    expect(W.ready).toBe(true)
  })

  test('the boards\' edges stay shut but for the road, and the cars there can be hit', async () => {
    const W = world()
    W.place(0, SLOW); W.drive(1); await tick()
    const on = (s, u) => { const a = along(s); return W.env.bounds.has(a.x - a.dz * u, a.z + a.dx * u) }
    expect(on(0, 0)).toBe(true); expect(on(300, 100)).toBe(true); expect(on(300, rules.HALF)).toBe(false)
    expect(W.env.bounds.has(1500, RECT.z0 + 1)).toBe(false); expect(W.env.bounds.has(1500, RECT.z0 - 5)).toBe(false)
    expect(GATE).toBeLessThan(rules.HALF)
    W.place(2500, SLOW)
    for (let i = 0; i < 30; i++) W.drive(1)
    const c = W.D.trip.traffic.cars.find(c => c.on && c.size === 1), out = []
    W.env.vehicles(c.x, c.z, c.y, 2, out)
    expect(out.some(b => b.ref === c)).toBe(true)
    W.env.onVehicleHit(out.find(b => b.ref === c), 0, 1, 70); expect(c.hitT).toBeGreaterThan(0)
  })

  test('the road is put away a while after it is left, once, and the board wakes if it is left far out', async () => {
    const W = world()
    W.place(-30, SLOW); W.drive(1); await tick()
    W.place(6000, SLOW); W.drive(1); expect(W.D.resting).toBe('main')
    W.car = null
    for (let i = 0; i < 60 * (AWAY - 1); i++) W.D.before(1 / 60)
    expect(W.D.resting).toBe(null); expect(W.freed).toBe(0)
    for (let i = 0; i < 60 * 5; i++) W.D.before(1 / 60)
    expect(W.freed).toBe(1)
    W.place(0, SLOW); W.drive(1); W.car = null
    for (let i = 0; i < 60 * (AWAY + 1); i++) W.D.before(1 / 60)
    expect(W.freed).toBe(2)
  })

  test('nothing is asked for on the map from above, nor far from the road', () => {
    const W = world()
    W.D.before(); expect(W.trips).toBe(0)
    W.place(0, 0); W.car.x = 400; W.car.z = 1500; W.D.before(); expect(W.trips).toBe(0)
    expect(nearRoad(ROAD_OUT.x, ROAD_OUT.z, 'main')).toBe(true); expect(nearRoad(ROAD_IN.x, ROAD_IN.z, 'lovisa')).toBe(true); expect(nearRoad(ROAD_IN.x, ROAD_IN.z, 'main')).toBe(false)
    expect([ROAD_OUT.x, ROAD_OUT.z, ROAD_IN.x, ROAD_IN.z]).toEqual([rules.EXIT.x, rules.EXIT.z, rules.ENTRY.x, rules.ENTRY.z])
  })
})
