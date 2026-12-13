// Finding the way on the map (issue #142), with no three.js, for the tests. The old board writes its trucks'
// routes by hand, road by road (world/infra.js); this map has hundreds of streets, so a truck's way from one place to
// another is the shortest along them, through the traffic graph's junctions and round its roundabouts.
import { wayOk } from './roadgraph.js'

// how far along a street (its line and the length at each point, s) its point nearest (x, z) is: { s, p, d }
export function nearOn(r, x, z) {
  let best = { s: 0, p: r.line[0], d: Infinity }
  for (let i = 0; i < r.line.length - 1; i++) {
    const a = r.line[i], b = r.line[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz
    const u = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)) : 0
    const px = a[0] + dx * u, pz = a[1] + dz * u, d = Math.hypot(x - px, z - pz)
    if (d < best.d) best = { s: r.s[i] + (r.s[i + 1] - r.s[i]) * u, p: [px, pz], d }
  }
  return best
}
// the point at s along a street
export function pointOn(r, s) {
  s = Math.max(0, Math.min(r.len, s))
  let i = 0
  while (i < r.s.length - 2 && r.s[i + 1] < s) i++
  const a = r.line[i], b = r.line[i + 1], u = (s - r.s[i]) / ((r.s[i + 1] - r.s[i]) || 1)
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]
}

