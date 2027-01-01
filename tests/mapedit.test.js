// The map editor's changes (src/world/mapedit.js): roads dragged and bent, houses moved, turned and taken away, found
// by where they stood, in order.
import { describe, expect, test } from 'bun:test'
import { besideRoad, netSnap, netDiff, putBack, lastRoads, lateRoads, turnEnd, turnsWith, endHeading, freeOf, bendLane, laneNear, curveThrough, editLanes, bendSeg, applyRoadEdit, editNet, editHouses, editsOf, joinEdits, roadNear, nodeNear, houseNear, pointsOn, dropPoint, halfOf } from '../src/world/mapedit.js'
import { nearestOn } from '../src/world/roadgraph.js'
import { levelJunctions } from '../src/world/junctiongrade.js'

// (a T: a straight road west to east through j, and one south from it)
const tee = () => ({
  nodes: { w: { id: 'w', x: -100, z: 0 }, j: { id: 'j', x: 0, z: 0 }, e: { id: 'e', x: 100, z: 0 }, s: { id: 's', x: 0, z: 80 } },
  segs: {
    s1: { id: 's1', a: 'w', b: 'j', pts: [[-100, 0, 0], [0, 0, 0]] },
    s2: { id: 's2', a: 'j', b: 'e', pts: [[0, 0, 0], [100, 0, 0]] },
    s3: { id: 's3', a: 'j', b: 's', pts: [[0, 0, 0], [0, 40, 0], [0, 80, 0]] },
  },
})
const near = (P, x) => P.reduce((b, p) => Math.abs(p[0] - x) < Math.abs(b[0] - x) ? p : b)

describe('bending a road', () => {
  test('pulls the point grabbed all the way, smoothly, its ends where they were and the far part untouched', () => {
    const seg = { pts: [[0, 0, 0], [200, 0, 0]] }
    const reach = bendSeg(seg, 100, 0, 10)
    const P = seg.pts
    expect(P[0]).toEqual([0, 0, 0])
    expect(P[P.length - 1]).toEqual([200, 0, 0])
    expect(P.length).toBeGreaterThan(10)
    expect(near(P, 100)[1]).toBeCloseTo(10, 5)
    // (nothing beyond the reach moved)
    for (const p of P) if (Math.abs(p[0] - 100) >= reach) expect(p[1]).toBe(0)
    // (no step between neighbours: a smooth curve)
    for (let i = 1; i < P.length; i++) expect(Math.abs(P[i][1] - P[i - 1][1])).toBeLessThan(2)
  })
  test('near a segment end it eases to nothing at the end instead of pulling it', () => {
    const seg = { pts: [[0, 0, 0], [40, 0, 0]] }
    bendSeg(seg, 5, 0, 10)
    expect(seg.pts[0]).toEqual([0, 0, 0])
    expect(seg.pts[seg.pts.length - 1]).toEqual([40, 0, 0])
    expect(Math.max(...seg.pts.map(p => p[1]))).toBeLessThan(10)
  })
  test('finds the road under a point, how far along it, and none too far off', () => {
    const N = tee()
    const hit = roadNear(N, [-30, 2])
    expect(hit.seg.id).toBe('s1')
    expect(hit.s).toBeCloseTo(70, 5)
    expect(roadNear(N, [-30, 20])).toBe(null)
  })
})

describe('road edits', () => {
  test('a move takes the node and the ends of its roads with it', () => {
    const N = tee()
    const ch = applyRoadEdit(N, { op: 'move', at: [1, 0], to: [6, 4] })
    expect(N.nodes.j.x).toBe(5)
    expect(N.nodes.j.z).toBe(4)
    expect(ch.changed.sort()).toEqual(['s1', 's2', 's3'])
    for (const id of ['s2', 's3']) expect(N.segs[id].pts[0].slice(0, 2)).toEqual([5, 4])
    expect(N.segs.s1.pts.at(-1).slice(0, 2)).toEqual([5, 4])
    // (the far ends stay)
    expect(N.segs.s1.pts[0].slice(0, 2)).toEqual([-100, 0])
  })
  test('a bend changes only the road grabbed; one that finds nothing is reported', () => {
    const N = tee()
    const ch = applyRoadEdit(N, { op: 'bend', at: [50, 1], to: [50, -12] })
    expect(ch.changed).toEqual(['s2'])
    // (by as much as the pointer moved: it took the road 1 off its middle)
    expect(near(N.segs.s2.pts, 50)[1]).toBeCloseTo(-13, 5)
    expect(N.segs.s1.pts).toEqual([[-100, 0, 0], [0, 0, 0]])
    expect(applyRoadEdit(N, { op: 'bend', at: [500, 500], to: [0, 0] })).toBe(null)
    const missed = editNet(tee(), 'main', { main: { roads: [{ op: 'move', at: [300, 300], to: [0, 0] }, { op: 'move', at: [0, 0], to: [0, 3] }] } })
    expect(missed).toEqual([{ op: 'move', at: [300, 300], to: [0, 0] }])
  })
  test('edits apply in order: the second finds the node where the first left it', () => {
    const N = tee()
    editNet(N, 'main', { main: { roads: [{ op: 'move', at: [0, 0], to: [10, 0] }, { op: 'move', at: [10, 0], to: [10, 10] }] } })
    expect([N.nodes.j.x, N.nodes.j.z]).toEqual([10, 10])
    expect(nodeNear(N, [0, 0])).toBe(null)
  })
})

