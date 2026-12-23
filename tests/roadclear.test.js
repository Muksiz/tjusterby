// Roads and junctions kept clear of the motorway beside them (src/world/roadclear.js): on a made-up network, and K105
// on the main map (Helsingforsvägen, which ran on the E18's asphalt, and the junction it leaves the E18's side at).
import './canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { laneList } from '../src/world/lanes.js'
import { clearOfMotorway, GAP, JUNCTION_GAP, reroute, strandedLanes } from '../src/world/roadclear.js'
import { nearestOn, TYPES } from '../src/world/roadgraph.js'
import { mainMap, mainTown } from './mainmap.js'
import { HOUSE_CLEAR, offMovedRoads, strandedHouse } from '../src/world/townplan.js'

const line = (x0, z0, x1, z1, y, n = 41) => Array.from({ length: n }, (_, i) => [x0 + (x1 - x0) * i / (n - 1), z0 + (z1 - z0) * i / (n - 1), y])
const node = (id, x, z, y = 0) => ({ id, x, z, y, kind: 'plain' })
const half = t => TYPES[t].w / 2

describe('made-up network', () => {
  const net = () => ({
    nodes: { m0: node('m0', -200, 0), m1: node('m1', 200, 0), a: node('a', -100, 40), b: node('b', 100, 40), c: node('c', 0, -100, 8), d: node('d', 0, 100, 8) },
    segs: {
      e: { id: 'e', type: 'motorvag', a: 'm0', b: 'm1', pts: line(-200, 0, 200, 0, 0, 81) },
      // alongside, 12 from the motorway's centre for 80 units (its asphalt nearly on the motorway's), its ends well off
      r: { id: 'r', type: 'vag', a: 'a', b: 'b', pts: [...line(-100, 40, -40, 12, 0, 21), ...line(-40, 12, 40, 12, 0).slice(1), ...line(40, 12, 100, 40, 0, 21).slice(1)] },
      // across it on a bridge
      x: { id: 'x', type: 'vag', a: 'c', b: 'd', pts: line(0, -100, 0, 100, 8) },
    },
  })
  test('a road alongside at its level is pushed out until the asphalts are GAP apart', () => {
    const N = net(), moved = clearOfMotorway(N)
    expect(moved).toContain('r')
    const need = half('motorvag') + half('vag') + GAP
    const mid = N.segs.r.pts[40]
    expect(nearestOn(N.segs.e.pts, mid).d).toBeGreaterThan(need - .01)
    // (out, away from it, not across)
    expect(mid[1]).toBeGreaterThan(12)
  })
  test('its ends (junctions far enough off) stay, a bridge across is left alone', () => {
    const N = net(), x = N.segs.x.pts.map(p => [...p])
    clearOfMotorway(N)
    expect(N.segs.r.pts[0]).toEqual([-100, 40, 0])
    expect(N.segs.r.pts.at(-1)).toEqual([100, 40, 0])
    expect(N.nodes.a.from).toBeUndefined()
    expect(N.segs.x.pts).toEqual(x)
    expect(N.nodes.c.from).toBeUndefined()
  })
  test('a junction too near it at its level is moved out, its roads along, and keeps where it was', () => {
    const N = net()
    N.nodes.j = node('j', 0, 14)
    N.nodes.k = node('k', 0, 120)
    N.segs.s = { id: 's', type: 'vag', a: 'j', b: 'k', pts: line(0, 14, 0, 120, 0) }
    const moved = clearOfMotorway(N)
    expect(moved).toContain('j')
    expect(N.nodes.j.from).toEqual([0, 14])
    expect(N.nodes.j.z).toBeCloseTo(half('motorvag') + half('vag') + JUNCTION_GAP, 5)
    expect(N.segs.s.pts[0].slice(0, 2)).toEqual([N.nodes.j.x, N.nodes.j.z])
    expect(N.segs.s.pts.at(-1)).toEqual([0, 120, 0])
  })
})

