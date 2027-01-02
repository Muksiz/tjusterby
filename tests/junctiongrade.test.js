// Roads graded and junctions levelled before the map's roads are read (src/world/junctiongrade.js levelJunctions): a
// road keeps its ends, a merge lane's rows and its crossings over or under another road, and between them runs no
// steeper than STEEP, and no steeper than FLAT across a junction's platform, where its own heights allow; where they
// don't, the climb is spread rather than piled into a kink. On the main map: the junctions' roads come in gently, their
// asphalt lies flat enough, their kerb corners are wide enough for a truck (roadgeom.js CURB), and a truck's sides
// stay on the asphalt through them.
import '../scripts/lib/canvas-stub.js'
import { test, expect, describe, afterAll } from 'bun:test'
import { levelJunctions, rampMouths, rampSeams, platformOf, FLAT, STEEP } from '../src/world/junctiongrade.js'
import { nodeShape, nodeTriangles } from '../src/world/roadgeom.js'
import { segsAt, fromNode, nearestOn, pointAt, TYPES } from '../src/world/roadgraph.js'
import { mainMap, mainRoutes, restoreMap } from '../scripts/lib/mainmap.js'

// a network: nodes { id: [x, z, y, kind] }, segs [id, a, b, pts [[x, z, y, row?]], type]
const net = (nodes, segs) => ({
  nodes: Object.fromEntries(Object.entries(nodes).map(([id, [x, z, y, kind = 'plain']]) => [id, { id, x, z, y, kind }])),
  segs: Object.fromEntries(segs.map(([id, a, b, pts, type = 'vag']) => [id, { id, a, b, pts, type, street: id }])),
})
// a straight line of points along x every `step`, at heights y(x)
const line = (x0, x1, y, step = 1.5, z = 0) => { const out = []; for (let x = x0; x <= x1 + 1e-9; x += step) out.push([x, z, y(x)]); return out }
// the steepest slope along a line of points
const steepest = P => { let g = 0; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (d > .3) g = Math.max(g, Math.abs(P[i][2] - P[i - 1][2]) / d) } return g }
// a T: a through road along x at height 0 through n at the origin, and a road from it north up a hill
const tee = (hill, step = 1.5) => net(
  { n: [0, 0, 0], w: [-60, 0, 0], e: [60, 0, 0], top: [0, 120, hill(120)] },
  [['sw', 'n', 'w', line(0, 60, () => 0).map(([x, z, y]) => [-x, z, y])], ['se', 'n', 'e', line(0, 60, () => 0)],
    ['up', 'n', 'top', line(0, 120, hill, step).map(([x, z, y]) => [z, x, y])]],
)