describe('points on a road and the junctions\' curves', () => {
  test('a bend reaches only to the points either side: the road beyond them stays put', () => {
    const N = tee()
    for (const x of [20, 40, 60, 80]) applyRoadEdit(N, { op: 'point', at: [x, 1] })
    expect(N.points.length).toBe(4)
    applyRoadEdit(N, { op: 'bend', at: [50, 0], to: [50, 8] })
    const P = N.segs.s2.pts
    for (const p of P) if (p[0] <= 40 || p[0] >= 60) expect(p[1]).toBeCloseTo(0, 9)
    expect(near(P, 50)[1]).toBeCloseTo(8, 5)
    // (the points still on the road, where they were)
    // (the road is longer now it curves, so they are further along it, but stand where they did)
    expect(pointsOn(N, N.segs.s2).length).toBe(4)
    for (const [k, x] of [20, 40, 60, 80].entries()) { expect(N.points[k][0]).toBeCloseTo(x, 5); expect(N.points[k][1]).toBeCloseTo(0, 5) }
  })
  test('a point dragged moves with the road there, as a curve\'s control point, its neighbours held', () => {
    const N = tee()
    for (const x of [30, 50, 70]) applyRoadEdit(N, { op: 'point', at: [x, 0] })
    applyRoadEdit(N, { op: 'bend', at: [50, 0], to: [50, -6] })
    expect(N.points[1][1]).toBeCloseTo(-6, 5)
    expect(N.points[0]).toEqual([30, 0])
    expect(N.points[2]).toEqual([70, 0])
    // (and pulled again from where it is now)
    applyRoadEdit(N, { op: 'bend', at: [50, -6], to: [52, -10] })
    expect(N.points[1][0]).toBeCloseTo(52, 1)
    expect(N.points[1][1]).toBeCloseTo(-10, 1)
    expect(dropPoint(N, [52, -10])).toBe(true)
    expect(N.points.length).toBe(2)
  })
  test('a road is taken anywhere across its width, its sides too, and its points ride along when a junction moves', () => {
    const N = tee()
    N.segs.s2.type = 'vag'
    expect(roadNear(N, [50, halfOf(N.segs.s2) - .2], halfOf)?.seg.id).toBe('s2')
    expect(roadNear(N, [50, halfOf(N.segs.s2) + .5], halfOf)).toBe(null)
    applyRoadEdit(N, { op: 'point', at: [0, 20] })
    applyRoadEdit(N, { op: 'move', at: [0, 0], to: [6, 0] })
    const q = N.points[0]
    expect(roadNear(N, q, .01, N.segs.s3)).not.toBe(null)
  })
  test("a corner edit sets the junction's own reach for that corner, the others left", () => {
    const N = tee()
    N.nodes.j.tune = { round: 1.2, corners: { 0: 1.5 } }
    const ch = applyRoadEdit(N, { op: 'corner', at: [0, 1], i: 2, f: 1.8 })
    expect(ch.nodes).toEqual(['j'])
    expect(N.nodes.j.tune).toEqual({ round: 1.2, corners: { 0: 1.5, 2: 1.8 } })
    applyRoadEdit(N, { op: 'corner', at: [100, 0], i: 0, f: .7 })
    expect(N.nodes.e.tune).toEqual({ round: 1, corners: { 0: .7 } })
    expect(applyRoadEdit(N, { op: 'corner', at: [0, 0], i: 1, f: 0 })).toBe(null)
  })
  test('a straight edit lays the road found straight between its ends, points spread evenly; the others untouched', () => {
    const N = tee()
    // (s3 bent out at its middle: a hump, as a road whose two junctions were moved leaves)
    N.segs.s3.pts = [[0, 0, 0], [4, 20, 1], [6, 40, 2], [3, 60, 1], [0, 80, 0]]
    const ch = applyRoadEdit(N, { op: 'straight', at: [6, 40] })
    expect(ch.changed).toEqual(['s3'])
    expect(N.segs.s3.pts).toEqual([[0, 0, 0], [0, 20, 0], [0, 40, 0], [0, 60, 0], [0, 80, 0]])
    expect(N.segs.s1.pts).toEqual([[-100, 0, 0], [0, 0, 0]])
    expect(applyRoadEdit(N, { op: 'straight', at: [50, 60] })).toBe(null)
  })
  test('a round edit lays a curve over a bend where two roads meet end to end, the node at its middle; not at a junction', () => {
    const N = tee()
    // (an L: no road east, so j joins the west road to the south one at a right angle)
    delete N.segs.s2
    expect(applyRoadEdit(N, { op: 'round', at: [0, 0], r: 20 })).toEqual({ changed: ['s1', 's3'], nodes: ['j'] })
    const j = N.nodes.j, A = N.segs.s1.pts, B = N.segs.s3.pts
    // (the middle of the curve from (-20, 0) round the corner to (0, 20))
    expect([j.x, j.z]).toEqual([-5, 5])
    expect(A.at(-1).slice(0, 2)).toEqual([-5, 5])
    expect(B[0].slice(0, 2)).toEqual([-5, 5])
    expect(A[0]).toEqual([-100, 0, 0])
    expect(B.at(-1)).toEqual([0, 80, 0])
    // (the whole way from w to s, no turn sharper than a few degrees from one piece to the next)
    const P = [...A, ...B.slice(1)]
    for (let i = 2; i < P.length; i++) {
      const h = k => Math.atan2(P[k][1] - P[k - 1][1], P[k][0] - P[k - 1][0])
      expect(Math.abs(h(i) - h(i - 1))).toBeLessThan(.3)
    }
    // (a junction of three roads, or no room for the curve, is left alone)
    const T = tee()
    expect(applyRoadEdit(T, { op: 'round', at: [0, 0], r: 20 })).toBe(null)
    const L = tee()
    delete L.segs.s2
    expect(applyRoadEdit(L, { op: 'round', at: [0, 0], r: 60 })).toBe(null)
  })
})

