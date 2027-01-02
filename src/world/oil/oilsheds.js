// Sköldvik refinery from the inside: its working houses, open to walk into. The workshop, the fire station, the stores,
// the forge, the switchgear houses, the two outlying control rooms, the guards' house in the gate and the hut out on the
// jetty. Each is a hollow box (hull) with its front to its own +z. No DOM, no three.js.
import { BUILDINGS, NASTE_CSS } from '../refineryplan.js'
import { HOUSES, S as SCALE, X, Z } from './oilground.js'
import { Buf, PAINT as C, paint } from './oilkit.js'
import { buildVan, buildWheel } from '../../assets/oil/van.js'
import { fireEngine, letterEngine } from '../../assets/oil/fireengine.js'
import { CLOTH, I, LED, bins, board, cabinet, chair, clock, coats, coffee, exit, extinguisher, floorLamp, hang, hose, lampOn, lockers, lowTable, monitor, mug, panelLamp, pantry, part, pot, rug, shelf, sofa, table, typing } from './oilrooms.js'

const TAU = Math.PI * 2, near = { fine: true }
const WALLS = { hall: 0xb7bdbf, workshop: 0xa9aeb0, fire: 0xd8d6d0, substation: 0xb0ab9d, hut: 0x98a8b2 }
const TAG = { bg: NASTE_CSS, fg: '#ffffff', glow: .6, room: 1 }, WARN = { bg: '#e2b526', fg: '#16221d', glow: .4, room: 1 }
const NAMES = { 4: 'Verkstaden', 5: 'Brandstationen', 7: 'Ställverket', 8: 'Utrustningsförrådet', 9: 'Smedjan', 10: 'Norra kontrollen', 11: 'Södra kontrollen', 12: 'Ställverk 2' }
const big = b => b.kind === 'hall' || b.kind === 'workshop' || b.kind === 'fire'
// where they stand: { i, name, x, z, w (along x), d (along z), h (to the ceiling), flip: its front to the north }
export const SHEDS = BUILDINGS.map((b, i) => ({ i, kind: b.kind, sign: b.name, name: NAMES[i], x: X(b.x), z: Z(b.z), w: b.w * SCALE, d: b.d * SCALE * .92, h: big(b) ? 9 : 4.4, flip: Math.round((b.a ?? 0) / (Math.PI / 2)) % 4 === 2 }))
  .filter(q => q.name && !Object.values(HOUSES).some(h => h.i === q.i))
// a shed's own (x, z) in the site's metres, and the way in through its front door
export const shedAt = (s, x, z) => s.flip ? [s.x - x, s.z - z] : [s.x + x, s.z + z]
export const shedDoor = s => s.w / 2 - (s.kind === 'substation' ? 1.6 : 3)
export const shedOf = (x, z) => SHEDS.find(s => Math.abs(x - s.x) < s.w / 2 && Math.abs(z - s.z) < s.d / 2)

// ---------- the houses themselves ----------
// gates: [where along the front, open?], 5.4 m wide
function hull(s, q, { gates = [], inner = I.wall, floor = I.conc, low = null }) {
  const { w, d, h, kind } = q, W = w / 2, D = d / 2, tall = h > 6, wall = paint(WALLS[kind], .15), y = .15, door = shedDoor(q), top = y + h, eaves = tall ? h + 1 : top + .5
  s.box(0, 0, 0, w + .8, y, d + .8, C.conc); s.floor(-W - .4, -D - .4, W + .4, D + .4, y, { draw: false }); s.box(0, y, 0, w - .4, .008, d - .4, floor)
  // the walls: the outside, the inside, a band of glass between them; low: the lower part of the inside in a paint that takes dirt
  // No two of them may share a plane where it is seen, or they flicker through each other: the inside ends within the
  // outside at the corners, and so do the front's and the back's panes. The outside goes on up to the roof, past the ceiling's edge
  const band = tall ? [y + h - 1.9, y + h - 1] : [y + 1.3, y + 2.75]
  const face = (side, gaps, glazed) => {
    const lx = side === 'n' || side === 's', L = lx ? W : D, e = side === 's' || side === 'e' ? 1 : -1, off = (lx ? D : W) - .1, end = L - .2
    const slab = (a, b, y0, y1, up = y1, over = null) => { const a1 = Math.max(a, -end), b1 = Math.min(b, end); if (b - a < .02 || y1 - y0 < .02) return; const put = (o, t, p, y2, y3, u = a1, v = b1) => lx ? s.box((u + v) / 2, y2, e * o, v - u, y3 - y2, t, p) : s.box(e * o, y2, (u + v) / 2, t, y3 - y2, v - u, p); const o = y0 === over ? off + .003 : off; put(o, .2, wall, y0, up, Math.max(a, .005 - L), Math.min(b, L - .005)); const cut = low ? Math.min(y1, Math.max(y0, y + 1.5)) : y0; if (low && cut > y0) put(off - .13, .06, low, y0, cut); if (y1 > cut) put(off - .13, .06, inner, cut, y1) }
    const pt = (u, v) => lx ? [u, v, e * off] : [e * off, v, u]
    // (over the glass and the gaps the wall is one piece: where two meet side by side, a dotted line shows between them)
    const strip = glazed ? band[1] : top; if (glazed) slab(-L, L, strip, top, eaves)
    let from = -L
    for (const g of [...gaps, { at: L + 1, w: 2, h: 0 }]) {
      const b = g.at - g.w / 2, a = from
      if (b - a > .05) {
        if (glazed && b - a > 1) { slab(a, b, y, band[0]); const u = Math.max(a, -end), v = Math.min(b, end); s.glass(pt(u, band[0]), pt(v, band[0]), pt(v, band[1]), pt(u, band[1])); const n = Math.max(1, Math.round((v - u) / 1.7)); for (let k = 0; k <= n; k++) { const at = u + .04 + (v - u - .08) * k / n; s.bar(...pt(at, band[0]), ...pt(at, band[1]), .08, C.dark) } } else slab(a, b, y, strip, glazed ? strip : eaves)
        if (lx) s.wall((a + b) / 2, e * off, b - a, .34, 0, top + (tall ? 1.05 : .5)); else s.wall(e * off, (a + b) / 2, .34, b - a, 0, top + (tall ? 1.05 : .5))
      }
      // (over a gap: a hair further out, its top edge out of sight from the ground and its ends under ribs)
      if (g.h) { slab(b - .02, b + g.w + .02, y + g.h, strip, strip + .02, y + g.h); if (tall) for (const t of [b - .02, b + g.w + .02]) s.box(t, y + g.h, e * (D + .04), .12, eaves - y - g.h, .08, C.alu2, near); s.wall(g.at, e * off, g.w, .34, y + g.h, top + (tall ? 1.05 : .5)); for (const t of [b + .04, b + g.w - .04]) s.box(t, y, e * (off - .03), .08, g.h - .08, .3, C.dark); s.box(g.at, y + g.h - .08, e * (off - .03), g.w, .08, .3, C.dark) }
      from = b + g.w
    }
  }
  face('s', [...gates.map(([at]) => ({ at, w: 5.4, h: 5.5 })), { at: door, w: 1.5, h: 2.35 }].sort((a, b) => a.at - b.at), true); face('n', [], true); face('e', [], false); face('w', [], false)
  // the front: gates rolled up or down, lamps over them, a canopy over the door
  const c = kind === 'fire' ? C.red : kind === 'workshop' ? paint(0xd6802a, .3) : C.alu2, c2 = { ...c, room: 1 }
  for (const [x, open] of gates) {
    if (open) { for (const e of [-1, 1]) s.box(x + e * 2.62, y, D + .02, .14, 5.5, .1, C.dark); s.lathe(x, y + 5.78, D - .55, [[0, -2.7], [.3, -2.7], [.3, 2.7], [0, 2.7]], c2, { axis: 'x', seg: 14 }); s.box(x, y + .009, D - .2, 5.2, .004, .5, I.yellow) } else { s.box(x, y, D + .03, 5.4, 5.5, .06, c); s.box(x, y, D - .28, 5.4, 5.5, .04, c2); s.wall(x, D - .1, 5.4, .4, 0, y + 5.5); for (let v = .9; v < 5.4; v += .7) { s.box(x, v, D + .07, 5.4, .06, .03, C.dark, near); s.box(x, v, D - .305, 5.4, .05, .02, I.dark, near) } for (let k = -2; k < 3; k++) s.box(x + k * .95, y + 1.7, D - .31, .6, .35, .02, I.black) }
    s.box(x, 5.9, D + .5, .6, .14, .9, C.dark); s.lamp(x, 5.8, D + .9, 'sodium', 2); for (const e of [-3, 3]) { s.lathe(x + e, 0, D + 1.1, [[.12, 0], [.12, 1], [0, 1.08]], C.yellow, { seg: 8 }); s.post(x + e, D + 1.1, .13, 0, 1) }
  }
  s.box(door, y + 2.6, D + .85, 2.4, .12, 1.7, C.steel, { solid: true }); exit(s, door, y + 2.62, D - .28, Math.PI); s.rbox(door, y + .008, D - 1.1, 1.5, .012, 1.1, .004, I.dark, { n: 1 }); s.box(door + .82, y, D + .6, .06, 2.2, 1.1, paint(0x3b4f63, .4))
  if (tall) for (const e of [-1, 1]) { for (let x = -W + .7; x < W; x += 1.1) if (e < 0 || !gates.some(([g]) => Math.abs(x - g) < 2.9) && Math.abs(x - door) > .95) { s.box(x, .3, e * (D + .04), .12, band[0] - .4, .08, C.alu2, near); s.box(x, band[1] + .1, e * (D + .04), .12, 1.9, .08, C.alu2, near) } s.bar(-W - .4, h + 1.1, e * d * .26, W + .4, h + 1.1, e * d * .26, d * .53, C.dark, { h: .2, cap: true }); s.wall(0, e * d * .26, w + .8, d * .53, h + 1, h + 1.2) } else { s.box(-w * .2, top + .12, 0, 3, 1.48, 2.2, C.alu2, { solid: true }); s.fan(-w * .2, top + 1.7, 0, .8) }
  if (q.sign) s.sign(q.sign, tall ? 0 : -w * .12, h - (tall ? .75 : .45), D + .14, Math.min(w * .6, q.sign.length * .62), .82, 0, { bg: NASTE_CSS, fg: '#ffffff', glow: .55 })
  for (const e of [-1, 1]) s.lamp(e * (W + .2), h - .6, 0, 'sodium', 1.4, { way: [e, 0] })
  // the ceiling: sheet steel on trusses with bells of light in the tall ones, panels in the low
  s.wall(0, 0, w, d, top, top + .12); s.box(0, top, 0, w - .3, .12, d - .3, tall ? { ...I.white, tex: 255 } : I.ceil)
  if (tall) {
    const n = Math.max(2, Math.round(w / 6)); for (let k = 0; k <= n; k++) { const x = -W + .45 + (w - .9) * k / n; s.bar(x, y + h - .12, -D + .3, x, y + h - .12, D - .3, .16, I.steel, { h: .1 }); s.bar(x, y + h - .85, -D + .3, x, y + h - .85, D - .3, .12, I.steel, { h: .1 }); const m = Math.round(d / 1.6); for (let j = 0; j < m; j++) { const a = -D + .3 + (d - .6) * j / m, b = -D + .3 + (d - .6) * (j + 1) / m; s.bar(x, y + h - (j % 2 ? .12 : .85), a, x, y + h - (j % 2 ? .85 : .12), b, .05, I.steel) } for (const e of [-1, 1]) s.box(x, y, e * (D - .32), .24, h, .2, I.steel) }
    for (let k = 0; k < n; k++) for (const v of d > 16 ? [-.28, .28] : [0]) { const x = -W + .45 + (w - .9) * (k + .5) / n, z = v * d; s.bar(x, y + h, z, x, y + 7.75, z, .03, I.black); s.lathe(x, y + 7.2, z, [[.34, 0], [.3, .16], [.12, .4], [.1, .58], [0, .6]], I.grey, { seg: 16 }); s.lathe(x, y + 7.21, z, [[.31, 0], [0, -.02]], I.lamp, { seg: 14 }); s.soft(x, y + .012, z, 7, 7, { light: .34, k: 0, r: 3.4 }) }
    s.pipe([[-W + .6, y + 6.4, -D + .55], [W - .6, y + 6.4, -D + .55]], .07, I.red); s.pipe([[-W + .6, y + 6.1, -D + .5], [W - .6, y + 6.1, -D + .5]], .04, I.blue); s.lathe(0, y + 6.9, -D + .9, [[0, -W + .6], [.3, -W + .6], [.3, W - .6], [0, W - .6]], I.chrome, { axis: 'x', seg: 14 })
  } else for (let x = -W + 2.4; x < W - 1; x += 3.6) for (const z of d > 9 ? [-d * .23, d * .23] : [0]) panelLamp(s, x, top, z, 1.8, .5)
  // (the foot of the walls)
  for (const e of [-1, 1]) { s.fade(-W + .27, e * (D - .27), W - .27, e * (D - .27), y, .5, .3); s.fade(e * (W - .27), -D + .27, e * (W - .27), D - .27, y, .5, .3) }
}