describe('levelJunctions', () => {
  test('a road up a hill from a junction comes in flat across its platform and no steeper than STEEP beyond', () => {
    // (15 % from the junction for 30, then level: steeper than allowed where it meets the junction)
    const N = tee(d => Math.min(d, 30) * .15, 3), R = platformOf(N, N.nodes.n)
    expect(levelJunctions(N)).toBeGreaterThan(0)
    const P = N.segs.up.pts, s = [0]
    for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
    expect(steepest(P.filter((_, i) => s[i] <= R - 4))).toBeLessThan(FLAT + .005)
    expect(steepest(P)).toBeLessThan(STEEP + .02)
    // (its ends where they were; and points put in near the junction, where its slope changes)
    expect(P[0][2]).toBe(0)
    expect(P.at(-1)[2]).toBeCloseTo(4.5)
    expect(P.length).toBeGreaterThan(41)
  })

  test('a road gentle enough already is left as it is', () => {
    const N = tee(d => d * .01), before = JSON.stringify(N.segs.up.pts)
    expect(levelJunctions(N)).toBe(0)
    expect(JSON.stringify(N.segs.up.pts)).toBe(before)
  })

  test('a climb too steep for the limits is spread evenly, not piled into a kink', () => {
    // (a slip road: 30 of merge lane rows at the bottom, then 10 up in 30 to a junction at the top)
    const rows = line(0, 30, () => 0).map(p => [...p, [[p[0], -3, 0], [p[0], 3, 0]]])
    const up = line(31.5, 60, x => (x - 30) / 3)
    const N = net({ m: [0, 0, 0, 'merge'], j: [60, 0, 10], a: [60, 60, 10], b: [60, -60, 10] }, [
      ['ramp', 'm', 'j', [...rows, ...up], 'ramp'],
      ['ja', 'j', 'a', line(0, 60, () => 10).map(([x, , y]) => [60, x, y])],
      ['jb', 'j', 'b', line(0, 60, () => 10).map(([x, , y]) => [60, -x, y])],
    ])
    levelJunctions(N)
    const P = N.segs.ramp.pts
    // (the rows as they were, at the motorway's height)
    for (const p of P.filter(p => p[3])) expect(p[2]).toBe(0)
    // (the climb no steeper anywhere than half as steep again as its average: 10 in 30)
    expect(steepest(P)).toBeLessThan(10 / 30 * 1.5)
    expect(P.at(-1)[2]).toBe(10)
  })

  test('where a road crosses over another, it keeps its height there', () => {
    // (the road north passes over a road along z = 60 at 6 above it, on a bridge)
    const N = tee(d => d < 40 ? d * .12 : d < 80 ? 4.8 + (d - 40) * .03 : 6 - (d - 80) * .1)
    N.nodes.p = { id: 'p', x: -40, z: 60, y: 0, kind: 'plain' }
    N.nodes.q = { id: 'q', x: 40, z: 60, y: 0, kind: 'plain' }
    N.segs.under = { id: 'under', a: 'p', b: 'q', pts: line(-40, 40, () => 0, 1.5, 60).map(([x, , y]) => [x, 60, y]), type: 'vag', street: 'under' }
    const over = N.segs.up.pts.find(p => Math.abs(p[1] - 60) < .8)
    const y0 = over[2]
    levelJunctions(N)
    expect(over[2]).toBe(y0)
    expect(N.segs.under.pts.every(p => p[2] === 0)).toBe(true)
  })

  test('the motorway is not touched', () => {
    const N = tee(d => d * .2)
    N.segs.up.type = 'motorvag'
    const before = JSON.stringify(N.segs.up.pts)
    levelJunctions(N)
    expect(JSON.stringify(N.segs.up.pts)).toBe(before)
  })
})

