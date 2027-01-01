// Näste's van, bicycle and truck on the map (world/walk.js, world/m5drive.js, oil/oilhaul.js) and their models
// (assets/vehicles/nasterides.js): how each drives, the trailer behind the truck, and what firstperson.js asks of a model.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import {
  BIKE_CAR, CAR_SPECS, CHASE, KMH, SIZES, TRUCK_CAR, TRUCK_CHASE, VAN_CAR, chaseStep, createCar, createChase, createSurface, driveStep, solidGrid, standCar,
} from '../src/world/walk.js'
import { driveKey } from '../src/world/m5drive.js'
import { angleOf, behind } from '../src/world/oil/oilhaul.js'

const DT = 1 / 60, H = TRUCK_CAR.H
const field = (list = [], more = {}) => ({ surface: createSurface({ ground: () => 0 }), solids: solidGrid(list), water: () => false, bounds: null, ...more })
const start = (kind, env, h = 0) => { const c = createCar(0, 0, 0, h, kind); standCar(c, env); return c }
const run = (env, c, input, secs, each) => { for (let t = 0; t < secs; t += DT) { driveStep(c, { f: 0, s: 0, ...input }, DT, env); each?.(c, t) } return c }
const timeTo = (kind, kmh) => { const env = field(), c = start(kind, env); let at = Infinity; run(env, c, { f: 1 }, 60, (c, t) => { if (at === Infinity && c.v * KMH >= kmh) at = t }); return at }
const point = (c, d) => { const o = { x: 0, z: 0 }; behind(c, H, d, 0, o); return o }

describe('how they drive', () => {
  test('the truck is the slowest off the mark and tops at 90, the van goes faster and the bicycle is no car', () => {
    const supra = timeTo('supra', 60), van = timeTo('van', 60), truck = timeTo('truck', 60)
    expect(supra).toBeLessThan(van); expect(van * 2).toBeLessThan(truck); expect(truck).toBeLessThan(30)
    const top = kind => { const env = field(); return run(env, start(kind, env), { f: 1 }, 70).v * KMH }
    expect(top('truck')).toBeCloseTo(90, 0); expect(top('van')).toBeGreaterThan(120); expect(top('bike')).toBeLessThan(45)
  })
  test('the truck needs much longer to stop than the Supra', () => {
    const stop = kind => { const env = field(), c = start(kind, env); while (c.v * KMH < 60) driveStep(c, { f: 1, s: 0 }, DT, env); const x = c.x; while (c.v > 0) driveStep(c, { f: -1, s: 0 }, DT, env); return c.x - x }
    expect(stop('truck')).toBeGreaterThan(stop('supra') * 1.8)
  })
  test('the van rocks out of a bend, the bicycle leans into it', () => {
    const lean = kind => { const env = field(), c = start(kind, env); run(env, c, { f: 1 }, 4); let sway = 0, lean = 0; run(env, c, { f: .4, s: -1 }, 2, c => { sway = Math.abs(c.sway) > Math.abs(sway) ? c.sway : sway; lean = c.lean }); return { sway, lean } }
    expect(Math.abs(lean('van').sway)).toBeGreaterThan(.04); expect(Math.abs(lean('bike').lean)).toBeGreaterThan(.2); expect(lean('bike').sway).toBe(0)
  })
  test('E and Q are their lamps and horn, not cruise control', () => {
    for (const kind of ['van', 'truck', 'bike']) {
      const { box } = createCar(0, 0, 0, 0, kind), was = !!box.lights
      driveKey(box, 'KeyE'); expect(!!box.lights).toBe(!was)
      const n = box.honks; driveKey(box, 'KeyQ'); expect(box.honks).toBe(n + 1); expect(box.cruise).toBe(0)
    }
  })
  test('nothing the bicycle runs into wrecks it', () => {
    const env = field([{ x: 40, z: 0, w: 2, d: 20 }]), c = run(env, start('bike', env), { f: 1 }, 15)
    expect(c.x).toBeLessThan(40); expect(c.crashed).toBe(false); expect(c.damage.total).toBe(0)
  })
})

