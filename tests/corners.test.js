// The fleets' routes round their sharp corners (src/world/corners.js roundCorners, in infra.js route): a truck or bus
// can't turn about a point, so a road's own sharp bend, the join of a turn's pieces, a roundabout's way in and out and
// a car park's square corners become arcs it can steer, kept on the asphalt; the planner keeps off turns back sharper
// than a truck can make where there is another way (ways.js TURN_BACK); the bus lines leave Borgå busstation by the
// way out that turns the way they go (land.js BUS_ST.outE), not in a U-turn; and debug mode draws the routes as
// driven (traceLine), not cut into polygons.
import '../scripts/lib/canvas-stub.js'
import { test, expect, describe, afterAll } from 'bun:test'
import { roundCorners, radiusAt, traceLine, TURN_R } from '../src/world/corners.js'
import { planner, TURN_BACK_COST } from '../src/world/ways.js'
import { Path } from '../src/world/geo.js'
import { mainRoutes, restoreMap } from '../scripts/lib/mainmap.js'

// an L: east 30 along z = 0, then north 30, a point every unit
const ell = () => {
  const pts = []
  for (let x = 0; x <= 30; x++) pts.push([x, 0])
  for (let z = 1; z <= 30; z++) pts.push([30, z])
  return pts
}
const minRadius = (pts, from = 1, to = pts.length - 2) => { let r = Infinity; for (let i = from; i <= to; i++) r = Math.min(r, radiusAt(pts, i)); return r }

describe('roundCorners', () => {
  test('a right-angle corner becomes an arc the lane can steer round, the ends staying put', () => {
    const pts = ell(), lane = pts.map(() => 1.3), ids = pts.map(() => 'r')
    expect(minRadius(pts)).toBeLessThan(1.5)
    expect(roundCorners(pts, lane, ids, () => true)).toBe(1)
    expect(minRadius(pts)).toBeGreaterThan(TURN_R + 1.3 - .3)
    expect(pts[0]).toEqual([0, 0]); expect(pts.at(-1)).toEqual([30, 30])
    expect(pts.length).toBe(lane.length); expect(pts.length).toBe(ids.length)
    // (the arc stays inside the corner: within the square the legs make)
    for (const p of pts) { expect(p[0]).toBeLessThanOrEqual(30.001); expect(p[1]).toBeGreaterThanOrEqual(-.001) }
  })

  test('points it may not move are left as they are', () => {
    const pts = ell(), before = pts.map(p => [...p])
    expect(roundCorners(pts, pts.map(() => 1.3), pts.map(() => 'e18'), () => false)).toBe(0)
    expect(pts).toEqual(before)
  })

  test('kept on the asphalt: no wider than the road lets the lane line go', () => {
    // (the road: 2 either side of the L's middle line; a lane 1.3 to the left of the way along, the inside of a left
    // turn, as Path.side puts it)
    const off = (x, z) => Math.max(0, Math.min(Math.abs(z), Math.abs(x - 30)) - 2)
    const free = ell(), kept = ell()
    roundCorners(free, free.map(() => 1.3), free.map(() => 'r'), () => true)
    roundCorners(kept, kept.map(() => 1.3), kept.map(() => 'r'), () => true, { off })
    const worst = pts => {
      let w = 0
      for (let i = 1; i < pts.length - 1; i++) {
        const p = pts[i - 1], q = pts[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1])
        w = Math.max(w, off(pts[i][0] - (q[1] - p[1]) / l * 1.3, pts[i][1] + (q[0] - p[0]) / l * 1.3))
      }
      return w
    }
    expect(worst(free)).toBeGreaterThan(.5)
    expect(worst(kept)).toBeLessThan(.35)
    // (still rounded, as far as it fits)
    expect(minRadius(kept)).toBeGreaterThan(minRadius(ell()) * 2)
  })

  test('a hairpin (turning back on itself) is not looped round', () => {
    const pts = [...Array.from({ length: 21 }, (_, i) => [i, 0]), ...Array.from({ length: 20 }, (_, i) => [19 - i, 2])], before = pts.map(p => [...p])
    roundCorners(pts, pts.map(() => 0), pts.map(() => 'r'), () => true)
    expect(pts).toEqual(before)
  })
})

describe('traceLine', () => {
  test('a roundabout-sized circle is drawn on the circle, in fewer pieces than every few units', () => {
    const R = 6.6, P = new Path(Array.from({ length: 721 }, (_, i) => [Math.cos(i / 720 * 2 * Math.PI) * R, Math.sin(i / 720 * 2 * Math.PI) * R]), null)
    const line = traceLine(P)
    // (each piece's middle, off the circle by no more than a few centimetres; every 4 units it was half a metre)
    for (let i = 1; i < line.length; i++) {
      const mx = (line[i - 1][0] + line[i][0]) / 2, mz = (line[i - 1][2] + line[i][2]) / 2
      expect(R - Math.hypot(mx, mz)).toBeLessThan(.05)
    }
    expect(line[0][0]).toBeCloseTo(R, 3); expect(line.at(-1)[0]).toBeCloseTo(R, 2)
    // (and a straight line is drawn in pieces of at most 8)
    const S = new Path([[0, 0], [100, 0]], null)
    expect(traceLine(S).length).toBeGreaterThanOrEqual(13)
    expect(traceLine(S).length).toBeLessThan(20)
  })
})

