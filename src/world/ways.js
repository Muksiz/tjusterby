// Finding the way on the map (issue #142), with no three.js, for the tests. The old board writes its trucks'
// routes by hand, road by road (world/infra.js); this map has hundreds of streets, so a truck's way from one place to
// another is the shortest along them, through the traffic graph's junctions and round its roundabouts.
import { motorwayHops } from './motorway.js'
import { SAME } from './roadgraph.js'

// how far along a street (its line and the length at each point, s) its point nearest (x, z) is: { s, p, d }
export function nearOn(r, x, z) {
  // (as roadgraph.js nearestOn: Math.hypot only for the answer, and where rounding could decide)
  const L = r.line, n = L.length - 1
  let bi = -1, bu = 0, bx = 0, bz = 0, near = Infinity
  for (let i = 0; i < n; i++) {
    const a = L[i], b = L[i + 1], ax = a[0], az = a[1], dx = b[0] - ax, dz = b[1] - az, l2 = dx * dx + dz * dz
    const t = (x - ax) * dx + (z - az) * dz, u = t > 0 ? t < l2 ? t / l2 : 1 : 0
    const px = ax + dx * u, pz = az + dz * u, ex = x - px, ez = z - pz, e2 = ex * ex + ez * ez
    if (e2 < near * (1 - SAME) || (e2 <= near * (1 + SAME) && Math.hypot(ex, ez) < Math.hypot(x - bx, z - bz))) { bi = i; bu = u; bx = px; bz = pz; near = e2 }
  }
  return bi < 0 ? { s: 0, p: L[0], d: Infinity } : { s: r.s[bi] + (r.s[bi + 1] - r.s[bi]) * bu, p: [bx, bz], d: Math.hypot(x - bx, z - bz) }
}
// the point at s along a street
export function pointOn(r, s) {
  s = Math.max(0, Math.min(r.len, s))
  // (the piece it is in, by halves: a street can have a thousand points, and a search asks for hundreds of spots)
  let i = 0, j = Math.max(0, r.s.length - 2)
  while (i < j) { const m = (i + j) >> 1; if (r.s[m + 1] < s) i = m + 1; else j = m }
  const a = r.line[i], b = r.line[i + 1], u = (s - r.s[i]) / ((r.s[i + 1] - r.s[i]) || 1)
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]
}

// what is left to look at in a search, the cheapest out first (of two as cheap, the last put in): a binary heap
function cheapest() {
  const a = []
  let n = 0
  const before = (p, q) => p[0] < q[0] || (p[0] === q[0] && p[3] > q[3])
  return {
    get size() { return a.length },
    push(c, k, K) {
      const e = [c, k, K, n++]; let i = a.length
      while (i) { const up = (i - 1) >> 1; if (!before(e, a[up])) break; a[i] = a[up]; i = up }
      a[i] = e
    },
    pop() {
      const top = a[0], e = a.pop(), l = a.length
      if (!l) return top
      let i = 0
      for (let j = 1; j < l; j = 2 * i + 1) { if (j + 1 < l && before(a[j + 1], a[j])) j++; if (!before(a[j], e)) break; a[i] = a[j]; i = j }
      a[i] = e
      return top
    },
  }
}

