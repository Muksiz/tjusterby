// Sköldvik refinery from the inside: the small distillation unit where the bridge from warehouse 5's roof ends (oilstory.js),
// built so that somebody who has never seen a refinery can follow the oil through it with their eyes. The crude comes in from the
// tanks, is washed in the desalter, warmed by what is on its way out, heated in the furnace and led glowing into the column. There it
// boils, rises and cools, and each product is taken out at its own height: that height is a gallery one walks round, and stairs wind
// down past them all. The last flight ends before the furnace. The heavy oil goes on to the little cracker.
// The film about it (story: `raffinering`) plays at FILM_AT, uses the colours in PRODUCTS and ends on this very model
// (assets/oil/crudeunit.js). Everything is in the unit's own metres round the column's foot. No DOM, no three.js (tests/oilcrude.test.js).
import { NASTE_CSS } from '../refineryplan.js'
import { PAINT as C, once, paint } from './oilkit.js'
import { airCooler, shell } from './oilunits.js'

const { PI, sin, cos, sqrt, abs, hypot } = Math, TAU = PI * 2
// the column's foot, on the site
export const CRUDE = { x: 248, z: -36.5 }
// the plot it stands on, on the site: [x0, z0, x1, z1]
export const CRUDE_PLOT = [239.4, -53.6, 287, -28.4]
// what each thing is painted in, here and in the film
export const COLOURS = { crude: 0x17130f, gas: 0xe8dcc0, petrol: 0xe8b23a, jet: 0x6fb7c9, diesel: 0xd9702a, heavy: 0x5a2f22, water: 0x4f86b8 }
const INK = Object.fromEntries(Object.entries(COLOURS).map(([k, c]) => [k, paint(c, .5)])), css = k => `#${COLOURS[k].toString(16).padStart(6, '0')}`
// the products as they are taken out, from the top down: y: the gallery's floor, x: where their pipe runs down the shell, t: how hot it is there
export const PRODUCTS = [
  { id: 'petrol', name: 'BENSIN', y: 24, x: -1.35, t: 120, fg: '#1d1a12' }, { id: 'jet', name: 'FLYGFOTOGEN', y: 18.3, x: -.45, t: 190, fg: '#10222a' },
  { id: 'diesel', name: 'DIESEL', y: 12.6, x: .45, t: 270, fg: '#1d120a' }, { id: 'heavy', name: 'TJOCKOLJA', y: 6.3, x: 1.35, t: 350, fg: '#f0e2cc' },
]
export const COLUMN = { r: 2.4, h: 34, ring: 4, feed: 9.7 }
// the stairs round it: between r0 and r1, with a landing by each gallery, on the west and the east side by turns
const WIND = { r0: 4.05, r1: 5.25, pad: 5.35, half: .7, cut: .14 }
// and the last flight, straight to the ground: two of `run` with a landing between them, along +x from the lowest landing
const LAST = { run: 4.4, rest: 1.2, w: 1.2 }
export const FOOT_X = WIND.pad + LAST.run * 2 + LAST.rest
// its lowest step on the site, as oilstory.js barred wants it: ux, uz the way up
export const CRUDE_STAIRS = { x: CRUDE.x + FOOT_X, z: CRUDE.z, ux: -1, uz: 0, w: LAST.w }
export const HEATER = { x: 29, w: 13, d: 7, floor: 2.6, h: 8.6, gallery: 2.65, stack: 38 }
// the way down from the bridge: round the top gallery to its landing, the winding stairs from landing to landing and the last flight, as points on the site.
// rest: on a landing, or at the foot
export function wayDown(n = 8) {
  const at = (x, z, y, rest = false) => ({ x: CRUDE.x + x, z: CRUDE.z + z, y, rest }), r = (WIND.r0 + WIND.r1) / 2, turn = PI - WIND.cut * 2, out = []
  for (let k = 0; k <= 4; k++) { const a = PI / 2 * (1 + k / 4); out.push(at(cos(a) * 3.3, sin(a) * 3.3, PRODUCTS[0].y)) }
  PRODUCTS.forEach((q, k) => {
    const e = k % 2 ? 1 : -1; out.push(at(r * e, 0, q.y, true))
    // (the flight up to this gallery starts on the other side, at a and turning back: from its top to its foot)
    const next = PRODUCTS[k + 1]; if (!next) return
    const a = (k + 1) % 2 ? -WIND.cut : PI - WIND.cut
    for (let j = 0; j <= n; j++) { const u = 1 - j / n, b = a - turn * u; out.push(at(cos(b) * r, sin(b) * r, next.y + (q.y - next.y) * u)) }
  })
  const y = PRODUCTS.at(-1).y, xb = WIND.pad + LAST.run, xc = xb + LAST.rest
  out.push(at(WIND.pad, 0, y), at(xb, 0, y / 2), at(xc, 0, y / 2), at(FOOT_X, 0, .05), at(FOOT_X + .7, 0, .05, true))
  return out
}
// where the film plays: on the landing by the second gallery, which whoever comes down from the bridge walks over, with the furnace,
// the desalter and the cracker laid out before them. On the site; r: from how far off
export const FILM_AT = { x: CRUDE.x + 4.7, y: PRODUCTS[1].y, z: CRUDE.z, r: 1.6, yaw: -PI / 2, pitch: -.34 }
export const inCrude = (x, z) => x > CRUDE_PLOT[0] && x < CRUDE_PLOT[2] && z > CRUDE_PLOT[1] && z < CRUDE_PLOT[3]

const TAG = { bg: NASTE_CSS, fg: '#ffffff', glow: .5 }, WARN = { bg: '#e2b526', fg: '#16221d', glow: .4 }
const CREAM = paint(0xe9dec6, .6), CLAD = paint(0xbfc4c3, .7), SEAM = paint(0x8f9797, .6), HOT = [.55, .34, .18, .07].map((glow, k) => paint([0xd8481a, 0xa83c1c, 0x7c3a26, 0x5e4438][k], .25, { glow })), WALL = paint(0x7d8387, .35), RIB = paint(0x43484b, .4)
const BRICK = paint(0xd0642a, .05, { glow: .3 }), TUBE = paint(0xf06a24, .1, { glow: .62 }), GLASS = paint(0x2a2e30, .9), BRASS = paint(0xb08a3c, .7)

