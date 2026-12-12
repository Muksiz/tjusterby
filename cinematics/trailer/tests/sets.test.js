import { expect, test } from 'bun:test'
import '../../../tests/canvas-stub.js'
import { PerspectiveCamera } from 'three'
import { stage } from '../stage.js'
import { cards, edit, pulse } from '../film.js'

test('all sets build and can be sampled out of order for the feedback sheets', () => {
  const cam = new PerspectiveCamera()
  for (const { name, start, end } of edit) {
    if (cards[name]) continue
    const { pose, root } = stage(name)
    const sample = (u) => {
      const t = start + (end - start) * u
      pose(cam, u, t, (t - 14.23) / pulse)
      cam.updateMatrixWorld()
      root.updateMatrixWorld(true)
      const transforms = []
      root.traverse((obj) => transforms.push(...obj.matrixWorld.elements))
      expect(transforms.every(Number.isFinite)).toBe(true)
      expect(cam.userData.focus).toBeGreaterThan(cam.near)
      return [cam.matrixWorld.toArray(), transforms]
    }
    const mid = sample(0.5)
    sample(0.99)
    sample(0)
    expect(sample(0.5)).toEqual(mid)
  }
})
