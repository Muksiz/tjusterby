// The map's road graph (roads.js) written out as the game's road network (src/world/roadgraph.js), with
// heights, bridges and the motorway's ramps. No IO. The board's rectangle must be set first (geo.js setBoard).
import { toNet } from './roads.js'
import { lenOf, nearestOn, dirAt, crossPieces, dist, pointAt, unit } from './geom.js'
import { heightsOf, buildRoad, planRoad, TYPES, RoadError } from '../../src/world/roadgraph.js'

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
  const { ramps, refused } = placeRamps(N, [...(G.links ?? []), ...(EXTRA_LINKS[board] ?? [])], env)
  gentleRamps(N, env)
  return { N, ramps, refused }
}

// Ramps the map's data has no link for, as links: [{ pts: [a point on the motorway, the road it leads to] }] by board
export const EXTRA_LINKS = {
  main: [
    // Kungsporten onto the E18 towards Helsingfors: from Västra Mannerheimleden (where the off-ramp from the east comes
    // in), down past Kungsporten, between its car park and the motorway
    { pts: [[1385.08, 440.77], [1408, 367]] },
    // Nestevägen off the E18 from the east (towards Borgå): the interchange's fourth ramp, which the map's data has no
    // link for. Without it the tankers home from Snigel drove on to Sköldviksvägen and turned round there
    { pts: [[575.1, 1159.4], [500, 1176]] },
  ],
}

// Where a ramp meets the street network: never right beside the motorway (a crossing road is still on its bridge's
// embankment there, and the ramp would join it at the bridge's end), at least TERM units out from its middle line, on
// the ramp's own side of it, within REACH of where the map's link ends.
const TERM = 20, REACH = 45
// the ends a ramp from the motorway towards `end` can have: [{ snap, d: the score, lower first }], an existing
// junction (a ramp's terminal two ramps share) preferred to a new one on a road
export function rampEnds(N, end) {
  const e18 = Object.values(N.segs).filter(s => TYPES[s.type].kind === 'e18')
  const far = p => e18.every(s => nearestOn(s.pts, p).d >= TERM)
  const across = p => e18.some(s => s.pts.some((q, i) => i && crossPieces(end, p, s.pts[i - 1], q)))
  const ok = p => dist(p, end) <= REACH && far(p) && !across(p)
  const roads = s => TYPES[s.type].kind === 'road', out = []
  for (const n of Object.values(N.nodes)) {
    if (n.kind === 'edge' || n.kind === 'merge' || n.kind === 'turn') continue
    const p = [n.x, n.z], at = Object.values(N.segs).filter(s => s.a === n.id || s.b === n.id)
    if (at.some(roads) && ok(p)) out.push({ snap: { node: n.id, at: p }, d: dist(p, end) - 6 })
  }
  for (const s of Object.values(N.segs)) {
    if (!roads(s)) continue
    const L = lenOf(s.pts)
    for (let t = MIN_END; t <= L - MIN_END; t += 3) {
      const q = pointAt(s.pts, t), p = [q[0], q[1]]
      if (ok(p)) out.push({ snap: { seg: s.id, at: p }, d: dist(p, end) })
    }
  }
  return out.sort((a, b) => a.d - b.d)
}
const MIN_END = 9, TRIES = 30, SLIDES = [0, 12, 24, 36]
// The motorway's ramps, from the map's links (each { pts }: from the motorway to the road it leads to), built onto N
// with the game's own builder. Each ramp's far end is the best of rampEnds that the builder takes (planRoad: not too
// sharp, clear of the other roads), joining its road square on rather than glancing along it. { ramps, refused }
export function placeRamps(N, links, env) {
  let ramps = 0
  const refused = []
  for (const L of links) {
    const P = L.pts, m = segOfType(N, P[0], 7, s => TYPES[s.type].kind === 'e18')
    if (!m) { refused.push('no motorway at its end'); continue }
    const end = P[P.length - 1], M = N.segs[m.seg].pts, dM = dirAt(M, m.s)
    // (where it leaves the motorway: where the link does, or further back from its far end if the ramp needs room)
    const back = Math.sign((end[0] - m.at[0]) * dM[0] + (end[1] - m.at[1]) * dM[1]) || 1
    let best = null, why = 'no road near its end'
    for (const slide of SLIDES) {
      const s0 = m.s - back * slide
      if (s0 < 2 || s0 > m.L - 2) continue
      const q = pointAt(M, s0), start = { seg: m.seg, at: [q[0], q[1]] }
      for (const c of rampEnds(N, end).slice(0, TRIES)) {
        const plan = planRoad(N, 'ramp', start, c.snap, null, env)
        if (plan.error) { why = plan.error; continue }
        // (how square it meets its road: 0 along it, 1 across)
        const k = plan.line.length - 1, u = unit(plan.line[k][0] - plan.line[k - 3][0], plan.line[k][1] - plan.line[k - 3][1])
        const rd = c.snap.node ? null : dirAt(N.segs[c.snap.seg].pts, nearestOn(N.segs[c.snap.seg].pts, c.snap.at).s)
        const square = rd ? Math.abs(u[0] * rd[1] - u[1] * rd[0]) : 1, score = c.d + (1 - square) * 25 + slide * .5
        if (!best || score < best.score) best = { start, snap: c.snap, score }
      }
      if (best) break
    }
    if (!best) { refused.push(why); continue }
    try {
      buildRoad(N, 'ramp', best.start, best.snap, null, env, null)
      ramps++
    } catch (err) {
      if (!(err instanceof RoadError)) throw err
      refused.push(err.message)
    }
  }
  return { ramps, refused }
}
// the segment of N nearest p within r that ok takes: { seg, at, d, s, L }
function segOfType(N, p, r, ok) {
  let best = null
  for (const s of Object.values(N.segs)) {
    if (!ok(s)) continue
    const o = nearestOn(s.pts, p)
    if (o.d < r && (!best || o.d < best.d)) best = { seg: s.id, at: o.q, d: o.d, s: o.s, L: lenOf(s.pts) }
  }
  return best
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
