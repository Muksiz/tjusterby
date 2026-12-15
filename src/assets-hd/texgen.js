// Procedural surface textures for the high-detail set, as plain arrays (no DOM, no three.js, so they are tested
// headless): each generator returns { n, rgb: Uint8ClampedArray (n*n*3, a grey-ish albedo the vertex colour tints),
// height: Float32Array (n*n, 0..1), rough: Float32Array (n*n, 0..1, optional) }. Everything tiles (value noise that wraps)
// and is seeded, so the same call gives the same pixels. normalOf() turns a height field into a tangent-space normal map.
import { rng } from '../world/geo.js'

const fract = v => v - Math.floor(v)
const sstep = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v

// tileable value noise: a lattice of `cells` x `cells` random values, smoothly interpolated, wrapping at the edge
export function noise(n, cells, seed, cellsY = cells) {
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
export function fbm(n, cells, seed, octaves = 4, cellsY = cells) {
  const out = new Float32Array(n * n); let amp = .5, total = 0
  for (let o = 0; o < octaves; o++, amp /= 2) {
    const f = noise(n, cells << o, seed + o * 31, cellsY << o)
    for (let i = 0; i < out.length; i++) out[i] += f[i] * amp
    total += amp
  }
  for (let i = 0; i < out.length; i++) out[i] /= total
  return out
}

function make(n) { return { n, rgb: new Uint8ClampedArray(n * n * 3), height: new Float32Array(n * n), rough: new Float32Array(n * n).fill(.85) } }
function put(t, i, g, tint = [1, 1, 1]) {
  const k = i * 3
  t.rgb[k] = g * 255 * tint[0]; t.rgb[k + 1] = g * 255 * tint[1]; t.rgb[k + 2] = g * 255 * tint[2]
}

// Painted clapboard: boards `rows` high with a bevel, a shadow line under each, faint wood grain through the paint and
// a few weathered streaks. Vertical boards instead (vertical: true) with a thin batten over each joint.
export function siding(n = 256, { rows = 10, vertical = false, seed = 1 } = {}) {
  const t = make(n), grain = fbm(n, 2, seed, 3, 40), streak = fbm(n, 6, seed + 5, 3, 1), r = rng(seed)
  const jitter = Float32Array.from({ length: rows * 2 }, () => r.range(.93, 1))
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = vertical ? x : y, i = y * n + x
    const bw = n / rows, k = Math.floor(u / bw), f = fract(u / bw)
    // board profile: thick at the lower edge, a bevel, then a gap line
    let h = vertical ? (f < .06 || f > .94 ? 1 : .55) : .25 + f * .75
    let shade = vertical ? (f < .06 || f > .94 ? .94 : 1) : f > .93 ? .62 : .93 + f * .07
    if (!vertical && f > .93) h = 0
    const gr = vertical ? grain[x * n + y] : grain[i]
    shade *= (.965 + .06 * gr) * jitter[(k + (vertical ? rows : 0)) % jitter.length] * (1 - .08 * streak[i] * (1 - f * .5))
    t.height[i] = h
    put(t, i, clamp01(shade * .97))
    t.rough[i] = .78 + .1 * gr
  }
  return t
}

