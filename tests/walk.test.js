// First person (issue #308): walking and driving on the map, kept out of buildings and off terrain it can't cross;
// and the follow camera (src/world/walk.js).
import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import {
  WALKER, CAR, CHASE, solidGrid, createSurface, createWalker, walkStep, freeSpot, createCar, driveStep, carHeading,
  walkerYaw, steerMax, carAccel, exitSpot, createChase, chaseStep, rayGround,
  mapViewFrom, KMH,
} from '../src/world/walk.js'
import { withTrunks } from '../src/world/trunks.js'
import { nodeTriangles } from '../src/world/roadgeom.js'
import { mainMap, mainTown, restoreMap } from '../scripts/lib/mainmap.js'

afterAll(restoreMap)

const flat = () => 0
// an env on flat ground: solids (solidGrid's list), water(x, z), roads, ground
const envOf = ({ solids = [], water = () => false, roads = [], ground = flat, bounds = { x0: -500, z0: -500, x1: 500, z1: 500 } } = {}) =>
  ({ solids: solidGrid(solids), surface: createSurface({ ground, roads }), water, bounds })
const run = (n, f) => { for (let i = 0; i < n; i++) f(i) }
const DT = 1 / 60

describe('the solids', () => {
  test('a circle is pushed out of a turned box by the nearest side, and out of a circle', () => {
    const g = solidGrid([{ x: 0, z: 0, w: 10, d: 4, a: Math.PI / 2 }, { x: 50, z: 0, r: 3 }])
    expect(g.count).toBe(2)
    // (turned a quarter: the box's 10 runs along z)
    expect(g.hit(0, 4.5, .4)).toBe(true)
    expect(g.hit(2.5, 0, .4)).toBe(false)
    const o = { x: 0, z: 0 }
    expect(g.push(1.5, 3, .4, o)).toBeGreaterThan(0)
    expect(o.x).toBeCloseTo(2.4, 5); expect(o.z).toBeCloseTo(3, 5)
    g.push(51, 0, 1, o)
    expect(o.x).toBeCloseTo(54, 5)
    expect(g.push(20, 20, 1, o)).toBe(0)
    expect([o.x, o.z]).toEqual([20, 20])
  })
  test('a ball in the air is only in what reaches its height, and a big one is told of what stands a cell away', () => {
    const g = solidGrid([{ x: 0, z: 0, w: 4, d: 4, top: 1 }, { x: 30, z: 0, w: 4, d: 4, base: 6 }]), t = withTrunks(g, null)
    expect([g.hit(0, 0, .3), g.hit(0, 0, .3, 1.2), g.hit(0, 0, .3, 3), g.hit(30, 0, .3, 3), g.hit(30, 0, .3, 6)]).toEqual([true, true, false, false, true])
    expect(withTrunks(g, { count: 0, push: () => 0, hit: () => false }).hit(0, 0, .3, 3)).toBe(false); expect(t).toBe(g)
    // (cells of 16: the wall's edge is at 13.9, the body 2.4 wide stands past 16)
    expect(solidGrid([{ x: 13.4, z: 8, w: 1, d: 1 }]).hit(16.1, 8, 2.4)).toBe(true)
  })
  test('a slow frame does not take a runner through a thin wall', () => {
    for (let z = 1; z < 1.9; z += .1) {
      const env = envOf({ solids: [{ x: 0, z: 0, w: 20, d: .4 }] }), me = createWalker(0, z, 0)
      run(20, () => walkStep(me, { f: 1, s: 0, run: true }, .1, env)); expect(me.z).toBeGreaterThan(0)
    }
  })
  test('nobody is put down in a parked car', () => {
    const car = { x: 0, y: 0, z: 0, hx: 1, hz: 0, half: 1.4, hw: .9, vx: 0, vz: 0 }, env = { ...envOf(), standing: (x, z, y, r, out) => { out.push(car) } }
    const at = freeSpot(env, 0, 0, WALKER.r); expect(Math.hypot(at.x, at.z)).toBeGreaterThan(1)
  })
})