// ---------- what stands in them ----------
const HANDS = [I.chrome, I.red, I.yellow, I.blue, I.black]
// a bench with drawers under it, a vice on it and its tools on the wall behind
function bench2(s, x, y, z, a, w, k = 0) {
  s.at(x, y, z, a, () => {
    s.rbox(0, .84, 0, w, .07, .8, .015, I.birch, { n: 1 }); for (const e of [-1, 1]) { s.rbox(e * (w / 2 - .32), 0, 0, .58, .84, .7, .015, I.blue, { n: 1 }); for (let q = 0; q < 4; q++) { s.box(e * (w / 2 - .32), .06 + q * .195, .352, .54, .18, .01, I.navy); s.box(e * (w / 2 - .32), .18 + q * .195, .365, .3, .02, .02, I.chrome, near) } } s.box(0, .2, -.05, w - 1.3, .04, .6, I.steel); s.wall(0, 0, w, .8, 0, 1); s.soft(0, 0, 0, w + .3, 1.2, { k: .5, r: .25 })
    s.box(0, 1.15, -.38, w, 1.05, .03, I.sage); for (let u = -w / 2 + .15, q = 0; u < w / 2 - .1; u += .16, q++) { const l = .18 + (q * 7 + k * 3) % 5 * .06, v = 1.95 - q % 2 * .02; if (q % 9 === 7) { s.lathe(u + .03, v - .2, -.36, [[.09, 0], [.12, 0], [.12, .02], [.09, .02]], I.orange, { axis: 'z', seg: 14, fine: true }); continue } s.box(u, v - l, -.355, .025, l, .012, I.chrome, near); s.box(u, v - l - (q % 3 ? .1 : 0), -.35, q % 3 ? .035 : .07, q % 3 ? .1 : .05, .025, HANDS[(q + k) % 5], near) }
    s.rbox(w / 2 - .5, .91, .22, .16, .14, .3, .02, I.blue, { n: 1 }); s.rbox(w / 2 - .5, 1.02, .3, .2, .09, .05, .01, I.steel, { n: 1 }); s.rbox(w / 2 - .5, 1.02, .44, .2, .09, .05, .01, I.steel, { n: 1 }); s.bar(w / 2 - .62, .98, .52, w / 2 - .38, .98, .52, .018, I.chrome, near)
    for (let q = 0; q < 5; q++) { const u = -w / 2 + .4 + q * (w - 1.4) / 5; if ((q + k) % 3 === 0) { s.rbox(u, .91, .02, .42, .2, .22, .02, I.red, { n: 1 }); s.bar(u - .12, 1.16, .02, u + .12, 1.16, .02, .02, I.black, near) } else if ((q + k) % 3 === 1) { s.lathe(u, .91, 0, [[.1, 0], [.1, .05], [.05, .06], [.05, .16], [.09, .18], [.09, .24], [0, .24]], I.steel, { seg: 14 }); s.lathe(u + .22, .91, .1, [[.035, 0], [.035, .15], [.012, .18], [0, .24]], HANDS[q % 5], { seg: 8, fine: true }) } else { s.box(u, .91, .05, .3, .005, .22, I.paper, near); mug(s, u + .22, .91, -.1, q + k) } }
  })
}
const drum = (s, x, z, p, y = .15) => { s.lathe(x, y, z, [[.29, 0], [.3, .02], [.285, .04], [.285, .28], [.3, .3], [.285, .32], [.285, .56], [.3, .58], [.285, .6], [.285, .85], [.3, .88], [.27, .87], [0, .86]], p, { seg: 20 }); s.lathe(x + .16, y + .86, z, [[.035, 0], [.035, .025], [0, .025]], I.black, { seg: 8, fine: true }); s.lathe(x, y + .35, z, [[.288, 0], [.288, .17]], I.paper, { seg: 20 }); s.soft(x, y, z, .9, .9, { k: .5, r: .3 }); s.post(x, z, .3, y, y + .9) }
const pallet = (s, x, y, z, w = 1.2, d = .8) => { for (let k = 0; k < 6; k++) s.box(x - w / 2 + .08 + k * (w - .16) / 5, y + .1, z, .11, .022, d, I.birch); for (const e of [-1, 0, 1]) s.box(x, y, z + e * (d / 2 - .06), w, .1, .09, I.birch) }
const crate = (s, x, y, z, w, h, d, p = I.birch) => { s.rbox(x, y, z, w, h, d, .01, p, { n: 1 }); for (const e of [-1, 1]) { s.box(x + e * (w / 2 - .05), y + .01, z + d / 2, .08, h - .02, .02, p, near); s.box(x, y + (e > 0 ? h - .1 : .02), z + d / 2, w, .08, .024, p, near) } }
// a trolley of drawers
const trolley = (s, x, y, z, a, p = I.red) => s.at(x, y, z, a, () => { s.rbox(0, .14, 0, .72, .8, .46, .025, p, { n: 1 }); for (let k = 0; k < 6; k++) { s.box(0, .18 + k * .125, .232, .66, .112, .008, I.dark); s.box(0, .26 + k * .125, .242, .6, .015, .014, I.chrome, near) } s.box(0, .94, 0, .7, .012, .44, I.black); for (const e of [-1, 1]) for (const q of [-1, 1]) s.lathe(e * .28, .07, q * .16, [[0, -.02], [.07, -.02], [.07, .02], [0, .02]], I.black, { axis: 'z', seg: 12 }); for (let k = 0; k < 5; k++) s.box(-.25 + k * .11, .953, .02 * (k % 3), .02, .014, .2 + k % 2 * .08, HANDS[k], near); s.soft(0, 0, 0, 1, .7, { k: .5, r: .2 }); s.wall(0, 0, .72, .46, 0, 1) })
// racking for pallets: bays of 2.7 m, three shelves, each with something on it
function racking(s, x, z, a, n, k0 = 0, y = .15) {
  s.at(x, y, z, a, () => {
    const l = n * 2.7; for (let k = 0; k <= n; k++) { const u = -l / 2 + k * 2.7; for (const e of [-.5, .5]) s.bar(u, 0, e, u, 5.4, e, .1, I.blue); for (let v = .3; v < 5; v += .9) s.bar(u, v, -.5, u, v + .9, .5, .03, I.steel, near); s.rbox(u, 0, .62, .2, .45, .06, .01, I.yellow, { n: 1 }) }
    for (let j = 0; j < 3; j++) for (let k = 0; k < n; k++) {
      const u = -l / 2 + (k + .5) * 2.7, v = j * 1.8; if (j) for (const e of [-.5, .5]) s.bar(u - 1.3, v - .06, e, u + 1.3, v - .06, e, .05, I.orange, { h: .13 })
      for (const e of [-.65, .65]) {
        const t = (j * 5 + k * 3 + (e > 0 ? 1 : 0) + k0) % 7, c = u + e; if (t === 6) continue; pallet(s, c, v, 0, 1.15, .95); const b = v + .125
        if (t === 0) { crate(s, c, b, 0, 1, .9, .85); s.box(c, b + .4, .44, .34, .2, .006, I.paper, near) } else if (t === 1) for (const g of [-.26, .26]) for (const o of [-.22, .22]) s.lathe(c + g, b, o, [[.2, 0], [.21, .02], [.2, .56], [.17, .58], [0, .58]], [I.green, I.blue][k % 2], { seg: 14 })
        else if (t === 2) for (let q = 0; q < 8; q++) { s.rbox(c + (q % 2 - .5) * .52, b + (q >> 2) * .4, ((q >> 1) % 2 - .5) * .42, .5, .39, .4, .008, { ...I.birch, r: 170, g: 130, b: 88, tex: 255 }, { n: 1 }); s.box(c + (q % 2 - .5) * .52, b + (q >> 2) * .4 + .17, .412, .5, .05, .004, I.sand, near) } else if (t === 3) { s.lathe(c, b + .45, 0, [[0, -.4], [.45, -.4], [.45, -.36], [.2, -.36], [.2, .36], [.45, .36], [.45, .4], [0, .4]], I.birch, { axis: 'x', seg: 18 }); s.lathe(c, b + .45, 0, [[.2, -.35], [.36, -.34], [.36, .34], [.2, .35]], [I.black, I.orange][k % 2], { axis: 'x', seg: 16 }) }
        else if (t === 4) for (let q = 0; q < 5; q++) s.rbox(c, b + q * .15, 0, 1, .15, .7, .06, q % 2 ? I.sand : I.paper, { n: 1, puff: .012 }); else { for (const o of [-.28, .28]) { s.lathe(c + o, b + .3, 0, [[.13, -.3], [.24, -.3], [.24, -.25], [.13, -.22], [.17, 0], [.13, .22], [.24, .25], [.24, .3], [.13, .3]], I.red, { axis: 'z', seg: 14 }); s.lathe(c + o, b + .45, 0, [[.05, 0], [.05, .25], [.15, .25], [.15, .28], [0, .28]], I.steel, { seg: 12 }) } }
      }
    }
    s.wall(0, 0, l + .1, 1.1, 0, 4.4); s.soft(0, 0, 0, l + .8, 1.9, { k: .6, r: .45 })
  })
}
const VAN = () => [...buildVan({ low: true }).body].filter(Boolean), model = b => ({ main: b, fine: new Buf(), softs: [], solids: [] })
// one of the firm's vans up on a lift, a wheel off
function lift(s, x, z) {
  const y = .15, up = 1.75
  s.at(x, y, z, 1, () => {
    for (const b of VAN()) s.stamp(model(b), 0, up, 0, 0); const wheel = model(buildWheel()); for (const [u, e] of [[1.72, 1], [-1.5, 1], [-1.5, -1]]) s.stamp(wheel, u, up + .1, e * .84, e > 0 ? 0 : Math.PI, { solid: false })
    for (const e of [-1, 1]) { s.rbox(.1, 0, e * 1.75, .5, 4, .3, .02, I.yellow, { n: 1 }); s.box(.1, 0, e * 1.72, .9, .03, .8, I.steel); s.rbox(.1, up - .3, e * 1.5, .4, .7, .22, .02, I.dark, { n: 1 }); for (const q of [-1, 1]) { s.bar(.1, up - .12, e * 1.45, .1 + q * 1.15, up - .12, e * .75, .12, I.dark, { h: .1 }); s.lathe(.1 + q * 1.15, up - .1, e * .75, [[.09, 0], [.09, .1], [0, .1]], I.black, { seg: 12 }) } s.wall(.1, e * 1.75, .5, .35, 0, 4); s.soft(.1, 0, e * 1.75, 1, .8, { k: .5, r: .25 }) }
    s.bar(.1, 4, -1.75, .1, 4, 1.75, .3, I.yellow, { h: .14 }); s.soft(-.3, 0, 0, 5, 2.4, { k: .5, r: .9 }); s.rbox(.38, 1.2, 1.8, .06, .3, .2, .02, I.dark, { n: 1 }); for (const e of [0, .12]) s.lathe(.42, 1.28 + e, 1.8, [[.03, 0], [0, .02]], e ? LED[1] : LED[0], { axis: 'x', seg: 8 })
    s.stamp(wheel, 1.6, .36, -2.7, .3, { solid: false }); s.lathe(-1, 0, 0, [[.18, 0], [.2, .02], [.03, .04], [.03, 1.2], [.28, 1.32], [.27, 1.33], [0, 1.24]], I.dark, { seg: 16 })
  })
}
// a big pump on its bed, its motor and coupling, half taken down
function pump(s, x, z, a, p = C.naste) {
  s.at(x, .15, z, a, () => {
    s.rbox(0, 0, 0, 3, .3, 1.2, .02, I.conc, { n: 1 }); s.rbox(0, .3, 0, 2.8, .12, .9, .01, I.dark, { n: 1 }); s.lathe(.75, .95, 0, [[0, -.75], [.25, -.75], [.42, -.68], [.44, -.6], [.44, .45], [.36, .6], [.12, .66], [.08, .8], [0, .8]].map(([r, t]) => [r, -t]).reverse(), I.blue, { axis: 'x', seg: 22 }); for (let k = 0; k < 14; k++) { const t = k / 14 * TAU; s.bar(.35, .95 + Math.cos(t) * .45, Math.sin(t) * .45, 1.25, .95 + Math.cos(t) * .45, Math.sin(t) * .45, .02, I.blue, { h: .05, fine: true }) } s.box(.8, 1.36, 0, .4, .22, .34, I.blue)
    s.lathe(-.3, .95, 0, [[0, -.25], [.07, -.25], [.07, -.1], [.18, -.1], [.18, .1], [.07, .1], [.07, .25], [0, .25]], I.chrome, { axis: 'x', seg: 16 }); s.lathe(-.95, .95, 0, [[0, -.36], [.3, -.36], [.52, -.22], [.55, 0], [.5, .22], [.2, .36], [.1, .46], [0, .46]], p, { axis: 'x', seg: 24 }); s.lathe(-1, 1.35, 0, [[.2, 0], [.2, .4], [.34, .4], [.34, .48], [.17, .48], [.17, .3], [0, .3]], p, { seg: 18 }); for (let k = 0; k < 8; k++) s.lathe(-1 + Math.cos(k * TAU / 8) * .28, 1.83, Math.sin(k * TAU / 8) * .28, [[.025, 0], [.025, .03], [0, .03]], I.chrome, { seg: 6, fine: true })
    s.soft(0, 0, 0, 3.5, 1.8, { k: .55, r: .35 }); s.wall(0, 0, 3, 1.2, 0, .42); s.wall(0, 0, 2.8, .9, 0, 1.42, { along: 'x' })
  })
}
const cones = (s, x, z, n) => { for (let k = 0; k < n; k++) { s.rbox(x + k * .55, .15, z, .34, .03, .34, .01, I.black, { n: 1 }); s.lathe(x + k * .55, .17, z, [[.14, 0], [.1, .2], [.03, .5], [0, .51]], I.orange, { seg: 14 }); s.lathe(x + k * .55, .17, z, [[.103, .2], [.075, .32]], I.white, { seg: 14 }) } }