// Roof: clay tiles in staggered rows (a curved pan each), each tile its own shade, moss in the joints; or standing-seam
// sheet metal with a seam every `seams` and faint brush marks (kind: 'tile' | 'sheet')
export function roofing(n = 256, kind = 'tile', seed = 2) {
  const t = make(n), mottle = fbm(n, 5, seed, 4), fine = fbm(n, 64, seed + 3, 2), r = rng(seed)
  if (kind === 'sheet') {
    const seams = 6, bw = n / seams
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = y * n + x, f = fract(x / bw), k = Math.floor(x / bw)
      const seam = f < .045 || f > .955 ? 1 : 0, bevel = sstep(.045, .09, f) * sstep(.955, .91, f)
      const panel = .9 + .06 * Math.sin(k * 7.1) + .08 * (mottle[i] - .5)
      t.height[i] = seam ? 1 : .3 + .2 * bevel
      put(t, i, clamp01((seam ? 1.05 : panel) * (.96 + .06 * fine[i])))
      t.rough[i] = .45 + .25 * mottle[i]
    }
    return t
  }
  const rows = 8, cols = 8, th = n / rows, tw = n / cols
  const shades = Float32Array.from({ length: rows * cols }, () => r.range(.8, 1))
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, row = Math.floor(y / th), fy = fract(y / th)
    const xo = x + (row % 2 ? tw / 2 : 0), col = Math.floor(xo / tw) % cols, fx = fract(xo / tw)
    // a tile: the pan curves down to its centre, the lower edge overlaps the row below
    const pan = Math.sin(fx * Math.PI), lap = sstep(.0, .22, fy) * (1 - .6 * sstep(.82, 1, fy))
    t.height[i] = (.4 + .45 * pan) * (.35 + .65 * fy) * lap
    const seam = fx < .05 || fx > .95 || fy < .04 ? .62 : 1
    const moss = sstep(.62, .85, mottle[i]) * .16
    put(t, i, clamp01(shades[row * cols + col] * seam * (.9 + .12 * fine[i]) * (1 - moss)), [1, 1 + moss * .45, 1 - moss * .2])
    t.rough[i] = .8
  }
  return t
}

// Asphalt: fine aggregate (bright and dark flecks), larger mottling, tar-filled cracks and the odd patch
export function asphalt(n = 512, seed = 3) {
  const t = make(n), fine = fbm(n, 96, seed, 2), mid = fbm(n, 12, seed + 1, 4), big = fbm(n, 3, seed + 2, 3), r = rng(seed)
  const crack = new Float32Array(n * n)
  // cracks: random walks that wrap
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
    if (big[i] > .66 && mid[i] > .5) g -= .07 // a darker patch of repair
    if (crack[i]) g *= .55
    t.height[i] = clamp01(.5 + .5 * (fine[i] - .5) + (crack[i] ? -.4 : 0))
    put(t, i, clamp01(g), [1, 1, 1.03])
    t.rough[i] = .88 - .1 * (fine[i] > .72 ? 1 : 0)
  }
  return t
}

// Rough stone (a house's plinth): rounded stones with mortar between them
// Rendered plaster: a fine sand grain, soft trowel marks and a few hairline cracks, in a pale tone the paint tints
export function plaster(n = 256, seed = 8) {
  const t = make(n), a = fbm(n, 4, seed, 4), b = fbm(n, 32, seed + 3, 2), c = fbm(n, 2, seed + 9, 3), r = rng(seed)
  for (let i = 0; i < n * n; i++) {
    t.height[i] = clamp01(.35 + a[i] * .35 + b[i] * .3)
    put(t, i, clamp01(.9 + (a[i] - .5) * .1 + (b[i] - .5) * .08 - (c[i] > .62 ? .04 : 0)))
    t.rough[i] = .9
  }
  // hairline cracks: short wandering dark strokes (wrapped)
  for (let k = 0; k < 5; k++) {
    let x = r() * n, y = r() * n, ang = r() * 6.28
    for (let s = 0; s < 40; s++) {
      ang += r.range(-.5, .5); x += Math.cos(ang); y += Math.sin(ang)
      const i = (Math.floor((y + n) % n)) * n + Math.floor((x + n) % n)
      t.height[i] = Math.max(0, t.height[i] - .3); t.rgb[i * 3] *= .88; t.rgb[i * 3 + 1] *= .88; t.rgb[i * 3 + 2] *= .88
    }
  }
  return t
}

