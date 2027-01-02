// Sköldvik refinery from the inside: what its houses are furnished with. Chairs, desks, sofas, plants, lamps, shelves and
// what hangs on the walls, built with oilkit.js. What there are many of is a model made once and set down (S.stamp). A
// piece's own front is +z. No DOM, no three.js.
import { NASTE_BLUE } from '../refineryplan.js'
import { once, paint } from './oilkit.js'

const R = (c, gloss = .2, tex = null, glow = 0) => paint(c, gloss, { room: 1, glow, tex }), TAU = Math.PI * 2
export const I = {
  wall: R(0xdedacd, .12, 'plaster'), low: R(0x8fa39a, .2, 'plaster'), sage: R(0xa9b8a6, .12, 'plaster'), navy: R(0x24405a, .14, 'plaster'), sand: R(0xcdbd9f, .12, 'plaster'), clay: R(0xb4694b, .12, 'plaster'), night: R(0x2b3138, .14, 'plaster'), forest: R(0x1f5a3c, .16, 'plaster'),
  floor: R(0x9a9c94, .5, 'terrazzo'), tile: R(0xc2beb0, .55, 'terrazzo'), stone: R(0x6f7371, .5, 'terrazzo'), plank: R(0xb98a58, .4, 'plank'), plankz: R(0xb98a58, .4, 'plankz'), oak: R(0x8f6238, .42, 'plank'), oakz: R(0x8f6238, .42, 'plankz'),
  carpet: R(0x4d5a66, .04, 'carpet'), carpet2: R(0x5a6a58, .04, 'carpet'), carpet3: R(0x6b5a4c, .04, 'carpet'), raised: R(0xb9bcb8, .4, 'raised'), conc: R(0x8d8f8c, .3, 'concrete'), tiles: R(0xeeeee8, .7, 'tile'), tilesg: R(0x5f9c80, .7, 'tile'), tilesd: R(0x4a5256, .6, 'tile'),
  ceil: R(0xeceae2, .1, 'ceiling'), lamp: R(0xfff4dc, 0, null, 1), glim: R(0xffd9a0, 0, null, .85), slats: R(0xa9713f, .3, 'slats'),
  wood: R(0xa87b4d, .4, 'wood'), walnut: R(0x6b452a, .45, 'wood'), birch: R(0xd3b487, .4, 'wood'), dark: R(0x2f3438, .4), black: R(0x15181b, .5), grey: R(0x9aa0a2, .4), panel: R(0xc9c6b4, .3),
  blue: R(0x1f4b7a, .3), chair: R(0x24282c, .2, 'fabric'), naste: R(NASTE_BLUE, .16, 'plaster'), green: R(0x1f7a46, .3), red: R(0xb8291f, .4), white: R(0xf0eee6, .4), yellow: R(0xe2b526, .3), orange: R(0xd9702a, .3), steel: R(0x9ba3a7, .65, 'brushed'), chrome: R(0xcdd3d6, .95), brass: R(0xc29a4a, .8), paper: R(0xf6f4ec, .1), soil: R(0x3a2a1e, .05),
  plant: R(0x3f7a35, .3), plant2: R(0x2f6a3a, .35), plant3: R(0x7f9a4a, .3), clayware: R(0xb5674a, .15), cloth: R(0x4a6a80, .05, 'fabric'), leather: R(0x2a2320, .5, 'leather'), tan: R(0x8a5530, .5, 'leather'),
}
export const LED = [R(0xff3018, 0, null, .9), R(0x38ff6a, 0, null, .8), R(0xffc23a, 0, null, .9), R(0x9fd8ff, 0, null, .8)]
// (what a model is painted in that takes the colour asked for)
const ANY = R(0xff00ff, .06, 'fabric'), ANYWOOD = R(0xff00ff, .4, 'wood')
export const CLOTH = [0x2b4a66, 0x1f6b45, 0x3b4046, 0xa8482c, 0xc99a2e, 0x6a6f74].map(c => R(c, .05, 'fabric'))
const near = { fine: true }
const some = (x, z, n) => { const v = Math.abs(Math.sin(x * 12.98 + z * 78.23) * 43758.5); return Math.floor((v - Math.floor(v)) * n) }
// a rounded slab w wide, h high and t thick, standing at (x, y, z) and tipped back (towards -z) by ang
const tip = (S, x, y, z, w, h, t, r, p, ang, o = {}) => S.rbox(x, y, z, t, h, w, r, p, { n: 1, ...o, turn: Math.PI / 2, lean: -ang })

// ---------- things to sit on ----------
const TASK = once(S => {
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + .31, c = Math.cos(a), s = Math.sin(a); S.bar(0, .1, 0, c * .3, .07, s * .3, .045, I.dark, { h: .03 }); S.box(c * .29, 0, s * .29, .05, .06, .05, I.black, near) }
  S.lathe(0, .08, 0, [[.045, 0], [.036, .14], [.02, .14], [.02, .33]], I.chrome, { seg: 8 }); S.box(0, .4, 0, .22, .035, .26, I.black, near)
  S.rbox(0, .43, .02, .5, .085, .49, .036, ANY, { n: 1, puff: .012 }); tip(S, 0, .61, -.23, .45, .54, .055, .025, ANY, .13, { puff: .01 })
  S.bar(0, .43, -.18, 0, .48, -.28, .06, I.dark, { h: .025 }); S.bar(0, .47, -.27, 0, .98, -.345, .055, I.dark, { h: .02, fine: true })
  for (const e of [-1, 1]) { S.bar(e * .18, .41, 0, e * .29, .43, 0, .04, I.dark, near); S.bar(e * .29, .42, 0, e * .29, .64, -.02, .035, I.dark); S.rbox(e * .29, .64, .02, .075, .03, .26, .014, I.black, { n: 1, fine: true }) }
  S.soft(0, 0, 0, .8, .8, { k: .34, r: .3 })
})
const BOSS = once(S => {
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + .31, c = Math.cos(a), s = Math.sin(a); S.bar(0, .11, 0, c * .33, .07, s * .33, .05, I.chrome, { h: .035 }); S.box(c * .32, 0, s * .32, .05, .06, .05, I.black, near) }
  S.lathe(0, .08, 0, [[.05, 0], [.04, .14], [.022, .14], [.022, .3]], I.chrome, { seg: 9 })
  S.rbox(0, .38, .03, .6, .15, .58, .06, I.leather, { puff: .02 }); for (const k of [0, 1, 2]) tip(S, 0, .56 + k * .23, -.25 - k * .038, .56 - k * .03, .215, .13, .055, I.leather, .16, { n: 2, puff: .014 })
  for (const e of [-1, 1]) { S.bar(e * .33, .42, .05, e * .34, .66, .12, .04, I.chrome, { h: .05 }); S.rbox(e * .33, .65, .02, .1, .055, .42, .025, I.leather, { n: 1 }) }
  S.soft(0, 0, 0, .95, .95, { k: .4, r: .34 })
})
// (a meeting's: leather on a bow of steel)
const BOW = once(S => {
  for (const e of [-1, 1]) S.pipe([[e * .24, .015, -.24], [e * .24, .015, .24], [e * .24, .43, .22], [e * .24, .45, -.18], [e * .235, .9, -.27]], .012, I.chrome, { seg: 5 })
  S.bar(-.24, .015, -.24, .24, .015, -.24, .024, I.chrome); S.rbox(0, .43, 0, .47, .055, .47, .022, I.leather, { n: 1, puff: .008 }); tip(S, 0, .6, -.215, .46, .36, .045, .02, I.leather, .16, { puff: .008 }); for (const e of [-1, 1]) S.rbox(e * .255, .64, -.06, .045, .028, .27, .012, I.black, { n: 1, fine: true })
  S.soft(0, 0, 0, .62, .66, { k: .32, r: .22 })
})
// (a canteen's: a shell of bent wood on four legs)
const SHELL = once(S => {
  for (const e of [-1, 1]) { S.bar(e * .2, 0, .2, e * .15, .43, .14, .022, I.chrome); S.bar(e * .21, 0, -.22, e * .15, .43, -.13, .022, I.chrome) }
  S.rbox(0, .43, .01, .43, .022, .42, .01, ANYWOOD, { n: 1 }); tip(S, 0, .56, -.2, .4, .3, .02, .009, ANYWOOD, .2); for (const e of [-1, 1]) S.bar(e * .12, .44, -.16, e * .12, .62, -.215, .045, ANYWOOD, { h: .014 })
  S.soft(0, 0, 0, .56, .56, { k: .3, r: .2 })
})
const STOOL = once(S => { for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + .785; S.bar(Math.cos(a) * .22, 0, Math.sin(a) * .22, Math.cos(a) * .13, .7, Math.sin(a) * .13, .025, I.dark) } S.ring(0, .28, 0, .19, .02, I.chrome, { seg: 10, fine: true }); S.lathe(0, .69, 0, [[0, 0], [.17, 0], [.185, .03], [.17, .065], [0, .075]], ANY, { seg: 14 }); S.soft(0, 0, 0, .55, .55, { k: .3, r: .2 }) })
// a: the way it faces, as rotation.y
export function chair(S, x, y, z, a, kind = 'task', p = null) {
  const m = { task: TASK, boss: BOSS, bow: BOW, shell: SHELL, stool: STOOL }[kind]()
  S.stamp(m, x, y, z, a, { tint: p ?? (kind === 'shell' ? I.birch : CLOTH[2]) })
}
const cushion = (S, x, y, z, w, p, t) => tip(S, x, y, z, w, w, .13, .06, p, .3 + t, { n: 2, puff: .03 })
export function sofa(S, x, y, z, a, w = 2.2, p = CLOTH[0], pillow = CLOTH[4]) {
  S.at(x, y, z, a, () => {
    const n = Math.max(1, Math.round((w - .4) / .78)), c = (w - .4) / n
    S.rbox(0, .11, 0, w, .19, .86, .05, p, { n: 1 }); for (const e of [-1, 1]) { S.rbox(e * (w / 2 - .1), .14, .01, .2, .46, .88, .07, p, { puff: .012 }); for (const q of [-.34, .34]) S.bar(e * (w / 2 - .12), 0, q, e * (w / 2 - .14), .13, q, .04, I.walnut) }
    tip(S, 0, .22, -.32, w - .36, .56, .18, .06, p, .12, { n: 2 })
    for (let k = 0; k < n; k++) { const u = -w / 2 + .2 + c * (k + .5); S.rbox(u, .28, .08, c - .015, .17, .68, .055, p, { puff: .022 }); tip(S, u, .42, -.2, c - .03, .4, .17, .07, p, .2, { n: 2, puff: .03 }) }
    cushion(S, -w / 2 + .4, .45, -.06, .4, pillow, 0); if (w > 2) cushion(S, w / 2 - .44, .45, -.05, .38, some(x, z, 2) ? pillow : I.cloth, .08)
    S.soft(0, 0, .02, w + .3, 1.15, { k: .55, r: .28 }); S.wall(0, 0, w, .85, 0, .47)
  })
}
export function armchair(S, x, y, z, a, p = CLOTH[4]) {
  S.stamp(EASY(), x, y, z, a, { tint: p })
}
const EASY = once(S => {
  S.rbox(0, .2, .02, .7, .12, .68, .05, ANY, { n: 1 }); S.rbox(0, .3, .06, .54, .15, .58, .055, ANY, { puff: .025 }); tip(S, 0, .34, -.24, .66, .58, .15, .065, ANY, .24, { n: 2, puff: .025 })
  for (const u of [-.14, .14]) S.lathe(u, .62, -.195, [[.016, -.004], [.016, .01], [0, .014]], I.dark, { axis: 'z', seg: 8, fine: true })
  for (const e of [-1, 1]) {
    S.rbox(e * .33, .26, .01, .11, .32, .64, .048, ANY, { n: 1, puff: .008 })
    S.rbox(e * .33, .572, .02, .088, .022, .56, .009, I.walnut, { n: 1, fine: true })
    S.bar(e * .28, .22, .26, e * .33, .035, .32, .035, I.walnut); S.bar(e * .28, .22, -.24, e * .33, .035, -.32, .035, I.walnut)
    for (const q of [-1, 1]) S.lathe(e * .33, 0, q * .32, [[.016, 0], [.019, .045]], I.brass, { seg: 8, fine: true })
  }
  S.soft(0, 0, 0, 1, 1, { k: .5, r: .3 }); S.post(0, 0, .36, 0, .45)
})