// G: the traffic graph (world/roadgraph.js net.graph: nodes, each with its streets m [{ id, s }], and roads by id, each
// with its line, s, len). ok(road): the streets the trucks may take (by default not the motorway; the game's fleets may,
// by its ramps: world/index.js). weight(id): how much a unit along that street costs (1: as long as it is; more keeps the way off it where
// another does, smallStreets; byTime: by the time it takes). Returns { snap, way }.
export function planner(G, { ok = r => r.kind !== 'e18', weight = () => 1 } = {}) {
  const roads = Object.values(G.roads).filter(ok)
  const usable = new Set(roads.map(r => r.id))
  // each junction's streets, and each street's junctions in order along it
  const at = new Map(roads.map(r => [r.id, []]))
  G.nodes.forEach((n, k) => { for (const m of n.m) if (usable.has(m.id)) at.get(m.id).push({ s: m.s, k }) })
  for (const l of at.values()) l.sort((a, b) => a.s - b.s)
  // the streets joined to the most others (a street off on its own, its ends dead or at the motorway, leads nowhere):
  // the points the trucks go to are snapped onto these
  const comp = new Map()
  {
    let c = 0
    for (const r of roads) {
      if (comp.has(r.id)) continue
      const st = [r.id]; comp.set(r.id, ++c)
      while (st.length) for (const j of at.get(st.pop())) for (const m of G.nodes[j.k].m) if (usable.has(m.id) && !comp.has(m.id)) { comp.set(m.id, c); st.push(m.id) }
    }
  }
  const size = new Map(); for (const c of comp.values()) size.set(c, (size.get(c) ?? 0) + 1)
  const main = [...size].sort((a, b) => b[1] - a[1])[0]?.[0]
  const joined = roads.filter(r => comp.get(r.id) === main)

  // the street point nearest (x, z), on a street the trucks may take that leads somewhere: { id, s, p, d }
  function snap(x, z, accept = r => r.kind !== 'e18' && r.kind !== 'ramp') {
    let best = null
    for (const r of joined) {
      if (!accept(r)) continue
      const q = nearOn(r, x, z)
      if (!best || q.d < best.d) best = { id: r.id, ...q }
    }
    return best
  }

  // the shortest way from a to b (each { id, s }: a point on a street). Returns the legs in order: { id, s0, s1 } along a
  // street, { ring: node, from, to } round a roundabout from one street to another; or null when there is none. The
  // search is over how a vehicle comes to each junction (k|id|dir: junction k, along street id, heading dir along it),
  // so it keeps to the one-way ramps and joins and leaves the motorway on its own side (roadgraph.js wayOk), and never
  // turns back along the street it came by
  function way(a, b) {
    if (!usable.has(a.id) || !usable.has(b.id)) return null
    const cost = new Map(), prev = new Map(), open = [], R = G.roads, END = 'end'
    const push = (key, c, step) => { if (c < (cost.get(key) ?? Infinity)) { cost.set(key, c); prev.set(key, step); open.push([c, key]) } }
    // (from s along street id heading dir, come from: on to each junction that way, and to b if it lies that way)
    const along = (id, s, dir, c, from, node) => {
      if (!wayOk(R, node, from && { id: from.id, dir: from.dir }, { id, dir })) return
      const w = weight(id)
      for (const j of at.get(id)) if ((j.s - s) * dir > .01) push(`${j.k}|${id}|${dir}`, c + (j.s - s) * dir * w, { id, s0: s, s1: j.s, from: from?.key ?? null })
      if (id === b.id && (b.s - s) * dir >= 0) push(END, c + (b.s - s) * dir * w, { id, s0: s, s1: b.s, from: from?.key ?? null })
    }
    for (const dir of [1, -1]) along(a.id, a.s, dir, 0, null, null)
    while (open.length) {
      open.sort((p, q) => q[0] - p[0])
      const [c, key] = open.pop()
      if (c > (cost.get(key) ?? Infinity)) continue
      if (key === END) break
      const [ks, inId, ds] = key.split('|'), k = +ks, inDir = +ds, n = G.nodes[k]
      const sIn = prev.get(key).s1
      // (round a roundabout, the way on costs half its ring)
      const turn = n.ring ? Math.PI * ((n.ring.ro + n.ring.ri) / 2) * .5 : 0
      for (const m of n.m) {
        if (!usable.has(m.id)) continue
        for (const dir of [1, -1]) {
          // (not back the way it came)
          if (m.id === inId && Math.abs(m.s - sIn) < 1 && dir === -inDir) continue
          along(m.id, m.s, dir, c + (m.id === inId && Math.abs(m.s - sIn) < 1 ? 0 : turn), { key, id: inId, dir: inDir }, n)
        }
      }
    }
    if (!prev.has(END)) return null
    // back from b: the legs along the streets, and a roundabout's ring between two of them
    const legs = []
    for (let step = prev.get(END); step; step = step.from == null ? null : prev.get(step.from)) {
      legs.push({ id: step.id, s0: step.s0, s1: step.s1 })
      if (step.from != null) { const n = G.nodes[+step.from.split('|')[0]]; if (n.ring) legs.push({ ring: n, from: null, to: step.id }) }
    }
    legs.reverse()
    // (a ring's way in: the street before it)
    for (let i = 0; i < legs.length; i++) if (legs[i].ring) legs[i].from = legs[i - 1]?.id ?? null
    // (on along the same street through a junction: one leg)
    const out = []
    for (const l of legs) { const p = out.at(-1); if (p && !p.ring && !l.ring && p.id === l.id && Math.abs(p.s1 - l.s0) < .01 && Math.sign(p.s1 - p.s0) === Math.sign(l.s1 - l.s0)) p.s1 = l.s1; else out.push({ ...l }) }
    return out.filter(l => l.ring || Math.abs(l.s1 - l.s0) > .01)
  }
  // the junctions along a street: how far along it each is, and the roundabout's outer radius there (0 for a plain one)
  const junctions = id => (at.get(id) ?? []).map(j => ({ s: j.s, r: G.nodes[j.k].ring?.ro ?? 0 }))
  // (the same over the streets that can be driven both ways, none one-way: for a vehicle that drives its way back along
  // itself, as the dump trucks do; the motorway, only reached by the ramps, with them)
  let both = null
  const twoWay = () => both ??= planner(G, { ok: r => ok(r) && !r.oneway, weight })
  return { snap, way, roads: joined, junctions, twoWay }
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
// Returns [a, b] or null.
// Never within gap of a junction along the street (a roundabout's ring further): a truck turning in, or queueing for the
// one tipping (26 short of the end plus three trucks behind it at 17 each), would stand in it.
export const JUNCTION_GAP = 75
export function spurNear(P, x, z, { to = null, len = 16, w = 5, clear, reach = 240, room = 12, gap = JUNCTION_GAP }) {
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
    for (const side of [pref, -pref]) { const sp = spurFrom(q, t, w, side, len); if (free(sp)) return sp }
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
// A street's cost per unit by the time it takes to drive (TIME_REF km/h: a unit's cost 1), at its speed limit (limit(id),
// L.speedLimit) or the vehicle's top speed (top, a truck's), times weight(id) (smallStreets): so the way may be longer
// where it is faster, the motorway's
export const TIME_REF = 50
export const byTime = (weight, limit, top = 80) => id => weight(id) * TIME_REF / Math.min(limit(id) || TIME_REF, top)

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
