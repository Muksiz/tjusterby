// The roads to Östbanan's stations (railway.js): each from a street to its car park's way in. They are on the network, and the ground is
// shaped to them, from the start, but hidden and closed to traffic until their station stands (index.js showRoad, as Biltema's). No DOM, no three.js
import { buildRoad, nearestOn, TYPES } from './roadgraph.js'
import { STATIONS, STATION_LOT, stationGate } from './railway.js'
import { ROAD_UP } from './land.js'

// level: how far from the car park it is level with it (4 when not given).
// key: the station's (STATIONS); from: a point on the street it leaves; via: the points on its way, as drawn in the map editor
export const STATION_ROADS = [
  { key: 'station', name: 'Tjusterby stationsväg', type: 'vag', from: [954.38, 626.97], via: [[932.4, 628.82], [919.84, 633.03], [888.13, 647.79], [874.86, 650.23], [847.32, 645.95], [827.6, 645.51], [804.06, 654.17], [793.65, 663.76], [796.37, 673.61], [801.49, 679.74]], level: 48 },
  { key: 'borgaSt', name: 'Borgå stationsväg', type: 'vag', from: [1417.59, 280.35], via: [[1407.94, 272], [1404.96, 270.88], [1400.18, 267.99], [1398.45, 263.58], [1399.72, 258.55], [1405.21, 253.99]], level: 18 },
  { key: 'krepSt', name: 'Kreppelby stationsväg', type: 'vag', from: [2780.12, 88.13], via: [[2788.79, 80.55], [2798.1, 75.9], [2806.52, 73.58], [2814.2, 74.05], [2823.64, 74.75]] },
]
const STEEP = .07 // no steeper than this, down to its car park and to its street

// A station's car park as beds among the roads' (N.pads, as sights.js lotBeds), so a road's bank beside it doesn't cover its corner
function lotBeds(q) {
  const W = 3, { slab: [x0, x1, z0, z1] } = STATION_LOT, n = Math.ceil((z1 - z0 - W) / 2), out = []
  for (let k = 0; k <= n; k++) {
    const pt = x => { const p = q.frame(x + q.lot, z0 + W / 2 + (z1 - z0 - W) * k / n); return { 0: p[0], 1: p[1], y: q.ground + ROAD_UP, w: W } }
    out.push({ line: [pt(x0 + W / 2), pt(x1 - W / 2)], w: W, disc: true })
  }
  return out
}

// Lay them on N, and the car parks' beds; stations: railway()'s. Returns [{ key, name, segs }] for the ones laid
export function layStationRoads(N, stations, env = {}) {
  const out = []
  N.pads = [...(N.pads ?? []), ...stations.flatMap(lotBeds)]
  for (const r of STATION_ROADS) {
    const q = stations.find(q => q.id === r.key), [gx, gz] = stationGate(STATIONS[r.key]), E = q.frame(gx - Math.sign(gx) * .6, gz)
    let a = null, d = 4
    for (const n of Object.values(N.nodes)) { const e = Math.hypot(n.x - r.from[0], n.z - r.from[1]); if (e < d) { d = e; a = { node: n.id, at: [n.x, n.z] } } }
    if (!a) for (const s of Object.values(N.segs)) { if (TYPES[s.type]?.kind !== 'road') continue; const n = nearestOn(s.pts, r.from); if (n.d < d) { d = n.d; a = { seg: s.id, at: n.q } } }
    // (no such street on this map: the city's are not on the one the tests build)
    if (!a) continue
    try {
      const segs = buildRoad(N, r.type, a, { at: E }, r.via, { ...env, free: true }, r.name).segs, y = q.ground + ROAD_UP
      // (segs run from the street to the car park: its height eased between theirs, in a cutting through a hill rather than over it)
      const P = segs.flatMap(id => N.segs[id].pts), s = [0], y0 = P[0][2]
      for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]))
      P.forEach((p, i) => { const e = Math.max(0, s.at(-1) - s[i] - (r.level ?? 4)); p[2] = e ? Math.min(p[2], y + e * STEEP, Math.max(y0, y) + s[i] * STEEP) : y })
      for (const id of segs) for (const k of [N.segs[id].a, N.segs[id].b]) if (Math.hypot(N.nodes[k].x - E[0], N.nodes[k].z - E[1]) < .5 && N.nodes[k].y != null) N.nodes[k].y = y
      out.push({ key: r.key, name: r.name, segs })
    } catch (e) { console.error('station road not laid', r.name, e.message) }
  }
  return out
}