// ---------- tables ----------
export function table(S, x, y, z, w, d, p = I.wood, { legs = 'frame' } = {}) {
  const lx = w > d
  S.rbox(x, y + .715, z, w, .04, d, .014, p, { n: 1 })
  for (const e of [-1, 1]) {
    const u = x + (lx ? e * (w / 2 - Math.min(.45, w * .16)) : 0), v = z + (lx ? 0 : e * (d / 2 - Math.min(.45, d * .16))), half = (lx ? d : w) / 2 - .08
    if (legs === 'slab') { if (lx) S.rbox(u, y, v, .09, .715, half * 1.5, .02, p, { n: 1 }); else S.rbox(u, y, v, half * 1.5, .715, .09, .02, p, { n: 1 }); continue }
    for (const q of [-1, 1]) { const a = lx ? [u, v + q * half] : [u + q * half, v]; S.bar(a[0], y, a[1], lx ? u : u + q * half * .8, y + .7, lx ? v + q * half * .8 : v, .05, I.dark) }
    if (lx) S.bar(u, y + .69, v - half * .8, u, y + .69, v + half * .8, .05, I.dark); else S.bar(u - half * .8, y + .69, v, u + half * .8, y + .69, v, .05, I.dark)
  }
  S.soft(x, y, z, w + .1, d + .1, { k: .42, r: .3 }); S.wall(x, z, w, d, y, y + .8)
}
export function lowTable(S, x, y, z, r = .5, p = I.wood) {
  S.lathe(x, y + .36, z, [[0, 0], [r - .02, 0], [r, .015], [r, .035], [r - .01, .045], [0, .045]], p, { seg: 24 }); for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + .4; S.bar(x + Math.cos(a) * r * .8, y, z + Math.sin(a) * r * .8, x + Math.cos(a) * r * .5, y + .37, z + Math.sin(a) * r * .5, .035, I.dark) }
  for (let k = 0; k < 3; k++) S.box(x - .1 + k * .015, y + .405 + k * .008, z + .08, .21, .008, .28, [I.paper, I.red, I.blue][k], near); S.lathe(x + .16, y + .405, z - .1, [[.05, 0], [.075, .06], [.06, .13], [.045, .15], [.05, .17]], I.clayware, { seg: 10 }); for (let k = 0; k < 7; k++) S.leaf(x + .16, y + .55, z - .1, k * .9, 1.2 - k % 3 * .25, .2, .04, I.plant3, { fine: true })
  S.soft(x, y, z, r * 2.1, r * 2.1, { k: .4, r: r * .7 }); S.post(x, z, r * .8, y, y + .45)
}
export function round(S, x, y, z, n = 4, r = .55, kind = 'shell', p = null) {
  S.lathe(x, y, z, [[0, .02], [.29, .02], [.29, .03], [.05, .06], [.04, .7], [.12, .715], [r, .715], [r + .008, .73], [r, .75], [0, .75]], n % 2 ? I.white : I.wood, { seg: 26 }); S.soft(x, y, z, r * 2.3, r * 2.3, { k: .42, r: r * .7 }); S.post(x, z, r, y, y + .8)
  const t = some(x, z, 9) * .17; for (let k = 0; k < n; k++) { const a = k / n * TAU + .5 + t * .4; chair(S, x + Math.cos(a) * (r + .3), y, z + Math.sin(a) * (r + .3), Math.PI / 2 - a + Math.PI + (some(x + k, z, 7) - 3) * .06, kind, p) }
}
// a long table for a meeting, chairs down both sides and at its head, papers, glasses, carafes and a telephone in its middle
export function conference(S, x, y, z, len, d = 1.9, { p = I.walnut, kind = 'bow' } = {}) {
  S.rbox(x, y + .71, z, len, .05, d, .02, p, { n: 1 }); S.rbox(x, y + .762, z, len * .72, .004, .16, .001, I.black, { n: 1, fine: true }); for (const e of [-1, 0, 1]) { if (!e && len < 6) continue; S.rbox(x + e * (len / 2 - 1.1), y, z, .5, .71, d * .42, .05, I.dark, { n: 1 }) }
  S.soft(x, y, z, len + .3, d + .4, { k: .5, r: .5 }); S.wall(x, z, len, d, y, y + .8)
  const n = Math.floor(len / .82)
  for (let k = 0; k < n; k++) {
    const u = x - len / 2 + (k + .5) * len / n
    for (const e of [-1, 1]) {
      const v = some(u, e * 3 + z, 8); chair(S, u, y, z + e * (d / 2 + .3 + (v % 3) * .05), (e > 0 ? Math.PI : 0) + (v - 3.5) * .05, kind)
      if (v % 4) { S.rbox(u, y + .76, z + e * (d / 2 - .3), .22, .008, .3, .003, I.paper, { n: 1, turn: (v - 4) * .04, fine: true }); S.bar(u + .13, y + .765, z + e * (d / 2 - .38), u + .15, y + .765, z + e * (d / 2 - .24), .01, I.blue, near) }
      if (v % 3 === 0) { S.rbox(u - .02, y + .76, z + e * (d / 2 - .34), .32, .012, .22, .004, I.grey, { n: 1 }); tip(S, u - .02, y + .77, z + e * (d / 2 - .46), .32, .21, .008, .003, I.grey, e > 0 ? .3 : -.3); S.screen(['sheet', 'mail', 'trend'][v % 3], u - .02, y + .875, z + e * (d / 2 - .486), .29, .18, e > 0 ? 0 : Math.PI, .3) }
      glass(S, u + .22, y + .76, z + e * (d / 2 - .46)); if (v % 3 === 1) mug(S, u - .2, y + .76, z + e * (d / 2 - .4), v)
    }
  }
  chair(S, x - len / 2 - .42, y, z, Math.PI / 2, 'boss'); S.lathe(x, y + .76, z, [[.16, 0], [.15, .02], [.07, .055], [0, .06]], I.black, { seg: 14 }); S.lathe(x, y + .815, z, [[.02, 0], [0, .006]], LED[1], { seg: 6, fine: true })
  for (const e of [-.3, .3]) { S.lathe(x + len * e, y + .76, z, [[.055, 0], [.07, .12], [.035, .22], [.04, .26]], I.chrome, { seg: 12 }); S.lathe(x + len * e + .24, y + .76, z, [[.11, .03], [.14, .07], [.13, .07], [.1, .035], [0, .03]], I.wood, { seg: 14 }); for (let k = 0; k < 5; k++) S.lathe(x + len * e + .24 + Math.cos(k * 1.4) * .055, y + .8, z + Math.sin(k * 1.4) * .055, [[0, -.035], [.035, 0], [0, .04]], [I.red, I.green, I.yellow][k % 3], { seg: 7, fine: true }) }
}