function workshop(s, q, rnd) {
  const { w, d } = q, W = w / 2, D = d / 2, y = .15
  // marks on the floor; a van on the lift, a pump on trestles, one taken down
  for (const x of [-9, 9]) { for (const e of [-3.1, 3.1]) s.box(x + e, y + .009, 1.4, .1, .004, d - 7, I.yellow); s.box(x, y + .009, -D + 4.95, 6.3, .004, .1, I.yellow) }
  lift(s, -9, 1.5); pump(s, 7.4, 2.4, 1); pump(s, 11.2, .4, 1, I.red); s.rbox(9.4, y, 5.2, 1.5, .5, .9, .02, I.steel, { n: 1 }); s.lathe(9.4, y + .78, 5.2, [[0, -.6], [.06, -.6], [.06, -.2], [.26, -.16], [.26, .16], [.06, .2], [.06, .6], [0, .6]], I.chrome, { axis: 'x', seg: 20 }); s.wall(9.4, 5.2, 1.5, .9, y, y + .5); s.soft(9.4, y, 5.2, 1.9, 1.3, { k: .5, r: .25 })
  // the travelling crane, a gearbox on its hook
  for (const z of [-D + .8, D - .8]) s.bar(-W + .5, y + 6.8, z, W - .5, y + 6.8, z, .25, I.yellow, { h: .4 }); for (const e of [-.45, .45]) s.bar(2 + e, y + 7.2, -D + .8, 2 + e, y + 7.2, D - .8, .22, I.yellow, { h: .5 }); s.rbox(2, y + 7.45, 1, 1.5, .5, 1.3, .04, I.dark, { n: 1 }); s.bar(2, y + 3.4, 1, 2, y + 7.4, 1, .04, I.black); s.rbox(2, y + 3, 1, .26, .45, .2, .05, I.yellow, { n: 1 }); s.pipe([[2, y + 3.05, 1], [2, y + 2.78, 1], [2.13, y + 2.7, 1], [2.17, y + 2.85, 1]], .03, I.black); for (const e of [-1, 1]) s.bar(2.05, y + 2.72, 1, 2 + e * .45, y + 1.95, 1, .025, I.steel); s.rbox(2, y + 1.15, 1, 1.2, .8, .7, .1, I.sage, { n: 2 }); s.lathe(2, y + 1.5, 1, [[0, -.95], [.07, -.95], [.07, -.62], [.26, -.6], [.26, .6], [.07, .62], [.07, .95], [0, .95]], I.steel, { axis: 'x', seg: 16 }); s.soft(2, y, 1, 1.8, 1.4, { k: .5, r: .6 }); s.wall(2, 1, 1.3, .8, y + 1, y + 2.4)
  s.sign('MAX 5 TON', 2 - .57, y + 7.2, 4.6, 1.6, .36, -Math.PI / 2, WARN)
  // benches along the back, a lathe, a drill, where it is ground
  bench2(s, -14.4, y, -D + .72, 0, 5, 0); bench2(s, -8.9, y, -D + .72, 0, 5, 2); bench2(s, 12.6, y, -D + .72, 0, 4.6, 1); for (const [x, a] of [[-12.4, 0], [-6.2, 0], [5.2, 1], [13.4, 3]]) trolley(s, x, y, a ? 2.6 : -6.4, a, [I.red, I.blue][Math.abs(x | 0) % 2])
  // metal lathe: 3-jaw chuck, tool post, leadscrew, carriage apron handwheels, headstock gearbox levers, tailstock quill & chip tray
  s.at(-1.2, y, -D + 1.4, 0, () => {
    s.rbox(0, 0, 0, 3.6, .55, .8, .03, I.sage, { n: 1 }); s.rbox(0, .55, 0, 3.4, .25, .5, .03, I.sage, { n: 1 })
    // (recessed steel chip pan with curled steel & brass shavings)
    s.box(.2, .555, .05, 2.2, .03, .62, I.dark, near)
    for (let k = 0; k < 12; k++) s.ring(-.45 + k * .15, .59, .06 + (k % 3 - 1) * .12, .035, .008, k % 3 ? I.chrome : I.brass, { seg: 6, fine: true })
    // (headstock with speed-selector levers, oil sight glass, and 3-jaw stepped chuck)
    s.rbox(-1.35, .55, 0, .9, .85, .75, .05, I.sage, { n: 2 })
    s.box(-1.35, 1.04, .38, .48, .22, .016, I.dark, near); s.lathe(-1.55, .92, .38, [[.024, 0], [0, .008]], I.yellow, { axis: 'z', seg: 8, fine: true })
    for (const [u, a] of [[-1.5, .18], [-1.32, -.12], [-1.14, .24]]) { s.bar(u, 1.15, .38, u + a * .22, 1.32, .45, .016, I.chrome, near); s.lathe(u + a * .22, 1.32, .45, [[0, -.024], [.024, 0], [0, .024]], u < -1.4 ? I.red : I.black, { seg: 8, fine: true }) }
    s.lathe(-.85, 1.1, 0, [[0, 0], [.24, 0], [.24, .12], [.1, .14], [0, .14]], I.chrome, { axis: 'x', seg: 20 })
    for (let k = 0; k < 3; k++) { const t = k * TAU / 3 + .4; s.rbox(-.72, 1.1 + Math.cos(t) * .14, Math.sin(t) * .14, .1, .065, .065, .008, I.dark, { n: 1, fine: true }) }
    // (turned steel workpiece, longitudinal leadscrew & feed rod, and bed ways)
    s.lathe(.1, 1.1, 0, [[0, -.85], [.07, -.85], [.07, -.1], [.048, -.08], [.048, .8], [0, .85]], I.steel, { axis: 'x', seg: 14 })
    for (const h of [.65, .72]) s.lathe(.3, h, .29, [[0, -1.2], [.016, -1.2], [.016, 1.3], [0, 1.3]], I.chrome, { axis: 'x', seg: 8, fine: true })
    // (tailstock with quill barrel, locking lever, and rear handwheel)
    s.rbox(1.35, .8, 0, .5, .45, .35, .05, I.sage, { n: 1 }); s.lathe(1.06, 1.1, 0, [[.045, -.14], [.045, .14]], I.chrome, { axis: 'x', seg: 10, fine: true })
    s.lathe(1.64, 1.1, 0, [[.12, -.02], [.14, 0], [.12, .02], [.1, 0]], I.chrome, { axis: 'x', seg: 14, fine: true }); s.bar(1.64, 1.1, -.12, 1.64, 1.1, .12, .016, I.chrome, near)
    // (carriage apron, cross-slide, turret tool post with cutting bit, twin handwheels & gooseneck work lamp)
    s.rbox(.3, .54, .34, .56, .34, .16, .015, I.sage, { n: 1, fine: true })
    s.rbox(.3, .8, .2, .5, .12, .5, .02, I.dark, { n: 1 })
    s.rbox(.25, .92, .12, .18, .18, .18, .014, I.steel, { n: 1, fine: true }); s.bar(.25, 1.06, .12, .14, 1.08, .04, .022, I.brass, { cap: true, fine: true })
    s.lathe(.14, .72, .45, [[.11, 0], [.13, .02], [.11, .04]], I.chrome, { axis: 'z', seg: 14 }); s.bar(.14, .72, .45, .24, .72, .52, .014, I.black, near)
    s.lathe(.46, .88, .48, [[.07, 0], [.085, .02], [.07, .04]], I.chrome, { axis: 'z', seg: 12, fine: true })
    s.lathe(-.4, .55, -.3, [[.065, 0], [.065, .03], [.032, .04], [0, .04]], I.dark, { seg: 10, fine: true })
    s.pipe([[-.4, .57, -.3], [-.4, 1.42, -.3], [-.2, 1.9, -.2], [.1, 1.6, 0]], .02, I.black); s.lathe(.1, 1.52, 0, [[.08, 0], [.03, .12], [0, .13]], I.dark, { seg: 12 }); s.lathe(.1, 1.522, 0, [[.068, 0], [0, .006]], I.lamp, { seg: 10, fine: true })
    s.soft(0, 0, 0, 4, 1.4, { k: .55, r: .3 }); s.wall(0, 0, 3.6, .8, 0, .8); s.wall(-1.35, 0, .9, .75, 0, 1.4)
  }); s.spot('lathe', -1.2, y, -D + 2.7, 'Titta', 1.5)
  // pillar drill press: belt housing cover, chuck & twist bit, table crank, bolted drill vise with workpiece, safety shield & starter switch box
  s.at(3, y, -D + 1.1, 0, () => {
    s.rbox(0, 0, 0, .7, .08, .9, .02, I.dark, { n: 1 }); s.lathe(0, .08, -.2, [[.09, 0], [.09, 2]], I.steel, { seg: 16 })
    s.rbox(0, .95, .1, .6, .06, .6, .015, I.steel, { n: 1 }); s.lathe(0, .86, -.2, [[.115, 0], [.115, .16]], I.sage, { seg: 14, fine: true }); s.bar(.11, .94, -.2, .22, .94, -.12, .018, I.chrome, near)
    // (cast-iron drill vise clamped on the table with a steel plate inside)
    s.rbox(0, 1.01, .28, .26, .09, .24, .01, I.blue, { n: 1, fine: true }); s.box(0, 1.07, .28, .18, .04, .05, I.steel, near); s.bar(0, 1.05, .4, 0, 1.05, .5, .014, I.chrome, near)
    s.rbox(0, 1.6, .05, .34, .44, .85, .06, I.sage, { n: 2 }); s.rbox(0, 1.98, .05, .38, .18, .9, .05, I.dark, { n: 2, fine: true })
    // (magnetic green/red starter switch box on left side of head)
    s.rbox(-.2, 1.72, .28, .06, .18, .12, .01, I.dark, { n: 1, fine: true })
    s.lathe(-.232, 1.84, .28, [[.018, 0], [0, .014]], LED[1], { axis: 'x', seg: 8, fine: true })
    s.lathe(-.232, 1.78, .28, [[.022, 0], [0, .018]], I.red, { axis: 'x', seg: 8, fine: true })
    // (spindle, 3-jaw chuck, twist bit, clear protective shield, and 3-spoke quill feed wheel with ball grips)
    s.lathe(0, 1.24, .35, [[0, 0], [.009, 0], [.009, .13], [.042, .15], [.048, .24], [.05, .36]], I.chrome, { seg: 12 })
    s.glass([-.11, 1.26, .48], [.11, 1.26, .48], [.11, 1.54, .48], [-.11, 1.54, .48]); s.bar(-.11, 1.54, .48, .11, 1.54, .48, .014, I.yellow, near)
    for (let k = 0; k < 3; k++) { const t = k * TAU / 3; s.bar(.2, 1.75, .3, .2, 1.75 + Math.cos(t) * .22, .3 + Math.sin(t) * .22, .02, I.chrome); s.lathe(.2, 1.75 + Math.cos(t) * .23, .3 + Math.sin(t) * .23, [[0, -.022], [.022, 0], [0, .022]], I.black, { seg: 8, fine: true }) }
    s.soft(0, 0, 0, 1.1, 1.3, { k: .5, r: .25 }); s.wall(0, 0, .7, .9, 0, 2.1)
  })
  shelf(s, 5.6, y, -D + .7, 0, 2.4, 2.4, rnd, true, I.blue); shelf(s, 8.2, y, -D + .7, 0, 2.4, 2.4, rnd, true, I.blue)
  // oil in drums, tyres, bottles for the torch, the foreman's glass box
  for (let k = 0; k < 6; k++) drum(s, -W + .85 + k % 2 * .66, -6.6 + (k >> 1) * .68, [I.green, I.blue, I.green, I.red, I.green, I.yellow][k]); const tyre = model(buildWheel({ low: true })); for (let k = 0; k < 8; k++) s.stamp(tyre, -W + .75, y + .5 + (k >> 2) * .85, -2.9 + (k % 4) * .5, .12, { solid: false }); for (const v of [.12, .97]) for (const e of [-.25, .25]) s.bar(-W + .75 + e, y + v, -3.3, -W + .75 + e, y + v, -1, .05, I.blue); s.wall(-W + .75, -2.1, .8, 2.4, y, y + 1.7)
  for (const [k, p] of [[0, I.red], [1, I.green]]) s.lathe(-W + .7, y + .1, .3 + k * .3, [[.12, 0], [.13, .03], [.13, 1.15], [.05, 1.32], [.05, 1.4], [0, 1.4]], p, { seg: 16 }); s.post(-W + .7, .45, .35, y, y + 1.5); s.pipe([[-W + .75, y + 1.4, .4], [-W + 1.2, y + 1, .5], [-W + 1.15, y + .4, .8], [-W + 1, y + .06, 1.2]], .015, I.red)
  part(s, W - 5.6, 5.4, W - 5.6, D - 3.1, y, { glass: true, h: 3 }); s.box(W - 2.9, y + 3, 7.7, 5.4, .1, 4.7, I.white); part(s, W - 5.6, 5.4, W - .3, 5.4, y, { glass: true, h: 3 }); s.box(W - 2.9, y + .005, 7.7, 5.3, .01, 4.6, I.plank); for (const x of [W - 4, W - 1.8]) panelLamp(s, x, y + 3, 7.6, 1.2, .5)
  s.at(W - 2.9, y, 6.6, 0, () => { table(s, 0, 0, 0, 2, .8, I.birch); monitor(s, -.4, .755, -.15, 0, 'sheet'); monitor(s, .25, .755, -.15, -.1, 'cam'); typing(s, -.1, .755, .15, 0); mug(s, .8, .755, .1, 3) }); chair(s, W - 2.9, y, 7.5, Math.PI, 'task', CLOTH[3]); shelf(s, W - .65, y, 7.7, 3, 2.2, 2, rnd); board(s, 'schedule', W - 2.9, y + 1.8, 5.5, 0, 1.8, 1.1)
  board(s, 'poster0', -W + .31, y + 2.6, 4, Math.PI / 2, 1.3, 1.9); board(s, 'cork', -W + .31, y + 1.8, 7, Math.PI / 2, 2, 1.2, I.birch); extinguisher(s, 0, y, -D + .3); cones(s, -3, D - 1, 4); lockers(s, -13.8, y, D - .6, 2, 6, I.blue, I.low); s.sign('ORDNING OCH REDA', 0, y + 5.4, D - .33, 6, .6, Math.PI, TAG)
  s.person(-8, y, -2.6, Math.PI, 'work'); s.person(9.4, y, 3.6, 0, 'work'); s.spot('lift', -5.4, y, 1.4, 'Titta', 1.7)
}

