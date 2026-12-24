// The traffic islands in the wide junctions (src/world/islands.js) and the junctions' asphalt as it is cut into triangles
// (roadgeom.js) and kept clear of what grows (onasphalt.js). Run with `bun test`.
import '../scripts/lib/canvas-stub.js'
import { describe, test, expect } from 'bun:test'
import { mainBoard } from '../scripts/lib/mainmap.js'
import { ISLANDS, islandsOf, kerbOf, halfAt, laneBy } from '../src/world/islands.js'
import { fillTriangles, nodeTriangles, fillY } from '../src/world/roadgeom.js'
import { fillsOf } from '../src/world/onasphalt.js'
import { traffic } from '../src/world/traffic.js'
import { rng } from '../src/world/geo.js'

const B = mainBoard(), L = B.L, G = L.net.graph
const ISLES = Object.values(G.roads).flatMap(r => (r.isles ?? []).map(isle => ({ isle, road: r, K: kerbOf(isle) })))
const nearest = (K, x, z) => Math.min(...K.map(p => Math.hypot(p[0] - x, p[1] - z)))

describe('traffic islands', () => {
  test('each in the list stands on its road', () => {
    expect(ISLES.length).toBe(ISLANDS.main.length)
  })
  test('the cars clear their kerbs, whichever way they go', () => {
    const T = traffic(L.net, new Set(), L.map.parks ?? []), rand = rng(5), seen = ISLES.map(() => 0)
    for (const n of G.nodes.filter(n => ISLES.some(i => i.isle.nid === n.nid))) for (const m of n.m) for (const d of [1, -1]) for (let k = 0; k < 8; k++) {
      const P = T.from(m.id, m.s - d * 40, d, rand)
      if (!P) continue
      for (let i = 1; i < P.n && P.s[i] < 120; i++) ISLES.forEach(({ K }, q) => {
        if (Math.hypot(P.x[i] - K[0][0], P.z[i] - K[0][1]) > 25) return
        seen[q]++
        // (a car is 2 wide)
        for (const f of [0, .5]) expect(nearest(K, P.x[i] + (P.x[i - 1] - P.x[i]) * f, P.z[i] + (P.z[i - 1] - P.z[i]) * f)).toBeGreaterThan(1.3)
      })
    }
    expect(Math.min(...seen)).toBeGreaterThan(0)
  })
  test('the trucks and buses on their routes clear them, their rear wheels too', () => {
    const paths = new Map(), done = new Set()
    const walk = (o, name) => {
      if (!o || typeof o !== 'object' || done.has(o)) return
      done.add(o)
      if (o.len && o.side) paths.set(o, name)
      else for (const [k, v] of Object.entries(o)) walk(v, name + '.' + k)
    }
    walk(B.infra.routes, '')
    const o = [0, 0, 0], WB = 4
    let met = 0
    for (const [P, name] of paths) for (const dir of /Hem|buss|lastbil|naste/.test(name) ? [1] : [1, -1]) {
      let rear = null
      for (let k = 0; k * .5 <= P.len; k++) {
        const s = dir > 0 ? k * .5 : P.len - k * .5
        P.side(s, (P.laneAt?.(s) ?? 1.3) * dir, o)
        const near = ISLES.filter(({ K }) => Math.hypot(K[0][0] - o[0], K[0][1] - o[2]) < 40)
        if (!near.length) { rear = null; continue }
        const f = [o[0], o[2]]
        rear ??= f
        const d = Math.hypot(f[0] - rear[0], f[1] - rear[1])
        if (d > WB) rear = [f[0] + (rear[0] - f[0]) * WB / d, f[1] + (rear[1] - f[1]) * WB / d]
        for (const { K } of near) { met++; for (const p of [f, rear]) expect(nearest(K, ...p)).toBeGreaterThan(1.2) }
      }
    }
    expect(met).toBeGreaterThan(0)
  })
  test('a lane swings out beside one and is its own again past it, without a jump', () => {
    const { isle } = ISLES[0], len = 40
    const flat = { ...isle, P: [[0, 0, 0], [len, 0, 0]] }
    let was = 1.85
    for (let u = 0; u <= len; u += .5) {
      const lane = laneBy([flat], 1.85, u, 0)
      expect(lane).toBeGreaterThanOrEqual(halfAt(flat, u) + 1.5)
      expect(Math.abs(lane - was)).toBeLessThan(.2)
      was = lane
    }
    expect(laneBy([flat], 1.85, 0, 0)).toBe(1.85)
    expect(laneBy([flat], 1.85, len, 0)).toBe(1.85)
  })
  test('one whose junction or road is gone is left out', () => {
    const N = structuredClone(L.net.N), { seg, nid } = ISLES[0].isle, n = islandsOf(N).length
    delete N.segs[seg]
    expect(islandsOf(N).some(i => i.seg === seg)).toBe(false)
    N.nodes[nid].kind = 'ring'
    expect(islandsOf(N).some(i => i.nid === nid)).toBe(false)
    expect(islandsOf(N).length).toBeLessThan(n)
    expect(islandsOf({ ...N, board: 'lovisa' })).toEqual([])
  })
})

describe('a junction\'s asphalt', () => {
  const area = T => T.reduce((t, [a, b, c]) => t + Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2, 0)
  test('a plain one is a fan from its middle', () => {
    const pts = [[0, 0, 1], [4, 0, 1], [4, 4, 1], [0, 4, 1]], T = fillTriangles({ c: [2, 2, 1], pts })
    expect(T.length).toBe(4)
    expect(area(T)).toBeCloseTo(16, 5)
  })
  test('one its middle does not see all of stays inside its outline', () => {
    // (an L: a fan from the middle of its foot covered the ground in its corner)
    const pts = [[0, 0, 0], [10, 0, 0], [10, 2, 0], [2, 2, 0], [2, 10, 0], [0, 10, 0]], f = { c: [8, 1, 0], pts }, T = fillTriangles(f)
    expect(area(T)).toBeCloseTo(36, 5)
    expect(fillY({ fills: [f] }, 4, 4)).toBe(null)
    expect(fillY({ fills: [f] }, 1, 9)).toBeCloseTo(0, 5)
  })
  test('is known to what grows by the roads, a wide mouth\'s middle too', () => {
    const fills = fillsOf(L)
    for (const { isle } of ISLES) {
      const [a, b, c] = nodeTriangles(L.net.shapes[isle.nid])[0]
      expect(fills.at((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3)).toBe(true)
    }
    expect(fills.at(2700, 560)).toBe(false)
  })
})