describe('house edits', () => {
  const rows = () => [['house', 10, 10, 8, 6, 5, 0, 1, 2, -1], ['red', 50, 50, 8, 6, 5, 1, 1, 2, -1], ['block', 90, 0, 20, 10, 12, 0, 1, -1, -1]]
  test('moved, turned, taken away, and one moved twice, each found where it stood', () => {
    const h = rows()
    const missed = editHouses(h, 'main', { main: { houses: [
      { at: [10, 10], to: [20, 12] },
      { at: [50.5, 50], a: 2 },
      { at: [90, 0], gone: true },
      { at: [20, 12], to: [25, 15], a: .5 },
      { at: [300, 0], to: [0, 0] },
    ] } })
    expect(h.length).toBe(2)
    expect(h[0].slice(1, 3)).toEqual([25, 15])
    expect(h[0][6]).toBe(.5)
    expect(h[1].slice(1, 3)).toEqual([50, 50])
    expect(h[1][6]).toBe(2)
    expect(missed).toEqual([{ at: [300, 0], to: [0, 0] }])
  })
  test('the nearest house within reach, or none', () => {
    const list = [{ x: 0, z: 0 }, { x: 3, z: 0 }]
    expect(houseNear(list, [2.5, 0])).toBe(1)
    expect(houseNear(list, [10, 0])).toBe(-1)
  })
})

describe('the edit tables', () => {
  test("the file's edits then the browser's, by board", () => {
    const j = joinEdits({ main: { roads: [1], houses: [] } }, { main: { roads: [2], houses: [3] }, lovisa: { roads: [4] } })
    expect(j.main).toEqual({ roads: [1, 2], houses: [3], lanes: [] })
    expect(j.lovisa).toEqual({ roads: [4], houses: [], lanes: [] })
    expect(joinEdits(undefined, undefined)).toEqual({})
  })
  test('the map edits file reads as lists for the main map', () => {
    const e = editsOf('main')
    expect(Array.isArray(e.roads)).toBe(true)
    expect(Array.isArray(e.houses)).toBe(true)
    expect(editsOf('nowhere')).toEqual({ roads: [], houses: [], lanes: [] })
  })
})

