// Rings on the water round a swimmer (issue #427): a small height field that moves with whoever is in it, stepped on the
// CPU and read by the water's shader as slopes (assets/bath/water.js). Pure: no DOM, no three.js (tests/bath.test.js).
export const RIPPLE_N = 128, RIPPLE_SPAN = 14
const N = RIPPLE_N, CELL = RIPPLE_SPAN / N
export function createRipples() {
  let now = new Float32Array(N * N), before = new Float32Array(N * N), rest = 0
  const slopes = new Uint8Array(N * N * 4).fill(128)
  // ox, oz: which cell of the world the window's corner is on
  const R = {
    slopes, ox: 0, oz: 0, live: 0,
    // the window follows (x, z), cell by cell, and what has left it is forgotten
    follow(x, z) {
      const ox = Math.round(x / CELL) - N / 2, oz = Math.round(z / CELL) - N / 2, dx = ox - R.ox, dz = oz - R.oz
      if (!dx && !dz) return
      R.ox = ox; R.oz = oz
      if (!R.live) return
      for (const a of [now, before]) {
        const jumps = Math.abs(dx) >= N || Math.abs(dz) >= N
        if (jumps) { a.fill(0); continue }
        for (let j = 0; j < N; j++) {
          const v = dz > 0 ? j : N - 1 - j
          for (let i = 0; i < N; i++) { const u = dx > 0 ? i : N - 1 - i, p = u + dx, q = v + dz; a[v * N + u] = p < 0 || q < 0 || p >= N || q >= N ? 0 : a[q * N + p] }
        }
      }
    },
    // push the water down (or up) at (x, z), r metres about
    drop(x, z, r, depth) {
      const cx = x / CELL - R.ox, cz = z / CELL - R.oz, k = r / CELL, n = Math.ceil(k)
      for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
        const u = Math.round(cx) + i, v = Math.round(cz) + j, d = Math.hypot(u - cx, v - cz) / k
        if (d < 1 && u > 0 && v > 0 && u < N - 1 && v < N - 1) now[v * N + u] -= depth * (1 - d * d) ** 2
      }
      R.live = 1
    },
    // on by dt; returns whether the slopes have changed
    step(dt) {
      if (R.live < .002) { if (R.live) { R.live = 0; now.fill(0); before.fill(0); slopes.fill(128); return true } return false }
      rest = Math.min(rest + dt, .05)
      let most = 0
      if (rest < 1 / 60) return false
      while (rest >= 1 / 60) {
        rest -= 1 / 60; most = 0
        for (let v = 1; v < N - 1; v++) for (let i = v * N + 1, e = i + N - 2; i < e; i++) {
          const h = (now[i] * 2 - before[i] + (now[i - 1] + now[i + 1] + now[i - N] + now[i + N] - 4 * now[i]) * .22) * .982
          before[i] = h
          if (h > most) most = h; else if (-h > most) most = -h
        }
        const t = now; now = before; before = t
      }
      R.live = Math.min(1, most * 30)
      for (let v = 1; v < N - 1; v++) for (let u = 1; u < N - 1; u++) {
        const i = v * N + u, edge = Math.min(u, v, N - 1 - u, N - 1 - v) / 10, k = 127 * 6 * (edge < 1 ? edge : 1)
        slopes[i * 4] = Math.max(0, Math.min(255, 128 + (now[i + 1] - now[i - 1]) * k)); slopes[i * 4 + 1] = Math.max(0, Math.min(255, 128 + (now[i + N] - now[i - N]) * k))
      }
      return true
    },
    height: (x, z) => { const u = Math.round(x / CELL) - R.ox, v = Math.round(z / CELL) - R.oz; return u < 0 || v < 0 || u >= N || v >= N ? 0 : now[v * N + u] },
  }
  return R
}
