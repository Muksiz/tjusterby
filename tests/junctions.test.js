// The map's junctions stand on the ground (issue #236): a stream by a junction is crossed on a culvert, not on a
// bridge that would lift the junction with it.
import { describe, expect, test, afterAll } from 'bun:test'
import { heightsOf } from '../src/world/roadgraph.js'
import { dist, lenOf, nearestOn } from '../scripts/worldmap/geom.js'
import { mainMap, restoreMap } from '../scripts/lib/mainmap.js'

afterAll(restoreMap)

// a way's height s units along it
function heightAt(pts, s) {
  for (let i = 1, acc = 0; i < pts.length; i++) {
    const l = dist(pts[i - 1], pts[i])
    if (acc + l >= s) return pts[i - 1][2] + (pts[i][2] - pts[i - 1][2]) * (l ? (s - acc) / l : 0)
    acc += l
  }
  return pts.at(-1)[2]
}
// the grade of the way's first `reach` units from the junction: how much it rises or falls, over how far
function gradeOf(pts, reach = 12) {
  const d = Math.min(reach, lenOf(pts))
  return d > 0 ? Math.abs(heightAt(pts, d) - pts[0][2]) / d : 0
}

// the segments at node id, each with its points from there
const waysAt = (N, id) => Object.values(N.segs).flatMap(s => s.a === id ? [{ s, pts: s.pts }] : s.b === id ? [{ s, pts: s.pts.slice().reverse() }] : [])
// every junction of three or more ways, roundabouts left out, with how high it stands over the ground
const junctions = (N, natural) => Object.values(N.nodes)
  .filter(n => n.kind !== 'ring' && n.kind !== 'merge' && waysAt(N, n.id).length >= 3)
  .map(n => ({ ...n, over: n.y - natural(n.x, n.z), streets: [...new Set(waysAt(N, n.id).map(w => w.s.street))].sort().join('×') }))

// a straight road over flat ground, across water from x = 20 to 20 + width
const line = Array.from({ length: 41 }, (_, i) => [i * 1.5, 0])
const over = (width, opts) => heightsOf(line, { ground: () => 0, water: x => x >= 20 && x <= 20 + width, waterY: () => 0, ...opts }, null, null)
const nearEnd = y => y[10] // x = 15, 5 units short of the water

describe('water under a road', () => {
  test('a stream is crossed low: the road beside it stays on the ground', () => {
    const y = over(3, { culvert: 6 })
    expect(Math.max(...y)).toBeLessThan(1)
    expect(Math.max(...y)).toBeGreaterThan(0)
  })
  test('a river still gets its bridge', () => {
    expect(Math.max(...over(20, { culvert: 6 }))).toBeGreaterThan(3)
  })
  test('without culverts (the player\'s roads) a stream gets a bridge as before', () => {
    expect(nearEnd(over(3, {}))).toBeGreaterThan(2)
  })
})

describe('the main map', () => {
  // the junctions still lifted by a road bridge beside them, by where they are (at Neste and Tjusterby: where the ramps
  // meet the crossing road, out on its embankment or its bridge)
  const BY_BRIDGE = [[-131, 1471], [1125, 597], [1121, 643], [506, 1224], [500, 1176], [500, 1163], [1648, 100], [1622, 58]]
  const { N, natural } = mainMap()
  const known = j => BY_BRIDGE.some(([x, z]) => Math.hypot(j.x - x, j.z - z) < 5)

  // (up to 1 in 7: a road climbing on to its bridge does so at that)
  test('a junction by a road bridge has gentle ways in (its ramps off the motorway have too little length)', () => {
    const lifted = junctions(N, natural).filter(known)
    expect(lifted.length).toBe(BY_BRIDGE.length)
    const steep = lifted.flatMap(j => waysAt(N, j.id).filter(w => w.s.type !== 'ramp' && gradeOf(w.pts) > .145).map(w => `${j.streets}: ${w.s.street} ${Math.round(gradeOf(w.pts) * 100)} %`))
    expect(steep).toEqual([])
  })

  test('Kullo gårds väg leaves Golfvägen clear of the motorway beside it (nudge.js)', () => {
    const motorway = Object.values(N.segs).filter(s => s.type === 'motorvag')
    const near = Object.values(N.segs).filter(s => ['Golfvägen', 'Kullo gårds väg'].includes(s.street))
      .flatMap(s => s.pts).filter(p => Math.hypot(p[0] - 630, p[1] - 1136) < 40)
    expect(near.length).toBeGreaterThan(20)
    // (half the motorway's width and half the road's: 8 units)
    for (const p of near) expect(Math.min(...motorway.map(s => nearestOn(s.pts, p).d))).toBeGreaterThan(8)
  })

  test('no junction stands high over the ground, but those by a road bridge', () => {
    const high = junctions(N, natural).filter(j => j.over > 1.6 && !known(j))
    expect(high.map(j => `${j.streets} ${j.over.toFixed(1)}`)).toEqual([])
  })
})
