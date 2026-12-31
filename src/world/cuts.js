// The roads the game cuts off on the map (issue #184), as the board cuts its own (world/infra.js cutRoad):
// the streets across the airport's plot once its earthworks start, and the ones in Hammars when the sea takes it. On
// this map they are pieces of longer streets, so each piece is made a street of its own first (cutOut), which the map
// can hide and close to traffic alone, with cones and a barrier across its way in from the streets that stay
// (cutEnds). No DOM, no three.js.
import { TYPES, splitSeg } from './roadgraph.js'

// N: the road network (before its streets are read from it); take(seg): whether a segment goes; tag: what the pieces
// are called after their streets' names. Each segment taken gets a street name of its own (its street's, and the
// tag), so the network's streets (roadgraph.js streets) give them apart from the rest. Returns { ids: the segments,
// names: the new streets' names }.
export function cutOut(N, take, tag) {
  const ids = [], names = new Set()
  for (const [id, s] of Object.entries(N.segs)) {
    if (!take(s)) continue
    s.street = `${s.street ?? id} (${tag})`
    ids.push(id); names.add(s.street)
  }
  return { ids, names: [...names] }
}

// Where the cut pieces (ids: their segments) meet the streets that stay: [{ x, z, dx, dz, w }], each at the shared
// node, (dx, dz) pointing from it along the piece (the way the cones face into it), w the piece's width, y its
// height there; on: the points of the one street that goes on from there, from that end (what closes it stands on it), or null.
export function cutEnds(N, ids) {
  const cut = new Set(ids), out = []
  const keptAt = new Map()
  for (const [id, s] of Object.entries(N.segs)) if (!cut.has(id)) for (const n of [s.a, s.b]) keptAt.set(String(n), [...keptAt.get(String(n)) ?? [], s])
  // the street that goes on from node n, as it leads away from it (null: it is a junction, or too short to stand on)
  const road = n => {
    const k = keptAt.get(String(n))
    if (k?.length !== 1) return null
    const P = String(k[0].a) === String(n) ? k[0].pts : [...k[0].pts].reverse()
    return P.some(p => Math.hypot(p[0] - P[0][0], p[1] - P[0][1]) > 8) ? P : null
  }
  for (const id of ids) {
    const s = N.segs[id]
    if (!s) continue
    for (const [n, P] of [[s.a, s.pts], [s.b, [...s.pts].reverse()]]) {
      if (!keptAt.has(String(n)) || P.length < 2) continue
      // (the direction a little way in, not the first stretch only: a curve's ends are short)
      const a = P[0], k = P.findIndex(p => Math.hypot(p[0] - a[0], p[1] - a[1]) > 6), b = P[k < 0 ? P.length - 1 : k]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      out.push({ x: a[0], z: a[1], dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l, w: TYPES[s.type]?.w ?? 5, y: a[2], on: road(n) })
    }
  }
  return out
}

// What of Hammars goes under (world/flood.js), drawn by hand round the houses by the shore: a line on land from the west of Hamari round to
// the shore in the east, and out in the sea between the two. AT: about its middle, R: how far from there it reaches
export const HAMMARS = [[1574, 872], [1569, 862], [1566, 850], [1568, 840], [1578, 832], [1587, 823], [1588, 816], [1586, 805], [1587, 793], [1580, 784], [1570, 776], [1559, 772], [1549, 764], [1545, 756], [1547, 749], [1554, 744],
  [1559, 739], [1564, 730], [1569, 721], [1575, 715], [1583, 711], [1590, 707], [1599, 707], [1606, 716], [1612, 724], [1620, 729], [1630, 732], [1641, 735], [1636, 752], [1630, 775], [1626, 800], [1628, 825], [1626, 842], [1616, 860], [1600, 880]]
export const HAMMARS_AT = [1594, 794], HAMMARS_R = 92
// how far inside that line (x, z) is (less than 0: outside it)
export function inHammars(x, z, P = HAMMARS) {
  let d = Infinity, inn = false
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [ax, az] = P[j], [bx, bz] = P[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
    d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t))
    if (az > z !== bz > z && x < ax + dx * (z - az) / dz) inn = !inn
  }
  return inn ? d : -d
}
// The streets of N that go under with it, each cut a little before it comes to the line (ROAD_BACK), where the ground still
// is as it was: cutOut's { ids, names }
const ROAD_BACK = 2.5
export function cutHammars(N) {
  const isIn = p => inHammars(p[0], p[1]) > -ROAD_BACK
  for (const id of Object.keys(N.segs)) {
    let s = N.segs[id]
    if (!s.pts.some(p => Math.hypot(p[0] - HAMMARS_AT[0], p[1] - HAMMARS_AT[1]) < HAMMARS_R + 20)) continue
    for (let n = 0; n < 6 && s; n++) {
      const k = s.pts.findIndex((p, i) => i && isIn(p) !== isIn(s.pts[i - 1]))
      if (k < 1) break
      // (halved down to the line; none so near an end that a stump of a street is left)
      let a = s.pts[k - 1], b = s.pts[k]
      const was = isIn(a)
      for (let i = 0; i < 12; i++) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (isIn(m) === was) a = m; else b = m }
      if (Math.min(...[s.pts[0], s.pts.at(-1)].map(p => Math.hypot(p[0] - b[0], p[1] - b[1]))) < 5) break
      const node = splitSeg(N, s.id, [b[0], b[1]])
      s = Object.values(N.segs).find(q => q.a === node.id)
    }
  }
  return cutOut(N, s => s.pts.length > 1 && s.pts.filter(isIn).length > s.pts.length / 2, 'under vattnet')
}