// ---------- small things ----------
export const mug = (S, x, y, z, k = 0) => { const p = [I.white, I.green, I.red, I.blue, I.yellow][k % 5]; S.lathe(x, y, z, [[.038, 0], [.042, .01], [.043, .1], [.037, .1], [.036, .03]], p, { seg: 10, fine: true }); S.lathe(x, y + .085, z, [[.037, 0], [0, .001]], I.soil, { seg: 10, fine: true }); S.pipe([[x + .042, y + .08, z], [x + .072, y + .07, z], [x + .072, y + .035, z], [x + .042, y + .025, z]], .006, p, { seg: 4, fine: true }) }
const GLAS = { ...I.white, r: 176, g: 206, b: 214, gloss: 240, glow: 20 }
export const glass = (S, x, y, z) => S.lathe(x, y, z, [[.028, 0], [.034, .11], [.031, .11], [.026, .012]], GLAS, { seg: 8, fine: true })
export const books = (S, x, y, z, n, k = 0) => { for (let i = 0, u = 0; i < n; i++) { const v = (i * 7 + k * 5) % 9, t = .025 + v * .004, h = .19 + (v % 4) * .025; S.box(x + u + t / 2, y, z, t * .94, h, .16 + (v % 3) * .015, [I.blue, I.white, I.red, I.green, I.dark, I.yellow, I.wood, I.navy, I.clay][v], near); u += t } }
export function flowers(S, x, y, z, k = 0) { S.lathe(x, y, z, [[.045, 0], [.065, .07], [.04, .16], [.05, .19]], [I.white, I.navy, I.clayware][k % 3], { seg: 10 }); for (let i = 0; i < 9; i++) { const a = i * 2.4, l = .1 + i % 3 * .035, h = .3 + (i % 4) * .04; S.bar(x, y + .15, z, x + Math.cos(a) * l, y + h, z + Math.sin(a) * l, .006, I.plant, near); S.lathe(x + Math.cos(a) * l, y + h - .015, z + Math.sin(a) * l, [[.008, 0], [.034, .025], [0, .04]], [I.yellow, I.white, I.red, I.orange][(i + k) % 4], { seg: 7, fine: true }) } }

// ---------- plants ----------
const PLANTS = [
  // (a fig tree, a palm, mother-in-law's tongues, and a big-leaved one)
  once(S => { S.lathe(0, 0, 0, [[.2, 0], [.27, .44], [.28, .48], [.25, .48], [.245, .42], [0, .42]], I.white, { seg: 18 }); S.lathe(0, .425, 0, [[.245, 0], [0, .02]], I.soil, { seg: 10 }); for (const [a, h] of [[0, 1.75], [2.2, 1.5], [4.2, 1.35]]) { const x = Math.cos(a), z = Math.sin(a); S.pipe([[x * .03, .4, z * .03], [x * .09, .9, z * .09], [x * .2, h, z * .2]], .016, I.walnut, { seg: 5 }); for (let k = 0; k < 24; k++) { const t = .42 + k / 24 * .62, q = k * 2.4 + a; S.leaf(x * .2 * t, .35 + (h - .3) * t, z * .2 * t, q, .5 - k % 3 * .3, .24 + k % 4 * .03, .085, k % 4 ? I.plant : I.plant3, { droop: .55, fine: k % 2 === 1 }) } } }),
  once(S => { S.rbox(0, 0, 0, .44, .46, .44, .05, I.dark, { n: 2 }); S.box(0, .455, 0, .36, .01, .36, I.soil); for (let k = 0; k < 9; k++) { const a = k * 2.4, l = .55 + k % 3 * .16, h = 1.3 + (k * 5 % 4) * .19, P = t => [Math.cos(a) * l * t * t, .45 + (h - .45) * (1.5 * t - .5 * t * t * t), Math.sin(a) * l * t * t]; let w = P(0); for (let i = 1; i <= 4; i++) { const n = P(i / 4); S.bar(...w, ...n, .012, I.plant2); w = n } for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const [x, y, z] = P(.45 + i * .078); S.leaf(x, y, z, a + s * (1.15 - i * .09), .28, .36 - i * .022, .04, I.plant2, { droop: .7, fine: i % 2 === 1 }) } } }),
  once(S => { S.lathe(0, 0, 0, [[.17, 0], [.21, .06], [.21, .32], [.23, .36], [.2, .36], [.19, .31], [0, .31]], I.clayware, { seg: 18 }); for (let k = 0; k < 17; k++) { const a = k * 2.4, r = .03 + k % 4 * .035; S.leaf(Math.cos(a) * r, .3, Math.sin(a) * r, a, 1.45 - k % 3 * .09, .6 + (k * 7 % 5) * .1, .075, k % 3 ? I.plant2 : I.plant3, { droop: -.02 }) } }),
  once(S => { S.lathe(0, 0, 0, [[.2, .12], [.26, .2], [.27, .46], [.24, .46], [0, .42]], I.brass, { seg: 18 }); for (let k = 0; k < 3; k++) { const a = k * TAU / 3; S.bar(Math.cos(a) * .22, 0, Math.sin(a) * .22, Math.cos(a) * .2, .3, Math.sin(a) * .2, .03, I.walnut) } for (let k = 0; k < 13; k++) { const a = k * 2.4, l = .2 + k % 4 * .09, h = .75 + (k * 5 % 6) * .13; S.pipe([[0, .42, 0], [Math.cos(a) * l * .5, h * .8, Math.sin(a) * l * .5], [Math.cos(a) * l, h, Math.sin(a) * l]], .009, I.plant, { seg: 4 }); S.leaf(Math.cos(a) * l, h, Math.sin(a) * l, a, .15, .4, .3, k % 3 ? I.plant2 : I.plant, { droop: .65 }) } }),
]
export function pot(S, x, y, z, kind = some(x, z, 4), k = 1) { S.stamp(PLANTS[kind](), x, y, z, some(z, x, 12) * .52, { k }); S.soft(x, y, z, .85 * k, .85 * k, { k: .5, r: .36 * k }); S.post(x, z, .3 * k, y, y + 1) }
const SPRIG = once(S => { S.lathe(0, 0, 0, [[.035, 0], [.05, .075], [.044, .075], [0, .065]], ANY, { seg: 10 }); for (let k = 0; k < 9; k++) S.leaf(0, .06, 0, k * 2.4, 1.2 - k % 3 * .35, .1 + k % 2 * .04, .035, I.plant, { droop: .6 }) })
export const sprig = (S, x, y, z, p = I.white) => S.stamp(SPRIG(), x, y, z, x * 9, { tint: p })

