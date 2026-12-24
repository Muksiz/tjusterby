import '../scripts/lib/canvas-stub.js'
import { expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { bodyGeo, windowMats } from '../src/assets/buildings/house.js'
import { buildHouses } from '../src/world/scenery.js'

test('only the wall facing the porch samples the door panel', () => {
  const { uv, normal } = bodyGeo(true).attributes
  for (let i = 0; i < uv.count; i++) {
    if (normal.getY(i)) continue
    const front = normal.getZ(i) === 1
    expect(uv.getX(i)).toBeGreaterThanOrEqual(front ? 0 : .5)
    expect(uv.getX(i)).toBeLessThanOrEqual(front ? .5 : 1)
  }
})

test('nearby homes share two detail batches aligned with the footprint and roof', () => {
  const base = { kind: 'house', x: 0, z: 0, w: 6, d: 5, h: 3, a: Math.PI / 2, roof: 0, wall: 0xffffff, rh: -1 }
  const houses = [base, { ...base, kind: 'red', x: 15 }, { ...base, x: 800 },
    { ...base, kind: 'barn' }, { ...base, kind: 'block', roof: -1 }, { ...base, kind: 'red', rh: 4.2 }]
  const before = windowMats.length
  try {
    const group = buildHouses(new THREE.Scene(), houses, () => 10)
    const [walls, roofs] = group.children.slice(-2)
    const eye = new THREE.Vector3(0, 15, 0)
    group.updateDetails(eye)
    expect(walls.count).toBe(2)
    expect(roofs.count).toBe(2)
    expect(walls.material).toBe(roofs.material)
    const m = new THREE.Matrix4()
    walls.getMatrixAt(0, m)
    walls.geometry.computeBoundingBox()
    const bounds = walls.geometry.boundingBox.clone().applyMatrix4(m)
    // Local +Z points east after rotation. The stoop projects beyond the wall.
    expect(bounds.max.x).toBeGreaterThan(base.d / 2 + 1)
    expect(bounds.min.y).toBeLessThan(10)
    roofs.getMatrixAt(0, m)
    expect(new THREE.Vector3(0, 1, 0).applyMatrix4(m).y).toBeCloseTo(13 + base.d * .55)
    const version = walls.instanceMatrix.version
    group.updateDetails(eye)
    expect(walls.instanceMatrix.version).toBe(version)
    group.updateDetails(eye.set(400, 15, 0))
    expect(walls.visible).toBe(false)
    expect(roofs.count).toBe(0)
    group.updateDetails(eye.set(800, 15, 0))
    expect(walls.visible).toBe(true)
    expect(roofs.count).toBe(1)
    walls.getMatrixAt(0, m)
    expect(m.elements[12]).toBe(800)
  } finally {
    windowMats.length = before
  }
})

test('built again (the map editor), the houses use on their materials, and the blocks while none has changed', () => {
  const base = { kind: 'house', x: 0, z: 0, w: 6, d: 5, h: 3, a: 0, roof: 0, wall: 0xffffff, rh: -1 }
  const houses = [base, { ...base, x: 40, kind: 'block', roof: -1 }], kept = {}, before = windowMats.length
  const build = () => buildHouses(new THREE.Scene(), houses, () => 0, [], kept)
  const parts = g => ({ wall: g.getObjectByName('houses-house').material[0], blocks: g.getObjectByName('blocks') })
  const a = parts(build()), many = windowMats.length
  base.x = 5
  const b = parts(build())
  expect(b.wall).toBe(a.wall)
  expect(b.blocks).toBe(a.blocks)
  expect(windowMats.length).toBe(many)
  houses[1].x = 60
  expect(parts(build()).blocks).not.toBe(a.blocks)
  windowMats.length = before
})
