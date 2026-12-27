// Bensa, the cat at the refinery's main gate (story/bensaworld.js): a round red tabby, white on the muzzle, breast and paws, with a blue
// collar. Built like the dog at home, limbs coated in single hairs (../home/fur.js), but in the refinery's own paint
// (world/oil/oilkit.js) so she takes its light. In metres. Each part is a pair of Bufs, [skin, hairs]: the hairs are left out
// far off, where the skin's own stripes are enough. She is drawn here facing +z and turned to +x on the way out (Fur).
import * as THREE from 'three/webgpu'
import { rng } from '../../world/geo.js'
import { Buf, paint } from '../../world/oil/oilkit.js'
import { TAU, comb, hairAt, tube } from '../home/fur.js'

const { sin, cos, abs, max, min, hypot } = Math
const RED = [214, 134, 62], STRIPE = [140, 72, 28], CREAM = [240, 214, 176], WHITE = [246, 238, 224], PINK = [214, 132, 122]
const DARK = paint(0x1c120d, .5), IRIS = paint(0xa9cf4e, .9, { glow: .22 }), PUPIL = paint(0x060607, .95), SPARK = paint(0xffffff, .9, { glow: .5 }), NOSE = paint(0xcf7f76, .55)
const COLLAR = paint(0x1f5fae, .3), BRASS = paint(0xe0b848, .85)
// (gloss over .14: anything duller out of doors is taken for concrete and gets joints, air.js)
const GLOSS = 42, byte = v => max(0, min(255, v)) | 0
const furry = ([r, g, b], k) => ({ r: byte(r * k), g: byte(g * k), b: byte(b * k), gloss: GLOSS, glow: 0, rust: 0, room: 0, tex: 255 })
const mix = (a, b, k) => { k = max(0, min(1, k)); return a.map((v, i) => v + (b[i] - v) * k) }
const out = (n, t, slope) => { const v = n.map((q, i) => q - t[i] * max(-3, min(3, slope))), l = hypot(...v); return v.map(q => q / l) }

