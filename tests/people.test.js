import '../scripts/lib/canvas-stub.js'
import { expect, test } from 'bun:test'
import { features, hand } from '../src/assets/people/features.js'
import { person } from '../src/assets/people/person.js'
import { worker, workers, POSES } from '../src/assets/people/worker.js'
import { merge } from '../src/world/kit.js'

test('board portraits rotate from the crowd’s +z to the angler’s +x', () => {
  for (const yaw of [0, Math.PI / 2]) {
    const g = merge(features(0xd99a7c, 1, .2, yaw))
    g.computeBoundingBox()
    const { min, max } = g.boundingBox
    const front = yaw ? 'x' : 'z'
    expect(max[front]).toBeGreaterThan(.2)
    expect(min[front]).toBeGreaterThan(-.04)
    expect(max.y).toBeLessThan(1.1)
  }
})

test('map hands have four fingers and a mirrored thumb and stay in the body batch', () => {
  for (const side of [-1, 1]) {
    const parts = hand(0xd99a7c, 0, 0, 0, 1, side)
    expect(parts).toHaveLength(6)
    const g = merge(parts)
    g.computeBoundingBox()
    const { min, max } = g.boundingBox
    expect((min.x + max.x) * side).toBeLessThan(0)
  }
  expect(person(0, false).children).toHaveLength(1)
  const crew = POSES.map((pose, i) => ({ pose, i, x: i * 2, y: 0, z: 0 }))
  const batch = workers(crew)
  expect(batch.isMesh).toBe(true)
  expect(batch.geometry.attributes.position.count).toBe(
    crew.reduce((n, { pose, i }) => n + worker(i, pose).geometry.attributes.position.count, 0),
  )
})
