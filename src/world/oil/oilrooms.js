// Sköldvik refinery from the inside: what its houses are made of. A shell of storeys with windows, doors and stairs, inner
// walls, and the furniture of offices, meeting rooms, kitchens and laboratories, built with oilkit.js (oilhouses.js puts
// them together). A piece's own front is +z. No DOM, no three.js.
import { PAINT as C } from './oilkit.js'
import { I, LED, exit, panelLamp, radiator, sensor, skirt, vent } from './oilfurniture.js'
import { WELL, staircase } from './oilstairs.js'
export * from './oilfurniture.js'

export const H = 4.6, at0 = k => .15 + k * H
const cut = (list, h) => list.flatMap(([a, b, c, d]) => { const [x0, z0, x1, z1] = h; if (x1 <= a || x0 >= c || z1 <= b || z0 >= d) return [[a, b, c, d]]; return [[a, b, c, z0], [a, z1, c, d], [a, Math.max(b, z0), x0, Math.min(d, z1)], [x1, Math.max(b, z0), c, Math.min(d, z1)]].filter(r => r[2] - r[0] > .01 && r[3] - r[1] > .01) })

// ---------- a house ----------
// w (x) by d (z), `floors` storeys. doors: openings [{ side, at, k (storey), w }]; blind: walls without windows ('n0': the
// north one's ground floor, 'n': all of it); stairs: { x, z } its corner (3.4 by WELL, up from its +z end: oilstairs.js); voids: { k: [rects] } (a fifth item: no railing round it)
export function shell(S, { w, d, floors, wall, band = C.naste, doors = [], blind = [], stairs = null, voids = {}, floor = [I.tile, I.carpet], inner = [], lamps = true, warm = true }) {
  // (inner: each storey's own colour on the inside of its walls; floor: a floor for each storey, or two that take turns)
  const laid = k => floor.length > 2 ? floor[k] : floor[k % 2], paintOf = k => inner[k] ?? I.wall
  const W = w / 2, D = d / 2
  // (what is inside the outer wall ends within it at the corners, or its end would flicker through the outside of the next wall)
  const side = (s, u0, u1, y0, y1, out, t, p, o) => { if (out <= -.3) { const end = (s === 's' || s === 'n' ? W : D) - .3; u0 = Math.max(u0, -end); u1 = Math.min(u1, end) } else if (out === -.15) { const end = (s === 's' || s === 'n' ? W : D) - .005; u0 = Math.max(u0, -end); u1 = Math.min(u1, end) } const m = (u0 + u1) / 2, l = u1 - u0, e = s === 's' || s === 'e' ? 1 : -1; if (s === 's' || s === 'n') S.box(m, y0, e * (D + out), l, y1 - y0, t, p, o); else S.box(e * (W + out), y0, m, t, y1 - y0, l, p, o) }
  const pt = (s, u, y, out = -.15) => s === 's' ? [u, y, D + out] : s === 'n' ? [u, y, -D - out] : s === 'e' ? [W + out, y, u] : [-W - out, y, u]
  S.box(0, 0, 0, w + 1.6, .15, d + 1.6, C.conc); S.floor(-W - .8, -D - .8, W + .8, D + .8, .15, { draw: false }); S.box(0, .151, 0, w - .6, .01, d - .6, laid(0))
  for (let k = 0; k < floors; k++) for (const s of ['n', 's', 'e', 'w']) {
    const y = at0(k), L = s === 'n' || s === 's' ? W : D, no = blind.includes(s) || blind.includes(s + k), gaps = doors.filter(q => q.side === s && (q.k ?? 0) === k).sort((a, b) => a.at - b.at)
    let from = -L
    for (const g of [...gaps, { at: L + 1, w: 2 }]) {
      const a = from, b = g.at - (g.w ?? 2.4) / 2
      if (b - a > .05) {
        if (no) { side(s, a, b, y, y + H, -.15, .3, wall); side(s, a, b, y, y + H, -.32, .04, paintOf(k)) } else {
          side(s, a, b, y, y + .85, -.15, .3, wall); side(s, a, b, y, y + .85, -.32, .04, paintOf(k)); side(s, a, b, y + .84, y + .87, -.3, .22, I.white); side(s, a, b, y + 3, y + H, -.15, .3, wall); side(s, a, b, y + 3, y + H, -.32, .04, paintOf(k))
          S.glass(pt(s, a, y + .85), pt(s, b, y + .85), pt(s, b, y + 3), pt(s, a, y + 3))
          const n = Math.max(1, Math.round((b - a) / 1.8)); for (let i = 0; i <= n; i++) { const u = a + .045 + (b - a - .09) * i / n; S.bar(...pt(s, u, y + .85), ...pt(s, u, y + 3), .09, C.dark) } S.bar(...pt(s, a, y + 2.2), ...pt(s, b, y + 2.2), .05, C.dark, { fine: true })
        }
        // (the foot of the wall inside, warm pipes under the windows, blinds let down as people left them)
        { const [ax, , az] = pt(s, a, 0, -.35), [bx, , bz] = pt(s, b, 0, -.35); skirt(S, ax, az, bx, bz, y, s === 'n' || s === 'e' ? 1 : -1, paintOf(k) === I.night ? I.black : I.white) }
        if (!no) { const n = Math.max(1, Math.round((b - a) / 1.8)), l = (b - a) / n, turn = { n: 0, w: 1, s: 2, e: 3 }[s]; for (let i = 0; i < n; i++) { const u = a + (i + .5) * l, [rx, , rz] = pt(s, u, 0, -.41), v = Math.abs(Math.sin(u * 7.1 + k * 3.3 + turn * 1.7) * 97) % 1; if (warm && i % 2 && n > 2) radiator(S, rx, y, rz, turn, Math.min(1.4, l - .3)); if (!k) continue; side(s, u - l / 2 + .05, u + l / 2 - .05, y + 2.94, y + 3.03, -.36, .1, I.white); if (v > .55) side(s, u - l / 2 + .09, u + l / 2 - .09, y + 2.96 - (v - .5) * 1.9, y + 2.96, -.36, .012, I.paper, { fine: true }) } }
        const m = (a + b) / 2, l = b - a, e = s === 's' || s === 'e' ? 1 : -1; if (s === 's' || s === 'n') S.wall(m, e * (D - .15), l, .4, y - .2, y + H); else S.wall(e * (W - .15), m, .4, l, y - .2, y + H)
      }
      if (g.side) { const h = g.h ?? 2.5; { const [ex, , ez] = pt(s, g.at, 0, -.4); exit(S, ex, y + h + .26, ez, { n: 0, w: Math.PI / 2, s: Math.PI, e: -Math.PI / 2 }[s]); const [mx, , mz] = pt(s, g.at, 0, -1.3), x = s === 'e' || s === 'w'; S.rbox(mx, y, mz, x ? 1.5 : g.w ?? 2.4, .012, x ? g.w ?? 2.4 : 1.5, .004, I.dark, { n: 1 }) }
        side(s, b, b + (g.w ?? 2.4), y + h, y + H, -.15, .3, wall); side(s, b, b + (g.w ?? 2.4), y + h, y + H, -.32, .04, paintOf(k))
        // (the wall over it is as solid as beside it)
        { const [sx, , sz] = pt(s, g.at, 0), x = s === 'e' || s === 'w'; S.wall(sx, sz, x ? .4 : g.w ?? 2.4, x ? g.w ?? 2.4 : .4, y + h, y + H) }
        if (!k) { const [cx, , cz] = pt(s, g.at, 0, .9), x = s === 'e' || s === 'w'; S.box(cx, 2.85, cz, x ? 2 : 4, .14, x ? 4 : 2, C.steel, { solid: true }); for (const q of [-1, 1]) { const [px, , pz] = pt(s, g.at + q * (g.w ?? 2.4) / 2, 0, .5); S.box(px, .15, pz, x ? 1 : .06, 2.4, x ? .06 : 1, C.dark) } } }
      from = b + (g.w ?? 2.4)
    }
    side(s, -L - .06, L + .06, y + H - .5, y + H - .16, .02, .06, k === floors - 1 ? band : wall)
  }
  const hole = stairs && [stairs.x, stairs.z, stairs.x + 3.4, stairs.z + WELL]
  for (let k = 1; k <= floors; k++) {
    const y = at0(k); let parts = [[-W + .3, -D + .3, W - .3, D - .3]]
    if (k < floors) for (const v of [...(hole ? [hole] : []), ...(voids[k] ?? [])]) parts = cut(parts, v)
    for (const [a, b, c, e] of parts) { S.box((a + c) / 2, y - .3, (b + e) / 2, c - a, .24, e - b, C.conc2); S.box((a + c) / 2, y - .36, (b + e) / 2, c - a, .06, e - b, I.ceil); if (k < floors) { if (Math.min(c - a, e - b) < .4) continue; S.box((a + c) / 2, y - .06, (b + e) / 2, c - a, .06, e - b, laid(k)); S.floor(a, b, c, e, y, { draw: false, thick: .36 }) } }
    // (lamps in rows in its ceiling: lit all night, seen from far off)
    for (let x = -W + 3; x < W - 1.5; x += 4.8) for (let z = -D + 2.6; z < D - 1.5; z += 4.4) if (k === floors || ![...(hole ? [hole] : []), ...(voids[k] ?? [])].some(v => x > v[0] - 1.3 && x < v[2] + 1.3 && z > v[1] - .3 && z < v[3] + .3)) { if (lamps === true || lamps.includes(k - 1)) panelLamp(S, x, y - .36, z, 2.4, .6); S.at(0, 0, 0, 0, () => { if (x + 2.4 < W - 1) { if (Math.round(x + z) % 2) vent(S, x + 2.4, y - .36, z); else sensor(S, x + 2.4, y - .36, z) } }) }
    if (k < floors) for (const [a, b, c, e, bare] of voids[k] ?? []) { if (bare) continue; for (const [q, r, t, u] of [[a, b, c, b], [a, e, c, e], [a, b, a, e], [c, b, c, e]]) { if (Math.abs(q) > W - .5 && q === t || Math.abs(r) > D - .5 && r === u) continue; S.rail(q, r, t, u, y); S.line(q, r, t, u, y, y + 1.1, .05) } }
  }
  if (stairs) staircase(S, stairs.x, stairs.z, 3.4, Array.from({ length: floors }, (_, k) => at0(k)))
  // the roof: its edge, its plant
  const top = at0(floors); S.box(0, top, 0, w - .3, .12, d - .3, C.conc2); for (const e of [-1, 1]) { S.box(0, top, e * (D - .15), w, .6, .3, wall); S.box(e * (W - .15), top, 0, .3, .6, d, wall); S.wall(0, e * (D - .15), w, .3, top, top + .6); S.wall(e * (W - .15), 0, .3, d, top, top + .6) } S.wall(0, 0, w, d, top - .3, top + .12)
  for (const [x, z] of [[-W * .5, -D * .3], [-W * .1, D * .35], [W * .45, -D * .1]]) { S.box(x, top, z, 3.4, 1.9, 2.4, C.alu2, { solid: true }); S.post(x, z, .9, top + 1.9, top + 2.2); S.lathe(x, top + 1.9, z, [[.9, 0], [.9, .35], [.8, .35], [.8, 0]], C.steel, { seg: 14 }); S.fan(x, top + 2.1, z, .78); S.pipe([[x + 1.7, top + 1, z], [x + 4, top + 1, z], [x + 4, top, z]], .3, C.silver) }
  for (const [x, z] of [[W * .8, D * .7], [-W * .8, D * .7]]) { S.bar(x, top, z, x, top + 3.4, z, .07, C.steel); S.lamp(x, top + 3.4, z, 'warm', 1.6) }
  // lamps on its walls, at the corners
  for (const [x, z] of [[-W - .2, -D * .6], [-W - .2, D * .6], [W + .2, -D * .7], [W + .2, D * .7]]) S.lamp(x, 3.6, z, 'warm', 1.1, { way: [Math.sign(x), 0] })
}
// an inner wall along x or z, of glass in frames or solid, with doorways at `doors` (metres from its start)
export function part(S, x0, z0, x1, z1, y, { glass = false, doors = [], h = H - .4, p = I.wall } = {}) {
  const lx = Math.abs(x1 - x0) > Math.abs(z1 - z0), l = lx ? x1 - x0 : z1 - z0, P = (t, yy) => lx ? [x0 + t, yy, z0] : [x0, yy, z0 + t], b = (t0, t1, y0, y1, q, th = .1) => { const m = (t0 + t1) / 2; if (lx) S.box(x0 + m, y0, z0, t1 - t0, y1 - y0, th, q); else S.box(x0, y0, z0 + m, th, y1 - y0, t1 - t0, q) }
  let from = 0
  const foot = (t0, t1) => { for (const e of [-1, 1]) { const o = .06 * e; if (lx) skirt(S, x0 + t0, z0 + o, x0 + t1, z0 + o, y, e); else skirt(S, x0 + o, z0 + t0, x0 + o, z0 + t1, y, -e) } }
  for (const t of [...[...doors].sort((a, c) => a - c), l + .6]) {
    const to = t - .6
    if (to - from > .05) { if (glass) { S.glass(P(from, y + .1), P(to, y + .1), P(to, y + 2.7), P(from, y + 2.7)); b(from, to, y, y + .1, I.dark); b(from, to, y + 2.7, y + h, p); for (let q = from; q <= to + .01; q += (to - from) / Math.max(1, Math.round((to - from) / 1.6))) S.bar(...P(q, y), ...P(q, y + 2.7), .06, I.dark); b(from, to, y + 1.2, y + 1.23, I.paper, .02); b(from, to, y + 1.32, y + 1.41, I.paper, .02) } else { b(from, to, y, y + h, p); foot(from, to) } if (lx) S.wall(x0 + (from + to) / 2, z0, to - from, .14, y, y + h); else S.wall(x0, z0 + (from + to) / 2, .14, to - from, y, y + h) }
    if (t < l) { b(to, to + 1.2, y + 2.25, y + h, p); if (lx) S.wall(x0 + t, z0, 1.2, .14, y + 2.19, y + h); else S.wall(x0, z0 + t, .14, 1.2, y + 2.19, y + h); const q = glass ? I.dark : I.white; for (const e of [to + .03, to + 1.17]) S.bar(...P(e, y), ...P(e, y + 2.25), .15, q, { h: .06 }); b(to, to + 1.2, y + 2.19, y + 2.25, q, .15) }
    from = to + 1.2
  }
}

