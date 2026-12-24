// The hedges, fences, apple trees and sheds round the houses: where they stand (world/yards.js) and the meshes round the
// camera (world/yardmesh.js).
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { planYard, edgeOf, yardGrid, THINGS } from '../src/world/yards.js'
import { createYards, YARD_REACH } from '../src/world/yardmesh.js'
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

  test('nothing is worked out before the camera is near, then only the yards there', () => {
    const y = make(near)
    run(y, new THREE.Vector3(1500, 20, 0))
    expect([y.plans.size, total(y)]).toEqual([0, 0])
    run(y, new THREE.Vector3(0, 20, 0))
    expect(total(y)).toBeGreaterThan(20)
    for (const h of y.plans.keys()) expect(h.x).toBeLessThan(YARD_REACH.high)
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