// ---------- small parts, made once and set down at any tilt ----------
const models = new Map(), part = (key, fn) => { if (!models.has(key)) models.set(key, once(fn)); return models.get(key)() }
// a pair of flanges round a pipe of radius r along y, with their bolts
const flangePair = r => part(`f${r}`, s => {
  s.lathe(0, 0, 0, [[r, -.085], [r * 1.5 + .03, -.085], [r * 1.5 + .03, -.012], [r * 1.3, -.012], [r * 1.3, .012], [r * 1.5 + .03, .012], [r * 1.5 + .03, .085], [r, .085]], C.steel, { seg: 14, sharp: true })
  const n = r > .3 ? 12 : 8, R = r * 1.28 + .02; for (let k = 0; k < n; k++) { const a = k / n * TAU; s.cyl(cos(a) * R, -.12, sin(a) * R, .02 + r * .03, .24, C.dark, { seg: 6, fine: true }) }
})
// a gate valve on a pipe along y, its handwheel out along z
const gateValve = r => part(`v${r}`, s => {
  s.lathe(0, 0, 0, [[r, -r * 2], [r * 1.6, -r * 2], [r * 1.6, -r * 1.6], [r * 1.2, -r * 1.5], [r * 1.35, 0], [r * 1.2, r * 1.5], [r * 1.6, r * 1.6], [r * 1.6, r * 2], [r, r * 2]], C.dark, { seg: 12, sharp: true })
  s.lathe(0, 0, 0, [[r * .8, r], [r * .8, r * 1.9], [r * 1.15, r * 1.9], [r * 1.15, r * 2.2], [r * .5, r * 2.4], [r * .35, r * 3.6], [0, r * 3.6]], C.dark, { axis: 'z', seg: 10, sharp: true })
  s.lathe(0, 0, 0, [[.022, r * 3.4], [.022, r * 4.6], [0, r * 4.6]], C.alu, { axis: 'z', seg: 6, fine: true })
  const R = r * 1.4 + .05, z = r * 4; for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, e = (k + 1) / 14 * TAU; s.bar(cos(a) * R, sin(a) * R, z, cos(e) * R, sin(e) * R, z, .035, C.red) }
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + .4; s.bar(0, 0, z, cos(a) * R, sin(a) * R, z, .025, C.red, { fine: true }) }
})
const Y = [0, 1, 0], AX = { x: [[0, 0, -1], [1, 0, 0], [0, -1, 0]], y: [[1, 0, 0], Y, [0, 0, 1]], z: [[1, 0, 0], [0, 0, 1], [0, -1, 0]] }
const flange = (s, x, y, z, r, axis = 'y') => s.place(flangePair(r), x, y, z, ...AX[axis])
// face: the way the handwheel points, as [x, y, z]
const valve = (s, x, y, z, r, axis, face) => { const u = AX[axis][1], w = [u[1] * face[2] - u[2] * face[1], u[2] * face[0] - u[0] * face[2], u[0] * face[1] - u[1] * face[0]]; s.place(gateValve(r), x, y, z, w, u, face); for (const e of [-1, 1]) flange(s, x + u[0] * r * 2.3 * e, y + u[1] * r * 2.3 * e, z + u[2] * r * 2.3 * e, r, axis) }
// what is in a pipe: a ring of its colour between two white ones
const mark = (s, x, y, z, r, axis, id, l = .34) => { s.lathe(x, y, z, [[r, -l / 2 - .07], [r + .014, -l / 2 - .07], [r + .014, l / 2 + .07], [r, l / 2 + .07]], C.white, { axis, seg: 14, sharp: true }); s.lathe(x, y, z, [[r + .02, -l / 2], [r + .02, l / 2]], INK[id], { axis, seg: 14 }) }
// clad pipe along points: seams where the sheets meet
function clad(s, pts, r, p = CLAD, { step = 1.5, solid = false } = {}) {
  s.pipe(pts, r, p, { seg: r > .3 ? 14 : 10, solid })
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), k = abs(b[0] - a[0]) > l * .99 ? 'x' : abs(b[1] - a[1]) > l * .99 ? 'y' : abs(b[2] - a[2]) > l * .99 ? 'z' : null
    if (k) for (let d = r * 3; d < l - r * 2.5; d += step) { const t = d / l; s.lathe(...a.map((v, j) => v + (b[j] - v) * t), [[r, -.03], [r + .012, -.02], [r + .012, .02], [r, .03]], SEAM, { axis: k, seg: r > .3 ? 14 : 10, fine: true }) }
  }
}
// a dial on a stub: n is which picture (assets/oil/panels.js dial), a the way it looks
function dial(s, x, y, z, a, n, r = .19) {
  const u = sin(a), w = cos(a)
  s.bar(x - u * .3, y, z - w * .3, x - u * .05, y, z - w * .05, .05, BRASS); s.lathe(x - u * .045, y, z - w * .045, [[r * 1.15, -.05], [r * 1.15, .05]], C.dark, { axis: abs(u) > .5 ? 'x' : 'z', seg: 16 })
  s.lathe(x - u * .05, y, z - w * .05, u + w > 0 ? [[r * 1.15, .05], [0, .05]] : [[0, -.05], [r * 1.15, -.05]], C.white, { axis: abs(u) > .5 ? 'x' : 'z', seg: 16 })
  s.screen(`dial${n}`, x + u * .012, y, z + w * .012, r * 1.6, r * 1.6, a)
}
// a lamp on a post
const lampPost = (s, x, y, z, h = 2.4, k = .9, kind = 'sodium') => { s.bar(x, y, z, x, y + h, z, .06, C.steel); s.lamp(x, y + h, z, kind, k) }
// a sign on two legs, with its number: what one stands before
function plate(s, x, z, n, text, a = 0, w = 2.5) {
  const u = cos(a), v = -sin(a); for (const e of [-1, 1]) { s.bar(x + u * e * w * .42, 0, z + v * e * w * .42, x + u * e * w * .42, 1.75, z + v * e * w * .42, .06, C.steel) }
  s.sign(`${n}  ${text}`, x + sin(a) * .05, 1.5, z + cos(a) * .05, w, .5, a, { ...TAG, double: true }); s.wall(x, z, abs(u) * w + .1, abs(v) * w + .1, 0, 1.75)
}

