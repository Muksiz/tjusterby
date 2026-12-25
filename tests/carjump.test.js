// Up on the cars on foot (src/world/walk.js, carride.js): what a jump and a crouch-jump take, standing on what is parked, gliding
// off what moves, down again unhurt; and that the heights are those of the models (vehicletops.js)
import '../scripts/lib/canvas-stub.js'
import { afterAll, describe, expect, test } from 'bun:test'
import * as THREE from 'three'
import { mainBoard, restoreMap } from '../scripts/lib/mainmap.js'
import { WALKER, createSurface, createWalker, solidGrid, walkStep } from '../src/world/walk.js'
import { topAt } from '../src/world/carride.js'
import { BOX, CAR_SIZE, MODELS, parkedBox, roadTops } from '../src/world/vehicles.js'
import { geometryTops, modelTops, parkedCars } from '../src/world/vehicletops.js'
import { ROAD_MODELS, carParts } from '../src/assets/vehicles/car.js'
import { BODY, createClimber, createEnv, stepClimber, withVehicles } from '../src/world/oil/oilwalk.js'
import { createSite } from '../src/world/oil/oilkit.js'
import { KINDS, createRides } from '../src/world/oil/oildrive.js'
import { PARKED, TRUCK, createTrucks } from '../src/world/oil/oiltrucks.js'
import { LOTS } from '../src/world/oil/oilplan.js'
import { VANS } from '../src/world/oil/oilstands.js'
import { buildVan } from '../src/assets/oil/van.js'
import { bufGeometry } from '../src/assets/oil/geometry.js'
import { lastbil } from '../src/assets/vehicles/tanker.js'
import { rng } from '../src/world/geo.js'

afterAll(restoreMap)
const DT = 1 / 60, TOP = roadTops(1), ROOF = Math.max(...TOP.y), BONNET = topAt(TOP, 1.4)
// a car at (0, 0), its nose to +x, going v
const carAt = (o = {}) => ({ x: 0, y: 0, z: 0, hx: 1, hz: 0, half: 2.07, hw: .855, vx: 0, vz: 0, mass: 1, kind: 'car', ref: {}, tops: TOP, ...o })
const envOf = (vehicles, ground = () => 0) => ({ solids: solidGrid([]), surface: createSurface({ ground }), water: () => false, bounds: { x0: -500, z0: -500, x1: 500, z1: 500 }, vehicles })
// walks from (x, z) with yaw for secs, a jump at the start; the cars move on
function go(env, me, { f = 1, run = false, jump = true, tuck = false, secs = 1.5, dt = DT, each } = {}) {
  let top = me.y, landed = false
  for (let t = 0; t < secs; t += dt) {
    for (const c of env.vehicles) { c.x += c.vx * dt; c.z += c.vz * dt }
    walkStep(me, { f, s: 0, run, jump: jump && t < .05, crouch: tuck && t > .05 && t < .8 }, dt, env)
    top = Math.max(top, me.y + me.legs.h); landed ||= me.legs.landed
    each?.(me, t)
  }
  return { me, top, landed }
}
const beside = x => createWalker(x, 1.5, 0, 0)

describe('a parked car', () => {
  test('walked into it stops one; a jump takes one up on the bonnet, a crouch-jump on the roof', () => {
    const env = envOf([carAt()])
    const w = go(env, beside(1.4), { jump: false }).me; expect(w.y).toBe(0); expect(w.z).toBeGreaterThan(.855 + WALKER.r - .02)
    expect(go(env, beside(1.4), { secs: .45 }).me.y).toBeCloseTo(BONNET, 1)
    // (a plain jump is too low for the roof)
    expect(go(env, beside(-.3), { secs: .45 }).me.y).toBe(0)
    expect(go(env, beside(-.3), { secs: .5, tuck: true }).me.y).toBeCloseTo(ROOF, 1)
  })
  test('every road car takes a plain jump up on its bonnet, at any frame rate', () => {
    for (let i = 0; i < ROAD_MODELS.length; i++) for (const dt of [1 / 30, 1 / 60, 1 / 144]) {
      const T = roadTops(i), { me } = go(envOf([carAt({ tops: T })]), beside(T.front - .6), { secs: .45, dt })
      expect([ROAD_MODELS[i].name, dt, me.y > .5]).toEqual([ROAD_MODELS[i].name, dt, true])
    }
  })
  test('one stands still there, walks up the windscreen to the roof and off the boot, down unhurt', () => {
    const env = envOf([carAt()]), me = createWalker(1.4, 0, BONNET, Math.PI / 2)
    me.aboard = { y: BONNET, base: 0, vx: 0, vz: 0 }
    go(env, me, { f: 0, jump: false, secs: 2 }); expect(me.x).toBe(1.4); expect(me.y).toBeCloseTo(BONNET, 5); expect(me.legs.up).toBe(false)
    let high = 0; const { landed } = go(env, me, { jump: false, secs: 2, each: m => { high = Math.max(high, m.y) } })
    expect(high).toBeCloseTo(ROOF, 5); expect(me.x).toBeLessThan(TOP.back - WALKER.r + .05); expect(me.y).toBe(0); expect(landed).toBe(true)
    // (on one's feet, and off again at once)
    const x = me.x; go(env, me, { jump: false, secs: .5 }); expect(x - me.x).toBeGreaterThan(1)
  })
  test('on a slope it leans with the road', () => {
    const env = envOf([carAt({ rise: .1 })], x => x * .1), me = createWalker(1.4, 0, BONNET + .14, 0)
    me.aboard = { y: me.y, base: 0, vx: 0, vz: 0 }
    go(env, me, { f: 0, jump: false, secs: .5 }); expect(me.y).toBeCloseTo(BONNET + .14, 2)
  })
  test('the eyes never leap on the way up and over', () => {
    const env = envOf([carAt()]), me = beside(.9); let was = me.eyeY, worst = 0
    go(env, me, { run: true, tuck: true, secs: 2, each: m => { worst = Math.max(worst, Math.abs(m.eyeY - was)); was = m.eyeY } })
    expect(worst).toBeLessThan(.2)
  })
})

