// Where the roads' asphalt lies, for what is laid beside it: the shoulders and verges (roadmesh.js) and the small roads
// (lanemesh.js) end at its edge. A junction's asphalt is a shape of its own (roadgeom.js: a node's fills), which the
// distance to the roads' edges (L.roadD) does not cover, so lanes ran on over a junction's mouth, and one road's verge
// lay in a strip across another's asphalt.
// No DOM, no three.js.
import { roadBeds } from './ground.js'
import { nearestOn, TYPES } from './roadgraph.js'
import { nodeTriangles, segShape } from './roadgeom.js'

const CELL = 4
const IN = .08                 // asphalt counts from this far in from its edge (what borders it is not on it)
const LOW = 1.6
const LEVEL = 1.6              // ... and only at about the height asked about: not a bridge's deck over it
const key = (i, j) => i * 100003 + j

// a set of triangles of asphalt: { add(a, b, c) with corners [x, z, y], at(x, z, y?): whether (x, z) lies on it (y: at
// about that height), any(x, z): the same, right out to its edge, near(x0, z0, x1, z1): whether any of it may lie in that box }
export function asphaltSet() {
  const cells = new Map()
  const hit = (x, z, y) => {
    const list = cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)))
    if (list) for (const [a, b, c, den] of list) {
      const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (z - c[1])) / den, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (z - c[1])) / den, w = 1 - u - v
      if (u >= -1e-6 && v >= -1e-6 && w >= -1e-6 && (y == null || Math.abs(u * a[2] + v * b[2] + w * c[2] - y) < LEVEL)) return true
    }
    return false
  }
  return {
    add(a, b, c) {
      const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
      if (Math.abs(den) < 1e-9) return
      const t = [a, b, c, den]
      for (let i = Math.floor(Math.min(a[0], b[0], c[0]) / CELL); i <= Math.floor(Math.max(a[0], b[0], c[0]) / CELL); i++)
        for (let j = Math.floor(Math.min(a[1], b[1], c[1]) / CELL); j <= Math.floor(Math.max(a[1], b[1], c[1]) / CELL); j++) {
          const k = key(i, j), list = cells.get(k)
          if (list) list.push(t); else cells.set(k, [t])
        }
    },
    at: (x, z, y) => hit(x, z, y) && hit(x - IN, z, y) && hit(x + IN, z, y) && hit(x, z - IN, y) && hit(x, z + IN, y),
    any: hit,
    near(x0, z0, x1, z1) {
      for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) if (cells.has(key(i, j))) return true
      return false
    },
  }
}
// a junction's asphalt (roadgeom.js nodeShape) put in a set
export function addFills(set, shape) {
  for (const t of nodeTriangles(shape)) set.add(...t)
}
// whether a junction's asphalt lies at (x, z), as the roads are now (L: roads.js): for what grows and lies on the ground,
// kept off the roads by the distance to their edges, which does not cover a wide mouth's middle (K42: grain grew there).
// changed(): the roads have
export function fillsOf(L) {
  let set = null
  return {
    at(x, z) {
      if (!set) { set = asphaltSet(); for (const sh of Object.values(L.net.shapes)) addFills(set, sh) }
      return set.near(x, z, x, z) && set.any(x, z)
    },
    changed() { set = null },
  }
}
// a road's, by its samples (roadgeom.js segShape S): those within `within` units of any of the places (all: none given)
export function addRoad(set, S, places = null, within = 30) {
  const v = p => [p[0], p[2], p[1]], near = p => !places || places.some(q => Math.abs(q[0] - p.x) < within && Math.abs(q[1] - p.z) < within)
  for (let i = 1; i < S.length; i++) {
    if (!near(S[i])) continue
    const [a, b] = S[i - 1].row, [c, d] = S[i].row
    set.add(v(a), v(b), v(c)); set.add(v(b), v(d), v(c))
  }
}
// the unit normal [x, z] of a line of points at its k-th
export function normalAt(pts, k) {
  const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], x = b[0] - a[0], z = b[1] - a[1], l = Math.hypot(x, z) || 1
  return [-z / l, x / l]
}
// Which side of a kerb's line (pts: [x, z, y]) its asphalt is on: 1 along its normal, -1 against it. The side where more
// of the places beside it lie on some (set), or where that says nothing, the one middle (its fill's) is on. (By the
// middle alone a long corner down a sharp wedge came out the wrong way round: its verge on the asphalt, K7)
export function asphaltSide(pts, set, middle) {
  let sum = 0
  pts.forEach(([x, z, y], k) => { const n = normalAt(pts, k); sum += set.at(x + n[0] * .5, z + n[1] * .5, y) - set.at(x - n[0] * .5, z - n[1] * .5, y) })
  const m = pts.length >> 1, n = normalAt(pts, m)
  return Math.sign(sum) || ((middle[0] - pts[m][0]) * n[0] + (middle[1] - pts[m][1]) * n[1] < 0 ? -1 : 1)
}