describe('roads laid anew', () => {
  const seg = (id, a, b, pts, more = {}) => ({ id, a, b, type: 'vag', street: id, pts, ...more })
  const node = (id, x, z, kind = 'plain') => ({ id, x, z, y: 0, kind })
  const net = (nodes, segs) => ({ seq: { n: 90, s: 90, v: 0 }, nodes: Object.fromEntries(nodes.map(n => [n.id, n])), segs: Object.fromEntries(segs.map(s => [s.id, s])) })
  const cross = () => net([node('w', -100, 0), node('j', 0, 0), node('e', 100, 0), node('s', 0, 80)], [
    seg('s1', 'w', 'j', [[-100, 0, 0], [0, 0, 0]], { street: 'A' }), seg('s2', 'e', 'j', [[100, 0, 4], [0, 0, 0]], { street: 'A' }), seg('s3', 'j', 's', [[0, 0, 0], [0, 80, 2]])])
  test('a road taken away: its dead end goes, and the road it left is one again', () => {
    const N = cross()
    expect(applyRoadEdit(N, { op: 'gone', at: [0, 40] })).toBeTruthy()
    expect(Object.keys(N.nodes).sort()).toEqual(['e', 'w'])
    const [s] = Object.values(N.segs)
    expect(Object.keys(N.segs).length).toBe(1)
    expect([s.a, s.b]).toEqual(['w', 'e'])
    expect(s.pts.map(p => p[0])).toEqual([-100, 0, 100])
  })
  test('a road left between two of different streets keeps its node', () => {
    const N = cross()
    N.segs.s2.street = 'B'
    applyRoadEdit(N, { op: 'gone', at: [0, 40] })
    expect(N.nodes.j).toBeTruthy()
  })
  test('two junctions side by side made one, the road between them gone', () => {
    const N = cross()
    Object.assign(N.nodes, { k: node('k', 0, 80), t: node('t', 60, 90) })
    N.segs.s3.b = 'k'; delete N.nodes.s
    N.segs.s4 = seg('s4', 't', 'k', [[60, 90, 1], [0, 80, 2]])
    expect(applyRoadEdit(N, { op: 'merge', at: [0, 80], into: [0, 0] })).toBeTruthy()
    expect(N.nodes.k).toBeUndefined()
    expect(N.segs.s3).toBeUndefined()
    expect(N.segs.s4.b).toBe('j')
    expect(N.segs.s4.pts.at(-1).slice(0, 2)).toEqual([0, 0])
  })
  test('a road that runs round and back to beside its start is closed to a ring, not taken away', () => {
    const N = { seq: { n: 0, s: 0 }, nodes: { p: { id: 'p', x: 0, z: 0, y: 1 }, q: { id: 'q', x: 0, z: 3, y: 1 } }, segs: { r: { id: 'r', type: 'vag', street: 'Ring', a: 'p', b: 'q', pts: [[0, 0, 1], [40, 0, 1], [40, 40, 1], [0, 40, 1], [0, 3, 1]] } } }
    expect(applyRoadEdit(N, { op: 'merge', at: [0, 3], into: [0, 0] })).toBeTruthy()
    const on = Object.values(N.segs)
    expect(on).toHaveLength(2); expect(N.nodes.q).toBeUndefined()
    for (const g of on) expect([g.a, g.b]).toContain('p')
  })
  test('a road that stops just short of another joins it, not its own end', () => {
    const N = { seq: { n: 0, s: 0 }, ...tee() }; N.nodes.u = { id: 'u', x: 60, z: -2.5, y: 0 }; N.nodes.t = { id: 't', x: 60, z: -50, y: 0 }
    N.segs.s4 = { id: 's4', a: 't', b: 'u', pts: [[60, -50, 0], [60, -25, 0], [60, -2.5, 0]] }
    expect(applyRoadEdit(N, { op: 'join', at: [60, -25], end: [60, -2.5], to: [60, 0] })).toBeTruthy()
    const n = N.nodes[N.segs.s4.b]
    expect([n.x, n.z]).toEqual([60, 0]); expect(Object.values(N.segs).filter(g => g.a === n.id || g.b === n.id)).toHaveLength(3)
  })
  test('an arm taken off a junction joins another road further on, at a junction of its own', () => {
    const N = cross()
    expect(applyRoadEdit(N, { op: 'join', at: [0, 40], end: [0, 0], to: [50, 0] })).toBeTruthy()
    const at = N.nodes[N.segs.s3.a]
    expect([at.x, at.z]).toEqual([50, 0])
    expect(N.segs.s3.pts[0].slice(0, 2)).toEqual([50, 0])
    expect(N.segs.s3.pts.at(-1).slice(0, 2)).toEqual([0, 80])
    expect(Object.values(N.segs).filter(s => s.a === at.id || s.b === at.id).length).toBe(3)
    // (the road it left is whole again)
    expect(N.nodes.j).toBeUndefined()
  })
  test('a stretch relaid goes through its points, smoothly, the rest as it was, whichever way it is given', () => {
    for (const flip of [false, true]) {
      const N = cross(), pts = [[-60, 0], [-30, 12], [0, 0]]
      expect(applyRoadEdit(N, { op: 'lay', at: [-80, 0], pts: flip ? pts.reverse() : pts })).toBeTruthy()
      const P = N.segs.s1.pts
      expect(P[0].slice(0, 2)).toEqual([-100, 0])
      expect(P.at(-1).slice(0, 2)).toEqual([0, 0])
      expect(Math.min(...P.map(p => Math.hypot(p[0] + 30, p[1] - 12)))).toBeLessThan(.01)
      for (let i = 2; i < P.length; i++) {
        const a = Math.atan2(P[i][1] - P[i - 1][1], P[i][0] - P[i - 1][0]), b = Math.atan2(P[i - 1][1] - P[i - 2][1], P[i - 1][0] - P[i - 2][0])
        expect(Math.abs(a - b)).toBeLessThan(.35)
        expect(P[i][0]).toBeGreaterThan(P[i - 1][0])
      }
    }
  })
  test('heights: those given kept, those between spread', () => {
    const N = cross()
    applyRoadEdit(N, { op: 'lay', at: [0, 40], pts: [[0, 0], [0, 40, 9], [0, 80]] })
    const P = N.segs.s3.pts, top = P.find(p => Math.abs(p[1] - 40) < .01)
    expect(top[2]).toBeCloseTo(9)
    expect(P[0][2]).toBe(0)
    expect(Math.max(...P.map(p => p[2]))).toBeLessThan(10)
  })
  test('a curve through points close together does not loop', () => {
    const C = curveThrough([[0, 0], [10, 0], [11, 1], [11, 12]])
    for (let i = 1; i < C.length; i++) { expect(C[i][0]).toBeGreaterThan(C[i - 1][0] - .4); expect(C[i][1]).toBeGreaterThan(C[i - 1][1] - .4) }
  })
  test('an edit that finds nothing is reported', () => {
    for (const e of [{ op: 'gone', at: [500, 500] }, { op: 'lay', at: [500, 500], pts: [[0, 0], [1, 1]] }, { op: 'merge', at: [500, 0], into: [0, 0] }, { op: 'ramp', at: [0, 40], from: [0, 0], pts: [[1, 1]], to: [5, 5] }]) expect(applyRoadEdit(cross(), e)).toBe(null)
  })
  test('small roads: taken away, cut, and laid elsewhere', () => {
    const lanes = () => [{ kind: 0, w: 3, pts: [[0, 0], [40, 0]] }, { kind: 4, w: 2, pts: [[0, 20], [10, 20]] }]
    const run = e => { const l = lanes(), missed = editLanes(l, 'main', { main: { lanes: [e] } }); return { l, missed } }
    expect(run({ at: [20, 1], gone: true }).l.map(l => l.kind)).toEqual([4])
    expect(run({ at: [20, 0], cut: [[30, 0], [10, 0]] }).l.filter(l => l.kind === 0).map(l => l.pts)).toEqual([[[0, 0], [10, 0]], [[30, 0], [40, 0]]])
    expect(run({ at: [20, 0], cut: [[10, 0], [40, 0]] }).l.filter(l => l.kind === 0).length).toBe(1)
    expect(run({ at: [5, 20], pts: [[1, 1], [2, 2]] }).l[1].pts).toEqual([[1, 1], [2, 2]])
    expect(run({ at: [500, 20], gone: true }).missed.length).toBe(1)
  })
})