// ---------- a big kitchen's steel ----------
export function counter(S, x, y, z, a, w, d = .8, { sink = false, shelf: up = false } = {}) { S.at(x, y, z, a, () => { S.box(0, .88, 0, w, .05, d, I.steel); S.box(0, .3, 0, w - .1, .03, d - .1, I.steel); for (const e of [-1, 1]) for (const q of [-1, 1]) S.bar(e * (w / 2 - .06), 0, q * (d / 2 - .06), e * (w / 2 - .06), .88, q * (d / 2 - .06), .05, I.steel); if (sink) { for (const u of [-.45, .25]) S.box(u, .925, 0, .55, .012, .45, I.dark); S.pipe([[-.1, .92, -.28], [-.1, 1.3, -.28], [-.1, 1.3, -.02], [-.1, 1.2, -.02]], .02, I.steel, { fine: true }) } if (up) { S.box(0, 1.5, -d / 2 + .17, w, .03, .34, I.steel); for (let u = -w / 2 + .2; u < w / 2; u += .36) S.lathe(u, 1.53, -d / 2 + .17, [[.12, 0], [.13, .1 + (u * 7 % 1) * .1], [.11, .1], [0, .02]], I.white, { seg: 10, fine: true }) } S.wall(0, 0, w, d, 0, 1) }) }
export function range(S, x, y, z, n, rnd) {
  // a cooking island n plates long, pots on it, its hood over it
  S.at(x, y, z, 0, () => {
    const w = n * .8; S.box(0, 0, 0, w, .88, 1.7, I.steel); S.box(0, .88, 0, w, .03, 1.7, I.dark); S.wall(0, 0, w, 1.7, 0, .91)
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
// (clear glass, what is in it up to a third or so)
const CLEAR = { ...I.white, r: 196, g: 220, b: 226, gloss: 245, glow: 26 }
export function flask(S, x, y, z, k) {
  const p = GLASS[k % 6], o = { seg: 12, fine: true }, m = k % 5
  if (m === 0) { S.lathe(x, y, z, [[.068, 0], [.072, .012], [.048, .07], [0, .07]], p, o); S.lathe(x, y, z, [[.048, .07], [.019, .14], [.018, .2], [.024, .205], [.024, .212], [.015, .212]], CLEAR, o) }
  else if (m === 1) { S.lathe(x, y, z, [[.05, 0], [.052, .01], [.052, .07], [0, .07]], p, o); S.lathe(x, y, z, [[.052, .07], [.052, .14], [.056, .145], [.049, .145], [.048, .075]], CLEAR, o) }
  else if (m === 2) { S.lathe(x, y, z, [[.02, .012], [.058, .04], [.066, .075], [0, .075]], p, o); S.lathe(x, y, z, [[.066, .075], [.05, .115], [.02, .14], [.018, .22], [.024, .225], [.014, .225]], CLEAR, o); S.lathe(x, y, z, [[.045, 0], [.045, .012], [.03, .02]], I.dark, o) }
  else if (m === 3) { S.lathe(x, y, z, [[.045, 0], [.045, .008], [.02, .014], [.02, .1 + k % 4 * .03], [0, .1 + k % 4 * .03]], p, o); S.lathe(x, y, z, [[.02, .1], [.02, .27], [.027, .275], [.017, .275]], CLEAR, o) }
  else { S.lathe(x, y, z, [[.042, 0], [.045, .01], [.045, .12], [.018, .15], [.018, .16]], k % 2 ? GLASS[5] : p, o); S.lathe(x, y, z, [[.023, .16], [.023, .19], [0, .19]], k % 3 ? I.black : I.red, o); S.lathe(x, y, z, [[.0465, .035], [.0465, .09]], I.paper, o) }
}
export function bench(S, x, y, z, a, len, rnd) {
  S.at(x, y, z, a, () => {
    S.box(0, 0, 0, len, .86, 1.3, I.panel); S.box(0, .86, 0, len + .1, .05, 1.5, I.dark); S.wall(0, 0, len, 1.5, 0, .91); for (let u = -len / 2 + .4; u < len / 2; u += .8) for (const e of [-1, 1]) { S.box(u, .12, e * .66, .72, .66, .02, I.white); S.bar(u - .1, .66, e * .69, u + .1, .66, e * .69, .02, I.dark, { fine: true }) }
    S.soft(0, 0, 0, len + .3, 1.8, { k: .5, r: .35 }); for (const e of [-1, 1]) S.box(len / 2 - .3, .912, e * .4, .34, .004, .3, I.black); S.pipe([[len / 2 - .08, .9, .4], [len / 2 - .08, 1.22, .4], [len / 2 - .28, 1.22, .4], [len / 2 - .28, 1.12, .4]], .014, I.chrome, { fine: true })
    // (gas/water service turrets with nozzles & power outlet boxes with sockets)
    for (let u = -len / 2 + .5; u < len / 2 - .6; u += 1.1) {
      const col = [I.yellow, I.blue, I.red][Math.round(u * 3 + 30) % 3]
      S.lathe(u, .91, -.12, [[.022, 0], [.022, .1], [.03, .1], [.03, .13], [0, .13]], col, { seg: 8, fine: true })
      S.bar(u, .98, -.12, u, .96, -.19, .012, I.brass, { fine: true })
      S.rbox(u + .3, .91, .12, .16, .09, .055, .01, I.white, { n: 1, fine: true })
      for (const o of [-.038, .038]) S.lathe(u + .3 + o, .955, .15, [[.016, 0], [0, .003]], I.dark, { axis: 'z', seg: 8, fine: true })
    }
    S.box(0, 1.79, 0, len - .5, .03, .06, I.lamp)
    for (const h of [1.35, 1.75]) S.box(0, h, 0, len - .4, .03, .36, I.steel); for (const e of [-1, 0, 1]) S.bar(e * (len / 2 - .25), .9, 0, e * (len / 2 - .25), 1.8, 0, .05, I.steel)
    for (let u = -len / 2 + .3; u < len / 2 - .2; u += .17) { const k = rnd() * 24 | 0; if (rnd() < .7) flask(S, u, 1.38, rnd.range(-.1, .1), k); if (rnd() < .6) flask(S, u, 1.78, rnd.range(-.1, .1), k + 5); if (rnd() < .42) flask(S, u, .91, rnd.range(.3, .6) * (rnd() < .5 ? 1 : -1), k + 2) }
    // (complete distillation rig on a weighted retort stand: clamped boiling flask over Bunsen burner, Liebig condenser, and receiving Erlenmeyer flask)
    const sx = -len / 4
    S.rbox(sx + .05, .91, .45, .24, .022, .16, .006, I.dark, { n: 1, fine: true })
    S.bar(sx, .93, .45, sx, 1.9, .45, .018, I.steel)
    S.bar(sx, 1.48, .45, sx + .12, 1.48, .45, .014, I.dark, { fine: true }); S.ring(sx + .12, 1.48, .45, .035, .012, I.dark, { seg: 10, fine: true })
    S.bar(sx, 1.12, .45, sx + .12, 1.12, .45, .014, I.dark, { fine: true }); S.ring(sx + .12, 1.12, .45, .07, .012, I.dark, { seg: 12, fine: true })
    S.lathe(sx + .12, 1.07, .45, [[.03, 0], [.1, .08], [.1, .14], [.025, .22], [.025, .58]], GLASS[1], { seg: 12 })
    S.pipe([[sx + .12, 1.62, .45], [sx + .5, 1.4, .45], [sx + .5, 1.07, .45]], .016, GLASS[0])
    S.bar(sx + .2, 1.57, .45, sx + .42, 1.44, .45, .048, CLEAR, { fine: true })
    flask(S, sx + .5, .91, .45, 0)
    // (Bunsen burner under the boiling flask, with gas hose)
    S.lathe(sx + .12, .91, .45, [[.055, 0], [.055, .018], [.016, .025], [.016, .13], [.02, .135]], I.brass, { seg: 10, fine: true })
    S.lathe(sx + .12, 1.045, .45, [[.016, 0], [.022, .022], [0, .055]], LED[3], { seg: 8, fine: true })
    S.pipe([[sx + .12, .93, .44], [sx + .05, .92, .2], [sx + .02, .94, -.06]], .008, I.red, { seg: 4, fine: true })
    // (wooden test-tube rack with 6 colorful sample tubes)
    const rx = -len / 8
    S.rbox(rx, .91, -.45, .28, .018, .08, .004, I.birch, { n: 1, fine: true }); S.rbox(rx, 1.01, -.45, .28, .014, .08, .004, I.birch, { n: 1, fine: true })
    for (const e of [-.12, .12]) S.bar(rx + e, .92, -.45, rx + e, 1.02, -.45, .015, I.birch, { fine: true })
    for (let t = 0; t < 6; t++) {
      const tx = rx - .095 + t * .038
      S.lathe(tx, .928, -.45, [[0, 0], [.011, .01], [.011, .08 + (t % 3) * .02], [0, .08 + (t % 3) * .02]], GLASS[t % 6], { seg: 8, fine: true })
      S.lathe(tx, 1.01, -.45, [[.011, 0], [.011, .07], [.014, .073], [.009, .073]], CLEAR, { seg: 8, fine: true })
    }
    // (analytical balance with glass draft-shield enclosure, stainless pan & keypad; centrifuge with hinged lid & dial; spectrometer)
    const bx = len / 5
    S.rbox(bx, .91, -.45, .36, .1, .34, .012, I.white, { n: 1 })
    S.box(bx, .96, -.622, .16, .048, .008, LED[1], { fine: true }); S.box(bx + .11, .96, -.622, .05, .04, .008, I.dark, { fine: true })
    S.lathe(bx, 1.012, -.45, [[.075, 0], [.075, .012], [0, .012]], I.chrome, { seg: 14, fine: true })
    for (const e of [-.14, .14]) for (const q of [-.13, .13]) S.bar(bx + e, 1.01, -.45 + q, bx + e, 1.24, -.45 + q, .012, I.steel, { fine: true })
    S.rbox(bx, 1.24, -.45, .3, .016, .28, .005, I.white, { n: 1, fine: true })
    S.glass([bx - .14, 1.01, -.58], [bx + .14, 1.01, -.58], [bx + .14, 1.24, -.58], [bx - .14, 1.24, -.58])
    S.lathe(len / 3, .91, .42, [[.2, 0], [.22, .2], [.2, .22], [.14, .3], [0, .32]], I.white, { seg: 16 })
    S.lathe(len / 3, 1.11, .42, [[.224, 0], [.224, .016]], I.dark, { seg: 16, fine: true })
    S.lathe(len / 3 + .06, 1.03, .615, [[.024, 0], [.024, .016], [0, .018]], I.dark, { axis: 'z', seg: 8, fine: true })
    S.lathe(len / 3 - .06, 1.04, .615, [[.01, 0], [0, .006]], LED[1], { axis: 'z', seg: 6, fine: true })
    S.screen('spec', len / 2 - .5, 1.18, .5, .5, .32, 0); S.box(len / 2 - .5, .91, .46, .52, .45, .04, I.dark)
  })
}
export function hood(S, x, y, z, a) {
  S.at(x, y, z, a, () => {
    S.box(0, 0, 0, 1.8, .85, .9, I.panel); S.box(0, .85, 0, 1.8, .05, .9, I.dark); S.box(0, .9, -.42, 1.8, 1.6, .06, I.white)
    // (internal baffled exhaust panel, service tap turrets, and horizontal retort rod)
    S.box(0, 1.05, -.35, 1.56, 1.22, .025, I.grey, { fine: true })
    S.bar(-.76, 1.35, -.3, .76, 1.35, -.3, .016, I.steel, { fine: true })
    for (const [k, p] of [[0, I.yellow], [1, I.blue], [2, I.green]]) S.lathe(-.78, 1.08 + k * .14, -.16, [[.022, 0], [.022, .04], [0, .045]], p, { axis: 'x', seg: 8, fine: true })
    for (const e of [-1, 1]) { S.box(e * .87, .9, 0, .06, 1.6, .9, I.white); S.bar(e * .84, .9, .43, e * .84, 2.4, .43, .025, I.steel, { fine: true }) }
    S.box(0, 2.4, 0, 1.8, .5, .9, I.white); S.box(0, 2.37, 0, 1.5, .02, .3, I.lamp)
    // (sash glass with bottom chrome handle bar & overhead airflow control strip with dial & status LEDs)
    S.glass([-.84, 1.45, .43], [.84, 1.45, .43], [.84, 2.4, .43], [-.84, 2.4, .43])
    S.rbox(0, 1.43, .45, 1.64, .035, .035, .008, I.chrome, { n: 1, fine: true })
    S.rbox(.46, 2.52, .455, .64, .18, .024, .008, I.dark, { n: 1, fine: true })
    S.lathe(.24, 2.61, .47, [[.042, 0], [0, .006]], I.paper, { axis: 'z', seg: 10, fine: true })
    S.lathe(.38, 2.62, .47, [[.014, 0], [0, .008]], LED[1], { axis: 'z', seg: 6, fine: true })
    S.lathe(.46, 2.62, .47, [[.014, 0], [0, .008]], LED[0], { axis: 'z', seg: 6, fine: true })
    for (let k = 0; k < 3; k++) S.box(.56 + k * .06, 2.58, .47, .034, .055, .014, k ? I.white : I.red, { fine: true })
    S.lathe(0, 2.9, -.1, [[.2, 0], [.2, 1.3]], I.steel, { seg: 12 })
    for (let k = 0; k < 6; k++) flask(S, -.6 + k * .24, .9, -.1 + (k % 3) * .1, k * 5 + 1)
    S.wall(0, 0, 1.8, .9, 0, 2.9)
  })
}
export function microscope(S, x, y, z) {
  // (weighted base with illuminator lens, C-arm with brass coarse/fine focus knobs, mechanical stage with slide & clips, 3-objective revolving turret, and binocular eyepieces)
  S.rbox(x, y, z, .21, .048, .28, .014, I.dark, { n: 1 })
  S.lathe(x, y + .046, z + .04, [[.032, 0], [.028, .018], [0, .02]], I.lamp, { seg: 12, fine: true })
  S.lathe(x + .108, y + .024, z - .05, [[.016, 0], [.016, .012], [0, .014]], I.brass, { axis: 'x', seg: 8, fine: true })
  S.bar(x, y + .04, z - .1, x, y + .3, z - .08, .05, I.white, { cap: true })
  S.bar(x, y + .29, z - .08, x, y + .33, z + .04, .062, I.white, { cap: true })
  for (const e of [-1, 1]) {
    S.lathe(x + e * .045, y + .12, z - .085, [[.028, -.012], [.028, .012]], I.black, { axis: 'x', seg: 12, fine: true })
    S.lathe(x + e * .062, y + .12, z - .085, [[.016, -.01], [.016, .01]], I.brass, { axis: 'x', seg: 10, fine: true })
  }
  // (mechanical stage, glass specimen slide, and chrome stage clips)
  S.rbox(x, y + .13, z + .035, .15, .016, .15, .004, I.black, { n: 1 })
  S.box(x, y + .147, z + .035, .075, .003, .028, CLEAR, { fine: true })
  for (const e of [-.042, .042]) S.bar(x + e, y + .15, z - .015, x + e, y + .15, z + .035, .006, I.chrome, { fine: true })
  // (revolving nosepiece turret with 3 color-coded objective lenses)
  S.lathe(x, y + .24, z + .038, [[.042, 0], [.042, .022], [.028, .035]], I.dark, { seg: 12, fine: true })
  for (const [k, p] of [[0, I.red], [1, I.yellow], [2, I.blue]]) {
    const a = k * 2.1, ox = x + Math.sin(a) * .022, oz = z + .038 + Math.cos(a) * .022
    S.lathe(ox, y + .19, oz, [[.009, 0], [.011, .052]], I.chrome, { seg: 8, fine: true })
    S.lathe(ox, y + .208, oz, [[.012, 0], [.012, .008]], p, { seg: 8, fine: true })
  }
  // (angled binocular head and twin eyepieces)
  S.rbox(x, y + .3, z + .045, .085, .065, .085, .014, I.white, { n: 1, fine: true })
  for (const e of [-.024, .024]) {
    S.bar(x + e, y + .355, z + .065, x + e * 1.15, y + .445, z + .145, .024, I.black, { cap: true, fine: true })
    S.lathe(x + e * 1.15, y + .445, z + .145, [[.016, -.006], [.016, .012]], I.chrome, { seg: 10, fine: true })
  }
}
export { C }
