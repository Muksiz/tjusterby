// The motorway as the trucks and buses take it: its line, and its ramps on and off (one way each), worked out from the
// streets as drawn (roadgraph.js streets; the traffic graph leaves the ramps out). ways.js planner plans over it and
// fleet.js streetWays makes the pieces of a route from it. No three.js.
import { lerp, smooth } from './geo.js'
import { TYPES } from './roadgraph.js'

// the lane's middle out from the motorway's (roadgraph.js TYPES.motorvag: the right one of its two, which the trucks and
// buses keep to), how far a vehicle takes to ease between it and a ramp's tip, the least it drives between two ramps, and
// what a unit of motorway costs the planner against a main road's (they go faster there), with what a ramp on and off
// cost on top (HOP: not worth it for a short way)
export const LANE = TYPES.motorvag.lane, EASE = 26, LEAST = 60, COST = .6, HOP = 40

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const measure = line => { const s = [0]; for (let i = 1; i < line.length; i++) s.push(s[i - 1] + dist(line[i], line[i - 1])); return s }
// the nearest point of a line to p: { s, d, side: 1 if p is to its right going along it, -1 to its left }
function nearest(line, s, p) {
  let best = { d: Infinity }
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz
    const u = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2)) : 0
    const d = Math.hypot(p[0] - a[0] - dx * u, p[1] - a[1] - dz * u)
    if (d < best.d) best = { d, s: s[i] + Math.sqrt(l2) * u, side: dx * (p[1] - a[1]) - dz * (p[0] - a[0]) > 0 ? 1 : -1, t: [dx / (Math.sqrt(l2) || 1), dz / (Math.sqrt(l2) || 1)] }
  }
  return best
}
// the point s along a line, with its height y and direction t
function at(M, s) {
  let i = 0, j = M.s.length - 1
  while (j - i > 1) { const m = (i + j) >> 1; if (M.s[m] <= s) i = m; else j = m }
  const a = M.line[i], b = M.line[j], l = (M.s[j] - M.s[i]) || 1, u = Math.max(0, Math.min(1, (s - M.s[i]) / l))
  return { x: lerp(a[0], b[0], u), z: lerp(a[1], b[1], u), y: lerp(a.y, b.y, u), t: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }
}

// roads: the streets ({ id, kind, line: [[x, z] with y] }, as L.roads or streetNet's). edge(p): whether p is at the map's
// edge. Returns { lines: [{ line, s, len }] (the motorway's streets joined end to end), ramps: [{ id, M (its line), m (how far
// along it its tip is), off (how far out), dir (1 along the line, -1 against), on (an entrance, else an exit), pts (the way
// it is driven), len, foot: { id, s } (the street it meets) }], ends: [{ M, s, p, dir (the way that leaves the map) }] }
export function motorwayOf(roads, edge = () => true) {
  const left = roads.filter(r => r.kind === 'e18').map(r => r.line), lines = []
  while (left.length) {
    let line = [...left.shift()]
    for (let found = true; found;) {
      found = false
      for (let i = 0; i < left.length; i++) {
        const l = left[i], end = line.at(-1), start = line[0]
        const add = dist(end, l[0]) < 1 ? [line, l] : dist(end, l.at(-1)) < 1 ? [line, [...l].reverse()] : dist(start, l.at(-1)) < 1 ? [l, line] : dist(start, l[0]) < 1 ? [[...l].reverse(), line] : null
        if (!add) continue
        line = [...add[0], ...add[1].slice(1)]; left.splice(i, 1); found = true; break
      }
    }
    const s = measure(line)
    lines.push({ line, s, len: s.at(-1) })
  }
  const streets = roads.filter(r => r.kind === 'road').map(r => ({ id: r.id, line: r.line, s: measure(r.line) })), ramps = []
  const slips = roads.filter(r => r.kind === 'ramp')
  // (a ramp that joins another one: its line on along that one, to each end of it)
  const on = r => slips.filter(o => o !== r).flatMap(o => [0, -1].flatMap(e => {
    const q = nearest(o.line, measure(o.line), r.line.at(e)), i = q.d < 1 ? measure(o.line).findIndex(v => v > q.s) : -1
    if (i < 1 || dist(r.line.at(e), o.line[0]) < 1 || dist(r.line.at(e), o.line.at(-1)) < 1) return []
    const own = e ? r.line : [...r.line].reverse()
    return [[...own, ...o.line.slice(i)], [...own, ...o.line.slice(0, i).reverse()]].map(l => [...l].reverse())
  }))
  for (const r of slips) {
    for (const pts of [r.line, [...r.line].reverse(), ...on(r)]) {
      // (from its tip beside the motorway to its foot on a street: none for one that leads nowhere)
      const tip = pts[0], end = pts.at(-1)
      const [M, q] = lines.map(M => [M, nearest(M.line, M.s, tip)]).sort((a, b) => a[1].d - b[1].d)[0] ?? []
      if (!M || q.d > 8) continue
      const f = streets.map(S => ({ id: S.id, ...nearest(S.line, S.s, end) })).sort((a, b) => a.d - b.d)[0]
      if (!f || f.d > 1.5) continue
      // (right-hand traffic: the side it is on says which way the traffic beside it goes, and whether it leaves that
      // way or comes in from behind)
      const far = pts[Math.min(pts.length - 1, 8)], out = ((far[0] - tip[0]) * q.t[0] + (far[1] - tip[1]) * q.t[1]) * q.side > 0
      ramps.push({ id: r.id, M, m: q.s, off: q.d, dir: q.side, on: !out, pts: out ? pts : [...pts].reverse(), len: measure(pts).at(-1), foot: { id: f.id, s: f.s } })
      break
    }
  }
  const ends = lines.flatMap(M => [[0, -1], [M.len, 1]].map(([s, dir]) => ({ M, s, dir, p: s ? M.line.at(-1) : M.line[0] }))).filter(e => edge(e.p))
  return { lines, ramps, ends }
}

