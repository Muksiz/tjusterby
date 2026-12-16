// The worn asphalt of the roads (roadsurface.js), drawn as plain arrays (no DOM, no three.js, so tests run it headless):
// a tileable, seeded grey albedo that each road's vertex colours tint, and the normal map of its height field.
import { rng } from './geo.js'

const sstep = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v

// tileable value noise: a lattice of cells × cellsY random values, smoothly interpolated, wrapping at the edge
function noise(n, cells, seed, cellsY = cells) {
  const r = rng(seed * 977 + 13), lat = Float32Array.from({ length: cells * cellsY }, r), out = new Float32Array(n * n)
  for (let y = 0; y < n; y++) {
    const fy = y / n * cellsY, y0 = Math.floor(fy), ty = sstep(0, 1, fy - y0)
    for (let x = 0; x < n; x++) {
      const fx = x / n * cells, x0 = Math.floor(fx), tx = sstep(0, 1, fx - x0)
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

// { n, rgb: Uint8ClampedArray (n*n*3, grey), height: Float32Array (n*n, 0..1) }: fine flecks, patches of repair and
// hairline cracks (random walks that wrap)
export function asphalt(n = 256, seed = 3) {
  const fine = fbm(n, 96, seed, 2), mid = fbm(n, 12, seed + 1, 4), big = fbm(n, 3, seed + 2, 3), r = rng(seed)
  const rgb = new Uint8ClampedArray(n * n * 3), height = new Float32Array(n * n), crack = new Uint8Array(n * n)
  for (let c = 0; c < 7; c++) {
    let x = r() * n, y = r() * n, a = r() * 6.28
    for (let s = 0; s < n * .7; s++) {
      a += r.range(-.35, .35); x = (x + Math.cos(a) + n) % n; y = (y + Math.sin(a) + n) % n
      for (let d = -1; d <= 1; d++) crack[(Math.floor(y + d + n) % n) * n + Math.floor(x) % n] = 1
    }
  }
  for (let i = 0; i < n * n; i++) {
    const fleck = fine[i] > .72 ? .13 : fine[i] < .28 ? -.1 : 0
    let g = .5 + .22 * (mid[i] - .5) + .16 * (big[i] - .5) + fleck * (.7 + .3 * mid[i])
    if (big[i] > .66 && mid[i] > .5) g -= .07
    if (crack[i]) g *= .55
    height[i] = clamp01(.5 + .5 * (fine[i] - .5) + (crack[i] ? -.4 : 0))
    g = clamp01(g) * 255
    rgb[i * 3] = g; rgb[i * 3 + 1] = g; rgb[i * 3 + 2] = g * 1.03
  }
  return { n, rgb, height }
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