describe('the trailer', () => {
  test('straight on it runs behind, in a bend it cuts the corner, and after it it is straight again', () => {
    const env = field(), c = start('truck', env)
    run(env, c, { f: 1 }, 5); expect(angleOf(c)).toBeCloseTo(0, 6)
    let most = 0; run(env, c, { f: .2, s: -1 }, 4, c => { most = Math.max(most, Math.abs(angleOf(c))) })
    expect(most).toBeGreaterThan(.2); expect(most).toBeLessThanOrEqual(H.most)
    run(env, c, { f: 1 }, 10); expect(Math.abs(angleOf(c))).toBeLessThan(.05)
  })
  test('its wheels never go sideways', () => {
    const env = field(), c = start('truck', env)
    run(env, c, { f: 1 }, 4)
    let x = c.tx, z = c.tz
    run(env, c, { f: .3, s: 1 }, 4, c => { const dx = c.tx - x, dz = c.tz - z; expect(Math.abs(dx * Math.sin(c.th) + dz * Math.cos(c.th))).toBeLessThan(.01); x = c.tx; z = c.tz })
  })
  test('backed too far round it stops, and comes out again ahead', () => {
    const env = field(), c = start('truck', env)
    run(env, c, { f: -1, s: 1 }, 20)
    expect(Math.abs(angleOf(c))).toBeGreaterThan(1); expect(Math.abs(angleOf(c))).toBeLessThanOrEqual(H.most + 1e-6)
    const { x, z } = c; run(env, c, { f: 1 }, 6); expect(Math.hypot(c.x - x, c.z - z)).toBeGreaterThan(4); expect(Math.abs(angleOf(c))).toBeLessThan(.3)
  })
  test('it is not dragged through what the tractor went clear of', () => {
    // (a post on the inside of the bend)
    const env = field([{ x: 5, z: -4.2, r: .5 }]), c = start('truck', env)
    let touched = false
    run(env, c, { f: .6 }, 3)
    run(env, c, { f: .4, s: -1 }, 6, c => { for (const d of H.body) { const p = point(c, d); expect(env.solids.hit(p.x, p.z, H.r * .9)).toBe(false); if (env.solids.hit(p.x, p.z, H.r * 1.05)) touched = true } })
    expect(touched).toBe(true)
  })
  test('it stands where it was left, and one that can\'t be is straightened', () => {
    const c = createCar(10, 20, 0, 1, 'truck', 1.4); expect(c.th).toBe(1.4); expect(createCar(10, 20, 0, 1, 'truck', 4).th).toBe(1); expect(createCar(10, 20, 0, 1, 'truck').th).toBe(1)
    // (as a body in the traffic's way, its middle is where it is)
    const m = point(c, (H.tail - H.nose) / 2); expect(c.haul.x).toBeCloseTo(m.x, 6); expect(c.haul.z).toBeCloseTo(m.z, 6); expect(SIZES[c.haul.kind].half * 2).toBeCloseTo(H.tail + H.nose, 6)
    for (const k of ['supra', 'van', 'bike']) expect(createCar(0, 0, 0, 0, k).haul).toBeUndefined()
  })
  test('on a slope it lies along the ground', () => {
    const env = field([], { surface: createSurface({ ground: x => x * .1 }) }), c = start('truck', env)
    expect(c.tp).toBeCloseTo(Math.atan(.1), 2); expect(c.ty).toBeCloseTo(c.tx * .1, 1)
  })
  test('a car it hits is shoved, and it hardly feels it', () => {
    const hit = kind => { const other = { x: 60, y: 0, z: 0, hx: 0, hz: 1, half: 2, hw: 1, vx: 0, vz: 0, mass: 1, kind: 'car' }, knocks = [], env = field([], { vehicles: [other], onVehicleHit: (v, nx, nz, k) => knocks.push(k) }), c = start(kind, env); run(env, c, { f: 1 }, 40, () => { if (knocks.length) other.x = 1e4 }); return { c, knocks } }
    const truck = hit('truck'), supra = hit('supra')
    expect(truck.knocks.length).toBeGreaterThan(0); expect(truck.c.crashed).toBe(false); expect(supra.c.crashed).toBe(true)
  })
  test('the camera behind it sees over all of it', () => {
    const env = field(), c = start('truck', env), cam = chaseStep(createChase(), c, 0, env, TRUCK_CHASE), tail = point(c, H.tail)
    expect(cam.x).toBeLessThan(tail.x - 2); expect(cam.y).toBeGreaterThan(3)
    expect(chaseStep(createChase(), start('van', env), 0, env, CHASE).x).toBeGreaterThan(cam.x)
  })
})

