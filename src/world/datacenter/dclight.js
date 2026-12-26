// The data center's light, worked out once as the place is built (a second or so, in slices): each room has a brick of cells
// in one volume, with how much light comes to a cell and from where most of it does. Lamps throw shadows, and some of the
// light goes round again. A lamp costs nothing in the frame. No DOM, no three.js (tests/datacenter.test.js).
export const VOL = { w: 48, d: 48 }
const lin = v => ((v / 255 + .055) / 1.055) ** 2.4
const AX = .4
// a room's brick: its cells [w, h, d], the box they fill, and where it lies in the volume (row: its first layer)
export function planBricks(rooms, fine = 1) {
  let row = 0
  const out = {}
  for (const r of rooms) {
    const [x0, x1, z0, z1] = r.reach ?? r.box, y0 = r.reachY?.[0] ?? r.y, y1 = r.reachY?.[1] ?? r.y + r.h, n = (l, most, cell) => Math.max(3, Math.min(most, Math.ceil(l / cell)))
    const w = n(x1 - x0, VOL.w, .8 / fine), d = n(z1 - z0, VOL.d, .8 / fine), h = n(y1 - y0, r.tall ?? 14, .9 / fine)
    out[r.id] = { x0: x0 - AX, x1: x1 + AX, y0: y0 - .2, y1: y1 + .2, z0: z0 - AX, z1: z1 + AX, w, h, d, row }
    row += h
  }
  return { bricks: out, rows: row }
}
// is the way from a to b clear of the solids? (a grid of 2 m squares over the room)
export function shadeGrid(solids) {
  const C = 2, cells = new Map(), key = (i, k) => i * 4096 + k
  for (const s of solids) {
    if (s.dark === false || s.y1 - s.y0 < .12) continue
    for (let i = Math.floor(s.x0 / C); i <= Math.floor(s.x1 / C); i++) for (let k = Math.floor(s.z0 / C); k <= Math.floor(s.z1 / C); k++) { const q = key(i, k); let l = cells.get(q); if (!l) cells.set(q, l = []); l.push(s) }
  }
  // (asked millions of times: nothing allocated)
  let t0 = 0, t1 = 0
  const cut = (a, d, lo, hi) => {
    if (Math.abs(d) < 1e-6) return a >= lo && a <= hi
    let p = (lo - a) / d, q = (hi - a) / d
    if (p > q) { const v = p; p = q; q = v }
    if (p > t0) t0 = p
    if (q < t1) t1 = q
    return t0 <= t1
  }
  const hits = (s, ax, ay, az, dx, dy, dz) => { t0 = .02; t1 = .98; return cut(ax, dx, s.x0, s.x1) && cut(ay, dy, s.y0, s.y1) && cut(az, dz, s.z0, s.z1) }
  return {
    clear(ax, ay, az, bx, by, bz) {
      const dx = bx - ax, dy = by - ay, dz = bz - az, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (C * .5)))
      let was = NaN
      for (let i = 0; i <= n; i++) { const t = i / n, q = key(Math.floor((ax + dx * t) / C), Math.floor((az + dz * t) / C)); if (q === was) continue; was = q; const l = cells.get(q); if (l) for (const s of l) if (hits(s, ax, ay, az, dx, dy, dz)) return false }
      return true
    },
    inside(x, y, z) { const l = cells.get(key(Math.floor(x / C), Math.floor(z / C))); if (l) for (const s of l) if (x > s.x0 && x < s.x1 && y > s.y0 && y < s.y1 && z > s.z0 && z < s.z1) return true; return false },
  }
}
// steps(): hands over now and then; returns { light: Float32Array rgba, way: Uint8Array rgba, w, h, d }
export function* lightSteps(rooms, plan) {
  const { w: W, d: D } = VOL, H = plan.rows, light = new Float32Array(W * H * D * 4), way = new Uint8Array(W * H * D * 4)
  for (const r of rooms) {
    const b = plan.bricks[r.id], { w, h, d } = b, n = w * h * d, L = new Float32Array(n * 3), dir = new Float32Array(n * 3), full = new Uint8Array(n), cx = (b.x1 - b.x0) / w, cy = (b.y1 - b.y0) / h, cz = (b.z1 - b.z0) / d
    const shade = shadeGrid(r.solids), px = i => b.x0 + (i + .5) * cx, py = j => b.y0 + (j + .5) * cy, pz = k => b.z0 + (k + .5) * cz
    for (let k = 0; k < d; k++) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (shade.inside(px(i), py(j), pz(k))) full[(k * h + j) * w + i] = 1
    let q = 0
    for (const l of r.lamps) {
      const R2 = l.r * l.r, c = [lin(l.c >> 16), lin(l.c >> 8 & 255), lin(l.c & 255)], lum = c[0] * .3 + c[1] * .6 + c[2] * .1
      const lo = (v, a, s) => Math.max(0, Math.floor((v - l.r - a) / s)), hi = (v, a, s, m) => Math.min(m - 1, Math.floor((v + l.r - a) / s))
      for (let k = lo(l.z, b.z0, cz); k <= hi(l.z, b.z0, cz, d); k++) for (let j = lo(l.y, b.y0, cy); j <= hi(l.y, b.y0, cy, h); j++) for (let i = lo(l.x, b.x0, cx); i <= hi(l.x, b.x0, cx, w); i++) {
        const o = (k * h + j) * w + i
        if (full[o]) continue
        const x = px(i), y = py(j), z = pz(k), dx = l.x - x, dy = l.y - y, dz = l.z - z, r2 = dx * dx + dy * dy + dz * dz
        if (r2 > R2) continue
        const t = 1 - r2 / R2, e = l.i / (r2 + 1.2) * t * t
        if (e < .004 || (r2 > .5 && !shade.clear(x, y, z, l.x, l.y, l.z))) continue
        const s = Math.sqrt(r2) + 1e-3, o3 = o * 3
        for (let m = 0; m < 3; m++) L[o3 + m] += e * c[m]
        dir[o3] += dx / s * e * lum; dir[o3 + 1] += dy / s * e * lum; dir[o3 + 2] += dz / s * e * lum
      }
      if (++q % 12 === 0) yield
    }
    // the light that goes round again: spread to its neighbours, a few times over; and what lies in a solid takes theirs
    const step = [1, w, w * h], size = [w, h, d], B = L.slice(), E = new Float32Array(n * 3)
    for (let pass = 0; pass < 4; pass++) {
      for (let k = 0, o = 0; k < d; k++) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++, o++) {
        const at = [i, j, k]; let c = 0, r0 = 0, g0 = 0, b0 = 0
        for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const v = at[a] + s; if (v < 0 || v >= size[a]) continue; const p = o + s * step[a]; if (full[p] && !full[o]) continue; if (full[p] && pass < 1) continue; c++; r0 += B[p * 3]; g0 += B[p * 3 + 1]; b0 += B[p * 3 + 2] }
        const me = full[o] ? 0 : 1; c += me
        E[o * 3] = c ? (r0 + B[o * 3] * me) / c : 0; E[o * 3 + 1] = c ? (g0 + B[o * 3 + 1] * me) / c : 0; E[o * 3 + 2] = c ? (b0 + B[o * 3 + 2] * me) / c : 0
      }
      B.set(E)
      yield
    }
    const am = r.ambient ?? [0x8090a0, .06], ac = [lin(am[0] >> 16), lin(am[0] >> 8 & 255), lin(am[0] & 255)].map(v => v * am[1])
    for (let k = 0, o = 0; k < d; k++) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++, o++) {
      const p = (k * H + b.row + j) * W + i, f = full[o] ? 0 : 1, x = dir[o * 3], y = dir[o * 3 + 1], z = dir[o * 3 + 2], l = Math.hypot(x, y, z)
      let sum = 0
      for (let m = 0; m < 3; m++) { const v = L[o * 3 + m] * f + B[o * 3 + m] * (f ? .45 : 1) + ac[m]; light[p * 4 + m] = v; sum += v * [.3, .6, .1][m] }
      light[p * 4 + 3] = 1
      if (l > 1e-5) { way[p * 4] = 127.5 + x / l * 127; way[p * 4 + 1] = 127.5 + y / l * 127; way[p * 4 + 2] = 127.5 + z / l * 127; way[p * 4 + 3] = Math.min(255, l / sum * 255) } else { way[p * 4] = way[p * 4 + 2] = 127; way[p * 4 + 1] = 254 }
    }
    // (the cells past a brick's own are its last ones', so a wall doesn't read the dark beside it)
    for (let k = 0; k < D; k++) for (let j = b.row; j < b.row + h; j++) for (let i = 0; i < W; i++) { if (i < w && k < d) continue; const p = (k * H + j) * W + i, s = (Math.min(k, d - 1) * H + j) * W + Math.min(i, w - 1); for (let m = 0; m < 4; m++) { light[p * 4 + m] = light[s * 4 + m]; way[p * 4 + m] = way[s * 4 + m] } }
    yield
  }
  return { light, way, w: W, h: H, d: D }
}