describe('the main map\'s junctions', () => {
  afterAll(restoreMap)
  const { L } = mainMap(), N = L.net.N
  const junctions = Object.values(N.nodes).filter(nd => nd.kind === 'plain' && segsAt(N, nd.id).length >= 3)

  test('their roads come in gently: hardly any steeper than 12 % within 30 of one (the E18\'s slip roads)', () => {
    const steep = new Set(), side = new Set()
    for (const nd of junctions) {
      for (const sg of segsAt(N, nd.id)) {
        const P = fromNode(sg, nd.id)
        let d = 0, g = 0
        for (let i = 1; i < P.length && d < 30; i++) { const h = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); d += h; if (h > .3) g = Math.max(g, Math.abs(P[i][2] - P[i - 1][2]) / h) }
        if (g > .12) { steep.add(nd.id); if (sg.type !== 'ramp') side.add(nd.id) }
      }
    }
    // (before: 93 junctions; what is left is mostly the slip roads' ends, with no room between the motorway and a bridge)
    expect(steep.size).toBeLessThan(25)
    expect(side.size).toBeLessThan(12)
  })

  test('their asphalt lies flat enough: few fills steeper than 10 %', () => {
    const steep = []
    for (const nd of junctions) {
      let g = 0
      for (const [A, B, C] of nodeTriangles(L.net.shapes[nd.id])) {
        const ux = B[0] - A[0], uz = B[1] - A[1], uy = B[2] - A[2], vx = C[0] - A[0], vz = C[1] - A[1], vy = C[2] - A[2]
        const det = ux * vz - uz * vx, long = Math.max(Math.hypot(ux, uz), Math.hypot(vx, vz), Math.hypot(C[0] - B[0], C[1] - B[1]))
        // (not slivers, whose slope says nothing)
        if (Math.abs(det) / long < 1) continue
        g = Math.max(g, Math.hypot((uy * vz - vy * uz) / det, (vy * ux - uy * vx) / det))
      }
      if (g > .1) steep.push(nd.id)
    }
    // (before: 40)
    expect(steep.length).toBeLessThan(32)
  })

  test('no ramp drops away from the road it leaves while it lies beside it, nor is a cliff further down (Nestevägen, Sköldviksvägen)', () => {
    const bad = []
    for (const nd of junctions) {
      const at = segsAt(N, nd.id), on = at.filter(s => s.type !== 'ramp' && s.type !== 'motorvag')
      if (on.length < 2) continue
      for (const ramp of at.filter(s => s.type === 'ramp')) {
        const P = fromNode(ramp, nd.id)
        for (const p of P) {
          const near = on.map(s => nearestOn(s.pts, p)).sort((a, b) => a.d - b.d)[0], seg = on.find(s => nearestOn(s.pts, p).d === near.d)
          if (near.d > 6) break
          if (pointAt(seg.pts, near.s)[2] - p[2] > .6) { bad.push([nd.id, ramp.street]); break }
        }
        // (v116 has another road to cross on its way)
        if (steepest(P) > (ramp.street === 'v116' ? .27 : .2)) bad.push([nd.id, ramp.street, steepest(P)])
      }
    }
    expect(bad).toEqual([])
  })

  test('their kerb corners keep off the carriageways they join (no hooks across a slip road)', () => {
    // (a slip road leaving at a slant and curving away met the through road's edge further out than the corner began:
    // the curve ran back towards the junction across the slip road's lane before it turned out along it, a hook in the
    // kerb and its line, K247 at n410)
    const cut = []
    for (const nd of junctions) {
      for (const c of nodeShape(N, nd.id).corners ?? []) {
        let worst = 0
        for (const p of c.pts.slice(1, -1)) for (const id of [c.from, c.to]) { const sg = N.segs[id]; worst = Math.min(worst, nearestOn(sg.pts, p).d - (sg.w ?? TYPES[sg.type].w) / 2) }
        if (worst < -1) cut.push(`${nd.id} ${c.from}->${c.to}`)
      }
    }
    // (before: 20, among them n410's; what is left are Y forks at a shallow angle, where the corner is a long thin wedge)
    expect(cut.filter(c => c.startsWith('n410 '))).toEqual([])
    expect(cut.length).toBeLessThan(10)
  })

  test('their kerb corners bend smoothly, with no kink where they leave a road (a short through segment runs on past a joint)', () => {
    // (the most a corner turns from one of its steps to the next: a corner whose start was cut short by a through segment
    // ending at a mere joint in the road turned 33° in one step where it left the road)
    const kinkOf = p => {
      let most = 0
      for (let i = 2; i < p.length; i++) {
        const u = [p[i - 1][0] - p[i - 2][0], p[i - 1][1] - p[i - 2][1]], v = [p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]]
        if (Math.hypot(...u) < .05 || Math.hypot(...v) < .05) continue
        most = Math.max(most, Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])))
      }
      return most * 180 / Math.PI
    }
    // (before: 12 corners over 25°, then 9 with the acute forks; drawn as cubics in finer steps, none)
    const kinked = junctions.flatMap(nd => (nodeShape(N, nd.id).corners ?? []).filter(c => kinkOf(c.pts) > 25).map(c => `${nd.id} ${c.from}->${c.to}`))
    expect(kinked.length).toBeLessThan(3)
  })

  test('the ground round them lies level with them, out to their platform (roadland.js platformsOf)', () => {
    // (roads and roundabouts had the ground shaped to them, a junction's corners did not: between its roads the land
    // stood as it was, over the asphalt or under it, and the grass came in round the corners. K238, n135: the natural
    // ground 4.7 by one corner, the junction 3.5)
    const nd = N.nodes.n135
    for (const [x, z] of [[945, 529], [930, 525], [935, 535]]) expect(Math.abs(L.height(x, z) - nd.y)).toBeLessThan(.2)
  })

  test('their kerb corners leave a road and run into the next along them, not at an angle', () => {
    // (the angle between a corner's first step and its road where it leaves it, and its last step and the next road: a
    // quadratic's one control point, pulled back so it would not hook across a slip road, or left where the edges did not
    // meet, put a cusp there, the grass reaching in to the lane line round it: 27° at K238 (n135) and K196 (n242), and
    // 66 corners over 30° on the map. What is left are the noses of wedges between two roads at a sharp angle)
    const ang = (u, v) => Math.acos(Math.min(1, Math.abs(u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v) || 1))) * 180 / Math.PI
    const along = (sg, p) => { const r = nearestOn(sg.pts, p), a = sg.pts[r.i], b = sg.pts[r.i + 1]; return [b[0] - a[0], b[1] - a[1]] }
    const off = c => {
      const p = c.pts, n = p.length
      return Math.max(ang([p[1][0] - p[0][0], p[1][1] - p[0][1]], along(N.segs[c.from], p[0])), ang([p[n - 1][0] - p[n - 2][0], p[n - 1][1] - p[n - 2][1]], along(N.segs[c.to], p[n - 1])))
    }
    const all = junctions.flatMap(nd => (nodeShape(N, nd.id).corners ?? []).filter(c => c.pts.length > 2).map(c => ({ id: nd.id, c, a: off(c) })))
    for (const id of ['n135', 'n242']) for (const { c, a } of all.filter(x => x.id === id)) expect([c.from, c.to, a < 10]).toEqual([c.from, c.to, true])
    expect(all.filter(x => x.a > 30).length).toBeLessThan(25)
  })

  test('their kerb corners are rounded wide enough for a truck', () => {
    const radii = []
    for (const nd of junctions) {
      for (const c of nodeShape(N, nd.id).corners ?? []) {
        if (c.straight) continue
        const p = c.pts, A = p[0], B = p[p.length >> 1], C = p[p.length - 1]
        const a = Math.hypot(B[0] - C[0], B[1] - C[1]), b = Math.hypot(A[0] - C[0], A[1] - C[1]), cc = Math.hypot(A[0] - B[0], A[1] - B[1])
        const area = Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])) / 2
        if (area > 1e-3) radii.push(a * b * cc / (4 * area))
      }
    }
    radii.sort((a, b) => a - b)
    // (before: a median of 2.4, a tenth under 1.4)
    expect(radii[radii.length >> 1]).toBeGreaterThan(4)
    expect(radii[Math.floor(radii.length * .1)]).toBeGreaterThan(2.5)
  })

  test("a truck's sides stay on the asphalt through them", () => {
    const inTri = (p, [a, b, c]) => { const s = (u, v) => (v[0] - u[0]) * (p[1] - u[1]) - (v[1] - u[1]) * (p[0] - u[0]); const d1 = s(a, b), d2 = s(b, c), d3 = s(c, a); return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0)) }
    // (its roads, and those they run on into past the next node, which may be nearer than the samples reach)
    const J = junctions.map(nd => ({ nd, tris: nodeTriangles(L.net.shapes[nd.id]), segs: [...new Set(segsAt(N, nd.id).flatMap(s => [s, ...segsAt(N, s.a), ...segsAt(N, s.b)]))] }))
    // (on a junction's asphalt, or within .75 of one of its roads' edges)
    const on = (j, p) => j.tris.some(t => inTri(p, t)) || j.segs.some(s => nearestOn(s.pts, p).d <= (s.w ?? TYPES[s.type].w) / 2 + .75)
    const all = [], walk = v => { if (v?.at && v.len != null) { all.push(v); if (v.hem) all.push(v.hem) } else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') for (const k in v) walk(v[k]) }
    walk(mainRoutes())
    const seen = new Set(), q = [0, 0, 0], off = new Map()
    let n = 0
    for (const P of all) {
      if (seen.has(P) || !P.ids) continue
      seen.add(P)
      for (let s = 0; s + .5 <= P.len; s += .5) {
        // (on the streets: not a car park, a haul track, a roundabout's ring, a turning loop or the motorway)
        const id = P.ids[P.index(s)]
        if (!id || ['lot', 'field', 'ring', 'loopin', 'loopout', 'e18'].includes(id)) continue
        const lane = P.laneAt ? P.laneAt(s) : 0
        P.side(s, lane, q)
        const x = q[0], z = q[2], y = q[1]
        const js = J.filter(j => Math.hypot(j.nd.x - x, j.nd.z - z) < 14 && Math.abs(y - j.nd.y) < 1.5)
        if (!js.length) continue
        n++
        P.side(s + .5, lane, q)
        const l = Math.hypot(q[0] - x, q[2] - z) || 1, dx = (q[0] - x) / l, dz = (q[2] - z) / l
        // (its sides 1.1 either way)
        if ([-1.1, 1.1].some(o => { const p = [x - dz * o, z + dx * o]; return !js.some(j => on(j, p)) })) off.set(js[0].nd.id, (off.get(js[0].nd.id) ?? 0) + 1)
      }
    }
    expect(n).toBeGreaterThan(20000)
    const total = [...off.values()].reduce((a, b) => a + b, 0)
    expect(total / n).toBeLessThan(.01)
    expect(off.size).toBeLessThan(10)
  })
})

