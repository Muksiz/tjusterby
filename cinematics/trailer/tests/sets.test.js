import { expect, test } from 'bun:test'
import '../../../tests/canvas-stub.js'
import { buildHand } from '../../intro/gfx/hand.js'
import { naste } from '../art/convoy.js'
import { PerspectiveCamera, Group, MeshStandardMaterial, Vector3 } from 'three'
import { sequence } from '../reels/index.js'
import { beat, cuts } from '../film.js'

for (const cut of cuts.slice(2)) {
  test('seek ' + cut.id + ' through the storyboard without playing earlier frames', () => {
    const cam = new PerspectiveCamera(33, 16 / 9, 0.013, 460)
    const env = sequence(cut)
    function sample(u) {
      const t = cut.start + (cut.end - cut.start) * u
      env.animate(cam, u, t, (t - 34) / beat)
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

test('the driver and angler are solo and the reef has no swimmer or glowing windows', () => {
  for (const [id, count] of [
    ['drift', 1],
    ['skyfish', 1],
    ['garage', 2],
    ['reef', 0],
    ['snigel', 1],
  ]) {
    const env = sequence({ id })
    const cast = env.world.getObjectsByProperty('name', 'actor')
    const drivers = env.world.getObjectsByProperty('name', 'driver')
    expect(drivers.length + cast.length).toBe(count)
    if (id === 'drift' || id === 'snigel') {
      expect(drivers).toHaveLength(1)
      expect(drivers[0].userData.phone.visible).toBe(false)
    }
    if (id === 'reef') {
      const panes = env.world.getObjectsByProperty('name', 'window')
      expect(panes.length).toBeGreaterThan(0)
      expect(panes.every((o) => !o.material.isMeshBasicMaterial)).toBe(true)
    }
  }
})

test('all four Näste axles roll without slipping and no collapsed faces reach bloom', () => {
  const p = new Group()
  const drive = naste(p)
  const wheels = []
  p.traverse((o) => {
    if (o.name === 'axle') wheels.push(o)
    if (!o.isMesh) return
    const n = o.geometry.attributes.normal
    for (let i = 0; i < n.count; i++) {
      if (!n.getX(i) && !n.getY(i) && !n.getZ(i)) throw Error('Zero normal on the tanker')
    }
  })
  expect(wheels).toHaveLength(4)
  for (const x of [0, 5, -2, 0]) {
    drive(x)
    for (const wheel of wheels) {
      expect(wheel.rotation.z * wheel.position.y).toBeCloseTo(-x, 6)
      wheel.geometry.computeBoundingBox()
      expect(wheel.geometry.boundingBox.min.y).toBeCloseTo(-wheel.position.y, 2)
    }
  }
})

test('the gesture leaves just one finger straight, with a nail on each finger and thumb', () => {
  const { hand } = buildHand(new MeshStandardMaterial(), 1, 'gesture')
  const tips = []
  hand.updateMatrixWorld(true)
  hand.traverse((o) => {
    if (o.name === 'nail') tips.push(o.getWorldPosition(new Vector3()))
  })
  expect(tips).toHaveLength(5)
  expect(tips.filter((v) => v.x > 0.09)).toHaveLength(1)
  expect(tips[2].x).toBeGreaterThan(0.11)
})
