// The shortcut down from the flare's tower: half an oil drum that hangs on rollers under an old pipe. Where the pipe goes,
// what holds it up, the valves on it, the drum itself, and which trees would be in its way. The rules of the ride:
// src/story/side.js createTub; what moves: src/story/sideworld.js. Built by oilside.js. No DOM, no three.js
// (tests/tub.test.js).
import { PAINT as C, once, paint } from './oilkit.js'
import { FLARES } from '../refineryplan.js'
import { LOTS, PARK, X, Z, hill, lift, onRoad } from './oilground.js'

const { sin, cos, PI, hypot, atan2, max, min, abs, ceil } = Math, TAU = PI * 2, clamp = (v, a, b) => max(a, min(b, v))
const T = { x: X(FLARES[1][0]), z: Z(FLARES[1][1]) }, DECK = 57 // (the tower's top gallery)

// the pipe's radius; how far under its middle the drum's rim, its bottom and the rider's eyes hang (back: how
// far behind the arm they are), and the valves' wheels; how far to the side of a wheel's middle the drum's must be to
// pass it; how far to the left the posts stand
export const PIPE_R = .3, TUB = { rim: 1.9, floor: 2.34, eye: 1.36, back: .25, half: .46, long: 1.9, wheel: 1.62, clear: .56, post: 3.3 }

// ---------- where it goes ----------
// in the world's metres: out from the gallery, one and a half times round the tower, over the woods and the truck park,
// round and back to a heap of sulphur
export const RIDE_PATH = (() => {
  const top = DECK + lift(T.x, T.z) + TUB.floor + .06, p = [[T.x, top, T.z + 1], [T.x, top - .1, T.z + 4.5], [T.x + 1, top - .8, T.z + 10]]
  const a0 = PI * .33, turn = a0 + PI * 2.74, n = 14
  for (let k = 0; k <= n; k++) { const a = a0 - k / n * turn; p.push([T.x + cos(a) * 17.5, top - 2 - k / n * 20.5, T.z + sin(a) * 17.5]) }
  p.push([178, 32.6, 58], [140, 25.4, 77], [104, 19.6, 81], [70, 16, 81.4], [40, 13.8, 82], [21, 12.4, 91], [13.6, 11.2, 108], [15, 10, 128], [27, 8.8, 145], [45, 7.7, 152.6], [63, 6.7, 154.2])
  return p
})()
// the path as a curve worked out once: { l: how long, at(s, o) into { x, y, z, tx, ty, tz, turn }: where, which way, and how much it bends aside (+ to the right) }
export const rideCurve = (() => {
  let c = null
  return () => {
    if (c) return c
    const P = RIDE_PATH, pts = [], cr = (a, b, d, e, t) => .5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t)
    for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 24; k++) { const g = j => P[clamp(j, 0, P.length - 1)]; pts.push([0, 1, 2].map(q => cr(g(i - 1)[q], g(i)[q], g(i + 1)[q], g(i + 2)[q], k / 24))) }
    pts.push(P.at(-1))
    const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + hypot(...pts[i].map((v, q) => v - pts[i - 1][q])))
    const l = d.at(-1), N = ceil(l * 2), A = new Float32Array((N + 1) * 7)
    let j = 0
    for (let i = 0; i <= N; i++) { const s = i / N * l; while (j < d.length - 2 && d[j + 1] < s) j++; const t = (s - d[j]) / (d[j + 1] - d[j] || 1); for (let q = 0; q < 3; q++) A[i * 7 + q] = pts[j][q] + (pts[j + 1][q] - pts[j][q]) * t }
    for (let i = 0; i <= N; i++) { const a = max(0, i - 2), b = min(N, i + 2), v = [0, 1, 2].map(q => A[b * 7 + q] - A[a * 7 + q]), m = hypot(...v); v.forEach((e, q) => { A[i * 7 + 3 + q] = e / m }) }
    for (let i = 0; i <= N; i++) { const a = max(0, i - 6), b = min(N, i + 6), h = k => atan2(A[k * 7 + 5], A[k * 7 + 3]), w = h(b) - h(a); A[i * 7 + 6] = atan2(sin(w), cos(w)) / ((b - a) * l / N) }
    return c = { l, at(s, o) { const f = clamp(s / l * N, 0, N - 1e-4), i = f | 0, t = f - i, g = q => A[i * 7 + q] + (A[i * 7 + 7 + q] - A[i * 7 + q]) * t; o.x = g(0); o.y = g(1); o.z = g(2); o.tx = g(3); o.ty = g(4); o.tz = g(5); o.turn = g(6); return o } }
  }
})()
// where the drum waits at the top
export const TUB_START = 2.6
// how fast it gathers speed (m/s2) at speed v where the pipe goes down by down (0 to 1): nothing holds it back but a little
// air, so it goes faster all the way; one that has nearly stopped is helped off
export const gather = (down, v) => down * 9.8 * .95 - v * v * .0006 + (v < 10 ? 2.5 : 0)
export const PUSH = 4 // (how fast it leaves the top)
// how far out a bend throws the drum at speed v (rad, + to the right): a third of what it really would, or one would see only sky
export const LEAN = .3
export const restAt = (turn, v) => Math.atan(-turn * v * v * LEAN / 9.8)

