// The motorway's ramps on the main map (scripts/worldmap/net.js placeRamps, roadgraph.js planRoad): each one joined to a
// street well out from the E18 (not at a bridge's end beside it, nor nowhere), clear of the other roads along its way,
// and Kungsporten with a way onto the E18 towards Helsingfors, the site moved back from the motorway to make room.
import { test, expect, describe, afterAll } from 'bun:test'
import { TYPES, cloneNet, planRoad, snapAt, applyAction, lenOf, nearestOn } from '../src/world/roadgraph.js'
import { roadEnv } from '../src/world/roadtool.js'
import { mainMap, restoreMap } from '../scripts/lib/mainmap.js'

afterAll(restoreMap)
const M = mainMap(), N = M.L.net.N
const segs = Object.values(N.segs), e18 = segs.filter(s => TYPES[s.type].kind === 'e18'), ramps = segs.filter(s => s.type === 'ramp')
const fromE18 = p => Math.min(...e18.map(s => nearestOn(s.pts, p).d))
const joined = n => segs.filter(s => s.type === 'ramp' && (s.a === n.id || s.b === n.id)).length === 3
// each ramp: its merge node beside the motorway, its far node, its points from the motorway out
const ends = s => {
  const a = N.nodes[s.a], b = N.nodes[s.b]
  // (a ramp joined by another is two pieces there, and the one that joins it has no lane of its own)
  if (a.kind !== 'merge' && b.kind !== 'merge') return joined(b) ? { m: b, f: a, pts: [...s.pts].reverse() } : { m: a, f: b, pts: s.pts }
  return a.kind === 'merge' ? { m: a, f: b, pts: s.pts } : { m: b, f: a, pts: [...s.pts].reverse() }
}

describe('the motorway\'s ramps', () => {
  test('every ramp leaves the motorway and ends on a street, well out from the E18', () => {
    expect(ramps.length).toBeGreaterThanOrEqual(17)
    for (const s of ramps) {
      const { m, f } = ends(s)
      expect(m.kind === 'merge' || joined(m)).toBe(true)
      if (joined(f)) continue
      const at = segs.filter(o => o !== s && (o.a === f.id || o.b === f.id))
      // (joined to a street there: no ramp ending in the open)
      expect(at.some(o => TYPES[o.type].kind === 'road')).toBe(true)
      // (not at a bridge's end beside the motorway; two drawn by hand onto Karijärvivägen are the nearest)
      expect(fromE18([f.x, f.z])).toBeGreaterThanOrEqual(7.4)
    }
  })
  test('a ramp\'s way from its merge lane to its street keeps off the other roads, or goes over with room for a truck', () => {
    for (const s of ramps) {
      const { f, pts } = ends(s), lane = pts.filter(p => p[3]).length
      const others = segs.filter(o => o !== s && TYPES[o.type].kind !== 'e18' && ![s.a, s.b].some(id => (o.a === id || o.b === id) && joined(N.nodes[id])))
      for (const p of pts.slice(lane)) {
        if (Math.hypot(p[0] - f.x, p[1] - f.z) < TYPES.ramp.w + 8) continue
        for (const o of others) {
          if (nearestOn(o.pts, p).d > (TYPES.ramp.w + TYPES[o.type].w) / 2) continue
          // (beside or across it only as a bridge over it: the Drägsby ramp, over Helsingforsvägen)
          const under = o.pts.reduce((b, q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(b[0] - p[0], b[1] - p[1]) ? q : b)
          // (or, as Kungsporten's loop, under it)
          expect(Math.abs(p[2] - under[2])).toBeGreaterThan(5)
        }
      }
    }
  })
  test('Kungsporten has a ramp onto the E18 towards Helsingfors, and stands back from the motorway', () => {
    const [kx, kz] = M.places.sites.kungsporten
    expect(fromE18([kx, kz])).toBeGreaterThan(50)
    const west = ramps.filter(s => {
      const { f, pts } = ends(s), lane = pts.filter(p => p[3])
      if (!lane.length) return false
      // (an entrance: driven from its street onto the lane and on along the motorway, past the lane's tip)
      const travel = s.dir === -1 ? lane[0][0] - lane[lane.length - 1][0] : lane[lane.length - 1][0] - lane[0][0]
      return s.dir === -1 && travel < 0 && Math.hypot(f.x - kx, f.z - kz) < 100
    })
    expect(west.length).toBe(1)
  })
})

describe('building a ramp', () => {
  // a long stretch of the motorway with open ground beside it
  const env = { ...roadEnv(M.L), blocked: null, rail: null }
  const e = e18.find(s => lenOf(s.pts) > 300), P = e.pts, i = Math.floor(P.length * .3)
  const p = P[i], q = P[i + 2], dd = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / dd, (q[1] - p[1]) / dd], n = [-d[1], d[0]]
  const at = (u, v) => [p[0] + d[0] * u + n[0] * v, p[1] + d[1] * u + n[1] * v]
  test('a ramp can\'t run along another road beside the motorway (their asphalt would overlap)', () => {
    for (const [off, ok] of [[13, false], [22, true]]) {
      const G = cloneNet(N)
      // a country road beside the motorway, beyond where the ramp's merge lane ends
      applyAction(G, { op: 'build', type: 'vag', a: at(90, off), b: at(150, off) }, env)
      const plan = planRoad(G, 'ramp', snapAt(G, [p[0], p[1]]), snapAt(G, at(175, 8)), null, env)
      if (ok) expect(plan.error).toBeNull()
      else expect(plan.error).toBe('En annan väg är i vägen.')
    }
  })
})