describe('a moving car', () => {
  test('goes on from under one: off it before long, on the ground, unhurt, and at rest', () => {
    for (const v of [2, 6, 14, 25]) for (const tuck of [false, true]) {
      const c = carAt({ vx: v }), env = envOf([c]), T = TOP, me = createWalker(1, 0, topAt(T, 1), 0)
      me.aboard = { y: me.y, base: 0, vx: v, vz: 0 }
      const { landed } = go(env, me, { f: 0, jump: false, tuck, secs: 5 })
      expect([v, me.y, me.legs.up, landed]).toEqual([v, 0, false, true]); expect(me.aboard).toBe(null)
      const x = me.x; expect(x).toBeGreaterThan(1); expect(c.x + T.back).toBeGreaterThan(x)
      go(env, me, { f: 0, jump: false, secs: .5 }); expect(me.x).toBe(x)
    }
  })
  test('one cannot keep up with it by running on its roof', () => {
    const env = envOf([carAt({ vx: 14 })]), me = createWalker(0, 0, ROOF, -Math.PI / 2)
    me.aboard = { y: ROOF, base: 0, vx: 14, vz: 0 }
    go(env, me, { run: true, jump: false, secs: 2 }); expect(me.y).toBe(0)
  })
  test('jumped on from the roadside', () => {
    const c = carAt({ x: -1.2, vx: 5 }), env = envOf([c]); let up = 0
    const { me } = go(env, beside(1.2), { tuck: true, secs: 3, f: .6, each: m => { if (m.aboard && !m.legs.up) up++ } })
    expect(up).toBeGreaterThan(3); expect(me.y).toBe(0)
  })
  test('a car that sets off takes nobody along', () => {
    const c = carAt(), env = envOf([c]), me = createWalker(0, 0, ROOF, 0); me.aboard = { y: ROOF, base: 0, vx: 0, vz: 0 }
    go(env, me, { f: 0, jump: false, secs: 1 }); expect(me.y).toBeCloseTo(ROOF, 5)
    go(env, me, { f: 0, jump: false, secs: 5, each: () => { c.vx = Math.min(12, c.vx + 6 * DT) } }); expect(me.y).toBe(0)
  })
})

describe('the heights', () => {
  test('are the models\': a box as it is, an end that is not there left out', () => {
    const T = geometryTops([new THREE.BoxGeometry(2, 1, 1).translate(0, .5, 0), new THREE.BoxGeometry(1, 2, 1).translate(-.5, 1, 0)], 2, .5, .5)
    expect(T.back).toBeCloseTo(-.5, 1); expect(T.front).toBeCloseTo(.5, 1); expect(topAt(T, -.3)).toBeCloseTo(1, 5); expect(topAt(T, .3)).toBeCloseTo(.5, 5)
  })
  test('a road car has a bonnet lower than its roof; a bus is flat on top', () => {
    for (let i = 0; i < ROAD_MODELS.length; i++) { const T = roadTops(i), roof = Math.max(...T.y); expect(roof).toBeGreaterThan(1.1); expect(roof).toBeLessThan(1.5); expect(topAt(T, T.front - .5)).toBeLessThan(roof - .3) }
    const o = MODELS.buss(0), T = modelTops(o, ...BOX.buss, o.scale.x); expect(topAt(T, 0)).toBeGreaterThan(2); expect(topAt(T, 0)).toBeLessThan(2.5)
  })
  test('the cars parked by the streets are found where they are drawn', () => {
    const s = new THREE.Scene(), g = new THREE.Group(); g.position.set(100, 3, 50); g.rotation.y = Math.PI / 2; s.add(g)
    g.add(carParts([{ x: 4, y: 0, z: 0, ry: 0, s: CAR_SIZE, color: 0xffffff }]))
    const P = parkedCars(s, parkedBox), out = P.near(100, 46, 3, .35, []); expect(P.count).toBe(1); expect(out).toHaveLength(1)
    expect(out[0]).toMatchObject({ x: expect.closeTo(100, 5), y: 3, z: expect.closeTo(46, 5), hx: expect.closeTo(0, 5), hz: expect.closeTo(-1, 5) })
    expect(P.near(100, 60, 3, .35, [])).toHaveLength(0); g.visible = false; expect(P.near(100, 46, 3, .35, [])).toHaveLength(0)
  })
  test('the traffic has them, each vehicle its own', () => {
    const { vehicles } = mainBoard(); vehicles.update(0, 0, true)
    const c = vehicles.carsOn().find(c => !c.model), b = vehicles.nearVehicles(c.x, c.z, c.y, .35, []).find(o => o.ref === c)
    expect(b.topsOf(b)).toBe(roadTops(c.mi))
    for (const F of [vehicles.trucks, vehicles.buses]) {
      const o = F.list.map(v => v.obj).find(o => o.visible && o.scale.x > .5); if (!o) continue
      const b = vehicles.nearVehicles(o.position.x, o.position.z, o.position.y, .35, []).find(q => q.obj === o)
      const T = b.topsOf(b); expect(Math.max(...T.y)).toBeGreaterThan(2); expect(Math.max(...T.y)).toBeLessThan(3); expect(b.topsOf(b)).toBe(T)
    }
  })
})