// ---------- desks ----------
const KINDS = ['sheet', 'mail', 'text', 'sheet', 'trend', 'cad', 'flow']
const TYPE = once(S => {
  S.rbox(0, .003, 0, .44, .018, .145, .006, I.dark, { n: 1, fine: true })
  for (const e of [-.18, .18]) S.box(e, 0, -.055, .035, .009, .022, I.black, near)
  S.rbox(0, .001, .092, .44, .012, .052, .005, I.black, { n: 1, fine: true })
  S.rbox(.31, 0, .01, .21, .003, .21, .001, I.black, { n: 1, fine: true })
  S.rbox(.3, .003, .02, .062, .03, .105, .014, I.grey, { n: 2, fine: true })
  S.rbox(.3, .026, -.005, .01, .012, .022, .003, I.black, { n: 1, fine: true })
  S.pipe([[.3, .01, -.035], [.3, .008, -.12], [.22, .008, -.21]], .003, I.black, { seg: 4, fine: true })
})
export const typing = (S, x, y, z, a) => { const c = Math.cos(a), s = Math.sin(a); S.stamp(TYPE(), x, y, z, a, { solid: false }); void c; void s; S.screen('keys', x, y + .0235, z, .42, .13, a, Math.PI / 2 - .001) }
// a screen on its foot, turned a
export function monitor(S, x, y, z, a, kind, { w = .57, h = .345 } = {}) {
  const s = Math.sin(a), c = Math.cos(a)
  S.rbox(x, y + .19, z, w, h, .026, .009, I.black, { n: 1, turn: a })
  S.rbox(x - s * .02, y + .22, z - c * .02, w * .62, h * .65, .026, .01, I.dark, { n: 1, turn: a, fine: true })
  S.screen(kind, x + s * .0145, y + .19 + h / 2, z + c * .0145, w - .022, h - .022, a)
  // (tiny green power LED at the bottom-right bezel corner)
  S.box(x + c * (w / 2 - .03) + s * .015, y + .197, z - s * (w / 2 - .03) + c * .015, .012, .006, .004, LED[1], near)
  S.rbox(x - s * .036, y + .3, z - c * .036, .1, .1, .024, .006, I.steel, { n: 1, turn: a, fine: true })
  S.bar(x - s * .045, y + .02, z - c * .045, x - s * .036, y + .34, z - c * .036, .05, I.steel, { h: .018, cap: true })
  S.rbox(x - s * .02, y, z - c * .02, .24, .014, .18, .005, I.steel, { n: 1, turn: a, fine: true })
  S.pipe([[x - s * .03, y + .26, z - c * .03], [x - s * .08, y + .14, z - c * .08], [x - s * .06, y + .01, z - c * .06]], .005, I.black, { seg: 4, fine: true })
}
export function desk(S, x, y, z, a, n = 0, { kind = null, w = 1.6, twin = true, seat = 'task' } = {}) {
  S.at(x, y, z, a, () => {
    const top = n % 3 ? I.white : I.birch
    S.rbox(0, .715, 0, w, .032, .8, .01, top, { n: 1 }); for (const e of [-1, 1]) { const u = e * (w / 2 - .09); S.rbox(u, 0, 0, .06, .03, .7, .01, I.grey, { n: 1 }); S.box(u, .03, -.04, .07, .67, .09, I.grey); S.bar(u, .69, -.33, u, .69, .33, .05, I.grey, { h: .03 }) } S.bar(-w / 2 + .1, .66, -.06, w / 2 - .1, .66, -.06, .05, I.grey, { h: .07 }); S.box(0, .54, -.26, w * .6, .08, .14, I.dark, near)
    // (power strip under the rear cable tray)
    S.rbox(0, .55, -.25, .36, .035, .065, .006, I.white, { n: 1, fine: true }); S.box(.14, .586, -.25, .022, .008, .02, LED[0], near)
    // (its drawers, with a key lock on the top one)
    S.rbox(w / 2 - .36, .05, -.04, .4, .54, .56, .015, I.white, { n: 1 }); for (let k = 0; k < 3; k++) { S.box(w / 2 - .36, .07 + k * .172, .243, .38, .163, .01, I.white); S.box(w / 2 - .36, .2 + k * .172, .252, .13, .014, .014, I.dark, near) }
    S.lathe(w / 2 - .2, .53, .25, [[.011, 0], [.011, .008], [0, .008]], I.chrome, { axis: 'z', seg: 8, fine: true })
    // (a workstation PC tower under the left side)
    if (n % 2 === 0) {
      const px = -w / 2 + .24
      S.rbox(px, .02, -.12, .19, .43, .44, .012, I.black, { n: 1, fine: true })
      S.box(px, .08, .103, .15, .18, .006, I.dark, near)
      S.box(px, .36, .103, .14, .022, .006, I.grey, near)
      S.lathe(px + .06, .41, .104, [[.009, 0], [0, .006]], LED[3], { axis: 'z', seg: 6, fine: true })
    }
    if (twin) { monitor(S, -.3, .747, -.19, .13, kind ?? KINDS[n % KINDS.length]); monitor(S, .3, .747, -.19, -.13, kind ?? KINDS[(n + 2) % KINDS.length]) } else monitor(S, 0, .747, -.2, 0, kind ?? KINDS[n % KINDS.length])
    if (n % 3 === 1) S.box(twin ? .56 : .26, 1.15, -.16, .065, .065, .004, I.yellow, near)
    typing(S, -.06, .747, .13, 0)
    if (n % 2) mug(S, .58, .747, -.02, n); if (n % 3 !== 2) { S.rbox(-.6, .747, .1, .22, .012 + n % 4 * .01, .3, .003, I.paper, { n: 1, turn: .1 + n % 5 * .06, fine: true }); S.screen('page' + n % 3, -.6, .7605 + n % 4 * .01, .1, .2, .28, .1 + n % 5 * .06, Math.PI / 2 - .001) }
    if (n % 4 === 1) lampOn(S, -w / 2 + .14, .747, -.24, .6); if (n % 4 === 3) sprig(S, w / 2 - .13, .747, -.26, [I.white, I.clayware, I.yellow][n % 3]); if (n % 5 === 2) { tip(S, .66, .747, -.12, .13, .17, .012, .004, I.walnut, .2); S.screen('photo' + n % 2, .66, .835, -.1285, .105, .14, 0, .2) } if (n % 5 === 4) books(S, -w / 2 + .1, .747, -.3, 6, n)
    if (n % 3 === 0) phone(S, .56, .747, .16, -.2, I.dark); if (n % 6 === 5) { S.lathe(-w / 2 + .12, .747, .24, [[.035, 0], [.04, .1], [.035, .1], [0, .01]], I.dark, { seg: 8, fine: true }); for (let k = 0; k < 4; k++) S.bar(-w / 2 + .12, .76, .24, -w / 2 + .1 + k * .014, .92, .225 + k % 2 * .03, .008, [I.yellow, I.blue, I.red, I.green][k], near) }
    S.lathe(-w / 2 + .22, 0, -.05, [[.11, 0], [.13, .3], [.12, .3], [.1, .02], [0, .02]], I.dark, { seg: 12, fine: true })
    S.soft(0, 0, 0, w + .1, .95, { k: .45, r: .3 }); S.wall(0, 0, w, .8, 0, .75); chair(S, (n % 5 - 2) * .06, 0, .74, Math.PI + (n % 7 - 3) * .16, seat, seat === 'task' ? CLOTH[(n * 3 + (n >> 3)) % 3] : null)
  })
}
// the screen of cloth between two desks, with somebody's notes on it
export function divider(S, x, y, z, w, p, n = 0) { S.rbox(x, y + .76, z, w, .46, .045, .018, p, { n: 1 }); if (n % 2) for (let k = 0; k < 3; k++) S.box(x - .5 + k * .17 + n % 3 * .1, y + .95 + k % 2 * .07, z + (n % 4 > 1 ? .025 : -.025), .1, .11, .004, [I.yellow, I.paper, I.orange][k], near) }
export function lampOn(S, x, y, z, h = .5) {
  S.lathe(x, y, z, [[.08, 0], [.08, .018], [.05, .026], [.018, .035]], I.dark, { seg: 14 })
  S.box(x + .035, y + .018, z + .035, .018, .01, .012, I.red, near)
  for (const e of [-.01, .01]) S.bar(x + e, y + .03, z, x - .06 + e, y + h * .6, z - .02, .009, I.dark, near)
  S.lathe(x - .06, y + h * .6, z - .02, [[.016, -.016], [.016, .016]], I.brass, { axis: 'x', seg: 8, fine: true })
  S.bar(x - .06, y + h * .6, z - .02, x + .12, y + h * .85, z + .1, .012, I.dark)
  S.lathe(x + .12, y + h * .85, z + .1, [[.015, -.014], [.015, .014]], I.brass, { axis: 'x', seg: 8, fine: true })
  S.lathe(x + .13, y + h * .75, z + .11, [[.072, 0], [.076, .008], [.035, .085], [.032, .115], [0, .12]], I.dark, { seg: 14 })
  S.lathe(x + .13, y + h * .84, z + .11, [[.037, 0], [.037, .02]], I.brass, { seg: 10, fine: true })
  S.lathe(x + .13, y + h * .753, z + .11, [[.064, 0], [0, .012]], I.glim, { seg: 10 })
  S.soft(x + .13, y + .002, z + .13, .5, .5, { light: .5, k: 0, r: .24 })
}

// ---------- lamps ----------
export function hang(S, x, y, z, { p = I.dark, r = .26, drop = 1.2, pool = 0 } = {}) { S.bar(x, y + drop, z, x, y + .05, z, .012, I.black, near); S.lathe(x, y - .2, z, [[r, 0], [r * .92, .08], [r * .45, .2], [.03, .26], [0, .27]], p, { seg: 18 }); S.lathe(x, y - .195, z, [[r * .95, .005], [r * .86, .075], [r * .4, .17], [0, .18]].map(([a, h]) => [a, h]).reverse(), I.glim, { seg: 18 }); S.lathe(x, y - .15, z, [[0, 0], [.05, .035], [.02, .1]], I.lamp, { seg: 8 }); if (pool) S.soft(x, pool, z, r * 7, r * 7, { light: .4, k: 0, r: r * 3.4 }) }
export function floorLamp(S, x, y, z) { S.lathe(x, y, z, [[.15, 0], [.15, .02], [.012, .035], [.012, 1.42]], I.brass, { seg: 14 }); S.lathe(x, y + 1.32, z, [[.2, 0], [.14, .3]], I.glim, { seg: 16 }); S.lathe(x, y + 1.32, z, [[.13, .29], [.19, .01]], I.lamp, { seg: 16 }); S.soft(x, y, z, 2.4, 2.4, { light: .4, k: 0, r: 1.15 }); S.post(x, z, .12, y, y + 1.6) }
// a lamp of light sheets in the ceiling's grid at (x, y, z), its frame round it
export function panelLamp(S, x, y, z, w = 1.2, d = .6) { S.box(x, y - .018, z, w, .02, d, I.white); S.box(x, y - .022, z, w - .06, .01, d - .06, I.lamp) }
export function ring(S, x, y, z, r, p = I.glim) { S.ring(x, y, z, r, .05, p, { seg: 28 }); S.ring(x, y + .035, z, r, .056, I.black, { seg: 28 }); for (let k = 0; k < 3; k++) { const a = k * TAU / 3; S.bar(x + Math.cos(a) * r, y + .04, z + Math.sin(a) * r, x, y + 1.3, z, .008, I.black, near) } }

