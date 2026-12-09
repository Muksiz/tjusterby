// Headless tests for the editable roads (src/world/roadplan.js): today's roads rebuilt from the plan match the map's
// own, and every edit (build, extend, join, move, cut, tear down, change kind) gives a network that can be built and
// driven, while the roads the vehicles need are kept. Run with `bun test`.
import { describe, expect, test, beforeAll, afterEach } from 'bun:test'
import { MAIN, buildLand } from '../src/world/land.js'
import { LOVISA } from '../src/data-lovisa.js'
import { shapeRoads } from '../src/world/roadnet.js'
import { traffic } from '../src/world/traffic.js'
import { rng } from '../src/world/geo.js'
import {
  basePlan, applyPlan, setRoadPlans, addRoad, extendRoad, movePoint, insertPoint, removePoint, cutRoad, removeRoad,
  setKind, checkPlan, quickCheck, keptRoads, baseMeets, nearestRoad, nearestEnd, readPlan, samePlan, RoadError, KINDS,
} from '../src/world/roadplan.js'

// a network as plain data: each road's id, kind, width and line (with heights, when levelled)
const shape = net => net.roads.map(r => ({ id: r.id, kind: r.kind, w: r.w, line: r.line.map(p => [p[0], p[1], p.y ?? null]) }))
const junctionsOf = net => net.junctions.map(J => ({ x: J.x, z: J.z, thr: J.thr, arms: J.branches.map(b => b.arm) }))

let L0, kept, isLand
beforeAll(() => {
  setRoadPlans({})
  L0 = buildLand(MAIN)
  kept = keptRoads(MAIN)
  isLand = (x, z) => L0.sdf(x, z) > 0
})
afterEach(() => setRoadPlans({}))

// a point on a road of the map's network (its shaped line), and the way square to it
function sideOf(L, id, at = .5) {
  const l = L.net.roads.find(r => r.id === id).line, k = Math.floor(l.length * at), p = l[k], q = l[k + 2]
  const d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / d, (q[0] - p[0]) / d]
  return { p: [p[0], p[1]], n }
}
// a new road off road id: from a point on it, `len` units square to it, onto land all the way, and clear of other roads
function branchOff(L, id, len = 60) {
  for (const at of [.5, .4, .6, .3, .7, .2, .8]) for (const sg of [1, -1]) {
    const { p, n } = sideOf(L, id, at), end = [p[0] + n[0] * len * sg, p[1] + n[1] * len * sg]
    const mid = [p[0] + n[0] * len * sg / 2, p[1] + n[1] * len * sg / 2]
    let ok = true
    for (let k = 0; k <= 10; k++) {
      const x = p[0] + n[0] * len * sg * k / 10, z = p[1] + n[1] * len * sg * k / 10
      if (L.sdf(x, z) < 6 || (k > 2 && L.roadD(x, z) < 12)) ok = false
    }
    if (ok) return [p, mid, end]
  }
  throw new Error(`no room for a road off ${id}`)
}
const graphRoad = (net, id) => net.graph.roads[id]

describe('today\'s roads as editable pieces', () => {
  test('the plan holds every road of the map', () => {
    const plan = basePlan(MAIN)
    expect(plan.roads.map(r => r.id)).toEqual(['e18', ...Object.keys(MAIN.ROADS)])
    expect(plan.roads[0].kind).toBe('e18')
    expect(plan.roads.slice(1).every(r => r.kind === 'road')).toBe(true)
  })

  test('the main map\'s roads rebuilt from the plan are the same network', () => {
    const a = shapeRoads(MAIN), b = shapeRoads(applyPlan(MAIN, basePlan(MAIN)))
    expect(shape(b)).toEqual(shape(a))
    expect(junctionsOf(b)).toEqual(junctionsOf(a))
    expect(b.ramps.map(r => r.id)).toEqual(a.ramps.map(r => r.id))
  })

  test('Lovisa\'s roads rebuilt from the plan are the same network', () => {
    const a = shapeRoads(LOVISA), b = shapeRoads(applyPlan(LOVISA, basePlan(LOVISA)))
    expect(shape(b)).toEqual(shape(a))
  })

  test('the whole board built from the plan: same roads, heights and traffic graph', () => {
    setRoadPlans({ main: basePlan(MAIN) })
    const L = buildLand(MAIN)
    expect(shape(L.net)).toEqual(shape(L0.net))
    expect(Object.keys(L.net.graph.roads)).toEqual(Object.keys(L0.net.graph.roads))
    expect(L.net.graph.nodes.length).toBe(L0.net.graph.nodes.length)
    for (const [x, z] of [[200, 300], [480, 122], [600, 400], [336, 205]]) expect(L.roadD(x, z)).toBeCloseTo(L0.roadD(x, z), 5)
  })

  test('the map\'s own plan passes the full check', () => {
    expect(checkPlan(MAIN, basePlan(MAIN), { isLand }).ok).toBe(true)
  })
})