// G: the traffic graph (world/roadgraph.js net.graph: nodes, each with its streets m [{ id, s }], and roads by id, each
// with its line, s, len). ok(road): the streets the trucks may take (not the motorway: it is joined to the rest only by
// its ramps, which the graph leaves out: motorway, motorway.js motorwayOf, if they may take it too). weight(id): how much a unit along that street costs (1: as long as it is; more
// keeps the way off it where another does, smallStreets; its time, byLimit). rates: what a unit along the motorway and
// its ramps cost ({ rate, ramp }: motorway.js motorwayHops; byLimit's rates). Returns { snap, way }.
// a turn at a plain junction back sharper than this (the cosine between the ways in and out: about 114°) costs
// TURN_BACK_COST more, as far again round the streets: a truck or bus can't make it (planner's way)
export const TURN_BACK_COS = -.4, TURN_BACK_COST = 400, TURN_SPAN = 12
// bars: places ({ id, s }: where on which street) no way goes past; read at each search, so they may come and go (a bus is kept from
// turning on the spot by one behind it: buses.js)
const barred = (bars, id, a, b) => { for (const q of bars) if (q.id === id && (q.s - a) * (q.s - b) < 0) return true; return false }
export function planner(G, { ok = r => r.kind !== 'e18', weight = () => 1, motorway = null, rates = undefined, bars = [] } = {}) {
  // (the ramps, which the traffic graph has for the cars, are the motorway's: motorway.js plans over them)
  // (nor the ways in to car parks through a kerb, gateways.js: the cars' only)
  const roads = Object.values(G.roads).filter(r => r.kind !== 'ramp' && !r.way && ok(r))
  const usable = new Set(roads.map(r => r.id))
  const byId = new Map(roads.map(r => [r.id, r]))
  // each junction's streets, and each street's junctions in order along it
  const at = new Map(roads.map(r => [r.id, []]))
  G.nodes.forEach((n, k) => { for (const m of n.m) if (usable.has(m.id)) at.get(m.id).push({ s: m.s, k }) })
  // the ways along the motorway (motorway.js motorwayHops), each from the place its ramp on leaves a street (or the map's
  // edge) to the place its ramp off meets one: those places are junctions of the search's own, numbered on from the graph's
  const feet = [], hops = motorway ? motorwayHops(motorway, rates) : [], hopsAt = new Map()
  const nodeOf = k => G.nodes[k] ?? feet[k - G.nodes.length]
  for (const r of motorway?.ramps ?? []) if (usable.has(r.foot.id)) {
    r.k = G.nodes.length + feet.length
    feet.push({ m: [r.foot] })
    at.get(r.foot.id).push({ s: r.foot.s, k: r.k })
  } else r.k = null
  for (const h of hops) {
    const from = h.a.foot ? h.a.k : h.a
    if (from == null || (h.b.foot && h.b.k == null)) continue
    if (!hopsAt.has(from)) hopsAt.set(from, [])
    hopsAt.get(from).push(h)
  }
  const ends = (motorway?.ends ?? []).map(e => ({ id: 'e18', s: e.s, p: e.p, d: 0, end: e }))
  for (const l of at.values()) l.sort((a, b) => a.s - b.s)
  // the streets joined to the most others (a street off on its own, its ends dead or at the motorway, leads nowhere):
  // the points the trucks go to are snapped onto these
  const comp = new Map()
  {
    let c = 0
    for (const r of roads) {
      if (comp.has(r.id)) continue
      const st = [r.id]; comp.set(r.id, ++c)
      while (st.length) for (const j of at.get(st.pop())) for (const m of nodeOf(j.k).m) if (usable.has(m.id) && !comp.has(m.id)) { comp.set(m.id, c); st.push(m.id) }
    }
  }
  const size = new Map(); for (const c of comp.values()) size.set(c, (size.get(c) ?? 0) + 1)
  const main = [...size].sort((a, b) => b[1] - a[1])[0]?.[0]
  const joined = roads.filter(r => comp.get(r.id) === main)

  // (the box round each of them: a street is looked along only if its box comes nearer than the nearest found so far)
  const boxes = joined.map(r => {
    const b = [Infinity, -Infinity, Infinity, -Infinity]
    for (const p of r.line) { b[0] = Math.min(b[0], p[0]); b[1] = Math.max(b[1], p[0]); b[2] = Math.min(b[2], p[1]); b[3] = Math.max(b[3], p[1]) }
    return b
  })
  // the street point nearest (x, z), on a street the trucks may take that leads somewhere: { id, s, p, d }
  function snap(x, z, accept = () => true) {
    let best = null
    for (let k = 0; k < joined.length; k++) {
      const r = joined[k], b = boxes[k]
      if (best) { const dx = Math.max(b[0] - x, x - b[1], 0), dz = Math.max(b[2] - z, z - b[3], 0); if (dx * dx + dz * dz > best.d * best.d * (1 + SAME)) continue }
      if (!accept(r)) continue
      const q = nearOn(r, x, z)
      if (!best || q.d < best.d) best = { id: r.id, ...q }
    }
    return best
  }

  // the shortest way from a to b (each { id, s }: a point on a street). Returns the legs in order: { id, s0, s1 } along a
  // street, { ring: node, from, to } round a roundabout from one street to another; or null when there is none
  // (a, b: or an end of the motorway at the map's edge, one of ends.) A leg along the motorway, with its ramps, is { hop }
  // the way along street r at s, over TURN_SPAN of it going dir from s (coming in: from there to s)
  const along = (r, s, dir, into) => {
    const q = pointOn(r, s), o = pointOn(r, Math.max(0, Math.min(r.len, s + dir * TURN_SPAN))), l = Math.hypot(o[0] - q[0], o[1] - q[1]) || 1
    return into ? [(q[0] - o[0]) / l, (q[1] - o[1]) / l] : [(o[0] - q[0]) / l, (o[1] - q[1]) / l]
  }
  function way(a, b, e18 = true) {
    if ((!a.end && !usable.has(a.id)) || (!b.end && !usable.has(b.id))) return null
    // a search over the junctions each as reached along a street one way (a state: the junction's index, and the
    // street and direction it was reached by, so a turn back on itself costs what it should; -1 is b itself), each
    // reached at a cost and from a step
    const cost = new Map(), prev = new Map(), open = cheapest()
    const key = (k, step) => k === -1 ? '-1' : step.hop ? `${k}|hop` : `${k}|${step.id}|${step.s1 >= step.s0 ? 1 : -1}`
    const push = (k, c, step) => { if (bars.length && step.id && barred(bars, step.id, step.s0, step.s1)) return; const K = key(k, step); if (c < (cost.get(K) ?? Infinity)) { cost.set(K, c); prev.set(K, step); open.push(c, k, K) } }
    const ride = (k, c, from) => { if (e18) for (const h of hopsAt.get(k) ?? []) if (h.b.foot) push(h.b.k, c + h.cost, { hop: h, from }); else if (h.b === b.end) push(-1, c + h.cost, { hop: h, from }) }
    if (a.end) ride(a.end, 0, null)
    else for (const j of at.get(a.id)) push(j.k, Math.abs(j.s - a.s) * weight(a.id), { id: a.id, s0: a.s, s1: j.s, from: null })
    if (!a.end && a.id === b.id) push(-1, Math.abs(b.s - a.s) * weight(a.id), { id: a.id, s0: a.s, s1: b.s, from: null })
    while (open.size) {
      const [c, k, K] = open.pop()
      if (c > (cost.get(K) ?? Infinity)) continue
      if (k === -1) break
      const n = nodeOf(k), inn = prev.get(K)
      ride(k, c, K)
      // (the way it came in: along its street, which way)
      // (over TURN_SPAN of it, not where a street bends into the junction at its last few units)
      const din = !inn.hop && byId.get(inn.id) ? along(byId.get(inn.id), inn.s1, -Math.sign(inn.s1 - inn.s0 || 1), true) : null
      for (const m of n.m) {
        if (!usable.has(m.id)) continue
        // (round a roundabout, the way on costs half its ring)
        const turn = n.ring ? Math.PI * ((n.ring.ro + n.ring.ri) / 2) * .5 : 0
        const w = weight(m.id), r = byId.get(m.id)
        // (a turn back sharper than TURN_BACK on to the way out, at a plain junction: one a truck can't make, taken
        // only when nothing else is near as short)
        const back = (s1) => {
          if (n.ring || !din || !r) return 0
          const dout = along(r, m.s, Math.sign(s1 - m.s || 1), false)
          return din[0] * dout[0] + din[1] * dout[1] < TURN_BACK_COS ? TURN_BACK_COST : 0
        }
        for (const j of at.get(m.id)) if (j.k !== k) push(j.k, c + turn + back(j.s) + Math.abs(j.s - m.s) * w, { id: m.id, s0: m.s, s1: j.s, from: K })
        if (m.id === b.id) push(-1, c + turn + back(b.s) + Math.abs(b.s - m.s) * w, { id: m.id, s0: m.s, s1: b.s, from: K })
      }
    }
    if (!prev.has('-1')) return null
    // back from b: the legs along the streets, and a roundabout's ring between two of them
    const legs = []
    for (let step = prev.get('-1'); step; step = step.from == null ? null : prev.get(step.from)) {
      legs.push(step.hop ? { hop: step.hop } : { id: step.id, s0: step.s0, s1: step.s1 })
      const k = step.from == null ? null : +step.from.split('|')[0]
      if (k != null && nodeOf(k).ring) legs.push({ ring: G.nodes[k], from: null, to: step.id })
    }
    legs.reverse()
    // (a street that runs in one side of a roundabout and out the other is ridden past it in one step above: taken apart
    // there, so the way goes round the ring and not straight over its island)
    for (let i = 0; i < legs.length; i++) {
      const l = legs[i], dir = Math.sign(l.s1 - l.s0)
      if (l.ring || l.hop) continue
      const j = at.get(l.id).filter(q => { const g = nodeOf(q.k).ring; return g && (q.s - l.s0) * dir > g.ro && (l.s1 - q.s) * dir > g.ro })
        .sort((p, q) => (p.s - q.s) * dir)[0]
      if (j) legs.splice(i, 1, { id: l.id, s0: l.s0, s1: j.s }, { ring: G.nodes[j.k], from: null, to: l.id }, { id: l.id, s0: j.s, s1: l.s1 })
    }
    // (a ring's way in: the street before it)
    for (let i = 0; i < legs.length; i++) if (legs[i].ring) legs[i].from = legs[i - 1]?.id ?? null
    return legs.filter(l => l.ring || l.hop || Math.abs(l.s1 - l.s0) > .01)
  }
  // the junctions along a street: how far along it each is, and the roundabout's outer radius there (0 for a plain one)
  const junctions = id => (at.get(id) ?? []).filter(j => j.k < G.nodes.length).map(j => ({ s: j.s, r: G.nodes[j.k].ring?.ro ?? 0 }))
  return { snap, way, roads: joined, junctions, ends, bars }
}

