// Sköldvik refinery from the inside: what its houses are made of. A shell of storeys with windows, doors and stairs, inner
// walls, and the furniture of offices, meeting rooms, kitchens and laboratories, built with oilkit.js (oilhouses.js puts
// them together). A piece's own front is +z. No DOM, no three.js.
import { PAINT as C } from './oilkit.js'
import { I, LED, chair } from './oilcontrol.js'

export const H = 4.6, at0 = k => .15 + k * H
const cut = (list, h) => list.flatMap(([a, b, c, d]) => { const [x0, z0, x1, z1] = h; if (x1 <= a || x0 >= c || z1 <= b || z0 >= d) return [[a, b, c, d]]; return [[a, b, c, z0], [a, z1, c, d], [a, Math.max(b, z0), x0, Math.min(d, z1)], [x1, Math.max(b, z0), c, Math.min(d, z1)]].filter(r => r[2] - r[0] > .01 && r[3] - r[1] > .01) })

// ---------- a house ----------
// w (x) by d (z), `floors` storeys. doors: openings [{ side, at, k (storey), w }]; blind: walls without windows ('n0': the
// north one's ground floor, 'n': all of it); stairs: { x, z } its corner (3.4 by 7.2, up from its +z end); voids: { k: [rects] } (a fifth item: no railing round it)
export function shell(S, { w, d, floors, wall, band = C.naste, doors = [], blind = [], stairs = null, voids = {}, floor = [I.tile, I.carpet] }) {
  const W = w / 2, D = d / 2
  const side = (s, u0, u1, y0, y1, out, t, p, o) => { const m = (u0 + u1) / 2, l = u1 - u0, e = s === 's' || s === 'e' ? 1 : -1; if (s === 's' || s === 'n') S.box(m, y0, e * (D + out), l, y1 - y0, t, p, o); else S.box(e * (W + out), y0, m, t, y1 - y0, l, p, o) }
  const pt = (s, u, y, out = -.15) => s === 's' ? [u, y, D + out] : s === 'n' ? [u, y, -D - out] : s === 'e' ? [W + out, y, u] : [-W - out, y, u]
  S.box(0, 0, 0, w + 1.6, .15, d + 1.6, C.conc); S.floor(-W - .8, -D - .8, W + .8, D + .8, .15, { draw: false }); S.box(0, .151, 0, w - .6, .01, d - .6, floor[0])
  for (let k = 0; k < floors; k++) for (const s of ['n', 's', 'e', 'w']) {
    const y = at0(k), L = s === 'n' || s === 's' ? W : D, no = blind.includes(s) || blind.includes(s + k), gaps = doors.filter(q => q.side === s && (q.k ?? 0) === k).sort((a, b) => a.at - b.at)
    let from = -L
    for (const g of [...gaps, { at: L + 1, w: 2 }]) {
      const a = from, b = g.at - (g.w ?? 2.4) / 2
      if (b - a > .05) {
        if (no) { side(s, a, b, y, y + H, -.15, .3, wall); side(s, a, b, y, y + H, -.32, .04, I.wall) } else {
          side(s, a, b, y, y + .85, -.15, .3, wall); side(s, a, b, y, y + .85, -.32, .04, I.low); side(s, a, b, y + 3, y + H, -.15, .3, wall); side(s, a, b, y + 3, y + H, -.32, .04, I.wall)
          S.glass(pt(s, a, y + .85), pt(s, b, y + .85), pt(s, b, y + 3), pt(s, a, y + 3))
          const n = Math.max(1, Math.round((b - a) / 1.8)); for (let i = 0; i <= n; i++) S.bar(...pt(s, a + (b - a) * i / n, y + .85), ...pt(s, a + (b - a) * i / n, y + 3), .09, C.dark); S.bar(...pt(s, a, y + 2.2), ...pt(s, b, y + 2.2), .05, C.dark, { fine: true })
        }
        const m = (a + b) / 2, l = b - a, e = s === 's' || s === 'e' ? 1 : -1; if (s === 's' || s === 'n') S.wall(m, e * (D - .15), l, .4, y - .2, y + H); else S.wall(e * (W - .15), m, .4, l, y - .2, y + H)
      }
      if (g.side) { const h = g.h ?? 2.5; side(s, b, b + (g.w ?? 2.4), y + h, y + H, -.15, .3, wall); side(s, b, b + (g.w ?? 2.4), y + h, y + H, -.32, .04, I.wall)
        if (!k) { const [cx, , cz] = pt(s, g.at, 0, .9), x = s === 'e' || s === 'w'; S.box(cx, 2.85, cz, x ? 2 : 4, .14, x ? 4 : 2, C.steel); S.lamp(cx, 2.75, cz, 'warm', 1.6, { body: false }); S.box(cx, 2.8, cz, .5, .05, .5, C.warm); for (const q of [-1, 1]) { const [px, , pz] = pt(s, g.at + q * (g.w ?? 2.4) / 2, 0, .5); S.box(px, .15, pz, x ? 1 : .06, 2.4, x ? .06 : 1, C.dark) } } }
      from = b + (g.w ?? 2.4)
    }
    side(s, -L - .06, L + .06, y + H - .5, y + H - .16, .02, .06, k === floors - 1 ? band : wall)
  }
  const hole = stairs && [stairs.x, stairs.z, stairs.x + 3.4, stairs.z + 7.2]
  for (let k = 1; k <= floors; k++) {
    const y = at0(k); let parts = [[-W + .3, -D + .3, W - .3, D - .3]]
    if (k < floors) for (const v of [...(hole ? [hole] : []), ...(voids[k] ?? [])]) parts = cut(parts, v)
    for (const [a, b, c, e] of parts) { S.box((a + c) / 2, y - .3, (b + e) / 2, c - a, .24, e - b, C.conc2); S.box((a + c) / 2, y - .36, (b + e) / 2, c - a, .06, e - b, I.ceil); if (k < floors) { if (Math.min(c - a, e - b) < .4) continue; S.box((a + c) / 2, y - .06, (b + e) / 2, c - a, .06, e - b, floor[k % 2 ? 1 : 0]); S.floor(a, b, c, e, y, { draw: false, thick: .36 }) } }
    // (lamps in rows in its ceiling: lit all night, seen from far off)
    for (let x = -W + 3; x < W - 1.5; x += 4.8) for (let z = -D + 2.6; z < D - 1.5; z += 4.4) if (k === floors || ![...(hole ? [hole] : []), ...(voids[k] ?? [])].some(v => x > v[0] - 1.3 && x < v[2] + 1.3 && z > v[1] - .3 && z < v[3] + .3)) S.box(x, y - .39, z, 2.4, .04, .45, I.lamp)
    if (k < floors) for (const [a, b, c, e, bare] of voids[k] ?? []) { if (bare) continue; for (const [q, r, t, u] of [[a, b, c, b], [a, e, c, e], [a, b, a, e], [c, b, c, e]]) { if (Math.abs(q) > W - .5 && q === t || Math.abs(r) > D - .5 && r === u) continue; S.rail(q, r, t, u, y); S.line(q, r, t, u, y, y + 1.1, .05) } }
  }
  if (stairs) for (let k = 0; k < floors - 1; k++) dogleg(S, stairs.x, stairs.z, at0(k), at0(k + 1), k === floors - 2)
  // the roof: its edge, its plant
  const top = at0(floors); S.box(0, top, 0, w, .12, d, C.conc2); for (const e of [-1, 1]) { S.box(0, top, e * (D - .15), w, .6, .3, wall); S.box(e * (W - .15), top, 0, .3, .6, d, wall) }
  for (const [x, z] of [[-W * .5, -D * .3], [-W * .1, D * .35], [W * .45, -D * .1]]) { S.box(x, top, z, 3.4, 1.9, 2.4, C.alu2); S.lathe(x, top + 1.9, z, [[.9, 0], [.9, .35], [.8, .35], [.8, 0]], C.steel, { seg: 14 }); S.fan(x, top + 2.1, z, .78); S.pipe([[x + 1.7, top + 1, z], [x + 4, top + 1, z], [x + 4, top, z]], .3, C.silver) }
  for (const [x, z] of [[W * .8, D * .7], [-W * .8, D * .7]]) { S.bar(x, top, z, x, top + 3.4, z, .07, C.steel); S.lamp(x, top + 3.4, z, 'warm', 1.6) }
  // lamps on its walls, at the corners
  for (const [x, z] of [[-W - .4, -D * .6], [-W - .4, D * .6], [W + .4, -D * .7], [W + .4, D * .7]]) S.lamp(x, 3.6, z, 'warm', 1.1)
}
function dogleg(S, x, z, a, e, last) {
  const m = (a + e) / 2, z1 = z + 7.2
  S.stairs(x + .8, z1, x + .8, z + 1.8, a, m, 1.4, { open: false, p: I.grey, rails: 1 }); S.stairs(x + 2.6, z + 1.8, x + 2.6, z1, m, e, 1.4, { open: false, p: I.grey, rails: 1 }); S.floor(x, z + .1, x + 3.4, z + 1.85, m, { see: false, p: I.grey, thick: .2 })
  S.rail(x + 3.4, z, x + 3.4, z1, e); S.wall(x + 3.42, z + 3.6, .1, 7.2, e, e + 1.1); S.rail(x, z, x + 3.4, z, e); S.wall(x + 1.7, z - .02, 3.4, .1, e, e + 1.1)
  if (last) { S.rail(x, z1 + .05, x + 1.7, z1 + .05, e); S.wall(x + .85, z1 + .05, 1.7, .1, e, e + 1.1) }
}
// an inner wall along x or z, of glass in frames or solid, with doorways at `doors` (metres from its start)
export function part(S, x0, z0, x1, z1, y, { glass = false, doors = [], h = H - .4, p = I.wall } = {}) {
  const lx = Math.abs(x1 - x0) > Math.abs(z1 - z0), l = lx ? x1 - x0 : z1 - z0, P = (t, yy) => lx ? [x0 + t, yy, z0] : [x0, yy, z0 + t], b = (t0, t1, y0, y1, q, th = .1) => { const m = (t0 + t1) / 2; if (lx) S.box(x0 + m, y0, z0, t1 - t0, y1 - y0, th, q); else S.box(x0, y0, z0 + m, th, y1 - y0, t1 - t0, q) }
  let from = 0
  for (const t of [...[...doors].sort((a, c) => a - c), l + .6]) {
    const to = t - .6
    if (to - from > .05) { if (glass) { S.glass(P(from, y + .1), P(to, y + .1), P(to, y + 2.7), P(from, y + 2.7)); b(from, to, y, y + .1, I.dark); b(from, to, y + 2.7, y + h, p); for (let q = from; q <= to + .01; q += (to - from) / Math.max(1, Math.round((to - from) / 1.6))) S.bar(...P(q, y), ...P(q, y + 2.7), .06, I.dark); b(from, to, y + 1.2, y + 1.4, I.white, .02) } else b(from, to, y, y + h, p); if (lx) S.wall(x0 + (from + to) / 2, z0, to - from, .14, y, y + h); else S.wall(x0, z0 + (from + to) / 2, .14, to - from, y, y + h) }
    if (t < l) { b(to, to + 1.2, y + 2.25, y + h, p); for (const e of [to, to + 1.2]) S.bar(...P(e, y), ...P(e, y + 2.25), .08, I.dark) }
    from = to + 1.2
  }
}