describe('the surface', () => {
  // a bridge 10 up over ground at 0, along x from 0 to 40, 6 wide
  const deck = Object.assign([[0, 0], [40, 0]], {})
  deck[0].y = 10; deck[1].y = 10
  const s = createSurface({ ground: flat, roads: [{ line: deck, w: 6 }] })
  test('the deck is underfoot only for one coming at its height', () => {
    expect(s.at(20, 0, 10.4)).toBe(10)
    expect(s.at(20, 0, 2)).toBe(0)
    expect(s.at(20, 5, 11)).toBe(0)
    expect(s.deck(10, 20, 0)).toBe(true)
    expect(s.deck(0, 20, 0)).toBe(false)
  })
})

describe('the road\'s surface at speed (issue #323)', () => {
  // a road climbing 10 % along x, its points 1.5 apart (shorter than it is wide, as the motorway's are), 11 wide
  const climb = () => { const line = []; for (let x = 0; x <= 300; x += 1.5) line.push(Object.assign([x, 0], { y: x * .1 })); return { line, w: 11 } }
  test('a climbing road is a smooth slope underfoot, not a staircase', () => {
    const s = createSurface({ ground: () => -5, roads: [climb()] })
    for (let x = 10; x < 290; x += .37) for (const z of [0, 2, -4.5]) expect(s.at(x, z)).toBeCloseTo(x * .1, 9)
  })
  test('at a joint between a bridge\'s segments the deck is underfoot, not the road under it', () => {
    // (the deck bends at x 50; a point just outside the bend is beside neither of its segments, but beside the road below)
    const deck = { line: [Object.assign([0, 0], { y: 8 }), Object.assign([50, 0], { y: 8 }), Object.assign([100, 30], { y: 8 })], w: 10 }
    const below = { line: [Object.assign([52, -40], { y: 0 }), Object.assign([52, 40], { y: 0 })], w: 8 }
    const s = createSurface({ ground: () => 0, roads: [deck, below] })
    expect(s.at(51, -3, 9)).toBe(8)
    expect(s.at(51, -3, 2)).toBe(0)
  })
  test('a junction\'s asphalt on a bridge is underfoot past the roads\' own widths, but not for one under it', () => {
    const over = [-20, 20].map(x => Object.assign([x, 0], { y: 6 }))
    const shapes = { n: { trims: { a: 0 }, fills: [{ c: [0, 0, 6], pts: [[-9, -9, 6], [9, -9, 6], [9, 9, 6], [-9, 9, 6]] }] } }, o = {}
    const s = createSurface({ ground: flat, roads: [{ line: over, w: 6 }], shapes })
    expect(s.at(7, 7, 6.4, o)).toBeCloseTo(6)
    expect(o.surface).toBe('asphalt')
    expect(s.at(7, 7, 1)).toBe(0)
    expect(s.at(12, 7, 6.4)).toBe(0)
    createSurface({ ground: flat, roads: [{ line: over, w: 6 }], shapes, segments: { a: { type: 'grus' } } }).at(7, 7, 6.4, o)
    expect(o.surface).toBe('gravel')
  })
  test('a road in a cutting is underfoot, not the ground it is cut through; one far under the ground is not', () => {
    const road = y => ({ line: [Object.assign([-20, 0], { y }), Object.assign([20, 0], { y })], w: 6 })
    expect(createSurface({ ground: () => 5, roads: [road(3.6)] }).at(0, 0, 4)).toBeCloseTo(3.6)
    expect(createSurface({ ground: () => 5, roads: [road(3.6)] }).at(0, 5, 4)).toBe(5)
    expect(createSurface({ ground: () => 5, roads: [road(0)] }).at(0, 0, 4)).toBe(5)
  })
  test('over a change of grade at 200 km/h the car rises smoothly and the camera more smoothly still', () => {
    // flat, then 12 % up from x 100: a corner in the road's line, as where the motorway goes onto a bridge
    const line = []
    for (let x = 0; x <= 400; x += 2) line.push(Object.assign([x, 0], { y: x < 100 ? 0 : (x - 100) * .12 }))
    const env = envOf({ roads: [{ line, w: 11 }], bounds: null }), car = createCar(10, 0, 0, 0), cam = createChase()
    car.v = 200 / KMH
    const ys = [], cs = []
    for (let i = 0; i < 300; i++) {
      driveStep(car, { f: 1, s: 0 }, DT, env); chaseStep(cam, car, DT, env)
      ys.push(car.y); cs.push(cam.base)
    }
    // (the change of vertical speed frame to frame, and the change of that: the road's corner asks 41 units/s × 12 % =
    // 4.9 units/s more of it at once; the car takes it over a few frames, the camera over more)
    const most = a => Math.max(...a.slice(2).map((v, i) => Math.abs(v - 2 * a[i + 1] + a[i])))
    const jerk = a => Math.max(...a.slice(3).map((v, i) => Math.abs(v - 3 * a[i + 2] + 3 * a[i + 1] - a[i])))
    expect(most(ys)).toBeLessThan(4.9 * DT / 4)
    expect(most(cs)).toBeLessThan(most(ys) * .6)
    expect(jerk(cs)).toBeLessThan(jerk(ys) * .4)
    // up the grade both follow it, the car on the road and the camera with no lag left
    expect(car.y).toBeCloseTo((car.x - 100) * .12, 1)
    expect(cam.base).toBeCloseTo(car.y, 1)
  })
})

