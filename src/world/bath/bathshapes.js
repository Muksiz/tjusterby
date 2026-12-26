// Outlines on the floor of Borgå simhall (bathplan.js): polygons as [[x, z], …], and what is asked of them.
// No DOM, no three.js.

export const rect = (x0, x1, z0, z1, r = 0) => {
  if (!r) return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
  const out = [], n = 6
  for (const [cx, cz, a] of [[x1 - r, z0 + r, -Math.PI / 2], [x1 - r, z1 - r, 0], [x0 + r, z1 - r, Math.PI / 2], [x0 + r, z0 + r, Math.PI]])
    for (let i = 0; i <= n; i++) { const b = a + i / n * Math.PI / 2; out.push([cx + Math.cos(b) * r, cz + Math.sin(b) * r]) }
  return out
}
export const circle = (x, z, r, n = 48) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return [x + Math.cos(a) * r, z + Math.sin(a) * r] })
// a smooth closed line through the points
export function blob(pts, n = 7) {
  const out = [], N = pts.length
  for (let i = 0; i < N; i++) {
    const p = pts[(i + N - 1) % N], q = pts[i], r = pts[(i + 1) % N], s = pts[(i + 2) % N]
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t
      out.push([0, 1].map(j => .5 * (2 * q[j] + (r[j] - p[j]) * t + (2 * p[j] - 5 * q[j] + 4 * r[j] - s[j]) * t2 + (3 * q[j] - p[j] - 3 * r[j] + s[j]) * t3)))
    }
  }
  return area(out) < 0 ? out.reverse() : out
}
// signed: positive as the shapes above run (x towards z)
export function area(o) {
  let a = 0
  for (let i = 0, j = o.length - 1; i < o.length; j = i++) a += o[j][0] * o[i][1] - o[i][0] * o[j][1]
  return a / 2
}
export function boundsOf(o) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity
  for (const [x, z] of o) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z }
  return { x0, x1, z0, z1 }
}
export function inside(o, x, z) {
  let odd = false
  for (let i = 0, j = o.length - 1; i < o.length; j = i++) {
    const a = o[i], b = o[j]
    if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) odd = !odd
  }
  return odd
}
// moved outwards (d > 0) by d
export function grow(o, d) {
  const N = o.length, s = area(o) < 0 ? -1 : 1
  return o.map((p, i) => {
    const a = o[(i + N - 1) % N], b = o[(i + 1) % N]
    let ax = p[0] - a[0], az = p[1] - a[1], bx = b[0] - p[0], bz = b[1] - p[1]
    const la = Math.hypot(ax, az) || 1, lb = Math.hypot(bx, bz) || 1
    ax /= la; az /= la; bx /= lb; bz /= lb
    let nx = az + bz, nz = -ax - bx
    const l = Math.hypot(nx, nz) || 1
    nx /= l; nz /= l
    const k = d / Math.max(.4, nx * az - nz * ax)
    return [p[0] + nx * k * s, p[1] + nz * k * s]
  })
}
// the nearest point of the line round the outline: writes { x, z, d } into out
export function nearestOn(o, x, z, out = {}) {
  let best = Infinity
  for (let i = 0, j = o.length - 1; i < o.length; j = i++) {
    const ax = o[j][0], az = o[j][1], ex = o[i][0] - ax, ez = o[i][1] - az, l = ex * ex + ez * ez || 1e-9
    const t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / l)), px = ax + ex * t, pz = az + ez * t, d = (px - x) ** 2 + (pz - z) ** 2
    if (d < best) { best = d; out.x = px; out.z = pz }
  }
  out.d = Math.sqrt(best)
  return out
}

// ---------- openings in walls ----------
// { u0, u1, y0, y1, arch }: from u0 to u1 along the wall and y0 to y1 up, rounded at the top or not. How high it is at u
export const archTop = (o, u) => {
  if (!o.arch) return o.y1
  const r = Math.min((o.u1 - o.u0) / 2, o.y1 - o.y0), c0 = o.u0 + r, c1 = o.u1 - r, d = u < c0 ? c0 - u : u > c1 ? u - c1 : 0
  return o.y1 - r + Math.sqrt(Math.max(0, r * r - d * d))
}
// what the wall fills of an arch's upper corners, as n strips on each side: [[from, to, underside], ...]
export function archCorners(o, n = 6) {
  const r = Math.min((o.u1 - o.u0) / 2, o.y1 - o.y0), out = [], at = k => r * (1 - Math.cos(k / n * Math.PI / 2))
  if (o.arch) for (let k = 0; k < n; k++) for (const s of [1, -1]) {
    const e = s > 0 ? o.u0 : o.u1, a = e + s * at(k), b = e + s * at(k + 1)
    out.push([Math.min(a, b), Math.max(a, b), archTop(o, (a + b) / 2)])
  }
  return out
}
