// The model assets in src/assets/: each builds on its own, with no land or scene, stands at the origin and has
// the parts the world relies on.
import { describe, test, expect } from 'bun:test'
import * as THREE from 'three'
import { crownGeos, LEAVES, TRUNK_H, TRUNK_R, BARK, trunkGeo, crownMat, rockGeo, ROCK, wind } from '../src/assets/trees.js'
import { sailboat, motorboat, HULLS } from '../src/assets/boats.js'
import { gull } from '../src/assets/birds.js'

const boxOf = o => new THREE.Box3().setFromObject(o)

describe('tree assets', () => {
  test('three kinds, each with a crown, leaves, a trunk size and bark', () => {
    const g = crownGeos()
    expect(g.length).toBe(3)
    for (const list of [LEAVES, TRUNK_H, TRUNK_R, BARK]) expect(list.length).toBe(3)
    for (const geo of g) {
      geo.computeBoundingBox()
      const b = geo.boundingBox
      // crowns stand on the ground at the origin, taller than wide
      expect(b.min.y).toBeGreaterThanOrEqual(-.01)
      expect(Math.abs((b.min.x + b.max.x) / 2)).toBeLessThan(1)
      expect(b.max.y).toBeGreaterThan(5)
    }
  })
  test('a unit trunk and rock, and a crown material that sways with the wind', () => {
    const t = trunkGeo(); t.computeBoundingBox()
    expect(t.boundingBox.min.y).toBeCloseTo(0); expect(t.boundingBox.max.y).toBeCloseTo(1)
    const r = rockGeo(); r.computeBoundingSphere()
    expect(r.boundingSphere.radius).toBeCloseTo(1)
    expect(ROCK.length).toBeGreaterThan(1)
    const m = crownMat(), sh = { uniforms: {}, vertexShader: '#include <begin_vertex>' }
    m.onBeforeCompile(sh)
    expect(sh.uniforms.uTime).toBe(wind)
    expect(sh.vertexShader).toContain('uTime')
  })
})

describe('boat assets', () => {
  test('a sailboat in each hull colour, and a motorboat, bows along +x at the waterline', () => {
    for (const c of HULLS) {
      const b = boxOf(sailboat(c))
      expect(b.max.y).toBeGreaterThan(10) // the mast and sail
      expect(b.max.x).toBeGreaterThan(-b.min.x) // the bow ahead
      expect(b.min.y).toBeLessThan(0)
    }
    const m = boxOf(motorboat())
    expect(m.max.y).toBeLessThan(3)
    expect(m.max.x).toBeGreaterThan(-m.min.x)
  })
  test('the same colour builds the same boat', () => {
    const pos = o => { const a = []; o.traverse(m => m.isMesh && a.push(...m.geometry.attributes.position.array)); return a }
    expect(pos(sailboat(HULLS[1]))).toEqual(pos(sailboat(HULLS[1])))
  })
})

describe('bird assets', () => {
  test('a gull has two wings to flap, mirrored, and shares its wing and material', () => {
    const a = gull(), b = gull()
    expect(a.L.isMesh && a.R.isMesh).toBe(true)
    expect(a.R.scale.z).toBe(-1)
    expect(a.L.geometry).toBe(b.L.geometry)
    expect(a.L.material).toBe(b.L.material)
    expect(a.position.length()).toBe(0)
  })
})
