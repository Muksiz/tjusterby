// Geometry helpers shared by the 3D world: map units are used directly as world units,
// map x -> world x, map y -> world z (north is -z), heights in world y.

export const BOARD = { x0: -80, x1: 1120, z0: -80, z1: 880 } // the old board's (scale.js)
// The map (index.js, issue #136) is a bigger board than the old one the game's data is written for: it sets the board's
// rectangle once, before anything is built.
export function setBoard(r) { Object.assign(BOARD, { x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1 }) }

export function rng(seed) {
  let s = seed % 2147483647
  if (s <= 0) s += 2147483646
  const r = () => (s = s * 16807 % 2147483647) / 2147483647
  r.range = (a, b) => a + (b - a) * r()
  r.pick = a => a[Math.floor(r() * a.length)]
  r.int = (a, b) => Math.floor(a + (b - a + 1) * r())
  return r
}

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
export const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
// Evaluate every column (1..n-1) of keyframe table `rows` ([time, ...vals]) at `t`,
// eased through the rows with no overshoot (monotone cubic Hermite). Reuses `out`.
export function curveAt(rows, t, out = []) {
  let i = 0
  while (i < rows.length - 2 && t > rows[i + 1][0]) i++
  const a = rows[i], b = rows[i + 1], h = b[0] - a[0], u = clamp((t - a[0]) / h, 0, 1), v = 1 - u
  const slope = (j, c) => {
    if (j === 0 || j === rows.length - 1) return 0
    const p = rows[j - 1], q = rows[j], r = rows[j + 1], d0 = (q[c] - p[c]) / (q[0] - p[0]), d1 = (r[c] - q[c]) / (r[0] - q[0])
    return d0 * d1 <= 0 ? 0 : 2 * d0 * d1 / (d0 + d1)
  }
  for (let c = 1; c < a.length; c++) out[c] = a[c] * v * v * (1 + 2 * u) + b[c] * u * u * (3 - 2 * u) + h * u * v * (slope(i, c) * v - slope(i + 1, c) * u)
  return out
}
// the small rise and fall of rough ground at (x, z), about -1..1
export const lump = (x, z) => Math.sin(x * .71 + z * .43) * .5 + Math.sin(x * .33 - z * .87 + 2) * .5
// how far (x, z) is from the walls of house h ({ x, z, w, d, a }), 0 inside
export function offWalls(h, x, z) {
  const c = Math.cos(h.a), s = Math.sin(h.a), dx = x - h.x, dz = z - h.z
  return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - h.w / 2), Math.max(0, Math.abs(dx * s + dz * c) - h.d / 2))
}

// ---------- curves ----------
// Uniform Catmull-Rom through the points (same curve as the old SVG map), sampled about every `step` units.
export function sampleCurve(pts, step = 2, closed = false) {
  const n = pts.length, out = []
  const get = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)]
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2)
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    const m = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step))
    for (let k = 0; k < m; k++) {
      const t = k / m, it = 1 - t
      const a = it * it * it, b = 3 * it * it * t, c = 3 * it * t * t, d = t * t * t
      out.push([a * p1[0] + b * c1[0] + c * c2[0] + d * p2[0], a * p1[1] + b * c1[1] + c * c2[1] + d * p2[1]])
    }
  }
  if (!closed) out.push([...pts[n - 1]])
  return out
}

// Keep the longest run of points that stays inside the board (with a margin).
export function clipToBoard(P, m = 1) {
  let best = [], cur = []
  const inside = ([x, z]) => x >= BOARD.x0 + m && x <= BOARD.x1 - m && z >= BOARD.z0 + m && z <= BOARD.z1 - m
  for (const p of P) {
    if (inside(p)) cur.push(p)
    else { if (cur.length > best.length) best = cur; cur = [] }
  }
  return cur.length > best.length ? cur : best
}

// Slice a sampled polyline between the samples nearest to a and b (reversed if needed).
export function slicePolyline(P, a, b) {
  const near = q => { let bi = 0, bd = 1e18; P.forEach((p, i) => { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; if (d < bd) { bd = d; bi = i } }); return bi }
  const i = near(a), j = near(b)
  return i <= j ? P.slice(i, j + 1) : P.slice(j, i + 1).reverse()
}

// Points where two polylines cross. (Most pairs asked for are nowhere near each other: A's pieces outside B's box, with
// BOX_PAD to spare for rounding, are passed over, and so are B's pieces beside A's piece.)
const BOX_PAD = 1e-3
export function crossings(A, B) {
  const out = []
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
  for (let j = 0; j < B.length; j++) {
    const x = B[j][0], z = B[j][1]
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (z < z0) z0 = z
    if (z > z1) z1 = z
  }
  for (let i = 1; i < A.length; i++) {
    const ax = A[i - 1][0], az = A[i - 1][1], bx = A[i][0], bz = A[i][1]
    const l = Math.min(ax, bx) - BOX_PAD, r = Math.max(ax, bx) + BOX_PAD, t0 = Math.min(az, bz) - BOX_PAD, b0 = Math.max(az, bz) + BOX_PAD
    if (l > x1 || r < x0 || t0 > z1 || b0 < z0) continue
    for (let j = 1; j < B.length; j++) {
      const cx = B[j - 1][0], cz = B[j - 1][1], dx = B[j][0], dz = B[j][1]
      if ((cx < l && dx < l) || (cx > r && dx > r) || (cz < t0 && dz < t0) || (cz > b0 && dz > b0)) continue
      const den = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx)
      if (!den) continue
      const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / den, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / den
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) out.push([ax + t * (bx - ax), az + t * (bz - az)])
    }
  }
  return out
}

