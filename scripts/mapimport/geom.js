// Plane geometry for the map import (scripts/osm-import.js): no IO, no packages. Points are [x, z], x east, z south.

// twice the signed area of a ring (positive when it runs clockwise on a north-up map)
export function area2(R) {
  let a = 0
  for (let i = 0, n = R.length; i < n; i++) { const p = R[i], q = R[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1] }
  return a
}
export const ringArea = R => Math.abs(area2(R)) / 2
export function centroid(R) {
  let a = 0, x = 0, z = 0
  for (let i = 0, n = R.length; i < n; i++) {
    const p = R[i], q = R[(i + 1) % n], c = p[0] * q[1] - q[0] * p[1]
    a += c; x += (p[0] + q[0]) * c; z += (p[1] + q[1]) * c
  }
  if (Math.abs(a) < 1e-9) return [R.reduce((s, p) => s + p[0], 0) / R.length, R.reduce((s, p) => s + p[1], 0) / R.length]
  return [x / (3 * a), z / (3 * a)]
}
export function bounds(P) {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity
  for (const [x, z] of P) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z }
  return { x0, z0, x1, z1 }
}
export const lineLength = P => { let l = 0; for (let i = 1; i < P.length; i++) l += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return l }

// even-odd point in a polygon given as rings (an outer ring and its holes, or islands inside a sea)
export function inRings(rings, x, z) {
  let c = false
  for (const R of rings) for (let i = 0, n = R.length, j = n - 1; i < n; j = i++) {
    const a = R[i], b = R[j]
    if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c
  }
  return c
}

// Douglas-Peucker: drop the points that lie within `tol` of the line through their neighbours. A closed ring keeps
// at least a triangle.
export function simplify(P, tol, closed = false) {
  if (closed) {
    if (P.length < 5) return P
    // cut the ring at its two far points and simplify each half
    let k = 0, d = -1
    for (let i = 1; i < P.length; i++) { const e = (P[i][0] - P[0][0]) ** 2 + (P[i][1] - P[0][1]) ** 2; if (e > d) { d = e; k = i } }
    const a = simplify(P.slice(0, k + 1), tol), b = simplify([...P.slice(k), P[0]], tol)
    const out = [...a.slice(0, -1), ...b.slice(0, -1)]
    return out.length < 3 ? P.slice(0, 3) : out
  }
  if (P.length < 3) return P
  const keep = new Uint8Array(P.length), t2 = tol * tol, todo = [[0, P.length - 1]]
  keep[0] = keep[P.length - 1] = 1
  while (todo.length) {
    const [i, j] = todo.pop(), a = P[i], b = P[j], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz
    let far = -1, best = t2
    for (let k = i + 1; k < j; k++) {
      const p = P[k], t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2)) : 0
      const d = (p[0] - a[0] - t * dx) ** 2 + (p[1] - a[1] - t * dz) ** 2
      if (d > best) { best = d; far = k }
    }
    if (far > 0) { keep[far] = 1; todo.push([i, far], [far, j]) }
  }
  return P.filter((_, i) => keep[i])
}

// Sutherland-Hodgman: a ring cut to a rectangle. A ring that is not convex can come back with edges doubled along the
// rectangle's side, which fills the same under the even-odd rule.
export function clipRing(R, r) {
  const edges = [
    [p => p[0] >= r.x0, (a, b) => [r.x0, a[1] + (b[1] - a[1]) * (r.x0 - a[0]) / (b[0] - a[0])]],
    [p => p[0] <= r.x1, (a, b) => [r.x1, a[1] + (b[1] - a[1]) * (r.x1 - a[0]) / (b[0] - a[0])]],
    [p => p[1] >= r.z0, (a, b) => [a[0] + (b[0] - a[0]) * (r.z0 - a[1]) / (b[1] - a[1]), r.z0]],
    [p => p[1] <= r.z1, (a, b) => [a[0] + (b[0] - a[0]) * (r.z1 - a[1]) / (b[1] - a[1]), r.z1]],
  ]
  let P = R
  for (const [inside, cut] of edges) {
    if (!P.length) break
    const out = []
    for (let i = 0, n = P.length; i < n; i++) {
      const a = P[i], b = P[(i + 1) % n], ia = inside(a), ib = inside(b)
      if (ia) out.push(a)
      if (ia !== ib) out.push(cut(a, b))
    }
    P = out
  }
  return P.length >= 3 ? P : []
}