// ---------- the valves ----------
// { s: how far along, a: to which side of straight down it hangs (rad, + right), no }. Most hang where the drum goes when
// nobody leans, some a little to one side of that; two at once leave the middle open. As far apart as a drum that hits none
// goes in GAP seconds, so further and further
const GAP = 1.3
export const BUMPS = (() => {
  const o = [], v = {}, c = rideCurve(), KINDS = [[.05], [-.2], [-.72, .72], [.2], [.12], [-.72, .72], [-.12], [.24], [-.72, .72], [-.05]]
  let no = 0, k = 0, s = TUB_START, pace = PUSH, wait = 3
  for (const h = 1 / 60; s < c.l - 22; s += pace * h) {
    pace += gather(-c.at(s, v).ty, pace) * h; if ((wait -= h) > 0) continue
    const rest = clamp(restAt(v.turn, pace), -.5, .5); for (const a of KINDS[k % KINDS.length]) o.push({ s, a: rest + a, no: ++no })
    wait = GAP - (k++ % 3) * .1
  }
  return o
})()

// ---------- the heap it ends in ----------
export const HEAP = { x: 72.2, z: 154.2, r: 5.2, h: 2.3 }
// its lamp post, with the sign: beside the road, not in it
export const HEAP_LAMP = { x: HEAP.x + 5, z: HEAP.z - 5 }

// ---------- what would be in its way ----------
// whether a tree of that size (its foot at height y) would reach into where the drum swings: nothing is planted there
export function inRideWay(x, z, y, size) {
  const c = rideCurve(), o = {}, wide = TUB.half + TUB.floor + 3.4 * size
  for (let s = 0; s < c.l; s += 4) { c.at(s, o); if (hypot(o.x - x, o.z - z) < wide + 2 && y + 15.5 * size > o.y - TUB.floor - 1.5) return true }
  return false
}

// ---------- built ----------
const GREASE = paint(0xb9b3a0, .6), WELD = paint(0x8a8578, .4), TAG = paint(0xe9c22e, .3), FACE = paint(0xf4f1e6, .2, { glow: .12 }), BRASS = paint(0xb08a3c, .7), WHEEL = paint(0xc2281c, .5, { glow: .1 }), BODY = paint(0x4d7a5a, .45), RED = paint(0xa8321f, .4), RUST = paint(0x7a4a30, .15, { rust: .5 })
// how to the right of the way one goes: into o.rx, o.rz
const aside = o => { const h = hypot(o.tx, o.tz) || 1; o.rx = -o.tz / h; o.rz = o.tx / h; return o }

// which way a model's x (along the pipe), y (away from what hangs) and z point there, hung a to the right
const frameOf = (o, a) => { const f = hypot(o.tx, o.tz), q = cos(a), w = sin(a), up = [-o.tx / f * o.ty, f, -o.tz / f * o.ty], side = [o.rx, 0, o.rz]; return [[o.tx, o.ty, o.tz], up.map((v, i) => v * q - side[i] * w), up.map((v, i) => v * w + side[i] * q)] }
const collar = once(s => { s.lathe(0, 0, 0, [[PIPE_R, -.07], [PIPE_R + .05, -.07], [PIPE_R + .05, .07], [PIPE_R, .07]], WELD, { axis: 'x', seg: 18, sharp: true }) })

