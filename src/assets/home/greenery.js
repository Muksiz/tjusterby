// The home's plants (issue #425), leaf by leaf: each function adds a plant's pot and stems to `parts` and its leaves,
// which are two-sided and let light through, to `leaves`.
import { drum, leaf, orb, piece, pipe, pot, rod, turned } from './pieces.js'
import { rng } from '../../world/geo.js'

const TAU = Math.PI * 2
const GOLD = 0xeeb83b
const STEM = 0x55743a, DEEP = 0x2f6438, MID = 0x457f42, BRIGHT = 0x6da04c, SOIL = 0x3b2a20
const TERRA = 0xb9673f, CREAM = 0xe9e0d0, BASKET = 0xc59f68

const cache = new Map()
// the same leaf is placed many times: made once, copied
export const cut = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key).clone() }
const grow = (leaves, geo, color, xf) => leaves.push(piece(geo, color, xf, 'leaf', { own: true }))
// a leaf at the end of its stalk: a the way it points, tilt how far up from level
export const set = (leaves, geo, color, [x, y, z], a, tilt, s = 1, roll = 0) => grow(leaves, geo, color, { x, y, z, ry: -a, rz: tilt, rx: roll, sx: s, sy: s, sz: s })

function basket(parts, x, y, z, r, h) {
  parts.push(piece(turned([[0, 0], [r * .8, 0], [r * .97, h * .3], [r, h * .6], [r * .92, h], [r * .84, h], [r * .84, h * .86], [0, h * .86]], 26), BASKET, { x, y, z }, 'wicker'))
  for (const s of [-1, 1]) parts.push(piece(pipe([[x + s * r * .9, y + h * .78, z - .05], [x + s * r * 1.12, y + h * .98, z - .03], [x + s * r * 1.12, y + h * .98, z + .03], [x + s * r * .9, y + h * .78, z + .05]], .009, 10, 5), 0xa9824e, {}, 'wicker'))
  parts.push(piece(drum(r * .83, r * .83, .012, 20), SOIL, { x, y: y + h * .87, z }, 'soil'))
}
function planter(parts, x, y, z, r, h, color, surf = 'stone', opts = { rough: .8 }) {
  parts.push(piece(pot(r, h), color, { x, y, z }, surf, opts), piece(drum(r * .9, r * .9, .008, 18), SOIL, { x, y: y + h * .86, z }, 'soil'))
}