function fire(s, q, rnd) {
  const { w, d } = q, W = w / 2, D = d / 2, y = .15, wall = paint(WALLS.fire, .15)
  s.box(W - 3.4, 0, -D + 3.4, 5.6, 21, 5.6, wall); s.wall(W - 3.4, -D + 3.4, 5.6, 5.6, 0, 21); s.box(W - 3.4, 21, -D + 3.4, 6, .8, 6, C.red, { solid: true }); s.lamp(W - 3.4, 22.6, -D + 3.4, 'red', 1.2); s.bar(W - 3.4, 21.8, -D + 3.4, W - 3.4, 22.6, -D + 3.4, .08, C.steel); s.box(W - 3.4, y, -D + 3.4, 5.66, 8.9, 5.66, I.sand); s.sign('SLANGTORN', W - 3.4, y + 3, -D + 6.26, 2.2, .4, 0, TAG); s.rbox(W - 3.4, y, -D + 6.23, 1, 2.2, .06, .01, I.red, { n: 1 })
  // two engines at their gates, a smaller one's empty place with a football goal in it
  for (const [x, no] of [[-11.2, 'SK 13'], [-3, 'SK 11']]) { s.stamp(fireEngine(), x, y, 1.6, 0); letterEngine(s, x, y, 1.6, no); for (const e of [-1.9, 1.9]) s.box(x + e, y + .009, 1.6, .1, .004, 10, I.yellow) } for (const e of [-1.9, 1.9]) s.box(5.4 + e, y + .009, 1.6, .1, .004, 10, I.yellow); s.spot('fireengine', -7.1, y, 3.4, 'Klappa', 1.8)
  for (const [a, b] of [[4, -3.2], [6.8, -3.2]]) s.lathe(a, y, b, [[.04, 0], [.04, 1.9]], I.white, { seg: 10 }); s.bar(4, y + 1.9, -3.2, 6.8, y + 1.9, -3.2, .08, I.white); for (let k = 0; k <= 12; k++) s.bar(4 + k * 2.8 / 12, y, -4, 4 + k * 2.8 / 12, y + 1.9, -3.2, .01, I.paper, near); for (let k = 0; k < 9; k++) s.bar(4, y + k * .21, -4 + k * .088, 6.8, y + k * .21, -4 + k * .088, .01, I.paper, near); s.lathe(5.7, y + .11, -.4, [[0, -.11], [.078, -.078], [.11, 0], [.078, .078], [0, .11]], I.white, { seg: 14 }); s.line(4, -3.6, 6.8, -3.6, y, y + 1.9)
  // turnout gear on its rail: trousers in their boots, coats, helmets; hoses rolled up
  s.at(-7.6, y, -D + .75, 0, () => { s.rbox(0, 1.95, 0, 14, .05, .5, .01, I.birch, { n: 1 }); for (let k = 0; k < 14; k++) { const u = -6.5 + k; if (k === 9) continue; s.rbox(u, .85, 0, .5, .95, .22, .09, I.navy, { puff: .02 }); for (const v of [.98, 1.35]) s.rbox(u, v, 0, .52, .05, .24, .02, I.yellow, { n: 1 }); s.lathe(u, 2, 0, [[.19, 0], [.17, .02], [.14, .14], [.06, .2], [0, .21]], [I.yellow, I.red, I.white][k % 5 ? 0 : k % 3], { seg: 16 }); for (const e of [-.11, .11]) { s.rbox(u + e, 0, .32, .13, .3, .15, .04, I.black, { n: 1 }); s.rbox(u + e, 0, .4, .13, .12, .32, .05, I.black, { n: 1 }); s.rbox(u + e, .26, .32, .17, .22, .19, .06, I.navy, { n: 1, puff: .01 }) } s.box(u, 1.86, .26, .4, .08, .01, I.paper, near); s.box(u + .5, 0, 0, .03, 1.95, .5, I.birch) } s.wall(0, 0, 14, .6, 0, 2); s.soft(0, 0, .15, 14.4, 1.3, { k: .5, r: .3 }) })
  s.sign('KALLE   BITTE   RAUNO   LENNART   KAJ   GUNBORG   SKIFT C', -7.6, y + 2.75, -D + .32, 11, .4, 0, TAG); for (let k = 0; k < 10; k++) { s.lathe(1.8 + k % 5 * .5, y + .5 + (k > 4 ? .8 : 0), -D + .65, [[0, -.05], [.21, -.05], [.21, .05], [0, .05]], [I.sand, I.red][k % 3 ? 0 : 1], { axis: 'z', seg: 20 }); s.lathe(1.8 + k % 5 * .5, y + .5 + (k > 4 ? .8 : 0), -D + .65, [[0, -.07], [.05, -.07], [.05, .07], [0, .07]], I.brass, { axis: 'z', seg: 10 }) } for (const v of [.24, 1.04, 1.84]) s.rbox(2.8, y + v, -D + .6, 2.8, .04, .5, .01, I.steel, { n: 1 }); s.wall(2.8, -D + .6, 2.8, .5, y, y + 1.88)
  // the pole down from nowhere, and the corner where they wait
  s.lathe(8.8, y, -D + 1.6, [[.05, 0], [.05, 9]], I.brass, { seg: 16 }); s.lathe(8.8, y, -D + 1.6, [[.6, 0], [.6, .1], [.5, .16], [0, .16]], I.navy, { seg: 24 }); s.post(8.8, -D + 1.6, .12, y, 9)
  rug(s, 11.6, y, 1.2, 5, 4.4, I.clay, I.sand); sofa(s, 14.4, y, 1.2, 3, 3, { ...I.leather }, CLOTH[4]); sofa(s, 12, y, -1.6, 0, 2.2, { ...I.leather }, CLOTH[3]); lowTable(s, 12, y, 1.2, .55, I.walnut); floorLamp(s, 14.8, y, 3.4); pantry(s, 11.6, y, D - 4, 2, 2.6, { p: I.red, top: I.birch, back: I.tiles, up: false }); s.rbox(11.6, y, D - 3.55, 2.8, 2.3, .1, .01, I.wall, { n: 1 }); s.wall(11.6, D - 3.55, 2.8, .1, y, y + 2.3)
  coats(s, W - .4, y, 6.4, 3, 2.6, rnd); board(s, 'evac', -W + .31, y + 1.8, -4, Math.PI / 2, 1, 1.4); board(s, 'sitemap2', -W + .31, y + 2.2, 0, Math.PI / 2, 3.4, 2); board(s, 'poster1', -W + .31, y + 2.2, 4, Math.PI / 2, 1.4, 2); extinguisher(s, 7, y, -D + .3); hose(s, 0, y + 1, -D + .3, 0); clock(s, 7.2, y + 3.2, -D + .32, 0); s.person(11, y, 4.6, 2.4, 'stand'); pot(s, 9.4, y, D - 1.2, 1)
}