// a point between two, with whatever rides along (a height) carried too
const mixPt = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

// a line cut to a rectangle: the pieces inside it, each from where it comes in to where it goes out
export function clipLine(P, r) {
  const out = []
  let cur = null
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], dx = b[0] - a[0], dz = b[1] - a[1]
    let t0 = 0, t1 = 1, ok = true
    for (const [p, q] of [[-dx, a[0] - r.x0], [dx, r.x1 - a[0]], [-dz, a[1] - r.z0], [dz, r.z1 - a[1]]]) {
      if (p === 0) { if (q < 0) ok = false; continue }
      const t = q / p
      if (p < 0) { if (t > t1) ok = false; else if (t > t0) t0 = t } else { if (t < t0) ok = false; else if (t < t1) t1 = t }
    }
    if (!ok || t0 > t1) { cur = null; continue }
    const A = t0 > 0 ? mixPt(a, b, t0) : a, B = t1 < 1 ? mixPt(a, b, t1) : b
    if (!cur || t0 > 0) { cur = [A]; out.push(cur) }
    if (B[0] !== A[0] || B[1] !== A[1]) cur.push(B)
    if (t1 < 1) cur = null
  }
  return out.filter(l => l.length > 1)
}

// a line cut where it crosses the grid lines every `size`: pieces that each lie in one cell, the cut point shared
// (the same array) by the piece before and the piece after
export function splitAtGrid(P, size) {
  const out = []
  let cur = [P[0]]
  for (let i = 1; i < P.length; i++) {
    const a = P[i - 1], b = P[i], ts = []
    for (const k of [0, 1]) {
      const lo = Math.min(a[k], b[k]), hi = Math.max(a[k], b[k])
      for (let g = Math.floor(lo / size) * size + size; g < hi; g += size) if (g > lo) ts.push((g - a[k]) / (b[k] - a[k]))
    }
    ts.sort((u, v) => u - v)
    let last = 0
    for (const t of ts) {
      if (t - last < 1e-9 || 1 - t < 1e-9) continue
      const c = mixPt(a, b, t)
      cur.push(c); out.push(cur); cur = [c]; last = t
    }
    cur.push(b)
    // a point right on a grid line ends the piece too
    if (i < P.length - 1 && (b[0] % size === 0 || b[1] % size === 0)) { out.push(cur); cur = [b] }
  }
  if (cur.length > 1) out.push(cur)
  return out
}

const key = p => p[0] + ',' + p[1]
// Join lines end to end into chains. `directed` (coastlines): a line only follows one that ends where it starts.
// Otherwise (the members of a multipolygon) a line may be turned round to fit. A chain that closes is marked
// `.closed` and has no repeated last point.
export function assemble(lines, directed = false) {
  const at = new Map(), used = new Uint8Array(lines.length)
  const add = (k, i) => { const l = at.get(k); if (l) l.push(i); else at.set(k, [i]) }
  lines.forEach((l, i) => { add(key(l[0]), i); if (!directed) add(key(l[l.length - 1]), i) })
  const next = p => {
    for (const i of at.get(key(p)) || []) if (!used[i]) return i
    return -1
  }
  const out = []
  for (let s = 0; s < lines.length; s++) {
    if (used[s] || lines[s].length < 2) continue
    used[s] = 1
    let chain = [...lines[s]]
    const grow = () => {
      for (;;) {
        if (key(chain[0]) === key(chain[chain.length - 1]) && chain.length > 2) return true
        const i = next(chain[chain.length - 1])
        if (i < 0) return false
        used[i] = 1
        const l = lines[i], fwd = key(l[0]) === key(chain[chain.length - 1])
        const more = fwd ? l : [...l].reverse()
        for (let k = 1; k < more.length; k++) chain.push(more[k])
      }
    }
    let closed = grow()
    if (!closed) {
      // grow backwards from the start as well
      if (directed) {
        const ends = new Map()
        lines.forEach((l, i) => { if (!used[i]) add2(ends, key(l[l.length - 1]), i) })
        for (;;) {
          const c = (ends.get(key(chain[0])) || []).find(i => !used[i])
          if (c === undefined) break
          used[c] = 1
          chain = [...lines[c].slice(0, -1), ...chain]
          if (key(chain[0]) === key(chain[chain.length - 1])) { closed = true; break }
        }
      } else {
        chain.reverse()
        closed = grow()
      }
    }
    if (closed) { chain.pop(); chain.closed = true }
    out.push(chain)
  }
  return out
}
function add2(m, k, i) { const l = m.get(k); if (l) l.push(i); else m.set(k, [i]) }