describe('heights, ramps, roads taken away and undoing', () => {
  const line = (n, f) => Array.from({ length: n }, (_, i) => f(i))
  const road = () => ({ nodes: { a: { id: 'a', x: 0, z: 0, y: 1 }, b: { id: 'b', x: 200, z: 0, y: 1 }, c: { id: 'c', x: 200, z: 90, y: 1 } },
    segs: { s1: { id: 's1', type: 'vag', a: 'a', b: 'b', pts: line(101, i => [i * 2, 0, 1]) }, s2: { id: 's2', type: 'vag', a: 'b', b: 'c', pts: line(46, i => [200, i * 2, 1]) } } })
  test('a height set with the mouse is done after the roads are graded, or that evened it out again', () => {
    const N = tee(), t = { main: { roads: [{ op: 'lift', at: [-50, 0], dy: 3, late: true, last: true }] } }, top = () => Math.max(...Object.values(N.segs).flatMap(s => s.pts.map(p => p[2])))
    for (const n of Object.values(N.nodes)) Object.assign(n, { y: 0, kind: n.id === 'j' ? 'plain' : 'end' })
    for (const s of Object.values(N.segs)) s.type = 'vag'
    expect(lateRoads(N, 'main', t)).toEqual([]); expect(top()).toBe(0)
    levelJunctions(N)
    expect(lastRoads(N, 'main', t)).toEqual([]); expect(top()).toBeCloseTo(3, 5)
    expect(lastRoads(N, 'main', { main: { roads: [{ op: 'lift', at: [500, 500], dy: 1, last: true }] } })).toHaveLength(1)
  })
  test('a road lifted is a hump, its ends where they were; a junction lifted takes its roads with it', () => {
    const N = road()
    expect(applyRoadEdit(N, { op: 'lift', at: [100, 0], dy: 5 }).changed).toEqual(['s1'])
    expect(near(N.segs.s1.pts, 100)[2]).toBeCloseTo(6, 5)
    expect(N.segs.s1.pts[0][2]).toBe(1)
    expect(N.segs.s1.pts.at(-1)[2]).toBe(1)
    for (let i = 1; i < N.segs.s1.pts.length; i++) expect(Math.abs(N.segs.s1.pts[i][2] - N.segs.s1.pts[i - 1][2]) / 2).toBeLessThan(.17)
    applyRoadEdit(N, { op: 'lift', at: [200, 0], dy: 2 })
    expect([N.nodes.b.y, N.segs.s1.pts.at(-1)[2], N.segs.s2.pts[0][2]]).toEqual([3, 3, 3])
    expect(N.segs.s2.pts.at(-1)[2]).toBe(1)
  })
  test('a ramp is bent past its lane beside the motorway only, the motorway neither bent nor taken away', () => {
    const N = road(), P = N.segs.s1.pts
    N.segs.s1.type = 'ramp'
    for (let i = 0; i < 20; i++) P[i].push([[0, 0, 0], [0, 0, 0]])
    const lane = JSON.stringify(P.slice(0, 20))
    expect(freeOf(N.segs.s1)).toEqual([38, 200])
    expect(applyRoadEdit(N, { op: 'bend', at: [20, 0], to: [20, 5] })).toBeNull()
    expect(applyRoadEdit(N, { op: 'bend', at: [60, 0], to: [60, 12] })).not.toBeNull()
    expect(JSON.stringify(N.segs.s1.pts.slice(0, 20))).toBe(lane)
    // (a lane longer than half the ramp, at its other end)
    const Q = { type: 'ramp', pts: line(41, i => i > 10 ? [i * 2, 0, 1, [[0, 0, 0], [0, 0, 0]]] : [i * 2, 0, 1]) }
    expect(freeOf(Q)).toEqual([0, 22])
    N.segs.s2.type = 'motorvag'
    for (const op of ['bend', 'remove']) expect(applyRoadEdit(N, { op, at: [200, 45], to: [205, 45], dy: 2 })).toBeNull()
  })
  test('every edit put back exactly as it was', () => {
    const N = road(), before = JSON.stringify(N)
    for (const e of [{ op: 'move', at: [200, 0], to: [205, 4] }, { op: 'bend', at: [100, 0], to: [100, 9] }, { op: 'lift', at: [100, 0], dy: -2 }, { op: 'point', at: [50, 0] }, { op: 'remove', at: [200, 45] }]) {
      const was = netSnap(N)
      expect(applyRoadEdit(N, e)).not.toBeNull()
      const d = netDiff(N, was)
      if (e.op === 'remove') expect(d.change).toMatchObject({ removed: ['s2'], nodes: ['b'] })
      const c = putBack(N, d.back)
      if (e.op === 'remove') expect(c.segs).toEqual(['s2'])
      expect(JSON.parse(JSON.stringify(N))).toEqual(JSON.parse(before))
    }
  })
  test('a road is taken away after the rest, by lateRoads', () => {
    const N = road(), t = { main: { roads: [{ op: 'remove', at: [200, 45] }, { op: 'lift', at: [200, 80], dy: 1 }] } }
    expect(editNet(N, 'main', t)).toEqual([])
    expect(N.segs.s2).toBeDefined()
    expect(lateRoads(N, 'main', t)).toEqual([])
    expect(N.segs.s2).toBeUndefined()
  })
  test("a road built from another's end makes a junction of it, and taken back an end again", () => {
    const N = { ...road(), seq: { n: 100, s: 100, v: 1 } }, seg = Object.values(N.segs)[0], end = N.nodes[seg.a]
    end.kind = 'end'
    const before = JSON.stringify(N), snap = netSnap(N), [x, z] = seg.pts[0], q = seg.pts.at(-1), l = Math.hypot(x - q[0], z - q[1])
    expect(applyRoadEdit(N, { op: 'build', type: 'vag', at: [x, z], to: [x + (x - q[0]) / l * 60, z + (z - q[1]) / l * 60], on: [1, 0], under: 1 })).toBeTruthy()
    expect(N.nodes[seg.a].kind).toBe('plain')
    putBack(N, netDiff(N, snap).back)
    expect(N.nodes[seg.a].kind).toBe('end'); expect(Object.keys(N.segs)).toEqual(Object.keys(JSON.parse(before).segs))
  })
  test('a new road is built after the rest, joined to the road it ends on, and what is done to it comes after that', () => {
    const N = { ...road(), seq: { n: 100, s: 100, v: 1 } }, n = Object.keys(N.segs).length
    // (from out in the open to the middle of the road at x 200)
    const build = { op: 'build', type: 'vag', at: [260, 45], to: [200, 45], via: [[230, 48]] }, bend = { op: 'bend', at: [240, 47], to: [240, 52], late: true }
    const t = { main: { roads: [build, bend] } }
    expect(editNet(N, 'main', t)).toEqual([])
    expect(Object.keys(N.segs).length).toBe(n)
    expect(lateRoads(N, 'main', t)).toEqual([])
    expect(Object.keys(N.segs).length).toBe(n + 2)
    const own = Object.values(N.segs).find(s => s.built), nd = nodeNear(N, [200, 45])
    expect([own.a, own.b]).toContain(nd.id)
    expect(Math.max(...own.pts.map(p => p[1]))).toBeGreaterThan(50)
  })
  test('an edit to a road that was not there yet is tried again last', () => {
    const N = road(), kept = N.segs.s2, t = { main: { roads: [{ op: 'bend', at: [200, 45], to: [204, 45] }] } }
    delete N.segs.s2
    const missed = editNet(N, 'main', t)
    expect(missed).toHaveLength(1)
    N.segs.s2 = kept
    expect(lateRoads(N, 'main', t, {}, missed)).toEqual([])
    expect(Math.max(...N.segs.s2.pts.map(p => Math.abs(p[0] - 200)))).toBeGreaterThan(3)
  })
  test('a road drawn onto another is joined to it though that lies a little off by now', () => {
    for (const [on, want] of [[[0, 1], 2], [undefined, 1]]) {
      const N = { ...road(), seq: { n: 100, s: 100, v: 1 } }, n = Object.keys(N.segs).length
      const e = { op: 'build', type: 'vag', at: [260, 45], to: [202.5, 45], ...(on && { on }) }
      expect(lateRoads(N, 'main', { main: { roads: [e] } })).toEqual([])
      expect(Object.keys(N.segs).length).toBe(n + want)
    }
  })
  test('one that cannot be built there is reported, not built', () => {
    const N = { ...road(), seq: { n: 100, s: 100, v: 1 } }, e = { op: 'build', type: 'vag', at: [260, 45], to: [261, 45] }
    expect(lateRoads(N, 'main', { main: { roads: [e] } })).toEqual([e])
  })
  test("a road's type changed, or its whole street's", () => {
    const N = road(), at = [200, 45], sg = roadNear(N, at).seg, was = sg.type, to = was === 'grus' ? 'vag' : 'grus'
    expect(applyRoadEdit(N, { op: 'type', at, type: to }).changed).toEqual([sg.id])
    expect(sg.type).toBe(to)
    expect(applyRoadEdit(N, { op: 'type', at, type: was, all: true }).changed).toContain(sg.id)
    expect(applyRoadEdit(N, { op: 'type', at, type: 'motorvag' })).toBe(null)
  })
  test('a ramp drawn through points runs through them, over what it crosses, with a handle on each', () => {
    const line = (z, y = 2) => Array.from({ length: 41 }, (_, i) => [i * 10, z, y])
    const N = { seq: { n: 9, s: 9, v: 1 }, nodes: Object.fromEntries([['a', 0, 0], ['b', 400, 0], ['c', 0, 60], ['d', 400, 60]].map(([id, x, z]) => [id, { id, x, z, y: 2, kind: 'edge' }])),
      segs: { m: { id: 'm', a: 'a', b: 'b', type: 'motorvag', street: 'E18', pts: line(0) }, r: { id: 'r', a: 'c', b: 'd', type: 'vag', street: 'R', pts: line(60) } } }
    const via = [[150, 20], [190, 30], [190, -20], [140, -40], [80, -10], [80, 30]]
    const c = applyRoadEdit(N, { op: 'build', type: 'ramp', at: [100, 0], to: [60, 60], via, pts: true }, { ground: () => 1.5 })
    expect(c).not.toBe(null)
    const ramp = Object.values(N.segs).find(s => s.type === 'ramp')
    for (const p of via) expect(nearestOn(ramp.pts, p).d).toBeLessThan(.5)
    expect(N.points.length).toBeGreaterThan(4)
    // (over the motorway on a bridge)
    const over = ramp.pts.filter(p => p[0] > 180 && Math.abs(p[1]) < 3)
    expect(Math.min(...over.map(p => p[2]))).toBeGreaterThan(7)
  })
  test('a new small road is put with the others', () => {
    const l = [], e = { at: [0, 0], add: true, kind: 'grus', pts: [[0, 0], [5, 5]] }
    expect(editLanes(l, 'main', { main: { lanes: [e, { at: [5, 5], pts: [[0, 0], [9, 9]] }] } })).toEqual([])
    expect(l).toEqual([{ kind: 3, w: 2.2, pts: [[0, 0], [9, 9]] }])
  })
  test("a small road's end moved to meet another road, the far end left", () => {
    const P = bendLane(line(21, i => [i * 2, 0]), 0, 0, 6)
    expect(P[0]).toEqual([0, 6])
    expect(P.at(-1)).toEqual([40, 0])
    expect(laneNear([{ pts: P }], [40, 1]).s).toBeGreaterThan(38)
  })
})