describe('the refinery\'s vans and tankers', () => {
  // (a flat, empty place with them)
  const flat = () => { const s = createSite(); s.chunk('t'); return createEnv(s, () => 0) }
  const yard = () => {
    const env = flat(), rides = createRides({ env }), trucks = createTrucks({ rnd: rng(4) }), q = rides.list.find(q => q.kind === 'van')
    for (const o of rides.list) if (o !== q) o.x = 1e5
    Object.assign(q.home, { x: 500, z: 0, h: 0 }); rides.park(q)
    withVehicles(env, [trucks, { push: (x, z, y, r, o, foot) => rides.push(x, z, y, r, o, rides.on, foot), under: rides.under }])
    return { env, rides, trucks, q }
  }
  const walk = (env, me, { f = 1, run = false, jump = true, tuck = false, secs = 1.5, each } = {}) => {
    let landed = false
    for (let t = 0; t < secs; t += DT) { each?.(me); landed ||= stepClimber(me, { f, run, jump: jump && t < .05, crouch: tuck && t > .05 && t < .7 }, DT, env) === 'land' }
    return { me, landed }
  }
  const at = { ...VANS[0] }; afterAll(() => Object.assign(VANS[0], at))

  test('a van: not walked through, a jump on to its bonnet, up the windscreen to its roof and off it at the back', () => {
    const { env } = yard(), start = () => createClimber({ x: 502.3, z: 1.9, y: 0, yaw: 0 })
    const w = walk(env, start(), { jump: false }).me; expect(w.y).toBe(0); expect(w.z).toBeGreaterThan(KINDS.van.wide + BODY.r - .02)
    const { me } = walk(env, start(), { secs: .6 }); expect(me.y).toBeGreaterThan(.95); expect(me.y).toBeLessThan(1.4)
    walk(env, me, { f: 0, jump: false, secs: 1 }); const [x, y] = [me.x, me.y]; walk(env, me, { f: 0, jump: false, secs: 1 }); expect([me.x, me.y]).toEqual([x, y])
    me.yaw = Math.PI / 2; let high = 0
    const { landed } = walk(env, me, { jump: false, secs: 3, each: m => { high = Math.max(high, m.y) } })
    expect(high).toBeCloseTo(2.31, 1); expect(me.x).toBeLessThan(500 - KINDS.van.half); expect(me.y).toBe(0); expect(landed).toBe(true)
  })
  test('a tanker parked holds one who comes down on it, one that drives does not', () => {
    const { env, trucks } = yard(), l = LOTS[PARKED[0]], m = (l.z0 + l.z1) / 2
    const me = createClimber({ x: l.x, z: m - 3, y: TRUCK.tank }); walk(env, me, { f: 0, secs: 2 }); expect(me.y).toBeCloseTo(TRUCK.tank, 5)
    const t = trucks.list.find(t => !t.out && !t.loading), on = createClimber({ x: t.tx + Math.cos(t.th) * 4, z: t.tz - Math.sin(t.th) * 4, y: TRUCK.tank })
    walk(env, on, { f: 0, jump: false, secs: .1 }); expect(on.y).toBeCloseTo(TRUCK.tank, 5)
    const { landed } = walk(env, on, { f: 0, jump: false, secs: 14, each: () => trucks.update(DT) }); expect(on.y).toBe(0); expect(landed).toBe(true)
  })
  test('their heights are the models\'', () => {
    const v = buildVan(), V = geometryTops([...v.body, v.glass].filter(b => b.m).map(bufGeometry), 2.7, .4)
    for (let u = -2.4; u < 2.5; u += .2) expect(Math.abs(topAt(V, u) - topAt(KINDS.van.tops, u))).toBeLessThan(.12)
    const m = lastbil(0), tail = m.userData.trailer, tank = modelTops(tail, 9, 1, 1.35); tail.removeFromParent()
    const cab = modelTops(m, 7.5, 1, 1.35); expect(topAt(tank, -5)).toBeCloseTo(TRUCK.tank, 1); expect(topAt(cab, 8.5)).toBeCloseTo(TRUCK.cab, 1)
  })
})
