// The tangle of pipes in a process unit, after Windows' old 3D Pipes screensaver: straight runs on a grid, a joint at
// every bend (a ball or a plain elbow), from the side of one vessel (a column, a reactor) to the side of another, or
// down into the ground; none crosses another or runs through a vessel. Each pipe is found by A* over the grid's cells
// with a cost for every turn and a little seeded noise, so the pipes run mostly straight and each takes a way of its
// own. No DOM, no three.js: assets/buildings/refinerysite.js draws them.

export const MAZE_G = 1.25
// the colours they come in (as a refinery's: greens, aluminium, yellow gas, red fire water, blue cooling water, white
// steam), the share each by how often it is listed
export const MAZE_COLORS = [0xa6b99e, 0x8fa58a, 0xc9ccc8, 0xa6b99e, 0xd9b84a, 0xb8342a, 0x3a6ea5, 0xe6e3d9, 0xc9ccc8, 0x8fa58a]
const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
const TURN = 4, MAX_EXPAND = 9000

const rng = seed => () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647 }

// a binary heap of [cost, value]
class Heap {
  constructor() { this.c = []; this.v = [] }
  get size() { return this.c.length }
  push(c, v) {
    const C = this.c, V = this.v
    let i = C.length
    C.push(c); V.push(v)
    while (i > 0) { const p = (i - 1) >> 1; if (C[p] <= c) break; C[i] = C[p]; V[i] = V[p]; i = p }
    C[i] = c; V[i] = v
  }
  pop() {
    const C = this.c, V = this.v, top = V[0], lc = C.pop(), lv = V.pop(), n = C.length
    if (n) {
      let i = 0
      for (;;) {
        let k = 2 * i + 1
        if (k >= n) break
        if (k + 1 < n && C[k + 1] < C[k]) k++
        if (C[k] >= lc) break
        C[i] = C[k]; V[i] = V[k]; i = k
      }
      C[i] = lc; V[i] = lv
    }
    return top
  }
}

