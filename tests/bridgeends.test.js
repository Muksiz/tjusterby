// Where bridges end and roads meet on them (src/world/roadmesh.js): the abutment past a road under the bridge (K108),
// the parapets round a raised junction's corners (K36), and small roads up to a junction's own edge (onasphalt.js, K119).
import '../scripts/lib/canvas-stub.js'
import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import * as THREE from 'three/webgpu'
import { mainMap, restoreMap } from '../scripts/lib/mainmap.js'
import { abutmentPast, bridges, cornerParapet, samplesOf } from '../src/world/roadmesh.js'
import { asphaltOn } from '../src/world/onasphalt.js'

const P = g => { const a = g.attributes.position; return Array.from({ length: a.count }, (_, i) => [a.getX(i), a.getY(i), a.getZ(i)]) }

describe('the abutment past a road under a bridge', () => {
  const run = Array.from({ length: 10 }, (_, i) => i)
  test('starts at the first place free to stand on beyond the road', () => {
    expect(abutmentPast(run, 2, 1, k => k < 3 || k > 5, () => 2)).toBe(6)
    expect(abutmentPast(run, 7, -1, k => k > 6 || k < 4, () => 2)).toBe(3)
  })
  test('none where nothing is free, only the last sample is, or the deck is in the ground there', () => {
    expect(abutmentPast(run, 2, 1, () => false, () => 2)).toBe(-1)
    expect(abutmentPast(run, 2, 1, k => k === 9, () => 2)).toBe(-1)
    expect(abutmentPast(run, 2, 1, k => k > 5, () => -.2)).toBe(-1)
  })
})

describe('a raised corner\'s parapet', () => {
  // a quarter circle round (0, 0), 6 out, at 8 up; the asphalt outside it or inside it
  const arc = Array.from({ length: 17 }, (_, i) => { const a = i / 16 * Math.PI / 2; return [6 * Math.cos(a), 6 * Math.sin(a), 8] })
  test('stands beside the kerb on the side away from the asphalt, over it and down past the deck', () => {
    for (const out of [1, -1]) {
      const [g, more] = cornerParapet(arc, out, () => 3), R = P(g).map(([x, , z]) => Math.hypot(x, z)), Y = P(g).map(p => p[1])
      expect(more).toBeUndefined()
      // (along the arc's normal is inwards)
      if (out > 0) expect(Math.max(...R)).toBeLessThan(6.01); else expect(Math.min(...R)).toBeGreaterThan(5.99)
      expect(Math.max(...Y)).toBeCloseTo(9.1, 5)
      expect(Math.min(...Y)).toBeCloseTo(6.68, 5)
    }
  })
  test('none on the ground, and only as far as the corner stands over it', () => {
    expect(cornerParapet(arc, 1, () => 7.9)).toEqual([])
    const [g] = cornerParapet(arc, 1, x => x > 3 ? 3 : 7.9)
    expect(Math.min(...P(g).map(p => p[0]))).toBeGreaterThan(2.4)
  })
})

describe('on the main map', () => {
  let M, L
  beforeAll(() => { M = mainMap(); L = M.L })
  afterAll(() => restoreMap())
  test('K108: under the ramp\'s deck past Helsingforsvägen there is a wall down to the ground, clear of the road', () => {
    const s = Object.values(M.N.segs).find(s => s.type === 'ramp' && s.pts.some(p => Math.hypot(p[0] - 1123.6, p[1] - 653) < 4))
    const g = new THREE.Group(), line = s.pts.map(p => Object.assign([p[0], p[1]], { y: p[2] })), own = L.roads.find(r => r.kind === 'ramp' && r.line.some(p => Math.hypot(p[0] - 1123.6, p[1] - 653) < 4)).id
    bridges(L, samplesOf(line), 2.9, g, own)
    g.updateMatrixWorld(true)
    const mid = s.pts.filter(p => p[1] > 656.5 && p[1] < 661)
    expect(mid.length).toBeGreaterThan(1)
    const deep = g.children.filter(m => m.isMesh && !m.isInstancedMesh).flatMap(m => P(m.geometry)).filter(([x, y, z]) => y < L.height(x, z) - .5)
    for (const p of mid) expect(Math.min(...deep.map(([x, , z]) => Math.hypot(x - p[0], z - p[1])))).toBeLessThan(3.6)
    const street = Object.values(M.N.segs).filter(s => s.street === 'Helsingforsvägen').flatMap(s => s.pts)
    for (const [x, , z] of deep.filter(p => p[2] > 651)) expect(Math.min(...street.map(q => Math.hypot(q[0] - x, q[1] - z)))).toBeGreaterThan(3.4)
  })
  test('K119: no asphalt between the junction\'s straight edge and the round end of its road', () => {
    const on = asphaltOn(L, [])
    expect(on(554.6, 316.2)).toBe(false)
    expect(on(556.2, 316.2)).toBe(true)
    expect(on(557.5, 317)).toBe(true)
  })
})
