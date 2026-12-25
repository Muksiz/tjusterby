// Headless tests for the grass and grain the player's cars press down (world/pressed.js): the floor's plane follows the
// car, and only a car standing in the plants' own scene presses. That the plants' shaders have it: webgpu-materials.test.js. Run with `bun test`.
import '../scripts/lib/canvas-stub.js'
import { beforeEach, describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { PRESS, pressPlants, pressedSlots } from '../src/world/pressed.js'
import { createCockpit } from '../src/assets/vehicles/cockpit.js'
import { CAR_SIZE } from '../src/world/vehicles.js'

const scene = new THREE.Scene()
const car = (x, y, z, h = 0, pitch = 0, roll = 0) => { const m = new THREE.Group(); m.position.set(x, y, z); m.rotation.set(-roll, h, pitch); scene.add(m); return m }
// what the shader does with a point, from the same uniforms
function pressedY(x, y, z) {
  for (const { at: { value: a }, plane: { value: p } } of pressedSlots) {
    const dx = x - a.x, dz = z - a.y, out = Math.max(Math.abs(dx * a.z + dz * a.w) - PRESS.half, Math.abs(dz * a.z - dx * a.w) - PRESS.side)
    y += (Math.min(y, p.x + dx * p.y + dz * p.z) - y) * (1 - THREE.MathUtils.smoothstep(out, 0, PRESS.soft))
  }
  return y
}
// a point of the car's own (metres ahead, over the wheels' foot, to the right) on the map
const of = (m, ...p) => new THREE.Vector3(...p).applyEuler(m.rotation).add(m.position)
beforeEach(() => pressPlants([null, null], scene))

describe('the grass under a car', () => {
  test('is down on the floor from nose to tail, and whole beside the car', () => {
    const m = car(40, 5, -30, .7)
    pressPlants([m, null], scene)
    for (const ahead of [-2.2, 0, 2.6]) for (const side of [-.9, 0, .9]) { const p = of(m, ahead, 0, side); expect(pressedY(p.x, 6.5, p.z)).toBeCloseTo(5 + PRESS.floor) }
    for (const [ahead, side] of [[-3, 0], [3.4, 0], [0, 1.5], [0, -1.5]]) { const p = of(m, ahead, 0, side); expect(pressedY(p.x, 6.5, p.z)).toBe(6.5) }
    // (what doesn't reach the floor is left as it is)
    expect(pressedY(40, 5.05, -30)).toBe(5.05)
  })
  test('never comes through the floor on a hill, whichever way the car leans', () => {
    for (const [h, pitch, roll] of [[.7, .35, 0], [2.5, -.3, .2], [-1.9, .1, -.35]]) {
      const m = car(-12, 9, 70, h, pitch, roll), up = new THREE.Vector3(0, 1, 0).applyEuler(m.rotation)
      pressPlants([null, m], scene)
      for (const ahead of [-2, 0, 2.3]) for (const side of [-.85, 0, .85]) {
        const p = of(m, ahead, 0, side), y = pressedY(p.x, p.y + 1.4, p.z)
        expect(new THREE.Vector3(p.x, y, p.z).sub(m.position).dot(up)).toBeCloseTo(PRESS.floor * up.y)
      }
    }
  })
  test("the floor it is held to is under both cars' cabins", () => {
    for (const kind of ['m5', 'supra']) {
      const b = new THREE.Box3().setFromObject(createCockpit(kind).group)
      expect(b.min.y * CAR_SIZE).toBeGreaterThan(PRESS.floor)
      expect(b.max.x * CAR_SIZE).toBeLessThan(PRESS.mid + PRESS.half)
      expect(b.min.x * CAR_SIZE).toBeGreaterThan(PRESS.mid - PRESS.half)
    }
  })
  test('both cars press at once, and it rises again when a car has gone', () => {
    const a = car(0, 0, 0), b = car(20, 0, 0)
    pressPlants([a, b], scene)
    expect([pressedY(0, 1, 0), pressedY(20, 1, 0), pressedY(10, 1, 0)].map(y => +y.toFixed(3))).toEqual([PRESS.floor, PRESS.floor, 1])
    a.position.x = 50
    pressPlants([a, b], scene)
    expect(pressedY(0, 1, 0)).toBe(1)
  })
  test('a car that is hidden, on the other board, in the air or on its roof leaves it alone', () => {
    const m = car(0, 0, 0)
    m.visible = false; pressPlants([m, null], scene); expect(pressedY(0, 1, 0)).toBe(1)
    m.visible = true; pressPlants([m, null], new THREE.Scene()); expect(pressedY(0, 1, 0)).toBe(1)
    m.position.y = 3; pressPlants([m, null], scene); expect(pressedY(0, 1, 0)).toBe(1)
    m.position.y = 0; m.rotation.x = Math.PI; pressPlants([m, null], scene); expect(pressedY(0, 1, 0)).toBe(1)
  })
})