// ---------- the column ----------
const flight = (s, y, a, turn, rise) => {
  // (up from the landing at angle a: the steps, and a railing on the inner side too)
  s.winding(0, 0, WIND.r0, WIND.r1, a, turn, y, y + rise)
  const n = 16, at = k => { const t = a + turn * k / n; return [cos(t) * WIND.r0, sin(t) * WIND.r0] }
  for (let k = 0; k < n; k++) { const [x0, z0] = at(k), [x1, z1] = at(k + 1), h = q => y + rise * q / n; s.bar(x0, h(k), z0, x1, h(k + 1), z1, .05, C.steel, { h: .24 }); s.rail(x0, z0, x1, z1, h(k), h(k + 1)) }
}
function column(s) {
  const { r, h, ring, feed } = COLUMN, seg = 24
  s.chunk('crudecolumn').trim(C.beam)
  // its foot: a skirt bolted to the concrete, with a way in under it that is shut
  s.cyl(0, 0, 0, r + .75, .5, C.conc, { seg: 24 }); s.lathe(0, .5, 0, [[r + .32, 0], [r + .32, .14], [r + .04, .14], [r + .04, 2.1], [r, 2.25]], C.naste, { seg, sharp: true })
  for (let k = 0; k < 20; k++) { const a = (k + .5) / 20 * TAU; s.cyl(cos(a) * (r + .2), .62, sin(a) * (r + .2), .045, .16, C.steel, { seg: 6, fine: true }) }
  s.post(0, 0, r + .75, -1, .5); s.post(0, 0, r + .03, 0, h - .4)
  s.post(0, 0, r, h - .5, h + r * .62, { fall: [[0, 0], [r * .6, r * .1], [r * .92, r * .32], [r, r * .62]] })
  // the shell in its sheet metal, a seam every metre and a half, and the dome
  s.lathe(0, 0, 0, [[r, 2.2], [r, h]], CREAM, { seg }); s.lathe(0, h, 0, [[r, 0], [r * .92, r * .3], [r * .6, r * .52], [0, r * .62]], CREAM, { seg })
  for (let y = 3; y < h; y += 1.45) s.lathe(0, y, 0, [[r, -.045], [r + .022, -.03], [r + .022, .03], [r, .045]], SEAM, { seg, fine: true })
  for (let y = 3, k = 0; y < h - 1; y += 1.45, k++) for (let i = 0; i < 6; i++) { const a = (i + (k % 2) * .5) / 6 * TAU + .13; s.bar(cos(a) * (r + .008), y, sin(a) * (r + .008), cos(a) * (r + .008), y + 1.45, sin(a) * (r + .008), .04, SEAM, { fine: true, h: .02 }) }
  PRODUCTS.forEach((q, k) => {
    const east = k % 2 === 1, e = east ? 1 : -1, y = q.y, last = k === PRODUCTS.length - 1
    // the product's own colour round the column over the gallery, with its name to the bridge and to the stairs
    s.lathe(0, y + 2.55, 0, [[r + .02, 0], [r + .045, 0], [r + .045, 1.05], [r + .02, 1.05]], INK[q.id], { seg, sharp: true })
    for (const w of [-.06, 1.05]) s.lathe(0, y + 2.55 + w, 0, [[r + .02, 0], [r + .06, 0], [r + .06, .06], [r + .02, .06]], C.white, { seg, sharp: true })
    for (const a of [0, e * PI / 2]) s.sign(q.name, sin(a) * (r + .07), y + 3.08, cos(a) * (r + .07), q.name.length > 8 ? 3.3 : 2.7, .72, a, { bg: null, fg: q.fg, glow: .25, on: shell(r + .045, seg) })
    // the gallery, open to the landing, to the bridge (the top one) and to the pipe rack's walkway (the one level with it)
    s.gallery(0, 0, r - .02, ring, y, { seg: 24, gaps: [east ? 0 : PI, ...(k === 0 || k === 2 ? [PI / 2] : [])] })
    const x = WIND.pad * e, side = east ? 'e' : 'w'
    s.floor(Math.min(3.9 * e, x), -WIND.half, Math.max(3.9 * e, x), WIND.half, y, { rail: k === 0 ? { [side]: true, s: true } : last ? { s: true } : { [side]: true } })
    s.bar(3.6 * e, y - .2, .5, 2.3 * e, y - 1.9, .5, .12, C.beam); s.bar(3.6 * e, y - .2, -.5, 2.3 * e, y - 1.9, -.5, .12, C.beam)
    // the stairs up to the gallery over it: by the south from the third, by the north from the two others
    if (k) { const up = PRODUCTS[k - 1].y - y; flight(s, y, east ? -WIND.cut : PI - WIND.cut, -(PI - WIND.cut * 2), up) }
    for (const a of [(east ? .75 : PI - .75), east ? -1.05 : PI + 1.05]) { const R = ring - .06; lampPost(s, cos(a) * R, y, sin(a) * R, 2.35, .85) }
    // a manway on davit arms, where one can come at it
    const mz = r - .12; s.at(0, y + 1.25, 0, k === 2 ? 1 : 0, () => {
      const mx = k % 2 ? -1.1 : 1.1; if (k === 2) return
      s.lathe(mx, 0, mz - .3, [[.36, 0], [.36, .42], [.47, .42], [.47, .5], [.47, .53], [.47, .6], [0, .6]], C.steel, { axis: 'z', seg: 18, sharp: true })
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; s.lathe(mx + cos(a) * .42, sin(a) * .42, mz + .32, [[.022, -.05], [.022, .05], [0, .05]], C.dark, { axis: 'z', seg: 6, fine: true }) }
      s.pipe([[mx - .55, -.5, mz + .1], [mx - .55, .75, mz + .1], [mx, .75, mz + .36], [mx, .5, mz + .36]], .03, C.yellow)
    })
    if (k !== 2) s.post((k % 2 ? -1.1 : 1.1), r + .02, .4, y + .7, y + 1.75)
    // how hot it is there, by the landing
    dial(s, (r + .3) * e, y + 1.6, .55, e * PI / 2, k); s.sign(`${q.t} °C`, (r + .06) * e, y + 1.22, .55, .5, .2, e * PI / 2, { bg: '#f4f1e6', fg: '#22262a', glow: .3 })
    draw(s, q, k)
  })
  // the last flight, straight towards the furnace, with a landing halfway
  const { run, rest, w: lw } = LAST, y3 = PRODUCTS.at(-1).y, xa = WIND.pad, xb = xa + run, xc = xb + rest
  s.stairs(xc + run, 0, xc, 0, .05, y3 / 2, lw); s.stairs(xb, 0, xa, 0, y3 / 2, y3, lw); s.floor(xb, -WIND.half, xc, WIND.half, y3 / 2, { rail: { n: true, s: true } })
  for (const e of [-.62, .62]) { s.bar(xb + .6, 0, e, xb + .6, y3 / 2 - .15, e, .14, C.beam); s.post(xb + .6, e, .1, 0, y3 / 2 - .2) } s.bar(xb + .6, .3, -.62, xb + .6, y3 / 2 - .3, .62, .07, C.beam)
  // the glowing oil comes in from the furnace, between the lowest gallery and the next
  const z = -1.9, x0 = sqrt(r * r - z * z), xw = HEATER.x - HEATER.w / 2
  const legs = [[xw - .1, xw - 3.5], [xw - 3.5, xw - 8], [xw - 8, xw - 13], [xw - 13, x0 - .2]]
  legs.forEach(([a, b], i) => { s.pipe([[a, feed, z], [b, feed, z]], .36, HOT[i], { seg: 16 }); if (i) flange(s, a, feed, z, .36, 'x') })
  flange(s, x0 + .55, feed, z, .36, 'x'); flange(s, xw - .4, feed, z, .36, 'x'); mark(s, x0 + 2.9, feed, z, .37, 'x', 'crude'); for (const [x, k] of [[xw - 2, .7], [xw - 6, .4]]) s.lamp(x, feed - .7, z, 'ember', k, { body: false })
  s.line(x0, z, xw, z, feed - .38, feed + .38, .36)
  for (const x of [10.6, 17]) { s.bar(x, 0, z - .55, x, feed - .4, z - .55, .22, C.beam); s.bar(x, 0, z + .55, x, feed - .4, z + .55, .22, C.beam); s.bar(x, feed - .46, z - .8, x, feed - .46, z + .8, .2, C.beam); for (const e of [-.55, .55]) { s.post(x, z + e, .15, 0, feed - .5); s.box(x, 0, z + e, .5, .25, .5, C.conc) } s.bar(x, 1, z - .55, x, 5, z + .55, .08, C.beam); s.bar(x, 5, z - .55, x, 9, z + .55, .08, C.beam) }
  s.sign('RÅOLJA 350 °C  →', 8.4, feed - .95, z + .4, 2.6, .42, 0, { ...WARN, double: true }); for (const e of [-1, 1]) s.bar(8.4 + e, feed - .8, z + .36, 8.4 + e, feed - .3, z + .3, .03, C.steel)
  // over the top: the gas, up from the dome and north to be cooled, with a safety valve beside it
  const top = h + r * .6
  clad(s, [[0, top - .1, 0], [0, top + 1.7, 0], [-4.4, top + 1.7, 0], [-4.4, top + 1.7, -9.4], [-4.4, 10.4, -9.4]], .4); flange(s, 0, top + .55, 0, .4); mark(s, -2.2, top + 1.7, 0, .41, 'x', 'gas', .8); mark(s, -4.4, top + 1.7, -4.6, .41, 'z', 'gas', .8); mark(s, -4.4, 20, -9.4, .41, 'y', 'gas', .8)
  for (const y of [14, 22, 30]) { s.bar(-4.4, y, -9.4, -1.6, y, -1.8, .12, C.beam); s.bar(-4.4, y, -9.4, -1.8, y - 2.4, -1.6, .1, C.beam) }
  s.pipe([[1.1, top - .5, .6], [1.1, top + 1, .6], [1.9, top + 1, .6], [1.9, top + 2.4, .6]], .09, C.red); s.lathe(1.1, top + .4, .6, [[.09, 0], [.17, .08], [.17, .3], [.09, .4]], C.red, { seg: 10 }); s.steam(1.9, top + 2.6, .6, .5, { size: .8, rise: 2 })
  s.bar(-.9, top - .3, 1, -.9, top + 2.9, 1, .06, C.steel); s.lamp(-.9, top + 3, 1, 'red', .9)
  s.trim()
}
// a product's way out: from the shell, down past the galleries under it and out to its pump, a ring of its colour on every storey
const PUMP_Z = -8.6, pumpX = k => -4.2 + k * 2.8
function draw(s, q, k) {
  const { r } = COLUMN, w = .15, y = q.y + 1.1, z0 = -sqrt(r * r - q.x * q.x), z = -sqrt(2.98 ** 2 - q.x * q.x), low = .95, px = pumpX(k)
  clad(s, [[q.x, y, z0 + .1], [q.x, y, z], [q.x, low, z], [q.x, low, z - .9 - k * .45], [px, low, z - .9 - k * .45], [px, low, PUMP_Z + 1.75]], w)
  flange(s, q.x, y, (z0 + z) / 2 + .05, w, 'z'); valve(s, q.x, q.y + .5, z, w, 'y', [0, 0, -1]); s.post(q.x, z, w + .03, 0, y + .1)
  for (let i = k; i < PRODUCTS.length; i++) { const f = PRODUCTS[i].y; if (i > k) mark(s, q.x, f + 1.45, z, w, 'y', q.id); mark(s, q.x, f - 1.2, z, w, 'y', q.id, .5) }
  s.line(q.x, z, q.x, z - .9 - k * .45, .7, low + w, w); s.line(q.x, z - .9 - k * .45, px, z - .9 - k * .45, .7, low + w, w); s.line(px, z - .9 - k * .45, px, PUMP_Z + 1.75, .7, low + w, w)
}

