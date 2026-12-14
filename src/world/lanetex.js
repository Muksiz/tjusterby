// The small roads' texture (lanes.js): three strips side by side, each a lane's whole width, repeating along it: worn
// asphalt with gravel shoulders, a dirt road (two ruts and a grassy ridge) and Old Porvoo's cobbles. The alpha is how
// much snow lies there (the material is opaque): less where the wheels go. No DOM, no three.js.
import { rng, smooth, lerp } from './geo.js'
import { STRIPS } from './lanes.js'

export const STRIP = 128, TALL = 512

export function laneTile() {
  const width = STRIP * STRIPS, height = TALL, color = new Uint8Array(width * height * 4), r = rng(61)
  // smooth noise, wrapping along the lane
  const noise = (nx, ny) => {
    const v = Float32Array.from({ length: (nx + 1) * ny }, () => r.range(-1, 1))
    return (u, w) => {
      const x = u * nx, y = w * ny, i = Math.floor(x), j = Math.floor(y), t = smooth(0, 1, x - i), s = smooth(0, 1, y - j)
      const at = (a, b) => v[(b % ny) * (nx + 1) + a]
      return lerp(lerp(at(i, j), at(Math.min(nx, i + 1), j), t), lerp(at(i, j + 1), at(Math.min(nx, i + 1), j + 1), t), s)
    }
  }
  const big = noise(5, 14), mid = noise(14, 48), edge = noise(2, 40)
  const put = (x, y, strip, [cr, cg, cb], snow) => {
    const i = (y * width + strip * STRIP + x) * 4
    color[i] = cr; color[i + 1] = cg; color[i + 2] = cb; color[i + 3] = 255 * Math.max(0, Math.min(1, snow))
  }
  const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k))
  const shade = (c, d) => c.map(v => Math.max(0, Math.min(255, v + d)))
  for (let y = 0; y < height; y++) for (let x = 0; x < STRIP; x++) {
    const u = (x + .5) / STRIP, v = y / height, soil = big(u, v), grain = mid(u, v), dust = r.range(-1, 1)
    // (how far out from the middle: 0 to 1 at the edge, the edge itself ragged)
    const out = Math.abs(u - .5) * 2, ragged = out + .07 * edge(u, v) + .04 * grain
    const wheel = 1 - smooth(.08, .26, Math.abs(out - .5))
    const tone = 7 * soil + 5 * grain + 6 * dust
    // asphalt, patched and worn, its shoulders gravel
    const tar = shade([104, 105, 107], tone + 9 * wheel)
    put(x, y, 0, mix(tar, shade([143, 133, 112], tone * 1.6), smooth(.74, .86, ragged)), .9 - .25 * wheel)
    // dirt: brown ruts, a ridge of grass down the middle, the verges grown over
    const earth = shade(mix([167, 141, 104], [128, 103, 74], wheel), tone * 1.8)
    const grass = shade([124, 133, 78], tone * 2)
    const ridge = (1 - smooth(.08, .26, out + .12 * grain)) * smooth(-.5, .2, soil + grain)
    put(x, y, 1, mix(mix(earth, grass, ridge * .85), grass, smooth(.72, .94, ragged)), .95 - .55 * wheel)
  }
  // cobbles: rows of granite setts in dark joints, every other row half a sett on
  const SW = 10, SH = 8
  for (let y = 0; y < height; y++) for (let x = 0; x < STRIP; x++) put(x, y, 2, [78, 72, 66], .9)
  for (let row = 0; row * SH < height; row++) for (let x0 = row % 2 ? -SW / 2 : 0; x0 < STRIP; x0 += SW) {
    const v = r.range(-16, 16), warm = r() < .25 ? 9 : 0
    for (let y = row * SH + 1; y < Math.min(height, row * SH + SH - 1); y++) for (let x = Math.max(0, x0 + 1); x < Math.min(STRIP, x0 + SW - 1); x++) {
      put(x, y, 2, shade([134 + warm, 128, 118 - warm], v + (y === row * SH + 1 ? 14 : 0) + 4 * r.range(-1, 1)), .75)
    }
  }
  return { width, height, color }
}
