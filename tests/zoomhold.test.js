// The right mouse button held zooms the first-person view in (src/world/zoom.js), on the map (firstperson.js) as in the
// places: in while it is down, out when it is let go however that is told, and the mouse turns the view as much slower.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { FOV, createFirstPerson } from '../src/world/firstperson.js'
import { TIMES, createZoom, drawnIn } from '../src/world/zoom.js'

const size = fov => Math.tan(fov * Math.PI / 360)
function rig(o = {}) {
  const win = new EventTarget(), zoom = createZoom({ win, ...o })
  const mouse = (type, button = 0, buttons = 0) => win.dispatchEvent(Object.assign(new Event(type), { button, buttons }))
  const run = (n = 120, fov = 62, to) => { let f = fov; for (let i = 0; i < n; i++) { zoom.step(1 / 60); f = zoom.lens(fov, to) } return f }
  return { win, zoom, mouse, run }
}

describe('the zoom (zoom.js)', () => {
  test('in while the right button is held, eased, and out again', () => {
    const { zoom, mouse, run } = rig()
    expect(run(5)).toBe(62)
    mouse('mousedown', 2)
    const first = run(1)
    expect(first).toBeLessThan(62); expect(first).toBeGreaterThan(drawnIn(62))
    expect(size(62) / size(run())).toBeCloseTo(TIMES, 6)
    expect(zoom.turn).toBeCloseTo(1 / TIMES, 6)
    mouse('mouseup', 0); expect(zoom.on).toBe(true) // (the other button)
    mouse('mouseup', 2)
    expect(run()).toBe(62); expect(zoom.turn).toBe(1)
  })
  test('the other buttons do nothing, nor the right one where there is no view to zoom', () => {
    let may = false
    const { zoom, mouse } = rig({ may: () => may })
    mouse('mousedown', 2); expect(zoom.on).toBe(false)
    may = true
    mouse('mousedown', 0); mouse('mousedown', 1); expect(zoom.on).toBe(false)
    mouse('mousedown', 2); expect(zoom.on).toBe(true)
  })
  test('never stuck: let go outside the window, in another one, or as a menu opens', () => {
    const { win, zoom, mouse, run } = rig()
    mouse('mousedown', 2); mouse('mousemove', 0, 2); mouse('mousemove', 0, 3); expect(zoom.on).toBe(true)
    mouse('mousemove', 0, 1); expect(zoom.on).toBe(false)
    mouse('mousedown', 2); win.dispatchEvent(new Event('blur')); expect(zoom.on).toBe(false)
    mouse('mousedown', 2); zoom.drop(); expect(zoom.on).toBe(false)
    mouse('mousedown', 2); run(); zoom.reset(); expect(zoom.lens(62)).toBe(62)
  })
  test('kept while the captured mouse turns the view, also where the browser leaves the button out of its moves', () => {
    const { win, zoom, mouse, run } = rig()
    win.document = { pointerLockElement: {} }
    mouse('mousedown', 2); run()
    for (let i = 0; i < 20; i++) { mouse('mousemove', 0, 0); run(1) }
    expect(zoom.on).toBe(true); expect(zoom.lens(62)).toBeCloseTo(drawnIn(62), 9)
    mouse('mouseup', 2); expect(zoom.on).toBe(false)
    // (the mouse freed with the button down, and the button let go unseen)
    mouse('mousedown', 2); win.document.pointerLockElement = null; mouse('mousemove', 0, 0); expect(zoom.on).toBe(false)
  })
  test('a key may hold it too, whatever the mouse does; a place may say how far in', () => {
    const { zoom, mouse, run } = rig()
    zoom.hold(true); mouse('mousemove'); expect(zoom.on).toBe(true)
    expect(run(120, 68, 20)).toBe(20)
    zoom.hold(false); expect(run(120, 68, 20)).toBe(68)
  })
  test('at once for who wants less motion, and never past its ends in a long frame', () => {
    const calm = rig({ reduce: true }); calm.mouse('mousedown', 2)
    expect(calm.run(1)).toBeCloseTo(drawnIn(62), 9)
    const { zoom, mouse } = rig(); mouse('mousedown', 2); zoom.step(3)
    expect(zoom.lens(62)).toBeCloseTo(drawnIn(62), 9)
  })
})

test('on the map: on foot, at the wheel and outside the car, and back to the map\'s own lens', () => {
  const camera = new THREE.PerspectiveCamera(36), moves = [], noop = () => {}
  const { zoom, mouse } = rig()
  const olds = [document.addEventListener, globalThis.addEventListener]
  document.addEventListener = noop
  globalThis.addEventListener = (type, f) => { if (type === 'pointermove') moves.push(f) }
  let fp
  try {
    fp = createFirstPerson({
      scene: new THREE.Scene(), camera, keys: { held: new Set(), clear: noop }, hooks: {}, reduce: true, zoom, lock: { locked: true, want: noop },
      controls: { target: new THREE.Vector3(), update: noop }, el: { addEventListener: noop }, letGo: noop, ground: () => 0, water: () => false,
      roads: () => [], segments: () => ({}), solids: () => [], bounds: null, weather: { wet: 0 }, winter: () => 0, night: () => 0, fov: f => { camera.fov = f },
    })
  } finally { [document.addEventListener, globalThis.addEventListener] = olds }
  const run = () => { for (let i = 0; i < 120; i++) fp.frame(1 / 60) }
  const turned = () => { const { yaw } = fp.state().me; for (const f of moves) f({ movementX: 100, movementY: 0 }); return Math.abs(fp.state().me.yaw - yaw) }
  fp.setCars({ m5: null, supra: { x: 2, z: 0, h: Math.PI / 2 } })
  fp.enter(0, 0); run()
  expect(camera.fov).toBe(FOV.walk)
  const far = turned()
  mouse('mousedown', 2); run()
  expect(camera.fov).toBeCloseTo(drawnIn(FOV.walk), 6)
  expect(turned()).toBeCloseTo(far / TIMES, 6)
  fp.toggleCar(); run()
  expect(camera.fov).toBeCloseTo(drawnIn(FOV.cockpit), 6)
  // (at the road, not the dashboard)
  expect(camera.getWorldDirection(new THREE.Vector3()).y).toBeCloseTo(0, 2)
  fp.toggleView(); run()
  expect(camera.fov).toBeCloseTo(drawnIn(FOV.drive), 6)
  fp.leave(true)
  expect(camera.fov).toBe(36); expect(zoom.on).toBe(false)
})