describe('the planner and turns back', () => {
  // A (west to east) meets B at J (100, 0), B running back west-north-west to G (0, 30): a turn back of 163° from A
  // on to B. D goes north from J to N (100, 60), E from there to G; F goes on west from G
  const road = (id, line) => { const s = [0]; for (let i = 1; i < line.length; i++) s.push(s[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); return { id, kind: 'road', line, s, len: s.at(-1) } }
  const graph = withDetour => {
    const roads = { A: road('A', [[0, 0], [100, 0]]), B: road('B', [[100, 0], [0, 30]]), F: road('F', [[0, 30], [-50, 30]]) }
    if (withDetour) Object.assign(roads, { D: road('D', [[100, 0], [100, 60]]), E: road('E', [[100, 60], [0, 30]]) })
    const nodes = [
      { p: [0, 0], m: [{ id: 'A', s: 0, end: 0 }] },
      { p: [100, 0], m: [{ id: 'A', s: 100, end: 1 }, { id: 'B', s: 0, end: 0 }, ...(withDetour ? [{ id: 'D', s: 0, end: 0 }] : [])] },
      { p: [0, 30], m: [{ id: 'B', s: roads.B.len, end: 1 }, { id: 'F', s: 0, end: 0 }, ...(withDetour ? [{ id: 'E', s: roads.E.len, end: 1 }] : [])] },
      { p: [-50, 30], m: [{ id: 'F', s: 50, end: 1 }] },
      ...(withDetour ? [{ p: [100, 60], m: [{ id: 'D', s: 60, end: 1 }, { id: 'E', s: 0, end: 0 }] }] : []),
    ]
    return { roads, nodes }
  }
  test('with another way not TURN_BACK_COST longer, it goes round rather than turning back', () => {
    const legs = planner(graph(true)).way({ id: 'A', s: 10 }, { id: 'F', s: 30 }).map(l => l.id)
    expect(legs).toEqual(['A', 'D', 'E', 'F'])
    expect(TURN_BACK_COST).toBeGreaterThan(60)
  })
  test('with no other way, it still turns back', () => {
    expect(planner(graph(false)).way({ id: 'A', s: 10 }, { id: 'F', s: 30 }).map(l => l.id)).toEqual(['A', 'B', 'F'])
  })
})

describe('the fleets on the main map', () => {
  afterAll(restoreMap)
  const all = []
  const walk = (v, name) => { if (v?.at && v.len != null) { all.push([name, v]); if (v.hem) all.push([name + '.hem', v.hem]) } else if (Array.isArray(v)) v.forEach((x, i) => walk(x, `${name}[${i}]`)); else if (v && typeof v === 'object') for (const k in v) walk(v[k], `${name}.${k}`) }
  // the line each is driven along (its lane beside its middle), every quarter unit: [x, z, piece]
  const driven = P => { const q = [0, 0, 0], L = []; for (let s = 0; s <= P.len; s += .25) { P.side(s, P.laneAt ? P.laneAt(s) : 0, q); L.push([q[0], q[2], P.ids?.[P.index(s)]]) } return L }
  const h = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]), ang = (x, y) => { const d = Math.abs(y - x); return d > Math.PI ? 2 * Math.PI - d : d }

  test("on the roads, the lane bends no tighter than a truck steers, but where the street itself turns back", () => {
    walk(mainRoutes(), 'r')
    const seen = new Set(), bad = []
    let n = 0
    for (const [name, P] of all) {
      if (seen.has(P) || !P.ids) continue
      seen.add(P)
      const L = driven(P), K = 8, W = 48
      for (let i = W; i < L.length - W; i++) {
        const id = L[i][2]
        // (on the streets, a site's own driveway too: not a car park, a haul track, a roundabout's ring or a turning loop)
        if (!id || ['lot', 'field', 'ring', 'loopin', 'loopout'].includes(id)) continue
        n++
        const R = 2 / (ang(h(L[i - K], L[i]), h(L[i], L[i + K])) || 1e-9)
        // (2.4: Västra Mannerheimleden's bend at (1388, 355) is 2.5, a hair either way by where the samples fall)
        if (R >= 2.4) continue
        // (the street turning back on itself over 12 either way: a Y with no other way through, Finnbyvägen's at
        // Järnbölevägen)
        if (ang(h(L[i - W], L[i - W + 4]), h(L[i + W - 4], L[i + W])) > 2.1) continue
        bad.push([name, id, Math.round(L[i][0]), Math.round(L[i][1]), +R.toFixed(1)])
      }
    }
    expect(n).toBeGreaterThan(300000)
    expect(bad.slice(0, 5)).toEqual([])
  })

  test('every bus line leaves Borgå busstation without a U-turn', () => {
    const r = mainRoutes()
    expect(r.buss.length).toBeGreaterThan(4)
    for (const Q of r.buss) {
      const end = Q.s[Q.ids.lastIndexOf('lot')], pts = Array.from({ length: Q.n }, (_, i) => [Q.x[i], Q.z[i]])
      let worst = Infinity
      for (let i = 0; i < Q.n; i++) if (Q.s[i] > end - 5 && Q.s[i] < end + 40) worst = Math.min(worst, radiusAt(pts, i) - Math.abs(Q.lane[i]))
      expect(worst).toBeGreaterThan(2.5)
    }
  })
})