describe('the angle a road ends at', () => {
  const P = Array.from({ length: 41 }, (_, i) => [i * 2, 0, i * .1])
  test('it leaves its end turned, and is back on its line further on', () => {
    for (const a of [.5, -.5, 1.2]) {
      const Q = turnEnd(P, true, a)
      expect(Q[0]).toEqual(P[0])
      expect(Q.at(-1)).toEqual(P.at(-1))
      expect(endHeading(Q, true) / a).toBeGreaterThan(.8)
      expect(Q.filter(p => p[0] > 70).every(p => Math.abs(p[1]) < .01)).toBe(true)
      // (no kink on the way)
      for (let i = 2; i < Q.length; i++) {
        const h = k => Math.atan2(Q[k][1] - Q[k - 1][1], Q[k][0] - Q[k - 1][0])
        expect(Math.abs(h(i) - h(i - 1))).toBeLessThan(.35)
      }
    }
    expect(turnEnd(P, true, 0).every(p => p[1] === 0)).toBe(true)
  })
  test('the other end the same, and a short one keeps both ends', () => {
    const Q = turnEnd(P, false, .5)
    expect(Q.at(-1)).toEqual(P.at(-1))
    expect(Q[0]).toEqual(P[0])
    expect(Math.abs(Q.at(-3)[1])).toBeGreaterThan(.5)
    const S = turnEnd([[0, 0], [9, 0]], true, .6)
    expect([S[0], S.at(-1)]).toEqual([[0, 0], [9, 0]])
    expect(S.length).toBeGreaterThan(4)
  })
  test('a road straight through a junction turns on both sides, one that only meets it alone', () => {
    const seg = (id, a, b, pts) => ({ id, a, b, type: 'vag', pts })
    const N = { nodes: { m: { id: 'm', x: 0, z: 0 }, w: { id: 'w', x: -60, z: 0 }, e: { id: 'e', x: 60, z: 0 }, s: { id: 's', x: 20, z: 60 } }, segs: {
      a: seg('a', 'w', 'm', [[-60, 0, 0], [0, 0, 0]]), b: seg('b', 'm', 'e', [[0, 0, 0], [60, 0, 0]]), c: seg('c', 'm', 's', [[0, 0, 0], [20, 60, 0]]) } }
    expect(turnsWith(N, N.segs.a, 'm').map(o => o.seg.id)).toEqual(['a', 'b'])
    expect(turnsWith(N, N.segs.c, 'm').map(o => o.seg.id)).toEqual(['c'])
    const was = JSON.stringify([N.segs.a, N.segs.b])
    const c = applyRoadEdit(N, { op: 'angle', at: [2, 6], end: [0, 0], a: .3 })
    expect(c.changed).toEqual(['c'])
    expect(JSON.stringify([N.segs.a, N.segs.b])).toBe(was)
    expect(applyRoadEdit(N, { op: 'angle', at: [5, 0], end: [0, 0], a: .2 }).changed.sort()).toEqual(['a', 'b'])
    expect(Math.abs(Math.cos(endHeading(N.segs.a.pts, false) - endHeading(N.segs.b.pts, true)) + 1)).toBeLessThan(.01)
    expect(applyRoadEdit(N, { op: 'angle', at: [5, 0], end: [300, 0], a: .2 })).toBe(null)
  })
})