// ---------- furniture ----------
const KINDS = ['sheet', 'mail', 'text', 'sheet', 'trend', 'cad', 'flow']
export function desk(S, x, y, z, a, n = 0, { kind = null, w = 1.6, twin = true } = {}) {
  S.at(x, y, z, a, () => {
    S.box(0, .72, 0, w, .04, .8, n % 3 ? I.white : I.wood); for (const e of [-1, 1]) S.box(e * (w / 2 - .05), 0, 0, .05, .72, .7, I.steel); S.box(w / 2 - .3, .1, -.05, .4, .55, .6, I.grey)
    for (const e of twin ? [-.31, .31] : [0]) { S.box(e, .94, -.2, .58, .36, .04, I.dark); S.box(e, .76, -.22, .06, .2, .04, I.dark); S.screen(kind ?? KINDS[(n + (e > 0 ? 2 : 0)) % KINDS.length], e, 1.12, -.175, .54, .32, 0) }
    S.box(-.05, .76, .14, .44, .02, .15, I.dark, { fine: true }); S.box(.3, .76, .15, .06, .025, .1, I.dark, { fine: true })
    if (n % 2) S.lathe(.55, .76, .1, [[.04, 0], [.045, .1], [.036, .1], [.034, .02]], [I.red, I.green, I.white, I.blue][n % 4], { seg: 8, fine: true }); if (n % 3 === 1) { S.box(-.6, .76, .1, .22, .03 + n % 4 * .02, .3, I.white, { fine: true }); S.bar(-.66, .77, -.25, -.66, 1.15, -.2, .02, I.dark, { fine: true }); S.box(-.6, 1.14, -.15, .18, .03, .08, I.lamp, { fine: true }) }
    S.wall(0, 0, w, .8, 0, 1.2); chair(S, (n % 5 - 2) * .06, 0, .78, Math.PI + (n % 7 - 3) * .16)
  })
}
export function table(S, x, y, z, w, d, p = I.wood) { S.box(x, y + .71, z, w, .05, d, p); for (const e of [-1, 1]) S.box(x + e * (w / 2 - .5) * (w > d ? 1 : 0), y, z + e * (d / 2 - .5) * (w > d ? 0 : 1), w > d ? .1 : w * .5, .71, w > d ? d * .5 : .1, I.steel); S.wall(x, z, w, d, y, y + .8) }
// a long table for a meeting, chairs down both sides and at its head, papers, carafes and a telephone in its middle
export function conference(S, x, y, z, len, d = 1.9) {
  table(S, x, y, z, len, d, I.wood); const n = Math.floor(len / .85)
  for (let k = 0; k < n; k++) { const u = x - len / 2 + (k + .5) * len / n; for (const e of [-1, 1]) { chair(S, u, y, z + e * (d / 2 + .38), e > 0 ? Math.PI : 0); if ((k * 3 + e) % 4) S.box(u, y + .76, z + e * (d / 2 - .3), .21, .006, .3, I.white, { fine: true }); if ((k + e) % 3 === 0) S.lathe(u + .25, y + .76, z + e * (d / 2 - .4), [[.03, 0], [.035, .12], [.03, .12], [.028, .01]], I.blue, { seg: 7, fine: true }) } }
  chair(S, x - len / 2 - .45, y, z, Math.PI / 2); S.lathe(x, y + .76, z, [[.16, 0], [.13, .05], [0, .07]], I.dark, { seg: 10 }); for (const e of [-.3, .3]) S.lathe(x + len * e, y + .76, z, [[.06, 0], [.07, .16], [.03, .24], [.035, .27]], I.steel, { seg: 9 })
}
export function round(S, x, y, z, n = 4, r = .55) { S.lathe(x, y, z, [[.32, 0], [.05, .05], [.05, .71], [r, .71], [r, .76], [0, .76]], n % 2 ? I.white : I.wood, { seg: 18, sharp: true }); S.post(x, z, r, y, y + .8); for (let k = 0; k < n; k++) { const a = k / n * 6.283 + .5; chair(S, x + Math.cos(a) * (r + .34), y, z + Math.sin(a) * (r + .34), Math.PI / 2 - a + Math.PI) } }
export function sofa(S, x, y, z, a, w = 2.2, p = I.blue) { S.at(x, y, z, a, () => { S.box(0, .12, 0, w, .32, .85, p); S.box(0, .4, -.34, w, .42, .2, p); for (const e of [-1, 1]) S.box(e * (w / 2 - .09), .4, 0, .18, .2, .8, p); S.wall(0, 0, w, .85, 0, .8) }) }
// shelves of binders; bottles: jars and bottles instead
export function shelf(S, x, y, z, a, w = 2, h = 2, rnd = Math.random, bottles = false) {
  S.at(x, y, z, a, () => {
    for (const e of [-1, 1]) S.box(e * w / 2, 0, 0, .04, h, .36, I.grey); const n = Math.round(h / .4)
    for (let k = 0; k < n; k++) { S.box(0, k * h / n + .04, 0, w, .03, .36, I.grey); for (let u = -w / 2 + .1; u < w / 2 - .1;) { const t = rnd.range(.05, .1), p = [I.white, I.blue, I.green, I.red, I.dark, I.yellow][rnd() * 6 | 0]; if (rnd() < .82) { if (bottles) S.lathe(u + .05, k * h / n + .07, 0, [[.045, 0], [.045, .16], [.02, .2], [.02, .24], [0, .24]], p, { seg: 7, fine: true }); else S.box(u + t / 2, k * h / n + .07, .02, t * .9, .27, .27, p, { fine: true }) } u += bottles ? .13 : t } }
    S.box(0, 0, -.17, w, h, .02, I.grey); S.wall(0, 0, w, .4, 0, h)
  })
}
export function board(S, kind, x, y, z, a, w, h, frame = I.dark) { S.screen(kind, x, y, z, w, h, a); S.at(x, y, z, 0, () => { const c = Math.cos(a), s = Math.sin(a); S.bar(-c * w / 2 - s * .03, 0, s * w / 2 - c * .03, c * w / 2 - s * .03, 0, -s * w / 2 - c * .03, .04, frame, { h: h + .1 }) }) }
export function hang(S, x, y, z) { S.bar(x, y + 1.2, z, x, y, z, .02, I.dark, { fine: true }); S.lathe(x, y - .2, z, [[.26, 0], [.05, .22]], I.dark, { seg: 12 }); S.lathe(x, y - .17, z, [[.11, 0], [0, -.02]], I.lamp, { seg: 8 }) }