class Fur {
  constructor(seed) { this.r = rng(seed); this.skin = new Buf(); this.hairs = new Buf() }
  // a corner, turned from +z to +x
  put(b, [x, y, z], [nx, ny, nz], p) { return b.v(z, y, -x, nz, ny, -nx, p) }
  // a limb with its coat on. hue(u, n, p) → [r, g, b]; to(p): moves the limb where it belongs, turn(n) turns with it; count
  // 0: bare skin; how: fur.js comb's
  limb(secs, count, hue, len, { x = 0, nu = 16, nv = 16, to = p => p, turn = n => n, tone = .84, ...how } = {}) {
    const { at } = tube(secs, x), round = { at: (u, a) => { const s = at(u, a); s.n = out(s.n, s.t, s.slope); return s } }, rows = []
    for (let i = 0; i <= nu; i++) rows.push(Array.from({ length: nv }, (_, j) => { const s = round.at(i / nu, j / nv * TAU); return this.put(this.skin, to(s.p), turn(s.n), furry(hue(i / nu, s.n, s.p), tone)) }))
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) this.skin.q(rows[i][j], rows[i][(j + 1) % nv], rows[i + 1][(j + 1) % nv], rows[i + 1][j])
    if (count) comb(this.r, round, count, hue, len, (p, n, d, l, w, c, k) => this.hair(to(p), turn(n), turn(d), l, w, c, k), how)
  }
  hair(p, n, d, len, wide, c, k) {
    const h = hairAt(p, n, d, len, wide), b = this.hairs, root = furry(c, k * .84), a = this.put(b, h.slice(0, 3), n, root), e = this.put(b, h.slice(3, 6), n, root), t = this.put(b, h.slice(6), n, furry(c, k * 1.07))
    // (both ways round: those that stand out past her outline are seen from behind)
    b.t(a, e, t); const m = b.m; b.t(a, e, t); const q = b.idx[m]; b.idx[m] = b.idx[m + 1]; b.idx[m + 1] = q
  }
  // a ball, drawn out along its axes and then turned: yaw about y, roll about z
  ball([x, y, z], [rx, ry, rz], p, { yaw = 0, roll = 0, n = 12 } = {}) {
    const cy = cos(yaw), sy = sin(yaw), cr = cos(roll), sr = sin(roll), spin = ([a, b, c]) => { const u = a * cr - b * sr, v = a * sr + b * cr; return [u * cy + c * sy, v, c * cy - u * sy] }, rows = []
    for (let i = 0; i <= n / 2; i++) rows.push(Array.from({ length: n }, (_, j) => {
      const t = i / (n / 2) * Math.PI, f = j / n * TAU, d = [sin(t) * cos(f), cos(t), sin(t) * sin(f)], m = d.map((v, k) => v / [rx, ry, rz][k]), l = hypot(...m), q = spin([d[0] * rx, d[1] * ry, d[2] * rz])
      return this.put(this.skin, [x + q[0], y + q[1], z + q[2]], spin(m.map(v => v / l)), p)
    }))
    for (let i = 0; i < n / 2; i++) for (let j = 0; j < n; j++) this.skin.q(rows[i][j], rows[i][(j + 1) % n], rows[i + 1][(j + 1) % n], rows[i + 1][j])
  }
  // a thread through points, thinner towards its end; b: where it is drawn
  thread(pts, r0, r1, p, b = this.skin) {
    const rows = pts.map((q, i) => {
      const a = pts[max(0, i - 1)], c = pts[min(pts.length - 1, i + 1)], t = c.map((v, k) => v - a[k]), l = hypot(...t), up = abs(t[1]) > l * .9 ? [1, 0, 0] : [0, 1, 0], s = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]].map(v => v / l), m = hypot(...s) || 1, u = s.map(v => v / m), w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]].map(v => v / l), r = r0 + (r1 - r0) * i / (pts.length - 1)
      return [0, 1, 2, 3].map(k => { const e = k / 4 * TAU, n = u.map((v, z) => v * cos(e) + w[z] * sin(e)); return this.put(b, q.map((v, z) => v + n[z] * r), n, p) })
    })
    for (let i = 1; i < rows.length; i++) for (let k = 0; k < 4; k++) b.q(rows[i - 1][k], rows[i - 1][(k + 1) % 4], rows[i][(k + 1) % 4], rows[i][k])
  }
  get parts() { return [this.skin, this.hairs] }
}

// ----- her coat -----
// (stripes that thin out and end down her sides, a darker line along the back, pale underneath)
const wave = (v, at) => max(0, min(1, (sin(v) - at) * 3.2))
const tabby = (u, n, p) => {
  const base = mix(RED, CREAM, -n[1] * 1.8 - .75), side = 1 - max(0, -n[1] - .1) * 2.4
  const band = wave(p[2] * 128 + abs(n[0]) * 2.1 + sin(p[2] * 31) * .9, .3) * side, spine = abs(n[0]) < .16 && n[1] > 0 ? .75 : 0
  return mix(base, STRIPE, max(band * .92, spine) * (p[2] > .17 ? .4 : 1))
}
const breast = (u, n, p) => mix(tabby(u, n, p), WHITE, n[2] * 1.9 - n[1] * .8 - .55)
const ringed = (u, n) => u > .9 ? STRIPE : mix(mix(RED, CREAM, -n[1] * .6 - .2), STRIPE, wave(u * 36, .15) * .92)
// (a leg: bars across it, a white sock from `sock` down)
const leg = sock => (u, n, p) => u > sock ? WHITE : mix(RED, STRIPE, wave(p[1] * 170 + n[2], .45) * .85)
// the face: the M on her brow, lines back from the eyes, a white muzzle
const mask = (u, n, p) => {
  const [x, y, z] = p, X = abs(x), brow = y > .028 && z > -.03 ? max(0, 1 - abs(X - .012 - max(0, .045 - z) * .1) / .007, 1 - abs(X - .034) / .007) * 1.4 : 0
  const cheek = z < .045 && y < .02 && y > -.04 ? max(0, 1 - abs(y + .004 - (.045 - z) * .1) / .005, 1 - abs(y + .024 - (.045 - z) * .1) / .005) : 0, back = z < -.03 && y > 0 ? wave(X * 230, .2) : 0
  const white = max((z - .066) * 60 - max(0, y - .002) * 90, (-y - .034) * 70 + (z > 0 ? .6 : -.4), z > .04 ? max(0, min(1, (.0075 - X) * 200)) * max(0, min(1, (.045 - y) * 40)) : 0)
  return mix(mix(RED, STRIPE, max(brow, cheek, back) * .95), WHITE, white)
}