// a drain valve as it hangs from a pipe: the pipe's middle at the origin, along x (the rider comes from -x), the valve
// down -y. A clamp round the pipe, bolted flanges, a gate valve with its yoke, stem and spoked wheel towards the rider, a
// pressure gauge, and a blinded end that drips
export const drainValve = once(s => {
  const R = PIPE_R, W = -TUB.wheel, bolts = (y, r, n = 8) => { for (let k = 0; k < n; k++) { const a = (k + .5) / n * TAU; s.cyl(cos(a) * r, y - .055, sin(a) * r, .014, .11, C.alu2, { seg: 6, fine: true }) } }
  const joint = y => { for (const e of [-1, 1]) s.lathe(0, y + e * .022, 0, [[.08, -.018], [.17, -.018], [.17, .018], [.08, .018]], BODY, { seg: 18, sharp: true }); bolts(y, .135) }
  // the clamp and the branch out of it
  s.lathe(0, 0, 0, [[R, -.16], [R + .035, -.16], [R + .035, .16], [R, .16]], WELD, { axis: 'x', seg: 20, sharp: true })
  for (const e of [-1, 1]) { s.box(0, -.05, e * (R + .07), .3, .1, .09, WELD); for (const x of [-.1, .1]) s.cyl(x, -.1, e * (R + .08), .016, .2, C.alu2, { seg: 6, fine: true }) }
  s.lathe(0, 0, 0, [[.085, -.92], [.085, -.42], [.15, -.3]], BODY, { seg: 16 })
  joint(-.94); joint(-1.42)
  // the valve's body: swollen in the middle, a bonnet out towards the rider, bolted
  s.lathe(0, W, 0, [[.09, -.0], [.09, .24], [.12, .3], [.165, .4], [.165, .5], [.12, .6], [.09, .66]].map(([r, y]) => [r, y - .02]), BODY, { seg: 18 })
  s.lathe(0, W + .43, 0, [[.1, .1], [.1, .2]].map(([r, h]) => [r, -h]).reverse(), BODY, { axis: 'x', seg: 14 })
  s.lathe(-.21, W + .43, 0, [[0, -.02], [.15, -.02], [.15, .02], [0, .02]], BODY, { axis: 'x', seg: 16, sharp: true })
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; s.lathe(-.21, W + .43 + sin(a) * .122, cos(a) * .122, [[0, -.036], [.014, -.036], [.014, .036], [0, .036]], C.alu2, { axis: 'x', seg: 6, fine: true, sharp: true }) }
  // the yoke's two arms, the stem and its nut, the packing's gland
  for (const e of [-1, 1]) { s.bar(-.22, W + .43, e * .1, -.42, W + .43, e * .07, .035, BODY); s.bar(-.42, W + .43, e * .07, -.44, W + .43, 0, .035, BODY) }
  s.lathe(-.27, W + .43, 0, [[0, -.03], [.05, -.03], [.05, .05], [0, .05]], BRASS, { axis: 'x', seg: 10, sharp: true }); s.lathe(-.45, W + .43, 0, [[0, -.17], [.018, -.17], [.018, .2], [0, .2]], C.silver, { axis: 'x', seg: 8 })
  s.lathe(-.45, W + .43, 0, [[0, -.03], [.045, -.03], [.045, .03], [0, .03]], BRASS, { axis: 'x', seg: 6, sharp: true })
  // the wheel: a round rim, a hub and five bent spokes
  const wx = -.52, wy = W + .43, wr = .25, rim = Array.from({ length: 9 }, (_, k) => { const a = -k / 8 * TAU; return [wr + cos(a) * .024, sin(a) * .024] })
  s.lathe(wx, wy, 0, rim, WHEEL, { axis: 'x', seg: 28 }); s.lathe(wx, wy, 0, [[0, -.03], [.05, -.025], [.05, .03], [0, .035]], WHEEL, { axis: 'x', seg: 12, sharp: true })
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + .3, m = wr * .55; s.bar(wx, wy + sin(a) * .04, cos(a) * .04, wx + .025, wy + sin(a) * m, cos(a) * m, .028, WHEEL); s.bar(wx + .025, wy + sin(a) * m, cos(a) * m, wx, wy + sin(a) * wr, cos(a) * wr, .028, WHEEL) }
  // the gauge on its little pipe, the tag on its chain
  s.pipe([[0, W + .8, .08], [0, W + .8, .26], [0, W + .92, .26]], .014, BRASS, { seg: 6, fine: true }); s.lathe(0, W + 1, .26, [[0, -.035], [.085, -.035], [.085, .03], [0, .03]], C.dark, { axis: 'x', seg: 18, sharp: true }); s.lathe(0, W + 1, .26, [[0, -.041], [.074, -.041]], FACE, { axis: 'x', seg: 18 })
  s.bar(-.044, W + .99, .27, -.044, W + 1.05, .23, .009, C.red, { fine: true }); for (let k = 0; k < 7; k++) { const a = k / 6 * 4.2 - .5; s.bar(-.043, W + 1 + sin(a) * .056, .26 + cos(a) * .056, -.043, W + 1 + sin(a) * .07, .26 + cos(a) * .07, .006, C.black, { fine: true }) }
  s.bar(-.1, W + .68, -.1, -.13, W + .5, -.2, .008, C.steel, { fine: true }); s.box(-.13, W + .34, -.21, .012, .16, .12, TAG, { fine: true }); s.box(-.137, W + .43, -.21, .004, .02, .08, C.black, { fine: true }); s.box(-.137, W + .39, -.21, .004, .02, .06, C.black, { fine: true })
  // its end: striped, blinded, dripping
  for (let k = 0; k < 4; k++) s.lathe(0, W, 0, [[.088, .19 - k * .05], [.088, .24 - k * .05]].map(([r, y]) => [r + .004, y - .03]), k % 2 ? C.black : TAG, { seg: 16 })
  s.lathe(0, W, 0, [[0, -.05], [.15, -.05], [.15, -.01], [.09, -.01]], BODY, { seg: 18, sharp: true }); s.lathe(0, W - .1, 0, [[0, 0], [.018, .02], [.006, .05]], GREASE, { seg: 6, fine: true })
})

