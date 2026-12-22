// What lies on the ground by the jungle lake (issue #427), worked out in code: a litter of fallen leaves, and weathered
// rock with its cracks. Two square tiles that repeat, as layers: how light (r), its slopes (g, b), and what it is made of
// (a: litter, dry leaf to green; rock, lichen). surfaces.js (wild) lays and colours them. No three.js.
import { rng } from '../../world/geo.js'

const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
// smooth noise that repeats after n cells, octave by octave
function noise(size, n, octaves, r) {
  const out = new Float32Array(size * size)
  let k = .5
  for (let o = 0; o < octaves; o++, n *= 2, k *= .5) {
    const g = Float32Array.from({ length: n * n }, () => r())
    for (let y = 0, i = 0; y < size; y++) {
      const v = y / size * n, j = Math.floor(v), q = ease(0, 1, v - j), a = j * n, b = (j + 1) % n * n
      for (let x = 0; x < size; x++, i++) { const u = x / size * n, c = Math.floor(u), d = (c + 1) % n, p = ease(0, 1, u - c); out[i] += k * ((g[a + c] * (1 - p) + g[a + d] * p) * (1 - q) + (g[b + c] * (1 - p) + g[b + d] * p) * q) }
    }
  }
  return out
}
function write(out, layer, size, tone, height, made, steep) {
  const m = size - 1, o = layer * size * size * 4
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    const dx = height[y * size + (x + 1 & m)] - height[y * size + (x - 1 & m)], dy = height[(y + 1 & m) * size + x] - height[(y - 1 & m) * size + x], p = o + i * 4
    out[p] = clamp(tone[i]) * 255; out[p + 1] = clamp(.5 - dx * steep) * 255; out[p + 2] = clamp(.5 - dy * steep) * 255; out[p + 3] = clamp(made[i]) * 255
  }
}
export function wildMaps(size = 512) {
  const r = rng(2718), n = size * size, m = size - 1, out = new Uint8Array(n * 8), soft = noise(size, 5, 5, r), grain = noise(size, 48, 3, r)
  { // earth, then leaf upon leaf: each a little tilted, folded along its midrib, its edge in the shade of the next
    const tone = new Float32Array(n), high = new Float32Array(n), made = new Float32Array(n), count = 1500
    for (let i = 0; i < n; i++) { tone[i] = .16 + .2 * grain[i]; high[i] = soft[i] * .5 + grain[i] * .3 }
    for (let k = 0; k < count; k++) {
      const X = r() * size, Y = r() * size, a = r() * 6.2832, L = size * r.range(.018, .05), W = L * r.range(.28, .55), c = Math.cos(a), s = Math.sin(a), age = k / count, lit = r.range(.3, .8) * (.5 + .5 * age), of = r() < .17 ? r.range(.75, 1) : r.range(.08, .55), tilt = r.range(-.22, .22), curl = r.range(.05, .3), R = Math.ceil(L) + 2
      for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
        const u = (x * c + y * s) / L, v = (-x * s + y * c) / W; if (Math.abs(u) > 1.02) continue
        const half = (1 - u * u) ** .8 * (1 - .22 * u), e = Math.abs(v) / Math.max(.02, half), i = (Math.round(Y + y) & m) * size + (Math.round(X + x) & m)
        if (e < 1) {
          const rib = ease(.13, 0, Math.abs(v)), vein = .5 + .5 * Math.sin((u - Math.abs(v) * .5) * 26)
          tone[i] = lit * (.82 + .1 * vein + .25 * rib + .12 * (v > 0 ? 1 : -1) - .25 * ease(.75, 1, e)) * (.75 + .5 * grain[i]); made[i] = of
          high[i] = .8 + age * .7 + tilt * u + curl * Math.abs(v) - .1 * rib + vein * .02
        } else if (e < 1.5) tone[i] *= .72 + .28 * (e - 1) * 2
      }
    }
    write(out, 0, size, tone, high, made, 1.15 * size / 512)
  }
  { // rock: lumps and grain, split by cracks that wander, pits where the rain stands
    const tone = new Float32Array(n), high = new Float32Array(n), made = new Float32Array(n), bend = noise(size, 4, 4, r), bend2 = noise(size, 6, 4, r), spots = noise(size, 9, 5, r)
    const pts = Array.from({ length: 13 }, () => [r() * size, r() * size]), wrap = v => { v = Math.abs(v); return v > size / 2 ? size - v : v }
    for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
      const X = x + (bend[i] - .5) * size * .34, Y = y + (bend2[i] - .5) * size * .34; let a = 1e9, b = 1e9
      for (const p of pts) { const dx = wrap((X - p[0]) % size), dy = wrap((Y - p[1]) % size), d = dx * dx + dy * dy; if (d < a) { b = a; a = d } else if (d < b) b = d }
      const crack = ease(size * .022, 0, Math.sqrt(b) - Math.sqrt(a)) * ease(.36, .55, soft[i]), pit = ease(.6, .72, grain[i]), lichen = ease(.54, .6, spots[i])
      high[i] = soft[i] * 2.6 + grain[i] * .55 - crack * .55 - pit * .22 + lichen * .05
      tone[i] = (.3 + .55 * soft[i] + .3 * grain[i]) * (1 - .62 * crack) * (1 - .28 * pit); made[i] = lichen * (.6 + .4 * grain[i])
    }
    write(out, 1, size, tone, high, made, 2.1 * size / 512)
  }
  return out
}
