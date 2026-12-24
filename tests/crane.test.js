// The tower crane (src/assets/machines/crane.js): drawn in Tinkercad, its mast and its top joined at the slewing ring
// (a green block in each: model-import.js --part)
import '../scripts/lib/canvas-stub.js'
import { describe, test, expect } from 'bun:test'
import * as THREE from 'three/webgpu'
import { crane } from '../src/assets/machines/crane.js'
import { JOINTS } from '../src/assets/vehicles/crane-joints.js'
import { MAT } from '../src/world/kit.js'

describe('the tower crane', () => {
  test('its top turns on the mast: the ring found, the mast standing on its axis, on the ground', () => {
    expect(JOINTS['mast|top']).toHaveLength(3)
    const g = crane(), mast = g.children[0], b = new THREE.Box3().setFromObject(mast), c = b.getCenter(new THREE.Vector3())
    expect(Math.abs(c.x)).toBeLessThan(.3); expect(Math.abs(c.z)).toBeLessThan(.3)
    expect(b.min.y).toBeCloseTo(0, 1)
    // (about as tall as the old one, 34, with its jib above that)
    expect(b.max.y).toBeGreaterThan(30); expect(b.max.y).toBeLessThan(40)
  })
  test('slewing turns the top about the mast, not off it', () => {
    const g = crane(), jib = g.userData.jib, at = () => { g.updateMatrixWorld(true); return new THREE.Box3().setFromObject(jib) }
    const a = at(); jib.rotation.y = Math.PI; const b = at()
    // (the jib reaches as far either way round: its far end swung through the axis)
    expect(Math.max(a.max.x, -a.min.x)).toBeCloseTo(Math.max(b.max.x, -b.min.x), 0)
    expect(a.max.y).toBeCloseTo(b.max.y, 3)
  })
  test('a red warning lamp at the top of it', () => {
    const lamp = crane().userData.jib.children.find(m => m.material === MAT.red)
    expect(lamp).toBeTruthy()
    lamp.geometry.computeBoundingBox()
    expect(lamp.geometry.boundingBox.min.y).toBeGreaterThan(38)
  })
})