describe('a road straightened', () => {
  // a road from a junction at (0, 0) that loops out to z = -30 and back before it goes on east along z = 0
  const net = () => {
    const pts = []
    for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2; pts.push([15 - 15 * Math.cos(a), -15 * Math.sin(a) * 2, 4 - 2 * i / 40]) }
    for (let x = 31.5; x <= 90; x += 1.5) pts.push([x, 0, 2])
    return { nodes: { j: node('j', 0, 0, 4), k: node('k', 90, 0, 2) }, segs: { s: { id: 's', type: 'grus', street: 'Slingan', a: 'j', b: 'k', pts } } }
  }
  const R = [{ at: [0, 0], street: 'Slingan', to: [45, 0], out: 10, in: 10 }]
  test('the loop is gone: the road runs from the junction to where it rejoins without going round', () => {
    const N = net(), { gone, made } = reroute(N, R), P = N.segs.s.pts
    expect(gone.length).toBeGreaterThan(30)
    expect(made.length).toBeGreaterThan(10)
    expect(P[0].map(v => v + 0)).toEqual([0, 0, 4])
    expect(P.at(-1)).toEqual([90, 0, 2])
    // (no point off the straight way, and each one further east than the one before)
    for (const p of P) expect(Math.abs(p[1])).toBeLessThan(1e-6 + 6)
    for (let i = 1; i < P.length; i++) expect(P[i][0]).toBeGreaterThan(P[i - 1][0])
    // (down to the far end's height by halfway)
    const mid = P.find(p => p[0] > 22.5)
    expect(mid[2]).toBeCloseTo(2, 5)
  })
  test('the lane and house that stood by the loop are left out, the rest stay', () => {
    const N = net(), r = reroute(N, R)
    const byLoop = { pts: [[15, -36], [15, -31]] }, byRoad = { pts: [[60, 5], [60, 1]] }
    expect(strandedLanes([byLoop, byRoad], r)).toEqual([byLoop])
    expect(strandedHouse({ x: 15, z: -40, w: 6, d: 5 }, [byLoop])).toBe(true)
    expect(strandedHouse({ x: 60, z: 10, w: 6, d: 5 }, [byLoop])).toBe(false)
  })
  test('a reroute whose road is not there changes nothing', () => {
    const N = net(), before = JSON.stringify(N)
    expect(reroute(N, [{ ...R[0], street: 'Annan' }])).toEqual({ gone: [], made: [] })
    expect(JSON.stringify(N)).toBe(before)
  })
})

describe('houses by a moved road', () => {
  // a road along z = 0, 7 wide: roadD how far off its edge
  const roadD = (x, z) => Math.max(0, Math.abs(z) - 3.5)
  const house = (x, z) => ({ kind: 'house', x, z, w: 8, d: 6, a: 0 })
  test('one the road now runs over steps off it, the way the road falls away', () => {
    const [o] = offMovedRoads([house(0, 4)], roadD, [[10, 0]])
    expect(o.x).toBeCloseTo(0, 5)
    expect(o.z).toBeGreaterThanOrEqual(3.5 + 3 + HOUSE_CLEAR - 1e-9)
    expect(o.z).toBeLessThan(3.5 + 3 + HOUSE_CLEAR + .6)
  })
  test('one far from any moved road, or clear of the road, stays as it was', () => {
    const far = house(0, 4), clear = house(0, 12)
    expect(offMovedRoads([far], roadD, [[100, 0]])[0]).toBe(far)
    expect(offMovedRoads([clear], roadD, [[0, 0]])[0]).toBe(clear)
    expect(offMovedRoads([far], roadD, [])[0]).toBe(far)
  })
})