// a paw at [x, y, z], pointing along +z: the foot, four toes and the slits between them
function paw(f, x, y, z, k = 1) {
  const white = furry(WHITE, .97)
  f.ball([x, y, z], [.0235 * k, .018 * k, .031 * k], white)
  for (const i of [-1.5, -.5, .5, 1.5]) f.ball([x + i * .0108 * k, y - .003 * k, z + (.024 - abs(i) * .004) * k], [.0078 * k, .0115 * k, .0125 * k], white, { n: 8 })
  for (const i of [-1, 0, 1]) f.ball([x + i * .0108 * k, y + .001 * k, z + (.0315 - abs(i) * .003) * k], [.0011, .0065 * k, .0035], furry(STRIPE, .8), { n: 6 })
}
function collar(f, y, z, r, tilt) {
  const ring = q => Array.from({ length: 25 }, (_, i) => { const a = i / 24 * TAU; return [cos(a) * (r + q), y - sin(a) * (r + q) * sin(tilt), z + sin(a) * (r + q) * cos(tilt)] })
  f.thread(ring(.002), .0062, .0062, COLLAR)
  f.ball([0, y - r * sin(tilt) - .015, z + r * cos(tilt) + .006], [.0105, .0115, .0105], BRASS); f.ball([0, y - r * sin(tilt) - .019, z + r * cos(tilt) + .0155], [.0014, .0055, .002], DARK, { n: 6 })
}

// ----- lying, paws before her; belly at y 0 -----
export const CAT_NECK = { lies: [.205, .222], runs: [.255, .355] }
export function catLying() {
  const f = new Fur(907)
  f.limb([[.07, -.245, .02, .02], [.078, -.232, .068, .062], [.1, -.175, .114, .097], [.11, -.08, .126, .108], [.112, .02, .114, .108], [.12, .1, .096, .108], [.136, .155, .074, .09], [.155, .19, .03, .035]], 5200, (u, n, p) => p[2] > .1 ? breast(u, n, p) : tabby(u, n, p), (u, n) => .02 + .014 * max(0, -n[1]), { nu: 44, nv: 28, wide: .0062, hang: .12, lift: .24 })
  f.limb([[.125, .095, .05, .05], [.165, .14, .064, .066], [.2, .18, .058, .06], [.225, .205, .035, .035]], 1500, breast, (u, n) => .02 + .02 * max(0, n[2]), { nu: 14, nv: 20, wide: .0062, hang: .4 })
  for (const e of [-1, 1]) {
    // the thigh folded at her side, the hind foot out from under it; the forearm flat before her
    f.limb([[.05, -.195, .018, .02], [.07, -.175, .036, .055], [.084, -.115, .046, .078], [.076, -.05, .038, .066], [.05, -.012, .016, .028]], 950, tabby, () => .017, { x: e * .1, nu: 18, nv: 16, wide: .006, hang: .1, lift: .22 })
    f.limb([[.021, -.12, .014, .014], [.022, -.06, .021, .02], [.021, .005, .021, .019], [.02, .03, .012, .012]], 260, leg(.35), () => .009, { x: e * .125, nu: 8, nv: 10, wide: .0045, hang: 0, lift: .2 }); paw(f, e * .125, .0185, .026)
    f.limb([[.075, .11, .03, .045], [.05, .15, .033, .042], [.028, .2, .025, .026], [.024, .255, .0215, .021], [.022, .275, .012, .012]], 520, leg(.55), () => .011, { x: e * .05, nu: 14, nv: 12, wide: .0045, hang: 0, lift: .2, flow: 1 }); paw(f, e * .05, .0185, .285, 1.06)
  }
  collar(f, .188, .176, .061, .72)
  return f.parts
}
// her tail lying round her: from its root to `tip`, and the tip, which flicks about where it begins (CAT_TIP)
const FLAT = { to: ([x, y, z]) => [y, .024 - x, z], turn: ([x, y, z]) => [y, -x, z] }, plume = u => .017 + .008 * sin(u * 3), T = .022
const ROUND = [[0, -.215], [.07, -.262], [.14, -.255], [.186, -.2], [.202, -.13], [.2, -.06], [.187, .01], [.172, .06]]
export const CAT_TIP = { x: -.06, y: 0, z: -.2 }
export function catTailRound() {
  const f = new Fur(911), n = ROUND.length - 1
  f.limb(ROUND.slice(0, 6).map(p => [...p, T, T]), 1000, (u, m) => ringed(u * 5 / n, [m[0], -m[0], 0]), plume, { ...FLAT, nu: 34, nv: 10, wide: .0056, flow: 1, hang: 0, lift: .4 })
  return f.parts
}
export function catTailTip() {
  const f = new Fur(919), n = ROUND.length - 1, [x0, z0] = ROUND[5]
  f.limb([[-.004, -.02], [0, 0], ...ROUND.slice(6).map(([x, z]) => [x - x0, z - z0])].map((p, i) => [...p, i === 3 ? .006 : T, i === 3 ? .006 : T]), 420, u => ringed(5 / n + u * 2 / n, [0, 0, 0]), plume, { ...FLAT, nu: 14, nv: 10, wide: .0056, flow: 1, hang: 0, lift: .4 })
  return f.parts
}

