// The hedges, fences, apple trees and sheds round the houses: where they stand (world/yards.js) and the meshes round the
// camera (world/yardmesh.js).
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { planYard, edgeOf, yardGrid, THINGS } from '../src/world/yards.js'
import { createYards, YARD_REACH } from '../src/world/yardmesh.js'
import { YARD_GEOS, YARD_FAR_GEOS } from '../src/assets/nature/yard.js'
import { finish } from '../src/world/slices.js'
import { offWalls } from '../src/world/geo.js'

const house = (x, z, style = 'frontman', more = {}) => ({ kind: 'house', style, x, z, w: 5.4, d: 5, h: 3.9, a: 0, ...more })
const open = () => true
const EDGES = new Set(['hedge', 'picket', 'plank', 'rail'].map(k => THINGS.indexOf(k)))
const row = (n = 40, gap = 7.6, style) => Array.from({ length: n }, (_, i) => house(i * gap, 0, style))

describe('a yard', () => {
  test('is the same every time, and its edge follows the design of the house', () => {
    const [a] = row(1)
    expect(planYard(a, [a], open)).toEqual(planYard(a, [a], open))
    for (const [style, kind] of [['frontman', 'hedge'], ['jugend', 'picket'], ['nordic', 'plank'], ['allmoge', 'rail']]) {
      const kinds = new Set(row(30, 60, style).flatMap(h => planYard(h, [h], open)).map(t => t[0]).filter(t => EDGES.has(t)))
      expect([...kinds]).toEqual([THINGS.indexOf(kind)])
    }
  })
  test('apartment houses, barns and cabins have none', () => {
    for (const h of [{ kind: 'block' }, { kind: 'barn' }, { kind: 'house', style: 'aframe' }, { kind: 'block', style: 'lamell' }]) {
      expect(edgeOf(h)).toBe(null)
      expect(planYard({ ...house(0, 0), style: undefined, ...h }, [], open)).toEqual([])
    }
  })
  test('in a row of houses nothing stands in a house, nor on the neighbour\'s side', () => {
    const list = row()
    let n = 0
    for (const h of list) for (const [, x, z] of planYard(h, list, open)) {
      n++
      for (const o of list) { expect(offWalls(o, x, z)).toBeGreaterThan(.25); if (o !== h) expect(offWalls(o, x, z)).toBeGreaterThanOrEqual(offWalls(h, x, z) * .9) }
    }
    expect(n).toBeGreaterThan(100)
  })
  test('the way to the door is open, whichever way the house is turned', () => {
    for (const a of [0, .7, -2]) for (let i = 0; i < 20; i++) {
      const h = house(i * 50, 0, 'frontman', { a })
      for (const [t, x, z] of planYard(h, [h], open)) {
        const u = (x - h.x) * Math.cos(a) - (z - h.z) * Math.sin(a), v = (x - h.x) * Math.sin(a) + (z - h.z) * Math.cos(a)
        if (v > h.d / 2 && EDGES.has(t)) expect(Math.abs(u)).toBeGreaterThan(1.6)
      }
    }
  })
  test('nothing stands where the ground is taken', () => {
    for (const h of row(30, 50)) for (const [, , z] of planYard(h, [h], (x, z) => z < 2)) expect(z).toBeLessThan(2)
    expect(planYard(house(0, 0), [], () => false)).toEqual([])
  })
})

test('the lookup finds the houses within reach and no others', () => {
  const list = row(60), got = yardGrid(list).near(100, 0, 40)
  expect(new Set(got)).toEqual(new Set(list.filter(h => Math.abs(h.x - 100) < 40)))
})

describe('the meshes round the camera', () => {
  const make = (houses, more = {}) => createYards(new THREE.Scene(), { houses, free: open, yAt: () => 2, ...more })
  const run = (y, eye) => { for (let i = 0; i < 400; i++) y.update(eye) }
  const total = y => y.meshes.reduce((n, m) => n + m.count, 0)
  const near = [...row(20), ...row(20).map(h => ({ ...h, x: h.x + 3000 }))]

  test('only the yards near the camera are drawn in detail', () => {
    const y = make(near)
    run(y, new THREE.Vector3(1500, 20, 0))
    expect(total(y)).toBe(0)
    run(y, new THREE.Vector3(0, 20, 0))
    expect(total(y)).toBeGreaterThan(20)
    const m = new THREE.Matrix4()
    for (const mesh of y.meshes) for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, m); expect(m.elements[12]).toBeLessThan(YARD_REACH.high + 20) }
    for (const m of y.meshes) { expect(m.castShadow).toBe(false); expect(m.visible).toBe(m.count > 0); expect(m.userData.dynamic).toBe(true) }
    run(y, new THREE.Vector3(0, 900, 0))
    expect(total(y)).toBe(0)
  })
  test('standing still, or moving a little, sends nothing to the GPU', () => {
    const y = make(near), eye = new THREE.Vector3(0, 20, 0)
    run(y, eye)
    const versions = () => y.meshes.map(m => m.instanceMatrix.version), v = versions()
    run(y, eye); eye.x += 5; run(y, eye)
    expect(versions()).toEqual(v)
  })
  test('a yard the sea or a road takes is gone after a refresh, the others stay', () => {
    let taken = false
    const y = make(near, { free: x => !taken || x > 40 }), eye = new THREE.Vector3(60, 20, 0), before = (run(y, eye), total(y))
    taken = true
    y.refresh(-50, -50, 40, 50)
    run(y, eye)
    expect(total(y)).toBeLessThan(before)
    expect(total(y)).toBeGreaterThan(0)
    const m = new THREE.Matrix4()
    for (const mesh of y.meshes) for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, m); expect(m.elements[12]).toBeGreaterThan(40) }
  })
  test('low quality reaches less far', () => {
    const y = make(row(60)), eye = new THREE.Vector3(0, 10, 0), high = (run(y, eye), total(y))
    y.setQuality(true); run(y, eye)
    expect(total(y)).toBeLessThan(high)
    expect(total(y)).toBeGreaterThan(0)
  })
})

