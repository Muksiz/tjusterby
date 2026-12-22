// Shoulders, verges and small roads end at the asphalt's edge (src/world/onasphalt.js, lanes.js toEdge), and a corner's
// shoulder is as wide as each road's own at either end (roadsurface.js kerbVerge).
import { describe, expect, test } from 'bun:test'
import { asphaltSet, addFills, addRoad, cutAway, asphaltSide } from '../src/world/onasphalt.js'
import { ribbons, toEdge, offRoads } from '../src/world/lanes.js'
import { kerbVerge } from '../src/world/roadsurface.js'

const square = (x0, z0, x1, z1, y = 0) => ({ fills: [{ c: [(x0 + x1) / 2, (z0 + z1) / 2, y], pts: [[x0, z0, y], [x1, z0, y], [x1, z1, y], [x0, z1, y]] }] })
const area = (P, idx) => { let A = 0; for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => idx[i + k] * 3); A += Math.abs((P[b] - P[a]) * (P[c + 2] - P[a + 2]) - (P[b + 2] - P[a + 2]) * (P[c] - P[a])) / 2 } return A }
// a strip 10 long and 1 wide along x
const strip = (y = 0) => ({ pos: new Float32Array([0, y, 0, 10, y, 0, 10, y, 1, 0, y, 1]), idx: [0, 2, 1, 0, 3, 2] })

describe('what lies on asphalt', () => {
  test('a junction\'s fan and a road\'s rows are asphalt, their edge is not', () => {
    const set = asphaltSet()
    addFills(set, square(0, 0, 10, 10))
    addRoad(set, [0, 10, 20].map(z => ({ x: 50, z, row: [[47, 0, z], [53, 0, z]] })))
    expect(set.at(5, 5)).toBe(true)
    expect(set.at(0, 5)).toBe(false)
    expect(set.at(11, 5)).toBe(false)
    expect(set.at(52, 15)).toBe(true)
    expect(set.at(54, 15)).toBe(false)
    expect(set.at(5, 5, .5)).toBe(true)
    expect(set.at(5, 5, 6)).toBe(false)
  })
  test('a strip across it is cut along its edge', () => {
    const set = asphaltSet(), { pos, idx } = strip()
    addFills(set, square(4, -5, 7, 5))
    const { arrays: [P], idx: I } = cutAway([[pos, 3]], idx, set)
    expect(area(P, I)).toBeCloseTo(7, 0)
    expect(area(P, I)).toBeGreaterThan(6.9)
    for (const i of I) expect(P[i * 3] < 4.2 || P[i * 3] > 6.8).toBe(true)
  })
  test('one beside it, or under a bridge, is left as it is', () => {
    const set = asphaltSet(), { pos, idx } = strip()
    addFills(set, square(0, 1, 10, 5))
    addFills(set, square(4, -5, 7, 5, 6))
    expect(cutAway([[pos, 3]], idx, set)).toBe(null)
  })
  test('one all on it goes', () => {
    const set = asphaltSet(), { pos, idx } = strip()
    addFills(set, square(-5, -5, 15, 5))
    expect(cutAway([[pos, 3]], idx, set).idx.length).toBe(0)
  })
})

test('the asphalt is on the side it lies on, wherever its fill has its middle', () => {
  const set = asphaltSet(), kerb = [[0, 0, 0], [5, 0, 0], [10, 0, 0]]
  addFills(set, square(-5, 0, 15, 6))
  expect(asphaltSide(kerb, set, [5, 3])).toBe(1)
  expect(asphaltSide(kerb, set, [5, -3])).toBe(1)
  expect(asphaltSide([...kerb].reverse(), set, [5, -3])).toBe(-1)
  expect(asphaltSide(kerb, asphaltSet(), [5, -3])).toBe(-1)
})

describe('a small road', () => {
  const run = (pts, on) => {
    const made = ribbons([{ kind: 0, pts }], () => 0), pos = made.pos.slice(), uv = made.uv.slice(), out = new Uint32Array(made.idx.length)
    const under = Uint8Array.from(made.lift, (_, v) => on(pos[v * 3], pos[v * 3 + 2]) ? 1 : 0)
    toEdge(made, under, on, pos, uv)
    return { pos, used: Array.from(out.slice(0, offRoads(made.idx, under, out))) }
  }
  test('ends at the edge it meets, straight on or at a slant', () => {
    for (const pts of [[[0, 0], [0, 21]], [[-15, 0], [6, 21]]]) {
      const { pos, used } = run(pts, (_, z) => z > 13)
      const zs = used.map(v => pos[v * 3 + 2])
      expect(Math.max(...zs)).toBeLessThan(13.05)
      expect(Math.max(...zs)).toBeGreaterThan(12.95)
    }
  })
  test('is as it was where no road is', () => {
    const { pos, used } = run([[0, 0], [0, 21]], () => false)
    expect(Math.max(...used.map(v => pos[v * 3 + 2]))).toBeCloseTo(21)
  })
})

test('a corner between a paved road and a dirt road: its verge as wide as each at either end, narrowing evenly', () => {
  const pts = Array.from({ length: 13 }, (_, i) => [i, 0, 0]), wide = o => {
    const g = kerbVerge(pts, () => [0, 1], () => -.2, o), P = g.attributes.position.array, at = new Map()
    for (let i = 0; i < P.length; i += 3) at.set(Math.round(P[i] * 100), Math.max(at.get(Math.round(P[i] * 100)) ?? 0, P[i + 2]))
    return [...at].sort((a, b) => a[0] - b[0]).map(e => e[1])
  }
  const W = wide({ from: 1, to: 0 }), full = wide({}), thin = wide({ narrow: true })
  expect(W[0]).toBeCloseTo(full[0])
  expect(W.at(-1)).toBeCloseTo(thin[0])
  for (let i = 1; i < W.length; i++) { expect(W[i]).toBeLessThanOrEqual(W[i - 1] + 1e-6); expect(W[i - 1] - W[i]).toBeLessThan(.3) }
})