// ----- running: the trunk, two kinds of legs about their shoulder or hip, the tail about its root; the ground at y 0 -----
export const CAT_LEGS = [['fore', .15, .245, -.045], ['fore', .15, .245, .045], ['hind', -.145, .25, -.05], ['hind', -.145, .25, .05]].map(([kind, x, y, z]) => ({ kind, x, y, z }))
export function catRunning() {
  const f = new Fur(929)
  f.limb([[.262, -.235, .02, .02], [.262, -.222, .055, .05], [.258, -.16, .08, .077], [.25, -.06, .084, .084], [.247, .04, .08, .09], [.255, .12, .072, .086], [.275, .175, .055, .066], [.29, .2, .025, .03]], 4200, (u, n, p) => p[2] > .11 ? breast(u, n, p) : tabby(u, n, p), (u, n) => .018 + .016 * max(0, -n[1]), { nu: 44, nv: 24, wide: .0062, hang: .1, lift: .22 })
  f.limb([[.265, .13, .045, .05], [.3, .175, .056, .06], [.335, .215, .052, .055], [.36, .245, .03, .03]], 1200, breast, (u, n) => .018 + .016 * max(0, n[2]), { nu: 12, nv: 18, wide: .0062, hang: .3 })
  collar(f, .322, .203, .056, .72)
  return f.parts
}
export function catLeg(kind) {
  const f = new Fur(kind === 'fore' ? 937 : 941)
  if (kind === 'fore') f.limb([[.04, 0, .02, .035], [.01, 0, .032, .046], [-.05, -.002, .028, .036], [-.11, -.004, .021, .023], [-.17, .002, .018, .018], [-.215, .006, .017, .017], [-.232, .01, .012, .012]], 620, leg(.68), u => .015 - u * .006, { nu: 18, nv: 12, wide: .0048, flow: 1, hang: 0, lift: .22 })
  else f.limb([[.045, .005, .02, .04], [.01, .008, .04, .066], [-.05, .012, .038, .056], [-.105, -.012, .024, .032], [-.15, -.04, .016, .019], [-.195, -.028, .0165, .017], [-.225, -.012, .017, .017], [-.237, 0, .012, .012]], 800, leg(.72), u => .017 - u * .008, { nu: 20, nv: 12, wide: .0048, flow: 1, hang: 0, lift: .22 })
  paw(f, 0, -.228, kind === 'fore' ? .02 : .008)
  return f.parts
}
export function catTailOut() {
  const f = new Fur(947)
  f.limb([[-.01, .03, .022, .022], [.01, -.03, .022, .022], [.045, -.09, .023, .023], [.095, -.145, .024, .024], [.16, -.18, .024, .024], [.22, -.195, .02, .02], [.262, -.2, .007, .007]], 1300, ringed, u => .02 + .012 * sin(u * 3), { nu: 40, nv: 10, wide: .0056, flow: 1, hang: .1, lift: .45 })
  return f.parts
}