// ---------- a big kitchen's steel ----------
export function counter(S, x, y, z, a, w, d = .8, { sink = false, shelf: up = false } = {}) { S.at(x, y, z, a, () => { S.box(0, .88, 0, w, .05, d, I.steel); S.box(0, .3, 0, w - .1, .03, d - .1, I.steel); for (const e of [-1, 1]) for (const q of [-1, 1]) S.bar(e * (w / 2 - .06), 0, q * (d / 2 - .06), e * (w / 2 - .06), .88, q * (d / 2 - .06), .05, I.steel); if (sink) { for (const u of [-.45, .25]) S.box(u, .925, 0, .55, .012, .45, I.dark); S.pipe([[-.1, .92, -.28], [-.1, 1.3, -.28], [-.1, 1.3, -.02], [-.1, 1.2, -.02]], .02, I.steel, { fine: true }) } if (up) { S.box(0, 1.5, -d / 2 + .17, w, .03, .34, I.steel); for (let u = -w / 2 + .2; u < w / 2; u += .36) S.lathe(u, 1.53, -d / 2 + .17, [[.12, 0], [.13, .1 + (u * 7 % 1) * .1], [.11, .1], [0, .02]], I.white, { seg: 10, fine: true }) } S.wall(0, 0, w, d, 0, 1) }) }
export function range(S, x, y, z, n, rnd) {
  // a cooking island n plates long, pots on it, its hood over it
  S.at(x, y, z, 0, () => {
    const w = n * .8; S.box(0, 0, 0, w, .88, 1.7, I.steel); S.box(0, .88, 0, w, .03, 1.7, I.dark); S.wall(0, 0, w, 1.7, 0, 1.2)
    for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const u = -w / 2 + (i + .5) * .8, r = rnd.range(.14, .26), h = rnd.range(.14, .4); S.lathe(u, .92, e * .42, [[.29, 0], [.29, .02], [0, .02]], rnd() < .4 ? LED[0] : I.dark, { seg: 14 }); S.box(u, .3, e * .86, .66, .45, .03, I.dark); S.bar(u - .28, .8, e * .9, u + .28, .8, e * .9, .03, I.steel, { fine: true }); for (const q of [-.2, 0, .2]) S.lathe(u + q, .83, e * .88, [[.035, -.02], [.035, .03], [0, .03]], I.dark, { axis: 'z', seg: 7, fine: true }); if (rnd() < .72) { S.lathe(u, .94, e * .42, [[r, 0], [r, h], [r - .02, h], [r - .02, .03], [0, .03]], I.steel, { seg: 14, sharp: true }); S.bar(u + r, .94 + h * .8, e * .42, u + r + .12, .94 + h * .8, e * .42, .03, I.dark, { fine: true }) } }
    S.box(0, 2.25, 0, w + .3, .5, 2.1, I.steel); S.box(0, 2.24, 0, w, .02, 1.6, I.lamp); S.box(0, 2.7, 0, w * .6, 1.5, 1, I.steel)
    for (let u = -w / 2 + .3; u < w / 2; u += .4) { S.bar(u, 2.24, 1.05, u, 2, 1.05, .015, I.dark, { fine: true }); S.lathe(u, 1.88, 1.05, [[.13, -.02], [.15, .04], [0, .04]], [I.dark, I.steel][(u * 5 | 0) & 1], { axis: 'z', seg: 10, fine: true }) }
  })
}
export function oven(S, x, y, z, a) { S.at(x, y, z, a, () => { S.box(0, .15, 0, .95, 1.75, .85, I.steel); for (const h of [.3, 1.08]) { S.box(0, h, .43, .8, .66, .02, I.dark); S.box(0, h + .1, .442, .62, .42, .01, LED[2]); S.bar(-.36, h + .6, .48, .36, h + .6, .48, .03, I.steel, { fine: true }) } S.screen('text', .3, 1.84, .435, .2, .08, 0); S.wall(0, 0, .95, .85, 0, 1.9) }) }
export function fridge(S, x, y, z, a, w = 1.4) { S.at(x, y, z, a, () => { S.box(0, .1, 0, w, 2, .8, I.steel); for (const e of [-1, 1]) { S.box(e * w / 4, .16, .41, w / 2 - .04, 1.88, .03, I.white); S.bar(e * .06, .8, .45, e * .06, 1.4, .45, .03, I.dark, { fine: true }) } S.wall(0, 0, w, .8, 0, 2.1) }) }
export function kettle(S, x, y, z) { S.lathe(x, y + .25, z, [[.3, 0], [.45, .15], [.5, .4], [.5, .75], [.46, .75], [.44, .4], [0, .2]], I.steel, { seg: 18 }); for (const e of [-1, 1]) S.box(x + e * .62, y, z, .2, .95, .4, I.steel); S.post(x, z, .7, y, y + 1) }