// the drum, its rollers and the arm between them, as two pieces: the bogie on the pipe (its middle the origin, along x,
// going +x) and what swings under it. Drawn by sideworld.js
export function bogie(s) {
  const y = PIPE_R + .11
  for (const x of [-.34, .34]) { s.lathe(x, y, 0, [[0, -.13], [.15, -.13], [.15, -.1], [.1, -.03], [.1, .03], [.15, .1], [.15, .13], [0, .13]], C.dark, { axis: 'z', seg: 18, sharp: true }); s.lathe(x, y, 0, [[0, -.2], [.03, -.2], [.03, .2], [0, .2]], C.silver, { axis: 'z', seg: 8 }) }
  for (const z of [-.17, .17]) s.box(0, y - .05, z, .92, .1, .03, C.yellow)
  for (const x of [-.44, .44]) s.box(x, y - .05, 0, .04, .1, .34, C.yellow)
}
export function tub(s) {
  const { rim, floor, half: r, long } = TUB, y0 = PIPE_R + .11, L = long / 2, N = 16, b = s.chunks.get('m').main, at = k => PI + PI * k / N
  // the arm: down on the pipe's right side and in under it, then a bail to the drum's two sides
  s.pipe([[0, y0, .17], [0, y0, .56], [0, -.62, .56], [0, -.62, 0], [0, -.8, 0]], .045, C.yellow, { seg: 10 }); s.lathe(0, y0, .2, [[0, -.05], [.08, -.05], [.08, .04], [0, .04]], C.dark, { axis: 'z', seg: 12, sharp: true })
  s.lathe(0, -.8, 0, [[0, -.05], [.07, -.05], [.07, .05], [0, .05]], C.dark, { axis: 'x', seg: 12, sharp: true })
  s.pipe([[0, -rim - .06, -r - .04], [0, -.95, -r - .04], [0, -.82, -r * .6], [0, -.82, r * .6], [0, -.95, r + .04], [0, -rim - .06, r + .04]], .024, C.steel, { seg: 8 })
  for (const e of [-1, 1]) s.lathe(0, -rim - .06, e * (r + .02), [[0, -.03], [.07, -.03], [.07, .03], [0, .03]], C.dark, { axis: 'z', seg: 12, sharp: true })
  // the half drum, its hoops, ends, rolled rim and what it is painted in
  const shell = (x0, x1, q, side, p) => { const v = (x, k) => { const a = at(k), c = cos(a), n = sin(a); return b.v(x, -rim + n * q, c * q, 0, n * side, c * side, p) }; for (let k = 0; k < N; k++) b.q(v(x0, k), v(x1, k), v(x1, k + 1), v(x0, k + 1)) }
  shell(-L, L, r, 1, RED); shell(-L, L, r - .012, -1, RUST); for (const x of [-L * .36, L * .36]) shell(x - .03, x + .03, r + .018, 1, RED); shell(-.16, .16, r + .006, 1, C.white)
  for (const e of [-1, 1]) for (const n of [-1, 1]) { const m = b.v(e * L, -rim, 0, n, 0, 0, n === e ? RED : RUST), v = k => b.v(e * L, -rim + sin(at(k)) * r, cos(at(k)) * r, n, 0, 0, n === e ? RED : RUST); for (let k = 0; k < N; k++) b.t(m, v(k), v(k + 1)) }
  for (const e of [-1, 1]) { s.bar(-L, -rim, e * r, L, -rim, e * r, .035, C.dark); s.bar(e * L, -rim, -r, e * L, -rim, r, .035, C.dark) }
  // a cushion, a grab bar with tape on it, and a storm lantern on the front
  s.rbox(-.3, -floor + .03, 0, .8, .12, .56, .05, C.naste, { puff: .02 }); s.rbox(-.82, -floor + .12, 0, .1, .42, .5, .05, C.naste, { lean: -.25 })
  s.pipe([[.7, -rim, -r], [.7, -rim + .1, -r + .06], [.7, -rim + .1, r - .06], [.7, -rim, r]], .016, C.steel, { seg: 8 }); for (const e of [-.2, .2]) s.lathe(.7, -rim + .1, e, [[.022, -.07], [.022, .07]], C.black, { axis: 'z', seg: 10 })
  s.pipe([[L, -rim, 0], [L + .02, -rim + .15, 0], [L + .14, -rim + .15, 0], [L + .14, -rim + .09, 0]], .009, C.dark, { seg: 6 }); s.lathe(L + .14, -rim - .2, 0, [[.06, 0], [.07, .04], [.05, .06]], C.dark, { seg: 10 }); s.lathe(L + .14, -rim - .14, 0, [[.045, 0], [.055, .07], [.04, .15]], C.warm, { seg: 10 }); s.lathe(L + .14, -rim, 0, [[.065, 0], [.03, .05], [0, .1]], C.dark, { seg: 10 })
}

