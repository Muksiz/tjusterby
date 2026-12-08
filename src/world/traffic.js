// Background traffic: where the cars go. No three.js: vehicles.js draws them and keeps them apart.
//
// Every car follows a tour of its own through the road graph (roadnet.js: net.graph): along a road, at a junction
// straight on or round a curve onto another, at a dead end round in a loop and back. A tour either runs off the board at an
// edge (the car leaves; a new one comes on at an edge) or, after `BUDGET` units, ends part way along a road, where the
// next one starts (next): so a car only ever comes or goes at the edge of the board.
//
// A tour is a Path (geo.js) along the car's own lane (the offset is in the points: drive it with lane 0), with
// vcap[i], the speed it can take at point i (slower round a bend, braking in time for it), onE18[i], and edgeIn /
// edgeOut (it starts / ends off the board).
import { Path, clamp, lerp } from './geo.js'

const LANE = { e18: 1.5, road: 1.3 }
const SPEED = { e18: 26, road: 15 }
const BUDGET = 1600
// how far from a junction's middle a car leaves one road and joins the next (the curve between)
const TURN = { e18: 8, road: 5.5 }
const A_LAT = 7, BRAKE = 9
// a junction, for who may be in it at once: this far from its middle
const BOX = { e18: 12, road: 8.5 }

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

