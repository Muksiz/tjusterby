// The roads to Östbanan's stations (src/world/stationroads.js), laid from a straight street where each one starts
import { expect, test } from 'bun:test'
import { PLATFORM, railway, STATIONS, stationGate } from '../src/world/railway.js'
import { layStationRoads, STATION_ROADS } from '../src/world/stationroads.js'
import { nodeShape } from '../src/world/roadgeom.js'
import { ROAD_UP } from '../src/world/land.js'
import { setBoard } from '../src/world/geo.js'

setBoard({ x0: 0, z0: -400, x1: 3100, z1: 1200 })
const ground = (x, z) => 3 + Math.sin(x / 60) + .6 * Math.sin(z / 45), { stations, line } = railway({ ground })
const N = { seq: { n: 90, s: 90, v: 0 }, nodes: {}, segs: {} }
for (const { key, from: [x, z], via: [v] } of STATION_ROADS) {
  // (square to the way the road leaves it)
  const l = Math.hypot(v[0] - x, v[1] - z), d = [-(v[1] - z) / l * 60, (v[0] - x) / l * 60], P = [-1, 0, 1].map(k => [x + d[0] * k, z + d[1] * k, ground(x + d[0] * k, z + d[1] * k) + ROAD_UP])
  P.forEach((p, i) => { if (i !== 1) N.nodes[key + i] = { id: key + i, x: p[0], z: p[1], y: p[2], kind: 'plain' } })
  N.segs[key] = { id: key, a: key + 0, b: key + 2, type: 'vag', name: key, pts: P }
}
const laid = layStationRoads(N, stations, { ground, water: () => false, waterY: () => 0 })

test('each station\'s road runs in at its car park\'s way in, level with it, and is no hill', () => {
  expect(laid.map(r => r.key)).toEqual(STATION_ROADS.map(r => r.key))
  for (const { key, segs } of laid) {
    const q = stations.find(q => q.id === key), P = segs.flatMap(id => N.segs[id].pts), end = P.at(-1), gate = q.frame(...stationGate(STATIONS[key]))
    expect(Math.hypot(end[0] - gate[0], end[1] - gate[1])).toBeLessThan(1)
    expect(end[2]).toBeCloseTo(q.ground + ROAD_UP, 2)
    P.slice(1).forEach((p, i) => { const l = Math.hypot(p[0] - P[i][0], p[1] - P[i][1]); if (l > .5) expect((p[2] - P[i][2]) / l).toBeLessThan(.13) })
  }
})

test('the line is straight along the platforms, so no rail runs into one', () => {
  for (const q of stations) {
    const c = line[q.i], [rx, rz] = [q.frame(0, 1), q.frame(0, 0)].reduce((a, b) => [a[0] - b[0], a[1] - b[1]])
    for (const p of line) if (Math.hypot(p[0] - c[0], p[1] - c[1]) < PLATFORM - 1) expect(Math.abs((p[0] - c[0]) * rx + (p[1] - c[1]) * rz)).toBeLessThan(.02)
  }
})

test('until a station stands the street its road leaves runs past with no junction', () => {
  for (const { segs } of laid) {
    const nid = N.segs[segs[0]].a, whole = nodeShape(N, nid).gaps.length
    for (const id of segs) N.segs[id].off = true
    expect(whole).toBeGreaterThan(0); expect(nodeShape(N, nid).gaps).toEqual([])
    for (const id of segs) delete N.segs[id].off
    expect(nodeShape(N, nid).gaps.length).toBe(whole)
  }
})
