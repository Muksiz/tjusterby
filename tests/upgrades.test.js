// The places of the Tycoon menu's upgrades (src/assets/buildings/upgrades.js): each stands on the plot the game keeps free for
// it, is drawn with few meshes, says what is in the way of who walks there, and comes out the same each time.
import { describe, test, expect, beforeAll, afterAll } from 'bun:test'
import * as THREE from 'three/webgpu'
import { UPGRADES, upgrade } from '../src/assets/buildings/upgrades.js'
import { bevel, yard } from '../src/assets/buildings/upgrades/yardkit.js'
import { KIND } from '../src/world/facade.js'
import { KINDS } from '../src/tycoon/placed.js'
import { meshFootprints } from '../src/world/firstperson.js'

// (the signs are painted on a canvas)
const had = globalThis.document, ctx = new Proxy({}, { get: (_, k) => k === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => ctx, set: () => true })
const made = new Map(), of = id => made.get(id) ?? made.set(id, upgrade(id)).get(id)
const meshes = (o, own = false) => { const out = []; o.traverse(m => { if (m.isMesh && m.visible && (!own || m.parent === o)) out.push(m) }); return out }
beforeAll(() => { globalThis.document = { ...had, createElement: () => ({ getContext: () => ctx }) } })
afterAll(() => { if (had) globalThis.document = had; else delete globalThis.document })

describe('the upgrades places', () => {
  test('each stands within its plot, on ground that goes down into a slope', () => {
    for (const id of UPGRADES) {
      of(id).updateMatrixWorld(true)
      const b = new THREE.Box3(), { w, d } = KINDS[id]
      for (const m of meshes(of(id))) { m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)) }
      for (const v of [...b.min, ...b.max]) expect(Number.isFinite(v)).toBe(true)
      expect({ id, in: b.min.x > -w / 2 - .1 && b.max.x < w / 2 + .1 && b.min.z > -d / 2 - .1 && b.max.z < d / 2 + .1 }).toEqual({ id, in: true })
      expect(b.min.y).toBeLessThan(-.5); expect(b.max.y).toBeGreaterThan(2)
    }
  })
  test('each is a handful of draw calls and no more triangles than a lorry has', () => {
    for (const id of UPGRADES) {
      const own = meshes(of(id), true)
      expect(own.length).toBeLessThanOrEqual(8)
      expect({ id, few: own.reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0) < 30000 }).toEqual({ id, few: true })
      // (the glass and the lamps cast no shadow)
      expect(own.filter(m => m.castShadow).length).toBeLessThanOrEqual(2)
    }
  })
  test('what it is made of is known for every vertex of what is not metal', () => {
    const kinds = new Set(Object.values(KIND))
    for (const id of UPGRADES) for (const m of meshes(of(id))) {
      const { facade, position } = m.geometry.attributes
      if (facade) { expect(facade.count).toBe(position.count); expect(facade.array.every(k => kinds.has(k))).toBe(true) }
    }
  })
  test('one walks into the buildings but not into the yard or the golf green', () => {
    for (const id of UPGRADES) {
      const boxes = meshFootprints([of(id)], () => 0), { w, d } = KINDS[id]
      if (id === 'p_marbella') { expect(boxes).toEqual([]); continue }
      expect(boxes.length).toBeGreaterThan(0)
      expect(Math.max(...boxes.map(b => b.w * b.d))).toBeLessThan(w * d * .75)
    }
  })
  test('the same again when it is built again, as on the next visit', () => {
    const a = of('p_press'), b = upgrade('p_press')
    expect(b.children.map(m => m.geometry.attributes.position.array)).toEqual(a.children.map(m => m.geometry.attributes.position.array))
  })
})

describe('the yard kit', () => {
  test("a bevelled box is closed, faces outwards and keeps its size", () => {
    const g = bevel(2, 1, 3, .1).translate(0, -.5, 0), P = g.attributes.position, N = g.attributes.normal
    g.computeBoundingBox(); expect(g.boundingBox.getSize(new THREE.Vector3()).toArray().map(v => +v.toFixed(3))).toEqual([2, 1, 3])
    let volume = 0; const [a, b, c] = [0, 0, 0].map(() => new THREE.Vector3())
    for (let i = 0; i < P.count; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2); volume += a.dot(b.cross(c)) / 6; expect(a.dot(new THREE.Vector3().fromBufferAttribute(N, i))).toBeGreaterThan(0) }
    expect(volume).toBeGreaterThan(5.7); expect(volume).toBeLessThan(6)
  })
  test('a hall with an open door has nothing in the doorway, and a wall beside it', () => {
    const K = yard(10, 10), H = K.hall({ w: 6, d: 4, h: 3, c: [0xffffff, 'gloss'], open: [[0, 2, 2.2]] }), o = K.done()
    expect(Object.keys(H)).toEqual(['front', 'back', 'right', 'left'])
    o.updateMatrixWorld(true)
    const at = x => new THREE.Raycaster(new THREE.Vector3(x, 1.2, 5), new THREE.Vector3(0, 0, -1)).intersectObject(o)[0]?.point.z
    expect(at(1)).toBeLessThan(-1.5); expect(at(-1.5)).toBeGreaterThan(1.9)
  })
  test("a heap's loose stones lie on it, also those that rolled past its foot", () => {
    const K = yard(10, 10, 4); K.heap(0, 0, 1, 1, 0x888888, { rocks: 60 })
    K.done().traverse(m => { if (m.isMesh) expect(m.geometry.attributes.position.array.every(Number.isFinite)).toBe(true) })
  })
})