export function traffic(net) {
  const G = net.graph, R = G.roads
  // every road end off the board, the way in
  const entries = Object.values(R).flatMap(r => r.ends.flatMap((e, end) => e === 'edge' ? [{ id: r.id, s: end ? r.len : 0, dir: end ? -1 : 1, kind: r.kind }] : []))

  // the points of road id from s0 to s1 (either way), shifted into the lane on the right, on its surface: [x, z, y]
  function stretch(id, s0, s1) {
    const r = R[id], l = r.line, S = r.s, dir = Math.sign(s1 - s0) || 1, lane = LANE[r.kind] ?? LANE.road
    const at = s => {
      let i = 0, j = S.length - 1
      while (j - i > 1) { const m = (i + j) >> 1; if (S[m] <= s) i = m; else j = m }
      const u = clamp((s - S[i]) / ((S[j] - S[i]) || 1), 0, 1)
      return [lerp(l[i][0], l[j][0], u), lerp(l[i][1], l[j][1], u)]
    }
    const mid = []
    for (let k = 0; k < S.length; k++) if ((S[k] - s0) * dir > .4 && (s1 - S[k]) * dir > .4) mid.push(l[k])
    const P = [at(s0), ...(dir > 0 ? mid : mid.reverse()), at(s1)]
    return P.map((p, k) => {
      const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz) || 1
      const x = p[0] - dz / d * lane, z = p[1] + dx / d * lane
      return [x, z, net.surfaceY(id, x, z)]
    })
  }

  // a random walk from state { id, s, dir }: the legs ({ id, s0, s1 }), each joined to the next at a node (p) or, at a
  // dead end, by turning round; and next: the state the next tour starts from, or null if it runs off the board
  function walk(st, rand) {
    const legs = [], passes = [] // passes: the nodes on the way, in order, { node, thru: the road if it goes straight on }
    let { id, s, dir } = st, s0 = s, total = 0, next = null
    for (let n = 0; ; n++) {
      const r = R[id], stop = dir > 0 ? r.stops.find(t => t.s > s + .5) : r.stops.findLast(t => t.s < s - .5)
      const sEnd = stop ? stop.s : dir > 0 ? r.len : 0
      // far enough: stop half way along the next stretch, if it is long enough to start the next tour on (any
      // stretch will do in the end)
      if ((total > BUDGET || n > 80) && Math.abs(sEnd - s) > (n > 80 ? 12 : 40)) {
        const sm = s + dir * Math.abs(sEnd - s) / 2
        legs.push({ id, s0, s1: sm })
        next = { id, s: sm - dir * 4, dir }
        break
      }
      if (!stop) {
        if (r.ends[dir > 0 ? 1 : 0] === 'edge') { legs.push({ id, s0, s1: sEnd }); break }
        // a dead end: round in a loop and back
        const l = r.line, q = dir > 0 ? l[l.length - 1] : l[0]
        legs.push({ id, s0, s1: sEnd, p: [q[0], q[1]], round: true })
        total += Math.abs(sEnd - s0); s0 = s = sEnd; dir = -dir
        continue
      }
      // a node: on along this road, or off along another
      const here = stop.node.m.find(m => m.id === id && Math.abs(m.s - stop.s) < 1)
      const ways = []
      if (here?.end === null) ways.push({ id, s: stop.s, dir, w: 3, on: true })
      for (const m of stop.node.m) {
        if (m === here) continue
        if (m.end !== 1) ways.push({ id: m.id, s: m.s, dir: 1, w: 1 })
        if (m.end !== 0) ways.push({ id: m.id, s: m.s, dir: -1, w: 1 })
      }
      if (!ways.length) { s = stop.s; continue } // (never: a node has two roads at least)
      let k = rand() * ways.reduce((a, w) => a + w.w, 0), way = ways[0]
      for (const w of ways) if ((k -= w.w) < 0) { way = w; break }
      passes.push({ node: stop.node, thru: way.on ? id : null })
      if (way.on) { s = stop.s; continue }
      legs.push({ id, s0, s1: stop.s, p: stop.node.p })
      total += Math.abs(stop.s - s0)
      id = way.id; s0 = s = way.s; dir = way.dir
    }
    return { legs, passes, next }
  }

  // the legs' lanes, joined by curves: each leg leaves its lane TURN from the node and a Bézier takes it to the next's
  function build(legs, passes) {
    const runs = legs.map(g => stretch(g.id, g.s0, g.s1)), kinds = legs.map(g => R[g.id].kind)
    const pts = [], kind = []
    for (let k = 0; k < runs.length; k++) {
      let P = runs[k]
      const prev = legs[k - 1], g = legs[k]
      const T = j => Math.max(TURN[kinds[j]] ?? TURN.road, TURN[kinds[j + 1]] ?? TURN.road)
      if (prev?.p) { const rad = prev.round ? 6 : T(k - 1); P = P.slice(Math.max(0, P.findIndex(q => dist(q, prev.p) >= rad))) }
      if (g.p) {
        const rad = g.round ? 6 : T(k)
        let e = P.length - 1
        while (e > 1 && dist(P[e], g.p) < rad) e--
        P = P.slice(0, e + 1)
      }
      if (pts.length) {
        // the curve from where the last leg left off to where this one begins
        const a = pts[pts.length - 1], a0 = pts[pts.length - 2] ?? a, b = P[0], b1 = P[1] ?? b
        const ta = unit(a[0] - a0[0], a[1] - a0[1]), tb = unit(b1[0] - b[0], b1[1] - b[1])
        const h = Math.max(dist(a, b) * .42, legs[k - 1].round ? 4.2 : 1)
        const c1 = [a[0] + ta[0] * h, a[1] + ta[1] * h], c2 = [b[0] - tb[0] * h, b[1] - tb[1] * h]
        const m = Math.max(4, Math.ceil((dist(a, c1) + dist(c1, c2) + dist(c2, b)) / 1.2))
        for (let i = 1; i < m; i++) {
          const u = i / m, v = 1 - u, A = v * v * v, B = 3 * v * v * u, C = 3 * v * u * u, D = u * u * u
          const x = A * a[0] + B * c1[0] + C * c2[0] + D * b[0], z = A * a[1] + B * c1[1] + C * c2[1] + D * b[1]
          pts.push([x, z, net.surfaceNear([legs[k - 1].id, g.id], x, z)])
          kind.push('turn')
        }
      }
      for (const p of P) { if (pts.length && dist(p, pts[pts.length - 1]) < .05) continue; pts.push(p); kind.push(kinds[k]) }
    }
    const path = new Path(pts, null)
    for (let i = 0; i < pts.length; i++) path.y[i] = pts[i][2]
    // the speed at each point: the road's, less round a bend, and braking in time for the next
    const n = pts.length, vcap = new Float32Array(n), onE18 = new Uint8Array(n)
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 2), b = Math.min(n - 1, i + 2)
      let v = SPEED[kind[i]] ?? SPEED.road
      if (b - a >= 2) {
        const d1 = unit(pts[i][0] - pts[a][0], pts[i][1] - pts[a][1]), d2 = unit(pts[b][0] - pts[i][0], pts[b][1] - pts[i][1])
        const th = Math.acos(clamp(d1[0] * d2[0] + d1[1] * d2[1], -1, 1)), arc = path.s[b] - path.s[a]
        if (th > 1e-3) v = Math.min(v, Math.sqrt(A_LAT * arc / th))
      }
      vcap[i] = Math.max(2.5, v)
      onE18[i] = kind[i] === 'e18' ? 1 : 0
    }
    for (let i = n - 2; i >= 0; i--) vcap[i] = Math.min(vcap[i], Math.sqrt(vcap[i + 1] ** 2 + 2 * BRAKE * (path.s[i + 1] - path.s[i])))
    // where it is in each junction it passes (within BOX of the middle), in order: vehicles.js lets one in at a time
    // (or any that go straight on along the same road)
    const nodes = []
    let i = 0
    for (const { node, thru } of passes) {
      const box = node.m.some(m => R[m.id].kind === 'e18') ? BOX.e18 : BOX.road, near = k => dist([pts[k][0], pts[k][1]], node.p) < box
      while (i < n && !near(i)) i++
      if (i >= n) break
      const a = i
      while (i < n && near(i)) i++
      nodes.push({ node, thru, sIn: path.s[a], sOut: path.s[i - 1] })
    }
    return Object.assign(path, { vcap, onE18, nodes })
  }

  function tour(st, rand) {
    const { legs, passes, next } = walk(st, rand)
    const P = build(legs, passes)
    P.edgeIn = !!st.edge
    P.edgeOut = !next
    P.next = next
    return P
  }

  return {
    entries,
    // a tour on from the edge of the board (kind: 'e18' for the motorway's ends, else a road's), or null if there is none
    fromEdge(kind, rand) {
      const E = entries.filter(e => (kind === 'e18') === (e.kind === 'e18'))
      if (!E.length) return null
      const e = E[Math.floor(rand() * E.length)]
      return tour({ ...e, edge: true }, rand)
    },
    // a tour from somewhere along the roads (kind as above, by length), to start the board with
    anywhere(kind, rand) {
      const rs = Object.values(R).filter(r => (kind === 'e18') === (r.kind === 'e18') && r.len > 30)
      if (!rs.length) return null
      let k = rand() * rs.reduce((a, r) => a + r.len, 0), r = rs[0]
      for (const o of rs) if ((k -= o.len) < 0) { r = o; break }
      return tour({ id: r.id, s: 8 + rand() * (r.len - 16), dir: rand() < .5 ? 1 : -1 }, rand)
    },
    next: (P, rand) => tour(P.next, rand),
  }
}

function unit(x, z) { const l = Math.hypot(x, z) || 1; return [x / l, z / l] }
