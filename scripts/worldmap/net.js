// The map's road graph (roads.js) written out as the game's road network (src/world/roadgraph.js), with
// heights, bridges and the motorway's ramps. No IO. The board's rectangle must be set first (geo.js setBoard).
import { toNet } from './roads.js'
import { lenOf, nearestOn, dirAt, crossPieces, dist } from './geom.js'
import { heightsOf, buildRoad, TYPES, RoadError } from '../../src/world/roadgraph.js'

// where two edges cross without a junction: [{ a, b, sa, sb, at }] (s: arc length along each)
export function crossings(edges) {
  const out = [], box = e => { const xs = e.pts.map(p => p[0]), zs = e.pts.map(p => p[1]); return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] }
  const B = edges.map(box)
  for (let i = 0; i < edges.length; i++) for (let j = i + 1; j < edges.length; j++) {
    const A = edges[i], C = edges[j], a = B[i], c = B[j]
    if (a[2] < c[0] || c[2] < a[0] || a[3] < c[1] || c[3] < a[1]) continue
    const shared = new Set([A.a, A.b].filter(n => n === C.a || n === C.b))
    let sa = 0
    for (let p = 0; p < A.pts.length - 1; p++) {
      const la = dist(A.pts[p], A.pts[p + 1])
      let sb = 0
      for (let q = 0; q < C.pts.length - 1; q++) {
        const lc = dist(C.pts[q], C.pts[q + 1]), x = crossPieces(A.pts[p], A.pts[p + 1], C.pts[q], C.pts[q + 1])
        if (x) {
          const at = [A.pts[p][0] + (A.pts[p + 1][0] - A.pts[p][0]) * x[0], A.pts[p][1] + (A.pts[p + 1][1] - A.pts[p][1]) * x[0]]
          // (not where they meet at a node they share)
          const atNode = [...shared].some(() => Math.min(dist(at, A.pts[0]), dist(at, A.pts[A.pts.length - 1])) < 1)
          if (!atNode) out.push({ a: A, b: C, sa: sa + la * x[0], sb: sb + lc * x[1], at })
        }
        sb += lc
      }
      sa += la
    }
  }
  return out
}

// Which of two crossing edges goes over the other: the one a bridge of the map's (bridges: [{ pts }], the bridges
// before the lines were smoothed) runs along there, else the more important one (the motorway over the rest)
export function upperOf(c, bridges) {
  const da = dirAt(c.a.pts, c.sa), db = dirAt(c.b.pts, c.sb)
  for (const br of bridges) {
    const o = nearestOn(br.pts, c.at)
    if (o.d > 2.5 || lenOf(br.pts) < 1) continue
    const d = dirAt(br.pts, o.s), pa = Math.abs(da[0] * d[0] + da[1] * d[1]), pb = Math.abs(db[0] * d[0] + db[1] * d[1])
    if (Math.abs(pa - pb) > .3) return pa > pb ? 'a' : 'b'
  }
  return c.a.prio >= c.b.prio ? 'a' : 'b'
}

// The network: G (roads.js buildNetwork) -> N (roadgraph.js), every point with its height from env ({ ground(x, z):
// the natural ground in units, water(x, z) }); the motorway's ramps built onto it with the game's own builder
// (buildRoad: a merge lane beside the motorway, the ramp curving away to the road it leads to). Returns { N, ramps:
// how many were built, refused: [reason] }.
export function writeNet(G, board, env) {
  const edges = [...G.edges.values()]
  // a node's height: the ground round it, levelled a little
  const nodeY = n => {
    let s = 0, k = 0
    for (const [dx, dz] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) { s += env.ground(n.x + dx, n.z + dz); k++ }
    return Math.max(env.ground(n.x, n.z) - .3, s / k)
  }
  const ny = new Map([...G.nodes.values()].map(n => [n.id, nodeY(n)]))
  const H = new Map()
  // (free: each road's own heights, its ends not held to its nodes')
  const heights = (e, over = [], free = false) => heightsOf(e.pts, env, free ? null : ny.get(e.a), free ? null : ny.get(e.b), over)
  for (const e of edges) H.set(e.id, heights(e))
  // bridges: the upper of each crossing raised over the lower (as the lower lies there)
  const X = crossings(edges), over = new Map()
  for (const c of X) {
    const up = upperOf(c, G.bridgeLines ?? []), [U, D, su, sd] = up === 'a' ? [c.a, c.b, c.sa, c.sb] : [c.b, c.a, c.sb, c.sa]
    const yd = H.get(D.id)[nearestIdx(D.pts, sd)]
    if (!over.has(U.id)) over.set(U.id, [])
    over.get(U.id).push([su, yd])
  }
  // a junction by a bridge (where a road climbs to cross water or another road) stands as high as the bridge's ramp
  // there, so the bridge is not pulled down to the ground at its end
  for (const e of edges) {
    const y = heights(e, over.get(e.id) ?? [], true)
    for (const [nid, v] of [[e.a, y[0]], [e.b, y[y.length - 1]]]) if (v > ny.get(nid)) ny.set(nid, v)
  }
  for (const e of edges) H.set(e.id, heights(e, over.get(e.id) ?? []))
  const N = toNet(G, board, { nodeY: n => ny.get(n.id), heights: e => H.get(e.id) })
  // the ramps
  let ramps = 0
  const refused = []
  const segOfType = (p, r, ok) => {
    let best = null
    for (const s of Object.values(N.segs)) {
      if (!ok(s)) continue
      const o = nearestOn(s.pts, p)
      if (o.d < r && (!best || o.d < best.d)) best = { seg: s.id, at: o.q, d: o.d, s: o.s, L: lenOf(s.pts) }
    }
    return best
  }
  for (const L of G.links ?? []) {
    const P = L.pts, m = segOfType(P[0], 7, s => TYPES[s.type].kind === 'e18')
    if (!m) { refused.push('no motorway at its end'); continue }
    const end = P[P.length - 1]
    let far = null
    const nd = Object.values(N.nodes).filter(n => n.kind !== 'edge' && n.kind !== 'merge').map(n => ({ n, d: Math.hypot(n.x - end[0], n.z - end[1]) })).sort((a, b) => a.d - b.d)[0]
    if (nd && nd.d < 4) far = { node: nd.n.id, at: [nd.n.x, nd.n.z] }
    else { const s = segOfType(end, 4, s => TYPES[s.type].kind === 'road'); far = s && s.s > 9 && s.s < s.L - 9 ? { seg: s.seg, at: s.at } : { at: end } }
    try {
      buildRoad(N, 'ramp', { seg: m.seg, at: m.at }, far, null, env, null)
      ramps++
    } catch (err) {
      if (!(err instanceof RoadError)) throw err
      refused.push(err.message)
    }
  }
  gentleRamps(N, env)
  return { N, ramps, refused }
}