// ---------- laboratory things ----------
const GLASS = [0x8fd0e8, 0xe6b23a, 0xb8482a, 0x59c08a, 0xd8e6ea, 0x5c3a1e].map((c, i) => ({ ...I.white, r: c >> 16, g: c >> 8 & 255, b: c & 255, gloss: 220, glow: i === 3 ? 70 : 36 }))
export function flask(S, x, y, z, k) { const p = GLASS[k % 6], m = k % 4; S.lathe(x, y, z, m === 0 ? [[.07, 0], [.07, .02], [.018, .14], [.018, .2], [0, .2]] : m === 1 ? [[.05, 0], [.05, .14], [.045, .14]] : m === 2 ? [[.02, .01], [.065, .06], [.065, .09], [.02, .14], [.02, .22]] : [[.022, 0], [.022, .26], [.028, .27]], p, { seg: 9, fine: true }) }
export function bench(S, x, y, z, a, len, rnd) {
  S.at(x, y, z, a, () => {
    S.box(0, 0, 0, len, .86, 1.3, I.panel); S.box(0, .86, 0, len + .1, .05, 1.5, I.dark); S.wall(0, 0, len, 1.5, 0, 1.4); for (let u = -len / 2 + .4; u < len / 2; u += .8) for (const e of [-1, 1]) { S.box(u, .12, e * .66, .72, .66, .02, I.white); S.bar(u - .1, .66, e * .69, u + .1, .66, e * .69, .02, I.dark, { fine: true }) }
    for (const h of [1.35, 1.75]) S.box(0, h, 0, len - .4, .03, .36, I.steel); for (const e of [-1, 0, 1]) S.bar(e * (len / 2 - .25), .9, 0, e * (len / 2 - .25), 1.8, 0, .05, I.steel)
    for (let u = -len / 2 + .3; u < len / 2 - .2; u += .17) { const k = rnd() * 24 | 0; if (rnd() < .7) flask(S, u, 1.38, rnd.range(-.1, .1), k); if (rnd() < .6) flask(S, u, 1.78, rnd.range(-.1, .1), k + 5); if (rnd() < .42) flask(S, u, .91, rnd.range(.3, .6) * (rnd() < .5 ? 1 : -1), k + 2) }
    // (a still on its stand, a balance, a centrifuge, a screen)
    S.bar(-len / 4, .91, .45, -len / 4, 1.9, .45, .02, I.steel); S.lathe(-len / 4 + .12, 1.05, .45, [[.03, 0], [.1, .08], [.1, .14], [.025, .22], [.025, .6]], GLASS[1], { seg: 10 }); S.pipe([[-len / 4 + .12, 1.62, .45], [-len / 4 + .5, 1.4, .45], [-len / 4 + .5, 1.05, .45]], .02, GLASS[0]); S.lathe(-len / 4 + .12, .92, .45, [[.05, 0], [.06, .1], [0, .1]], LED[0], { seg: 8 })
    S.box(len / 5, .91, -.45, .36, .3, .34, I.white); S.box(len / 5, 1.02, -.62, .2, .1, .01, LED[1], { fine: true }); S.lathe(len / 3, .91, .42, [[.2, 0], [.22, .2], [.14, .3], [0, .32]], I.white, { seg: 14 }); S.screen('spec', len / 2 - .5, 1.18, .5, .5, .32, 0); S.box(len / 2 - .5, .91, .46, .52, .45, .04, I.dark)
  })
}
export function hood(S, x, y, z, a) { S.at(x, y, z, a, () => { S.box(0, 0, 0, 1.8, .85, .9, I.panel); S.box(0, .85, 0, 1.8, .05, .9, I.dark); S.box(0, .9, -.42, 1.8, 1.6, .06, I.white); for (const e of [-1, 1]) S.box(e * .87, .9, 0, .06, 1.6, .9, I.white); S.box(0, 2.4, 0, 1.8, .5, .9, I.white); S.box(0, 2.37, 0, 1.5, .02, .3, I.lamp); S.glass([-.84, 1.45, .43], [.84, 1.45, .43], [.84, 2.4, .43], [-.84, 2.4, .43]); S.lathe(0, 2.9, -.1, [[.2, 0], [.2, 1.3]], I.steel, { seg: 12 }); for (let k = 0; k < 6; k++) flask(S, -.6 + k * .24, .9, -.1 + (k % 3) * .1, k * 5 + 1); S.wall(0, 0, 1.8, .9, 0, 2.9) }) }
export function microscope(S, x, y, z) { S.box(x, y, z, .2, .04, .26, I.dark); S.bar(x, y, z - .1, x, y + .32, z - .08, .05, I.white); S.bar(x, y + .3, z - .08, x, y + .24, z + .06, .07, I.white); S.bar(x, y + .4, z + .12, x, y + .12, z + .04, .045, I.dark); S.box(x, y + .11, z + .03, .15, .015, .15, I.dark) }
export { C, I, LED, chair }