// the roads by a dead end at (x, z) (list: every segment; P: its own points from the end): { pts, w } each, its own from
// OWN on, where it may come round again
const OWN = 10
// (worked out the first time it is asked for)
const once = f => { let v; return () => v ??= f() }
function nearLines(list, P, x, z) {
  const near = pts => pts.some(p => Math.hypot(p[0] - x, p[1] - z) < 20), out = []
  for (const s of list) {
    const w = TYPES[s.type]?.w ?? 5
    if (s.pts[0] !== P[0] && s.pts[s.pts.length - 1] !== P[0]) { if (near(s.pts)) out.push({ pts: s.pts, w }); continue }
    let at = 0
    const rest = P.filter((p, i) => { if (i) at += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]); return at > OWN })
    if (rest.length > 1 && near(rest)) out.push({ pts: rest, w })
  }
  return out
}

// Whether (x, z) lies by a junction on the ground, within its roads' widths but outside the asphalt drawn there: the
// distances go round each road's end at the node, where the junction's edge runs straight from one road to the next (K119:
// a lane stopped a unit short of it). Each junction's asphalt is put together the first time it is asked for
function cutCorners(L) {
  const { shapes, N } = L.net, C = 32, cells = new Map(), key = (i, j) => i * 100003 + j
  const arms = {}
  for (const s of Object.values(N.segs)) for (const id of [s.a, s.b]) arms[id] = (arms[id] ?? 0) + 1
  for (const [nid, sh] of Object.entries(shapes)) {
    const nd = N.nodes[nid]
    // (not a bend of two roads: there the asphalt may cut across even the roads' middle, and the lanes keep to the roads)
    if (!sh.fills?.length || !(arms[nid] > 2) || nd?.kind !== 'plain' || nd.y - L.height(nd.x, nd.z) > 1.4) continue
    const J = { nid, nd, r: Math.max(...sh.fills.flatMap(f => f.pts.map(([x, z]) => Math.hypot(x - nd.x, z - nd.z)))), set: null, by: null }
    for (let i = Math.floor((nd.x - J.r) / C); i <= Math.floor((nd.x + J.r) / C); i++) for (let j = Math.floor((nd.z - J.r) / C); j <= Math.floor((nd.z + J.r) / C); j++) {
      const k = key(i, j)
      if (!cells.has(k)) cells.set(k, [])
      cells.get(k).push(J)
    }
  }
  let boxes = null
  const lay = J => {
    boxes ??= Object.values(N.segs).map(s => { const X = s.pts.map(p => p[0]), Z = s.pts.map(p => p[1]); return [s, Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)] })
    const { x, z } = J.nd, far = J.r + 12
    J.set = asphaltSet(); J.by = []
    addFills(J.set, shapes[J.nid])
    for (const [s, x0, x1, z0, z1] of boxes) {
      if (x < x0 - far || x > x1 + far || z < z0 - far || z > z1 + far) continue
      if (s.a === J.nid || s.b === J.nid) addRoad(J.set, segShape(N, s.id, shapes).S, [[x, z]], J.r + 6)
      // (another road close by has asphalt of its own there, but not one up on a bridge)
      else if (s.pts.some(p => Math.hypot(p[0] - x, p[1] - z) < far && !(p[2] - L.height(p[0], p[1]) > 1.4))) J.by.push({ pts: s.pts, w: TYPES[s.type]?.w ?? 5 })
    }
  }
  return (x, z) => {
    for (const J of cells.get(key(Math.floor(x / C), Math.floor(z / C))) ?? []) {
      if (Math.hypot(x - J.nd.x, z - J.nd.z) > J.r) continue
      if (!J.set) lay(J)
      if (!J.set.any(x, z) && !J.by.some(b => nearestOn(b.pts, [x, z]).d < b.w / 2)) return true
    }
    return false
  }
}

