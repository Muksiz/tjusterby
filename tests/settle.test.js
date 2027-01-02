// The ground under the houses and small roads (src/world/settle.js), the wide dirt roads narrowed to the small ones
// (roadends.js), and the map check's text taken in once (taken.js). Run with `bun test`.
import { describe, test, expect } from 'bun:test'
import { settleGround } from '../src/world/settle.js'
import { thinEnds, runUnder, drawnLanes } from '../src/world/roadends.js'
import { widthAlong, streets } from '../src/world/roadgraph.js'
import { stampOf, lessTaken, marksLeft } from '../src/world/taken.js'

describe('the ground under a house and a small road', () => {
  const slope = (x, z) => 5 + x * .15 + Math.sin(z) * .2
  test('level under a house, the ground its own further out', () => {
    const g = settleGround(slope), h = { x: 0, z: 0, w: 8, d: 6, a: .4 }
    g.house(h)
    const ys = [[0, 0], [2, 1], [-2, -1], [3, 0]].map(p => g.height(...p))
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(1e-6)
    expect(g.height(30, 0)).toBe(slope(30, 0))
    // (no step on the way out)
    for (let x = 0; x < 20; x += .25) expect(Math.abs(g.height(x + .25, 0) - g.height(x, 0))).toBeLessThan(.2)
    g.drop(h)
    expect(g.height(2, 1)).toBe(slope(2, 1))
  })
  test('level across a small road and smoother along it', () => {
    const rough = (x, z) => Math.sin(x * 1.3) * .5 + z * .2, g = settleGround(rough)
    g.lane({ w: 2.2, pts: [[0, 0], [60, 0]] })
    let was = 0, now = 0
    for (let x = 10; x < 50; x++) {
      expect(Math.abs(g.height(x, 1) - g.height(x, -1))).toBeLessThan(.02)
      was += Math.abs(rough(x + 1, 0) - rough(x, 0)); now += Math.abs(g.height(x + 1, 0) - g.height(x, 0))
    }
    expect(now).toBeLessThan(was * .2)
  })
  test('the last of a small road runs on from the edge of the bigger one, whatever rise the bank makes there', () => {
    // (a road along x = 0, 4 wide each side, its bank a unit and a half high just outside it, the ground falling away beyond)
    const bank = x => x < 4 ? 3 : 3 + 1.5 * Math.exp(-((x - 6) ** 2) / 3) - Math.max(0, x - 7) * .1, g = settleGround(bank, { roadD: x => Math.max(0, Math.abs(x) - 4) })
    g.lane({ w: 2.2, pts: [[2, 0], [30, 0]] })
    for (let x = 5; x <= 6.5; x += .5) { expect(bank(x)).toBeGreaterThan(3.7); expect(Math.abs(g.height(x, 0) - 3)).toBeLessThan(.2) }
    for (let x = 5; x < 14; x += .5) expect(Math.abs(g.height(x + .5, 0) - g.height(x, 0))).toBeLessThan(.2)
  })
  test('a road keeps its own bed, and water its own bottom', () => {
    const g = settleGround(slope, { roadD: x => Math.abs(x) }), w = settleGround(slope, { wet: () => 1 }), h = { x: 0, z: 0, w: 8, d: 6, a: 0 }
    g.house(h); w.house(h)
    expect(g.height(.5, 2)).toBe(slope(.5, 2))
    expect(w.height(1, 1)).toBe(slope(1, 1))
  })
  test('laid again on ground a road has changed', () => {
    const g = settleGround(slope), h = { x: 0, z: 0, w: 8, d: 6, a: 0 }
    g.house(h)
    g.rebase((x, z) => slope(x, z) + 2, () => 99)
    expect(g.height(0, 0)).toBeCloseTo(slope(0, 0) + 2, 1)
  })
})

describe('a wide dirt road that ends in a small one', () => {
  const net = () => ({ nodes: { a: { id: 'a', x: 0, z: 0, kind: 'plain' }, b: { id: 'b', x: 60, z: 0, kind: 'plain' } }, segs: { s: { id: 's', a: 'a', b: 'b', type: 'grus', street: 'v1', pts: [[0, 0, 1], [30, 0, 1], [60, 0, 1]] } } })
  const on = { kind: 3, w: 2.2, pts: [[60.5, 0], [75, 4]] }
  test('narrows to it, the other end as it was', () => {
    const N = net()
    expect(thinEnds(N, [on])).toEqual(['s'])
    const w = widthAlong(N, N.segs.s)
    expect(w(0)).toBe(4.8)
    expect(w(40)).toBeCloseTo(4.8, 5)
    expect(w(60)).toBeCloseTo(1.9, 5)
    expect(streets(N)[0].line.at(-1).w).toBeCloseTo(1.9, 5)
    expect(thinEnds(N, [on])).toEqual([])
    expect(thinEnds(N, [])).toEqual(['s'])
    expect(widthAlong(N, N.segs.s)(60)).toBe(4.8)
  })
  test('the small one runs on in under it', () => {
    const N = net()
    thinEnds(N, [on])
    expect(runUnder(N, on).pts[0][0]).toBeLessThan(56)
    expect(runUnder(N, { ...on, pts: [...on.pts].reverse() }).pts.at(-1)[0]).toBeLessThan(56)
    const other = { ...on, pts: [[20, 30], [40, 30]] }
    expect(runUnder(N, other)).toBe(other)
  })
})