describe('walking', () => {
  test('W walks the way the walker faces, A and D to the side, Shift runs', () => {
    const env = envOf(), me = createWalker(0, 0, 0, 0)
    run(60, () => walkStep(me, { f: 1, s: 0 }, DT, env))
    // (yaw 0 faces -z)
    expect(me.z).toBeCloseTo(-WALKER.speed, 3); expect(me.x).toBeCloseTo(0, 5)
    const run2 = createWalker(0, 0, 0, Math.PI / 2)
    run(60, () => walkStep(run2, { f: 1, s: 0, run: true }, DT, env))
    expect(run2.x).toBeCloseTo(-WALKER.run, 3)
    const side = createWalker(0, 0, 0, 0)
    run(60, () => walkStep(side, { f: 0, s: 1 }, DT, env))
    expect(side.x).toBeCloseTo(WALKER.speed, 3)
  })
  test('a house stops the walker: it slides along the wall but never into it', () => {
    const env = envOf({ solids: [{ x: 0, z: -10, w: 8, d: 6, a: 0 }] }), me = createWalker(0, 0, 0, 0)
    run(300, () => {
      walkStep(me, { f: 1, s: 0 }, DT, env)
      expect(env.solids.hit(me.x, me.z, WALKER.r * .99)).toBe(false)
    })
    expect(me.z).toBeCloseTo(-7 + WALKER.r, 2)
    // (at an angle it slides along the wall)
    const sl = createWalker(-1, 0, 0, -.5)
    run(150, () => { walkStep(sl, { f: 1, s: 0 }, DT, env); expect(env.solids.hit(sl.x, sl.z, WALKER.r * .99)).toBe(false) })
    expect(sl.z).toBeCloseTo(-7 + WALKER.r, 2)
    expect(sl.x).toBeGreaterThan(2)
  })
  test('deep water and the board\'s edge stop the walker', () => {
    const env = envOf({ water: x => x > 5, bounds: { x0: -500, z0: -500, x1: 500, z1: 3 } })
    const me = createWalker(0, 0, 0, -Math.PI / 2)
    run(200, () => walkStep(me, { f: 1, s: 0 }, DT, env))
    expect(me.x).toBeLessThanOrEqual(5)
    expect(me.x).toBeGreaterThan(4.5)
    const edge = createWalker(0, 0, 0, Math.PI)
    run(200, () => walkStep(edge, { f: 1, s: 0 }, DT, env))
    expect(edge.z).toBeLessThanOrEqual(3)
  })
  test('the walker follows the ground up a gentle slope and stops at a cliff', () => {
    const hill = (x, _z) => x < 10 ? 0 : x < 20 ? (x - 10) * .3 : x < 21 ? 3 + (x - 20) * 20 : 23
    const env = envOf({ ground: hill }), me = createWalker(0, 0, 0, -Math.PI / 2)
    run(600, () => walkStep(me, { f: 1, s: 0 }, DT, env))
    expect(me.x).toBeGreaterThan(19)
    expect(me.x).toBeLessThan(20.2)
    expect(me.y).toBeCloseTo(hill(me.x, 0), 5)
    expect(me.blocked).toBe(true)
  })
  test('a free spot is found next to a house, not in it or in the water', () => {
    const env = envOf({ solids: [{ x: 0, z: 0, w: 10, d: 10, a: .3 }], water: (_x, z) => z > 4 })
    const p = freeSpot(env, 0, 0, WALKER.r)
    expect(env.solids.hit(p.x, p.z, WALKER.r)).toBe(false)
    expect(p.z).toBeLessThanOrEqual(4)
  })
})

