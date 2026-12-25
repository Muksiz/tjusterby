// The worn asphalt of the roads (roadsurface.js), drawn as plain arrays (no DOM, no three.js, so tests run it headless):
// a tileable, seeded grey albedo that each road's vertex colours tint, and the normal map of its height field.
import { rng, smooth } from './geo.js'

const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v

// tileable value noise: a lattice of cells × cellsY random values, smoothly interpolated, wrapping at the edge
function noise(n, cells, seed, cellsY = cells) {
  const r = rng(seed * 977 + 13), lat = Float32Array.from({ length: cells * cellsY }, r), out = new Float32Array(n * n)
  for (let y = 0; y < n; y++) {
    const fy = y / n * cellsY, y0 = Math.floor(fy), ty = smooth(0, 1, fy - y0)
    for (let x = 0; x < n; x++) {
      const fx = x / n * cells, x0 = Math.floor(fx), tx = smooth(0, 1, fx - x0)
      const a = lat[y0 % cellsY * cells + x0 % cells], b = lat[y0 % cellsY * cells + (x0 + 1) % cells]
      const c = lat[(y0 + 1) % cellsY * cells + x0 % cells], d = lat[(y0 + 1) % cellsY * cells + (x0 + 1) % cells]
      out[y * n + x] = a + (b - a) * tx + (c - a + (a - b - c + d) * tx) * ty
    }
  }
  return out
}
// a few octaves of it, 0..1
function fbm(n, cells, seed, octaves = 4) {
  const out = new Float32Array(n * n); let amp = .5, total = 0
  for (let o = 0; o < octaves; o++, amp /= 2) {
    const f = noise(n, cells << o, seed + o * 31)
    for (let i = 0; i < out.length; i++) out[i] += f[i] * amp
    total += amp
  }
  for (let i = 0; i < out.length; i++) out[i] /= total
  return out
}

// how many cracks the picture has a side (CRACK_CELLS squared, one in each of its cells, each its own shape), and the
// share of those cells on the road that show theirs
export const CRACK_CELLS = 2
export const CRACK_SHARE = .16

// { n, rgb: Uint8ClampedArray (n*n*3, grey), height: Float32Array (n*n, 0..1), crack: Uint8Array (n*n, 1 on a crack) }: fine
// flecks and patches of repair, and apart from them the hairline cracks (random walks, each inside its cell). The picture
// repeats every 2.4 units, so a crack in it would be all over the roads: roadmesh.js shows only a few cells' cracks
export function asphalt(n = 256, seed = 3) {
  const fine = fbm(n, 96, seed, 2), mid = fbm(n, 12, seed + 1, 4), big = fbm(n, 3, seed + 2, 3), r = rng(seed)
  const rgb = new Uint8ClampedArray(n * n * 3), height = new Float32Array(n * n), crack = new Uint8Array(n * n)
  const side = n / CRACK_CELLS, edge = side * .06
  const walk = (cx, cy, x, y, a, len) => {
    for (let s = 0; s < len; s++) {
      a += r.range(-.3, .3)
      // (turned back towards the middle near the cell's edge)
      const dx = side / 2 - x, dy = side / 2 - y
      if (Math.hypot(dx, dy) > side * .36) { const to = Math.atan2(dy, dx); a += Math.atan2(Math.sin(to - a), Math.cos(to - a)) * .025 }
      x += Math.cos(a); y += Math.sin(a)
      if (x < edge || y < edge || x > side - edge || y > side - edge) return
      for (let d = -1; d <= 1; d++) crack[Math.floor(cy + y + d) * n + Math.floor(cx + x)] = 1
      // (now and then a branch)
      if (len > side * .5 && s === Math.floor(len * .4)) walk(cx, cy, x, y, a + r.pick([-1, 1]), side * .3)
    }
  }
  for (let j = 0; j < CRACK_CELLS; j++) for (let i = 0; i < CRACK_CELLS; i++) {
    const a = r() * 6.28
    walk(i * side, j * side, side * (.5 - .36 * Math.cos(a)), side * (.5 - .36 * Math.sin(a)), a, side * .85)
  }
  for (let i = 0; i < n * n; i++) {
    const fleck = fine[i] > .72 ? .13 : fine[i] < .28 ? -.1 : 0
    let g = .5 + .22 * (mid[i] - .5) + .16 * (big[i] - .5) + fleck * (.7 + .3 * mid[i])
    if (big[i] > .66 && mid[i] > .5) g -= .07
    height[i] = clamp01(.5 + .5 * (fine[i] - .5))
    g = clamp01(g) * 255
    rgb[i * 3] = g; rgb[i * 3 + 1] = g; rgb[i * 3 + 2] = g * 1.03
  }
  return { n, rgb, height, crack }
}

// a height field as a tangent-space normal map (Uint8 rgb, n*n*3), wrapping at the edges; strength in height per texel
export function normalOf(height, n, strength = 2) {
  const out = new Uint8ClampedArray(n * n * 3)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const l = height[y * n + (x + n - 1) % n], rr = height[y * n + (x + 1) % n], u = height[(y + n - 1) % n * n + x], d = height[(y + 1) % n * n + x]
    let nx = (l - rr) * strength, ny = (d - u) * strength, nz = 1
    const len = Math.hypot(nx, ny, nz); nx /= len; ny /= len; nz /= len
    const k = (y * n + x) * 3
    out[k] = (nx * .5 + .5) * 255; out[k + 1] = (ny * .5 + .5) * 255; out[k + 2] = (nz * .5 + .5) * 255
  }
  return out
}
