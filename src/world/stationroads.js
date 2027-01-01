// The roads to Östbanan's stations (railway.js): each from a street to its car park's way in. They are on the network, and the ground is
// shaped to them, from the start, but hidden and closed to traffic until their station stands (index.js showRoad, as Biltema's). No DOM, no three.js
import { buildRoad, nearestOn, TYPES } from './roadgraph.js'
import { STATIONS, stationGate } from './railway.js'
import { ROAD_UP } from './land.js'

// key: the station's (STATIONS); from: a point on the street it leaves, or at whose end it goes on; via: the points on its way
export const STATION_ROADS = [
  { key: 'station', name: 'Tjusterby stationsväg', type: 'grus', from: [864.3, 603.8], via: [[871, 613], [869, 622], [859, 626.5], [846, 626.5], [834, 630], [826.5, 640], [824, 653]] },
  { key: 'krepSt', name: 'Kreppelby stationsväg', type: 'vag', from: [2782.1, 90.1], via: [[2790, 80], [2801, 74.5], [2818, 73.6]] },
]
const STEEP = .12 // no steeper than this down to its car park

// Lay them on N; stations: railway()'s. Returns [{ key, name, segs }] for the ones laid
export function layStationRoads(N, stations, env = {}) {
  const out = []
  for (const r of STATION_ROADS) {
    const q = stations.find(q => q.id === r.key), g = stationGate(STATIONS[r.key]), E = q.frame(g.at[0] - g.out[0] * .6, g.at[1] - g.out[1] * .6)
    let a = null, d = 4
    for (const n of Object.values(N.nodes)) { const e = Math.hypot(n.x - r.from[0], n.z - r.from[1]); if (e < d) { d = e; a = { node: n.id, at: [n.x, n.z] } } }
    if (!a) for (const s of Object.values(N.segs)) { if (TYPES[s.type]?.kind !== 'road') continue; const n = nearestOn(s.pts, r.from); if (n.d < d) { d = n.d; a = { seg: s.id, at: n.q } } }
    // (no such street on this map: the city's are not on the one the tests build)
    if (!a) continue
    try {
      const segs = buildRoad(N, r.type, a, { at: E }, r.via, { ...env, free: true }, r.name).segs, y = q.ground + ROAD_UP
      for (const id of segs) for (const p of N.segs[id].pts) { const e = Math.max(0, Math.hypot(p[0] - E[0], p[1] - E[1]) - 4); p[2] = e ? Math.min(p[2], y + e * STEEP) : y }
      for (const id of segs) for (const k of [N.segs[id].a, N.segs[id].b]) if (Math.hypot(N.nodes[k].x - E[0], N.nodes[k].z - E[1]) < .5 && N.nodes[k].y != null) N.nodes[k].y = y
      out.push({ key: r.key, name: r.name, segs })
    } catch (e) { console.error('station road not laid', r.name, e.message) }
  }
  return out
}