// ---------- pumps ----------
// a pump and its motor on one bed, along z: suction at +z, out through its top. ink: what the pipe out of it is painted in
function pumpSet(s, x, z, ink) {
  s.box(x, 0, z, 1.15, .3, 3, C.conc); s.box(x, .3, z, .8, .12, 2.7, RIB); s.wall(x, z, 1.15, 3, 0, .42)
  // the motor: finned, its fan under a cowl, a box where the cable goes in
  s.lathe(x, .86, z - .75, [[0, -.72], [.24, -.72], [.31, -.6], [.31, -.46], [.29, -.46], [.29, .42], [.2, .5], [.06, .5], [.06, .9]], C.naste, { axis: 'z', seg: 18, sharp: true })
  for (let k = 0; k < 18; k++) { const a = k / 18 * TAU; s.bar(x + cos(a) * .32, .86 + sin(a) * .32, z - 1.18, x + cos(a) * .32, .86 + sin(a) * .32, z - .36, .022, C.naste, { fine: true, h: .06 }) }
  s.box(x + .36, .9, z - .8, .2, .26, .34, C.naste); s.pipe([[x + .46, .95, z - .8], [x + .62, .95, z - .8], [x + .62, .1, z - .8]], .03, C.black, { fine: true }); s.box(x, .42, z - .8, .5, .16, .8, RIB)
  // the coupling's yellow guard, the bearing and the pump's own round house
  s.box(x, .62, z + .02, .34, .42, .36, C.yellow); s.lathe(x, .86, z + .42, [[.13, -.2], [.17, -.1], [.17, .15], [.1, .2]], C.dark, { axis: 'z', seg: 12 })
  s.lathe(x, .86, z + .86, [[0, -.24], [.3, -.22], [.43, -.12], [.43, .12], [.3, .22], [.16, .24], [.16, .5]], INK[ink], { axis: 'z', seg: 20 }); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; s.lathe(x + cos(a) * .37, .86 + sin(a) * .37, z + .86, [[0, -.18], [.025, -.18], [.025, .18], [0, .18]], C.dark, { axis: 'z', seg: 6, fine: true }) }
  s.box(x, .42, z + .86, .5, .14, .5, RIB); flange(s, x, .86, z + 1.45, .15, 'z')
  s.wall(x, z, .8, 2.7, .42, 1.22, { along: 'z' })
  // out through the top, past a valve and a dial
  s.pipe([[x, 1.2, z + .86], [x, 3.7, z + .86]], .13, INK[ink]); flange(s, x, 1.42, z + .86, .13); valve(s, x, 2.1, z + .86, .13, 'y', [0, 0, 1]); s.post(x, z + .86, .16, 1.2, 3.7)
}
function pumps(s) {
  s.chunk('crudepumps')
  PRODUCTS.forEach((q, k) => {
    const x = pumpX(k); pumpSet(s, x, PUMP_Z, q.id); dial(s, x + .3, 1.75, PUMP_Z + 1.02, 0, 4, .1)
    // on over everybody's heads, painted from end to end: west and then south into the rack; the heavy oil east, to the cracker
    const y = 3.7, z = PUMP_Z + .86
    if (q.id !== 'heavy') { const u = -6.5 - k * .5, v = z - 1.2 - k * .45; s.pipe([[x, y - .2, z], [x, y, z], [x, y, v], [u, y, v], [u, y, 7.6], [u, 7.3, 7.6], [u, 7.3, 11.6]], .13, INK[q.id], { seg: 10 }); for (const w of [-2, 4]) s.lathe(u, y, w, [[.13, -.16], [.15, -.16], [.15, .16], [.13, .16]], C.white, { axis: 'z', seg: 12, sharp: true }) } else s.pipe([[x, y - .2, z], [x, y, z], [x, y, -10.4], [33.2, y, -10.4], [33.2, 2.6, -10.4], [33.2, 2.6, -11.2]], .13, INK.heavy, { seg: 10 })
    s.sign(q.name, x, .16, PUMP_Z + 1.52, 1.1, .2, 0, { bg: css(q.id), fg: q.fg, glow: .3 })
  })
  // the stands they lie on
  for (const z of [-5.5, .5, 6.2]) { for (const x of [-8.1, -6.1]) { s.bar(x, 0, z, x, 3.5, z, .16, C.beam); s.post(x, z, .12, 0, 3.5); s.box(x, 0, z, .45, .2, .45, C.conc) } s.bar(-8.1, 3.46, z, -6.1, 3.46, z, .16, C.beam) }
  s.wall(-7, -1, 1.5, 17, 3.5, 3.84)
  for (const x of [9.4, 26]) { s.bar(x, 0, -10.4, x, 3.5, -10.4, .16, C.beam); s.post(x, -10.4, .12, 0, 3.5); s.box(x, 0, -10.4, .45, .2, .45, C.conc); s.bar(x, 3.46, -10.8, x, 3.46, -10, .14, C.beam) } s.line(4.2, -10.4, 33.2, -10.4, 3.5, 3.84, .16)
  // a kerb round them with a drain, a lamp over every other one on an arm from a rail along the row
  for (const [x, z, w, d] of [[0, PUMP_Z - 1.9, 12.4, .14], [0, PUMP_Z + 1.95, 12.4, .14], [-6.2, PUMP_Z, .14, 3.9], [6.2, PUMP_Z, .14, 3.9]]) s.box(x, 0, z, w, .12, d, C.yellow, { fine: true })
  for (const x of [-5.6, 0, 5.6]) { s.bar(x, 0, PUMP_Z - 1.75, x, 3, PUMP_Z - 1.75, .1, C.steel); s.post(x, PUMP_Z - 1.75, .08, 0, 3); s.bar(x, 3, PUMP_Z - 1.75, x, 3.05, PUMP_Z - .9, .07, C.steel); s.lamp(x, 2.85, PUMP_Z - .9, 'warm', .8) }
  s.spot('crudepumps', 0, 0, PUMP_Z + 3.1, 'Lyssna', 2.2)
}

