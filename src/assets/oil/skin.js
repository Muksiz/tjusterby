// A car's body as sheet metal: a surface given by a function of two numbers, laid in small squares and cut exactly along the
// edges of its windows, lamps and stripes. An edge is a signed distance (under 0: inside it) in the surface's own two
// numbers. No three.js: it fills the refinery's plain arrays (world/oil/oilkit.js Buf).
export const box2 = (cu, cv, hu, hv, r = .03) => (u, v) => { const a = Math.abs(u - cu) - hu + r, b = Math.abs(v - cv) - hv + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r }
export const disc = (cu, cv, r) => (u, v) => Math.hypot(u - cu, v - cv) - r
// a many-sided shape, its corners rounded by r
export function poly(pts, r = 0) {
  return (u, v) => {
    let d = 1e9, s = 1
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[j], ex = bx - ax, ey = by - ay, wx = u - ax, wy = v - ay, t = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey))), qx = wx - ex * t, qy = wy - ey * t
      d = Math.min(d, qx * qx + qy * qy)
      const c1 = v >= ay, c2 = v < by, c3 = ex * wy > ey * wx
      if (c1 && c2 && c3 || !c1 && !c2 && !c3) s = -s
    }
    return s * Math.sqrt(d) - r
  }
}
export const both = (...f) => (u, v) => Math.max(...f.map(g => g(u, v)))