// the ways along the motorway: from each ramp on (or the map's edge) to each ramp off (or edge) ahead of it on its side:
// [{ a, b (a ramp, or an end), M, dir, len, cost }]. rate: what a unit along the motorway costs (COST, or its time against
// a main road's: ways.js byLimit), ramp: a unit of ramp's
export function motorwayHops({ ramps, ends }, { rate = COST, ramp: rampRate = 1 } = {}) {
  const out = [], starts = [...ramps.filter(r => r.on).map(r => ({ r, M: r.M, s: r.m, dir: r.dir })), ...ends.map(e => ({ r: e, M: e.M, s: e.s, dir: -e.dir }))]
  const stops = [...ramps.filter(r => !r.on).map(r => ({ r, M: r.M, s: r.m, dir: r.dir })), ...ends.map(e => ({ r: e, M: e.M, s: e.s, dir: e.dir }))]
  for (const a of starts) for (const b of stops) {
    const d = (b.s - a.s) * a.dir
    if (a.M !== b.M || a.dir !== b.dir || d < LEAST || (!a.r.foot && !b.r.foot)) continue
    const ramp = (a.r.foot ? a.r.len : 0) + (b.r.foot ? b.r.len : 0)
    out.push({ a: a.r, b: b.r, M: a.M, dir: a.dir, s0: a.s, s1: b.s, len: d + ramp, cost: d * rate + ramp * rampRate + HOP })
  }
  return out
}

// the pieces (infra.js route) of one: down the ramp, out into the lane, along it, and off again. The motorway's points are
// laid out in the lane (lane 0), eased out from one ramp's tip and in to the other's
export function hopPieces({ a, b, M, dir, s0, s1 }) {
  const ramp = r => r.foot ? [['ramp' + r.id, { pts: r.pts }, null, 0]] : [], len = Math.abs(s1 - s0), n = Math.ceil(len / 2), pts = []
  for (let i = 0; i <= n; i++) {
    const d = len * i / n, q = at(M, s0 + dir * d)
    let o = LANE
    if (a.foot) o = lerp(a.off, o, smooth(0, EASE, d))
    if (b.foot) o = lerp(b.off, o, smooth(0, EASE, len - d))
    pts.push(Object.assign([q.x - q.t[1] * dir * o, q.z + q.t[0] * dir * o], { y: q.y }))
  }
  return [...ramp(a), ['e18', { pts }, null, 0], ...ramp(b)]
}