// ---------- what cools the gas ----------
function cooler(s) {
  s.chunk('crudecooler')
  const x = -4.4, z = -14.2, y = 8.4
  for (const e of [-3.2, 0, 3.2]) for (const w of [-2.2, 2.2]) { s.bar(x + e, 0, z + w, x + e, y, z + w, .26, C.beam); s.post(x + e, z + w, .2, 0, y); s.box(x + e, 0, z + w, .7, .25, .7, C.conc) }
  for (const h of [4, y - .15]) { for (const w of [-2.2, 2.2]) s.bar(x - 3.2, h, z + w, x + 3.2, h, z + w, .2, C.beam, { h: .3 }); for (const e of [-3.2, 0, 3.2]) s.bar(x + e, h, z - 2.2, x + e, h, z + 2.2, .2, C.beam, { h: .3 }) }
  for (const w of [-2.2, 2.2]) for (const e of [-3.2, 0]) { s.bar(x + e, .3, z + w, x + e + 3.2, 3.9, z + w, .1, C.beam); s.bar(x + e + 3.2, 4.2, z + w, x + e, y - .3, z + w, .1, C.beam) }
  s.at(x, 0, z, 0, () => airCooler(s, 7, 4.8, y)); s.pipe([[x, 10.6, -9.4], [x, 9, -9.4], [x, 9, z + 2.4]], .4, CLAD, { seg: 14 })
  // and the drum the petrol gathers in, with a glass one sees it in
  s.vessel(x, 5.3, z, .95, 5.6, CLAD); for (const e of [-1.7, 1.7]) s.box(x + e, 4.1, z, .3, .6, 1.6, RIB); s.wall(x, z, 5.6, 1.9, 4.1, 6.25, { along: 'x' }); mark(s, x, 5.3, z, .96, 'x', 'petrol', .5)
  s.pipe([[x + 2, 4.5, z], [x + 2, 2.4, z], [x + 2, 2.4, z + 3], [pumpX(0), 2.4, z + 3], [pumpX(0), 1.2, z + 3]], .1, INK.petrol)
  for (const e of [-1.6, 1.6]) { s.bar(x + e, 3.55, z, x + e, 3.9, z, .04, C.steel); s.lamp(x + e, 3.45, z, 'sodium', .8) }
}