// The pipes of one unit, round its middle (x across w, z across d, y up from its pad):
// vessels [{ x, z, r, h, y0 }] (upright, from y0, or the pad, up to h); n: how many to try; top: the highest they run; seed. Returns
// [{ pts: [[x, y, z]], r, color, ball }] (pts: the pipe's corners, from its first end to its last; the ends either at a
// vessel's skin or under the ground, y < 0; ball: its bends are ball joints, else elbows)
export function pipeMaze({ w, d, vessels, n = 14, top = 18, seed = 1 }) {
  const G = MAZE_G, r = rng(seed * 7919 + 3)
  const nx = Math.floor((w - 2) / G), nz = Math.floor((d - 2) / G), ny = Math.max(3, Math.floor(top / G))
  const x0 = -(nx - 1) * G / 2, z0 = -(nz - 1) * G / 2
  const X = i => x0 + i * G, Y = j => (j + 1) * G, Z = k => z0 + k * G
  const idx = (i, j, k) => (j * nz + k) * nx + i
  const inside = (i, j, k) => i >= 0 && i < nx && j >= 0 && j < ny && k >= 0 && k < nz
  // cells taken: the vessels (with room round them for the pipes' thickness), then each pipe once laid
  const taken = new Uint8Array(nx * ny * nz), vessel = new Int16Array(nx * ny * nz).fill(-1), stub = new Uint8Array(nx * ny * nz)
  vessels.forEach((v, vi) => { for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    if (Math.hypot(X(i) - v.x, Z(k) - v.z) > v.r + .55) continue
    for (let j = 0; j < ny && Y(j) < v.h + .8; j++) if (Y(j) > (v.y0 ?? 0) - .8) { taken[idx(i, j, k)] = 1; vessel[idx(i, j, k)] = vi }
  } })
  // a cell just outside a vessel's skin, near height y, on the side towards (tx, tz): [i, j, k] and the point on its skin.
  // Of the free cells against the vessel along an axis (its own cells between them and its skin), the one facing the
  // target most (a little at random); at the height asked, or the nearest heights round it that have one
  const port = (v, y, tx, tz) => {
    const vi = vessels.indexOf(v), want = Math.atan2(tz - v.z, tx - v.x), j0 = Math.round(y / G) - 1
    const ilo = Math.max(0, Math.floor((v.x - v.r - 2 - x0) / G)), ihi = Math.min(nx - 1, Math.ceil((v.x + v.r + 2 - x0) / G))
    const klo = Math.max(0, Math.floor((v.z - v.r - 2 - z0) / G)), khi = Math.min(nz - 1, Math.ceil((v.z + v.r + 2 - z0) / G))
    for (const dj of [0, 1, -1, 2, -2, 3, -3]) {
      const j = j0 + dj
      if (j < 0 || j >= ny || Y(j) < (v.y0 ?? 0) + .6 || Y(j) > v.h - .6) continue
      let best = null, bs = Infinity
      for (let i = ilo; i <= ihi; i++) for (let k = klo; k <= khi; k++) {
        if (taken[idx(i, j, k)]) continue
        const cx = X(i), cz = Z(k), dx = v.x - cx, dz = v.z - cz, alongX = Math.abs(dx) > Math.abs(dz)
        if (Math.abs(alongX ? dz : dx) > v.r * .8) continue
        const ni = alongX ? i + Math.sign(dx) : i, nk = alongX ? k : k + Math.sign(dz)
        if (!inside(ni, j, nk) || vessel[idx(ni, j, nk)] !== vi || stub[idx(ni, j, nk)]) continue
        let da = Math.abs(Math.atan2(-dz, -dx) - want)
        if (da > Math.PI) da = 2 * Math.PI - da
        const sc = da + r() * .8
        if (sc < bs) { bs = sc; best = [i, k, alongX, dx, dz] }
      }
      if (!best) continue
      const [i, k, alongX, dx, dz] = best, cx = X(i), cz = Z(k)
      const skin = alongX
        ? [v.x - Math.sign(dx) * Math.sqrt(v.r * v.r - dz * dz) * .96, Y(j), cz]
        : [cx, Y(j), v.z - Math.sign(dz) * Math.sqrt(v.r * v.r - dx * dx) * .96]
      // the vessel's cells the stub crosses on its way in, so no other stub crosses them (at a corner they lie outside
      // the skin)
      const si = alongX ? Math.sign(dx) : 0, sk = alongX ? 0 : Math.sign(dz)
      for (let a = i + si, c = k + sk; inside(a, j, c) && vessel[idx(a, j, c)] === vi; a += si, c += sk) {
        stub[idx(a, j, c)] = 1
        if (alongX ? (X(a) - skin[0]) * si >= 0 : (Z(c) - skin[2]) * sk >= 0) break
      }
      return { cell: [i, j, k], skin }
    }
    return null
  }
  const N = nx * ny * nz, best = new Float32Array(N * 6), from = new Int32Array(N * 6)
  // A* from cell a to any cell where goal(i, j, k): the cells, or null. Costs: a step 1 (plus noise), a turn TURN
  function route(a, goal, h) {
    best.fill(Infinity); from.fill(-1)
    const salt = (r() * 4294967296) >>> 0, noise = q => (Math.imul(q ^ salt, 2654435761) >>> 0) / 4294967296 * .3
    const heap = new Heap(), s0 = idx(...a)
    for (let dd = 0; dd < 6; dd++) { best[s0 * 6 + dd] = 0; heap.push(h(...a), s0 * 6 + dd) }
    let expand = 0
    while (heap.size && expand++ < MAX_EXPAND) {
      const st = heap.pop(), c = st / 6 | 0, dd = st % 6, g = best[st]
      const i = c % nx, k = (c / nx | 0) % nz, j = c / (nx * nz) | 0
      if (goal(i, j, k) && c !== s0) {
        const cells = []
        for (let t = st; t >= 0; t = from[t]) { const q = t / 6 | 0; cells.push([q % nx, q / (nx * nz) | 0, (q / nx | 0) % nz]) }
        return cells.reverse()
      }
      for (let e = 0; e < 6; e++) {
        const [di, dj, dk] = DIRS[e], I = i + di, J = j + dj, K = k + dk
        if (!inside(I, J, K)) continue
        const q = idx(I, J, K)
        if (taken[q]) continue
        const cost = g + 1 + noise(q) + (e === dd || c === s0 ? 0 : TURN), t = q * 6 + e
        if (cost < best[t]) { best[t] = cost; from[t] = st; heap.push(cost + h(I, J, K), t) }
      }
    }
    return null
  }
  // the cells' corners: where the way turns
  const corners = cells => cells.filter((c, m) => {
    if (m === 0 || m === cells.length - 1) return true
    const a = cells[m - 1], b = cells[m + 1]
    return (c[0] - a[0]) !== (b[0] - c[0]) || (c[1] - a[1]) !== (b[1] - c[1]) || (c[2] - a[2]) !== (b[2] - c[2])
  }).map(([i, j, k]) => [X(i), Y(j), Z(k)])

  // (a height on a vessel's side: above its foot, below its top and the maze's)
  const span = v => { const lo = Math.max(2, (v.y0 ?? 0) + 1), hi = Math.max(lo, Math.min(v.h - 1.5, top)); return lo + r() * (hi - lo) }
  const out = []
  if (!vessels.length || nx < 2 || nz < 2) return out
  for (let t = 0; t < n; t++) {
    const A = vessels[Math.floor(r() * vessels.length)]
    // (to another vessel, mostly; else down into the ground by the unit's edge)
    const others = vessels.filter(v => v !== A), B = others.length && r() < .75 ? others[Math.floor(r() * others.length)] : null
    const ya = span(A)
    const tx = B ? B.x : (r() < .5 ? -w / 2 : w / 2), tz = B ? B.z : A.z + (r() - .5) * d
    const pa = port(A, ya, tx, tz)
    if (!pa) continue
    let pb = null, goal, h
    if (B) {
      const yb = span(B)
      pb = port(B, yb, A.x, A.z)
      if (!pb) continue
      const [bi, bj, bk] = pb.cell
      goal = (i, j, k) => i === bi && j === bj && k === bk
      h = (i, j, k) => Math.abs(i - bi) + Math.abs(j - bj) + Math.abs(k - bk)
    } else {
      // (the lowest layer, near the edge it was headed for)
      const ei = tx < 0 ? 0 : nx - 1
      goal = (i, j) => j === 0 && Math.abs(i - ei) <= 1
      h = (i, j) => Math.abs(i - ei) + j
    }
    if (taken[idx(...pa.cell)]) continue
    const cells = route(pa.cell, goal, h)
    if (!cells || cells.length < 3) continue
    for (const c of cells) taken[idx(...c)] = 1
    const pts = corners(cells)
    pts.unshift(pa.skin)
    if (pb) pts.push(pb.skin)
    else { const e = pts.at(-1); pts.push([e[0], -.4, e[2]]) }
    out.push({ pts: dedupe(pts), r: .16 + r() * .14, color: MAZE_COLORS[Math.floor(r() * MAZE_COLORS.length)], ball: r() < 1 / 3 })
  }
  return out
}
const dedupe = pts => pts.filter((p, i) => i === 0 || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1], p[2] - pts[i - 1][2]) > 1e-6)
