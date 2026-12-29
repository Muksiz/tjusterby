// What stands outside the great windows of the cult's hall (oilcult.js), in the story's first mission only: no rock and no
// refinery above, but open space, where the hall hangs among the stars, and in it the cult's own refinery on a floating island,
// another upside down over it, a pipe winding from the one to the other, smaller ones on rocks of their own, and plants without number
// further and further off. It is laid out as far scenery: each thing is a model made once, with its lamps' light worked out
// into its corners, and set down many times (PLACED); every lamp is a point of light. story/abyssworld.js draws it.
// All in metres from the middle of the hall's floor, y up, the windows towards +z. No DOM, no three.js (tests/abyss.test.js).
import { rng } from '../geo.js'
import { createSite, paint } from './oilkit.js'
import { HALL } from './oilcult.js'

const { cos, sin, hypot, PI, min, max, sqrt, abs } = Math, TAU = PI * 2
// how far the hollow goes, and how near the hall anything may come: only its own ledge is nearer
export const DEEP = 1700, CLEAR = HALL.r + 6
const AMBER = [1, .56, .2], TOXIC = [.36, 1, .45], ICE = [.4, .72, 1], RED = [1, .1, .05]
const STEEL = paint(0x8b98a2, .5), DARK = paint(0x46525c, .4), PALE = paint(0xb9c2c6, .6), BLUE = paint(0x2f5f9f, .5), STONE = paint(0x55606a, .1), EARTH = paint(0x3a4048, .1), GLOW = paint(0xffa23c, 0, { glow: 1 })

// ---------- a model: what it is built of, and its lamps ----------
function model(fn) {
  const s = createSite({ deep: true }), lamps = [], fires = []
  s.chunk('m'); const c = s.chunks.get('m')
  // (k: how strong; s: how wide it shows; cast: how much of it falls on what is round it; run: which place it has in a row of lamps that light one after another, 0..1)
  fn({ s, buf: c.main, lamp: (x, y, z, col = AMBER, k = 1, o = {}) => lamps.push({ x, y, z, c: col, k, s: 1.5, run: -1, ...o }), fire: (x, y, z, h, col = AMBER) => fires.push({ x, y, z, h, c: col }) })
  return { buf: c.main, lamps, fires, lit: bake(c.main, lamps, fires) }
}
// the light of a model's lamps on each of its corners: the square root of it, a quarter of it to a whole
const REACH = 34
function bake(b, lamps, fires) {
  const out = new Uint8Array(b.n * 4), all = [...lamps.map(l => ({ ...l, w: l.k * (l.cast ?? 7), far: REACH })), ...fires.map(f => ({ ...f, y: f.y + f.h * .4, w: f.h * f.h * 1.6, far: 1e9 }))]
  for (let i = 0; i < b.n; i++) {
    const x = b.pos[i * 3], y = b.pos[i * 3 + 1], z = b.pos[i * 3 + 2], nx = b.nrm[i * 4] / 127, ny = b.nrm[i * 4 + 1] / 127, nz = b.nrm[i * 4 + 2] / 127
    let r = 0, g = 0, e = 0
    for (const l of all) {
      const dx = l.x - x; if (dx > l.far || dx < -l.far) continue
      const dz = l.z - z; if (dz > l.far || dz < -l.far) continue
      const dy = l.y - y, d2 = dx * dx + dy * dy + dz * dz, face = (dx * nx + dy * ny + dz * nz) / sqrt(d2 + .01)
      if (face < -.25) continue
      const k = l.w * (face + .25) / (d2 + 5); r += l.c[0] * k; g += l.c[1] * k; e += l.c[2] * k
    }
    out[i * 4] = min(255, sqrt(r / 4) * 255); out[i * 4 + 1] = min(255, sqrt(g / 4) * 255); out[i * 4 + 2] = min(255, sqrt(e / 4) * 255); out[i * 4 + 3] = 255
  }
  return out
}

