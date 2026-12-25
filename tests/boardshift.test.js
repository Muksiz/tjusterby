// First person as the world changes under it (src/world/firstperson.js shift): the walker, the car and the camera move
// with it, the car to the other scene; and out between the boards Esc cuts to the view it is given.
import '../scripts/lib/canvas-stub.js'
import { test, expect, beforeAll, afterAll } from 'bun:test'
import * as THREE from 'three/webgpu'
import { createFirstPerson } from '../src/world/firstperson.js'

const node = () => ({ addEventListener() {}, removeEventListener() {}, requestPointerLock() {} })
const keep = { add: globalThis.addEventListener, doc: document.addEventListener }
beforeAll(() => { globalThis.addEventListener = () => {}; document.addEventListener = () => {} })
afterAll(() => { globalThis.addEventListener = keep.add; document.addEventListener = keep.doc })

function setup(extra = {}) {
  const scenes = [new THREE.Scene(), new THREE.Scene()], W = { board: 0, away: null, walk: [] }
  const camera = new THREE.PerspectiveCamera(36, 1.6), controls = { target: new THREE.Vector3(), enabled: true, minDistance: 8, update() {} }
  camera.position.set(0, 40, 40); camera.lookAt(0, 0, 0)
  const roads = [[], []], held = new Set()
  const fp = createFirstPerson({
    camera, controls, el: node(), reduce: true, hooks: { onWalk: s => W.walk.push(s) }, keys: { held, fast: false, clear() { held.clear() } },
    get scene() { return scenes[W.board] }, ground: () => 0, water: () => false, roads: () => roads[W.board], segments: () => ({}), solids: () => [],
    bounds: { x0: -5000, z0: -5000, x1: 5000, z1: 5000 }, weather: { wet: 0 }, winter: () => 0, snowFall: () => 0, roadSnow: () => null, night: () => 0,
    board: () => W.board ? 'lovisa' : 'main', between: () => false, awayView: () => W.away, letGo() {}, rect: () => ({ left: 0, top: 0, width: 800, height: 500 }), fov: f => { camera.fov = f }, ...extra,
  })
  fp.setCars({ m5: { x: 2, z: 0, h: Math.PI / 2 }, supra: null })
  return { fp, scenes, W, camera, controls, held }
}

test('the car goes on as it was, in the other scene, (dx, dz) away', () => {
  const { fp, scenes, W, camera, controls, held } = setup()
  expect(fp.enter(0, 0)).toBe(true)
  fp.toggleCar(); held.add('fwd')
  for (let i = 0; i < 120; i++) fp.frame(1 / 60)
  const a = fp.state().car, eye = camera.position.clone().sub(new THREE.Vector3(a.x, a.y, a.z)), look = camera.quaternion.clone()
  expect(a.v).toBeGreaterThan(3); expect(scenes[0].children.some(o => o.userData.kind === 'mycar')).toBe(true)
  W.board = 1
  fp.shift(-1000, 250)
  const b = fp.state().car
  expect(b.x - a.x).toBeCloseTo(-1000, 6); expect(b.z - a.z).toBeCloseTo(250, 6); expect(b.v).toBe(a.v); expect(b.h).toBe(a.h)
  expect(fp.body.x).toBe(b.x); expect(fp.body.driving).toBe(true)
  expect(scenes[0].children.some(o => o.userData.kind === 'mycar')).toBe(false); expect(scenes[1].children.some(o => o.userData.kind === 'mycar')).toBe(true)
  // (the next frame: the camera as it stood to the car, a frame's drive apart)
  fp.frame(1 / 60)
  const c = fp.state().car
  expect(camera.position.clone().sub(new THREE.Vector3(c.x, c.y, c.z)).distanceTo(eye)).toBeLessThan(.1)
  expect(camera.quaternion.angleTo(look)).toBeLessThan(.02)
  expect(controls.target.distanceTo(camera.position)).toBeLessThan(10)
})

test('Esc between the boards cuts to the view given, and the car waits there, not out on the road', () => {
  const { fp, W, camera, controls } = setup({ reduce: false })
  fp.enter(0, 0); fp.toggleCar(); fp.frame(1 / 60)
  W.away = { target: new THREE.Vector3(700, 1, 20), pos: new THREE.Vector3(700, 90, 110) }
  fp.leave()
  expect(fp.active).toBe(false); expect(fp.body).toBe(null); expect(fp.cars().m5).toMatchObject({ x: 700, z: 20, board: 'main' })
  expect(camera.position.toArray()).toEqual([700, 90, 110]); expect(controls.target.toArray()).toEqual([700, 1, 20]); expect(controls.enabled).toBe(true)
  expect(W.walk.at(-1)).toBe(null)
})

test('by train the car stays behind, and first person goes on in the other scene', () => {
  const { fp, scenes, W, held } = setup()
  fp.enter(0, 0); fp.toggleCar(); held.add('fwd'); fp.frame(1 / 60); fp.leave(true)
  W.board = 1
  fp.travelled(); fp.forget(scenes[0])
  expect(fp.cars().m5.board).toBe('main'); expect(scenes[1].children.some(o => o.userData.kind === 'mycar' && o.visible)).toBe(false)
  expect(scenes[0].children.some(o => o.userData.kind === 'mycar')).toBe(false)
  fp.enter(50, 50); fp.toggleCar(); expect(fp.mode).toBe('walk')
  fp.leave(true); fp.setCars({ m5: { x: 50, z: 50, h: 0 }, supra: null }); fp.drive('m5', true); fp.frame(1 / 60)
  const m = scenes[1].children.find(o => o.userData.kind === 'mycar')
  expect(m.visible).toBe(true); expect(Math.hypot(m.position.x - 50, m.position.z - 50)).toBeLessThan(15)
})

test('put back where one was in a world just built: on foot, at the wheel in either view, and over the map', () => {
  const over = (leave, cars) => {
    const a = setup(); leave(a.fp); a.fp.frame(1 / 60)
    const kept = JSON.parse(JSON.stringify({ fp: a.fp.keep(), cars: a.fp.cars() })), b = setup()
    b.fp.setCars(cars ?? kept.cars)
    return { was: a.fp, kept: kept.fp, back: kept.fp && b.fp.putBack(kept.fp), now: b.fp }
  }
  let r = over(fp => { fp.enter(30, 40, 1.2, true); fp.look(0, -100) })
  expect(r.back).toBe(true); expect(r.now.state().me).toMatchObject({ x: 30, z: 40, yaw: 1.2, pitch: r.was.state().me.pitch })
  for (const inside of [true, false]) {
    r = over(fp => { fp.enter(0, 0); fp.toggleCar(); if (!inside) fp.toggleView() })
    expect(r.back).toBe(true); expect([r.now.mode, r.now.cockpit, r.now.carKind]).toEqual(['drive', inside, 'm5'])
    expect(r.now.state().car).toMatchObject({ x: 2, z: 0, h: Math.PI / 2, v: 0 })
  }
  // (no such car there: main.js then has the player come out as usual)
  expect(over(fp => { fp.enter(0, 0); fp.toggleCar() }, { m5: null, supra: null }).back).toBe(false)
  expect(setup().fp.keep()).toBe(null)
})
