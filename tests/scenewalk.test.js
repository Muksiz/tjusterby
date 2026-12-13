// The world's own walk over the scene's matrices (src/world/scenewalk.js): the same world matrices as three's
// updateMatrixWorld for everything that can be drawn, hidden objects and frozen groups passed by and put right when they
// matter again.
import { describe, test, expect } from 'bun:test'
import * as THREE from 'three/webgpu'
import { walkMatrices, markCasters, CASTER_LAYER } from '../src/world/scenewalk.js'
import { rng } from '../src/world/geo.js'

// a tree of objects, the same for the same seed: [root, every object in order]
function tree(seed, n = 60) {
  const r = rng(seed), root = new THREE.Group(), all = [root]
  for (let i = 1; i < n; i++) {
    const o = r() < .2 ? new THREE.Group() : new THREE.Mesh()
    o.position.set(r() * 10 - 5, r() * 3, r() * 10 - 5); o.rotation.set(0, r() * 6, r() * .3); o.scale.setScalar(.5 + r())
    all[Math.floor(r() * i)].add(o); all.push(o)
  }
  return all
}
// drawn: every one of its ancestors and itself shown
const drawn = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true }
// the same change to both trees: move, hide or show an object
function change(A, B, r) {
  const i = 1 + Math.floor(r() * (A.length - 1)), k = r()
  for (const T of [A, B]) {
    const o = T[i]
    if (k < .5) o.position.x += 1; else if (k < .75) o.rotation.y += .3; else o.visible = !o.visible
  }
}
const close = (a, b) => a.elements.every((v, i) => Math.abs(v - b.elements[i]) < 1e-9)

describe('scene walk', () => {
  test('gives every drawn object the world matrix three would, frame after frame', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const A = tree(seed), B = tree(seed), r = rng(seed + 100)
      for (let frame = 0; frame < 40; frame++) {
        for (let k = 0; k < 3; k++) change(A, B, r)
        walkMatrices(A[0]); B[0].updateMatrixWorld()
        A.forEach((o, i) => { if (drawn(o)) expect(close(o.matrixWorld, B[i].matrixWorld)).toBe(true) })
      }
    }
  })

  test('passes a hidden object by, and puts it right when it shows', () => {
    const root = new THREE.Group(), a = new THREE.Group(), b = new THREE.Mesh()
    root.add(a); a.add(b); b.position.set(1, 0, 0)
    walkMatrices(root)
    a.visible = false
    b.position.set(5, 0, 0); a.position.set(0, 2, 0)
    walkMatrices(root)
    // (nothing draws it: left as it was)
    expect(b.matrixWorld.elements[12]).toBe(1)
    a.visible = true
    walkMatrices(root)
    expect([b.matrixWorld.elements[12], b.matrixWorld.elements[13]]).toEqual([5, 2])
  })

  test('a hidden object with its matrix kept by hand follows a parent that moved while it was hidden', () => {
    const root = new THREE.Group(), a = new THREE.Group(), b = new THREE.Mesh()
    root.add(a); a.add(b)
    b.matrixAutoUpdate = false; b.position.set(1, 0, 0); b.updateMatrix()
    walkMatrices(root)
    b.visible = false
    a.position.set(0, 3, 0)
    walkMatrices(root)
    b.visible = true
    walkMatrices(root)
    expect([b.matrixWorld.elements[12], b.matrixWorld.elements[13]]).toEqual([1, 3])
  })

  test('passes a frozen group by unless what it hangs from moved', () => {
    // (the root keeps its matrix by hand, as the world's scene does)
    const root = new THREE.Group(), still = new THREE.Group(), m = new THREE.Mesh()
    root.matrixAutoUpdate = false
    root.add(still); still.add(m)
    walkMatrices(root)
    still.matrixWorldAutoUpdate = false
    let calls = 0
    const up = m.updateMatrix.bind(m)
    m.updateMatrix = () => { calls++; up() }
    for (let i = 0; i < 5; i++) walkMatrices(root)
    expect(calls).toBe(0)
    root.position.set(0, 4, 0); root.updateMatrix()
    walkMatrices(root)
    expect(calls).toBe(1)
    // (the group keeps its own world matrix, as three's does with matrixWorldAutoUpdate off; what is under it follows it)
    expect(close(m.matrixWorld, new THREE.Matrix4().multiplyMatrices(still.matrixWorld, m.matrix))).toBe(true)
  })

  test("hands an object with its own updateMatrixWorld to it (a camera's inverse kept)", () => {
    const root = new THREE.Group(), cam = new THREE.PerspectiveCamera()
    root.add(cam); cam.position.set(0, 0, 7)
    walkMatrices(root)
    expect(cam.matrixWorldInverse.elements[14]).toBeCloseTo(-7)
  })

  test("keeps the casters' layer in step with castShadow, so a camera on that layer sees only casters", () => {
    const root = new THREE.Group(), caster = new THREE.Mesh(), ground = new THREE.Mesh(), shadowCam = new THREE.OrthographicCamera()
    root.matrixAutoUpdate = false
    caster.castShadow = true
    root.add(caster, ground)
    shadowCam.layers.set(CASTER_LAYER)
    const eye = new THREE.PerspectiveCamera()
    walkMatrices(root)
    expect([caster.layers.test(shadowCam.layers), ground.layers.test(shadowCam.layers)]).toEqual([true, false])
    // (the main camera still sees both)
    expect([caster.layers.test(eye.layers), ground.layers.test(eye.layers)]).toEqual([true, true])
    caster.castShadow = false; ground.castShadow = true
    walkMatrices(root)
    expect([caster.layers.test(shadowCam.layers), ground.layers.test(shadowCam.layers)]).toEqual([false, true])
  })

  test('markCasters reaches what the walk passes by: hidden objects and frozen groups', () => {
    const root = new THREE.Group(), still = new THREE.Group(), hidden = new THREE.Group(), a = new THREE.Mesh(), b = new THREE.Mesh()
    root.matrixAutoUpdate = false
    root.add(still, hidden); still.add(a); hidden.add(b)
    walkMatrices(root)
    still.matrixWorldAutoUpdate = false; hidden.visible = false
    a.castShadow = b.castShadow = true
    walkMatrices(root)
    const cast = new THREE.Layers(); cast.set(CASTER_LAYER)
    expect([a.layers.test(cast), b.layers.test(cast)]).toEqual([false, false])
    markCasters(root)
    expect([a.layers.test(cast), b.layers.test(cast)]).toEqual([true, true])
  })
})