// ---------- what the models are built of ----------
// the torn-off rock something stands on: its top at y, r wide, running out in a point h below. Facets, not rounded
function crag({ buf }, r, h, seed, { y = 0, top = true, seg = 26, inner = 0 } = {}) {
  const rnd = rng(seed), rows = [[1, 0], [1.03, .05], [.86, .2], [.66, .38], [.4, .62], [.17, .85], [0, 1]], P = rows.map(([k, t], j) => Array.from({ length: seg }, (_, i) => { const a = (i + (j % 2) / 2) / seg * TAU, q = r * k * (j ? .8 + rnd() * .36 : .95 + rnd() * .08); return [cos(a) * q, y - h * t * (j ? .85 + rnd() * .3 : 1), sin(a) * q] }))
  const tri = (a, b, c, up) => {
    const u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]); let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = hypot(...n) || 1
    const m = [a[0] + b[0] + c[0], up ? 1e9 : 0, a[2] + b[2] + c[2]], s = n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0 ? -1 / l : 1 / l; n = n.map(v => v * s)
    buf.t(...[a, b, c].map(p => buf.v(...p, ...n, up ? EARTH : STONE)))
  }
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < seg; i++) { const e = (i + 1) % seg, A = P[j], B = P[j + 1]; if (j % 2) { tri(A[i], A[e], B[e]); tri(A[i], B[e], B[i]) } else { tri(A[i], A[e], B[i]); tri(A[e], B[e], B[i]) } }
  if (top) for (let i = 0; i < seg; i++) { const a = P[0][i], b = P[0][(i + 1) % seg], q = p => [p[0] * inner, p[1], p[2] * inner]; tri(a, b, q(a), true); if (inner) tri(b, q(b), q(a), true) }
}
// a distillation column with its galleries
function column(m, x, z, r, h, p = STEEL, seg = 10) {
  const { s, lamp } = m
  s.lathe(x, 0, z, [[r * 1.25, 0], [r, h * .06], [r, h * .55], [r * .82, h * .6], [r * .82, h * .97], [r * .45, h]], p, { seg })
  const n = max(2, h / 9 | 0)
  for (let k = 1; k <= n; k++) { const y = h * (k - .15) / n, q = (y > h * .58 ? r * .82 : r) + 1.1, a = k * 2.4 + x; s.lathe(x, y, z, [[q - 1.1, 0], [q, 0], [q, 1]], DARK, { seg, sharp: true }); lamp(x + cos(a) * q, y + 1.3, z + sin(a) * q, k % 4 === 3 ? TOXIC : AMBER); if (k % 2) lamp(x - cos(a) * q, y + 1.3, z - sin(a) * q) }
  s.pipe([[x + r + .5, h * .9, z], [x + r + .7, h * .5, z], [x + r + .7, 1, z]], .3, PALE, { seg: 5 })
  lamp(x, h + 1, z, RED, 1, { blink: .3 + (x * 3 + z) % 5 * .03, s: 2 })
}
function stack(m, x, z, r, h) {
  m.s.lathe(x, 0, z, [[r * 1.7, 0], [r * 1.2, h * .4], [r, h], [r * .85, h], [r * .85, h - 2]], STONE, { seg: 12 })
  for (const t of [.55, .97]) { m.s.lathe(x, h * t, z, [[r, 0], [r + 1.2, 0], [r + 1.2, .9]], DARK, { seg: 10, sharp: true }); for (const a of [0, PI]) m.lamp(x + cos(a) * (r + 1.2), h * t + 1, z + sin(a) * (r + 1.2), RED, 1, { blink: .36, s: 2.2 }) }
}
// a mast of four legs with a fire on it
function flare(m, x, z, h, fire, col) {
  const w = h * .045
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) m.s.bar(x + a * w, 0, z + b * w, x + a * .5, h, z + b * .5, .4, STEEL)
  for (let k = 1; k < 8; k++) { const y = h * k / 8, q = w + (.5 - w) * k / 8, e = w + (.5 - w) * (k - 1) / 8, y0 = h * (k - 1) / 8; for (let i = 0; i < 4; i++) { const A = [[1, 1], [-1, 1], [-1, -1], [1, -1]][i], B = [[-1, 1], [-1, -1], [1, -1], [1, 1]][i]; m.s.bar(x + A[0] * e, y0, z + A[1] * e, x + B[0] * q, y, z + B[1] * q, .22, DARK) } }
  m.s.cyl(x, 0, z, .7, h + 1.5, PALE, { seg: 8 }); m.fire(x, h + 1.5, z, fire, col)
}
function sphere(m, x, z, r) {
  const y = r + 3; m.s.lathe(x, y, z, Array.from({ length: 11 }, (_, k) => { const a = -PI / 2 + k / 10 * PI; return [cos(a) * r, sin(a) * r] }), PALE, { seg: 16 })
  for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; m.s.bar(x + cos(a) * r * .95, 0, z + sin(a) * r * .95, x + cos(a) * r * .95, y, z + sin(a) * r * .95, .5, STEEL) }
  m.s.lathe(x, y + r, z, [[2, 0], [2, .9]], DARK, { seg: 8 }); m.lamp(x + 2, y + r + 1.6, z); m.lamp(x + r + 1, 2.5, z + 1); m.lamp(x - r - 1, 2.5, z - 1)
}
function tank(m, x, z, r, h, p = PALE) {
  m.s.lathe(x, 0, z, [[r, 0], [r, h], [0, h + r * .14]], p, { seg: 20, sharp: true }); m.s.lathe(x, h, z, [[r + .3, -.4], [r + .3, .9]], DARK, { seg: 20 })
  const a = x * .7 + z; m.lamp(x + cos(a) * r, h + 1.6, z + sin(a) * r); m.lamp(x - cos(a) * (r + 1), 3, z - sin(a) * (r + 1))
}
// an open steel frame of n storeys with vessels on them
function frame(m, x, z, w, d, n, H = 6) {
  const { s } = m
  for (const a of [-1, 0, 1]) for (const b of [-1, 1]) s.box(x + a * w / 2, 0, z + b * d / 2, .5, n * H, .5, BLUE)
  for (let k = 1; k <= n; k++) {
    s.box(x, k * H - .3, z, w + 1.6, .3, d + 1.6, DARK); for (const b of [-1, 1]) s.box(x, k * H + 1, z + b * (d / 2 + .7), w + 1.6, .12, .12, STEEL)
    if (k < n) s.vessel(x - w * .2 + (k % 2) * w * .3, k * H + 1.9, z, 1.5, w * .55, k % 2 ? PALE : STEEL, { seg: 8 })
    for (const a of [-1, 1]) m.lamp(x + a * w * .4, k * H - 1, z + (k % 2 ? a : -a) * d * .45)
  }
  s.vessel(x, n * H + 2.2, z, 1.8, w * .7, PALE, { seg: 10 }); m.lamp(x + w / 2, n * H + 2, z + d / 2)
}
function furnace(m, x, z) {
  const { s } = m
  s.box(x, 2, z, 12, 11, 8, STONE); for (const a of [-4, 0, 4]) { s.box(x + a, 0, z, .8, 2, 7, DARK); for (const b of [-1, 1]) s.box(x + a, 4, z + b * 4.03, 1.6, 1.2, .1, GLOW); m.lamp(x + a, 1, z, [1, .4, .1], 1.2) }
  s.lathe(x, 13, z, [[4, 0], [1.6, 5], [1.5, 24], [1.2, 24]], STEEL, { seg: 10 }); m.lamp(x, 38, z, RED, 1, { blink: .33, s: 2 })
}
// pipes on trestles from (x0, z0) to (x1, z1), along x or z
function rack(m, x0, z0, x1, z1, y = 6) {
  const l = hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / l, uz = (z1 - z0) / l, n = max(1, l / 9 | 0)
  for (let k = 0; k < 6; k++) { const o = (k - 2.5) * 1.1, h = y + (k % 3 === 1 ? 1.8 : 0); m.s.bar(x0 - uz * o, h, z0 + ux * o, x1 - uz * o, h, z1 + ux * o, .5 + k % 2 * .25, [PALE, STEEL, BLUE][k % 3]) }
  for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n; for (const e of [-3.4, 3.4]) m.s.bar(x - uz * e, 0, z + ux * e, x - uz * e, y + 2.4, z + ux * e, .4, DARK); m.s.bar(x + uz * 3.4, y - .5, z - ux * 3.4, x - uz * 3.4, y - .5, z + ux * 3.4, .4, DARK); m.lamp(x - uz * 3.6, y + 3, z + ux * 3.6, AMBER, .8) }
}
function house(m, x, z, w, h, d) {
  m.s.box(x, 0, z, w, h, d, STONE); m.s.box(x, h, z, w + .8, .5, d + .8, DARK)
  for (let y = 2; y + 2 < h; y += 4) for (const b of [-1, 1]) m.s.box(x, y, z + b * (d / 2 + .03), w * .86, 1.3, .1, GLOW)
  m.lamp(x + w / 2 + .5, 3, z)
}

