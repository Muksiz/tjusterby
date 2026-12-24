// Headless tests for the ground kept under the roads (src/world/roadfloor.js): the terrain is a grid of points q apart
// with flat triangles between them, and its points lowered by the floor keep every triangle under every road surface the
// road layer draws, at every detail the terrain is drawn at, on the whole main map. Run with `bun test`.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test, afterAll } from 'bun:test'
import * as THREE from 'three'
import { mainMap, restoreMap } from '../scripts/lib/mainmap.js'
import { createRoadLayer } from '../src/world/roadmesh.js'
import { createRoadFloor, floorCells, UNDER } from '../src/world/roadfloor.js'

afterAll(restoreMap)

// the terrain's height at (x, z) with points q apart, heights yAt(x, z, q) (terrain.js sampleRegionHeights): the higher of
// the two ways its square may be cut in two (buildRegionBuffers picks one by the heights; either must stay under)
const meshY = (x, z, q, yAt) => {
  const i = Math.floor(x / q), j = Math.floor(z / q), fx = x / q - i, fz = z / q - j
  const a = yAt(i * q, j * q, q), b = yAt(i * q, (j + 1) * q, q), a1 = yAt((i + 1) * q, j * q, q), b1 = yAt((i + 1) * q, (j + 1) * q, q)
  const one = fz > fx ? a + (b1 - b) * fx + (b - a) * fz : a + (a1 - a) * fx + (b1 - a1) * fz
  const two = fx + fz < 1 ? a + (a1 - a) * fx + (b - a) * fz : b1 + (b - b1) * (1 - fx) + (a1 - b1) * (1 - fz)
  return Math.max(one, two)
}
const LODS = [.5, 1, 2, 4, 8]   // lod.js chunkLod's spacings

// a flat strip of road along x from x0 to x1, half-width h, at height y(x) (two triangles a unit long each)
function strip(x0, x1, h, y) {
  const pos = []
  for (let x = x0; x < x1; x++) {
    const a = [x, y(x), -h], b = [x + 1, y(x + 1), -h], c = [x + 1, y(x + 1), h], d = [x, y(x), h]
    pos.push(...a, ...d, ...c, ...a, ...c, ...b)
  }
  return { pos: new Float32Array(pos), idx: null, e: null }
}

describe('the floor', () => {
  test('a road\'s cells lie under its surface, and no further out', () => {
    const f = createRoadFloor()
    f.set('a', [strip(0, 20, 3.5, () => 2)])
    expect(f.at(10, 0)).toBeCloseTo(2 - UNDER, 5)
    expect(f.at(10, 3.4)).toBeCloseTo(2 - UNDER, 5)
    // (beyond its edge's cell: nothing, unless the point's triangles reach it)
    expect(f.at(10, 5.5)).toBe(Infinity)
    expect(f.at(10, 5.5, 2)).toBeCloseTo(2 - UNDER, 5)
    expect(f.at(-3, 0, 2)).toBe(Infinity)
  })

  test('on a slope a cell is never over the surface over it, nor much under it', () => {
    const f = createRoadFloor(), y = x => x * .12
    f.set('a', [strip(0, 40, 3.5, y)])
    for (let x = .05; x < 40; x += .37) for (let z = -3.4; z < 3.4; z += .53) {
      const at = f.at(x, z)
      expect(at).toBeLessThanOrEqual(y(x) - UNDER + 1e-6)
      expect(at).toBeGreaterThan(y(x) - UNDER - .25)
    }
  })

  test('taken away or replaced, a piece leaves the others as they were', () => {
    const f = createRoadFloor()
    f.set('low', [strip(0, 10, 2, () => 1)])
    f.set('high', [strip(5, 15, 2, () => 3)])
    expect(f.at(12, 0)).toBeCloseTo(3 - UNDER, 5)
    expect(f.at(7, 0)).toBeCloseTo(1 - UNDER, 5)
    f.remove('low')
    expect(f.at(7, 0)).toBeCloseTo(3 - UNDER, 5)
    expect(f.at(2, 0)).toBe(Infinity)
    f.set('high', [strip(5, 15, 2, () => 4)])
    expect(f.at(12, 0)).toBeCloseTo(4 - UNDER, 5)
    f.set('low', [strip(0, 10, 2, () => 1)])
    expect(f.at(7, 0)).toBeCloseTo(1 - UNDER, 5)
    expect(f.size).toBe(2)
  })

  test('walls are left out: only what faces up or down counts', () => {
    let n = 0
    floorCells(new Float32Array([0, 0, 0, 1, 0, 0, 0, 5, 0]), null, null, () => n++)
    expect(n).toBe(0)
  })

  test('in a cutting, the coarse terrain rises through the road without it and never with it', () => {
    // (a wide road at 0 along x in a valley whose sides climb 1 in 1 from 1.2 out past its edge; the ground under it at
    // its bed, ROAD_UP under the surface)
    const h = 5, natural = (x, z) => Math.max(-.12, Math.abs(z) - h - 1.2)
    const f = createRoadFloor()
    f.set('road', [strip(-50, 50, h, () => 0)])
    const floored = (x, z, q) => Math.min(natural(x, z), f.at(x, z, q))
    for (const q of LODS) {
      let worst = -Infinity, before = -Infinity
      for (let x = -30.3; x < 30; x += .7) for (let z = -h; z <= h; z += .25) {
        worst = Math.max(worst, meshY(x + .01, z + .013, q, floored))
        before = Math.max(before, meshY(x + .01, z + .013, q, natural))
      }
      expect(worst).toBeLessThanOrEqual(-UNDER + 1e-6)
      if (q >= 4) expect(before).toBeGreaterThan(.1)
    }
  })
})