// (reach, height: how far out and up the leaves go, in metres)
export function monstera(parts, leaves, x, y, z, s = 1, seed = 1) {
  const r = rng(seed * 131 + 7), n = 13
  basket(parts, x, y, z, .21 * s, .32 * s)
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + r.range(-.3, .3), k = i / n, out = (.5 - k * .36) * s * r.range(.85, 1.1), up = (.42 + k * .75) * s
    const top = [x + Math.cos(a) * out, y + .3 * s + up, z + Math.sin(a) * out]
    parts.push(piece(pipe([[x + Math.cos(a) * .05, y + .27 * s, z + Math.sin(a) * .05], [x + Math.cos(a) * out * .35, y + .3 * s + up * .62, z + Math.sin(a) * out * .35], top], .0075 * s, 8, 5), STEM, {}, 'leaf'))
    const big = r.range(.75, 1.1) * (1 - k * .3)
    set(leaves, cut('monstera', () => leaf('heart', .36, .34, { cuts: 7, fold: .16, droop: .75 })), [DEEP, DEEP, MID, 0x386f3d][i % 4], top, a, r.range(-.45, .1), big * s, r.range(-.3, .3))
  }
}
export function fig(parts, leaves, x, y, z, s = 1, seed = 1) {
  const r = rng(seed * 97 + 5), h = 1.35 * s
  planter(parts, x, y, z, .2 * s, .34 * s, CREAM, 'plain', { rough: .45 })
  const bend = r.range(-.08, .08), trunk = t => [x + Math.sin(t * 2.4) * bend, y + .28 * s + h * t, z + Math.cos(t * 2) * bend - bend]
  parts.push(piece(pipe([0, .3, .6, 1].map(trunk), .02 * s, 14, 8), 0x77593d, {}, 'bark'))
  for (let i = 0; i < 30; i++) {
    const t = .3 + i / 30 * .72, a = i * 2.4 + r.range(-.25, .25), p = trunk(Math.min(1, t)), l = .05 * s
    const q = [p[0] + Math.cos(a) * l, p[1] + l * .6, p[2] + Math.sin(a) * l]
    parts.push(piece(rod(p, q, .005 * s, 5), STEM, {}, 'leaf'))
    set(leaves, cut('fiddle', () => leaf('fiddle', .27, .17, { fold: .2, droop: .5, seg: 7, wave: .04 })), [DEEP, MID, MID, i > 25 ? BRIGHT : DEEP][i % 4], q, a, .75 - (1 - t) * 1.1 + r.range(-.15, .15), s * r.range(.8, 1.12))
  }
}
export function snake(parts, leaves, x, y, z, s = 1, seed = 1) {
  const r = rng(seed * 61 + 3)
  planter(parts, x, y, z, .16 * s, .25 * s, TERRA)
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, d = .02 + (i % 4) * .028, h = r.range(.42, .78)
    set(leaves, cut('blade' + i % 3, () => leaf('blade', 1, .085 + (i % 3) * .008, { fold: .45, droop: .12 + (i % 3) * .1, seg: 6, wave: .03 })), i % 3 ? 0x5c8a55 : 0x8fae62,
      [x + Math.cos(a) * d * s, y + .2 * s, z + Math.sin(a) * d * s], a, 1.42 - d * 2.4, h * s, r.range(-.2, .2))
  }
}
// A pot of small round leaves: herbs, a pilea on a shelf. color: its leaves'
export function herb(parts, leaves, x, y, z, s = 1, seed = 1, color = MID, ceramic = TERRA) {
  const r = rng(seed * 43 + 9)
  planter(parts, x, y, z, .075 * s, .12 * s, ceramic, ceramic === TERRA ? 'stone' : 'plain', { rough: ceramic === TERRA ? .85 : .35 })
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, k = Math.sqrt((i + .5) / 26), up = (.17 - k * .1 + r.range(0, .03)) * s, out = k * .1 * s
    const top = [x + Math.cos(a) * out, y + .1 * s + up, z + Math.sin(a) * out]
    if (i % 2) parts.push(piece(rod([x, y + .1 * s, z], top, .0018 * s, 4), STEM, {}, 'leaf'))
    set(leaves, cut('small', () => leaf('oval', .06, .045, { fold: .2, droop: .6, seg: 3 })), i % 4 ? color : BRIGHT, top, a, .5 - k * .7, s * r.range(.8, 1.25))
  }
}
export function fern(parts, leaves, x, y, z, s = 1, seed = 1, bare = false) {
  const r = rng(seed * 29 + 1)
  if (!bare) planter(parts, x, y, z, .11 * s, .15 * s, CREAM, 'plain', { rough: .4 })
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4, l = r.range(.26, .42) * s, lift = 1.15 - (i % 5) * .2
    for (let k = 1; k < 11; k++) for (const side of [-1, 1]) {
      const t = k / 11, bend = lift - t * 1.7, px = l * (t - t * t * .25), py = l * (Math.sin(lift) * t - t * t * .75)
      set(leaves, cut('frond', () => leaf('lance', .075, .02, { fold: .15, droop: .3, seg: 2 })), i % 3 ? BRIGHT : MID,
        [x + Math.cos(a) * px, y + .13 * s + py, z + Math.sin(a) * px], a + side * 1.15, bend * .25, s * (1.15 - t * .85))
    }
  }
}
// Pothos in a macramé hanger from `hook` ([x, y, z]), the vines falling `drop` metres. to: on a shelf or a ledge, the way out
// over its edge (an angle, 0 along +x), and the vines hang on that side only
export function pothos(parts, leaves, x, y, z, hook, drop = .8, s = 1, seed = 1, to = null) {
  const r = rng(seed * 17 + 11)
  if (hook) {
    parts.push(piece(turned([[0, 0], [.07, 0], [.115, .05], [.13, .11], [.12, .15], [.108, .15], [.108, .13], [0, .13]], 22), CREAM, { x, y, z, sx: s, sy: s, sz: s }, 'plain', { rough: .35 }), piece(drum(.107 * s, .107 * s, .01, 16), SOIL, { x, y: y + .13 * s, z }, 'soil'))
    const knot = [x, y + .52 * s, z]
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + .5, c = Math.cos(a) * s, d = Math.sin(a) * s
      parts.push(piece(pipe([[x, y - .03 * s, z], [x + c * .1, y + .03 * s, z + d * .1], [x + c * .136, y + .13 * s, z + d * .136], knot], .0045, 12, 4), 0xe5dcc6, {}, 'weave'))
    }
    parts.push(piece(orb(.013, 1), 0xb58a58, { x: knot[0], y: knot[1], z }, 'wood'), piece(rod(knot, hook, .0045, 5), 0xe5dcc6, {}, 'weave'))
    for (let i = 0; i < 6; i++) parts.push(piece(rod([x, y - .03 * s, z], [x + r.range(-.02, .02), y - .16 * s, z + r.range(-.02, .02)], .0018, 3), 0xe5dcc6, {}, 'weave'))
  }
  for (let i = 0; i < 9; i++) {
    const round = i * 2.4 + r.range(-.2, .2), a = to === null ? round : to + Math.atan2(Math.sin(round - to), Math.cos(round - to)) * .36, l = drop * r.range(.35, 1) * s, out = r.range(.13, .2) * s, sway = r.range(-.5, .5)
    const line = t => [x + Math.cos(a + sway * t) * (.05 + (out - .05) * Math.min(1, t * 5)), y + .13 * s + .05 * Math.sin(Math.min(1, t * 5) * Math.PI) * s - l * Math.max(0, t - .1), z + Math.sin(a + sway * t) * (.05 + (out - .05) * Math.min(1, t * 5))]
    parts.push(piece(pipe([0, .1, .25, .5, .75, 1].map(line), .0028, 12, 4), STEM, {}, 'leaf'))
    const n = Math.round(4 + l / .055)
    for (let k = 0; k < n; k++) {
      const t = .06 + k / n * .94, b = a + (k % 2 ? 1 : -1) * r.range(.3, 1.3)
      set(leaves, cut('pothos', () => leaf('heart', .078, .062, { fold: .22, droop: .8, seg: 4 })), [MID, BRIGHT, 0x558f45, 0x86ad52][Math.floor(r() * 4)], line(t), b, r.range(-1.1, -.2), s * r.range(.75, 1.2) * (1 - t * .25))
    }
  }
}
// cut branches in a vase
export function branches(parts, leaves, x, y, z, h, seed = 1, color = 0x8a9c6a) {
  const r = rng(seed)
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4, lean = r.range(.12, .3), tip = [x + Math.cos(a) * lean, y + h * r.range(.75, 1), z + Math.sin(a) * lean], line = t => [x + (tip[0] - x) * t * t, y + (tip[1] - y) * t, z + (tip[2] - z) * t * t]
    parts.push(piece(pipe([0, .4, .7, 1].map(line), .0024, 8, 4), 0x6d5a3d, {}, 'bark'))
    for (let k = 0; k < 11; k++) set(leaves, cut('euca', () => leaf('oval', .04, .036, { fold: .08, droop: .3, seg: 3 })), k % 3 ? color : 0xa9b78a, line(.3 + k / 11 * .7), a + (k % 2 ? 1.3 : -1.3), r.range(-.1, .6), r.range(.8, 1.3))
  }
}

// A flower of `n` petals facing (0, up, out): added to blooms (a Foliage)
export function blossomAt(blooms, x, y, z, s, color, r, n = 7, up = 1, out = 0) {
  const spin = r.range(0, 6), l = Math.hypot(up, out)
  for (let i = 0; i < n; i++) {
    const a = spin + i * TAU / n, c = Math.cos(a), d = Math.sin(a)
    blooms.add(x, y, z, c * .96, (d * out / l) * .96 + up / l * .28, (d * up / l) * .96 + out / l * .28, s, s * .62, color, r.range(.9, 1.1), c * .3, .35 + up / l * .7, out / l * .8)
  }
  for (let i = 0; i < 3; i++) { const a = i * 2.1; blooms.add(x - Math.cos(a) * s * .12, y + up / l * s * .14, z + out / l * s * .14 - Math.sin(a) * s * .12 * up / l, Math.cos(a), 0, Math.sin(a) * up / l, s * .28, s * .24, GOLD, 1, 0, up / l + .3, out / l) }
}