describe('main map: K100', () => {
  const M = mainMap(), { N } = M
  test("Karleby gårds väg runs from K100 under the E18 without its loop", () => {
    const s = Object.values(N.segs).find(sg => sg.street === 'Karleby gårds väg' && (N.nodes[sg.a].x > 900 || N.nodes[sg.b].x > 900))
    const P = N.nodes[s.b].x > 900 ? [...s.pts].reverse() : s.pts
    // (from K100 it goes on away from it, never back: the import's loop came back past where it started)
    let far = 0
    for (const p of P.slice(0, 40)) { const d = Math.hypot(p[0] - P[0][0], p[1] - P[0][1]); expect(d).toBeGreaterThan(far - .5); far = Math.max(far, d) }
    // (and none of it goes north-east of the bridge where the loop was)
    expect(P.some(p => Math.hypot(p[0] - 943, p[1] - 784) < 6)).toBe(false)
  })
  test('the house the loop went past, and its drive, are gone', () => {
    // (the drive is off the map itself, scripts/redrive.js: none left for strandedLanes to find)
    expect(M.stranded).toEqual([])
    const lanes = laneList(JSON.parse(readFileSync('public/map/main/lanes.json', 'utf8')))
    expect(lanes.some(l => l.pts.some(p => Math.hypot(p[0] - 933, p[1] - 772) < 3))).toBe(false)
    const houses = mainTown(M).houses
    expect(houses.some(o => Math.hypot(o.x - 932.1, o.z - 769.6) < 1)).toBe(false)
    expect(houses.some(o => Math.hypot(o.x - 938.1, o.z - 813.7) < 1)).toBe(true)
  })
})

describe('main map: K105', () => {
  const M = mainMap(), { N } = M
  const k105 = Object.values(N.nodes).find(nd => nd.from && Math.hypot(nd.from[0] - 972, nd.from[1] - 727) < 3)
  const E = Object.values(N.segs).filter(s => s.type === 'motorvag')
  test('the junction is moved clear of the E18', () => {
    expect(k105).toBeDefined()
    const d = Math.min(...E.map(m => nearestOn(m.pts, [k105.x, k105.z]).d))
    expect(d).toBeGreaterThan(half('motorvag') + half('vag') + JUNCTION_GAP - .01)
  })
  test("Helsingforsvägen out of it runs clear of the E18's asphalt until it dips under it", () => {
    const s = Object.values(N.segs).find(s => s.type !== 'motorvag' && (s.a === k105.id || s.b === k105.id) && s.cls === 'secondary' && s.pts.some(p => p[0] > 1050))
    const need = half('motorvag') + half('vag') + GAP
    let checked = 0
    for (const p of s.pts) {
      for (const m of E) {
        const o = nearestOn(m.pts, p), a = m.pts[o.i], b = m.pts[o.i + 1] ?? a, y = a[2] + (b[2] - a[2]) * o.u
        // (where it is under the bridge's deck it may be as near as it likes)
        if (Math.abs(p[2] - y) > 3) continue
        checked++
        expect(o.d).toBeGreaterThan(need - .5)
      }
    }
    expect(checked).toBeGreaterThan(5)
  })
  test('the barn beside it is stepped off its roads', () => {
    const barn = mainTown(M).houses.find(o => o.kind === 'barn' && Math.hypot(o.x - 944.2, o.z - 726.4) < 25)
    expect(barn).toBeDefined()
    const c = Math.cos(barn.a), sn = Math.sin(barn.a)
    for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) {
      const du = u * barn.w / 2, dv = v * barn.d / 2
      expect(M.L.roadD(barn.x + du * c + dv * sn, barn.z - du * sn + dv * c)).toBeGreaterThan(HOUSE_CLEAR - 1e-6)
    }
  })
  test('it has no traffic lights', () => {
    const G = M.L.net.graph
    const lit = M.L.map.lights.map(([a, b]) => G.nodes.find(n => !n.ring && n.m.some(m => m.id === a) && n.m.some(m => m.id === b)))
    expect(lit.some(n => n.nid === k105.id)).toBe(false)
  })
})
