// Junctions tuned by hand (src/world/junctiontune.js: the junction editor's tunings applied to the network), and the
// junction plot (src/world/junctionplot.js: the SVG and the list of tight kerb corners the editor and
// scripts/junctionplot.js show).
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import { keyOf, nodeFor, moveNode, tuneNet, movedPlaces, nodeAt, junctionList, evenNodes } from '../src/world/junctiontune.js'
import { plotSvg, tightCorners } from '../src/world/junctionplot.js'
import { nodeShape, reachOf } from '../src/world/roadgeom.js'
import { mainMap } from '../scripts/lib/mainmap.js'

const line = (x0, z0, x1, z1, n = 21) => Array.from({ length: n }, (_, i) => [x0 + (x1 - x0) * i / (n - 1), z0 + (z1 - z0) * i / (n - 1), 0])
// a T: a road from (-60, 0) to (60, 0) through j, and one from j to (0, 60)
const tee = () => ({
  nodes: { a: { id: 'a', x: -60, z: 0, y: 0 }, j: { id: 'j', x: 0, z: 0, y: 0 }, b: { id: 'b', x: 60, z: 0, y: 0 }, c: { id: 'c', x: 0, z: 60, y: 0 } },
  segs: {
    w: { id: 'w', type: 'vag', a: 'a', b: 'j', pts: line(-60, 0, 0, 0) },
    e: { id: 'e', type: 'vag', a: 'j', b: 'b', pts: line(0, 0, 60, 0) },
    s: { id: 's', type: 'vag', a: 'j', b: 'c', pts: line(0, 0, 0, 60) },
  },
})

describe('tunings', () => {
  test('a junction is named by where it stands, rounded, and found within a few units of it', () => {
    expect(keyOf(12.4, -7.6)).toBe('12,-8')
    const N = tee()
    expect(nodeFor(N, '1,-1').id).toBe('j')
    expect(nodeFor(N, '10,10')).toBeNull()
  })
  test('moving a junction bends its roads along, eased back, their far ends where they were', () => {
    const N = tee()
    moveNode(N, N.nodes.j, 0, -4)
    expect([N.nodes.j.x, N.nodes.j.z]).toEqual([0, -4])
    expect(N.nodes.j.from).toEqual([0, 0])
    for (const id of ['w', 'e']) {
      const P = N.segs[id].pts, at = id === 'w' ? P.at(-1) : P[0], far = id === 'w' ? P[0] : P.at(-1)
      expect(at[1]).toBe(-4)
      expect(far[1]).toBe(0)
      // (eased: each point moved no more than the one nearer the junction)
      const z = (id === 'w' ? [...P].reverse() : P).map(p => p[1])
      for (let i = 1; i < z.length; i++) expect(z[i]).toBeGreaterThanOrEqual(z[i - 1] - 1e-9)
    }
    expect(movedPlaces(N)).toContainEqual([0, -4])
  })
  test('moving a junction far along one of its own roads: that road runs straight on from it, never folding back (K196)', () => {
    // (the road to c short, as K196's to K3: it eases over half its length at most)
    const N = tee()
    N.nodes.c.z = 30; N.segs.s.pts = line(0, 0, 0, 30)
    // (16 down the road to c: further than that ease bends it smoothly)
    moveNode(N, N.nodes.j, 0, 16)
    const P = N.segs.s.pts
    expect(P[0]).toEqual([0, 16, 0])
    expect(P.at(-1)[1]).toBe(30)
    // (each point further from the junction than the one before it)
    for (let i = 1; i < P.length; i++) expect(Math.hypot(P[i][0], P[i][1] - 16)).toBeGreaterThan(Math.hypot(P[i - 1][0], P[i - 1][1] - 16))
    // (the roads across it still end at it)
    expect(N.segs.w.pts.at(-1)[1]).toBe(16)
    expect(N.segs.e.pts[0][1]).toBe(16)
  })
  test('tuneNet sets each tuning on its junction and moves it, and lists the ones not found', () => {
    const N = tee()
    const left = tuneNet(N, 'b', { b: { '0,0': { round: 1.3, corners: { 1: 1.2 }, move: [2, 0] }, '500,500': { round: 2 } } })
    expect(left).toEqual(['500,500'])
    expect(N.nodes.j.tune).toEqual({ round: 1.3, corners: { 1: 1.2 } })
    expect(N.nodes.j.tuneKey).toBe('0,0')
    expect(N.nodes.j.moved).toEqual([2, 0])
    expect(N.nodes.j.x).toBe(2)
  })
  test("a tuning scales how far round a junction's corners reach: all of them, and one on top", () => {
    expect(reachOf({}, 0)).toBe(1)
    const nd = { tune: { round: 1.5, corners: { 2: 1.2 } } }
    expect(reachOf(nd, 0)).toBe(1.5)
    expect(reachOf(nd, 2)).toBeCloseTo(1.8, 9)
    expect(reachOf(nd)).toBe(1.5)
  })
})