describe('the motorway and its ramps by hand', () => {
  const net = () => ({ seq: { n: 100, s: 100, v: 1 }, nodes: { w: { id: 'w', x: 0, z: 100, y: 2, kind: 'edge' }, e: { id: 'e', x: 800, z: 100, y: 2, kind: 'edge' }, a: { id: 'a', x: 420, z: 200, y: 2, kind: 'plain' }, b: { id: 'b', x: 600, z: 200, y: 2, kind: 'plain' } }, segs: {
    m: { id: 'm', type: 'motorvag', street: 'E18', a: 'w', b: 'e', pts: Array.from({ length: 401 }, (_, i) => [i * 2, 100, 2]) },
    r: { id: 'r', type: 'vag', street: 'R', a: 'a', b: 'b', pts: Array.from({ length: 91 }, (_, i) => [420 + i * 2, 200, 2]) } } })
  const ramp = { op: 'build', type: 'ramp', at: [300, 100], to: [460, 200], via: [[350, 118], [420, 150]], pts: true, late: true }
  const env = { ground: () => 2 }
  test('the motorway raised takes its ramp\'s lane along, level with it, and the ramp comes down to its road', () => {
    const N = net()
    expect(applyRoadEdit(N, ramp, env)).toBeTruthy()
    expect(applyRoadEdit(N, { op: 'lift', at: [300, 100], dy: 4, flat: 20, far: 80 }, env)).toBeTruthy()
    const y = x => N.segs.m.pts.find(p => p[0] === x)[2]
    expect([y(300), y(320), y(410)]).toEqual([6, 6, 2])
    const r = Object.values(N.segs).find(s => s.type === 'ramp')
    for (const p of r.pts.filter(p => p[3])) expect(Math.abs(p[2] - y(Math.round(p[0] / 2) * 2))).toBeLessThan(.2)
    expect(r.pts.at(-1)[2]).toBeCloseTo(2)
    // (none where the motorway ends too near)
    expect(applyRoadEdit(N, { op: 'lift', at: [20, 100], dy: 4 }, env)).toBe(null)
  })
  test('a ramp drawn onto another slides into it, the way its traffic goes', () => {
    const N = net()
    applyRoadEdit(N, ramp, env)
    const first = Object.values(N.segs).find(s => s.type === 'ramp'), J = first.pts[Math.floor(first.pts.length * .62)]
    const c = applyRoadEdit(N, { op: 'build', type: 'ramp', at: [520, 200], to: [J[0], J[1]], via: [[500, 165], [460, 150]], pts: true, on: [1, 1], under: 1 }, env)
    expect(c).toBeTruthy()
    const ramps = Object.values(N.segs).filter(s => s.type === 'ramp')
    expect(ramps).toHaveLength(3)
    const own = ramps.find(s => ![s.a, s.b].some(id => N.nodes[id].kind === 'merge') && s.street !== first.street), at = own.pts.at(-1), was = own.pts.at(-4)
    expect(Math.hypot(at[0] - J[0], at[1] - J[1])).toBeLessThan(.6)
    // (an exit, east along the motorway: this one is driven away from the join)
    expect([first.dir, own.dir]).toEqual([1, -1])
    const near = first.pts.map(p => Math.hypot(p[0] - was[0], p[1] - was[1]))
    expect(Math.min(...near)).toBeLessThan(4)
  })
  test('a road drawn under a high bridge stays on the ground, over a low one it climbs', () => {
    for (const [dy, up] of [[7, false], [0, true]]) {
      const N = net()
      N.segs.m.pts.forEach(p => { p[2] += dy })
      applyRoadEdit(N, { op: 'build', type: 'vag', at: [200, 40], to: [200, 160], under: 1 }, env)
      const v = Object.values(N.segs).find(s => s.type === 'vag' && s.id !== 'r')
      expect(Math.max(...v.pts.map(p => p[2])) > 5).toBe(up)
    }
  })
  test('a road told to go over every road crosses one on a bridge, with no junction', () => {
    const N = net(), was = Object.keys(N.nodes).length
    N.nodes.x = { id: 'x', x: 150, z: 200, y: 2, kind: 'plain' }; N.nodes.y = { id: 'y', x: 300, z: 200, y: 2, kind: 'plain' }
    N.segs.low = { id: 'low', a: 'x', b: 'y', type: 'vag', street: 'Låg', pts: Array.from({ length: 76 }, (_, i) => [150 + i * 2, 200, 2]) }
    const c = applyRoadEdit(N, { op: 'build', type: 'vag', at: [220, 130], to: [220, 270], over: 1 }, env)
    expect(c).toBeTruthy()
    expect(Object.keys(N.nodes).length).toBe(was + 4)
    const v = Object.values(N.segs).find(s => s.type === 'vag' && !['r', 'low'].includes(s.id)), mid = v.pts.reduce((b, p) => Math.abs(p[1] - 200) < Math.abs(b[1] - 200) ? p : b)
    expect(mid[2]).toBeGreaterThan(6)
  })
})