// ---------- the furnace ----------
function heater(s) {
  const { x: cx, w, d, floor: y0, h, gallery: g, stack } = HEATER, W = w / 2, D = d / 2, t = y0 + h, port = y0 + 1.55, hole = .46, ports = [-5, -2.5, 0, 2.5, 5]
  s.chunk('crudeheater').trim(C.steel)
  s.at(cx, 0, 0, 0, () => {
    for (const x of [-W + .4, -W / 3, W / 3, W - .4]) for (const z of [-D + .3, D - .3]) { s.box(x, 0, z, .7, .4, .7, C.conc); s.bar(x, .4, z, x, y0 - .2, z, .34, RIB); s.post(x, z, .3, 0, y0) }
    s.box(0, y0 - .25, 0, w + .2, .25, d + .2, RIB); s.wall(0, 0, w + .3, d + .3, y0 - .25, t); s.wall(0, 0, w * .62, d * .6, t, t + 5)
    // the long sides: sheet steel round square holes, a round plate over each with the peephole in it and its cover swung aside
    for (const e of [-1, 1]) {
      const z = e * D, wall = (x, y, wide, high) => { s.box(x, y, z, wide, high, .16, WALL); s.box(x, y, z - e * .13, Math.min(wide, w - .3), high, .1, BRICK) }; wall(0, y0, w, port - hole / 2 - y0); wall(0, port + hole / 2, w, t - port - hole / 2)
      let from = -W; for (const x of [...ports, W + hole / 2]) { const to = x - hole / 2; wall((from + to) / 2, port - hole / 2, to - from, hole); from = x + hole / 2 }
      for (const x of ports) {
        s.lathe(x, port, z + e * .1, e > 0 ? [[.36, -.02], [.36, .06], [.17, .06], [.17, -.1]] : [[.17, .1], [.17, -.06], [.36, -.06], [.36, .02]], C.dark, { axis: 'z', seg: 18, sharp: true })
        s.lathe(x + .42, port + .3, z + e * .2, [[0, -.025], [.24, -.025], [.24, .025], [0, .025]], C.steel, { axis: 'z', seg: 16, sharp: true }); s.bar(x + .16, port + .36, z + e * .15, x + .42, port + .3, z + e * .21, .05, C.dark, { fine: true }); s.bar(x + .42, port + .3, z + e * .24, x + .42, port + .12, z + e * .32, .025, C.dark, { fine: true })
        for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + .2; s.lathe(x + cos(a) * .29, port + sin(a) * .29, z + e * .17, [[0, -.02], [.018, -.02], [.018, .02], [0, .02]], C.steel, { axis: 'z', seg: 6, fine: true }) }
        s.lamp(x, port, z + e * .55, 'ember', .42, { body: false })
      }
      for (const x of [-W, -3.75, -1.25, 1.25, 3.75, W]) s.box(x, y0, z + e * .13, .13, h, .14, RIB); for (const y of [y0 + 3.2, y0 + 5.9]) s.box(0, y, z + e * .13, w, .16, .15, RIB)
      // (rows of rivets, seen from close by only)
      for (let x = -W + .16; x < W; x += .5) for (const y of [y0 + 3.05, y0 + 3.5]) s.box(x, y, z + e * .095, .035, .035, .03, RIB, { fine: true })
      s.sign('UGN 1', 1.25, y0 + 7.1, z + e * .21, 2.6, .8, e > 0 ? 0 : PI, TAG)
    }
    s.box(W, y0, 0, .16, h, d, WALL); for (const z of [-D, -D / 3, D / 3, D]) s.box(W + .13, y0, z, .14, h, .13, RIB)
    // the end towards the column: a long window of thick glass in its frame, bars across it, the fire behind
    const gw = 1.75, a = y0 + .95, b = a + 1.7
    for (const e of [-1, 1]) s.box(-W, y0, e * (D + gw) / 2, .16, h, D - gw, WALL); s.box(-W, y0, 0, .16, a - y0, gw * 2, WALL); s.box(-W, b, 0, .16, t - b, gw * 2, WALL)
    for (const y of [a, b]) s.box(-W - .1, y - .08, 0, .14, .16, gw * 2 + .3, C.dark); for (let k = 0; k <= 4; k++) s.box(-W - .1, a, -gw + k * gw / 2, .1, b - a, .1, C.dark); s.glass([-W - .04, a, -gw], [-W - .04, a, gw], [-W - .04, b, gw], [-W - .04, b, -gw])
    for (const z of [-D, D]) s.box(-W - .13, y0, z, .14, h, .13, RIB); s.box(-W - .13, y0 + 5.9, 0, .15, .16, d, RIB); s.lamp(-W - 1, a + .8, 0, 'ember', 1.5, { body: false })
    s.sign('UGN 1  ·  350 °C', -W - .22, y0 + 4.5, .35, 3.7, .7, -PI / 2, TAG)
    // inside: glowing brick, the oil's pipes to and fro along the walls, a burner under each peephole
    s.box(0, y0 + .01, 0, w - .4, .05, d - .4, BRICK); s.box(0, t - .3, 0, w - .4, .1, d - .4, BRICK); s.box(W - .2, y0, 0, .06, h, d - .3, BRICK)
    for (const e of [-1, 1]) for (let y = port + .75, k = 0; y < t - .7; y += .42, k++) { s.pipe([[-W + .5, y, e * (D - .45)], [W - .5, y, e * (D - .45)]], .11, TUBE, { seg: 7 }); if (k % 2) s.pipe([[-W + .5, y - .42, e * (D - .45)], [-W + .32, y - .21, e * (D - .45)], [-W + .5, y, e * (D - .45)]], .11, TUBE, { seg: 6 }) }
    for (const x of ports) {
      s.lathe(x, y0 + .06, 0, [[.62, 0], [.5, .22], [.36, .22], [.36, .05]], BRICK, { seg: 14, sharp: true }); s.fire(x, y0 + .15, 0, 1.15)
      // (its air box under the floor, with slots round it, and the gas to it with a tap)
      s.lathe(x, y0 - 1.25, 0, [[0, 0], [.2, 0], [.46, .3], [.46, 1]], C.dark, { seg: 16, sharp: true }); for (let k = 0; k < 12; k++) { const a1 = k / 12 * TAU; s.box(x + cos(a1) * .465, y0 - .8, sin(a1) * .465, .05, .36, .05, HOT[1], { fine: true }) }
      s.pipe([[x, y0 - 1.2, 0], [x, y0 - 1.45, 0], [x, y0 - 1.45, D + .75], [x, .75, D + .75]], .05, C.yellow); s.lathe(x, y0 - 1.45, D - .4, [[.05, -.09], [.09, -.06], [.09, .06], [.05, .09]], BRASS, { axis: 'z', seg: 8 }); s.bar(x, y0 - 1.4, D - .4, x + .2, y0 - 1.3, D - .4, .03, C.red, { fine: true })
      s.lamp(x, y0 - .8, 0, 'ember', .35, { body: false })
    }
    s.pipe([[-W - .4, 0, D + .75], [-W - .4, .75, D + .75], [W - .6, .75, D + .75]], .12, C.yellow); s.line(-W - .4, D + .75, W - .6, D + .75, 0, .87, .12); valve(s, -W + .45, .75, D + .75, .12, 'x', [0, 0, 1]); s.sign('GAS', 3.7, .75, D + .885, .6, .18, 0, WARN)
    // the gallery round it at the peepholes' height, and the stairs up to it
    const o = 1.5, i = .12, x0 = -W - o, x1 = W + o, z1 = D + o
    s.floor(x0, D + i, x1, z1, g, { rail: { s: true, w: true, e: true } }); s.floor(x0, -z1, x1, -D - i, g, { rail: { n: true, e: true, w: [[.1 - z1, 1.36 - z1]] } }); s.floor(x0, -D - i, -W - i, D + i, g, { rail: { w: true } }); s.floor(W + i, -D - i, x1, D + i, g, { rail: { e: true } })
    s.stairs(x0 - 4.1, .73 - z1, x0, .73 - z1, 0, g, 1.15)
    for (const x of [x0 + .1, -W / 3, W / 3, x1 - .1]) for (const z of [-z1 + .08, z1 - .08]) { s.bar(x, 0, z, x, g - .15, z, .12, C.steel); s.post(x, z, .1, 0, g - .2) }
    for (const x of [-4.4, 1.2, 5.6]) for (const e of [-1, 1]) { s.bar(x, y0 + 4.6, e * D, x, y0 + 4.9, e * (D + 1.15), .06, C.steel); s.lamp(x, y0 + 4.75, e * (D + 1.15), 'sodium', .75) }
    // on top: the hood, the box where the last of the heat warms the oil, and the stack with its damper
    s.box(0, t, 0, w + .3, .22, d + .3, RIB); s.box(0, t + .22, 0, w * .78, .5, d * .78, WALL); s.box(0, t, 0, w * .62, 4.6, d * .6, C.alu2); for (let k = 0; k < 6; k++) s.box(0, t + .5 + k * .72, 0, w * .63, .1, d * .62, RIB)
    for (let k = 0; k < 5; k++) s.pipe([[-w * .31, t + 1 + k * .7, .9], [-w * .31 - .35, t + 1.17 + k * .7, .9], [-w * .31, t + 1.35 + k * .7, .9]], .09, HOT[2], { fine: true })
    const sy = t + 4.6, sh = stack - sy; s.lathe(0, sy, 0, [[1.7, 0], [1, 1.3], [1, sh - 1], [.95, sh]], C.conc2, { seg: 20 }); s.lathe(0, stack, 0, [[.95, 0], [1.08, 0], [1.08, .4], [.82, .4], [.82, -2]], C.soot, { seg: 20, sharp: true }); s.post(0, 0, 1.05, sy, stack + .4)
    for (const [y, p] of [[stack - 3.4, C.red], [stack - 5.4, C.red]]) s.lathe(0, y, 0, [[1.01, 0], [1.01, 1]], p, { seg: 20 }); for (let y = sy + 3; y < stack - 6; y += 3.2) s.lathe(0, y, 0, [[1.01, -.08], [1.09, -.08], [1.09, .08], [1.01, .08]], RIB, { seg: 20, sharp: true, fine: true })
    s.bar(-1.4, sy + 2.4, 0, 1.4, sy + 2.4, 0, .1, C.red); s.steam(0, stack + .7, 0, 1.1, { rise: 3, size: 1.5 }); s.bar(1, stack - .4, 0, 1.35, stack + .2, 0, .06, C.steel); s.lamp(1.35, stack + .3, 0, 'red', 1)
    s.spot('peephole', 0, g, D + .8, 'Titta in', 1.1)
  })
  s.trim()
}