// ---------- the models ----------
// the refinery itself, 130 m from the middle to the edge at the most, its tallest nearest the middle
const MAIN = m => {
  const rnd = rng(1948)
  crag(m, 122, 150, 7, { seg: 40 })
  rack(m, -92, 0, 92, 0); rack(m, 0, -92, 0, 88, 9.5); rack(m, -62, 42, 62, 42); rack(m, -62, -46, 62, -46)
  for (const [x, z, r, h] of [[-14, -14, 3.4, 74], [-24, -20, 2.4, 52], [-34, -12, 2.9, 60], [14, -16, 2.6, 66], [25, -13, 3.6, 48], [36, -19, 2, 57], [16, 14, 2.6, 44], [28, 19, 3, 62], [-18, 18, 3, 55], [-30, 24, 2.2, 38], [-44, -30, 2.4, 42], [48, 26, 2.2, 36], [8, 27, 1.8, 47], [-8, -31, 2, 40]]) column(m, x, z, r, h)
  stack(m, -52, 14, 3.2, 92); stack(m, 54, -30, 3.6, 104); stack(m, 62, 8, 2.4, 70)
  flare(m, -84, -34, 84, 26, AMBER); flare(m, 82, 40, 72, 21, AMBER)
  frame(m, -40, 9, 16, 9, 6); frame(m, 40, 9, 18, 9, 7); frame(m, 18, -32, 18, 10, 5); frame(m, -22, -36, 14, 9, 7); frame(m, 22, 33, 15, 8, 4); frame(m, -20, 34, 18, 8, 5)
  furnace(m, -62, -16); furnace(m, 62, -12); furnace(m, -52, 32)
  for (const [x, z, r] of [[-30, 66, 8], [-10, 72, 8], [12, 70, 8], [-50, 60, 7]]) sphere(m, x, z, r)
  for (const [x, z, r, h] of [[44, 62, 12, 13], [70, 58, 9, 11], [22, 92, 10, 11], [-14, 96, 9, 12], [-76, 36, 11, 14], [-84, 8, 9, 10], [0, -72, 13, 15], [30, -76, 12, 13], [-32, -74, 12, 14], [-60, -62, 11, 12], [62, -62, 12, 14], [88, -14, 9, 12]]) tank(m, x, z, r, h, rnd() < .3 ? BLUE : PALE)
  house(m, -70, -44, 14, 9, 10); house(m, 40, -58, 18, 13, 9); house(m, 92, 14, 9, 7, 14); house(m, -38, 90, 14, 9, 8)
}
const COLUMNS = m => {
  crag(m, 34, 48, 21, { seg: 22 }); rack(m, -26, 0, 26, 0)
  for (const [x, z, r, h] of [[-16, 8, 2.4, 44], [-6, 10, 3, 58], [6, 8, 2, 36], [15, 11, 2.6, 49], [-10, -11, 2.2, 33]]) column(m, x, z, r, h)
  frame(m, 12, -12, 14, 8, 4); tank(m, -22, -12, 6, 9); flare(m, 24, 4, 40, 11, TOXIC)
}
const TANKS = m => {
  crag(m, 38, 42, 33, { seg: 22 }); rack(m, -28, 0, 28, 0)
  for (const [x, z, r] of [[-18, 14, 7], [1, 17, 7], [19, 13, 6]]) sphere(m, x, z, r)
  for (const [x, z, r, h] of [[-20, -14, 9, 12], [2, -17, 10, 14], [22, -13, 8, 11]]) tank(m, x, z, r, h); stack(m, 31, 3, 1.8, 46)
}
// a plant so far off that it is only an outline and its lamps
const FAR = m => {
  crag(m, 60, 90, 45, { seg: 11 })
  for (const [x, z, r, h] of [[-26, 4, 4, 58], [-12, -8, 5, 82], [6, 6, 4, 66], [20, -6, 5, 92], [34, 8, 4, 48], [-40, -6, 5, 40]]) { m.s.cyl(x, 0, z, r, h, STEEL, { seg: 6, r1: r * .7 }); for (const t of [.3, .62, .9]) m.lamp(x + r, h * t, z + r, AMBER, 1.6, { s: 3 }); m.lamp(x, h + 1, z, RED, 1.4, { blink: .3, s: 3.5 }) }
  for (const [x, z, w, h] of [[-4, 22, 30, 16], [26, -26, 24, 22], [-32, -28, 26, 14]]) { m.s.box(x, 0, z, w, h, 14, STONE); m.lamp(x - w / 2, h, z + 7, AMBER, 1.6, { s: 3 }); m.lamp(x + w / 2, h * .5, z + 7, TOXIC, 1.2, { s: 3 }) }
}
// a small plant on a rock of its own, near enough for its pipes and galleries to be seen: two columns, a furnace under its
// chimney, a ball of gas, vessels in a frame, and a flare
const STILL = m => {
  const { s, lamp } = m
  crag(m, 17, 24, 57, { seg: 20 })
  s.lathe(0, -.1, 0, [[16.4, .5], [0, .5]], DARK, { seg: 24, sharp: true }); s.ring(0, 1.5, 0, 16, .14, STEEL, { seg: 24 }); for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; s.bar(cos(a) * 16, .4, sin(a) * 16, cos(a) * 16, 1.5, sin(a) * 16, .12, STEEL); if (k % 3 === 0) lamp(cos(a) * 16.2, 1.7, sin(a) * 16.2, AMBER, .5, { s: 1 }) }
  column(m, -7, 1, 1.7, 27, STEEL, 12); column(m, -2.4, 4.6, 1.3, 20, PALE, 12); column(m, -10.5, 5.6, 1, 15, PALE, 10)
  s.box(8, 1.6, 4, 8, 7, 5.4, STONE); for (const e of [-2.6, 0, 2.6]) { s.box(8 + e, .4, 4, .6, 1.2, 5, DARK); s.box(8 + e, 3, 1.27, 1.1, .9, .1, GLOW); lamp(8 + e, 1.2, .8, [1, .42, .1], .9) } s.lathe(8, 8.6, 4, [[2.7, 0], [1, 3.2], [.9, 14], [.75, 14]], STEEL, { seg: 12 }); lamp(8, 23.4, 4, RED, 1, { blink: .31, s: 1.8 })
  s.lathe(5, 5.2, -6, Array.from({ length: 11 }, (_, k) => { const a = -PI / 2 + k / 10 * PI; return [cos(a) * 3.6, sin(a) * 3.6] }), PALE, { seg: 18 }); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; s.bar(5 + cos(a) * 3.4, .4, -6 + sin(a) * 3.4, 5 + cos(a) * 3.4, 5.2, -6 + sin(a) * 3.4, .3, STEEL) } s.ring(5, 5.2, -6, 3.75, .18, BLUE, { seg: 18 }); lamp(5, 9.4, -6); lamp(1.4, 1.8, -8.4)
  for (const x of [-9, -4.5, 0]) for (const z of [-9, -5]) s.box(x, .4, z, .32, 9, .32, BLUE)
  for (const h of [3.4, 6.4, 9.4]) { s.box(-4.5, h, -7, 10, .2, 5, DARK); for (const z of [-9.5, -4.5]) s.box(-4.5, h + 1, z, 10, .09, .09, STEEL); lamp(-9.2, h - .6, -9.6, h > 6 ? ICE : AMBER, .9); lamp(.3, h - .6, -9.6, AMBER, .9) } s.vessel(-4.5, 5, -7, 1.1, 7.4, PALE, { seg: 10 }); s.vessel(-4.5, 8, -7, 1.1, 6.4, STEEL, { seg: 10 }); s.vessel(-4.5, 11.1, -7, 1.3, 8, PALE, { seg: 10 })
  for (let k = 0; k < 4; k++) s.pipe([[-7 + k * .5, 2 + k * .55, 1], [-7 + k * .5, 2 + k * .55, -2.4 + k * .4], [8 - k, 2 + k * .55, -2.4 + k * .4], [8 - k, 2 + k * .55, 2]], .2 + k % 2 * .1, [GLOW, PALE, BLUE, STEEL][(k + 1) % 4], { seg: 6 })
  flare(m, 12.4, 9, 24, 8, AMBER); lamp(0, -23, 0, TOXIC, 1, { blink: .2 })
}
// the ledge outside the panes: the edge of the piece of ground the hall came loose with
const LEDGE = m => crag(m, HALL.r + 2.1, 17, 91, { y: -.35, seg: 34, inner: .8 })
const ROCK = m => crag(m, 1, 1.5, 12, { seg: 7 })
// from under the hall's windows out to the island: a bridge nobody could build, bent like a bow, with its pipes; and the pipe
// that winds up round the island to the one hanging over it
export const BRIDGE = t => [22 * sin(t * PI * 1.5) * t, -5.5 - 22 * t * t - 9 * sin(t * PI), HALL.r + 1 + t * 166]
export const HELIX = t => { const a = -PI / 2 + t * TAU * 2.6, r = 128 + 26 * sin(t * PI); return [cos(a) * r, -26 + t * 204, 280 + t * 30 + sin(a) * r] }
const LINKS = m => {
  const { s } = m, N = 44, B = Array.from({ length: N + 1 }, (_, k) => BRIDGE(k / N)), row = (o, y) => B.map(([x, h, z]) => [x + o, h + y, z])
  for (let k = 0; k < N; k++) { const [a, b] = [B[k], B[k + 1]]; s.bar(...a, ...b, 2.6, DARK, { h: .3 }); for (const e of [-1.3, 1.3]) { s.bar(a[0] + e, a[1] + 1.2, a[2], b[0] + e, b[1] + 1.2, b[2], .12, STEEL); s.bar(a[0] + e, a[1], a[2], a[0] + e, a[1] + 1.2, a[2], .12, STEEL) } if (k > 1) m.lamp(a[0] + (k % 2 ? 1.3 : -1.3), a[1] + 1.35, a[2], ICE, .7, { run: k / N, s: .8, cast: 1.6 }) }
  for (const [o, y, r] of [[-.9, -.9, .45], [.1, -1.1, .6], [1, -.8, .35]]) s.pipe(row(o, y), r, o > .5 ? BLUE : PALE, { seg: 6, bend: .5 })
  const H = Array.from({ length: 131 }, (_, k) => HELIX(k / 130)); s.pipe(H, 2.6, PALE, { seg: 8, bend: .5 })
  H.forEach(([x, y, z], k) => { if (k % 2 === 0) m.lamp(x, y + 2.7, z, TOXIC, 1.3, { run: k / 26, s: 2.6 }) })
}