// a spur off a street at a right angle from its edge (the old board's tips: world/land.js spurOn): from the street point
// q, with its direction t, w wide, towards side (1 left of t, -1 right), len long. Returns [where it leaves the road, the
// far end]
export function spurFrom(q, t, w, side, len) {
  const n = [-t[1] * side, t[0] * side], A = [q[0] + n[0] * w / 2, q[1] + n[1] * w / 2]
  return [A, [A[0] + n[0] * len, A[1] + n[1] * len]]
}
// the street's direction at s
export function dirOn(r, s) {
  const a = pointOn(r, Math.max(0, s - 1)), b = pointOn(r, Math.min(r.len, s + 1)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
}
// A spur off the street nearest (x, z) to dry, open ground: towards `to` if that side is clear (clear(x, z): no water,
// road or house there), else the other side, else further along the street; room: the clear radius round its end.
// ok(sp): a last check of a spur that fits (whatever stands at its end, clear of the roads). Returns [a, b] or null.
// Never within gap of a junction along the street (a roundabout's ring further): a truck turning in, or queueing for the
// one tipping (26 short of the end plus three trucks behind it at 17 each), would stand in it.
export const JUNCTION_GAP = 75
export function spurNear(P, x, z, { to = null, len = 16, w = 5, clear, reach = 240, room = 12, gap = JUNCTION_GAP, ok = null }) {
  const near = P.snap(x, z)
  if (!near) return null
  const r = P.roads.find(q => q.id === near.id)
  // (clear from a few units off the road, where it has left the verge, to a little past its end, and all round the
  // turning patch and pile at its end, room radius across)
  const free = ([a, b]) => {
    for (let d = 5; d <= len + 6; d++) if (!clear(a[0] + (b[0] - a[0]) / len * d, a[1] + (b[1] - a[1]) / len * d)) return false
    for (let k = 0; k < 12; k++) for (const r of [room / 2, room]) if (!clear(b[0] + Math.cos(k * Math.PI / 6) * r, b[1] + Math.sin(k * Math.PI / 6) * r)) return false
    return true
  }
  for (let d = 0; d <= reach; d += 4) for (const s of d ? [near.s + d, near.s - d] : [near.s]) {
    if (s < 12 || s > r.len - 12 || nearJunction(P, r.id, s, gap)) continue
    const q = pointOn(r, s), t = dirOn(r, s)
    const pref = to ? (Math.sign((to[0] - q[0]) * -t[1] + (to[1] - q[1]) * t[0]) || 1) : 1
    for (const side of [pref, -pref]) { const sp = spurFrom(q, t, w, side, len); if (free(sp) && (!ok || ok(sp))) return sp }
  }
  return null
}

// A spur off the street nearest (x, z) down to the shore (wet(x, z): water) on the side towards `to`: open ground
// (clear) from the road's verge to where the water starts, which is between min and max out. Its far end is on the
// bank, a unit short of the water. Returns [a, b] or null.
export function shoreSpur(P, x, z, { to, clear, wet, w = 5, min = 18, max = 45, reach = 120, gap = JUNCTION_GAP }) {
  const near = P.snap(x, z)
  if (!near) return null
  const r = P.roads.find(q => q.id === near.id)
  for (let d = 0; d <= reach; d += 2) for (const s of d ? [near.s + d, near.s - d] : [near.s]) {
    if (s < 12 || s > r.len - 12 || nearJunction(P, r.id, s, gap)) continue
    const q = pointOn(r, s), t = dirOn(r, s)
    const side = Math.sign((to[0] - q[0]) * -t[1] + (to[1] - q[1]) * t[0]) || 1
    const n = [-t[1] * side, t[0] * side], A = [q[0] + n[0] * w / 2, q[1] + n[1] * w / 2]
    let shore = 0
    for (let k = 1; k <= max; k++) {
      const px = A[0] + n[0] * k, pz = A[1] + n[1] * k
      if (wet(px, pz)) { shore = k; break }
      // (the verge, a few units out, may be the road's own; the last units before the water are not open ground by
      // clear's measure, which keeps off the shore)
      if (k > 4 && !clear(px, pz) && !wet(px + n[0] * 3, pz + n[1] * 3)) break
    }
    if (shore >= min) return [A, [A[0] + n[0] * (shore - 1), A[1] + n[1] * (shore - 1)]]
  }
  return null
}

// whether s along street id is within gap of a junction on it (a roundabout's: of its ring)
export const nearJunction = (P, id, s, gap) => !!P.junctions?.(id).some(j => Math.abs(j.s - s) < gap + j.r)

// For the trucks and buses (planner's weight): the small streets, by OpenStreetMap's class (a farm road, a residential
// street, one with none), cost SMALL_COST times their length, so a big vehicle keeps to the main roads and takes a small
// one only where it must (its own yard's road, the last way in). roads: the streets ({ id, segs }), N: the network.
export const SMALL_CLS = ['unclassified', 'residential', 'service', 'track', 'living_street']
export const SMALL_COST = 4
export function smallStreets(roads, N) {
  const w = new Map()
  for (const r of roads) {
    const cls = r.segs?.map(id => N.segs[id]?.cls).filter(Boolean) ?? []
    // (a lot's own road, with no class, is as small; the motorway and its ramps aside)
    const small = cls.length ? cls.every(c => SMALL_CLS.includes(c)) : r.kind !== 'e18' && r.kind !== 'ramp'
    w.set(r.id, small ? SMALL_COST : 1)
  }
  return id => w.get(id) ?? 1
}

// For the trucks and buses (planner's weight and rates): the time a unit of each street takes at the street's speed limit
// (speeds.js; town stretches slower, so averaged along it every SAMPLE units) and the vehicle's top speed vmax, against a
// country road's (REF_KMH, so one is 1), times base (smallStreets: the small streets cost more whatever their limit). A
// longer way on faster roads wins where it is quicker. roads: the streets ({ id, line }), limit: (id, x, z) => km/h.
// Returns { weight, rates: { rate, ramp } } (the motorway's and its ramps', for motorway.js motorwayHops)
export const REF_KMH = 80, SAMPLE = 20
export function byLimit(roads, limit, vmax, base = () => 1) {
  const t = v => REF_KMH / Math.max(5, Math.min(v, vmax)), w = new Map()
  for (const r of roads) {
    const L = r.line
    let sum = 0, len = 0
    // (each piece of the line in steps of up to SAMPLE, each at its limit in its middle)
    for (let i = 1; i < L.length; i++) {
      const a = L[i - 1], b = L[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / SAMPLE))
      for (let k = 0; k < n; k++) { const u = (k + .5) / n; sum += d / n * t(limit(r.id, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)) }
      len += d
    }
    w.set(r.id, len ? sum / len : t(limit(r.id)))
  }
  return { weight: id => (w.get(id) ?? t(limit(id))) * base(id), rates: { rate: t(limit('e18')), ramp: t(limit('ramp')) } }
}
