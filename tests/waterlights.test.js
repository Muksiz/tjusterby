// The lights' streaks on the water (world/waterlights.js) and under the cars on a wet road (world/glints.js).
import '../scripts/lib/canvas-stub.js'
import { describe, test, expect } from 'bun:test'
import * as THREE from 'three/webgpu'
import { shoreLights, shipLights, buildWaterLights } from '../src/world/waterlights.js'
import { HULL } from '../src/world/voyage.js'
import { carStreaks } from '../src/world/glints.js'

// water east of x = 0, a river at height 2
const env = { water: x => x > 0, waterY: () => 2 }
// (a house whose windows are lit: the choice goes by where it stands)
const house = (x, z = 0) => ({ x, z })

describe('shoreLights', () => {
  test('puts a streak at the water’s edge nearest a house by the shore', () => {
    const [l, ...rest] = shoreLights([house(-6)], env)
    expect(rest).toHaveLength(0)
    expect(l.x).toBeGreaterThan(0)
    expect(l.x).toBeLessThanOrEqual(3)
    expect(l.z).toBeCloseTo(0, 5)
    expect(l.y).toBe(2)
    // (fixed in the world: it runs straight out from the house, whatever the camera does)
    expect(l.dx).toBeCloseTo(1, 5)
    expect(l.dz).toBeCloseTo(0, 5)
  })

  test('none for a house too far from the water, or with dark windows', () => {
    expect(shoreLights([house(-40)], env)).toHaveLength(0)
    const dark = Array.from({ length: 40 }, (_, i) => house(-4, i * 20)).filter(o => !shoreLights([o], env).length)
    expect(dark.length).toBeGreaterThan(0)
    expect(dark.length).toBeLessThan(30)
  })

  test('houses close together share one streak', () => {
    const many = Array.from({ length: 30 }, (_, i) => house(-4 - i % 3 * .1, 1 + i * .1))
    expect(shoreLights(many, env)).toHaveLength(1)
  })
})

describe('buildWaterLights', () => {
  const depth = { tex: new THREE.DataTexture(new Uint8Array(16), 4, 4, THREE.RedFormat), nx: 4, nz: 4, frame: { x0: 0, z0: 0, w: 30, d: 30 } }
  const ripples = new THREE.DataTexture(new Uint8Array(16), 2, 2)
  const light = { x: 1, y: 2, z: 3, dx: 1, dz: 0, color: 0xff0000, w: 1, len: 10 }

  test('draws all the lights as one mesh, at night and off the ice only', () => {
    const s = buildWaterLights([light, light], { depth, ripples })
    expect(s.mesh.geometry.instanceCount).toBe(2)
    expect(s.mesh.visible).toBe(false)
    s.update(1, 0, 5)
    expect(s.mesh.visible).toBe(true)
    s.update(0, 0, 5)
    expect(s.mesh.visible).toBe(false)
    s.update(1, 1, 5)
    expect(s.mesh.visible).toBe(false)
  })

  test('a light can be put out and lit again', () => {
    const s = buildWaterLights([light], { depth, ripples }), size = s.mesh.geometry.getAttribute('lightSize')
    s.set(0, null)
    expect([size.getX(0), size.getY(0)]).toEqual([0, 0])
    s.set(0, light)
    expect([size.getX(0), size.getY(0)]).toEqual([1, 10])
  })
})

test('the tanker’s lamps lie within her hull, stern to bow', () => {
  const at = shipLights(HULL).map(l => l.at)
  expect(at.every(Number.isFinite)).toBe(true)
  expect(at).toEqual([...at].sort((a, b) => a - b))
  expect(at[0]).toBeGreaterThan(-HULL.AFT)
  expect(at.at(-1)).toBeLessThan(HULL.FORE)
})

test('a car’s wet streaks run back from the tail lights and ahead of the headlights', () => {
  const g = carStreaks(), p = g.getAttribute('position'), c = g.getAttribute('tint')
  for (let i = 0; i < p.count; i++) {
    const red = c.getX(i) > .9 && c.getZ(i) < .1
    if (red) expect(p.getX(i)).toBeLessThanOrEqual(-2)
    else expect(p.getX(i)).toBeGreaterThanOrEqual(2)
  }
  expect(g.index.count).toBe(24)
})