describe('building, extending and joining', () => {
  test('a new road off an existing one meets it at a junction', () => {
    const pts = branchOff(L0, 'r3')
    const { plan, id } = addRoad(basePlan(MAIN), 'road', pts)
    const res = checkPlan(MAIN, plan, { isLand })
    expect(res.error).toBeNull()
    const g = graphRoad(res.net, id)
    expect(g).toBeTruthy()
    expect(g.ends[0]).toBe('node')
    expect(g.ends[1]).toBe('dead')
    expect(res.net.graph.nodes.some(n => n.m.some(m => m.id === id) && n.m.some(m => m.id === 'r3'))).toBe(true)
  })

  test('clicking a road\'s end carries it on: the road grows from that end', () => {
    const pts = branchOff(L0, 'r3', 50)
    let { plan, id } = addRoad(basePlan(MAIN), 'road', pts.slice(0, 2))
    const before = checkPlan(MAIN, plan, { isLand })
    const end = nearestEnd(plan, ...pts[1], 3)
    expect(end).toMatchObject({ id, end: 1 })
    plan = extendRoad(plan, id, 1, [pts[2]]).plan
    const after = checkPlan(MAIN, plan, { isLand })
    expect(after.error).toBeNull()
    expect(graphRoad(after.net, id).len).toBeGreaterThan(graphRoad(before.net, id).len + 15)
    expect(plan.roads.find(r => r.id === id).pts).toEqual(pts)
  })

  test('extending from a road\'s start puts the new points before it', () => {
    const { plan, id } = addRoad(basePlan(MAIN), 'road', [[100, 100], [130, 100]])
    const p2 = extendRoad(plan, id, 0, [[80, 100], [60, 100]]).plan
    expect(p2.roads.find(r => r.id === id).pts).toEqual([[60, 100], [80, 100], [100, 100], [130, 100]])
  })

  test('a road built from one road to another joins both', () => {
    // from r3 out, and on to the nearest point of another road
    const [p, mid] = branchOff(L0, 'r3', 60)
    let target = null
    for (const r of L0.net.roads) if (r.kind === 'road' && r.id !== 'r3') for (const q of r.line) {
      const d = Math.hypot(q[0] - mid[0], q[1] - mid[1])
      if (d > 30 && d < 300 && (!target || d < target.d)) target = { id: r.id, q: [q[0], q[1]], d }
    }
    expect(target).toBeTruthy()
    const pts = [p, mid, target.q]
    const { plan, id } = addRoad(basePlan(MAIN), 'road', pts)
    const res = checkPlan(MAIN, plan, { isLand: () => true })
    expect(res.error).toBeNull()
    const g = graphRoad(res.net, id)
    expect(g.ends).toEqual(['node', 'node'])
  })

  test('every kind can be built, at its own width', () => {
    for (const kind of Object.keys(KINDS)) {
      const { plan, id } = addRoad(basePlan(MAIN), kind, branchOff(L0, 'r3', 60))
      const res = checkPlan(MAIN, plan, { isLand })
      expect(res.error).toBeNull()
      const r = res.net.roads.find(o => o.id === id)
      expect(r.w).toBe(KINDS[kind].w)
      expect(r.kind).toBe(KINDS[kind].as)
    }
  })

  test('the board builds with a new road on it, and keeps everything else off it', () => {
    const pts = branchOff(L0, 'r3', 60)
    const { plan, id } = addRoad(basePlan(MAIN), 'road', pts)
    setRoadPlans({ main: plan })
    const L = buildLand(MAIN)
    expect(L.net.roads.some(r => r.id === id)).toBe(true)
    const mid = pts[1]
    expect(L.roadD(...mid)).toBeLessThan(1)
    expect(L0.roadD(...mid)).toBeGreaterThan(10)
    // the road lies on the ground at its height there
    const y = L.roadY(mid[0], mid[1], id)
    expect(Number.isFinite(y)).toBe(true)
    expect(Math.abs(y - L.height(...mid))).toBeLessThan(1.5)
  })

  test('cars can drive a new road', () => {
    const { plan, id } = addRoad(basePlan(MAIN), 'road', branchOff(L0, 'r3', 60))
    setRoadPlans({ main: plan })
    const L = buildLand(MAIN)
    const T = traffic(L.net), r = rng(5)
    const P = T.from(id, 5, 1, r)
    expect(P).toBeTruthy()
    expect(P.len).toBeGreaterThan(40)
    for (let i = 0; i < P.n; i++) expect(Number.isFinite(P.x[i]) && Number.isFinite(P.z[i])).toBe(true)
    // and the rest of the traffic still runs
    for (let k = 0; k < 20; k++) expect(T.anywhere('road', r)).toBeTruthy()
    expect(T.fromEdge('e18', r)).toBeTruthy()
  })
})