describe('driving', () => {
  test('a walker facing yaw gets into a car heading the same way', () => {
    for (const yaw of [0, 1, -2.5]) {
      const h = carHeading(yaw)
      expect(Math.cos(h)).toBeCloseTo(-Math.sin(yaw), 9); expect(-Math.sin(h)).toBeCloseTo(-Math.cos(yaw), 9)
      expect(walkerYaw(h)).toBeCloseTo(yaw, 9)
    }
  })
  test('gas accelerates towards the top speed, slower as it nears it; the brake stops it; holding S reverses', () => {
    const env = envOf({ bounds: null }), car = createCar(0, 0, 0, 0)
    run(60, () => driveStep(car, { f: 1, s: 0 }, DT, env))
    const v1 = car.v
    expect(v1 * KMH).toBeCloseTo(23, 0); expect(car.x).toBeGreaterThan(1.3)
    run(60, () => driveStep(car, { f: 1, s: 0 }, DT, env))
    expect(car.v - v1).toBeGreaterThan(v1) // the pedal was still building up in the first second
    run(6000, () => driveStep(car, { f: 1, s: 0 }, DT, env))
    expect(car.v).toBeLessThanOrEqual(CAR.top)
    expect(car.v).toBeGreaterThan(CAR.top * .9)
    // braking from top speed takes under 7.2 seconds, and stops rather than reversing at once
    let n = 0
    while (car.v > 0 && n < 600) { driveStep(car, { f: -1, s: 0 }, DT, env); n++ }
    expect(n * DT).toBeGreaterThan(5)
    expect(n * DT).toBeLessThan(7.2)
    expect(car.v).toBe(0)
    run(240, () => driveStep(car, { f: -1, s: 0 }, DT, env))
    expect(car.v).toBeLessThan(0); expect(car.v).toBeGreaterThanOrEqual(-CAR.back)
    expect(carAccel(1, -3)).toBe(CAR.brake)
  })
  test('at top speed it still stops at a thin wall, in long frames too', () => {
    const env = envOf({ bounds: null, solids: [{ x: 40, z: 0, w: .5, d: 20, a: 0 }] }), car = createCar(0, 0, 0, 0)
    car.v = CAR.top
    for (let i = 0; i < 40; i++) driveStep(car, { f: 1, s: 0 }, .05, env)
    expect(car.x).toBeLessThan(40)
  })
  test('at speed the steering asks no more sideways grip than the tyres have', () => {
    for (const kmh of [80, 120, 200, 380]) {
      const v = kmh / KMH, r = CAR.wheelbase / Math.tan(steerMax(v))
      expect(v * v / r).toBeLessThanOrEqual(CAR.grip + 1e-9)
    }
    // (slow, the lock is as it was)
    expect(steerMax(3)).toBeCloseTo(CAR.steer / (1 + 3 / CAR.steerV), 9)
  })
  test('let go, it rolls to a stop', () => {
    const env = envOf(), car = createCar(0, 0, 0, 0)
    car.v = 10
    run(900, () => driveStep(car, { f: 0, s: 0 }, DT, env))
    expect(car.v).toBe(0)
  })
  test('steering turns it left on A and right on D, and less the faster it goes', () => {
    expect(steerMax(0)).toBe(CAR.steer)
    expect(steerMax(CAR.top)).toBeLessThan(steerMax(10))
    expect(steerMax(10)).toBeLessThan(steerMax(2))
    const env = envOf()
    const left = createCar(0, 0, 0, 0); left.v = 8
    run(30, () => driveStep(left, { f: 1, s: -1 }, DT, env))
    expect(left.h).toBeGreaterThan(0); expect(left.z).toBeLessThan(0)
    const right = createCar(0, 0, 0, 0); right.v = 8
    run(30, () => driveStep(right, { f: 1, s: 1 }, DT, env))
    expect(right.h).toBeLessThan(0)
    // the turning circle is wider at speed: the same 2 s of full lock turns it through less at 25 than the lock
    // allows at 8 would make it
    const radius = v => { const c = createCar(0, 0, 0, 0); c.v = v; run(120, () => { driveStep(c, { f: 0, s: -1 }, DT, env); c.v = v }); return v * 2 / c.h }
    expect(radius(25)).toBeGreaterThan(radius(8) * 1.5)
  })
  test('a house stops the car; it never ends up inside one, whatever the angle', () => {
    for (const a of [0, .4, -.9]) {
      const env = envOf({ solids: [{ x: 30, z: 0, w: 6, d: 12, a }] }), car = createCar(0, 0, 0, 0)
      run(400, () => {
        driveStep(car, { f: 1, s: 0 }, DT, env)
        const fx = Math.cos(car.h), fz = -Math.sin(car.h)
        expect(env.solids.hit(car.x + fx * CAR.axle, car.z + fz * CAR.axle, CAR.r * .95)).toBe(false)
        expect(env.solids.hit(car.x - fx * CAR.axle, car.z - fz * CAR.axle, CAR.r * .95)).toBe(false)
      })
      expect(car.x).toBeLessThan(30)
    }
    // head on, it stops dead (or bounces back a little)
    const env = envOf({ solids: [{ x: 30, z: 0, w: 6, d: 40, a: 0 }] }), car = createCar(0, 0, 0, 0)
    car.v = 20
    run(120, () => driveStep(car, { f: 0, s: 0 }, DT, env))
    expect(car.x).toBeLessThan(27 - CAR.axle)
    expect(car.v).toBeLessThanOrEqual(0)
  })
  test('the car doesn\'t climb a slope too steep, drive onto ice or off a bridge', () => {
    const wall = x => x < 20 ? 0 : (x - 20) * 1.5
    const env = envOf({ ground: wall }), car = createCar(0, 0, 0, 0)
    run(600, () => driveStep(car, { f: 1, s: 0 }, DT, env))
    expect(car.x).toBeLessThan(21.5)
    const gentle = x => x < 20 ? 0 : (x - 20) * .3
    const up = createCar(0, 0, 0, 0), env2 = envOf({ ground: gentle })
    run(600, () => driveStep(up, { f: 1, s: 0 }, DT, env2))
    expect(up.x).toBeGreaterThan(60)
    expect(up.y).toBeCloseTo(gentle(up.x), 0)
    const lake = { ...envOf({ water: x => x > 20 }), ice: true }, wet = createCar(0, 0, 0, 0)
    run(600, () => driveStep(wet, { f: 1, s: 0 }, DT, lake))
    expect(wet.x + CAR.wheelbase / 2).toBeLessThanOrEqual(20)
    // a bridge over the lake: across it on its deck, at its height, and never off its side
    const line = [[0, 0], [100, 0]]; line[0].y = 0; line[1].y = 0
    const deck = [[20, 0], [60, 0]]; deck[0].y = 4; deck[1].y = 4
    const ramp = [[0, 0], [20, 0], [60, 0], [80, 0]]; ramp[0].y = 0; ramp[1].y = 4; ramp[2].y = 4; ramp[3].y = 0
    const br = envOf({ water: x => x > 25 && x < 55, roads: [{ line: ramp, w: 6 }] }), over = createCar(0, 0, 0, 0)
    run(600, () => { driveStep(over, { f: 1, s: 0 }, DT, br); if (over.x > 30 && over.x < 50) expect(over.y).toBeCloseTo(4, 1) })
    expect(over.x).toBeGreaterThan(80)
    const off = createCar(40, 0, 4, -Math.PI / 2)
    run(300, () => driveStep(off, { f: 1, s: 0 }, DT, br))
    expect(Math.abs(off.z)).toBeLessThan(3 + CAR.axle)
    expect(off.y).toBeCloseTo(4, 1)
  })
  test('a short kink too steep for the open ground is climbed on a road', () => {
    const kink = x => x < 0 ? 0 : Math.min(2.3, x * .9), pts = [-20, 0, 2.3 / .9, 30].map(x => Object.assign([x, 0], { y: kink(x) }))
    const go = e => { const car = createCar(-6, 0, 0, 0); for (let i = 0; i < 240; i++) driveStep(car, { f: car.v < 5 ? 1 : 0, s: 0 }, DT, e); return car.x }
    expect(go(envOf({ ground: (x, z) => Math.abs(z) < 3 ? kink(x) - .1 : 0, roads: [{ line: pts, w: 7 }] }))).toBeGreaterThan(5)
    expect(go(envOf({ ground: kink, roads: [] }))).toBeLessThan(2)
  })
  test('the walker gets out by the driver\'s door (the left), or the right if that is blocked', () => {
    const env = envOf(), car = createCar(0, 0, 0, 0)
    // (heading 0: nose to +x, the left to -z)
    expect(exitSpot(car, env).z).toBeLessThan(0)
    const env2 = envOf({ solids: [{ x: 0, z: -3, w: 10, d: 2, a: 0 }] })
    expect(exitSpot(car, env2).z).toBeGreaterThan(0)
  })
})