// ---------- the crude's way in ----------
function wayIn(s) {
  s.chunk('crudein')
  // from the tanks, under the hedge of pipes, through its pump
  const low = .55, p = INK.crude
  s.pipe([[10.6, 0, -16.6], [10.6, low + .3, -16.6], [10.6, low + .3, -15.6]], .22, CLAD, { seg: 12 }); pumpSet(s, 10.6, -14.2 + .1, 'crude'); mark(s, 10.6, low + .3, -15.95, .22, 'z', 'crude')
  // the desalter: a long vessel on two saddles, water in, salt water out, a glass to see the two part in
  const dx = 20, dz = -14.3, r = 1.25, y = 2.5, l = 8.4
  s.vessel(dx, y, dz, r, l, CLAD, { seg: 22 }); for (const e of [-2.5, 2.5]) { s.box(dx + e, 0, dz, .5, 1.6, 2.1, C.conc); s.box(dx + e, 1.45, dz, .3, .3, 2.2, RIB) } s.wall(dx, dz, l, r * 2, 0, y + r, { along: 'x' })
  for (const e of [-3.3, -.8, .8, 3.3]) s.lathe(dx + e, y, dz, [[r, -.04], [r + .02, -.02], [r + .02, .02], [r, .04]], SEAM, { axis: 'x', seg: 22, fine: true })
  s.sign('AVSALTARE', dx, y + .12, dz + r + .06, 3.6, .62, 0, TAG)
  s.pipe([[10.6, 3.5, -13.24], [10.6, 5, -13.24], [dx - 3, 5, -13.24], [dx - 3, 5, dz], [dx - 3, y + r - .1, dz]], .18, p, { seg: 10 }); flange(s, dx - 3, y + r + .3, dz, .18); valve(s, 13.6, 5, -13.24, .18, 'x', [0, 1, 0]); mark(s, 15.4, 5, -13.24, .18, 'x', 'crude')
  for (const [e, up] of [[-1, 1], [2.9, 0]]) { const x = dx + e; s.pipe(up ? [[x, y + r - .1, dz], [x, y + r + 1, dz], [x, y + r + 1, dz - 1.7], [x, 0, dz - 1.7]] : [[x, y - r + .1, dz], [x, .5, dz], [x, .5, dz + 1.7], [x, 0, dz + 1.7]], .1, INK.water); if (up) valve(s, x, 1.3, dz - 1.7, .1, 'y', [0, 0, -1]) }
  for (let k = 0; k < 3; k++) { const x = dx - .5 + k * .8; s.cyl(x, y + r - .06, dz, .2, .4, C.white, { seg: 12 }); s.lathe(x, y + r + .34, dz, [[.1, 0], [.14, .06], [.1, .12], [.14, .18], [.1, .24], [.05, .3], [.05, .5]], paint(0x6a3a22, .7), { seg: 10 }) } s.pipe([[dx - .6, y + r + .8, dz], [dx + 1.2, y + r + .8, dz]], .03, BRASS)
  s.bar(dx + 3.4, y - .75, dz + r + .16, dx + 3.4, y + .75, dz + r + .16, .13, C.dark); for (const [a, id] of [[-.62, 'water'], [.04, 'crude']]) s.box(dx + 3.4, y + a, dz + r + .23, .07, .62, .02, id === 'crude' ? paint(0x3a2414, .8, { glow: .1 }) : paint(COLOURS.water, .8, { glow: .35 })); for (const e of [-.7, .7]) s.bar(dx + 3.4, y + e, dz + r - .5, dx + 3.4, y + e, dz + r + .14, .06, C.steel)
  dial(s, dx - 3.4, y + .1, dz + r + .3, 0, 4)
  // two pairs of exchangers: what is leaving warms what is coming
  const ex = 14.2, ez = -6.6, L = 5.4, q = .5
  for (const [k, x] of [0, 7].entries()) for (const j of [0, 1]) {
    const X = ex + x, h = 1 + j * 1.35, tint = [['heavy', 'crude'], ['diesel', 'crude']][k]
    s.lathe(X, h, ez, [[0, -L / 2 - .1], [q * .8, -L / 2], [q, -L / 2 + .2], [q, -L / 2 + .7], [q * 1.24, -L / 2 + .7], [q * 1.24, -L / 2 + .8], [q * 1.24, -L / 2 + .9], [q, -L / 2 + .9], [q, L / 2 - .5], [q * 1.24, L / 2 - .5], [q * 1.24, L / 2 - .4], [q * 1.24, L / 2 - .3], [q * 1.1, L / 2 - .3], [q * 1.1, L / 2], [0, L / 2]], j ? CLAD : C.white, { axis: 'x', sharp: true, seg: 18 })
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; for (const e of [-L / 2 + .8, L / 2 - .4]) s.lathe(X + e, h + cos(a) * q * 1.13, ez + sin(a) * q * 1.13, [[0, -.17], [.02, -.17], [.02, .17], [0, .17]], C.dark, { axis: 'x', seg: 6, fine: true }) }
    mark(s, X - .5, h, ez, q + .005, 'x', tint[0], .2); mark(s, X + .5, h, ez, q + .005, 'x', tint[1], .2)
    if (!j) { for (const e of [-1.6, 1.6]) { s.box(X + e, 0, ez, .3, .55, .9, C.conc); s.box(X + e, 1.45, ez, .16, .45, .7, RIB) } s.wall(X, ez, L + .2, q * 2.3, 0, 2.85, { along: 'x' }) }
    for (const e of [-1, 1]) s.pipe([[X + e * 1.5, h + q - .05, ez], [X + e * 1.5, h + q + .3, ez]], .12, CLAD)
  }
  s.pipe([[dx, y - r + .1, dz], [dx, .6, dz], [dx, .6, -9.2], [ex - 1.5, .6, -9.2], [ex - 1.5, 3.4, -9.2], [ex - 1.5, 3.4, ez], [ex - 1.5, 2.9, ez]], .17, p, { seg: 10 }); s.line(ex - 1.5, -9.2, dx, -9.2, 0, .77, .17); s.line(dx, dz + r, dx, -9.2, 0, .77, .17)
  s.pipe([[ex + 1.5, 2.9, ez], [ex + 1.5, 3.4, ez], [ex + 5.5, 3.4, ez], [ex + 5.5, 2.9, ez]], .17, p, { seg: 10 }); mark(s, ex + 3.5, 3.4, ez, .17, 'x', 'crude')
  // and on, warm now, up into the furnace's top
  const fx = HEATER.x - 1.8, fy = HEATER.floor + HEATER.h + 3.7; clad(s, [[ex + 8.5, 2.9, ez], [ex + 8.5, 5, ez], [fx, 5, ez], [fx, fy, ez], [fx, fy, -2]], .2); mark(s, fx, 7, ez, .21, 'y', 'crude'); flange(s, fx, fy, -2.6, .2, 'z')
  for (const [x, z] of [[14.4, -13.24], [25.3, ez]]) { s.bar(x, 0, z, x, 4.75, z, .16, C.beam); s.post(x, z, .12, 0, 4.75); s.box(x, 0, z, .45, .2, .45, C.conc) }
  for (const [x, z] of [[15, -11.3], [24.6, -11.3], [18.4, -4.6]]) { lampPost(s, x, 0, z, 4.2, 1.1); s.post(x, z, .08, 0, 4) }
}