describe('the yards from afar', () => {
  const make = (houses, more = {}) => createYards(new THREE.Scene(), { houses, free: open, yAt: () => 2, ...more })
  const run = (y, eye) => { for (let i = 0; i < 400; i++) y.update(eye) }
  const squares = y => [...y.far.chunks.values()].filter(c => c.mesh)
  // the houses whose triangles are drawn from afar, and those whose aren't; each of them wholly one or the other
  const shown = y => {
    const on = new Set(), off = new Set()
    for (const c of squares(y)) for (const [h, { at, count }] of c.parts) {
      const tris = Array.from({ length: count / 3 }, (_, i) => new Set(c.mesh.geometry.index.array.subarray(at + i * 3, at + i * 3 + 3)).size === 3)
      expect(new Set(tris).size).toBe(1)
      ;(tris[0] ? on : off).add(h)
    }
    return { on, off }
  }
  const list = [...row(60), ...row(20).map(h => ({ ...h, x: h.x + 3000 }))]
  const planted = list.filter(h => planYard(h, yardGrid(list).near(h.x, h.z, 34), open).length)

  test('every yard is there as soon as the map is built, before the camera comes', () => {
    const y = make(list)
    finish(y.steps())
    expect(shown(y).on).toEqual(new Set(planted))
    expect(y.far.dirty.size).toBe(0)
    for (const { mesh, parts } of squares(y)) {
      const p = mesh.geometry.attributes.position, box = new THREE.Box3().setFromBufferAttribute(p), own = new THREE.Box3()
      for (const h of parts.keys()) own.expandByPoint(new THREE.Vector3(h.x, 2, h.z))
      expect(own.expandByScalar(14).containsBox(box)).toBe(true)
      expect(mesh.castShadow).toBe(false)
    }
  })
  test('those drawn in detail are left out, and are back once the camera has gone', () => {
    const y = make(list), eye = new THREE.Vector3(0, 20, 0)
    finish(y.steps())
    const whole = squares(y).map(c => c.mesh.geometry.index.array.slice())
    run(y, eye)
    const { on, off } = shown(y)
    expect(off).toEqual(new Set(planted.filter(h => Math.hypot(h.x, h.z) < Math.sqrt(YARD_REACH.high ** 2 - 18 ** 2))))
    expect(on.size + off.size).toBe(planted.length)
    // (a few pieces of the index sent, not all of it)
    const { index } = squares(y)[0].mesh.geometry
    expect(index.updateRanges.length).toBeGreaterThan(0)
    expect(index.updateRanges.reduce((n, r) => n + r.count, 0)).toBeLessThan(index.count)
    run(y, new THREE.Vector3(1500, 20, 0))
    expect(squares(y).map(c => c.mesh.geometry.index.array)).toEqual(whole)
  })
  test('what changes but is never drawn does not pile up', () => {
    const y = make(list)
    finish(y.steps())
    for (let i = 0; i < 40; i++) for (const x of [0, 1500]) y.update(new THREE.Vector3(x, 20, 0))
    for (const c of squares(y)) {
      const { index } = c.mesh.geometry
      expect(index.updateRanges.length).toBeLessThan(70)
      for (const r of index.updateRanges) expect(r.start + r.count).toBeLessThanOrEqual(index.count)
    }
  })
  test('without the building step they come in the streaming time, and after a change only that square is made again', () => {
    let taken = false
    const y = make(list, { free: x => !taken || x > 40 }), eye = new THREE.Vector3(1500, 20, 0)
    run(y, eye)
    expect(shown(y).on).toEqual(new Set(planted))
    const before = new Map(squares(y).map(c => [c, c.mesh]))
    taken = true
    y.refresh(-50, -50, 40, 50)
    run(y, eye)
    expect([...before].filter(([c, m]) => c.mesh !== m).length).toBe(1)
    for (const h of shown(y).on) expect(h.x).toBeGreaterThan(30)
  })
  test('a house that is gone or moved takes its yard with it', () => {
    const houses = list.map(h => ({ ...h })), y = make(houses)
    finish(y.steps())
    const gone = houses.find(h => shown(y).on.has(h)), moved = { ...gone, x: 6000 }
    houses.splice(houses.indexOf(gone), 1, moved)
    y.houses()
    run(y, new THREE.Vector3(1500, 20, 0))
    expect(shown(y).on.has(gone)).toBe(false)
    expect(squares(y).some(c => c.parts.has(moved))).toBe(true)
  })
  test('they take far fewer triangles than in detail', () => {
    for (const k of THINGS) {
      const n = g => (g.index?.count ?? g.attributes.position.count) / 3
      expect(n(YARD_FAR_GEOS[k]())).toBeLessThan(n(YARD_GEOS[k]()) / 1.9)
    }
  })
})