describe('rampSeams', () => {
  test('a ramp that joins another is level with it where the two lie side by side, and its own further off', () => {
    const line = f => Array.from({ length: 41 }, (_, i) => f(i * 2))
    const N = { nodes: Object.fromEntries(['n', 'a', 'b', 'c'].map(id => [id, { id, kind: 'plain', x: 0, z: 0, y: 6 }])), segs: {
      on: { id: 'on', type: 'ramp', street: 'v1', a: 'n', b: 'a', pts: line(d => [d, 0, 6 + d * .05]) },
      off: { id: 'off', type: 'ramp', street: 'v1', a: 'n', b: 'b', pts: line(d => [-d, 0, 6]) },
      arm: { id: 'arm', type: 'ramp', street: 'v2', a: 'n', b: 'c', pts: line(d => [d, d * d / 100, 6]) },
    } }
    expect(rampSeams(N)).toBe(1)
    const P = N.segs.arm.pts
    for (const p of P) if (p[1] < 3.7) expect(p[2]).toBeCloseTo(6 + p[0] * .05, 1)
    expect(P[0][2]).toBe(6); expect(P.at(-1)[2]).toBe(6)
    for (let i = 1; i < P.length; i++) expect(Math.abs(P[i][2] - P[i - 1][2])).toBeLessThan(.25)
  })
})