// ---------- the cracker ----------
// the heavy oil goes in at the riser's foot, is broken up over a hot powder, and comes out light at the top
function cracker(s) {
  s.chunk('crudecracker')
  const x = 34.6, z = -13, a = -2.1, b = 1.6, POWDER = paint(0xb08a5c, .3)
  for (const [e, r, y0, y1, p] of [[a, 1.45, 5.2, 13.4, C.cream], [b, 1.15, 8.2, 15.4, CLAD]]) {
    s.lathe(x + e, 0, z, [[.3, y0 - 2], [.42, y0 - 1.6], [r, y0], [r, y1 - .9], [r * .92, y1 - .5], [r * .6, y1 - .1], [0, y1]], p, { seg: 24 }); s.post(x + e, z, r + .03, y0 - 2, y1, { fall: [[0, 0], [r * .6, .1], [r, .9]] })
    for (let y = y0 + 1; y < y1 - 1; y += 1.5) s.lathe(x + e, y, z, [[r, -.04], [r + .02, -.02], [r + .02, .02], [r, .04]], SEAM, { seg: 24, fine: true })
    for (let k = 0; k < 4; k++) { const q = k / 4 * TAU + .78, u = cos(q) * r * .92, w = sin(q) * r * .92; s.bar(x + e + u, 0, z + w, x + e + u, y0 + .8, z + w, .2, C.beam); s.post(x + e + u, z + w, .14, 0, y0); const n = q + TAU / 4; s.bar(x + e + u, .4, z + w, x + e + cos(n) * r * .92, y0 - .6, z + sin(n) * r * .92, .08, C.beam) }
  }
  // the riser, the two slanting legs the powder goes round in, and the light gas over the top
  s.pipe([[x - 1.4, 2.6, z + 1.8], [x + b, 2.6, z + 1.8], [x + b, 2.6, z], [x + b, 6.4, z]], .26, INK.heavy, { seg: 12 }); s.pipe([[x + b, 8.4, z], [x + .3, 7.4, z], [x + a + .5, 6, z]], .3, POWDER, { seg: 12 }); s.pipe([[x + a, 3.4, z], [x + a + .6, 2.4, z], [x + b - .1, 2.7, z]], .26, HOT[2], { seg: 12 })
  clad(s, [[x + b, 15.3, z], [x + b, 16.8, z], [x + b, 16.8, z + 3.4], [x + b, 1.1, z + 3.4], [x + b, 0, z + 3.4]], .22); mark(s, x + b, 9, z + 3.4, .23, 'y', 'petrol'); s.post(x + b, z + 3.4, .24, 0, 16.8); s.pipe([[x + a, 13.3, z], [x + a, 15.4, z]], .4, C.steel, { seg: 12 }); s.steam(x + a, 15.6, z, .7, { size: 1.1, rise: 2 })
  s.sign('KRACKER', x + a, 9.6, z + 1.49, 2, .5, 0, { bg: null, fg: '#1f4b7a', glow: .25, on: shell(1.45, 24) }); lampPost(s, x - .3, 0, z + 2.6, 3.6, 1.1); s.post(x - .3, z + 2.6, .08, 0, 3.6); s.bar(x + a, 13, z - .9, x + a, 16.4, z - .9, .06, C.steel); s.lamp(x + a, 16.5, z - .9, 'red', .7)
}

// ---------- the ground ----------
function yard(s) {
  s.chunk('crudeyard')
  const [x0, z0, x1, z1] = CRUDE_PLOT.map((v, k) => v - (k % 2 ? CRUDE.z : CRUDE.x)), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2
  s.box(cx, 0, cz, x1 - x0, .05, z1 - z0, C.conc2); s.floor(x0, z0, x1, z1, .05, { draw: false })
  // the way through it, between yellow lines from the stairs to the furnace and out under the rack
  for (const z of [-1.1, 1.1]) s.box((FOOT_X + 20.4) / 2 + .3, .05, z, 20.4 - FOOT_X - .6, .012, .1, C.yellow); for (const x of [13.2, 15.2]) s.box(x, .05, 4.65, .1, .012, 7, C.yellow)
  // what is what, in the order the oil takes
  plate(s, 11.9, -11.6, 1, 'RÅOLJA IN', 0); plate(s, 20, -11.4, 2, 'TVÄTT'); plate(s, 13.3, -5, 3, 'VÄRMEVÄXLARE', 0, 3.1); plate(s, 20, 2.3, 4, 'UGN', -PI / 2, 1.5); plate(s, 6.5, 2.3, 5, 'KOLONN', 0); plate(s, 0, -5.7, 6, 'PRODUKTER'); plate(s, 30.4, -9.5, 7, 'KRACKER')
  // the whole of it on one board, where the last flight ends
  const bx = 17.5, bz = 4.6; for (const e of [-1.9, 1.9]) { s.bar(bx + e, 0, bz, bx + e, 2.75, bz, .1, C.steel); s.post(bx + e, bz, .07, 0, 2.7) } s.box(bx, .72, bz + .02, 3.7, 1.98, .08, C.dark); s.screen('crude0', bx, 1.71, bz - .03, 3.56, 1.84, PI); s.wall(bx, bz, 3.9, .14, .6, 2.75); s.box(bx, 2.72, bz - .15, 4.1, .06, .5, C.steel); for (const e of [-1, 1]) { s.bar(bx + e, 2.7, bz - .35, bx + e, 2.62, bz - .5, .05, C.steel); s.lamp(bx + e, 2.52, bz - .5, 'warm', .5) }
  // what is there on any such yard: extinguishers, a shower, hoses, drains, boxes for the cables
  for (const [x, z] of [[20.2, 6.4], [-8.4, -11], [30, -8.4]]) { s.box(x, 0, z, .5, 1.25, .34, C.red, { solid: true }); s.lathe(x, .3, z + .24, [[.09, 0], [.09, .5], [.03, .58], [.03, .66], [0, .66]], C.red, { seg: 10 }); s.box(x, 1.25, z, .6, .05, .44, C.dark) }
  for (const [x, z] of [[8.6, -5.2], [27, -9.2], [-3, 5.8], [11.6, 5]]) { s.box(x, .051, z, .8, .01, .8, C.dark); for (let k = -3; k <= 3; k++) s.box(x + k * .1, .06, z, .035, .012, .74, C.steel, { fine: true }) }
  for (const [x, z] of [[7.6, -12.6], [28.6, -13.6]]) { s.box(x, .1, z, .8, 1.5, .4, C.cream, { solid: true }); s.box(x, 0, z, .9, .1, .5, C.conc); s.box(x, .9, z + .21, .5, .3, .02, GLASS); for (let k = 0; k < 3; k++) s.box(x - .2 + k * .2, 1.32, z + .21, .05, .05, .02, [C.window, C.beacon, C.window][k], { fine: true }); for (let k = 0; k < 4; k++) s.pipe([[x - .25 + k * .16, .12, z - .24], [x - .25 + k * .16, 1, z - .24]], .02, C.black, { fine: true }) }
  s.steam(8.6, .1, -5.2, .35, { size: .6, rise: 1 }); s.steam(11.6, .1, 5, .3, { size: .6, rise: 1 }); s.steam(23.4, 3, -9.9, .3, { size: .5, rise: 1 })
  s.spot('crudeboard', bx, 0, bz - 1.4, 'Läs tavlan', 1.7)
}

// all of it, round the column's foot; ground: with its paving, signs and board
export function crudeUnit(s, { ground = true } = {}) { column(s); pumps(s); cooler(s); heater(s); wayIn(s); cracker(s); if (ground) yard(s) }
