// Casting rays through a scene's triangles, for the baked light of the first-person places (homelight.js, bathlight.js).
// tree: the triangles ({ tris: nine numbers each, data: `stride` numbers each of what the caller wants to know of what is
// hit }) in a tree of boxes, in shared memory for the workers. tracer: cast(from, along, far, any) and what it hit.
export function tree({ tris, data, stride }) {
  const n = tris.length / 9, order = new Uint32Array(n).map((_, i) => i), mid = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) mid[i * 3 + k] = (tris[i * 9 + k] + tris[i * 9 + 3 + k] + tris[i * 9 + 6 + k]) / 3
  const box = [], node = [] // node: [first or left child, count (0 inside)]
  const BINS = 12
  const build = (from, to) => {
    const at = node.length / 2
    node.push(0, 0)
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], cl = [1e9, 1e9, 1e9], ch = [-1e9, -1e9, -1e9]
    for (let i = from; i < to; i++) { const t = order[i]; for (let k = 0; k < 3; k++) { for (let j = 0; j < 9; j += 3) { const p = tris[t * 9 + j + k]; if (p < lo[k]) lo[k] = p; if (p > hi[k]) hi[k] = p } const c = mid[t * 3 + k]; if (c < cl[k]) cl[k] = c; if (c > ch[k]) ch[k] = c } }
    box.push(...lo, ...hi)
    if (to - from <= 4) { node[at * 2] = from; node[at * 2 + 1] = to - from; return at }
    let best = Infinity, axis = 0, cut = 0
    for (let k = 0; k < 3; k++) {
      const s = ch[k] - cl[k]
      if (s < 1e-5) continue
      const bins = Array.from({ length: BINS }, () => [0, 1e9, 1e9, 1e9, -1e9, -1e9, -1e9])
      for (let i = from; i < to; i++) { const t = order[i], b = bins[Math.min(BINS - 1, Math.floor((mid[t * 3 + k] - cl[k]) / s * BINS))]; b[0]++; for (let j = 0; j < 9; j++) { const p = tris[t * 9 + j], q = j % 3; if (p < b[1 + q]) b[1 + q] = p; if (p > b[4 + q]) b[4 + q] = p } }
      const sweep = dir => { const out = [], a = [0, 1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < BINS - 1; i++) { const b = bins[dir > 0 ? i : BINS - 1 - i]; a[0] += b[0]; for (let q = 1; q < 4; q++) { a[q] = Math.min(a[q], b[q]); a[q + 3] = Math.max(a[q + 3], b[q + 3]) } const x = a[4] - a[1], y = a[5] - a[2], z = a[6] - a[3]; out.push(a[0] ? a[0] * (x * y + y * z + z * x) : 0) } return out }
      const L = sweep(1), R = sweep(-1)
      for (let i = 0; i < BINS - 1; i++) { const cost = L[i] + R[BINS - 2 - i]; if (cost < best) { best = cost; axis = k; cut = cl[k] + s * (i + 1) / BINS } }
    }
    let i = from, j = to - 1
    while (i <= j) { if (mid[order[i] * 3 + axis] < cut) i++; else { const t = order[i]; order[i] = order[j]; order[j--] = t } }
    if (i === from || i === to) i = from + to >> 1
    build(from, i)
    node[at * 2] = build(i, to)
    return at
  }
  build(0, n)
  const share = (T, from) => { const b = new T(new SharedArrayBuffer(from.length * T.BYTES_PER_ELEMENT)); b.set(from); return b }
  const T = new Float32Array(n * 9), info = new Float32Array(n * stride)
  for (let i = 0; i < n; i++) { T.set(tris.subarray(order[i] * 9, order[i] * 9 + 9), i * 9); for (let k = 0; k < stride; k++) info[i * stride + k] = data[order[i] * stride + k] }
  return { tris: share(Float32Array, T), info: share(Float32Array, info), box: share(Float32Array, box), node: share(Uint32Array, node) }
}

// ---------- tracing ----------
export function tracer({ tris, info, box, node }) {
  const stack = new Uint32Array(128), hit = { t: 0, i: -1, back: false, nx: 0, ny: 0, nz: 0 }
  function cast(ox, oy, oz, dx, dy, dz, far, any) {
    const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9)
    let sp = 0, best = far, found = -1
    stack[sp++] = 0
    while (sp) {
      const n = stack[--sp], b = n * 6
      const x0 = (box[b] - ox) * ix, x1 = (box[b + 3] - ox) * ix, y0 = (box[b + 1] - oy) * iy, y1 = (box[b + 4] - oy) * iy, z0 = (box[b + 2] - oz) * iz, z1 = (box[b + 5] - oz) * iz
      const near = Math.max(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)), out = Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1))
      if (out < 0 || near > out || near > best) continue
      const count = node[n * 2 + 1], first = node[n * 2]
      if (!count) { stack[sp++] = first; stack[sp++] = n + 1; continue }
      for (let i = first; i < first + count; i++) {
        const o = i * 9, ax = tris[o], ay = tris[o + 1], az = tris[o + 2], ex = tris[o + 3] - ax, ey = tris[o + 4] - ay, ez = tris[o + 5] - az, fx = tris[o + 6] - ax, fy = tris[o + 7] - ay, fz = tris[o + 8] - az
        const px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx, det = ex * px + ey * py + ez * pz
        if (Math.abs(det) < 1e-12) continue
        const inv = 1 / det, tx = ox - ax, ty = oy - ay, tz = oz - az, u = (tx * px + ty * py + tz * pz) * inv
        if (u < 0 || u > 1) continue
        const qx = ty * ez - tz * ey, qy = tz * ex - tx * ez, qz = tx * ey - ty * ex, v = (dx * qx + dy * qy + dz * qz) * inv
        if (v < 0 || u + v > 1) continue
        const t = (fx * qx + fy * qy + fz * qz) * inv
        if (t > 1e-4 && t < best) { best = t; found = i; hit.back = det < 0; if (any) return true }
      }
    }
    hit.i = found; hit.t = best
    if (found >= 0) {
      const o = found * 9, ex = tris[o + 3] - tris[o], ey = tris[o + 4] - tris[o + 1], ez = tris[o + 5] - tris[o + 2], fx = tris[o + 6] - tris[o], fy = tris[o + 7] - tris[o + 1], fz = tris[o + 8] - tris[o + 2]
      let nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx
      const l = Math.hypot(nx, ny, nz) * (hit.back ? -1 : 1)
      nx /= l; ny /= l; nz /= l
      hit.nx = nx; hit.ny = ny; hit.nz = nz
    }
    return found >= 0
  }
  return { cast, hit, info }
}