// ---------- on the walls and in the ceiling ----------
// a picture or a screen of a kind in its frame
export function board(S, kind, x, y, z, a, w, h, frame = I.dark) { S.screen(kind, x, y, z, w, h, a); const s = Math.sin(a), c = Math.cos(a); S.rbox(x - s * .022, y - h / 2 - .035, z - c * .022, w + .07, h + .07, .036, .012, frame, { n: 1, turn: a }) }
export function clock(S, x, y, z, a) { S.at(x, y, z, 0, () => { const s = Math.sin(a), c = Math.cos(a); S.rbox(-s * .02, -.19, -c * .02, .38, .38, .035, .05, I.dark, { n: 2, turn: a }); S.screen('clock', 0, 0, 0, .32, .32, a) }) }
// what something w wide hangs by, in the open or before a window: two rods from its top at (x, y, z) up to the ceiling
export function rods(S, x, y, z, a, w, ceiling) { const c = Math.cos(a) * w * .42, s = -Math.sin(a) * w * .42; for (const e of [-1, 1]) S.bar(x + c * e, y, z + s * e, x + c * e, ceiling, z + s * e, .016, I.dark) }
export function exit(S, x, y, z, a, double = false) { S.screen('exit', x, y, z, .56, .28, a); S.rbox(x - Math.sin(a) * .025, y - .155, z - Math.cos(a) * .025, .6, .31, .045, .012, I.white, { n: 1, turn: a }); if (double) S.screen('exit', x - Math.sin(a) * .05, y, z - Math.cos(a) * .05, .56, .28, a + Math.PI) }
// (back: how far behind it the wall is, or the window its evacuation plan is taped to; under 0: on the +z side)
export function extinguisher(S, x, y, z, back = 0) {
  const f = back < 0 ? -1 : 1
  S.lathe(x, y + .09, z, [[.084, 0], [.086, .04], [.079, .045]], I.black, { seg: 14, fine: true })
  S.lathe(x, y + .1, z, [[0, 0], [.075, .01], [.08, .04], [.08, .42], [.05, .5], [.025, .52], [.025, .56], [0, .57]], I.red, { seg: 16 })
  S.lathe(x, y + .24, z, [[.0815, 0], [.0815, .16]], I.paper, { seg: 16, fine: true })
  S.lathe(x, y + .38, z, [[.082, 0], [.082, .03]], I.yellow, { seg: 16, fine: true })
  // (wall mounting bracket and retaining strap)
  S.box(x, y + .22, z - f * .09, .08, .36, .015, I.dark, near)
  S.lathe(x, y + .34, z, [[.083, 0], [.083, .022]], I.steel, { seg: 14, fine: true })
  // (brass valve block, squeeze handles, yellow pull-pin ring, and pressure gauge)
  S.lathe(x, y + .61, z, [[.024, 0], [.026, .055], [.018, .06], [0, .06]], I.brass, { seg: 10, fine: true })
  S.bar(x - .02, y + .655, z, x + .095, y + .705, z, .018, I.black, { h: .012, fine: true })
  S.bar(x - .015, y + .635, z, x + .085, y + .645, z, .016, I.dark, { h: .01, fine: true })
  S.ring(x - .038, y + .655, z + f * .015, .018, .005, I.yellow, { seg: 8, fine: true })
  S.lathe(x, y + .645, z + f * .032, [[.018, -.006], [.018, .006], [0, .006]], I.brass, { axis: 'z', seg: 10, fine: true })
  S.lathe(x, y + .645, z + f * .039, [[.013, 0], [0, .001]], I.green, { axis: 'z', seg: 8, fine: true })
  // (hose with flared horn nozzle clipped to the side)
  S.pipe([[x + .03, y + .64, z], [x + .12, y + .6, z], [x + .115, y + .34, z]], .011, I.black, { fine: true })
  S.lathe(x + .115, y + .22, z, [[.03, 0], [.022, .05], [.012, .12]], I.black, { seg: 10, fine: true })
  S.screen('evac', x, y + 1.62, z - back, .3, .4, back < 0 ? Math.PI : 0)
}
export function hose(S, x, y, z, a) {
  S.at(x, y, z, 0, () => {
    const s = Math.sin(a), c = Math.cos(a), ax = Math.abs(s) > .5 ? 'x' : 'z', tx = c, tz = -s
    const P = (u, h, d) => [u * tx + d * s, h, u * tz + d * c]
    S.rbox(s * .1, 0, c * .1, .76, .82, .2, .02, I.red, { n: 1, turn: a })
    // (recessed dark interior and frame surround with viewing glass)
    S.rbox(...P(0, .06, .195), .62, .68, .016, .008, I.dark, { n: 1, turn: a })
    S.glass(P(-.27, .12, .212), P(.27, .12, .212), P(.27, .68, .212), P(-.27, .68, .212))
    // (3D coiled red hose drum on steel backing disc, brass centre hub & shutoff valve, clipped brass nozzle)
    S.lathe(...P(-.04, .4, .185), [[.25, -.008], [.25, .008], [0, .01]], I.white, { axis: ax, seg: 20 })
    for (const r of [.22, .18, .14, .1]) S.lathe(...P(-.04, .4, .192), [[r - .018, -.01], [r, -.016], [r + .018, 0], [r, .016], [r - .018, .01]], I.red, { axis: ax, seg: 20, fine: true })
    S.lathe(...P(-.04, .4, .202), [[.055, -.01], [.055, .015], [.03, .022], [0, .022]], I.brass, { axis: ax, seg: 12, fine: true })
    S.lathe(...P(.23, .22, .195), [[.018, 0], [.024, .04], [.014, .14], [.02, .18], [0, .18]], I.brass, { seg: 10, fine: true })
    S.lathe(...P(.23, .56, .198), [[.045, -.008], [.052, 0], [.045, .008], [.036, 0]], I.red, { axis: ax, seg: 12, fine: true })
    // (chrome door latch and hinges)
    S.rbox(...P(.33, .34, .208), .035, .14, .022, .006, I.chrome, { n: 1, turn: a, fine: true })
    for (const h of [.16, .64]) S.lathe(...P(-.36, h, .206), [[.01, 0], [.01, .05]], I.chrome, { seg: 6, fine: true })
  })
}
export function radiator(S, x, y, z, a, w = 1.4) {
  S.at(x, y, z, a, () => {
    S.rbox(0, .12, 0, w, .5, .07, .015, I.white, { n: 1 })
    S.box(0, .618, 0, w - .04, .012, .055, I.grey, near)
    for (const e of [-1, 1]) S.box(e * (w / 2 - .16), .2, -.045, .035, .34, .04, I.steel, near)
    for (let u = -w / 2 + .06; u < w / 2; u += .075) S.box(u, .15, .036, .035, .44, .012, I.white, near)
    // (thermostatic valve head on the right inlet, return pipe on the left)
    S.lathe(w / 2 + .06, .5, 0, [[.024, -.06], [.026, -.02], [.032, -.01], [.032, .055], [.026, .06], [0, .06]], I.white, { axis: 'x', seg: 10, fine: true })
    S.lathe(w / 2 + .06, .5, 0, [[.0335, .005], [.0335, .018]], I.red, { axis: 'x', seg: 10, fine: true })
    S.bar(w / 2 + .02, 0, 0, w / 2 + .02, .5, 0, .02, I.chrome, near)
    S.bar(-w / 2 - .02, 0, 0, -w / 2 - .02, .18, 0, .018, I.chrome, near)
    S.lathe(-w / 2 - .02, .18, 0, [[.022, -.02], [.022, .02]], I.brass, { axis: 'x', seg: 8, fine: true })
  })
}
export function vent(S, x, y, z) { S.box(x, y - .02, z, .58, .02, .58, I.white); for (let k = 0; k < 3; k++) S.box(x, y - .024 - k * .002, z, .46 - k * .14, .006, .46 - k * .14, k % 2 ? I.white : I.grey) }
export function sensor(S, x, y, z) { S.lathe(x, y, z, [[0, -.05], [.045, -.045], [.055, -.015], [.055, 0]], I.white, { seg: 10, fine: true }) }
// a rug: its field in a border
export function rug(S, x, y, z, w, d, p = I.carpet3, q = I.sand) { S.rbox(x, y, z, w, .012, d, .005, { ...q, tex: 90 }, { n: 1 }); S.box(x, y + .008, z, w - .24, .006, d - .24, { ...p, tex: 90 }); S.box(x, y + .0142, z, w - .5, .001, d - .5, { ...q, tex: 90 }); S.box(x, y + .0152, z, w - .54, .001, d - .54, { ...p, tex: 90 }) }
// boards along the foot of a wall from (x0, z0) to (x1, z1), and the dark there
export function skirt(S, x0, z0, x1, z1, y, side, p = I.white, h = .09) { S.bar(x0, y + h / 2, z0, x1, y + h / 2, z1, .02, p, { h }); const l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / l * side, nz = (x1 - x0) / l * side; S.soft((x0 + x1) / 2 + nx * .22, y, (z0 + z1) / 2 + nz * .22, Math.abs(x1 - x0) + (nx ? .5 : .2), Math.abs(z1 - z0) + (nz ? .5 : .2), { k: .3, r: .24 }) }
// a door leaf standing open or shut in its frame at (x, z), w wide, along the wall's angle a
export function doorway(S, x, y, z, a, { w = .95, open = 0, p = I.birch, window = false, frame = I.white, thick = .14 } = {}) {
  S.at(x, y, z, 0, () => {
    const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [u * c + v * s, v * c - u * s], bar = (u0, y0, u1, y1) => { const [ax, az] = at(u0, 0), [bx, bz] = at(u1, 0); S.bar(ax, y0, az, bx, y1, bz, thick, frame, { h: .07 }) }
    for (const e of [-1, 1]) { const [px, pz] = at(e * (w / 2 + .035), 0); S.rbox(px, 0, pz, .07, 2.12, thick, .01, frame, { n: 1, turn: a }) } bar(-w / 2 - .07, 2.12, w / 2 + .07, 2.12)
    const o = a + open, [hx, hz] = at(-w / 2, 0), mx = hx + Math.cos(o) * w / 2, mz = hz - Math.sin(o) * w / 2; S.rbox(mx, .01, mz, w - .01, 2.07, .045, .006, p, { n: 1, turn: o }); const kx = hx + Math.cos(o) * (w - .08), kz = hz - Math.sin(o) * (w - .08), nx = Math.sin(o) * .05, nz = Math.cos(o) * .05
    for (const e of [-1, 1]) { S.bar(kx + nx * e, 1.03, kz + nz * e, kx + nx * e - Math.cos(o) * .12, 1.03, kz + nz * e + Math.sin(o) * .12, .02, I.chrome, near); S.bar(kx, 1.03, kz, kx + nx * e, 1.03, kz + nz * e, .02, I.chrome, near) } if (window) for (const e of [-1, 1]) S.rbox(mx + nx * .48 * e, 1.25, mz + nz * .48 * e, w * .5, .55, .004, .001, I.black, { n: 1, turn: o })
    if (!open) S.line(...at(-w / 2, 0), ...at(w / 2, 0), 0, 2.1, .06)
  })
}