describe('editing', () => {
  test('a point can be moved, added and taken away', () => {
    const base = basePlan(MAIN), r3 = base.roads.find(r => r.id === 'r3')
    const i = Math.floor(r3.pts.length / 2), p = r3.pts[i]
    let plan = movePoint(base, 'r3', i, [p[0] + 4, p[1] + 3]).plan
    expect(plan.roads.find(r => r.id === 'r3').pts[i]).toEqual([p[0] + 4, p[1] + 3])
    expect(base.roads.find(r => r.id === 'r3').pts[i]).toEqual(p) // the old plan stays as it was
    const a = r3.pts[i], b = r3.pts[i + 1]
    plan = insertPoint(plan, 'r3', i + 1, [(a[0] + b[0]) / 2 + 2, (a[1] + b[1]) / 2]).plan
    expect(plan.roads.find(r => r.id === 'r3').pts.length).toBe(r3.pts.length + 1)
    plan = removePoint(plan, 'r3', i + 1).plan
    expect(plan.roads.find(r => r.id === 'r3').pts.length).toBe(r3.pts.length)
    expect(checkPlan(MAIN, plan, { isLand }).error).toBeNull()
  })

  test('a road the vehicles need can be moved, but not so it stops meeting its neighbours', () => {
    const base = basePlan(MAIN), r10 = base.roads.find(r => r.id === 'r10')
    // a small nudge to the middle is fine
    const i = Math.floor(r10.pts.length / 2), p = r10.pts[i]
    expect(checkPlan(MAIN, movePoint(base, 'r10', i, [p[0] + 2, p[1] + 2]).plan, { isLand }).error).toBeNull()
    // dragging the whole road far away pulls it off the roads it meets
    let plan = base
    for (let k = 0; k < r10.pts.length; k++) plan = movePoint(plan, 'r10', k, [r10.pts[k][0] + 160, r10.pts[k][1] + 220]).plan
    const res = checkPlan(MAIN, plan)
    expect([...baseMeets(MAIN)].some(k => k.split('|').includes('r10'))).toBe(true)
    expect(res.ok).toBe(false)
    expect(res.error).toContain('måste mötas')
  })

  test('changing a road\'s kind', () => {
    const { plan } = setKind(basePlan(MAIN), 'r3', 'e18', kept)
    const res = checkPlan(MAIN, plan, { isLand })
    expect(res.error).toBeNull()
    expect(res.net.roads.find(r => r.id === 'r3')).toMatchObject({ kind: 'e18', w: 11 })
    expect(() => setKind(basePlan(MAIN), 'r1', 'e18', kept)).toThrow(RoadError)
  })
})