// a yellow truck with forks
function forklift(s, x, z, a) {
  s.at(x, .15, z, a, () => { s.rbox(0, .2, -.5, 1.1, .75, 1.4, .09, I.yellow, { n: 2 }); s.rbox(0, .3, -1.12, 1.12, .8, .35, .12, I.dark, { n: 2 }); s.rbox(0, .2, .35, 1.05, .18, .7, .03, I.dark, { n: 1 }); s.rbox(0, .95, -.55, .5, .12, .5, .05, I.black, { n: 1 }); s.rbox(0, 1.05, -.8, .5, .5, .1, .04, I.black, { n: 1 }); s.bar(0, .4, .45, 0, 1.15, .2, .05, I.black); s.lathe(0, 1.15, .2, [[.16, 0], [.18, .015], [.16, .03]], I.black, { seg: 16 })
    for (const e of [-1, 1]) { for (const [z0, z1] of [[.55, .4], [-1.05, -.9]]) s.bar(e * .48, .8, z0, e * .48, 2.15, z1, .07, I.black); s.bar(e * .48, 2.15, -.95, e * .48, 2.15, .45, .07, I.black); s.bar(e * .3, .1, .82, e * .3, 2.6, .82, .1, I.dark, { h: .14 }); s.rbox(e * .24, .1, 1.45, .12, .045, 1.15, .01, I.steel, { n: 1 }); s.rbox(e * .24, .1, .92, .12, .6, .05, .01, I.steel, { n: 1 }); for (const [t, r] of [[.4, .28], [-.9, .24]]) s.lathe(e * .5, r, t, [[0, -.09], [r, -.09], [r, .09], [0, .09]], I.black, { axis: 'x', seg: 18 }); s.lathe(e * .4, 1.98, .5, [[.07, 0], [.08, .04], [0, .02]], I.lamp, { axis: 'z', seg: 12 }) }
    for (let k = 0; k < 6; k++) s.bar(-.46, 2.17, -.85 + k * .22, .46, 2.17, -.85 + k * .22, .035, I.black); for (const v of [.3, 1.5, 2.55]) s.bar(-.35, v, .82, .35, v, .82, .08, I.dark); s.lathe(0, 2.2, -.8, [[.06, 0], [.06, .1], [0, .12]], LED[2], { seg: 10 }); s.soft(0, 0, 0, 1.6, 3, { k: .55, r: .35 }); s.wall(0, -.1, 1.15, 2, 0, 2.2) })
}
function store(s, q, rnd, story = false) {
  const { w, d } = q, W = w / 2, D = d / 2, y = .15
  // racks in rows across it, an aisle along the front
  for (let k = 0; k < 9; k++) { const x = -W + 2.2 + k * 4.6; if (Math.abs(x) < 1.2) continue; racking(s, x, -2.4, 1, 4, k * 2); s.sign(String.fromCharCode(65 + k), x, y + 4.6, 3.14, .8, .8, 0, WARN) } for (const v of [4.2, 4.5]) s.box(-3, y + .009, v, w - 12, .004, .1, I.yellow)
  if (!story) { forklift(s, -18, 6.4, 1); pallet(s, -15.7, y + .1, 6.4); crate(s, -15.7, y + .23, 6.4, 1, .8, .7); s.spot('forklift', -18.2, y, 4.9, 'Tuta', 1.8) }
  forklift(s, 1, -5.2, 0)
  for (let k = 0; k < 3; k++) { pallet(s, -8 + k * 1.7, y, 7.6); crate(s, -8 + k * 1.7, y + .125, 7.6, 1.1, .7 + k * .25, .75) } for (let k = 0; k < 3; k++) s.wall(-8 + k * 1.7, 7.6, 1.2, .85, y, y + .825 + k * .25); for (let k = 0; k < 5; k++) drum(s, 5.6 + k * .7, 8.4, [I.green, I.blue, I.red][k % 3])
  // the storeman's counter: whatever one wants must be signed for
  s.rbox(20.5, y, 1.2, 6, 1.02, .7, .03, I.slats, { n: 1 }); s.rbox(20.5, y + 1.02, 1.2, 6.2, .05, .85, .015, I.birch, { n: 1 }); s.wall(20.5, 1.2, 6, .8, y, y + 1.1); s.soft(20.5, y, 1.2, 6.4, 1.3, { k: .5, r: .3 }); s.at(20.5, y + 1.07, 1.15, 2, () => { monitor(s, .6, 0, 0, 0, 'sheet'); typing(s, .6, 0, .24, 0); s.lathe(-1, 0, 0, [[.07, 0], [.07, .01], [.05, .05], [.012, .06], [0, .08]], I.brass, { seg: 14 }) }); s.screen('page0', 20.4, y + 1.076, 1.4, .3, .42, .1, Math.PI / 2 - .001); s.sign('UTLÄMNING', 20.5, y + 2.9, 1.5, 5, .45, 0, { ...TAG, double: true }); for (const e of [-2.4, 2.4]) s.bar(20.5 + e, y + 3.1, 1.48, 20.5 + e, y + 9, 1.48, .015, I.black)
  for (let k = 0; k < 3; k++) shelf(s, 18.4 + k * 2.4, y, -D + .7, 0, 2.3, 2.6, rnd, k === 1, I.blue); shelf(s, W - .7, y, -5.4, 3, 2.4, 2.6, rnd, true, I.blue); shelf(s, W - .7, y, -2.6, 3, 2.4, 2.6, rnd, true, I.blue); chair(s, 20.3, y, -.4, .2, 'task', CLOTH[2]); s.person(21.6, y, -.2, 0, 'stand'); s.spot('store', 20, y, 2.6, 'Ta en nummerlapp', 1.6)
  // helmets for everybody and one more
  s.at(W - .55, y, 6, 3, () => { for (let j = 0; j < 4; j++) { s.rbox(0, .5 + j * .42, 0, 3, .03, .4, .008, I.steel, { n: 1 }); for (let k = 0; k < 7; k++) s.lathe(-1.25 + k * .42, .53 + j * .42, 0, [[.15, 0], [.145, .03], [.11, .12], [.05, .165], [0, .17]], [I.white, I.yellow, I.green, I.red][(j + (k === 3 ? 1 : 0)) % 4], { seg: 14 }) } for (const e of [-1.5, 1.5]) s.rbox(e, 0, 0, .04, 2.3, .4, .01, I.steel, { n: 1 }); s.wall(0, 0, 3, .4, 0, 2.3) }); extinguisher(s, 0, y, -D + .3); cones(s, 8.6, 6.2, 3); board(s, 'poster2', 17.9, y + 2.2, D - .33, Math.PI, 1.3, 1.9)
}