describe('the follow camera', () => {
  test('it sits close behind the car and looks past it', () => {
    const env = envOf(), car = createCar(0, 0, 0, 0), cam = createChase()
    chaseStep(cam, car, DT, env)
    expect(cam.x).toBeCloseTo(-CHASE.back, 5); expect(cam.y).toBeCloseTo(CHASE.up, 5); expect(cam.z).toBeCloseTo(0, 5)
    expect(cam.tx).toBeGreaterThan(0)
    // (it catches up as the car moves, never left far behind)
    for (let i = 0; i < 120; i++) { car.x += 30 * DT; chaseStep(cam, car, DT, env) }
    expect(car.x - cam.x).toBeLessThanOrEqual(CHASE.back * 1.6 + 1e-6)
  })
  test('at speed the car stays put on screen however uneven the frames are', () => {
    // (the camera eased after the car's place lagged by a distance that depended on the frame's length: a long frame
    // among short ones jerked the car on screen)
    const env = envOf({ bounds: null }), dts = [1 / 60, 1 / 30, 1 / 144, 1 / 60, .05, 1 / 60, 1 / 90]
    const back = {}
    for (const kmh of [100, 200]) {
      const car = createCar(0, 0, 0, .3), cam = createChase()
      car.v = kmh / KMH
      chaseStep(cam, car, DT, env)
      const off = () => [cam.x - car.x, cam.y - car.y, cam.z - car.z, cam.tx - car.x, cam.tz - car.z]
      const first = off()
      for (let i = 0; i < 200; i++) {
        const dt = dts[i % dts.length]
        car.x += Math.cos(car.h) * car.v * dt; car.z -= Math.sin(car.h) * car.v * dt
        chaseStep(cam, car, dt, env)
        off().forEach((d, j) => expect(d).toBeCloseTo(first[j], 9))
      }
      back[kmh] = Math.hypot(first[0], first[2])
    }
    // a little further back at top speed
    expect(back[200]).toBeGreaterThan(back[100] + .5)
  })
  test('it swings round behind the car as it turns, smoothly', () => {
    const env = envOf(), car = createCar(0, 0, 0, 0), cam = createChase()
    chaseStep(cam, car, DT, env)
    car.h = 1
    chaseStep(cam, car, DT, env)
    expect(cam.yaw).toBeGreaterThan(0); expect(cam.yaw).toBeLessThan(.2)
    run(240, () => chaseStep(cam, car, DT, env))
    expect(cam.yaw).toBeCloseTo(1, 4)
    // (the short way round, across ±π)
    car.h = 3.1; cam.yaw = -3.1
    chaseStep(cam, car, DT, env)
    expect(cam.yaw).toBeLessThan(-3.1)
  })
  test('a hill coming between pulls it in smoothly, not a step at a time, and it eases back out', () => {
    const car = createCar(0, 0, 0, 0), cam = createChase()
    let prev = null
    for (let i = 0; i <= 40; i++) {
      // (the hill's edge creeping towards the car, from 6 behind it to 4)
      const edge = -6 + i * .05, hill = envOf({ ground: x => x < edge ? 5 : 0 })
      chaseStep(cam, car, DT, hill)
      if (prev !== null) expect(Math.abs(cam.x - prev)).toBeLessThan(.12)
      prev = cam.x
    }
    expect(cam.x).toBeGreaterThan(-4.05)
    // the hill gone: back out over a while, not at once
    const open = envOf()
    chaseStep(cam, car, DT, open)
    expect(cam.x).toBeGreaterThan(-4.5)
    run(120, () => chaseStep(cam, car, DT, open))
    expect(cam.x).toBeCloseTo(-CHASE.back, 5)
  })
  test('a wall or a hill between it and the car pulls it in', () => {
    const env = envOf({ solids: [{ x: -4, z: 0, w: 1, d: 20, a: 0 }] }), car = createCar(0, 0, 0, 0), cam = createChase()
    chaseStep(cam, car, DT, env)
    expect(cam.x).toBeGreaterThan(-3.5)
    const hill = envOf({ ground: x => x < -2 ? 5 : 0 }), cam2 = createChase()
    chaseStep(cam2, car, DT, hill)
    expect(cam2.x).toBeGreaterThan(-2.5)
  })
})