export function stone(n = 256, seed = 4) {
  const t = make(n), rough = fbm(n, 24, seed, 3), r = rng(seed), K = 14
  const pts = Array.from({ length: K * K }, (_, i) => [(i % K + r.range(.15, .85)) / K * n, (Math.floor(i / K) + r.range(.15, .85)) / K * n, r.range(.7, 1)])
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const cx = Math.floor(x / n * K), cy = Math.floor(y / n * K)
    let d1 = 1e9, d2 = 1e9, k = 0
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const wx = (cx + dx + K) % K, wy = (cy + dy + K) % K, p = pts[wy * K + wx]
      const ox = (cx + dx < 0 ? -n : cx + dx >= K ? n : 0), oy = (cy + dy < 0 ? -n : cy + dy >= K ? n : 0)
      const d = Math.hypot(x - (p[0] + ox), y - (p[1] + oy))
      if (d < d1) { d2 = d1; d1 = d; k = wy * K + wx } else if (d < d2) d2 = d
    }
    const edge = sstep(0, n / K * .22, d2 - d1), i = y * n + x
    t.height[i] = edge * (.7 + .3 * rough[i])
    put(t, i, clamp01(pts[k][2] * (.62 + .3 * rough[i]) * (.45 + .55 * edge)), [1, .98, .94])
    t.rough[i] = .92
  }
  return t
}

// Planks (door, deck, fence): boards along x with grain, gaps and a few knots; tinted by the vertex colour
export function planks(n = 256, { rows = 6, seed = 5 } = {}) {
  const t = make(n), grain = fbm(n, 3, seed, 4, 60), r = rng(seed)
  const shade = Float32Array.from({ length: rows }, () => r.range(.82, 1))
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, bw = n / rows, k = Math.floor(y / bw), f = fract(y / bw)
    const gap = f < .04 || f > .96
    t.height[i] = gap ? 0 : .6 + .3 * grain[i]
    put(t, i, clamp01(shade[k] * (.78 + .34 * grain[i]) * (gap ? .45 : 1)))
    t.rough[i] = .8
  }
  return t
}

// Brick (the chimney's): running bond, each brick its own shade, pale mortar
export function brick(n = 256, seed = 6) {
  const t = make(n), fine = fbm(n, 48, seed, 2), r = rng(seed), rows = 12, cols = 6
  const sh = Float32Array.from({ length: rows * cols }, () => r.range(.72, 1.05))
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, row = Math.floor(y / (n / rows)), fy = fract(y / (n / rows))
    const xo = x + (row % 2 ? n / cols / 2 : 0), col = Math.floor(xo / (n / cols)) % cols, fx = fract(xo / (n / cols))
    const mortar = fy < .12 || fx < .06
    t.height[i] = mortar ? 0 : .7 + .25 * fine[i]
    put(t, i, mortar ? .78 : clamp01(sh[row * cols + col % cols] * (.88 + .2 * fine[i])), mortar ? [1, 1, 1] : [1, .93, .9])
    t.rough[i] = .9
  }
  return t
}

// Bark: long fissures with ridges between them (spruce and pine dark and scaly, birch pale with dark lenticels)
export function bark(n = 256, kind = 'spruce', seed = 7) {
  const t = make(n), cells = kind === 'birch' ? 3 : 10
  const ridge = fbm(n, cells, seed, 4, 2), fine = fbm(n, 64, seed + 1, 2), r = rng(seed)
  const marks = new Float32Array(n * n)
  if (kind === 'birch') for (let m = 0; m < 70; m++) {
    const x = r() * n, y = r() * n, w = r.range(6, 22), h = r.range(1.5, 3)
    for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) marks[(Math.floor(y + dy) % n) * n + Math.floor(x + dx) % n] = 1
  }
  for (let i = 0; i < n * n; i++) {
    const fis = sstep(.35, .6, ridge[i])
    t.height[i] = kind === 'birch' ? .6 + .15 * fine[i] : fis
    const g = kind === 'birch' ? .88 - .05 * fine[i] - (marks[i] ? .55 : 0) : (.3 + .5 * fis) * (.85 + .25 * fine[i])
    put(t, i, clamp01(g), kind === 'birch' ? [1, 1, .97] : [1, .93, .86])
    t.rough[i] = .95
  }
  return t
}

// a height field as a tangent-space normal map (Uint8 rgb, n*n*3), wrapping at the edges; strength in height-per-texel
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