describe('the heights and the split of a road', () => {
  const N0 = () => {
    const N = tee()
    for (const n of Object.values(N.nodes)) n.y = 0
    for (const s of Object.values(N.segs)) { s.type = 'vag'; s.street = s.id === 's3' ? 'Söder' : 'Lång' }
    N.segs.s1.pts = Array.from({ length: 21 }, (_, i) => [-100 + i * 5, 0, i === 8 ? 3 : i * .1])
    N.segs.s2.pts = Array.from({ length: 21 }, (_, i) => [i * 5, 0, 2 + i * .1])
    N.nodes.j.y = 2; N.segs.s3.pts = Array.from({ length: 17 }, (_, i) => [0, i * 5, i ? 0 : 2])
    return N
  }
  test('even lays one slope along the street between two places, over its pieces, the side road with it at the junction', () => {
    const N = N0()
    const c = applyRoadEdit(N, { op: 'even', at: [-80, 0], to: [80, 0], late: true })
    expect(c.changed.sort()).toEqual(['s1', 's2'])
    const P = [...N.segs.s1.pts, ...N.segs.s2.pts].filter(p => Math.abs(p[0]) <= 80), y0 = .4, y1 = 3.6
    for (const p of P) expect(p[2]).toBeCloseTo(y0 + (y1 - y0) * (p[0] + 80) / 160, 5)
    expect(N.nodes.j.y).toBeCloseTo(2, 5)
    expect(N.segs.s3.pts[0][2]).toBeCloseTo(N.nodes.j.y, 5)
    // (nothing to go to on that street: reported)
    expect(applyRoadEdit(N0(), { op: 'even', at: [-80, 0], to: [0, 60] })).toBe(null)
  })
  test('a fork starts each of two ramps in its own half of the road, a lane apart, and leaves their far ends', () => {
    const N = N0()
    N.segs.s1.type = 'vag'; N.segs.s2.type = N.segs.s3.type = 'ramp'
    const far = [N.segs.s2.pts.at(-1).slice(), N.segs.s3.pts.at(-1).slice()]
    expect(applyRoadEdit(N, { op: 'fork', at: [0, 0], late: true })).toBeTruthy()
    const [a, b] = ['s2', 's3'].map(id => N.segs[id].pts[0])
    expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeCloseTo(3.3, 1)
    expect([N.segs.s2.pts.at(-1), N.segs.s3.pts.at(-1)]).toEqual(far)
    expect(applyRoadEdit(N0(), { op: 'fork', at: [0, 0] })).toBe(null)
  })
})

describe('a road put down against another', () => {
  const net = () => { const N = tee(); for (const s of Object.values(N.segs)) s.type = 'vag'; for (const n of Object.values(N.nodes)) n.kind = 'plain'; return N }
  test('joins it though its end is not on the middle: the road, or the junction when that is near', () => {
    const at = besideRoad(net(), [50, 6], 7)
    expect(at.seg).toBe('s2'); expect(at.at).toEqual([50, 0])
    expect(besideRoad(net(), [1.5, -5], 7).node).toBe('j')
  })
  test('not one further off, nor itself', () => {
    expect(besideRoad(net(), [50, 14], 7)).toBe(null)
    const N = net()
    expect(besideRoad(N, [0, 60], 7, N.segs.s3)).toBe(null)
  })
  test('joins a roundabout by its edge', () => {
    const N = net(); N.nodes.r = { id: 'r', kind: 'ring', x: 300, z: 0, ring: { ro: 12, ri: 6 } }
    expect(besideRoad(N, [300, 15], 7).node).toBe('r')
  })
})