function forge(s, q, rnd) {
  const { d } = q, W = q.w / 2, D = d / 2, y = .15
  // the hearth under its hood, coal glowing, the anvil on its block
  s.rbox(-10, y, -D + 1.9, 2.8, .85, 2, .04, { ...I.clay, tex: 80 }, { n: 1 }); s.rbox(-10, y + .85, -D + 1.9, 2.9, .1, 2.1, .02, I.dark, { n: 1 }); s.rbox(-10, y + .93, -D + 1.9, 1.5, .1, 1.1, .05, I.black, { n: 1 }); for (let k = 0; k < 46; k++) { const a = k * 2.4, r = Math.sqrt(k / 46) * .58; s.rbox(-10 + Math.cos(a) * r, y + .99 + (.6 - r) * .12, -D + 1.9 + Math.sin(a) * r * .75, .11, .08, .1, .03, k % 3 ? [LED[2], LED[0], I.black][k % 7 % 3] : I.black, { n: 1, turn: a }) } s.soft(-10, y + .96, -D + 1.9, 2.8, 2, { light: .8, k: 0, r: .9 }); s.soft(-10, y, -D + 3.6, 4, 2.6, { light: .4, k: 0, r: 1.2 }); s.bar(-10, y + 2.2, -D + 1.9, -10, y + 2.5, -D + 1.9, 2.6, I.dark, { h: 1.9 }); s.lathe(-10, y + 2.5, -D + 1.9, [[1.35, 0], [.4, 1.2], [.4, 6.5]], I.dark, { seg: 20 }); s.wall(-10, -D + 1.9, 2.9, 2.1, y, y + 1); s.bar(-9.6, y + 1.08, -D + 2.1, -8.4, y + 1.2, -D + 3.2, .04, I.steel); s.bar(-9.6, y + 1.08, -D + 2.1, -9.85, y + 1.06, -D + 1.9, .045, LED[2])
  s.lathe(-7.2, y, -D + 4, [[.36, 0], [.34, .55], [0, .56]], I.walnut, { seg: 20 }); s.rbox(-7.2, y + .56, -D + 4, .5, .1, .3, .03, I.dark, { n: 1 }); s.rbox(-7.2, y + .64, -D + 4, .26, .14, .17, .03, I.dark, { n: 1 }); s.rbox(-7.2, y + .76, -D + 4, .56, .13, .19, .015, I.steel, { n: 1 }); s.lathe(-7.48, y + .83, -D + 4, [[0, -.32], [.03, -.22], [.065, 0]], I.steel, { axis: 'x', seg: 14 }); s.post(-7.2, -D + 4, .42, y, y + 1); s.soft(-7.2, y, -D + 4, 1.1, 1.1, { k: .5, r: .35 }); s.rbox(-7.05, y + .89, -D + 4, .16, .07, .07, .01, I.black, { n: 1 }); s.bar(-7.05, y + .92, -D + 4, -6.75, y + .92, -D + 4.3, .025, I.birch); s.spot('forge', -8.4, y, -D + 4.6, 'Slå', 1.5)
  drum(s, -12.6, -D + 1.2, I.steel); bench2(s, -4.4, y, -D + .72, 0, 5, 3); bench2(s, 1, y, -D + .72, 0, 5, 1)
  // welding behind its curtains; pipe in racks, a pipe bender's table, a spool being made
  for (let k = 0; k < 9; k++) s.rbox(5.2, y + .3, -D + .6 + k * .42, .03, 2.1, .4, .01, { ...I.red, r: 150, g: 40, b: 20 }, { n: 1, turn: Math.PI / 2 + (k % 2 ? .25 : -.25) }); s.bar(5.2, y + 2.45, -D + .3, 5.2, y + 2.45, -D + 4.3, .05, I.steel); s.wall(5.2, -D + 2.3, .12, 4, y, y + 2.4); table(s, 8, y, -D + 1.8, 2.6, 1.2, I.steel); s.lathe(8, y + 1.05, -D + 1.8, [[.17, -1], [.2, -1], [.2, 1], [.17, 1]], I.dark, { axis: 'x', seg: 18 }); s.lathe(8.1, y + 1.05, -D + 1.8, [[.205, -.02], [.205, .02]], LED[2], { axis: 'x', seg: 18 }); s.rbox(10.2, y + .1, -D + 1, .5, .85, .8, .04, I.yellow, { n: 1, solid: true }); s.screen('gauges0', 10.2, y + .8, -D + 1.42, .4, .16, 0); s.pipe([[10.2, y + .5, -D + 1.4], [9.6, y + .06, -D + 2.6], [9, y + .06, -D + 2.8], [8.5, y + .9, -D + 2.3], [8.15, y + 1.3, -D + 1.95]], .02, I.black); s.lathe(7, y + .755, -D + 2.2, [[.15, 0], [.15, .1], [.1, .24], [0, .27]], I.black, { seg: 14 }); s.box(7, y + .87, -D + 2.345, .16, .08, .012, I.green)
  s.at(W - .9, y, .4, 3, () => { for (const u of [-3, 0, 3]) { s.bar(u, 0, 0, u, 3, 0, .12, I.blue); for (let j = 0; j < 4; j++) s.bar(u, .4 + j * .7, 0, u, .46 + j * .7, .65, .08, I.blue) } for (let j = 0; j < 4; j++) for (let k = 0; k < 4 - j % 2; k++) { const r = .05 + (3 - j) * .015; s.lathe(0, .5 + j * .7 + r, .12 + k * .16, [[r * .8, -3.6], [r, -3.6], [r, 3.6], [r * .8, 3.6]], [I.steel, I.grey, I.brass, I.dark][(j + k) % 4], { axis: 'x', seg: 12 }) } s.wall(0, .3, 7.2, .8, 0, 3); s.soft(0, 0, .3, 7.4, 1.2, { k: .5, r: .3 }) })
  for (const e of [-1.4, 1.4]) { s.bar(e - .3, y, 2, e, y + .8, 2, .08, I.yellow); s.bar(e + .3, y, 2, e, y + .8, 2, .08, I.yellow) } s.pipe([[-2.6, y + 1, 2], [.9, y + 1, 2], [.9, y + 1, 3.4], [.9, y + 2.1, 3.4]], .2, I.steel, { seg: 16 }); s.lathe(-2.6, y + 1, 2, [[0, -.09], [.34, -.09], [.34, 0], [.2, 0]], I.dark, { axis: 'x', seg: 20 }); s.wall(-.7, 2, 4, .5, y, y + 1.3); s.wall(.9, 2.9, .5, 1.4, y, y + 1.2); trolley(s, -4.4, y, 3.4, 0, I.blue); pump(s, 6.6, 3.2, 0, I.orange); for (let k = 0; k < 3; k++) { pallet(s, -11 + k * 1.6, y, 8); if (k < 2) crate(s, -11 + k * 1.6, y + .125, 8, 1, .6 + k * .3, .7); else for (let v = 0; v < 6; v++) s.lathe(-11 + k * 1.6, y + .2 + (v > 2 ? .17 : 0), 7.75 + v % 3 * .2, [[.07, -.55], [.09, -.55], [.09, .55], [.07, .55]], [I.steel, I.brass][v % 2], { axis: 'x', seg: 10 }) } s.wall(-9.4, 8, 4.4, .9, y, y + .35); for (const v of [0, 4]) s.box(0, y + .009, v - 1.8 - (v ? 0 : 1), 18, .004, .1, I.yellow); trolley(s, 3.6, y, 2, 1, I.red); lockers(s, -W + .55, y, 2, 1, 6, I.blue, I.low); board(s, 'poster3', -W + .31, y + 2, 6, Math.PI / 2, 1.3, 1.9); extinguisher(s, 3.9, y, -D + .3); s.person(-7.2, y, -D + 4.9, Math.PI, 'work'); s.sign('SMEDJAN', 0, y + 5.6, -D + .32, 3.4, .6, 0, TAG); shelf(s, 11.9, y, -D + .7, 0, 2, 2, rnd, true, I.blue)
}