// ----- her head, about its own middle (where the neck ends): the face, and the lids that shut over her eyes -----
const EYE = [.0355, .0125, .0635], SIDE = .4
export function catHead() {
  const f = new Fur(953)
  f.limb([[.004, -.078, .015, .015], [.006, -.067, .046, .044], [.01, -.03, .074, .066], [.012, .01, .081, .068], [.006, .042, .069, .056], [-.008, .066, .047, .038], [-.016, .083, .031, .025], [-.017, .094, .011, .01]], 4600, mask, (u, n) => u > .62 ? .006 : .011 + .017 * max(0, abs(n[0]) - .55) + .01 * max(0, -n[1]), { nu: 40, nv: 36, wide: .0036, hang: .1, lift: .22, bald: p => hypot(abs(p[0]) - EYE[0], p[1] - EYE[1], (p[2] - EYE[2]) * .5) < .0235 || (abs(p[0]) < .012 && p[1] > -.016 && p[2] > .078) })
  const white = furry(WHITE, .98)
  for (const e of [-1, 1]) {
    // the ear: furred behind, pink within, long white hairs across it
    const roll = -e * .3, c = cos(roll), s = sin(roll), turn = ([x, y, z]) => [x * c - y * s, x * s + y * c, z], to = p => { const q = turn(p); return [q[0] + e * .046, q[1] + .058, q[2] - .008] }
    f.limb([[-.012, 0, .034, .016], [.006, 0, .034, .014], [.026, -.001, .026, .011], [.048, -.003, .014, .007], [.066, -.005, .003, .003]], 620, (u, n) => mix(RED, STRIPE, u * 1.3 - .55 - max(0, n[2])), () => .008, { to, turn, nu: 12, nv: 14, wide: .0034, flow: 1, hang: -.1, lift: .15, bald: p => p[2] > .003 })
    f.limb([[-.006, .0085, .025, .008], [.008, .0085, .0255, .0075], [.026, .0065, .0185, .0062], [.044, .003, .009, .004], [.056, 0, .002, .002]], 0, u => mix(PINK, [150, 84, 78], .55 - u), null, { to, turn, nu: 8, nv: 12, tone: .95 })
    for (let k = 0; k < 26; k++) { const at = to([-e * .02 + f.r.range(-.006, .012) * e, f.r.range(-.006, .022), .015]), d = turn([e * f.r.range(.3, .9), f.r.range(.5, 1), .25]), l = hypot(...d); f.hair(at, [0, .2, .98], d.map(v => v / l), f.r.range(.018, .032), .0022, WHITE, 1) }
    // the eye: a dark rim, green, a slit, and a spark of light
    const [ex, ey, ez] = [e * EYE[0], EYE[1], EYE[2]], yaw = e * SIDE, ahead = (d, up = 0, x = 0) => [ex + sin(yaw) * d + cos(yaw) * x, ey + up, ez + cos(yaw) * d - sin(yaw) * x]
    f.ball(ahead(-.0004), [.0208, .0168, .0168], DARK, { yaw, roll: e * .24, n: 18 }); f.ball(ahead(.0006), [.0186, .0148, .0178], IRIS, { yaw, n: 20 }); f.ball(ahead(.0086), [.0044, .0116, .0112], PUPIL, { yaw, n: 14 }); f.ball(ahead(.0168, .0054, .0045), [.0024, .0024, .0014], SPARK, { yaw, n: 8 })
    // the whisker pads, their dots, the whiskers
    f.ball([e * .0135, -.0265, .083], [.0165, .0125, .0155], white, { n: 14 })
    for (let k = 0; k < 4; k++) {
      const y = -.021 - (k % 2) * .007 - (k > 1 ? .002 : 0), z = .0925 - (k > 1 ? .007 : 0), x = e * (.019 + (k > 1 ? .006 : 0)), l = .085 + .012 * (k % 3), rise = [.012, -.008, .024, -.022][k]
      f.ball([x, y, z], [.0012, .0012, .0012], DARK, { n: 6 }); f.thread([0, .35, .7, 1].map(t => [x + e * l * t, y + rise * t - .012 * t * t, z + .012 * t - .03 * t * t]), .0007, .00025, furry(WHITE, 1.05), f.hairs)
    }
    for (let k = 0; k < 2; k++) f.thread([0, .5, 1].map(t => [e * (.03 + k * .007 + t * .016), .034 + t * .036 - k * .003, .055 + .02 * t - .016 * t * t]), .0006, .00025, furry(WHITE, 1.05), f.hairs)
    f.thread([[0, -.0205, .1005], [e * .005, -.0295, .0995], [e * .013, -.0345, .0955], [e * .022, -.032, .0875]], .001, .0006, DARK)
  }
  f.ball([0, -.039, .078], [.0135, .009, .0125], white)
  // the nose: a pink wedge with its nostrils, and the line down from it
  f.ball([0, -.0112, .0958], [.0092, .0048, .0056], NOSE); f.ball([0, -.0152, .0968], [.0046, .0052, .0048], NOSE)
  for (const e of [-1, 1]) f.ball([e * .005, -.0138, .1], [.002, .0013, .0018], DARK, { n: 6 })
  f.thread([[0, -.0185, .101], [0, -.0212, .1005]], .0009, .0009, DARK)
  return f.parts
}
export function catLids() {
  const f = new Fur(967)
  for (const e of [-1, 1]) {
    const yaw = e * SIDE, at = (x, y, d) => [e * EYE[0] + sin(yaw) * d + cos(yaw) * x, EYE[1] + y, EYE[2] + cos(yaw) * d - sin(yaw) * x]
    f.ball(at(0, 0, .0008), [.0215, .0188, .0198], furry(RED, .93), { yaw, n: 18 })
    f.thread([-1, -.5, 0, .5, 1].map(t => at(t * .016, -.006 + t * t * .004 + t * e * .002, .0196 - t * t * .0065)), .0011, .0011, DARK)
  }
  return f.parts
}