describe('rampMouths', () => {
  const make = rise => net({ n: [0, 0, 6], w: [-60, 0, 6], e: [60, 0, 6 + 60 * rise], m: [30, 60, 1, 'merge'] }, [
    ['on', 'n', 'e', line(0, 60, x => 6 + x * rise)], ['off', 'n', 'w', line(0, 60, () => 6).map(([x, z, y]) => [-x, z, y])],
    // (leaving at a slant, down 5 over its first 40, then level beside the motorway: its lane's rows)
    ['arm', 'n', 'm', Array.from({ length: 31 }, (_, i) => [i, i * i / 15, Math.max(1, 6 - Math.hypot(i, i * i / 15) / 8), ...i > 25 ? [[[0, 0, 1], [0, 0, 1]]] : []]), 'ramp']])
  test('a ramp stays level with a road that climbs beside it until it is clear, then goes down evenly to its lane', () => {
    const N = make(.1), lane = N.segs.arm.pts.slice(26).map(p => p[2])
    N.segs.on.street = N.segs.off.street = 'r'
    expect(rampMouths(N)).toBe(1)
    const P = N.segs.arm.pts
    for (const p of P) if (p[1] < 4) expect(Math.abs(6 + p[0] * .1 - p[2])).toBeLessThan(.6)
    expect(P[0][2]).toBe(6)
    expect(P.slice(26).map(p => p[2])).toEqual(lane)
    expect(steepest(P)).toBeLessThan(.25)
  })
  test('where it crosses over another road it keeps its height', () => {
    const N = make(.1), P = N.segs.arm.pts, over = P[14], y = over[2], next = P.slice(14).map(p => p[2])
    expect(rampMouths(N, new Map([[N.segs.arm, new Set([over])]]))).toBe(1)
    expect(over[2]).toBe(y)
    expect(P.slice(14).map(p => p[2])).toEqual(next)
  })
  test('one level with its road already is left alone', () => {
    const N = make(0)
    for (const p of N.segs.arm.pts) p[2] = 6
    expect(rampMouths(N)).toBe(0)
  })
})
