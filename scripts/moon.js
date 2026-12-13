// Bake the Moon's near side, as seen from Earth, into public/moon.webp for the night sky (src/world/atmosphere.js).
// Run from the repo root with bun scripts/moon.js <lroc_color_poles_1k.jpg>, the equirectangular colour map from
// NASA's Scientific Visualization Studio CGI Moon Kit (https://svs.gsfc.nasa.gov/4720, public domain; credit
// NASA/GSFC/Arizona State University). Requires ImageMagick.
import { execFileSync } from 'node:child_process'

const W = 1024, H = 512, N = 512
const src = execFileSync('magick', [process.argv[2], '-resize', `${W}x${H}!`, '-depth', '8', 'rgb:-'], { maxBuffer: W * H * 4 })
const out = new Uint8ClampedArray(N * N * 3)
// bilinear, wrapping in longitude
function sample(u, v, c) {
  const x = u * W - .5, y = Math.max(0, Math.min(H - 1, v * H - .5)), x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0
  const at = (i, j) => src[(Math.min(H - 1, j) * W + (i + W) % W) * 3 + c]
  return (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy
}
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  let x = (i + .5) / N * 2 - 1, y = 1 - (j + .5) / N * 2
  // (past the limb the rim's colour runs on, so the mipmaps have no dark fringe)
  const r = Math.hypot(x, y)
  if (r > .999) { x *= .999 / r; y *= .999 / r }
  const z = Math.sqrt(1 - x * x - y * y)
  const u = .5 + Math.atan2(x, z) / (2 * Math.PI), v = .5 - Math.asin(y) / Math.PI
  // a touch of limb darkening, and more contrast between the seas and the highlands than the flat map has
  const limb = .8 + .2 * Math.sqrt(z)
  for (let c = 0; c < 3; c++) out[(j * N + i) * 3 + c] = 255 * (sample(u, v, c) / 255) ** 1.35 * 1.3 * limb
}
execFileSync('magick', ['-size', `${N}x${N}`, '-depth', '8', 'rgb:-', '-quality', '90', 'public/moon.webp'], { input: Buffer.from(out.buffer) })