// ---------- where they stand ----------
// q: how it is turned (a quaternion); k: its size; spin: how fast it turns by itself (rad/s: only what has no lamps)
const about = (x, y, z, a) => { const l = hypot(x, y, z) || 1, s = sin(a / 2) / l; return [x * s, y * s, z * s, cos(a / 2)] }
const times = ([a, b, c, d], [e, f, g, h]) => [d * e + a * h + b * g - c * f, d * f - a * g + b * h + c * e, d * g + a * f - b * e + c * h, d * h - a * e - b * f - c * g]
export function turn([x, y, z, w], [a, b, c]) {
  const p = 2 * (y * c - z * b), q = 2 * (z * a - x * c), r = 2 * (x * b - y * a)
  return [a + w * p + y * r - z * q, b + w * q + z * p - x * r, c + w * r + x * q - y * p]
}
const UP = [0, 0, 0, 1], DOWN = about(0, 0, 1, PI)
export const ISLAND = { x: 0, y: -34, z: 285 }, OVER = { x: 14, y: 196, z: 325 }
export function placed(low = false) {
  const r = rng(75), far = [], rocks = [], yaw = a => about(0, 1, 0, a)
  // (what is worth seeing of a small plant is towards its own -z: turned to the hall)
  const facing = (x, z) => yaw(Math.atan2(x, z))
  // further and further out, some upside down, some on their side, denser behind the island than over one's shoulder
  for (let i = 0, n = low ? 18 : 34; far.length < n; i++) {
    const d = 460 + (DEEP - 460) * ((far.length + r()) / n) ** .9, a = (r() - .5) * 4.4, e = (r() - .5) * 1.5, p = { x: sin(a) * cos(e) * d, y: sin(e) * d, z: cos(a) * cos(e) * d }
    // (none before the drop: abyssworld.js)
    if (abs(a) < .24 && e > -.12 && e < .42 && i < 900) continue
    far.push({ ...p, k: .8 + r() * 1.1, q: times(yaw(r() * TAU), r() < .4 ? times(DOWN, about(1, 0, 0, (r() - .5) * .5)) : about(1, 0, 1, (r() - .5) * (r() < .25 ? 2.6 : .5))) })
  }
  for (let i = 0; i < (low ? 50 : 110); i++) { const d = CLEAR + 4 + 150 * r() ** 1.7, a = (r() - .5) * 3.6, h = (r() - .5) * (d * 1.2); rocks.push({ x: sin(a) * d, y: h, z: cos(a) * d, k: (.18 + r() ** 3 * 2.4) * (d < 40 ? .6 : 1), q: about(r() - .5, r() - .5, r() - .5, r() * 6), spin: (r() - .5) * .3 }) }
  return [
    { make: MAIN, at: [{ ...ISLAND, k: 1, q: UP }, { ...OVER, k: 1, q: times(yaw(.5), DOWN) }] },
    { make: COLUMNS, at: [{ x: -128, y: 6, z: 118, k: 1, q: times(yaw(.6), about(0, 0, 1, .16)) }, { x: 172, y: 62, z: 118, k: 1, q: times(yaw(2.2), about(1, 0, 0, 2.7)) }, { x: 196, y: -70, z: 208, k: 1.2, q: times(yaw(4), about(0, 0, 1, -.1)) }, { x: -230, y: 104, z: 250, k: 1.3, q: times(yaw(1), DOWN) }] },
    { make: TANKS, at: [{ x: 118, y: -12, z: 104, k: .9, q: times(yaw(-.5), about(0, 0, 1, -.14)) }, { x: -196, y: -58, z: 196, k: 1.2, q: times(yaw(1.9), about(1, 0, 0, .12)) }, { x: -118, y: 84, z: 158, k: 1, q: times(yaw(.3), about(0, 0, 1, 2.8)) }] },
    { make: FAR, at: far },
    { make: STILL, at: [[-66, 12, 104], [84, -16, 92], [-104, -30, 52], [46, 60, 172], [150, 30, 78]].map(([x, y, z], i) => ({ x, y, z, k: 1, q: times(facing(x, z), about(1, 0, .6, [.1, -.08, .06, PI, -.12][i])) })) },
    { make: LINKS, at: [{ x: 0, y: 0, z: 0, k: 1, q: UP }] },
    { make: LEDGE, at: [{ x: 0, y: 0, z: 0, k: 1, q: UP }] },
    { make: ROCK, at: rocks },
  ]
}
// all of it, a model a turn: { kinds: [{ buf, lit, at }], lamps: [{ x, y, z, c, k, s, run, blink }], fires: [{ x, y, z, h, c, up: [x, y, z] }] }
export function* abyssSteps({ low = false } = {}) {
  const kinds = [], lamps = [], fires = []
  for (const { make, at } of placed(low)) {
    const m = model(make)
    for (const p of at) {
      const to = o => { const [x, y, z] = turn(p.q, [o.x * p.k, o.y * p.k, o.z * p.k]); return { ...o, x: x + p.x, y: y + p.y, z: z + p.z } }
      for (const l of m.lamps) lamps.push({ ...to(l), s: l.s * p.k })
      for (const f of m.fires) fires.push({ ...to(f), h: f.h * p.k, up: turn(p.q, [0, 1, 0]), c: turn(p.q, [0, 1, 0])[1] < 0 ? TOXIC : f.c })
    }
    kinds.push({ buf: m.buf, lit: m.lit, at }); yield
  }
  return { kinds, lamps, fires }
}
export function buildAbyss(o) { const it = abyssSteps(o); let s = it.next(); while (!s.done) s = it.next(); return s.value }
