// The anglers' rowboats (assets/nature/rowboat.js): their shape, and that a followed boat is in the chip's order.
import '../scripts/lib/canvas-stub.js'
import { expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { rowboat, LIVERIES } from '../src/assets/nature/rowboat.js'
import { FOLLOW_ORDER } from '../src/world/camera.js'

test('a detailed open boat whose floor stays above the water', () => {
  for (let i = 0; i < LIVERIES.length; i++) {
    const m = rowboat(i)
    expect(m.geometry.attributes.position.array.every(Number.isFinite)).toBe(true)
    expect(m.geometry.attributes.position.count).toBeGreaterThan(1500)
    // looking down into it, amidships, the floor or what lies on it is seen before the water
    m.material.side = THREE.FrontSide
    for (const [x, z] of [[0, 0], [-2, .3], [1, -.3], [0, .6]]) {
      const hit = new THREE.Raycaster(new THREE.Vector3(x, 3, z), new THREE.Vector3(0, -1, 0)).intersectObject(m)[0]
      expect(hit.point.y).toBeGreaterThan(.1)
    }
  }
})

test('every kind of boat has a place in the follow order', () => {
  for (const kind of ['tanker', 'segelbåt', 'motorbåt', 'kanot', 'roddbåt']) expect(FOLLOW_ORDER).toContain(kind)
})

test("the Hammars boat hire's rowboat: the anglers' boat, rowed by one person, the blades dipping on the drive", async () => {
  const { hireBoat } = await import('../src/world/flood.js')
  const { ROWLOCK } = await import('../src/assets/nature/rowboat.js')
  const b = hireBoat(), hull = b.children.find(o => o.name === 'rowboat'), oars = b.children.filter(o => o.name === 'oar')
  // (rowing: no anchor line out over the bow, so nothing reaches past the stem)
  hull.geometry.computeBoundingBox()
  expect(hull.geometry.boundingBox.max.x).toBeLessThan(3.3)
  expect(oars.length).toBe(2)
  expect(b.children.filter(o => o === b.userData.rower).length).toBe(1)
  // the oars in the rowlocks, the rower on the forward thwart, facing aft
  for (const o of oars) { expect(o.position.x).toBe(ROWLOCK.x); expect(Math.abs(o.position.z)).toBe(ROWLOCK.z) }
  expect(b.userData.rower.position.x).toBeCloseTo(.6); expect(Math.abs(b.userData.rower.rotation.y)).toBeCloseTo(Math.PI)
  // a blade's lowest point: in the water through the drive, out of it on the recovery
  const blade = t => { b.userData.row(t, false); b.updateMatrixWorld(true); return new THREE.Box3().setFromObject(oars[1]).min.y }
  expect(blade(.5)).toBeLessThan(0)
  expect(blade(1.8)).toBeGreaterThan(0)
})