// rows of grey cabinets that hum, and somebody's chair among them
function switchgear(s, q) {
  const W = q.w / 2, D = q.d / 2, y = .15, n = Math.floor((q.w - 3.4) / .9)
  s.box(0, y + .001, 0, q.w - .5, .012, q.d - .5, I.raised)
  for (const [z, a, m] of [[-D + 1, 0, n], [-D + 3.6, 0, n - 4]]) for (let k = 0; k < m; k++) s.at(-W + 1 + k * .9, y, z, a, () => { s.rbox(0, .08, 0, .88, 2.3, .8, .012, I.panel, { n: 1 }); s.box(0, 0, 0, .86, .08, .74, I.black); s.screen('gauges' + k % 3, 0, 2.05, .405, .74, .2, 0); s.rbox(0, 1.5, .41, .34, .3, .03, .01, I.dark, { n: 1 }); s.rbox(0, 1.6, .435, .05, .15, .04, .01, k % 5 === 2 ? I.red : I.black, { n: 1, lean: 0 }); for (const e of [-1, 0, 1]) s.lathe(e * .1, 1.88, .405, [[.022, 0], [0, .015]], LED[(k + e + 4) % 3], { axis: 'z', seg: 8, fine: true }); for (let v = 0; v < 6; v++) s.box(0, .3 + v * .06, .402, .6, .02, .006, I.dark, near); s.box(.36, 1.1, .41, .02, .2, .03, I.chrome, near); s.box(-.2, 1.2, .402, .2, .09, .004, I.yellow, near); s.wall(0, 0, .88, .8, 0, 2.4) }); s.soft(-W + .55 + n * .45, y + .013, -D + 1, n * .9 + .5, 1.4, { k: .5, r: .3 })
  for (const e of [-.15, .05, .25]) s.lathe(0, y + 3.2 + e, -D + 1, [[0, -W + .8], [.05, -W + .8], [.05, W - 1.5], [0, W - 1.5]], [I.red, I.yellow, I.blue][Math.round(e * 5 + 1)], { axis: 'x', seg: 10 }); for (let k = 0; k < n; k += 2) s.bar(-W + 1 + k * .9, y + 2.4, -D + 1, -W + 1 + k * .9, y + 3.05, -D + 1, .06, I.brass)
  s.rbox(W - 3, y + .013, D - 2.6, 2, .02, 1, .005, I.black, { n: 1 }); s.sign('LIVSFARLIG SPÄNNING', 0, y + 2.9, D - .33, 3.6, .42, Math.PI, WARN); board(s, 'evac', W - .31, y + 1.7, 0, -Math.PI / 2, .8, 1.1); table(s, -W + 1.7, y, D - .9, 1.8, .7, I.birch); lampOn(s, -W + 1, y + .755, D - .8, .4); mug(s, -W + 2.2, y + .755, D - .9, 2); s.screen('page1', -W + 1.7, y + .76, D - .95, .24, .33, 2.9, Math.PI / 2 - .001); chair(s, -W + 1.8, y, D - 1.7, .3, 'task', CLOTH[2]); extinguisher(s, W - 1.2, y, -D + .3); s.spot('switchgear', 0, y, D - 1.7, 'Lyssna', 1.6)
}

// an outlying control room: three operators' places before a wall of drawings, a kitchen, a sofa
function outpost(s, q, rnd, id) {
  const W = q.w / 2, D = q.d / 2, y = .15, z = -D + 1
  s.box(0, y + .001, 0, q.w - .5, .012, q.d - .5, { ...I.carpet, r: 60, g: 74, b: 84 })
  const n = 5; for (let k = 0; k < n; k++) { const x = -W + 2.4 + k * 2.42; s.rbox(x, y, z - .2, 2.4, 2.7, .6, .03, I.panel, { n: 1 }); s.screen('mimic' + (k + (id === 'norr' ? 0 : 3)) % 7, x, y + 1.75, z + .11, 2.26, 1.3, 0); s.screen('gauges' + k % 3, x, y + .95, z + .115, 2.26, .24, 0); s.bar(x - 1.1, y + 2.6, z + .3, x + 1.1, y + 2.6, z + .3, .07, I.black, { h: .05 }); s.bar(x - 1.06, y + 2.573, z + .3, x + 1.06, y + 2.573, z + .3, .05, I.lamp, { h: .01 }) } s.wall(-W + 7.24, z - .2, 12.1, .6, y, y + 2.7); s.soft(-W + 7.24, y + .013, z, 12.6, 1.5, { k: .5, r: .35 })
  for (let k = 0; k < 3; k++) { const x = -W + 3.4 + k * 3.7; table(s, x, y, z + 2.4, 2.4, .85, I.birch); for (const e of [-.62, 0, .62]) monitor(s, x + e, y + .755, z + 2.22, -e * .35, ['flow', 'trend', 'alarm', 'cam', 'text'][(k * 2 + Math.round(e * 2) + 2) % 5], { w: .58, h: .35 }); typing(s, x - .05, y + .755, z + 2.6, 0); mug(s, x + .85, y + .755, z + 2.6, k); chair(s, x + .1, y, z + 3.35, Math.PI + (k - 1) * .3, 'boss'); hang(s, x, y + 2.5, z + 2.5, { p: I.naste, r: .26, drop: 1.9, pool: y + .76 }) }
  pantry(s, W - .7, y, -D + 4.4, 3, 2.8, { p: I.sage, top: I.birch, back: I.tiles }); rug(s, -W + 3.6, y + .013, D - 2, 3.6, 2.6, I.naste, I.sand); sofa(s, -W + 3.4, y, D - 1, 2, 2.6, CLOTH[1], CLOTH[4]); lowTable(s, -W + 3.5, y, D - 2.4, .45, I.walnut); floorLamp(s, -W + 1.4, y, D - 1); shelf(s, 0, y, D - .7, 2, 2.2, 1.1, rnd, false, I.birch); board(s, 'schedule', -W + .31, y + 1.8, .4, Math.PI / 2, 2, 1.3); clock(s, W - .31, y + 2.8, D - 2.4, -Math.PI / 2); coats(s, W - .4, y, D - 2.2, 3, 1.8, rnd); pot(s, -W + 1, y, D - 3.2, 1); pot(s, 2.2, y, D - 1, 0); s.person(-W + 11, y, z + 3.4, Math.PI, 'work'); s.spot(id, -W + 5.2, y, z + 3.4, 'Kolla läget', 1.6)
}

