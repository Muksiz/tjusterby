// Scanline painting on a grid of cells `m` metres wide whose north-west corner is (x0, z0). No DOM: the import paints
// its overview picture with it under Bun, and the game its water masks.

// the cells whose middle is inside the rings (even-odd rule), row by row: span(j, i0, i1)
export function scanRings(rings, x0, z0, m, w, h, span) {
  let lo = Infinity, hi = -Infinity
  for (const R of rings) for (const p of R) { if (p[1] < lo) lo = p[1]; if (p[1] > hi) hi = p[1] }
  const j0 = Math.max(0, Math.ceil((lo - z0) / m - .5)), j1 = Math.min(h - 1, Math.floor((hi - z0) / m - .5))
  const xs = []
  for (let j = j0; j <= j1; j++) {
    const z = z0 + (j + .5) * m
    xs.length = 0
    for (const R of rings) for (let a = 0, n = R.length, b = n - 1; a < n; b = a++) {
      const p = R[a], q = R[b]
      if ((p[1] > z) !== (q[1] > z)) xs.push(p[0] + (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1]))
    }
    xs.sort((u, v) => u - v)
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const i0 = Math.max(0, Math.ceil((xs[k] - x0) / m - .5)), i1 = Math.min(w - 1, Math.floor((xs[k + 1] - x0) / m - .5))
      if (i1 >= i0) span(j, i0, i1)
    }
  }
}

// the cells along a line `width` metres wide (at least one cell): dot(i, j), some more than once
export function scanLine(pts, width, x0, z0, m, w, h, dot) {
  const r = Math.max(0, Math.round(width / m) - 1) / 2
  for (let k = 1; k < pts.length; k++) {
    const ax = (pts[k - 1][0] - x0) / m, az = (pts[k - 1][1] - z0) / m, bx = (pts[k][0] - x0) / m, bz = (pts[k][1] - z0) / m
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) * 2))
    for (let s = 0; s <= n; s++) {
      const x = ax + (bx - ax) * s / n, z = az + (bz - az) * s / n
      for (let j = Math.max(0, Math.floor(z - r)); j <= Math.min(h - 1, Math.floor(z + r)); j++)
        for (let i = Math.max(0, Math.floor(x - r)); i <= Math.min(w - 1, Math.floor(x + r)); i++) dot(i, j)
    }
  }
}

// Exact distances on a grid (Felzenszwalb and Huttenlocher): for every cell, how far (in cells) its middle is from the
// middle of the nearest cell where `on[i]` is set. Infinity if none is.
export function distances(on, w, h) {
  const INF = 1e20, f = new Float64Array(Math.max(w, h)), d = new Float64Array(Math.max(w, h))
  const v = new Int32Array(Math.max(w, h)), zz = new Float64Array(Math.max(w, h) + 1), g = new Float64Array(w * h)
  const pass = n => {
    let k = 0
    v[0] = 0; zz[0] = -INF; zz[1] = INF
    for (let q = 1; q < n; q++) {
      let s
      do { const p = v[k]; s = ((f[q] + q * q) - (f[p] + p * p)) / (2 * q - 2 * p) } while (s <= zz[k] && --k >= 0)
      k++; v[k] = q; zz[k] = s; zz[k + 1] = INF
    }
    k = 0
    for (let q = 0; q < n; q++) { while (zz[k + 1] < q) k++; const p = v[k]; d[q] = (q - p) * (q - p) + f[p] }
  }
  for (let i = 0; i < w * h; i++) g[i] = on[i] ? 0 : INF
  for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = g[y * w + x]; pass(h); for (let y = 0; y < h; y++) g[y * w + x] = d[y] }
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) f[x] = g[y * w + x]; pass(w); for (let x = 0; x < w; x++) g[y * w + x] = d[x] }
  const out = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) out[i] = g[i] >= INF ? Infinity : Math.sqrt(g[i])
  return out
}

// signed distance to the shore, in cells: positive on land, negative in water (`water[i]` set), zero-ish at the edge
export function shoreField(water, w, h) {
  const land = new Uint8Array(w * h)
  for (let i = 0; i < w * h; i++) land[i] = water[i] ? 0 : 1
  const toWater = distances(water, w, h), toLand = distances(land, w, h), out = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) out[i] = water[i] ? -(toLand[i] - .5) : toWater[i] - .5
  return out
}