// ---------- shelves and machines ----------
export function shelf(S, x, y, z, a, w = 2, h = 2, rnd = Math.random, bottles = false, p = I.white) {
  S.at(x, y, z, a, () => {
    for (const e of [-1, 1]) S.box(e * w / 2, 0, 0, .03, h, .36, p); const n = Math.round(h / .4), step = h / n; S.box(0, h, 0, w + .03, .03, .37, p)
    for (let k = 0; k < n; k++) {
      const y0 = k * step + .04; S.box(0, y0, 0, w, .025, .35, p)
      for (let u = -w / 2 + .05; u < w / 2 - .12;) {
        const v = rnd(), q = [I.white, I.navy, I.green, I.red, I.dark, I.yellow, I.clay, I.low][rnd() * 8 | 0]
        if (bottles) { if (v < .85) S.lathe(u + .05, y0 + .025, rnd.range(-.05, .08), v < .4 ? [[.05, 0], [.05, .15], [.02, .2], [.02, .23], [.026, .235], [.026, .26], [0, .26]] : [[.04, 0], [.045, .02], [.045, .12], [.048, .125], [.048, .16], [0, .16]], q, { seg: 8, fine: true }); u += .125; continue }
        if (v < .5) { const m = 2 + (v * 11 | 0); for (let i = 0; i < m && u < w / 2 - .1; i++) { S.box(u + .037, y0 + .025, .01, .068, .31 < step - .03 ? .31 : step - .06, .28, q, near); S.box(u + .037, y0 + .16, .151, .04, .09, .003, I.paper, near); u += .073 } } else if (v < .8) { const m = 3 + (v * 9 | 0); for (let i = 0; i < m && u < w / 2 - .08; i++) { const t = rnd.range(.022, .05), hh = Math.min(step - .06, rnd.range(.2, .3)); S.box(u + t / 2, y0 + .025, .03, t * .95, hh, rnd.range(.18, .24), [I.navy, I.clay, I.white, I.green, I.dark, I.yellow, I.sage, I.red][rnd() * 8 | 0], near); u += t } } else if (v < .9 && u < w / 2 - .4) { S.rbox(u + .17, y0 + .025, .02, .32, .22, .28, .01, [I.wood, I.low, I.dark][v * 90 % 3 | 0], { n: 1 }); u += .36 } else if (v < .96) { sprig(S, u + .08, y0 + .025, .04); u += .2 } else u += .22
      }
    }
    S.box(0, 0, -.17, w, h, .02, p); S.soft(0, 0, .06, w + .2, .7, { k: .45, r: .25 }); S.wall(0, 0, w, .4, 0, h)
  })
}
export function cabinet(S, x, y, z, a, { w = .8, h = 1.1, n = 3, p = I.white } = {}) { S.at(x, y, z, a, () => { S.rbox(0, .03, 0, w, h - .03, .45, .012, p, { n: 1 }); for (let k = 0; k < n; k++) { const t = (h - .1) / n; S.box(0, .06 + k * t, .226, w - .05, t - .015, .012, p); S.box(0, .06 + k * t + t * .72, .238, .16, .016, .02, I.dark, near); S.box(0, .06 + k * t + t * .5, .2335, .09, .05, .004, I.paper, near) } S.soft(0, 0, .03, w + .2, .7, { k: .45, r: .22 }); S.wall(0, 0, w, .45, 0, h) }) }
export function lockers(S, x, y, z, a, n, p = I.blue, q = I.low) { S.at(x, y, z, a, () => { const w = n * .4; S.box(0, 0, 0, w, .1, .46, I.dark); S.rbox(0, .1, 0, w, 1.84, .5, .01, p, { n: 1 }); for (let k = 0; k < n; k++) { const u = -w / 2 + (k + .5) * .4; S.rbox(u, .13, .252, .378, 1.78, .02, .006, k % 3 === 1 ? q : p, { n: 1 }); for (let i = 0; i < 4; i++) S.box(u, 1.62 + i * .045, .263, .2, .012, .003, I.black, near); S.box(u + .13, 1.05, .27, .02, .12, .02, I.chrome, near); S.box(u, 1.46, .264, .1, .06, .003, I.paper, near) } S.soft(0, 0, .05, w + .2, .8, { k: .5, r: .25 }); S.wall(0, 0, w, .5, 0, 1.95) }) }
export function coffee(S, x, y, z, a) {
  S.at(x, y, z, a, () => {
    S.rbox(0, 0, 0, .42, .62, .46, .03, I.black, { n: 2 })
    S.rbox(0, .06, .165, .28, .25, .14, .012, I.dark, { n: 1, fine: true })
    S.screen('coffee', 0, .47, .2325, .36, .22, 0)
    // (drip tray with stainless grille bars, twin chrome brew spouts, and power LED)
    S.rbox(0, .035, .17, .31, .035, .2, .008, I.steel, { n: 1 })
    for (let i = -3; i <= 3; i++) S.box(i * .038, .072, .185, .012, .005, .14, I.dark, near)
    S.rbox(0, .29, .21, .12, .055, .09, .01, I.chrome, { n: 1 })
    for (const e of [-.026, .026]) S.lathe(e, .255, .23, [[.007, 0], [.009, .04]], I.chrome, { seg: 8, fine: true })
    S.lathe(.17, .34, .232, [[.009, 0], [0, .006]], LED[1], { axis: 'z', seg: 6, fine: true })
    // (side articulated steam wand & rotary knob)
    S.lathe(.215, .44, .11, [[.024, 0], [.024, .024], [.018, .028], [0, .028]], I.dark, { axis: 'x', seg: 10, fine: true })
    S.pipe([[.17, .31, .18], [.23, .29, .2], [.24, .14, .22]], .007, I.chrome, { seg: 5, fine: true })
    S.lathe(.234, .22, .208, [[.013, 0], [.013, .045]], I.black, { seg: 8, fine: true })
    // (top chrome cup-warmer rails, stacked espresso cups, and bean hopper with beans & lid)
    for (const e of [-.18, .18]) S.bar(e, .645, -.19, e, .645, .18, .008, I.chrome, near)
    S.bar(-.18, .645, -.19, .18, .645, -.19, .008, I.chrome, near)
    for (const u of [-.13, .13]) for (const h of [0, .055]) S.lathe(u, .62 + h, .1, [[.028, 0], [.026, .052], [0, .054]], I.white, { seg: 10, fine: true })
    mug(S, 0, .072, .2, 1)
    S.lathe(0, .62, -.05, [[.13, 0], [.16, .16], [.16, .17], [0, .18]], GLAS, { seg: 14 })
    S.lathe(0, .63, -.05, [[.12, 0], [.135, .07], [.09, .11], [0, .115]], I.soil, { seg: 12, fine: true })
    S.lathe(0, .795, -.05, [[.164, 0], [.164, .016], [.025, .02], [.025, .038], [0, .04]], I.black, { seg: 14, fine: true })
  })
}
export function vending(S, x, y, z, a, k = 0) {
  S.at(x, y, z, a, () => {
    // (leveling feet, main body, top overhang visor, and side vents)
    for (const e of [-.38, .38]) for (const q of [-.3, .3]) S.lathe(e, 0, q, [[.026, 0], [.026, .045]], I.black, { seg: 8, fine: true })
    S.rbox(0, .04, 0, .95, 1.86, .8, .03, k ? I.navy : I.red, { n: 1 })
    S.rbox(0, 1.84, .05, .97, .07, .86, .02, I.dark, { n: 1, fine: true })
    S.box(0, 1.835, .43, .86, .012, .04, I.lamp, near)
    S.screen('vending' + k, 0, 1, .403, .87, 1.72, 0)
    // (3D metal frame around the product window, payment keypad/card console, and bottom pickup flap)
    for (const u of [-.41, .23]) S.bar(u, .42, .412, u, 1.66, .412, .022, I.chrome, near)
    for (const h of [.42, 1.66]) S.bar(-.41, h, .412, .23, h, .412, .022, I.chrome, near)
    S.rbox(.33, .92, .41, .14, .44, .028, .008, I.dark, { n: 1, fine: true })
    S.box(.33, 1.24, .426, .085, .055, .01, I.black, near)
    S.lathe(.36, 1.285, .428, [[.007, 0], [0, .005]], LED[1], { axis: 'z', seg: 6, fine: true })
    S.box(.33, 1.02, .425, .09, .12, .01, I.steel, near)
    S.box(.33, .84, .422, .05, .055, .016, I.black, near)
    S.rbox(-.09, .18, .41, .56, .2, .03, .01, I.dark, { n: 1, fine: true })
    S.rbox(-.09, .21, .424, .5, .14, .014, .006, I.steel, { n: 1, fine: true })
    S.bar(-.25, .28, .436, .07, .28, .436, .012, I.chrome, near)
    for (const e of [-1, 1]) for (let i = 0; i < 6; i++) S.box(e * .477, .2 + i * .045, -.2, .008, .014, .26, I.black, near)
    S.soft(0, 0, .3, 1.3, 1.6, { light: .3, k: 0, r: .6 }); S.wall(0, 0, .95, .8, 0, 1.9)
  })
}
export function copier(S, x, y, z, a) {
  S.at(x, y, z, a, () => {
    for (const e of [-.27, .27]) for (const q of [-.24, .24]) S.lathe(e, .022, q, [[0, -.014], [.024, -.014], [.024, .014], [0, .014]], I.black, { axis: 'x', seg: 8, fine: true })
    S.rbox(0, .03, 0, .7, .78, .66, .03, I.white, { n: 1 }); S.rbox(0, .81, 0, .72, .05, .66, .015, I.dark, { n: 1 }); S.rbox(0, .86, -.03, .66, .13, .56, .03, I.white, { n: 1 })
    // (ADF automatic document feeder cover, paper guides, and rear chrome hinges)
    S.rbox(-.06, .98, -.03, .48, .045, .44, .015, I.grey, { n: 1, fine: true })
    S.rbox(-.24, .99, -.03, .16, .065, .42, .016, I.dark, { n: 1, fine: true })
    S.box(.04, 1.028, -.03, .22, .008, .28, I.paper, near)
    for (const u of [-.22, .22]) S.box(u, .86, -.315, .06, .08, .03, I.dark, near)
    for (let k = 0; k < 3; k++) {
      S.box(0, .08 + k * .2, .331, .62, .185, .012, I.white)
      S.box(0, .2 + k * .2, .34, .2, .02, .01, I.dark, near)
      S.box(.23, .17 + k * .2, .34, .065, .04, .004, I.paper, near)
      S.box(.23, .17 + k * .2, .343, .04, .014, .003, I.navy, near)
    }
    // (output finisher tray with printed stack, and control panel with green Start / red Stop buttons)
    S.rbox(-.45, .62, 0, .28, .025, .4, .008, I.grey, { n: 1, lean: .25 }); S.box(-.44, .665, 0, .2, .022, .29, I.paper)
    S.rbox(.2, .87, .32, .32, .025, .17, .006, I.black, { n: 1 }); S.screen('text', .16, .898, .32, .2, .12, 0, 1.45)
    S.lathe(.31, .896, .345, [[.016, 0], [.016, .01], [0, .01]], LED[1], { seg: 8, fine: true })
    S.lathe(.31, .896, .3, [[.012, 0], [.012, .008], [0, .008]], I.red, { seg: 8, fine: true })
    S.soft(0, 0, 0, .95, .95, { k: .5, r: .26 }); S.wall(0, 0, .72, .66, 0, .99)
  })
}
export function cooler(S, x, y, z, a) {
  S.at(x, y, z, a, () => {
    S.rbox(0, 0, 0, .34, 1, .34, .03, I.white, { n: 2 })
    // (recessed tap alcove, protruding stainless drip tray with grille, spigots & push levers, status LEDs)
    S.box(0, .62, .165, .24, .21, .02, I.dark)
    S.rbox(0, .59, .185, .26, .032, .085, .008, I.grey, { n: 1, fine: true })
    S.box(0, .623, .19, .22, .005, .06, I.black, near)
    for (const e of [-1, 1]) {
      S.rbox(e * .055, .765, .185, .032, .038, .052, .008, e < 0 ? I.blue : I.red, { n: 1, fine: true })
      S.lathe(e * .055, .732, .196, [[.008, 0], [.01, .035]], I.white, { seg: 8, fine: true })
      S.box(e * .055, .705, .178, .028, .048, .006, e < 0 ? I.blue : I.red, near)
    }
    for (const [u, l] of [[-.07, LED[1]], [0, LED[3]], [.07, LED[0]]]) S.lathe(u, .87, .172, [[.008, 0], [0, .005]], l, { axis: 'z', seg: 6, fine: true })
    for (let i = 0; i < 5; i++) S.box(0, .12 + i * .036, .171, .22, .01, .005, I.grey, near)
    // (side-mounted cup dispenser tube filled with nested white paper cups)
    S.bar(.165, .64, .02, .215, .64, .02, .02, I.steel, near)
    S.lathe(.215, .58, .02, [[.042, 0], [.042, .42], [.038, .42], [.038, .02]], GLAS, { seg: 14, fine: true })
    S.lathe(.215, .59, .02, [[.034, 0], [.035, .3], [0, .3]], I.paper, { seg: 12, fine: true })
    S.lathe(.215, .565, .02, [[.044, 0], [.044, .025], [.03, .025]], I.dark, { seg: 12, fine: true })
    S.lathe(.215, 1.002, .02, [[.045, 0], [.045, .018], [0, .02]], I.dark, { seg: 12, fine: true })
    // (collar ring & ribbed 19L water bottle)
    S.lathe(0, .995, 0, [[.115, 0], [.115, .032], [.07, .036]], I.grey, { seg: 16, fine: true })
    S.lathe(0, 1, 0, [[.05, 0], [.06, .04], [.135, .1], [.14, .2], [.13, .22], [.14, .24], [.14, .32], [.132, .335], [.14, .35], [.14, .41], [.1, .45], [0, .46]], { ...GLAS, r: 120, g: 178, b: 214 }, { seg: 18 })
    S.soft(0, 0, 0, .6, .6, { k: .45, r: .22 }); S.post(0, 0, .2, 0, 1.4)
  })
}
// a sculpted desk telephone (p: I.black or I.red for the hotline)
export function phone(S, x, y, z, a, p = I.black) {
  const c = Math.cos(a), s = Math.sin(a)
  const at = (u, h, v) => [x + u * c + v * s, y + h, z - u * s + v * c]
  S.rbox(...at(0, 0, 0), .21, .055, .22, .014, p, { n: 1, turn: a, fine: true })
  S.rbox(...at(0, .045, -.035), .19, .04, .12, .012, p, { n: 1, turn: a, fine: true })
  // (keypad buttons and handset cradle forks)
  for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) S.box(...at(-.04 + k * .026, .056, .018 + r * .022), .015, .008, .013, I.paper, near)
  S.lathe(...at(.065, .062, .02), [[.007, 0], [0, .006]], LED[p === I.red ? 0 : 1], { seg: 6, fine: true })
  for (const u of [-.055, .055]) S.box(...at(u, .082, -.048), .016, .024, .036, I.dark, near)
  // (handset with grip bar and angled ear/mouth cups + coiled cord)
  S.rbox(...at(0, .098, -.048), .195, .024, .032, .01, p, { n: 1, turn: a, fine: true })
  for (const u of [-.085, .085]) S.lathe(...at(u, .078, -.048), [[.024, 0], [.028, .018], [.022, .042], [0, .045]], p, { seg: 10, fine: true })
  S.pipe([at(-.095, .088, -.048), at(-.135, .05, -.01), at(-.125, .02, .04), at(-.095, .024, .03)], .007, p, { seg: 4, fine: true })
}
export function bins(S, x, y, z, a, n = 3) { S.at(x, y, z, a, () => { for (let k = 0; k < n; k++) { const u = (k - (n - 1) / 2) * .4; S.rbox(u, 0, 0, .37, .82, .37, .03, I.grey, { n: 1 }); S.rbox(u, .8, 0, .38, .05, .38, .02, [I.green, I.blue, I.yellow, I.dark][k % 4], { n: 1 }); S.lathe(u, .851, 0, [[.09, 0], [0, .001]], I.black, { seg: 12, fine: true }) } S.soft(0, 0, 0, n * .4 + .2, .6, { k: .45, r: .2 }); S.wall(0, 0, n * .4, .38, 0, .9) }) }
export function coats(S, x, y, z, a, w, rnd) { S.at(x, y, z, a, () => { S.rbox(0, 1.68, -.03, w, .1, .03, .01, I.birch, { n: 1 }); S.rbox(0, 1.86, .1, w, .025, .3, .008, I.birch, { n: 1 }); for (let u = -w / 2 + .14, k = 0; u < w / 2 - .05; u += .24, k++) { S.pipe([[u, 1.73, -.01], [u, 1.71, .07], [u, 1.75, .09]], .009, I.chrome, { fine: true }); if (rnd() < .68) { const p = [I.navy, I.yellow, I.dark, I.clay, I.forest][rnd() * 5 | 0], c = { ...p, tex: 90 }, h = rnd.range(.7, 1); S.rbox(u, 1.7 - h, .07, .34, h, .13, .055, c, { n: 1, puff: .02 }); for (const e of [-1, 1]) S.bar(u + e * .13, 1.62, .07, u + e * .19, 1.62 - h * .68, .1, .09, c) } if (rnd() < .6) S.lathe(u, 1.887, .1, [[.14, 0], [.135, .03], [.11, .1], [.05, .145], [0, .15]], [I.white, I.yellow, I.red, I.blue][rnd() * 4 | 0], { seg: 14 }) } }) }
// glass round a thing on show: a case w by d, from y0 to y1
export function vitrine(S, x, z, w, d, y0, y1) { const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * w / 2, z + b * d / 2]); for (let k = 0; k < 4; k++) { const a = c[k], b = c[(k + 1) % 4]; S.glass([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]); S.bar(a[0], y0, a[1], a[0], y1, a[1], .02, I.chrome) ; S.bar(a[0], y1, a[1], b[0], y1, b[1], .02, I.chrome) } }
// a tank of fish: somebody feeds them, nobody knows who
export function aquarium(S, x, y, z, a, w = 2) { S.at(x, y, z, a, () => { S.rbox(0, 0, 0, w, .7, .6, .02, I.walnut, { n: 1 }); S.box(0, .7, 0, w - .02, .06, .56, I.sand); S.screen('aquarium', 0, 1.05, -.25, w - .06, .62, 0); S.glass([-w / 2, .7, .28], [w / 2, .7, .28], [w / 2, 1.38, .28], [-w / 2, 1.38, .28]); S.rbox(0, 1.38, 0, w, .09, .6, .02, I.black, { n: 1 }); S.box(0, 1.37, 0, w - .2, .012, .3, I.lamp); for (const e of [-1, 1]) for (const q of [-.28, .28]) S.bar(e * w / 2, .7, q, e * w / 2, 1.4, q, .025, I.black); for (let k = 0; k < 9; k++) { const u = -w / 2 + .2 + k * (w - .4) / 8; for (let i = 0; i < 4; i++) S.leaf(u, .76, -.08 + k % 3 * .07, i * 1.6 + k, 1.4, .22 + (k * 3 % 4) * .06, .04, I.plant, { droop: .15 }) } for (let k = 0; k < 7; k++) { const u = -w * .38 + (k * .37 % .8) * w, h = .92 + (k * .23 % .36), q = -.02 + (k % 3) * .08, p = [I.orange, I.yellow, I.red][k % 3], e = k % 2 ? 1 : -1; S.lathe(u, h, q, [[0, -.05], [.016, -.02], [.018, .01], [.004, .045]], p, { axis: 'x', seg: 6 }); S.leaf(u + e * .045, h, q, e > 0 ? 0 : Math.PI, .4, .04, .03, p); void 0 } S.soft(0, 0, .1, w + .3, 1, { k: .45, r: .3 }); S.wall(0, 0, w, .6, 0, 1.5) }) }

