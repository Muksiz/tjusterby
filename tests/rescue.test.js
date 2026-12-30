// A car that can't get on (src/world/rescue.js, walk.js, firstperson.js): what counts as stuck, where on the road it is
// stood again, that a wreck comes back whole at the wheel, and that no car comes from nowhere.
import '../scripts/lib/canvas-stub.js'
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { createFirstPerson } from '../src/world/firstperson.js'
import { RECOVER, STUCK, createStuck, recoverFrom, roadSpot } from '../src/world/rescue.js'
import { CRASH, KMH, createCar, createSurface, driveStep, solidGrid } from '../src/world/walk.js'

const DT = 1 / 60
const line = (pts, w = 6, y = 0) => ({ w, line: pts.map(([x, z]) => Object.assign([x, z], { y, w })) })

describe('stuck', () => {
  const drive = (s, secs, f, at = { x: 0, z: 0 }, hand = false) => { let r = false; for (let t = 0; t < secs; t += .1) r = s.step(.1, at, f, hand) || r; return r }
  test('gas and reverse both tried in vain', () => {
    const s = createStuck()
    expect(drive(s, 3, 1)).toBe(false)
    expect(drive(s, STUCK.each + .2, -1)).toBe(true)
  })
  test('not by gas alone against a wall, standing still, or a start being staged', () => {
    expect(drive(createStuck(), 60, 1)).toBe(false)
    expect(drive(createStuck(), 60, 0)).toBe(false)
    const s = createStuck()
    drive(s, 10, 1, undefined, true)
    expect(drive(s, 10, -1, undefined, true)).toBe(false)
  })
  test('nor once it has got somewhere', () => {
    const s = createStuck()
    drive(s, 3, 1)
    expect(drive(s, 2, -1, { x: -3, z: 0 })).toBe(false)
  })
})

describe('the place on the nearest road', () => {
  const road = line([[-50, 10], [0, 10], [50, 10]]), far = line([[-50, 60], [50, 60]])
  test('on the nearest one, in the right-hand lane, facing the way the car went', () => {
    const east = roadSpot([far, road], 5, 0, .4), west = roadSpot([far, road], 5, 0, Math.PI - .4)
    expect(east.x).toBeCloseTo(5, 5); expect(east.h).toBeCloseTo(0, 5); expect(east.z).toBeCloseTo(11.5, 5)
    expect(Math.abs(west.h)).toBeCloseTo(Math.PI, 5); expect(west.z).toBeCloseTo(8.5, 5)
  })
  test('where a car has room, and so far off as it is asked to be', () => {
    expect(roadSpot([far, road], 5, 0, 0, (x, z) => z > 30).z).toBeGreaterThan(55)
    const s = roadSpot([road], -25, 10, 0, undefined, 5)
    expect(Math.hypot(s.x + 25, s.z - 10)).toBeGreaterThan(4.9)
  })
  test('none without a road that has a height', () => {
    expect(roadSpot([], 0, 0, 0)).toBe(null)
    expect(roadSpot([{ w: 6, line: [[0, 0], [10, 0]] }], 0, 0, 0)).toBe(null)
  })
})

test('a battered car is not wrecked by a small bump, but by a hard one', () => {
  const hit = kmh => {
    const env = { solids: solidGrid([{ x: 8, z: 0, w: 2, d: 20, a: 0 }]), surface: createSurface({ ground: () => 0 }), water: null, bounds: null }
    const car = createCar(0, 0, 0, 0); car.damage.total = .99; car.v = kmh / KMH
    for (let i = 0; i < 120; i++) driveStep(car, { f: 0, s: 0 }, DT, env)
    return car
  }
  expect(hit(CRASH.minKmh + 4).crashed).toBe(false)
  expect(hit(CRASH.bumpKmh + 25).crashed).toBe(true)
})

