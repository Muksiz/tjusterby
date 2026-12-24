// The background cars' meshes hold only the cars on show, one after another (src/world/vehicles.js packCars): each car once,
// where it is and in its own colour, and none where the map is black.
import '../scripts/lib/canvas-stub.js'
import { afterAll, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { mainBoard, restoreMap } from '../scripts/lib/mainmap.js'
import { ROAD_MODELS } from '../src/assets/vehicles/car.js'

afterAll(() => restoreMap())

test('each car on show is drawn once, in its place and colour, and nothing else is', () => {
  const B = mainBoard(), V = B.vehicles, paints = V.root.children.filter(o => o.isInstancedMesh && ROAD_MODELS.some(m => m.M.paint === o.geometry))
  expect(paints).toHaveLength(ROAD_MODELS.length)
  const m = new THREE.Matrix4(), p = new THREE.Vector3(), col = new THREE.Color()
  const look = dark => {
    const want = V.cars.filter(c => !c.hid && !c.model && !dark?.(c.x, c.z)), seen = new Set()
    for (const o of paints) for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m)
      if (m.elements[0] === 0 && m.elements[2] === 0) { expect(o.count).toBe(1); continue }
      p.setFromMatrixPosition(m); o.getColorAt(i, col)
      const c = want.find(c => !seen.has(c) && ROAD_MODELS[c.mi].M.paint === o.geometry && Math.hypot(c.x - p.x, c.z - p.z) < .01)
      expect(c).toBeTruthy(); seen.add(c)
      expect(col.getHex()).toBe(c.col.getHex())
    }
    // (one not drawn is at no size: waiting, faded out or just at the board's edge)
    for (const c of want) if (!seen.has(c)) expect(c.wait > 0 || c.fade === 0 || c.s === 0 || c.s >= c.P.len).toBe(true)
    return seen.size
  }
  let t = 0; const run = secs => { for (let k = 0; k < secs * 20; k++) V.update(t += .05, .05, false, 0) }
  run(2); const all = look()
  // (far fewer than there are places for: the stress test's cars are off the road)
  expect(all).toBeGreaterThan(40); expect(all).toBeLessThan(V.cars.length / 2)
  run(8); look()
  const dark = B.L.dark = x => x > 1200
  run(1); expect(look(dark)).toBeLessThan(all * .8)
  B.L.dark = null; run(1); look()
})