// surf(u, v, depth): the surface there, depth metres under its skin. zones: tried in turn, [{ f, p: its paint (null: open),
// to: another Buf (glass), sink: how deep it lies, lip: the paint of the edge down to it, or to `deep` if that is deeper (past
// a pane, in to the lining) }], then `rest`. out(u, v): which
// way is outwards (+1 or -1 of the cross product). depth: of all of it; flip: seen from inside
export function skin(buf, { surf, u: [u0, u1, nu], v: [v0, v1, nv], zones, rest, depth = 0, flip = false }) {
  const seen = new Map(), e = 2e-3
  const normal = (u, v, d) => {
    const a = surf(u + e, v, d), b = surf(u - e, v, d), c = surf(u, v + e, d), f = surf(u, v - e, d), x = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], y = [c[0] - f[0], c[1] - f[1], c[2] - f[2]]
    const n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...n) || 1, o = surf(u, v, d - .01), p = surf(u, v, d), k = ((o[0] - p[0]) * n[0] + (o[1] - p[1]) * n[1] + (o[2] - p[2]) * n[2] < 0 ? -1 : 1) * (flip ? -1 : 1) / l
    return [n[0] * k, n[1] * k, n[2] * k]
  }
  const vert = (b, u, v, d, p, i) => { const k = `${i}|${Math.round(u * 5e3)}|${Math.round(v * 5e3)}`; let q = seen.get(k); if (q === undefined) { const n = normal(u, v, d); q = b.v(...surf(u, v, d), ...n, p); seen.set(k, q) } return q }
  const fan = (pts, b, d, p, i) => { const I = pts.map(q => vert(b, q[0], q[1], d, p, i)); for (let k = 1; k + 1 < I.length; k++) if (I[0] !== I[k] && I[k] !== I[k + 1] && I[0] !== I[k + 1]) b.t(I[0], I[k], I[k + 1]) }
  const lip = (a, b, d0, d1, p, f) => {
    const h = 1e-3, mu = (a[0] + b[0]) / 2, mv = (a[1] + b[1]) / 2, gu = f(mu + h, mv) - f(mu - h, mv), gv = f(mu, mv + h) - f(mu, mv - h), l = Math.hypot(gu, gv) || 1, o = surf(mu, mv, d0), q = surf(mu - gu / l * .01, mv - gv / l * .01, d0), n = [q[0] - o[0], q[1] - o[1], q[2] - o[2]], m = Math.hypot(...n) || 1
    const [A, B, C, D] = [surf(a[0], a[1], d0), surf(b[0], b[1], d0), surf(b[0], b[1], d1), surf(a[0], a[1], d1)].map(c => buf.v(...c, n[0] / m, n[1] / m, n[2] / m, p)); buf.q(A, B, C, D)
  }
  const cut = (pts, i) => {
    if (pts.length < 3) return
    const z = zones[i]
    if (!z) { if (rest) fan(pts, buf, depth, rest, -1); return }
    const F = pts.map(q => z.f(q[0], q[1]))
    if (F.every(f => f >= 0)) return cut(pts, i + 1)
    let inn = pts, out = null, edge = null
    if (F.some(f => f >= 0)) {
      inn = []; out = []; edge = []
      pts.forEach((q, k) => {
        const m = (k + 1) % pts.length, r = pts[m], a = F[k], b = F[m]
        ;(a < 0 ? inn : out).push(q)
        // (where the line crosses the edge, closed in on: the edge need not be straight)
        if (a < 0 !== b < 0) { let lo = 0, hi = 1; for (let n = 0; n < 12; n++) { const t = (lo + hi) / 2; if (z.f(q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t) < 0 === a < 0) lo = t; else hi = t } const c = [q[0] + (r[0] - q[0]) * hi, q[1] + (r[1] - q[1]) * hi]; inn.push(c); out.push(c); edge.push(c) }
      })
    }
    if (z.p) fan(inn, z.to ?? buf, depth + (z.sink ?? 0), z.p, i)
    if (z.lip && edge?.length === 2) lip(edge[0], edge[1], depth, depth + (Math.max(z.sink || 0, z.deep || 0) || .04), z.lip, z.f)
    if (out) cut(out, i + 1)
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = u0 + (u1 - u0) * i / nu, b = u0 + (u1 - u0) * (i + 1) / nu, c = v0 + (v1 - v0) * j / nv, d = v0 + (v1 - v0) * (j + 1) / nv
    if ((i + j) & 1) { cut([[a, c], [b, c], [b, d]], 0); cut([[a, c], [b, d], [a, d]], 0) } else { cut([[a, c], [b, c], [a, d]], 0); cut([[b, c], [b, d], [a, d]], 0) }
  }
}
// a line of corners [x, y, r] rounded, in points `step` apart: { p: [[x, y]...], s: how far along each is, length, at(x, y): how far along the nearest point is }
export function rounded(corners, step = .02) {
  const line = []
  corners.forEach(([x, y, r = 0], i) => {
    const a = corners[i - 1], c = corners[i + 1]
    if (!a || !c || !r) { line.push([x, y]); return }
    const la = Math.hypot(a[0] - x, a[1] - y), lc = Math.hypot(c[0] - x, c[1] - y), R = Math.min(r, la * .49, lc * .49)
    for (let k = 0; k <= 10; k++) { const t = k / 10, u = (1 - t) ** 2 * R / la, w = t * t * R / lc; line.push([x + (a[0] - x) * u + (c[0] - x) * w, y + (a[1] - y) * u + (c[1] - y) * w]) }
  })
  const p = [line[0]]; let left = step
  for (let i = 1; i < line.length; i++) { let [ax, ay] = line[i - 1]; const [bx, by] = line[i]; let l = Math.hypot(bx - ax, by - ay); while (l >= left) { ax += (bx - ax) * left / l; ay += (by - ay) * left / l; l -= left; left = step; p.push([ax, ay]) } left -= l }
  p.push(line.at(-1))
  const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]))
  const length = s.at(-1)
  return { p, s, length,
    at(x, y) { let b = 0, bd = 1e9; p.forEach((q, i) => { const d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; b = s[i] } }); return b },
    pos(t, o = [0, 0]) { t = Math.max(0, Math.min(length, t)); let i = Math.min(p.length - 2, Math.floor(t / step)); while (i > 0 && s[i] > t) i--; while (i < p.length - 2 && s[i + 1] < t) i++; const f = (t - s[i]) / (s[i + 1] - s[i] || 1); o[0] = p[i][0] + (p[i + 1][0] - p[i][0]) * f; o[1] = p[i][1] + (p[i + 1][1] - p[i][1]) * f; return o },
  }
}
// an outline from the side, pts [[x, y]...], drawn out across from z0 to z1 as one sheet (a dashboard), its outside to the
// left of the way the points go
export function profile(b, z0, z1, pts, p) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [p0, p1] = [pts[i], pts[i + 1]], l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, nx = -(p1[1] - p0[1]) / l, ny = (p1[0] - p0[0]) / l
    b.q(...[[p0, z0], [p1, z0], [p1, z1], [p0, z1]].map(([q, z]) => b.v(q[0], q[1], z, nx, ny, 0, p)))
  }
}