describe('the player and their cars', () => {
  const node = () => ({ addEventListener() {}, removeEventListener() {}, requestPointerLock() {} })
  const keep = { add: globalThis.addEventListener, doc: document.addEventListener }
  beforeAll(() => { globalThis.addEventListener = () => {}; document.addEventListener = () => {} })
  afterAll(() => { globalThis.addEventListener = keep.add; document.addEventListener = keep.doc })
  function setup({ solids = [], fade = null, ...extra } = {}) {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1.6), held = new Set(), told = [], roads = [line([[-200, 20], [0, 20], [200, 20]])]
    const fp = createFirstPerson({
      scene, camera, controls: { target: new THREE.Vector3(), enabled: true, minDistance: 8, update() {} }, el: node(), reduce: true, hooks: { onWalk: s => told.push(s) }, keys: { held, fast: false, clear() { held.clear() } },
      ground: () => 0, water: () => false, roads: () => roads, segments: () => ({}), solids: () => solids, bounds: { x0: -5000, z0: -5000, x1: 5000, z1: 5000 },
      weather: { wet: 0 }, winter: () => 0, night: () => 0, board: () => 'main', between: () => false, fade, letGo() {}, rect: () => ({ left: 0, top: 0, width: 800, height: 500 }), fov: f => { camera.fov = f }, ...extra,
    })
    const run = secs => { for (let t = 0; t < secs; t += DT) fp.frame(DT) }
    return { fp, scene, held, told, run }
  }
  const shown = scene => scene.children.filter(o => o.userData.kind === 'mycar' && o.visible)

  test('no car comes from nowhere: only one that stands near is got into', () => {
    const { fp, told, scene } = setup()
    fp.enter(0, 0); fp.toggleCar()
    expect(fp.mode).toBe('walk'); expect(fp.near).toBe(null)
    fp.setCars({ m5: { x: 40, z: 0, h: 0 }, supra: null })
    fp.frame(DT); fp.toggleCar()
    expect(fp.mode).toBe('walk'); expect(shown(scene).length).toBe(1)
    fp.leave(true); fp.enter(40, 2.2); fp.frame(DT)
    expect(fp.near).toBe('m5'); expect(told.at(-1).near).toBe('m5')
    fp.toggleCar(); fp.frame(DT)
    expect(fp.driven.kind).toBe('m5'); expect(fp.near).toBe(null)
  })

  test('both stand where they were left, seen from above too, and one is solid to the other', () => {
    const { fp, scene, held, run } = setup()
    fp.setCars({ m5: { x: 0, z: 0, h: 0 }, supra: { x: 14, z: 0, h: 0 } })
    expect(shown(scene).length).toBe(2)
    expect(fp.drive('m5', true)).toBe(true)
    held.add('fwd'); run(6)
    expect(fp.cars().m5.x).toBeLessThan(13); expect(fp.cars().supra).toEqual({ x: 14, z: 0, h: 0, board: 'main' })
    const at = fp.cars().m5
    fp.leave(true)
    expect(shown(scene).length).toBe(2); expect(fp.cars().m5).toEqual(at); expect(fp.carsHere).toEqual([])
    expect(fp.drive('supra', true)).toBe(true); expect(fp.driven.kind).toBe('supra')
  })

  test('a wreck fades out and stands whole on the nearest road, the player at its wheel', () => {
    const then = [], { fp, held, run } = setup({ solids: [{ x: 20, z: 0, w: 4, d: 24, a: 0 }], fade: f => then.push(f) })
    fp.setCars({ m5: { x: 0, z: 0, h: 0 }, supra: null }); fp.drive('m5', true)
    fp.driven.v = 110 / KMH; held.add('fwd'); run(2)
    expect(fp.mode).toBe('crash'); expect(fp.state().car.crashed).toBe(true)
    run(20)
    expect(then.length).toBe(1)
    then[0]()
    const c = fp.state().car
    expect(fp.mode).toBe('drive'); expect(c.crashed).toBe(false); expect(c.damage).toBe(0)
    expect(c.z).toBeCloseTo(21.5, 5); expect(c.h).toBeCloseTo(0, 5); expect(fp.cars().m5.x).toBe(c.x)
    held.add('fwd'); const x = c.x; run(1)
    expect(fp.state().car.x).toBeGreaterThan(x)
  })

  test('one first gets in to the view from inside, later to the last one chosen, and a crash gives back the view one had', () => {
    const { fp, held, run, told } = setup({ solids: [{ x: 20, z: 0, w: 4, d: 24, a: 0 }] })
    fp.setCars({ m5: { x: 0, z: 0, h: 0 }, supra: null })
    const crash = () => { fp.driven.v = 110 / KMH; held.add('fwd'); run(2); expect(fp.mode).toBe('crash'); expect(fp.cockpit).toBe(false); held.clear(); run(20); expect(fp.mode).toBe('drive') }
    fp.drive('m5', true); expect(fp.cockpit).toBe(true); expect(told.at(-1)).toMatchObject({ mode: 'drive', cockpit: true, carKind: 'm5' })
    crash(); expect(fp.cockpit).toBe(true)
    fp.leave(true); fp.setCars({ m5: { x: 0, z: 0, h: 0 }, supra: null }); fp.drive('m5', true)
    fp.toggleView(); expect(fp.cockpit).toBe(false)
    crash(); expect(fp.cockpit).toBe(false)
    // (as one last looked at it, C or a crash)
    fp.toggleCar(); fp.frame(DT); fp.toggleCar(); expect(fp.mode).toBe('drive'); expect(fp.cockpit).toBe(false)
  })

  test('left while it is wrecked, it is on the road all the same', () => {
    const { fp, held, run } = setup({ solids: [{ x: 20, z: 0, w: 4, d: 24, a: 0 }], fade: () => {} })
    fp.setCars({ m5: { x: 0, z: 0, h: 0 }, supra: null }); fp.drive('m5', true)
    fp.driven.v = 110 / KMH; held.add('fwd'); run(2); expect(fp.mode).toBe('crash')
    fp.leave(true)
    expect(fp.active).toBe(false); expect(fp.cars().m5.z).toBeCloseTo(21.5, 5)
    expect(fp.drive('m5', true)).toBe(true); expect(fp.state().car.crashed).toBe(false)
  })

  test('a car wedged in is got out, by trying both ways', () => {
    const wall = (x, z, w, d) => ({ x, z, w, d, a: 0 }), { fp, held, run } = setup({ solids: [wall(3.4, 0, 1, 8), wall(-3.4, 0, 1, 8), wall(0, 2, 8, 1), wall(0, -2, 8, 1)] })
    fp.setCars({ m5: { x: 0, z: 0, h: 0 }, supra: null }); fp.drive('m5', true)
    held.add('fwd'); run(3); expect(Math.abs(fp.state().car.x)).toBeLessThan(1.5)
    held.clear(); held.add('back'); run(3)
    expect(fp.state().car.z).toBeGreaterThan(15); expect(fp.mode).toBe('drive')
  })

  test('at a key press it stands on the nearest road, also out of the water, but not at speed nor on foot', () => {
    const { fp, held, run } = setup({ water: (x, z) => z < -8, level: (x, z) => z < -8 ? -.2 : -Infinity })
    fp.setCars({ m5: { x: 0, z: 0, h: 0 }, supra: null }); fp.drive('m5', true)
    fp.driven.v = (RECOVER.kmh + 20) / KMH; expect(fp.recover()).toBe(false)
    fp.driven.v = 0; expect(fp.recover()).toBe(true)
    const c = fp.state().car
    expect(c.z).toBeCloseTo(21.5, 5); expect(c.v).toBe(0); expect(fp.mode).toBe('drive')
    // (and once more without having got away: further on)
    expect(fp.recover()).toBe(true); const d = fp.state().car; expect(Math.hypot(d.x - c.x, d.z - c.z)).toBeGreaterThan(RECOVER.near)
    Object.assign(fp.driven, { x: 0, z: -14 }); run(.5); expect(fp.state().car.sunk).toBe(true)
    expect(fp.recover()).toBe(true); expect(fp.state().car).toMatchObject({ sunk: false, z: 21.5 })
    held.add('fwd'); const x = fp.state().car.x; run(1); expect(fp.state().car.x).toBeGreaterThan(x)
    held.clear(); fp.driven.v = 0; fp.toggleCar(); expect(fp.recover()).toBe(false)
  })
})

test('pressed again where it was just put, it goes further off; from anywhere else, to the nearest', () => {
  expect(recoverFrom({ x: 0, z: 0 }, null)).toBe(0); expect(recoverFrom({ x: 1, z: 1 }, { x: 0, z: 0 })).toBe(RECOVER.further); expect(recoverFrom({ x: 50, z: 0 }, { x: 0, z: 0 })).toBe(0)
})