describe('the main map', () => {
  const M = mainMap(), L = M.L
  const layer = createRoadLayer(L, new THREE.Group())
  // (the middle of every surface triangle the road layer draws, flat enough to drive on)
  const pts = []
  layer.group.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || !o.material.userData.surface) return
    o.updateMatrixWorld(true)
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld), p = g.attributes.position.array, idx = g.index?.array
    const n = idx ? idx.length : p.length / 3
    for (let k = 0; k + 2 < n; k += 3) {
      const v = [0, 1, 2].map(m => (idx ? idx[k + m] : k + m) * 3)
      const ux = p[v[1]] - p[v[0]], uy = p[v[1] + 1] - p[v[0] + 1], uz = p[v[1] + 2] - p[v[0] + 2]
      const wx = p[v[2]] - p[v[0]], wy = p[v[2] + 1] - p[v[0] + 1], wz = p[v[2] + 2] - p[v[0] + 2]
      const ny = uz * wx - ux * wz, nl = Math.hypot(uy * wz - uz * wy, ny, ux * wy - uy * wx)
      if (!nl || Math.abs(ny) < .9 * nl) continue
      pts.push([0, 1, 2].reduce((s, c) => s + p[v[c]], 0) / 3, [0, 1, 2].reduce((s, c) => s + p[v[c] + 1], 0) / 3, [0, 1, 2].reduce((s, c) => s + p[v[c] + 2], 0) / 3)
    }
    g.dispose()
  })
  const plain = (x, z) => L.height(x, z), floored = (x, z, q) => Math.min(L.height(x, z), layer.floor.at(x, z, q))

  test('every road surface drawn is kept on the floor', () => {
    expect(pts.length).toBeGreaterThan(100000)
    for (let i = 0; i < pts.length; i += 3) expect(layer.floor.at(pts[i], pts[i + 2])).toBeLessThan(pts[i + 1])
  })

  test('the terrain at every detail lies under every road surface', () => {
    for (const q of LODS) {
      const over = []
      let before = 0
      for (let i = 0; i < pts.length; i += 3) {
        const x = pts[i], y = pts[i + 1], z = pts[i + 2]
        if (meshY(x, z, q, floored) > y + 1e-3) over.push([q, +x.toFixed(1), +z.toFixed(1), +(meshY(x, z, q, floored) - y).toFixed(2)])
        if (q === 8 && meshY(x, z, q, plain) > y + 1e-3) before++
      }
      expect(over.slice(0, 10)).toEqual([])
      // (as the ground was drawn before: far off, poking through all over)
      if (q === 8) expect(before).toBeGreaterThan(1000)
    }
  })

  test('a road redrawn (the road tool, a street shown and hidden) keeps the floor as it is drawn', () => {
    const sid = Object.keys(L.net.N.segs).find(id => L.net.N.segs[id].type === 'vag')
    const [x, z] = L.net.N.segs[sid].pts[1]
    const was = layer.floor.at(x, z, .5)
    expect(was).toBeLessThan(Infinity)
    layer.update({ changed: [sid] })
    expect(layer.floor.at(x, z, .5)).toBeCloseTo(was, 4)
  })
})