describe('a paved road that ends where a small one carries on', () => {
  const net = () => ({ nodes: { a: { id: 'a', x: 0, z: 0, kind: 'plain' }, b: { id: 'b', x: 60, z: 0, kind: 'plain' } }, segs: { s: { id: 's', a: 'a', b: 'b', type: 'vag', street: 'v1', pts: [[0, 0, 1], [30, 0, 1], [60, 0, 1]] } } })
  // (the import leaves the small one off half the road's width from its end)
  const on = { kind: 3, w: 2.2, pts: [[63.5, .5], [75, 4], [90, 4]] }
  test('narrows to its mouth and the small one starts from its end', () => {
    const N = net()
    expect(thinEnds(N, [on])).toEqual(['s'])
    const w = widthAlong(N, N.segs.s)
    expect(w(0)).toBe(7)
    expect(w(40)).toBeCloseTo(7, 5)
    expect(w(60)).toBeLessThan(5)
    expect(w(60)).toBeGreaterThan(on.w)
    for (const l of [on, { ...on, pts: [...on.pts].reverse() }]) {
      const pts = runUnder(N, l).pts, near = Math.min(...pts.map(p => Math.hypot(p[0] - 60, p[1])))
      expect(near).toBeLessThan(.1)
      for (let i = 1; i < pts.length; i++) expect((pts[i][0] - pts[i - 1][0]) * (l === on ? 1 : -1)).toBeGreaterThan(0)
    }
    expect(thinEnds(N, [])).toEqual(['s'])
    expect(w(60) === 7 || widthAlong(N, N.segs.s)(60) === 7).toBe(true)
  })
  test('not for one that comes to its side from behind the end, or lies further off', () => {
    for (const pts of [[[59, 3.6], [45, 12]], [[66, 0], [80, 0]]]) {
      const N = net(), l = { ...on, pts }
      expect(thinEnds(N, [l])).toEqual([])
      expect(runUnder(N, l)).toBe(l)
    }
  })
})

test('two small roads that meet end to end are drawn on over each other, others as they are', () => {
  const N = { nodes: {}, segs: {} }, l = pts => ({ kind: 3, w: 2.2, pts })
  const a = l([[0, 0], [20, 0]]), b = l([[21, 0], [40, 0]]), back = l([[21, 3], [0, 3]])
  const [A, B, C] = drawnLanes(N, [a, b, back])
  expect(A.pts.at(-1)[0]).toBeGreaterThan(21)
  expect(B.pts[0][0]).toBeLessThan(20)
  expect(C).toBe(back)
})

test('a text taken in is dropped from the browser it came from, what was done since kept', () => {
  const e = x => ({ op: 'remove', at: [x, 0] }), text = { problem: [{ text: 'fel', punkter: [[1, 2]] }], ändringar: { main: { roads: [e(1), e(2)], houses: [], lanes: [] } } }, stamps = [stampOf(text)]
  const since = { main: { roads: [e(1), e(2), e(3)], houses: [], lanes: [] } }
  expect(lessTaken(since, stamps).main.roads).toEqual([e(3)])
  expect(lessTaken(lessTaken(since, stamps), stamps).main.roads).toEqual([e(3)])
  const other = { main: { roads: [e(1), e(9)], houses: [], lanes: [] } }
  expect(lessTaken(other, stamps)).toBe(other)
  expect(marksLeft([{ text: 'fel', pts: [[1, 2]] }, { text: 'nytt', pts: [[1, 2]] }], stamps).map(k => k.text)).toEqual(['nytt'])
})

test('a site laid level at a height given is flat right across it, and a small road onto it comes to that height', () => {
  const G = settleGround(x => x * .05), lot = { x: 0, z: 0, w: 16, d: 12, a: 0, level: 1.5 }
  G.house(lot)
  G.lane({ w: 2.4, pts: [[-40, 0], [-4, 0]] })
  for (let x = -8; x <= 8; x += 2) for (let z = -6; z <= 6; z += 2) expect(G.height(x, z)).toBeCloseTo(1.5, 2)
  // (no step where the road meets it)
  for (let x = -20; x < 0; x += .05) expect(Math.abs(G.height(x + .05, 0) - G.height(x, 0))).toBeLessThan(.12)
})
