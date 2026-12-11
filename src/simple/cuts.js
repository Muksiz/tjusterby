// The roads the game cuts off on the simplified map (issue #184), as the board cuts its own (world/infra.js cutRoad):
// the streets across the airport's plot once its earthworks start, and the ones in Hammars when the sea takes it. On
// this map they are pieces of longer streets, so each piece is made a street of its own first (cutOut), which the map
// can hide and close to traffic alone, with cones and a barrier across its way in from the streets that stay
// (cutEnds). No DOM, no three.js.
import { TYPES } from '../world/roadgraph.js'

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
// node, (dx, dz) pointing from it along the piece (the way the cones face into it), w the piece's width.
export function cutEnds(N, ids) {
  const cut = new Set(ids), out = []
  const keptAt = new Map()
  for (const [id, s] of Object.entries(N.segs)) if (!cut.has(id)) for (const n of [s.a, s.b]) keptAt.set(String(n), true)
  for (const id of ids) {
    const s = N.segs[id]
    if (!s) continue
    for (const [n, P] of [[s.a, s.pts], [s.b, [...s.pts].reverse()]]) {
      if (!keptAt.has(String(n)) || P.length < 2) continue
      // (the direction a little way in, not the first stretch only: a curve's ends are short)
      const a = P[0], k = P.findIndex(p => Math.hypot(p[0] - a[0], p[1] - a[1]) > 6), b = P[k < 0 ? P.length - 1 : k]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      out.push({ x: a[0], z: a[1], dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l, w: TYPES[s.type]?.w ?? 5 })
    }
  }
  return out
}

// The segments of N in Hammars that go under with it (world/flood.js, at [x, z], R): those with at least `share` of
// their points well inside it (within `core` of R), where the sea comes over the road.
export const sinks = (at, R, { core = .6, share = .4 } = {}) => s => {
  const n = s.pts.filter(p => Math.hypot(p[0] - at[0], p[1] - at[1]) < R * core).length
  return n > 0 && n >= s.pts.length * share
}