// where a point on a rectangle's edge is, going clockwise from its north-west corner: 0 to 4
function along(p, r) {
  const W = r.x1 - r.x0, H = r.z1 - r.z0, e = 1e-6
  if (Math.abs(p[1] - r.z0) < e) return (p[0] - r.x0) / W
  if (Math.abs(p[0] - r.x1) < e) return 1 + (p[1] - r.z0) / H
  if (Math.abs(p[1] - r.z1) < e) return 2 + (r.x1 - p[0]) / W
  if (Math.abs(p[0] - r.x0) < e) return 3 + (r.z1 - p[1]) / H
  return -1
}
const CORNERS = r => [[r.x1, r.z0], [r.x1, r.z1], [r.x0, r.z1], [r.x0, r.z0]] // at 1, 2, 3 and 4 (= 0)

// The sea inside a rectangle from OpenStreetMap coastlines, which run with the land on their left and the water on
// their right. Returns rings for the even-odd rule: the sea's outlines (a coastline through the rectangle, closed
// clockwise along its edge) and the islands inside them. `land` says what a rectangle no coastline crosses is.
export function seaRings(coast, r, land = true) {
  const chains = assemble(coast.filter(l => l.length > 1), true)
  const islands = [], pieces = []
  for (const c of chains) {
    if (c.closed) {
      const b = bounds(c)
      if (b.x1 > r.x0 && b.x0 < r.x1 && b.z1 > r.z0 && b.z0 < r.z1) islands.push(clipRing(c, r))
      continue
    }
    for (const p of clipLine(c, r)) {
      const t0 = along(p[0], r), t1 = along(p[p.length - 1], r)
      if (t0 >= 0 && t1 >= 0) pieces.push({ p, t0, t1 }) // one that starts or stops inside is a gap in the data
    }
  }
  const rings = []
  if (!pieces.length) {
    // no shore crosses the edge: all sea round the islands, or all land (then the "islands" are lakes drawn as coast)
    if (!land) rings.push([[r.x0, r.z0], ...CORNERS(r).slice(0, 3)])
    return [...rings, ...islands.filter(i => i.length)]
  }
  const used = new Set()
  for (const first of pieces) {
    if (used.has(first)) continue
    const ring = []
    let cur = first
    for (;;) {
      used.add(cur)
      ring.push(...cur.p)
      // on along the edge, clockwise, to the next coastline that comes in
      let nxt = null, gap = Infinity
      for (const q of pieces) { let g = q.t0 - cur.t1; if (g <= 0) g += 4; if (g < gap) { gap = g; nxt = q } }
      const corners = CORNERS(r)
      for (let c = Math.floor(cur.t1) + 1; c < cur.t1 + gap; c++) ring.push(corners[(c - 1) % 4])
      if (nxt === first || used.has(nxt)) break
      cur = nxt
    }
    rings.push(ring)
  }
  return [...rings, ...islands.filter(i => i.length)]
}

// the polygons of a multipolygon's members: outer and inner lines joined into rings, as [outer, hole, …] each
export function multipolygon(outers, inners = []) {
  const O = assemble(outers).filter(c => c.closed && c.length > 2), I = assemble(inners).filter(c => c.closed && c.length > 2)
  const polys = O.map(o => [o])
  for (const h of I) {
    const k = O.findIndex(o => inRings([o], h[0][0], h[0][1]))
    if (k >= 0) polys[k].push(h)
  }
  return polys
}
