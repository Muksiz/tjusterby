import { expect, test } from 'bun:test'
import '../../../tests/canvas-stub.js'
import { PerspectiveCamera } from 'three'
import { sequence } from '../reels/index.js'
import { beat, cuts } from '../film.js'

for (const cut of cuts.slice(2)) {
  test('seek ' + cut.id + ' through the storyboard without playing earlier frames', () => {
    const cam = new PerspectiveCamera(33, 16 / 9, 0.013, 460)
    const env = sequence(cut)
    function sample(u) {
      const t = cut.start + (cut.end - cut.start) * u
      env.animate(cam, u, t, (t - 53.89) / beat)
      for (const tick of env.tick) tick(t, cam, u)
      cam.updateMatrixWorld()
      env.scene.updateMatrixWorld(true)
      const pose = [...cam.matrixWorld.elements, cam.fov, cam.userData.focus]
      env.world.traverse((o) => pose.push(...o.matrixWorld.elements, +o.visible))
      expect(pose.every(Number.isFinite)).toBe(true)
      expect(cam.userData.focus).toBeGreaterThan(cam.near)
      return pose
    }
    const middle = sample(0.5)
    sample(0.99)
    sample(0)
    expect(sample(0.5)).toEqual(middle)
  })
}
