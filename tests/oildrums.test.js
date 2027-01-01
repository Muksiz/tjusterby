// Warehouse 5's drums (assets/oil/drums.js) and its aisles (world/oil/oilstory.js): which of its shapes each pallet is drawn
// with, that none in the picture is left out, and that a grown-up walks upright down every aisle.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { buildDrums, shapeOf } from '../src/assets/oil/drums.js'
import { buildPlan } from '../src/world/oil/oilplan.js'
import { AISLES, DRUMS, STORE } from '../src/world/oil/oilstory.js'

const { site } = buildPlan({ story: true }), list = site.drums, count = () => set.group.children.reduce((n, m) => n + m.count, 0)
const set = buildDrums({ solid: new THREE.MeshBasicMaterial() }, list), floor = Math.min(...list.map(q => q.y))
const camera = (x, y, z, yaw, pitch = 0, fov = 66) => { const c = new THREE.PerspectiveCamera(fov, 16 / 9, .08, 900); c.position.set(x, floor + y, z); c.rotation.set(pitch, yaw, 0, 'YXZ'); c.updateMatrixWorld(); return c }
const EAST = -Math.PI / 2

describe('the drums', () => {
  test('four to a pallet, as many as the board by the door says', () => expect(list.length * 4).toBe(DRUMS))
  test('every pallet any part of which is in the picture is drawn, and those behind the eye are not', () => {
    for (const c of [camera(247, 1.7, 6.6, EAST), camera(262, 1.7, 12.6, .7), camera(282, 20, 31, .9, -1), camera(262, 1.7, 6.6, 0, 0, 20)]) {
      set.update(c)
      const seen = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)), box = new THREE.Box3(), at = new THREE.Matrix4(), p = new THREE.Vector3(), drawn = new Set()
      for (const m of set.group.children) for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, at); drawn.add(p.setFromMatrixPosition(at).toArray().map(v => v.toFixed(2)).join()) }
      const inView = list.filter(q => seen.intersectsBox(box.set(new THREE.Vector3(q.x - .62, q.y, q.z - .62), new THREE.Vector3(q.x + .62, q.y + 1.03, q.z + .62))))
      expect(inView.length).toBeGreaterThan(20); expect(inView.filter(q => !drawn.has([q.x, q.y, q.z].map(v => v.toFixed(2)).join()))).toEqual([])
      expect(drawn.size).toBe(count())
    }
    set.update(camera(282, 1.7, 6.6, EAST)); expect(count()).toBeLessThan(100)
  })
  test('nothing of them from far away or from under the ground, and a small turn is not laid out again', () => {
    set.update(camera(0, 1.7, 400, 0)); expect(set.group.visible).toBe(false)
    set.update(camera(247, 1.7, 6.6, EAST), true); expect(set.group.visible).toBe(false)
    set.update(camera(247, 1.7, 6.6, EAST)); expect(set.group.visible).toBe(true)
    const was = set.group.children.map(m => m.instanceMatrix.version)
    set.update(camera(247.1, 1.7, 6.6, EAST + .02)); expect(set.group.children.map(m => m.instanceMatrix.version)).toEqual(was)
    set.update(camera(247, 1.7, 6.6, EAST + .5)); expect(set.group.children.map(m => m.instanceMatrix.version)).not.toEqual(was)
  })
  test('everything on the drums by the aisle one stands in, less on those of the next aisle and further off; a longer lens reaches further', () => {
    const q = { x: 0, y: 0, z: 2, type: 0, side: -1, end: false }, look = { x: 0, y: 0, z: 1 }, from = (z, y = 1.7, o = {}) => shapeOf({ ...q, ...o }, { x: 0, y, z }, look, 1)
    expect(from(0)).toBe(1); expect(from(0, 1.7, { side: 1 })).toBe(3); expect(from(0, 1.7, { end: true })).toBe(0); expect(from(0, 4)).toBe(0)
    expect(from(-10)).toBe(3); expect(from(-40)).toBe(4); expect(from(9)).toBe(-1)
    expect(shapeOf(q, { x: 0, y: 1.7, z: -10 }, look, .2, 3)).toBe(1)
  })
})

test('the aisles are free down at the floor, for a van too, and what hangs there is over a tall head', () => {
  for (const [z, a, b] of AISLES) {
    const y = site.lift((a + b) / 2, z)
    const inWay = site.solids.filter(s => s.hw && s.x + s.hw > a && s.x - s.hw < b && Math.abs(s.z - z) < s.hd + 1.1 && s.y1 > y + .1 && s.y0 < y + 3 && s.x < STORE.x1 - .5 && s.x > STORE.x0 + .5)
    expect([z, inWay.filter(s => s.y1 - y < 20 && s.y0 - y > -5).map(s => [s.x, s.z, s.y0 - y, s.y1 - y])]).toEqual([z, []])
  }
})