// A junction a road bridge lifts stays where it is, and the ways in climb to it gently: every road near it is raised
// to no lower than the junction's height less GRADE a unit of the way along the network. Only ever raised, so no
// bridge loses its clearance; the motorway is left as it is, and a ramp leaves it level.
const GRADE = .11, LIFTED = 1.5
export function gentleRamps(N, env) {
  const segs = Object.values(N.segs).filter(s => TYPES[s.type].kind !== 'e18'), at = new Map()
  for (const s of segs) for (const [id, other] of [[s.a, s.b], [s.b, s.a]]) {
    if (!at.has(id)) at.set(id, [])
    at.get(id).push({ other, len: lenOf(s.pts) })
  }
  const ground = n => env.ground(n.x, n.z)
  // (the least height of each node: from the lifted junctions outwards, the highest first)
  const min = new Map()
  for (const n of Object.values(N.nodes)) if (n.kind !== 'merge' && (at.get(n.id)?.length ?? 0) >= 3 && n.y - ground(n) > LIFTED) min.set(n.id, n.y)
  const todo = new Set(min.keys())
  while (todo.size) {
    const id = [...todo].reduce((a, b) => min.get(b) > min.get(a) ? b : a)
    todo.delete(id)
    for (const { other, len } of at.get(id)) {
      const y = min.get(id) - GRADE * len, nd = N.nodes[other]
      if (nd.kind === 'merge' || y <= (min.get(other) ?? nd.y)) continue
      min.set(other, y); todo.add(other)
    }
  }
  for (const s of segs) {
    const L = lenOf(s.pts), A = min.get(s.a), B = min.get(s.b)
    if (A == null && B == null) continue
    let d = 0
    const along = s.pts.map((p, i) => d += i ? dist(p, s.pts[i - 1]) : 0)
    const off = [s.a, s.b].findIndex(id => N.nodes[id].kind === 'merge')
    if (off >= 0) evenClimb(s.pts, along, off, min.get(off ? s.a : s.b))
    else s.pts.forEach((p, i) => {
      const y = Math.max(A != null ? A - GRADE * along[i] : -Infinity, B != null ? B - GRADE * (L - along[i]) : -Infinity)
      if (y > p[2]) p[2] = +y.toFixed(3)
    })
  }
  for (const [id, y] of min) if (y > N.nodes[id].y) N.nodes[id].y = +y.toFixed(3)
}
// A ramp's climb from its lane beside the motorway (the points with a p[3]: left as they are) to the junction at its
// other end, made even: it has too little length to be gentle, so it takes all there is. off: the end of pts at the
// motorway (0 or 1); y: the junction's height (undefined: not a lifted one, the ramp left as it is)
function evenClimb(pts, along, off, y) {
  if (y == null) return
  const order = pts.map((_, i) => i)
  if (off) order.reverse()
  const from = order.findLast(i => pts[i][3]) ?? order[0], to = order.at(-1), len = along[to] - along[from]
  for (const i of order.slice(order.indexOf(from) + 1)) pts[i][2] = +(pts[from][2] + (y - pts[from][2]) * (along[i] - along[from]) / len).toFixed(3)
}
const nearestIdx = (P, s) => { let acc = 0; for (let i = 1; i < P.length; i++) { acc += dist(P[i], P[i - 1]); if (acc >= s) return i } return P.length - 1 }
