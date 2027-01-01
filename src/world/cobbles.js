// Old Borgå's cobbles as pictures: rows of grey granite setts with rounded, uneven tops in sunken joints of sand, as
// plain arrays (no DOM, no three.js, so tests run it headless). Both repeat every SPAN units each way. cobblemat.js lays
// them on the lanes, the cobbled roads and their junctions.
import { lerp, rng, smooth } from './geo.js'

export const SPAN = 2.4 // units a picture covers
export const COLS = 11, ROWS = 14 // setts in a picture, across and along
export const DEPTH = .038 // units from the highest stone to the bottom of a joint
const JOINT = .05 // a joint's half width, as a share of a sett

// { n, tone: rgb its colour (sRGB) and a its height, relief: rg the normal's x and y, b how rough }
export function cobbles(n = 512, seed = 51) {
  const r = rng(seed), size = n * n, tone = new Uint8Array(size * 4), relief = new Uint8Array(size * 4), height = new Float32Array(size)
  // each sett its own: how light, how warm, how high, which way it leans, how it stands in its place
  const setts = Array.from({ length: COLS * ROWS }, () => ({
    light: r.range(-17, 17), warm: r() < .25 ? r.range(6, 15) : r.range(-3, 3), high: r.range(.8, 1),
    lx: r.range(-.09, .09), ly: r.range(-.09, .09), dx: r.range(-.02, .02), dy: r.range(-.02, .02), round: r.range(.09, .17),
  }))
  // smooth noise that repeats with the picture
  const noise = cells => {
    const v = Float32Array.from({ length: cells * cells }, () => r())
    return (x, y) => {
      const a = x * cells, b = y * cells, i = Math.floor(a), j = Math.floor(b), s = smooth(0, 1, a - i), t = smooth(0, 1, b - j)
      const at = (p, q) => v[(q % cells) * cells + p % cells]
      return lerp(lerp(at(i, j), at(i + 1, j), s), lerp(at(i, j + 1), at(i + 1, j + 1), s), t)
    }
  }
  const wave = noise(44), grain = noise(150), sand = noise(90), dirt = noise(7)
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) {
    const u = (x + .5) / n, v = (y + .5) / n, row = Math.floor(v * ROWS), a = u * COLS + (row % 2) * .5, col = Math.floor(a)
    const s = setts[row * COLS + col % COLS], fx = a - col - .5 - s.dx, fy = v * ROWS - row - .5 - s.dy
    // (how far inside the sett's edge: a square with rounded corners, a little knocked about)
    const h = .5 - JOINT - s.round, px = Math.abs(fx) - h, py = Math.abs(fy) - h
    const inside = s.round - Math.hypot(Math.max(px, 0), Math.max(py, 0)) - Math.min(Math.max(px, py), 0) + (wave(u, v) - .5) * .05
    const top = smooth(-.02, .085, inside), g = grain(u, v), old = dirt(u, v)
    const stone = s.high * (.86 + .14 * smooth(.02, .3, inside)) + s.lx * fx + s.ly * fy + (g - .5) * .05, low = .16 + sand(u, v) * .14
    height[i] = Math.max(0, Math.min(1, lerp(low, stone, top)))
    // (the joints lie in the stones' shade)
    const shade = .82 + .18 * smooth(.1, .75, height[i]), light = s.light + (g - .5) * 26 + (old - .5) * 14
    const rock = [150 + light + s.warm, 145 + light, 137 + light - s.warm], earth = [112, 103, 91].map(c => c + (sand(u, v) - .5) * 30)
    for (let c = 0; c < 3; c++) tone[i * 4 + c] = Math.max(0, Math.min(255, lerp(earth[c], rock[c], top) * shade))
    tone[i * 4 + 3] = Math.round(height[i] * 255)
    // (worn smooth on top, rough in the joints)
    relief[i * 4 + 2] = 255 * lerp(1, .66 + (g - .5) * .2, top * smooth(.6, .95, height[i]))
    relief[i * 4 + 3] = 255
  }
  // the normals, from the heights round about, right across the picture's edges (in the world's measure)
  const k = DEPTH / (2 * SPAN / n)
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) {
    const dx = (height[y * n + (x + n - 1) % n] - height[y * n + (x + 1) % n]) * k, dy = (height[(y + n - 1) % n * n + x] - height[(y + 1) % n * n + x]) * k
    const l = 127.5 / Math.hypot(dx, dy, 1)
    relief[i * 4] = Math.round(127.5 + dx * l); relief[i * 4 + 1] = Math.round(127.5 + dy * l)
  }
  return { n, tone, relief }
}
