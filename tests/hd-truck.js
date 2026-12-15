import { expect } from 'bun:test'
import * as THREE from 'three'
import { splitReverse } from '../src/assets/vehicles/parts.js'

export const M = { carPaint: { key: 'carPaint' }, carRest: { key: 'carRest' } }
export const triangles = parts => (parts.paint.index.count + parts.rest.index.count) / 3

// Compare in the original import's frame, including the mirrors and the below-pin parts of the bed.
export function checkModel(parts, old, origin = [0, 0, 0]) {
  const box = new THREE.Box3(), reference = new THREE.Box3()
  for (const g of [old.paint, old.rest]) if (g) {
    g.computeBoundingBox()
    reference.union(g.boundingBox)
  }
  for (const g of [parts.paint, parts.rest]) {
    expect(g.isBufferGeometry).toBe(true)
    expect(g.index.count).toBeGreaterThan(0)
    const { position, normal, color } = g.attributes
    expect(position.array.every(Number.isFinite)).toBe(true)
    expect(normal.count).toBe(position.count)
    const n = new THREE.Vector3()
    let error = 0
    for (let i = 0; i < normal.count; i++) error = Math.max(error, Math.abs(n.fromBufferAttribute(normal, i).length() - 1))
    expect(error).toBeLessThan(1e-5)
    expect(color.count).toBe(position.count)
    expect(color.array.every(v => v === 1)).toBe(g === parts.paint)
    box.union(g.boundingBox)
  }
  box.translate(new THREE.Vector3(...origin))
  const size = reference.getSize(new THREE.Vector3())
  for (const axis of ['x', 'y', 'z']) {
    const tolerance = size[axis] * .03
    for (const end of ['min', 'max']) expect(Math.abs(box[end][axis] - reference[end][axis])).toBeLessThan(tolerance)
    expect(Math.abs(box.max[axis] - box.min[axis] - size[axis])).toBeLessThan(tolerance)
  }
  expect(Math.abs(box.max.z + box.min.z)).toBeLessThan(.003)
  expect(box.min.y).toBeGreaterThanOrEqual(-.001)
}

export function hasPoint({ rest }, x, y, z) {
  const p = rest.attributes.position
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(p.getX(i) - x) < .0001 && Math.abs(p.getY(i) - y) < .0001 && Math.abs(p.getZ(i) - z) < .0001) return true
  }
  return false
}

// Both shoulders of the rolling surface, all the way round each tyre. Includes the lifted axle.
export function wheels(parts, x, r, outside, y = r) {
  for (const s of [-1, 1]) for (const z of [outside - .065, outside - r + .065]) {
    for (let i = 0; i < 24; i++) {
      const a = i * Math.PI / 12
      expect(hasPoint(parts, x + Math.cos(a) * r, y + Math.sin(a) * r, s * z)).toBe(true)
    }
  }
}

// Rays travel from the exposed faces of the actual imported lamps towards a viewer outside the body.
export function visibleLamps(parts, old, shift = 0) {
  const meshes = Object.values(parts).map(g => new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })))
  old.rest.computeBoundingBox()
  const front = old.rest.boundingBox.max.x - .3
  const ray = new THREE.Raycaster(), point = new THREE.Vector3()
  for (const key of ['front', 'rear', 'blink', 'drl', 'reverse']) {
    const g = key === 'reverse' ? splitReverse(old.rest).rev : old[key]
    if (!g) continue
    const { position: p, normal: n } = g.attributes
    let tested = 0
    for (let i = 0; i < p.count; i += 3) {
      point.set(0, 0, 0)
      for (let j = i; j < i + 3; j++) point.add(new THREE.Vector3().fromBufferAttribute(p, j))
      point.divideScalar(3)
      const dir = new THREE.Vector3()
      if (key === 'blink' && point.y > 3) dir.y = 1
      else if (key === 'blink' && Math.abs(point.z) > 1.21 && point.x < front) dir.z = Math.sign(point.z)
      else if (key === 'front' || key === 'drl' || (key === 'blink' && point.x >= front)) dir.x = 1
      else dir.x = -1
      if (dir.dot(new THREE.Vector3().fromBufferAttribute(n, i)) < .98) continue
      point.x -= shift
      ray.set(point, dir)
      expect(ray.intersectObjects(meshes).length, key + ' at ' + point.toArray()).toBe(0)
      tested++
    }
    expect(tested).toBeGreaterThan(0)
  }
}