// whether any asphalt lies at (x, z), as the roads are now (L: roads.js; rings: the roundabouts' nodes): for the small
// roads, which end at its edge (lanemesh.js). L.roadD is 0 all over a road and never less, and counts bridges' decks too;
// L.beds has only the roads on the ground, so a lane under a bridge is left whole
export function asphaltOn(L, rings) {
  const fills = asphaltSet(), { shapes, N: { segs, nodes } } = L.net, at = new Map()
  for (const sh of Object.values(shapes)) addFills(fills, sh)
  // (a junction's only where it lies on the ground: not one up on a bridge that the lane runs under)
  // (a dead end is cut square, where the distances above go round it: a lane that carries straight on from one starts
  // at the road, not half its width off, K97; not where another road lies there. Its place, and the way on past it)
  for (const s of Object.values(segs)) for (const [nid, P] of [[s.a, s.pts], [s.b, [...s.pts].reverse()]]) at.set(nid, at.has(nid) ? null : P)
  const ends = [], list = Object.values(segs)
  for (const [nid, P] of at) if (P && ['end', 'plain'].includes(nodes[nid]?.kind)) {
    const [x, z] = P[0], q = P.find(p => Math.hypot(p[0] - x, p[1] - z) > .5)
    if (q) { const l = Math.hypot(x - q[0], z - q[1]); ends.push([x, z, (x - q[0]) / l, (z - q[1]) / l, once(() => nearLines(list, P, x, z))]) }
  }
  const past = (x, z) => ends.some(([ex, ez, dx, dz, by]) => { const px = x - ex, pz = z - ez, u = px * dx + pz * dz; return u > 0 && u < 6 && Math.abs(px * dz - pz * dx) < 6 && !by().some(b => nearestOn(b.pts, [x, z]).d < b.w / 2) })
  // (a small road that a dirt road's end narrows to runs on under the end, which fades out over it: roadends.js)
  const tips = Object.values(nodes).filter(nd => nd.over), tip = (x, z) => tips.some(nd => Math.hypot(nd.x - x, nd.z - z) < nd.over + .5)
  const cut = cutCorners(L)
  // (by the roads that lie on the ground alone: L.beds has the junctions' wide pads too, which L.roadD, 0 under a bridge's deck, let
  // through there. LOW: how far over the ground as drawn one may stand and still count, at a bridge's foot)
  const low = roadBeds(L.roads, 1, (x, z) => L.height(x, z) + LOW)
  const on = (x, z) => (L.roadD(x, z) <= 0 && L.beds.distAt(x, z) <= 0 && low.distAt(x, z) <= 0 && !past(x, z) && !tip(x, z) && !cut(x, z)) || fills.at(x, z, L.height(x, z)) || rings.some(n => Math.abs(n.x - x) < n.ring.ro && Math.hypot(n.x - x, n.z - z) < n.ring.ro)
  // whether the road nearest (x, z) has asphalt: a dirt road's edge has none to blend into
  const bare = r => ['grus', 'sten'].includes(segs[r.segs?.[0]]?.type), some = b => roadBeds(L.roads.filter(r => bare(r) === b), 12)
  let dirt = null, tar = null
  on.paved = (x, z) => { dirt ??= some(true); tar ??= some(false); return tar.distAt(x, z) <= dirt.distAt(x, z) }
  return on
}