// where a post can stand: off the roads and the lanes the tankers drive in the truck park, and clear of what is there
function postable(s, x, z) {
  if (onRoad(x, z, .5)) return false
  if (x > PARK[0] - 14 && x < PARK[0] - 4 && z < PARK[3]) return false
  if (x > PARK[0] - 4 && x < PARK[2] && z > PARK[1] && z < PARK[3] && (abs(z - 78) < 3.2 || abs(z - PARK[3] + 7) < 3.2 || LOTS.some(l => abs(l.x - x) < 2.1))) return false
  const h = lift(x, z)
  return !s.solids.some(o => !o.slick && o.y0 - h < 14 && o.y1 - h > .2 && (o.ax === undefined ? abs(o.x - x) < (o.r ?? o.hw) + .5 && abs(o.z - z) < (o.r ?? o.hd) + .5 : hypot((o.ax + o.bx) / 2 - x, (o.az + o.bz) / 2 - z) < hypot(o.bx - o.ax, o.bz - o.az) / 2 + .4))
}
export function buildRide(s) {
  const c = rideCurve(), o = {}, spot = d => aside(c.at(d, o)), y = (x, h, z) => h - lift(x, z)
  s.chunk('ride')
  { const n = ceil(c.l / 3.2), pts = Array.from({ length: n + 1 }, (_, i) => { c.at(i / n * c.l, o); return [o.x, y(o.x, o.y, o.z), o.z] })
    s.pipe(pts, PIPE_R, GREASE, { seg: 14 })
    // (round and greased: nobody walks up it to the tower)
    for (let i = 2; i < n; i++) { const [ax, ay, az] = pts[i], [bx, by, bz] = pts[i + 1]; s.line(ax, az, bx, bz, min(ay, by) - PIPE_R, max(ay, by) + PIPE_R, PIPE_R, 8, true) } }
  // bolted together where its lengths meet
  for (let d = JOINT; d < c.l - 1; d += JOINT) { spot(d); s.place(collar(), o.x, y(o.x, o.y, o.z), o.z, ...frameOf(o, 0)) }
  // round the tower: held out from its corners, a strut level with it and a tie from higher up
  s.chunk('rideposts')
  const half = h => 7.5 - 3.8 * h / 62, SAFE = 1.2
  for (let d = 15; d < c.l; d += 13.5) {
    spot(d); if (hypot(o.x - T.x, o.z - T.z) > 19) break
    const a = atan2(o.z - T.z, o.x - T.x), h = y(o.x, o.y, o.z), at = v => { const e = half(v), k = PI / 4 + Math.round((a - PI / 4) / (PI / 2)) * PI / 2; return [T.x + Math.sign(cos(k)) * e, v, T.z + Math.sign(sin(k)) * e] }, lx = o.x - o.rx * PIPE_R, lz = o.z - o.rz * PIPE_R, up = min(61.5, h + 6)
    s.bar(...at(h), lx, h, lz, .2, C.steel); s.bar(...at(up), lx, h + .12, lz, .08, C.steel); s.box(lx, h - .16, lz, .24, .32, .24, C.dark)
  }
  // and from there on by posts to its left, each with an arm in under the rollers
  for (let d = 0, last = -99; d < c.l - 3; d += 1) {
    spot(d); if (hypot(o.x - T.x, o.z - T.z) < 21 || d - last < 17) continue
    const px = o.x - o.rx * TUB.post, pz = o.z - o.rz * TUB.post
    if (hill(px, pz) < -20 || !postable(s, px, pz)) continue
    last = d
    const g = hill(px, pz), h = y(px, o.y, pz), lx = o.x - o.rx * PIPE_R, lz = o.z - o.rz * PIPE_R, hl = y(lx, o.y, lz)
    s.lathe(px, g - .3, pz, [[.2, 0], [.13, h + SAFE - g + .3], [0, h + SAFE - g + .3]], C.steel, { seg: 10, sharp: true }); s.box(px, g - .1, pz, .9, .3, .9, C.conc); s.post(px, pz, .2, g - 1, h + SAFE)
    s.bar(px, h, pz, lx, hl, lz, .16, C.steel); s.bar(px, h + SAFE - .1, pz, px + (lx - px) * .72, h + .08, pz + (lz - pz) * .72, .08, C.steel); s.box(lx, hl - .16, lz, .24, .32, .24, C.dark)
    for (const e of [.5, 1, 1.5]) s.lathe(px, g + e, pz, [[.21, 0], [.21, .22]], e === 1 ? C.black : TAG, { seg: 10, fine: true })
  }
  // the valves, a few to a piece: those far off aren't drawn
  for (const b of BUMPS) {
    s.chunk(`ridevalves${b.no >> 3}`, { near: 130 })
    spot(b.s); const [X1, Y, R] = frameOf(o, b.a)
    s.place(drainValve(), o.x, y(o.x, o.y, o.z), o.z, X1, Y, R)
    const at = k => [o.x - Y[0] * k - X1[0] * .75, y(o.x, o.y, o.z) - Y[1] * k, o.z - Y[2] * k - X1[2] * .75]; s.lamp(...at(.75), 'warm', .3, { body: false })
  }
  // the end: a buffer, and the sulphur
  { spot(c.l); const h = y(o.x, o.y, o.z); s.bar(o.x - o.tx * .1, h, o.z - o.tz * .1, o.x + o.tx * .1, h, o.z + o.tz * .1, .9, C.yellow); s.bar(o.x - o.tx * .35, h, o.z - o.tz * .35, o.x - o.tx * .1, h, o.z - o.tz * .1, .76, C.black) }
  s.chunk('heap'); const g = hill(HEAP.x, HEAP.z), r = HEAP.r
  s.lathe(HEAP.x, g - .1, HEAP.z, [[r, 0], [r * .82, .5], [r * .5, 1.5], [r * .2, 2.1], [0, HEAP.h]], C.sulfur, { seg: 28 }); s.post(HEAP.x, HEAP.z, r, g - 1, g + HEAP.h - .1, { fall: [[0, 0], [r * .2, .2], [r * .5, .8], [r * .82, 1.8], [r, 2.3]] })
  { const { x, z } = HEAP_LAMP, y = hill(x, z); s.lamp(x, y + 4.5, z, 'sodium', 2.4); s.bar(x, y, z, x, y + 4.5, z, .1, C.steel) }
}
// how far apart the pipe's joints are: the rollers clack over them
export const JOINT = 9
