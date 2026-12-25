// Where bridges end and roads meet on them (src/world/roadmesh.js): the abutment past a road under the bridge (K108),
// the parapets round a raised junction's corners (K36), and small roads up to a junction's own edge (onasphalt.js, K119).
import '../scripts/lib/canvas-stub.js'
import { test, expect, describe, beforeAll, afterAll } from 'bun:test'
import * as THREE from 'three/webgpu'
import { mainMap, restoreMap } from '../scripts/lib/mainmap.js'
import { abutmentPast, bar, bridges, cornerParapet, lastShut, mouthDashes, samplesOf, toMouth } from '../src/world/roadmesh.js'
import { stopLevel } from '../src/world/fleet.js'
import { busStopOn, ROAD_UP } from '../src/world/land.js'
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

describe('a parapet', () => {
  const S = samplesOf(Array.from({ length: 11 }, (_, i) => Object.assign([i * 2, 0], { y: 5 })))
  test('is closed all round: every edge of it has a face on either side', () => {
    const g = bar(S, 0, .4, 1.1, -1.3, [true, false]), V = P(g).map(p => p.map(v => v.toFixed(3)).join()), seen = new Map(), ix = g.index.array
    for (let t = 0; t < ix.length; t += 3) for (let k = 0; k < 3; k++) { const e = [V[ix[t + k]], V[ix[t + (k + 1) % 3]]].sort().join('|'); seen.set(e, (seen.get(e) ?? 0) + 1) }
    expect([...seen.values()].every(n => n === 2)).toBe(true)
  })
  test('comes down at the end where the bridge meets the ground, full height at the other', () => {
    const top = x => Math.max(...P(bar(S, 0, .4, 1.1, -1.3, [true, false])).filter(p => Math.abs(p[0] - x) < .01).map(p => p[1]))
    expect(top(0)).toBeCloseTo(5.15); expect(top(20)).toBeCloseTo(6.1); expect(top(4)).toBeCloseTo(6.1)
  })
})

describe('the ground at a bus stop', () => {
  test('is level with its road out under the bays and the shelters, and as it was further off', () => {
    const line = Array.from({ length: 81 }, (_, i) => Object.assign([i * 2 - 80, 0], { y: 4 })), st = busStopOn('v', { line, w: 7 }, [0, 0]), hill = (x, z) => 3 + z * .1, h = stopLevel(hill, st)
    for (const [x, z] of [[0, 6], [0, -10], [8, 9], [-8, -9]]) expect(h(x, z)).toBeCloseTo(4 - ROAD_UP, 5)
    for (const [x, z] of [[0, 30], [70, 6]]) expect(h(x, z)).toBe(hill(x, z))
    expect(stopLevel(hill, null)).toBe(hill)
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

describe('a bridge wall beside a junction', () => {
  const S = Array.from({ length: 8 }, (_, i) => ({ x: i * 1.5, y: 8, z: 0, s: i * 1.5, rx: 0, rz: 1 }))
  test('goes on to where the mouth opens, between two samples too', () => {
    const p = lastShut(S[2], S[3], q => q.s > 4)
    expect(p.s).toBeLessThanOrEqual(4)
    expect(p.s).toBeGreaterThan(3.9)
    expect(p.x).toBeCloseTo(p.s)
  })
  test('runs past the bridge to a mouth close by, both ways, but not to one far off nor where the road is down', () => {
    const over = S.map(() => 1), last = a => a[a.length - 1].s
    const on = toMouth(S, over, 2, 1, q => q.s > 5), back = toMouth(S, over, 5, -1, q => q.s < 5)
    expect(on.map(q => q.s).slice(0, -1)).toEqual([4.5])
    expect(last(on)).toBeGreaterThan(4.9)
    expect(back.map(q => q.s).slice(0, -1)).toEqual([6])
    expect(last(back)).toBeLessThan(5.1)
    expect(toMouth(S, over, 0, 1, q => q.s > 9)).toEqual([])
    expect(toMouth(S, over.map((_, i) => i > 2 ? .2 : 1), 2, 1, q => q.s > 5)).toEqual([])
    expect(toMouth(S, over, 7, 1, () => false)).toEqual([])
  })
  test('the nose between a road and a ramp, a unit long, has one only where asked for', () => {
    const nose = [[0, 0, 8], [.5, .1, 8], [1, 0, 8]]
    expect(cornerParapet(nose, 1, () => 3)).toEqual([])
    expect(cornerParapet(nose, 1, () => 3, 1.1, .4)).toHaveLength(1)
  })
})

describe('the broken line across a mouth', () => {
  test('is one even line over the junction and the joint past it', () => {
    // a mouth from 13 before the node to 6 past it: over a segment of 9 that ends at the node, the one before and the one after
    const at = [
      ...mouthDashes(16, 20, 20, 29).map(d => d.map(s => s - 29)),
      ...mouthDashes(0, 9, 9, 9).map(d => d.map(s => s - 9)),
      ...mouthDashes(0, 6, 30, 0)].sort((a, b) => a[0] - b[0])
    const line = []
    for (const [a, b] of at) { const l = line[line.length - 1]; if (l && a - l[1] < .01) l[1] = b; else line.push([a, b]) }
    expect(line.length).toBeGreaterThan(7)
    for (const [k, [a, b]] of line.entries()) {
      expect(b - a).toBeGreaterThan(.6)
      expect(b - a).toBeLessThan(1.01)
      if (k) expect(Math.abs(a - line[k - 1][1] - 1)).toBeLessThan(.41)
    }
  })
  test('nothing where the mouth only touches the segment', () => {
    expect(mouthDashes(0, .2, 30, -9)).toEqual([])
    expect(mouthDashes(29.8, 30, 30, 39)).toEqual([])
  })
})