const GATES = { 4: [[-9, true], [9, false]], 5: [[-11.2, false], [-3, false], [5.4, true]], 8: [[-13.2, true], [13.2, false]], 9: [[-7.2, true], [4.4, false]] }
const INNER = { workshop: { inner: I.wall, low: I.sage }, fire: { inner: I.wall, low: I.clay, floor: I.floor }, hall: { inner: I.wall, low: I.navy }, substation: { inner: I.wall }, hut: { inner: I.sand } }
export function sheds(s, rnd, story = false) {
  for (const q of SHEDS) {
    const at = fn => s.at(q.x, 0, q.z, q.flip ? 2 : 0, fn)
    s.chunk(`house${q.i}`); at(() => { hull(s, q, { gates: GATES[q.i], ...INNER[q.kind] }); if (q.kind === 'substation') for (let k = 0; k < 2; k++) yard(s, -4 + k * 6.4, q.d / 2) })
    s.chunk(`inside${q.i}`, { near: 70 }); at(() => { if (q.i === 4) workshop(s, q, rnd); else if (q.i === 5) fire(s, q, rnd); else if (q.i === 8) store(s, q, rnd, story); else if (q.i === 9) forge(s, q, rnd); else if (q.kind === 'hut') outpost(s, q, rnd, q.i === 10 ? 'norr' : 'syd'); else switchgear(s, q) })
  }
}
// a transformer in front of a switchgear house
function yard(s, x, D) {
  s.box(x, 0, D + 3.4, 3.6, 2.8, 2.4, C.green2, { solid: true }); for (let q = 0; q < 6; q++) s.box(x - 1.5 + q * .6, .4, D + 4.8, .1, 2, .5, C.green2); for (let q = 0; q < 3; q++) s.lathe(x - 1 + q, 2.8, D + 3.4, [[.16, 0], [.26, .1], [.16, .2], [.26, .3], [.16, .4], [.26, .5], [.1, .6], [.1, 1.4]], C.cream, { seg: 8 })
}

// a small house of glass on all sides, w by d on the floor at y, its door in its west side (or south): the guards', the jetty's
function cabin(s, x, y, z, w, d, h, side) {
  s.at(x, y, z, 0, () => {
    const W = w / 2, D = d / 2, wall = (lx, a, b, o) => { const m = (a + b) / 2, l = b - a, e = Math.sign(o); const end = (lx ? W : D) - .12, a1 = Math.max(a, -end), b1 = Math.min(b, end), put = (y0, y1, off, t, p) => { const [u, v] = lx || off > .1 ? [a1, b1] : [a, b], c = (u + v) / 2; if (lx) s.box(c, y0, o - e * off, v - u, y1 - y0, t, p); else s.box(o - e * off, y0, c, t, y1 - y0, v - u, p) }; put(0, 1.05, .06, .12, C.cream); put(0, 1.05, .15, .05, I.sage); put(2.35, h, .06, .12, C.cream); put(2.35, h, .15, .05, I.wall); const pt = (u, v) => lx ? [u, v, o - e * .08] : [o - e * .08, v, u]; const [a2, b2] = lx ? [a1, b1] : [a, b]; s.glass(pt(a2, 1.05), pt(b2, 1.05), pt(b2, 2.35), pt(a2, 2.35)); const n = Math.max(1, Math.round(l / 1.5)); for (let k = 0; k <= n; k++) { const u = a2 + .06 + (b2 - a2 - .12) * k / n; s.bar(...pt(u, 1), ...pt(u, 2.4), .09, C.dark) } if (lx) s.wall(m, o - e * .1, l, .24, -.2, h); else s.wall(o - e * .1, m, .24, l, -.2, h) }
    const gap = (lx, L, o) => { const c = 0; wall(lx, -L, c - .65, o); wall(lx, c + .65, L, o); const e = Math.sign(o); if (lx) s.box(c, 2.3, o - e * .08, 1.3, h - 2.3, .16, C.cream, { solid: true }); else s.box(o - e * .08, 2.3, c, .16, h - 2.3, 1.3, C.cream, { solid: true }) }
    if (side === 'w') { gap(false, D, -W); wall(true, -W, W, D) } else { wall(false, -D, D, -W); gap(true, W, D) } wall(false, -D, D, W); wall(true, -W, W, -D)
    s.box(0, 0, 0, w - .2, .012, d - .2, I.plank); s.box(0, h - .03, 0, w - .2, .03, d - .2, I.ceil); for (const e of [-1, 1]) panelLamp(s, e * w * .25, h - .03, 0, 1.4, .5); s.box(0, h, 0, w + 1, .28, d + 1, C.naste); s.lamp(0, h - .5, 0, 'warm', 1, { see: false })
  })
}
// story: Bensa's owner sits in there (oilbensa.js), with her basket where the other chair was
export function guards(s, x, y, z, rnd, story = false) {
  cabin(s, x, y, z, 9, 4.4, 3.1, 'w')
  s.chunk('guards', { near: 60 }); s.at(x, y, z, 0, () => {
    // a desk under the windows to both lanes, the cameras, the keys to it all, coffee
    for (const e of [-1, 1]) { table(s, 1.2, 0, e * 1.6, 4.6, .7, I.birch); for (let k = 0; k < 3; k++) monitor(s, -.4 + k * 1.3, .755, e * 1.72, e > 0 ? Math.PI : 0, ['cam', 'text', 'cam'][k], { w: .52, h: .3 }); typing(s, .9, .755, e * 1.42, e > 0 ? Math.PI : 0); if (!story) chair(s, .9, 0, e * .75, (e > 0 ? 0 : Math.PI) + .4, 'boss') } mug(s, 2.9, .755, 1.45, 1); lampOn(s, 3.2, .755, -1.6, .4); s.rbox(2.2, .755, -1.45, .4, .04, .3, .008, I.navy, { n: 1 })
    s.rbox(4.05, 1.1, 0, .1, .9, 1, .01, I.steel, { n: 1 }); for (let j = 0; j < 4; j++) for (let k = 0; k < 7; k++) { s.lathe(3.99, 1.88 - j * .2, -.38 + k * .125, [[.018, -.004], [.018, .004]], I.brass, { axis: 'x', seg: 8, fine: true }); s.box(3.99, 1.76 - j * .2, -.38 + k * .125, .006, .1, .014, I.brass, near) } cabinet(s, 4, 0, 0, 3, { w: 1.2, h: .9, n: 3, p: I.sage }); coffee(s, 3.98, .9, .1, 3); coats(s, -3.2, 0, -2 + .02, 0, 1.4, rnd); lockers(s, -3.1, 0, 1.75, 2, 4, I.blue, I.low); pot(s, -1.8, 0, 1.7, 3, .8); clock(s, 4.28, 2.72, 0, -Math.PI / 2); bins(s, -1.7, 0, -1.75, 0, 1)
    if (!story) s.person(-.7, 0, .55, .3, 'stand')
  })
}
// the jetty's hut, in the jetty's own frame
export function quayhut(s, x, y, z, rnd) {
  cabin(s, x, y, z, 9, 5, 3.4, 's')
  s.chunk('quayhut', { near: 60 }); s.at(x, y, z, 0, () => {
    table(s, -1.6, 0, -1.8, 4, .8, I.birch); for (let k = 0; k < 3; k++) monitor(s, -2.9 + k * 1.25, .755, -1.95, 0, ['flow', 'cam', 'trend'][k]); typing(s, -1.7, .755, -1.6, 0); chair(s, -1.6, 0, -.8, Math.PI + .2, 'boss'); s.rbox(1.6, 0, -1.9, 1.5, 1, .8, .04, I.panel, { n: 1, solid: true }); s.screen('gauges1', 1.6, .8, -1.49, 1.3, .24, 0); s.lathe(1.6, 1.02, -1.9, [[.2, 0], [.2, .2], [.17, .22], [0, .22]], I.brass, { seg: 18 }); s.lathe(1.2, 1, -1.8, [[.05, 0], [.06, .02], [.02, .05], [.02, .2], [.07, .3], [.06, .3]], I.brass, { seg: 14 })
    rug(s, 2.4, .012, .9, 2.6, 1.8, I.navy, I.sand); sofa(s, 3.7, 0, .7, 3, 2, CLOTH[0], CLOTH[3]); lowTable(s, 2.4, 0, .7, .4, I.walnut); coats(s, -4.2, 0, .6, 1, 1.8, rnd); s.lathe(-2.6, .62, 2.05, [[.22, 0], [.34, 0], [.34, .1], [.22, .1]], I.orange, { axis: 'z', seg: 20 }); shelf(s, 3.2, 0, -2.05, 0, 1.6, 1, rnd, false, I.birch); lampOn(s, .2, .755, -1.9, .4); mug(s, -.3, .755, -1.6, 2); pot(s, -3.9, 0, 1.9, 0, .8); s.person(.4, 0, -.6, 2.8, 'stand')
  })
}