describe('the models', async () => {
  const { RIDES } = await import('../src/assets/vehicles/nasterides.js'), THREE = await import('three/webgpu')
  test('each has what the map asks of a car, its wheels on the ground', () => {
    for (const [kind, C] of [['van', VAN_CAR], ['bike', BIKE_CAR], ['truck', TRUCK_CAR]]) {
      const m = RIDES[kind](), u = m.userData, k = C.size ?? .9
      expect(u.ride).toBe(kind); expect(u.exterior).toBeTruthy(); expect(u.hull).toBeTruthy(); expect(u.flare).toHaveLength(2)
      if (kind !== 'bike') { expect(u.wheels).toHaveLength(4); for (const w of u.wheels) expect(Math.min(...C.wheels.slice(0, 2).map(x => Math.abs(x - w.position.x * k)))).toBeLessThan(.02) }
      m.scale.setScalar(k); u.tilt(createCar(0, 0, 0, 0, kind)); m.updateMatrixWorld(true)
      expect(Math.abs(new THREE.Box3().setFromObject(u.haul ?? u.hull).min.y)).toBeLessThan(.25)
    }
    expect(Object.keys(RIDES).every(k => CAR_SPECS[k])).toBe(true)
  })
  test('the truck has the colour it is given, and can be given another', async () => {
    const { paintMat } = await import('../src/assets/vehicles/parts.js'), { tankerPaint } = await import('../src/assets/vehicles/tanker.js')
    const m = RIDES.truck(6), worn = i => { let n = 0; m.traverse(o => { if (o.material === paintMat(tankerPaint(i))) n++ }); return n }
    expect([worn(6), worn(0)]).toEqual([1, 0]); m.userData.repaint(3); expect([worn(6), worn(3), m.userData.paint]).toEqual([0, 1, 3])
  })
  test('parked at home it has its colour too, and the next one\'s when another has been brought', async () => {
    const { buildParkedCar } = await import('../src/assets/home/parkedcars.js'), { tankerPaint } = await import('../src/assets/vehicles/tanker.js')
    const g = await buildParkedCar({ plain: o => new THREE.MeshStandardNodeMaterial(o), light: m => m }, 'truck', 7), worn = () => { const s = new Set(); g.traverse(o => { if (o.isMesh) s.add(o.material.color?.getHex()) }); return s }
    expect([worn().has(tankerPaint(7)), worn().has(tankerPaint(3))]).toEqual([true, false])
    g.userData.repaint(3); expect([worn().has(tankerPaint(7)), worn().has(tankerPaint(3))]).toEqual([false, true])
  })
  test('the trailer swings with the truck, whatever way that points', () => {
    const m = RIDES.truck(), c = createCar(5, 7, 0, 2, 'truck', 2.6), e = new THREE.Vector3()
    m.scale.setScalar(TRUCK_CAR.size); m.position.set(c.x, c.y, c.z); m.rotation.set(-c.roll, c.h, c.pitch); m.userData.tilt(c); m.updateMatrixWorld(true)
    m.userData.haul.localToWorld(e.set(-H.axle / TRUCK_CAR.size, 0, 0))
    expect(e.x).toBeCloseTo(c.tx, 3); expect(e.z).toBeCloseTo(c.tz, 3)
  })
})