// ---------- polygons and distances ----------
export function inPoly(x, y, P) {
  let c = false
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const xi = P[i][0], yi = P[i][1], xj = P[j][0], yj = P[j][1]
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c
  }
  return c
}
export function dSeg(x, y, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy
  const t = clamp(l ? ((x - a[0]) * dx + (y - a[1]) * dy) / l : 0, 0, 1)
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy)
}
export function dLine(x, y, P) { let m = 1e9; for (let i = 1; i < P.length; i++) m = Math.min(m, dSeg(x, y, P[i - 1], P[i])); return m }

// A 2D path with heights and arc length, for vehicles, ribbons and lines along it.
export class Path {
  constructor(P2, heightAt) {
    const n = P2.length
    this.n = n
    this.x = new Float32Array(n); this.y = new Float32Array(n); this.z = new Float32Array(n); this.s = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      this.x[i] = P2[i][0]; this.z[i] = P2[i][1]; this.y[i] = heightAt ? heightAt(P2[i][0], P2[i][1]) : 0
      if (i) this.s[i] = this.s[i - 1] + Math.hypot(this.x[i] - this.x[i - 1], this.z[i] - this.z[i - 1])
    }
    this.len = this.s[n - 1]
    // (the last index found: most lookups land on it or a neighbour, so index tries those before searching)
    this.hint = 0
  }
  // the last point at or before s (0 before the start; at most the last but one): the hint and its neighbours first,
  // then a binary search, always the same answer as the search alone
  index(s) {
    const S = this.s, n2 = this.n - 2
    let h = this.hint
    if (h >= 0 && h <= n2) {
      if (S[h] <= s) {
        if (h === n2 || S[h + 1] > s) return h
        if (++h === n2 || S[h + 1] > s) return (this.hint = h)
      } else if (h > 0 && S[h - 1] <= s) return (this.hint = h - 1)
    }
    let lo = 0, hi = this.n - 1
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m }
    this.hint = lo
    return lo
  }
  // index from a known index i0 of an arc length at or before s (walking on, as fill does; a search past a few points)
  indexFrom(i0, s) {
    const S = this.s, n2 = this.n - 2
    let i = i0
    for (let k = 0; k < 8; k++) { if (i >= n2 || S[i + 1] > s) return i; i++ }
    return this.index(s)
  }
  // writes position into out (array [x,y,z]) for arc length s (clamped)
  at(s, out = [0, 0, 0]) {
    s = clamp(s, 0, this.len)
    return this.atIndex(this.index(s), s, out)
  }
  // (at, its index i already known: s clamped)
  atIndex(i, s, out) {
    const j = Math.min(i + 1, this.n - 1), d = this.s[j] - this.s[i], t = d > 0 ? (s - this.s[i]) / d : 0
    out[0] = lerp(this.x[i], this.x[j], t); out[1] = lerp(this.y[i], this.y[j], t); out[2] = lerp(this.z[i], this.z[j], t)
    return out
  }
  // the points at s0, s0 + 1, ... s0 + count (each as at gives it, clamped) into out, x y z after each other: walking the
  // index on instead of looking each one up
  fill(s0, count, out) {
    const n1 = this.n - 1, S = this.s
    let i = this.index(clamp(s0, 0, this.len))
    for (let k = 0; k <= count; k++) {
      const s = clamp(s0 + k, 0, this.len)
      while (i < n1 - 1 && S[i + 1] <= s) i++
      const j = Math.min(i + 1, n1), d = S[j] - S[i], t = d > 0 ? (s - S[i]) / d : 0, q = k * 3
      out[q] = lerp(this.x[i], this.x[j], t); out[q + 1] = lerp(this.y[i], this.y[j], t); out[q + 2] = lerp(this.z[i], this.z[j], t)
    }
    return out
  }
  // unit direction (dx, dz) averaged over a window around s
  dir(s, w = 3, out = [0, 0]) {
    // (the far end found by walking on from the near one's index: both the same as two lookups)
    const s0 = clamp(s - w, 0, this.len), s1 = clamp(s + w, 0, this.len), i0 = this.index(s0)
    const a = this.atIndex(i0, s0, _a), b = this.atIndex(s1 >= s0 ? this.indexFrom(i0, s1) : this.index(s1), s1, _b)
    const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1
    out[0] = dx / l; out[1] = dz / l
    return out
  }
  // point at s shifted sideways (to the right of travel direction) by off
  side(s, off, out = [0, 0, 0]) {
    this.at(s, out)
    // (no offset: the point itself, the direction not needed)
    if (off === 0) return out
    const d = this.dir(s, 3, _d)
    out[0] += -d[1] * off; out[2] += d[0] * off
    return out
  }
}
const _a = [0, 0, 0], _b = [0, 0, 0], _d = [0, 0]

// A path that goes straight on past both its ends (the railway's: a train leaves the map the way it was heading).
export class OpenPath extends Path {
  at(s, out = [0, 0, 0]) {
    super.at(s, out)
    const past = s < 0 ? s : Math.max(0, s - this.len)
    if (past) { const d = super.dir(s < 0 ? 0 : this.len, 3, _d); out[0] += d[0] * past; out[2] += d[1] * past }
    return out
  }
  dir(s, w = 3, out = [0, 0]) { return super.dir(clamp(s, 0, this.len), w, out) }
}