describe('the junction plot', () => {
  test('draws the roads, the junction and its id round a point', () => {
    const N = tee(), shapes = { j: nodeShape(N, 'j') }
    const svg = plotSvg(N, shapes, [0, 0], 30, { label: nid => nid === 'j' ? 'K1' : '' })
    expect(svg.startsWith('<svg')).toBe(true)
    expect(svg).toContain('K1')
    expect((svg.match(/<path|<polygon|<polyline/g) ?? []).length).toBeGreaterThan(3)
  })
  test('lists the main map\'s tight corners, tightest first, in Swedish', () => {
    const { N, L } = mainMap()
    const rows = tightCorners(N, L.net.shapes)
    expect(rows.length).toBeGreaterThan(0)
    for (let i = 1; i < rows.length; i++) expect(rows[i].r).toBeGreaterThanOrEqual(rows[i - 1].r)
    for (const r of rows) expect(r.what).toMatch(/radie|knyck|korsar/)
  })
})

describe('the junction list', () => {
  test('one row per junction in K order, two roads meeting end to end left out, each on its network node', () => {
    // (traffic graph nodes: a three-way, a roundabout, a meeting of two roads, and a second graph node on the three-way)
    const g = [
      { p: [100, 0], m: [{ id: 'r2' }, { id: 'r3', end: 0 }] },
      { p: [0, 0], ring: true, m: [{ id: 'r1', end: 0 }, { id: 'r2', end: 0 }, { id: 'r4', end: 1 }] },
      { p: [50, 50], m: [{ id: 'r5', end: 1 }, { id: 'r6', end: 0 }] },
      { p: [101, 1], m: [{ id: 'r7' }, { id: 'r8', end: 0 }] },
    ]
    const N = { nodes: { a: { id: 'a', x: 0, z: 1 }, b: { id: 'b', x: 99, z: 0 }, c: { id: 'c', x: 50, z: 50 } } }
    expect(nodeAt(N, [100, 2]).id).toBe('b')
    expect(nodeAt(N, [200, 0])).toBe(null)
    const list = junctionList(g, N)
    expect(list.map(r => r.nid)).toEqual(['a', 'b'])
    expect(list.map(r => r.kind)).toEqual(['rondell', 'korsning'])
    for (let i = 1; i < list.length; i++) expect(+list[i].kid.slice(1)).toBeGreaterThan(+list[i - 1].kid.slice(1))
  })
  test("the main map's list covers its junctions once each", () => {
    const { N, L } = mainMap()
    const list = junctionList(L.net.graph.nodes, N)
    expect(list.length).toBeGreaterThan(100)
    expect(new Set(list.map(r => r.nid)).size).toBe(list.length)
    expect(list.some(r => r.kind === 'rondell')).toBe(true)
    for (const r of list) expect(N.nodes[r.nid]).toBeTruthy()
  })
})

describe('evenNodes', () => {
  const road = (a, b, y0, y1) => ({ a, b, type: 'vag', pts: Array.from({ length: 11 }, (_, i) => [i * 4, 0, y0 + (y1 - y0) * i / 10]) })
  test('a joint left lower than the roads that meet in it comes up to them; a road end off the others is eased to them', () => {
    const N = { nodes: { n: { kind: 'plain', y: 1, x: 0, z: 0 }, p: { kind: 'plain', y: 2 }, q: { kind: 'plain', y: 2 }, r: { kind: 'plain', y: 2 } }, segs: { s1: road('n', 'p', 2, 2), s2: road('n', 'q', 2, 2), s3: road('n', 'r', 1.5, 2) } }
    evenNodes(N)
    expect(N.nodes.n.y).toBe(2)
    expect(N.segs.s3.pts[0][2]).toBeCloseTo(2, 6); expect(N.segs.s3.pts.at(-1)[2]).toBeCloseTo(2, 6)
    expect(N.segs.s1.pts.every(p => p[2] === 2)).toBe(true)
  })
})