// ---------- whole corners ----------
// a pantry w wide along a wall: cupboards under and over a worktop, tiles between, a sink, a machine for coffee
export function pantry(S, x, y, z, a, w, { p = I.white, top = I.wood, back = I.tilesg, machine = true, up = true } = {}) {
  S.at(x, y, z, a, () => {
    const n = Math.round(w / .6), c = w / n, m = w / 2 - .5
    S.box(0, 0, -.02, w - .04, .1, .52, I.dark); S.box(0, .1, 0, w, .76, .58, p); for (let k = 0; k < n; k++) { const u = -w / 2 + (k + .5) * c; if (k === n - 2 && n > 3) { S.box(u, .12, .3, c - .012, .73, .018, I.steel); S.bar(u - c * .36, .78, .325, u + c * .36, .78, .325, .02, I.chrome, near); S.screen('text', u, .82, .311, .16, .04) } else { S.rbox(u, .12, .3, c - .012, .73, .02, .005, p, { n: 1 }); S.box(u + c * .3, .62, .318, .014, .16, .02, I.brass, near) } }
    S.rbox(0, .86, .01, w + .02, .04, .64, .008, top, { n: 1 }); S.box(0, .9, -.3, w, .56, .015, back)
    // (sink, gooseneck faucet with lever handle, dish soap pump, sponge, and drying rack with upright plates)
    S.box(-m + .5, .895, .02, .52, .012, .38, I.steel); S.box(-m + .5, .902, .02, .44, .008, .3, I.dark); S.pipe([[-m + .5, .9, -.2], [-m + .5, 1.2, -.2], [-m + .5, 1.22, -.05], [-m + .5, 1.12, .0]], .014, I.chrome, { fine: true }); S.bar(-m + .5, .94, -.2, -m + .58, .97, -.15, .012, I.chrome, near)
    S.lathe(-m + .12, .9, -.18, [[.035, 0], [.035, .12], [.01, .15], [.01, .19]], I.green, { seg: 8, fine: true }); S.bar(-m + .12, 1.08, -.18, -m + .16, 1.07, -.15, .009, I.white, near)
    S.rbox(-m + .24, .9, -.16, .09, .028, .06, .006, I.yellow, { n: 1, fine: true })
    if (w > 2.6) {
      // (dish rack beside the sink with standing plates)
      const dx = -m + .02
      S.rbox(dx, .9, .08, .34, .022, .26, .006, I.grey, { n: 1, fine: true })
      for (let i = 0; i < 4; i++) S.lathe(dx - .1 + i * .065, 1.02, .08, [[0, -.007], [.105, -.005], [.105, .005], [0, .007]], I.white, { axis: 'x', seg: 14, fine: true })
      // (paper towel roll on a birch spindle)
      S.lathe(-m + .94, .9, .14, [[.065, 0], [.065, .015], [.012, .02], [.012, .26]], I.birch, { seg: 10, fine: true })
      S.lathe(-m + .94, .916, .14, [[.058, 0], [.058, .225], [.022, .225]], I.paper, { seg: 14, fine: true })
    }
    if (up) { S.box(0, 1.5, -.14, w, .7, .34, p); for (let k = 0; k < n; k++) { const u = -w / 2 + (k + .5) * c; if (k % 4 === 1) { S.box(u, 1.53, .032, c - .03, .64, .006, I.dark); for (let i = 0; i < 6; i++) mug(S, u - .16 + (i % 3) * .15, 1.55 + (i / 3 | 0) * .32, .08, i) ; S.box(u, 1.84, .06, c - .06, .015, .1, I.birch) } else S.rbox(u, 1.51, .04, c - .012, .68, .02, .005, p, { n: 1 }) } S.box(0, 1.485, -.05, w - .1, .012, .06, I.lamp); }
    if (machine) coffee(S, m - .25, .9, -.04, 0)
    if (w > 2.4) {
      // (electric kettle on its power base, with curved handle, spout, and hinged lid)
      const kx = m - 1
      S.lathe(kx, .9, -.05, [[.088, 0], [.088, .022], [0, .022]], I.black, { seg: 14, fine: true })
      S.lathe(kx + .085, .91, .01, [[.006, 0], [0, .005]], LED[0], { axis: 'z', seg: 6, fine: true })
      S.lathe(kx, .922, -.05, [[.078, 0], [.082, .02], [.072, .165], [.056, .185], [0, .195]], I.chrome, { seg: 16 })
      S.lathe(kx, 1.11, -.05, [[.052, 0], [.052, .014], [.016, .02], [0, .02]], I.black, { seg: 12, fine: true })
      S.pipe([[kx + .068, 1.07, -.05], [kx + .12, 1.06, -.05], [kx + .12, .96, -.05], [kx + .075, .95, -.05]], .012, I.black, { seg: 6, fine: true })
      S.bar(kx - .065, 1.06, -.05, kx - .11, 1.09, -.05, .022, I.chrome, { h: .028, fine: true })
      // (wooden fruit bowl)
      S.lathe(m - 1.45, .9, .02, [[.13, .02], [.16, .08], [.15, .08], [.12, .03], [0, .03]], I.wood, { seg: 16 }); for (let k = 0; k < 7; k++) S.lathe(m - 1.45 + Math.cos(k * 1.05) * (k ? .075 : 0), .95 + (k ? 0 : .05), .02 + Math.sin(k * 1.05) * (k ? .075 : 0), [[0, -.036], [.034, -.012], [.034, .012], [0, .034]], [I.red, I.orange, I.green, I.yellow][k % 4], { seg: 8, fine: true })
    }
    if (w >= 4.2) {
      // (countertop microwave oven with dark door window, handle, digital clock LED, and keypad)
      const mx = -.15
      S.rbox(mx, .9, -.04, .52, .3, .36, .015, I.steel, { n: 1 })
      S.rbox(mx - .06, .93, .142, .34, .24, .016, .008, I.black, { n: 1, fine: true })
      S.box(mx - .06, .96, .152, .27, .17, .005, I.dark, near)
      S.bar(mx + .085, .96, .165, mx + .085, 1.14, .165, .014, I.chrome, near)
      S.box(mx + .19, 1.13, .144, .09, .038, .008, I.black, near)
      S.box(mx + .19, 1.142, .149, .065, .014, .003, LED[1], near)
      for (let r = 0; r < 3; r++) for (let c2 = 0; c2 < 3; c2++) S.box(mx + .162 + c2 * .026, 1.02 + r * .026, .145, .016, .015, .005, I.grey, near)
    }
    for (let k = 0; k < 4; k++) mug(S, -m + .95 + k * .11, .9, -.14 + k % 2 * .06, k); S.soft(0, 0, .1, w + .2, 1, { k: .5, r: .28 }); S.wall(0, 0, w, .64, 0, 1)
  })
}
// a post that holds the floors up
export function pillar(S, x, y, z, h, p = I.white, r = .24) { S.lathe(x, y, z, [[r + .03, 0], [r + .03, .1], [r, .11], [r, h]], p, { seg: 20 }); S.soft(x, y, z, r * 5, r * 5, { k: .5, r: r * 2.2 }); S.post(x, z, r + .02, y, y + h) }
// a telephone box of felt and glass for talking to oneself in
export function booth(S, x, y, z, a, p = CLOTH[1]) { S.at(x, y, z, a, () => { S.rbox(0, 0, -.5, 1.1, 2.25, .1, .02, p, { n: 1 }); for (const e of [-1, 1]) S.rbox(e * .55, 0, 0, .09, 2.25, 1.1, .02, p, { n: 1 }); S.rbox(0, 2.2, 0, 1.2, .1, 1.12, .02, I.dark, { n: 1 }); S.box(0, 2.19, 0, .5, .015, .5, I.lamp); S.rbox(0, 1, -.28, .98, .035, .36, .01, I.birch, { n: 1 }); chair(S, 0, 0, .12, Math.PI, 'stool', CLOTH[4]); S.glass([-.5, .05, .5], [.05, .05, .5], [.05, 2.15, .5], [-.5, 2.15, .5]); S.soft(0, 0, 0, 1.4, 1.4, { k: .5, r: .25 }); S.wall(0, -.5, 1.2, .12, 0, 2.2); for (const e of [-1, 1]) S.wall(e * .55, 0, .1, 1.1, 0, 2.2) }) }
// something to hold in the ceiling: a raft of felt, hung under it
export const raft = (S, x, y, z, w, d, p) => { S.rbox(x, y, z, w, .06, d, .02, p, { n: 1 }); for (const e of [-1, 1]) S.bar(x + e * w * .4, y + .06, z, x + e * w * .4, y + .5, z, .008, I.black, near) }
