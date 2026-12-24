import '../scripts/lib/canvas-stub.js'
import { expect, test } from 'bun:test'
import { features, hand, wearsGlasses } from '../src/assets/people/features.js'
import { person } from '../src/assets/people/person.js'
import { worker, workers, POSES } from '../src/assets/people/worker.js'
import { workerSmoker } from '../src/assets/people/smoker.js'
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

test('some people wear glasses, not all, and not by default', () => {
  const count = wears => features(0xd99a7c, 1, .2, 0, false, wears).length
  expect(features(0xd99a7c, 1, .2)).toHaveLength(count(false))
  expect(count(true)).toBeGreaterThan(count(false))
  const share = Array.from({ length: 110 }, (_, i) => i).filter(wearsGlasses).length / 110
  expect(share).toBeGreaterThan(.1); expect(share).toBeLessThan(.4)
  // (whatever goes round by twos and threes, as hair and skin do, has both kinds)
  for (const n of [2, 3]) for (let r = 0; r < n; r++) {
    const kin = Array.from({ length: 33 }, (_, k) => wearsGlasses(k * n + r))
    expect(kin).toContain(true); expect(kin).toContain(false)
  }
})

test('the smokers by the refinery wear its workwear, and no two look the same', () => {
  const colours = o => new Set(Array.from({ length: o.geometry.attributes.color.count }, (_, k) => [0, 1, 2].map(c => o.geometry.attributes.color.array[k * 3 + c].toFixed(3)).join()))
  const uniform = [...colours(worker(0))].filter(c => colours(worker(2)).has(c) && colours(worker(1)).has(c))
  const men = [0, 1, 2].map(workerSmoker)
  for (const m of men) {
    const has = colours(m.children[0])
    // (all of the uniform's colours but, bareheaded, the hat's)
    expect(uniform.filter(c => has.has(c)).length).toBeGreaterThanOrEqual(uniform.length - 1)
    expect(m.children).toHaveLength(2)
  }
  expect(new Set(men.map(m => [...colours(m.children[0])].sort().join('|'))).size).toBe(3)
})