// A mesh with what lies on the asphalt cut away, along its edge: attrs: [[array, size], …], the first the places; idx.
// at(x, z, y), near(x0, z0, x1, z1): an asphaltSet's. → { arrays, idx }, or null when nothing was cut
const DEPTH = 2, LONG = 1.2
export function cutAway(attrs, idx, { at, near }) {
  const P = attrs[0][0], n0 = P.length / 3
  const read = i => { const v = []; for (const [arr, s] of attrs) for (let k = 0; k < s; k++) v.push(arr[i * s + k]); return v }
  const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t), on = v => at(v[0], v[2], v[1])
  const extra = [], out = []
  let cut = false
  const put = v => (extra.push(v), n0 + extra.length - 1)
  // (the point where a, off the asphalt, to b, on it, crosses its edge)
  const edge = (a, b) => { let lo = 0, hi = 1; for (let k = 0; k < 9; k++) { const m = (lo + hi) / 2; if (on(mix(a, b, m))) hi = m; else lo = m } return mix(a, b, lo) }
  const part = (a, b, c, depth) => {
    const f = [on(a), on(b), on(c)], ab = mix(a, b, .5), bc = mix(b, c, .5), ca = mix(c, a, .5), n = f[0] + f[1] + f[2]
    const inner = [ab, bc, ca, mix(ab, c, 1 / 3)].map(on), m = inner.filter(Boolean).length
    if (n === 3 && m === 4) return
    if (n || m) {
      const longest = Math.max(Math.hypot(a[0] - b[0], a[2] - b[2]), Math.hypot(b[0] - c[0], b[2] - c[2]), Math.hypot(c[0] - a[0], c[2] - a[2]))
      if (depth < DEPTH && (longest > LONG || n === 0 || n === 3)) {
        part(a, ab, ca, depth + 1); part(ab, b, bc, depth + 1); part(ca, bc, c, depth + 1); part(ab, bc, ca, depth + 1)
        return
      }
      if (n === 3) return
      if (n) {
        // (turned so that the odd one out comes first)
        const k = n === 1 ? f.indexOf(true) : f.indexOf(false), [p, q, r] = [[a, b, c], [b, c, a], [c, a, b]][k]
        if (n === 2) out.push(put(p), put(edge(p, q)), put(edge(p, r)))
        else { const x = put(edge(q, p)), y = put(edge(r, p)), qi = put(q), ri = put(r); out.push(x, qi, ri, x, ri, y) }
        return
      }
    }
    out.push(put(a), put(b), put(c))
  }
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i], idx[i + 1], idx[i + 2]], X = [a, b, c].map(k => P[k * 3]), Z = [a, b, c].map(k => P[k * 3 + 2])
    if (near(Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z))) {
      const va = read(a), vb = read(b), vc = read(c), was = extra.length, len = out.length
      part(va, vb, vc, 0)
      // (whole after all: as it was)
      if (extra.length === was + 3 && out.length === len + 3 && extra[was] === va && extra[was + 1] === vb && extra[was + 2] === vc) { extra.length = was; out.length = len } else { cut = true; continue }
    }
    out.push(a, b, c)
  }
  if (!cut) return null
  let o = 0
  const arrays = attrs.map(([arr, s]) => {
    const A = new Float32Array(arr.length + extra.length * s)
    A.set(arr)
    extra.forEach((v, i) => { for (let k = 0; k < s; k++) A[arr.length + i * s + k] = v[o + k] })
    o += s
    return A
  })
  return { arrays, idx: out }
}