// The whole of her, put together of make(parts) → a group with the skin's mesh and the hairs'. { root, legs, pose(...) }: root
// stands where she lies or runs, facing +x; legs as in CAT_LEGS
export const BEAT = 13
export function createCat(make) {
  const G = () => new THREE.Group(), coats = [], add = (to, parts, at = null) => { const m = make(parts); if (at) m.position.set(at.x, at.y, at.z); if (m.children[1]) coats.push(m.children[1]); to.add(m); return m }
  const root = G(), lies = G(), runs = G(), head = G()
  root.add(lies, runs, head); add(head, catHead())
  const lids = add(head, catLids()), body = add(lies, catLying()), tip = (add(lies, catTailRound()), add(lies, catTailTip(), CAT_TIP))
  add(runs, catRunning()); const tail = add(runs, catTailOut(), { x: -.225, y: .275, z: 0 }), legs = CAT_LEGS.map(l => add(runs, catLeg(l.kind), l))
  root.name = 'bensa'
  // (holding on: how far her trunk is raised, and her nose)
  const HIP = CAT_LEGS[2], FOOT = .246, REAR = .5, TILT = .34, DOWN = new THREE.Vector3(0, -1, 0), way = new THREE.Vector3(), back = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -REAR), cr = cos(REAR), sr = sin(REAR)
  // sitting: her trunk steep over folded hind legs, forelegs straight down, or one of them up at her mouth. Eating: the same,
  // let down in front till her nose is at the ground
  function haunches(t, look, washes, eats) {
    const lean = eats ? -.12 : .62, c = cos(lean), s = sin(lean), low = .115, to = (x, y) => [(x - HIP.x) * c - (y - HIP.y) * s + HIP.x, low + (x - HIP.x) * s + (y - HIP.y) * c], [bx, by] = to(0, 0), [nx, ny] = to(...CAT_NECK.runs), lick = sin(t * 7)
    runs.position.set(bx, by, 0); runs.rotation.z = lean
    legs.forEach((l, i) => {
      const L = CAT_LEGS[i], [, sy] = to(L.x, L.y)
      if (L.kind === 'hind') { l.rotation.set(0, 0, 1.15 - lean); l.scale.y = .62; return }
      l.rotation.set(0, 0, -lean); l.scale.y = max(.45, min(1.35, sy / FOOT))
      if (washes && i === 3) { l.rotation.z += washes * (1.75 + lick * .12); l.rotation.x = -washes * .28; l.scale.y = 1 + (l.scale.y - 1) * (1 - washes) - washes * .3 } 
    })
    tail.rotation.z = -.55 + sin(t * 1.1) * .06
    if (eats) { head.position.set(nx - .01, ny - .1 + abs(lick) * .008, 0); head.rotation.set(0, 0, -.75); return }
    head.position.set(nx, ny + sin(t * 1.7) * .002, 0); head.rotation.set(0, look * (1 - washes) + washes * .22, -washes * (.42 + lick * .1))
  }
  return {
    root, legs, head,
    // t: the clock; run: how long she has run, or 0; look: where her head turns; asleep; near: with every hair; holds: on her
    // hind legs, with her forepaws on these two (Vector3s in root's frame, left and right), as at a van's steering wheel
    // sits: on her haunches; washes: licking a paw then, 0..1; eats: her nose down at the ground before her
    pose({ t, run = 0, look = 0, asleep = false, near = true, holds = null, sits = false, washes = 0, eats = false }) {
      const up = !!run || !!holds || sits || eats
      lies.visible = !up; runs.visible = up; lids.visible = asleep || (!run && t % 4.7 < .13)
      for (const c of coats) c.visible = near
      const [hx, hy] = CAT_NECK[run || holds ? 'runs' : 'lies']
      if (holds) {
        // (her trunk raised about her hips; each foreleg from the shoulder to what it holds, as long as it has to be)
        const at = (x, y) => [HIP.x + (x - HIP.x) * cr - (y - HIP.y) * sr, HIP.y + (x - HIP.x) * sr + (y - HIP.y) * cr], [bx, by] = at(0, 0), [nx, ny] = at(hx, hy)
        runs.position.set(bx, by, 0); runs.rotation.z = REAR
        legs.forEach((l, i) => {
          const L = CAT_LEGS[i]
          if (L.kind === 'hind') { l.rotation.set(0, 0, -REAR); l.scale.y = 1; return }
          const [sx, sy] = at(L.x, L.y)
          way.set(holds[i].x - sx, holds[i].y - sy, holds[i].z - L.z).applyQuaternion(back); const d = way.length()
          l.quaternion.setFromUnitVectors(DOWN, way.divideScalar(d)); l.scale.y = max(.7, min(1.25, d / FOOT))
        })
        tail.rotation.z = .5 + sin(t * 2.1) * .14
        head.position.set(nx, ny + sin(t * 1.7) * .002, 0); head.rotation.set(0, look, TILT)
        return
      }
      runs.position.set(0, 0, 0); runs.rotation.z = 0
      if (run) {
        // (a bound to each BEAT: legs gathered under her as she lands, stretched out in the air)
        const k = cos(run * BEAT * 2)
        legs.forEach((l, i) => { l.scale.y = 1; l.rotation.set(0, 0, (i < 2 ? -1 : 1) * k * .85 + (i % 2 ? .12 : -.12)) }); tail.rotation.z = .25 + k * .2
        head.position.set(hx, hy, 0); head.rotation.set(0, 0, -.05 - k * .06)
        return
      }
      const breath = sin(t * 1.7)
      if (sits || eats) { haunches(t, look, washes, eats); return }
      body.scale.y = 1 + breath * .015; head.position.set(hx + (asleep ? .02 : 0), hy + breath * .002 - (asleep ? .05 : 0), 0); head.rotation.set(0, look, asleep ? -.22 : 0)
      tip.rotation.y = asleep ? 0 : sin(t * 1.3) * .1 - .1 - max(0, sin(t * .9)) ** 3 * .5
    },
  }
}
