// Headless tests for zooming with the wheel (src/world/camera.js steadyZoom): run with `bun test`.
// The real MapControls, set up as world/index.js has them, on a stand-in for the canvas.
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three'
import { MapControls } from 'three/addons/controls/MapControls.js'
import { groundCamera, steadyZoom } from '../src/world/camera.js'

const W = 1200, H = 800
function setup(phi, dist = 300, steady = steadyZoom) {
  const on = {}
  const root = { addEventListener() {}, removeEventListener() {} }
  const el = { style: {}, clientWidth: W, clientHeight: H, ownerDocument: root, getRootNode: () => root, addEventListener: (t, f) => { on[t] = f }, removeEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: H }) }
  const camera = new THREE.PerspectiveCamera(36, W / H, .5, 20000), controls = steady(new MapControls(camera, el))
  Object.assign(controls, { enableDamping: true, dampingFactor: .09, minDistance: 8, maxDistance: 6500, maxPolarAngle: 1.42, minPolarAngle: .1, zoomToCursor: true, zoomSpeed: 1.2 })
  camera.position.setFromSpherical(new THREE.Spherical(dist, phi, .4))
  const step = () => { controls.update(); groundCamera(camera.position, controls.target, () => 0, 1 / 60, { min: 8, max: 6500 }); camera.updateMatrixWorld() }
  step()
  const wheel = (x, y, deltaY) => on.wheel({ clientX: x, clientY: y, deltaY, deltaMode: 0, ctrlKey: false, preventDefault() {} })
  return { camera, controls, step, wheel }
}

describe('zooming with the wheel', () => {
  for (const phi of [.3, .9, 1.25, 1.4]) for (const x of [40, W / 2, W - 40]) for (const dir of [-1, 1]) {
    test(`never turns the view: tilt ${phi}, cursor at x ${x}, ${dir < 0 ? 'in' : 'out'}`, () => {
      const { camera, controls, step, wheel } = setup(phi)
      const q = camera.quaternion.clone(), h = camera.position.distanceTo(controls.target)
      for (let i = 0; i < 60; i++) { if (i < 12) wheel(x, H * .6, 100 * dir); step(); expect(camera.quaternion.angleTo(q)).toBeLessThan(1e-3) }
      // it did zoom, the right way
      expect(Math.sign(camera.position.distanceTo(controls.target) - h)).toBe(dir)
    })
  }
  test('in, towards what is under the cursor: that stays put on the screen', () => {
    for (const phi of [.9, 1.3]) {
      const { camera, step, wheel } = setup(phi), x = W - 150, y = H * .7
      const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x / W * 2 - 1, 1 - y / H * 2), camera)
      const spot = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3())
      for (let i = 0; i < 8; i++) { wheel(x, y, -100); step() }
      const s = spot.project(camera)
      expect((s.x + 1) / 2 * W).toBeCloseTo(x, 0); expect((1 - s.y) / 2 * H).toBeCloseTo(y, 0)
    }
  })
  test('panning still goes along the ground', () => {
    const { controls, step } = setup(1.3)
    expect(controls.screenSpacePanning).toBe(false)
    step(); expect(controls.screenSpacePanning).toBe(false)
  })
})