describe('between the map and first person', () => {
  test('where a ray meets the ground', () => {
    const hit = rayGround({ x: 0, y: 10, z: 0 }, { x: 1, y: -1, z: 0 }, () => 2)
    expect(hit.x).toBeCloseTo(8, 3); expect(hit.y).toBe(2)
    expect(rayGround({ x: 0, y: 10, z: 0 }, { x: 0, y: 1, z: 0 }, () => 0, 100)).toBeNull()
  })
  test('back on the map, the camera stands back facing the way the walker did', () => {
    const v = mapViewFrom(0, 0, 0, 0, 40, .9)
    // (yaw 0 faces -z: the camera stands back at +z)
    expect(v.z).toBeGreaterThan(30); expect(v.y).toBeGreaterThan(20); expect(v.x).toBeCloseTo(0, 9)
  })
})

describe('on the real map', () => {
  // (built in beforeAll, not when the file loads: the map changes shared tables until restoreMap puts them back)
  let M, town, L, solids, surface, env, open
  beforeAll(() => {
    M = mainMap(); town = mainTown(M); L = M.L
    solids = solidGrid(town.allHouses)
    surface = createSurface({ ground: L.height, roads: L.roads, segments: M.N.segs, shapes: L.net.shapes })
    env = { solids, surface, water: (x, z) => M.water(x, z) && -L.height(x, z) > .5, bounds: { x0: M.S.x0 + 4, z0: M.S.z0 + 4, x1: M.S.x1 - 4, z1: M.S.z1 - 4 } }
    // houses with open ground round them, to walk and drive into
    open = town.houses.filter(h => h.w > 6 && h.d > 6 && !env.water(h.x, h.z)).slice(0, 40)
  })
  test('every house is solid', () => {
    expect(solids.count).toBe(town.allHouses.length)
    for (const h of town.allHouses.slice(0, 200)) expect(solids.hit(h.x, h.z, .1)).toBe(true)
  })
  test('walking or driving straight at a house from any side never gets inside it', () => {
    let tried = 0
    for (const h of open) for (const side of [0, 1, 2, 3]) {
      const a = h.a + side * Math.PI / 2, far = Math.max(h.w, h.d) / 2 + 12
      const sx = h.x + Math.sin(a) * far, sz = h.z + Math.cos(a) * far
      if (solids.hit(sx, sz, 2) || env.water(sx, sz)) continue
      tried++
      const me = createWalker(sx, sz, L.height(sx, sz), a)
      for (let i = 0; i < 400; i++) walkStep(me, { f: 1, s: 0, run: true }, DT, env)
      expect(inside(h, me.x, me.z)).toBe(false)
      const car = createCar(sx, sz, L.height(sx, sz), carHeading(a))
      for (let i = 0; i < 400; i++) driveStep(car, { f: 1, s: 0 }, DT, env)
      expect(inside(h, car.x, car.z)).toBe(false)
    }
    expect(tried).toBeGreaterThan(40)
  })
  test('the walker and the car stay on the ground along a long road, never under it', () => {
    const road = L.roads.filter(r => r.line.length > 20).sort((a, b) => b.line.length - a.line.length)[0]
    const [a, b] = road.line
    const h = Math.atan2(-(b[1] - a[1]), b[0] - a[0])
    const car = createCar(a[0], a[1], surface.at(a[0], a[1], a.y + 1), h)
    for (let i = 0; i < 300; i++) {
      driveStep(car, { f: 1, s: 0 }, DT, env)
      expect(car.y).toBeGreaterThanOrEqual(L.height(car.x, car.z) - .3)
    }
  })
  test('every junction\'s asphalt is underfoot, on the bridges too', () => {
    const holes = []
    for (const [id, sh] of Object.entries(L.net.shapes)) for (const [a, b, c] of nodeTriangles(sh)) for (const [u, v] of [[1 / 3, 1 / 3], [.8, .1], [.1, .8], [.1, .1]]) {
      const [x, z, y] = [0, 1, 2].map(k => a[k] * u + b[k] * v + c[k] * (1 - u - v))
      if (Math.abs(surface.at(x, z, y + .05) - y) > .1 && surface.at(x, z, y + .05) < y) holes.push([id, x, z])
    }
    expect(holes).toEqual([])
  })
  // (it stopped as at a cliff's edge at the inner corner, where the asphalt reaches past both roads' widths)
  test('the car turns off Tjusterby\'s bridge on to a ramp up over the motorway, cutting the corner', () => {
    // (v121's south ramp junction: from 14 out on the bridge to 14 down the westbound ramp, inside the corner)
    const car = createCar(1121.9, 632, 9.2, -Math.PI / 2), way = [[1120.6, 637.5], [1118, 641.3], [1113.8, 643.3], [1107.2, 645.4]]
    let k = 0, stops = 0
    for (let i = 0; i < 900 && k < way.length; i++) {
      const [x, z] = way[k], want = Math.atan2(-(z - car.z), x - car.x) - car.h
      driveStep(car, { f: car.v < 3 ? 1 : 0, s: Math.max(-1, Math.min(1, -4 * Math.atan2(Math.sin(want), Math.cos(want)))) }, DT, env)
      if (car.blocked) stops++
      if (Math.hypot(x - car.x, z - car.z) < 1.8) k++
    }
    expect(stops).toBe(0)
    expect(k).toBe(way.length)
    expect(car.y).toBeGreaterThan(7)
  })
  // (whether (x, z) is inside house h)
  function inside(h, x, z) {
    const dx = x - h.x, dz = z - h.z, c = Math.cos(h.a), s = Math.sin(h.a)
    return Math.abs(c * dx - s * dz) < h.w / 2 && Math.abs(s * dx + c * dz) < h.d / 2
  }
})