describe('tearing down', () => {
  test('cutting a stretch out of a road leaves two roads', () => {
    const base = basePlan(MAIN), r7 = base.roads.find(r => r.id === 'r7'), n = r7.pts.length
    const i0 = Math.floor(n / 3), i1 = Math.floor(n / 3) + 3
    const { plan, id } = cutRoad(base, 'r7', i0, i1, kept)
    expect(plan.roads.find(r => r.id === 'r7').pts).toEqual(r7.pts.slice(0, i0 + 1))
    expect(plan.roads.find(r => r.id === id).pts).toEqual(r7.pts.slice(i1))
    const res = checkPlan(MAIN, plan, { isLand })
    expect(res.error).toBeNull()
    expect(graphRoad(res.net, 'r7')).toBeTruthy()
    expect(graphRoad(res.net, id)).toBeTruthy()
    // and the board builds
    setRoadPlans({ main: plan })
    const L = buildLand(MAIN)
    const gap = r7.pts[i0 + 1]
    expect(L.roadD(...gap)).toBeGreaterThan(L0.roadD(...gap) + 1)
  })

  test('cutting at an end takes the stretch off that end only', () => {
    const base = basePlan(MAIN), r7 = base.roads.find(r => r.id === 'r7')
    const { plan, id } = cutRoad(base, 'r7', 0, 2, kept)
    expect(id).toBe('r7')
    expect(plan.roads.find(r => r.id === 'r7').pts).toEqual(r7.pts.slice(2))
  })

  test('a road can be torn down, and what named it goes with it', () => {
    const { plan } = removeRoad(basePlan(MAIN), 'r3', kept)
    expect(plan.roads.some(r => r.id === 'r3')).toBe(false)
    const M = applyPlan(MAIN, plan)
    expect(M.lights.some(pair => pair.includes('r3'))).toBe(false)
    expect(M.lights.length).toBe(MAIN.lights.length - 1)
    const res = checkPlan(MAIN, plan, { isLand })
    expect(res.error).toBeNull()
    expect(graphRoad(res.net, 'r3')).toBeUndefined()
    setRoadPlans({ main: plan })
    expect(() => buildLand(MAIN)).not.toThrow()
  })

  test('the roads the vehicles need can\'t be torn down', () => {
    for (const id of ['e18', 'r0', 'r1', 'r2', 'r12']) {
      expect(() => removeRoad(basePlan(MAIN), id, kept)).toThrow(RoadError)
      expect(() => cutRoad(basePlan(MAIN), id, 0, 1, kept)).toThrow(RoadError)
    }
    // nor taken out of a plan behind the editor's back
    const plan = { roads: basePlan(MAIN).roads.filter(r => r.id !== 'r2') }
    expect(quickCheck(MAIN, plan)).toContain('r2')
  })

  test('taking away the last but one point of a road tears it down', () => {
    const { plan, id } = addRoad(basePlan(MAIN), 'road', [[100, 100], [130, 100]])
    expect(removePoint(plan, id, 0, kept).plan.roads.some(r => r.id === id)).toBe(false)
  })
})

describe('what can\'t be built', () => {
  const base = () => basePlan(MAIN)
  test('a road out into the water', () => {
    // from the shore straight out to sea: find a road point near water
    let from = null
    for (const r of L0.net.roads) for (const q of r.line) {
      if (from) break
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (L0.sdf(q[0] + dx * 60, q[1] + dz * 60) < -10) { from = [[q[0], q[1]], [q[0] + dx * 60, q[1] + dz * 60]]; break }
    }
    expect(from).toBeTruthy()
    const { plan } = addRoad(base(), 'road', from)
    expect(quickCheck(MAIN, plan, { isLand })).toContain('vattnet')
  })
  test('a road far off the board', () => {
    expect(quickCheck(MAIN, addRoad(base(), 'road', [[100, 100], [-400, 100]]).plan)).toContain('utanför')
  })
  test('a road too short, or points on top of each other', () => {
    expect(quickCheck(MAIN, addRoad(base(), 'road', [[100, 100], [104, 100]]).plan)).toContain('kort')
    expect(quickCheck(MAIN, addRoad(base(), 'road', [[100, 100], [100.5, 100], [140, 100]]).plan)).toContain('nära')
  })
  test('a road with one point, or an unknown kind', () => {
    expect(() => addRoad(base(), 'road', [[100, 100]])).toThrow(RoadError)
    expect(() => addRoad(base(), 'tunnel', [[100, 100], [140, 100]])).toThrow(RoadError)
  })
})

describe('saving', () => {
  test('a plan survives JSON, and junk doesn\'t', () => {
    const { plan } = addRoad(basePlan(MAIN), 'ramp', [[100, 100], [140, 100]])
    const back = readPlan(JSON.parse(JSON.stringify(plan)))
    expect(samePlan(back, plan)).toBe(true)
    expect(readPlan(null)).toBeNull()
    expect(readPlan({ roads: [{ id: 'x', kind: 'road', pts: [[1, 2]] }] })).toBeNull()
    expect(readPlan({ roads: [{ id: 'x', kind: 'nope', pts: [[1, 2], [3, 4]] }] })).toBeNull()
  })
  test('new roads get ids of their own', () => {
    let { plan, id } = addRoad(basePlan(MAIN), 'road', [[100, 100], [140, 100]])
    const second = addRoad(plan, 'road', [[100, 140], [140, 140]]).id
    expect(id).toBe('n1')
    expect(second).toBe('n2')
  })
  test('the nearest road to a point', () => {
    const plan = basePlan(MAIN), { p } = sideOf(L0, 'r3')
    expect(nearestRoad(plan, ...p, 10)?.id).toBe('r3')
  })
})
