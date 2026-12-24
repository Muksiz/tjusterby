// The works fire brigade's engine at Näste, in metres: 8.4 long, its nose to +z, +x its left, the ground y = 0. Its cab is
// sheet metal (skin.js) with the windows, the grille, the lamps and the wheel arches cut out of it; behind it the body with its
// roller shutters (one is up, on the hoses and tools), the pump panel at the back, and ladders and a monitor on the roof.
// As plain arrays: a model (world/oil/oilkit.js) that oilsheds.js stamps in the fire station, and what is written on it
// (letterEngine), as stamps carry no signs. No DOM, no three.js.
import { once, paint } from '../../world/oil/oilkit.js'
import { box2, disc, poly, rounded, skin } from './skin.js'

const near = { fine: true }, TAU = Math.PI * 2
const lit = (c, gloss = .2, glow = 0, tex = null) => paint(c, gloss, { room: 1, glow, tex })
const M = {
  red: lit(0xb8201a, .86), deep: lit(0x8d1712, .7), white: lit(0xf0eee6, .7), yellow: lit(0xe2c426, .5, .06), black: lit(0x0d0f11, .5), rubber: lit(0x17191b, .1), under: lit(0x121415, .05), plastic: lit(0x23272a, .3),
  glass: lit(0x10191f, 1), chrome: lit(0xcdd3d6, .95), steel: lit(0x9ba3a7, .65, 0, 'brushed'), alu: lit(0xb4babc, .55), tread: lit(0x8a9194, .45), bowl: lit(0x7d878b, .9), lens: lit(0xf2f6f4, .9, .12), amber: lit(0xd87a12, .8, .08), tail: lit(0xb01810, .8, .1),
  blue: lit(0x2a6bff, .9, .35), hose: lit(0xd8cba6, .1), hoseRed: lit(0xa8261c, .15), brass: lit(0xc29a4a, .8), inside: lit(0x4a5054, .2), wood: lit(0xa87b4d, .3), green: lit(0x1f7a46, .4), dial: lit(0xf4f2ea, .3, .15), orange: lit(0xd9702a, .4),
}
// half its width, its wheels, the cab from its back to its nose, the body behind it, the sill and the roof
const HW = 1.22, WHEELS = [2.75, -1.75], R = .52, CAB = [1.62, 4.08], BODY = [-3.55, 1.5], SILL = .5, TOP = 2.86, ROOF = 2.98

// ----- the cab: one sheet round it, from its left back corner past the nose to its right -----
const PLAN = rounded([[HW, CAB[0], 0], [HW, CAB[1], .34], [-HW, CAB[1], .34], [-HW, CAB[0], 0]]), LEN = PLAN.length
const _p = [0, 0], _a = [0, 0], _b = [0, 0]
// how far in it leans at a height: the windscreen rakes back, the top edge is rounded over to the roof
function lean(y) { const e = Math.max(0, y - (TOP - .16)) / .16; return Math.max(0, y - 1.5) * .045 + (1 - Math.sqrt(Math.max(0, 1 - e * e))) * .16 + Math.max(0, .75 - y) * .06 }
function around(u, y, d = 0) {
  PLAN.pos(u, _p); PLAN.pos(u - .02, _a); PLAN.pos(u + .02, _b)
  const tx = _b[0] - _a[0], tz = _b[1] - _a[1], l = Math.hypot(tx, tz) || 1, k = lean(y) + d
  // (it goes round from +x by the nose to -x: inwards is to its right)
  return [_p[0] - tz / l * k, y, _p[1] + tx / l * k]
}
const MID = LEN / 2, sideU = z => z - CAB[0]
// both its sides at once: how far back from the nose's middle, and z along the flank
const mirrored = f => (u, y) => f(Math.min(u, LEN - u), y)

function cab(s, buf) {
  const flat = MID - HW, wind = box2(MID, 2.06, HW - .1, .47, .1), door = poly([[sideU(2.2), .92], [sideU(2.2), 2.62], [sideU(3.62), 2.62], [sideU(3.78), 1.6], [sideU(3.78), .92]], .02)
  const window = mirrored(poly([[sideU(2.36), 1.62], [sideU(2.36), 2.46], [sideU(3.5), 2.46], [sideU(3.64), 1.62]], .05)), crew = mirrored(box2(sideU(1.9), 2.04, .17, .42, .05))
  const arch = mirrored(disc(sideU(WHEELS[0]), R, .64)), gap = f => (u, y) => Math.abs(mirrored(f)(u, y)) - .007
  const lamps = (u, y) => box2(flat + .1, .98, .24, .13, .05)(MID - Math.abs(u - MID), y), grille = box2(MID, 1.3, .74, .15, .04)
  skin(buf, { surf: around, u: [0, LEN, 62], v: [SILL, TOP, 24], zones: [
    { f: arch, p: null, lip: M.under, deep: .22 },
    { f: wind, p: M.glass, sink: .022, lip: M.black }, { f: (u, y) => wind(u, y) - .035, p: M.black },
    { f: window, p: M.glass, sink: .018, lip: M.rubber }, { f: (u, y) => window(u, y) - .02, p: M.black }, { f: crew, p: M.glass, sink: .018, lip: M.rubber }, { f: (u, y) => crew(u, y) - .02, p: M.black },
    { f: gap(door), p: M.black }, { f: grille, p: M.under, sink: .07, lip: M.black }, { f: lamps, p: M.bowl, sink: .07, lip: M.black },
    { f: (_, y) => y - .74, p: M.white }, { f: (u, y) => Math.max(Math.abs(y - 1.0) - .075, HW + .08 - Math.abs(u - MID)), p: M.yellow },
  ], rest: M.red })
  // its back and roof, and a hatch in it
  s.rbox(0, SILL + .1, CAB[0] + .06, HW * 2 - .1, TOP - SILL - .2, .1, .03, M.red, { n: 1 }); s.rbox(0, TOP - .05, (CAB[0] + CAB[1]) / 2 - .1, HW * 2 - .5, .12, 2.1, .05, M.white); s.rbox(0, TOP + .06, 2.3, .7, .05, .6, .02, M.plastic, { n: 1 })
  // the nose: slats and the badge, the lamps, the bumper with its fog lamps, winch and plate, the step under the windscreen
  for (let k = 0; k < 5; k++) s.rbox(0, 1.175 + k * .055, 4.045, 1.42, .018, .04, .008, k === 2 ? M.chrome : M.plastic, { n: 1 })
  s.lathe(0, 1.3, 4.085, [[.09, -.03], [.1, 0], [.085, .014], [0, .018]], M.chrome, { axis: 'z', seg: 20 })
  s.rbox(0, .44, 4.12, 2.42, .34, .26, .07, M.white); s.rbox(0, .39, 4.1, 2.3, .07, .2, .02, M.plastic, { n: 1 }); s.rbox(0, .79, 4.2, 1.5, .03, .14, .01, M.tread, { n: 1 })
  s.rbox(0, .52, 4.25, .62, .16, .03, .01, M.black, { n: 1 }); s.lathe(0, .6, 4.24, [[0, -.2], [.045, -.2], [.045, .2], [0, .2]], M.steel, { axis: 'x', seg: 12 }); s.rbox(0, .545, 4.268, .52, .11, .012, .004, M.dial, { n: 1 })
  for (const e of [-1, 1]) {
    for (const [x, r] of [[.93, .095], [.72, .075]]) { s.lathe(e * x, .98, 4.02, [[r * .3, -.03], [r * .8, 0], [r, .035], [r * 1.06, .035]], M.chrome, { axis: 'z', seg: 18 }); s.lathe(e * x, .98, 4.02, [[r * .98, .03], [r * .6, .045], [0, .05]], M.lens, { axis: 'z', seg: 18 }) }
    s.rbox(e * 1.13, .9, 3.95, .06, .16, .1, .025, M.amber, { n: 1 }); s.lathe(e * .86, .6, 4.25, [[.075, -.02], [.075, .01], [.06, .018], [0, .022]], M.lens, { axis: 'z', seg: 14 }); s.rbox(e * .52, .57, 4.27, .05, .1, .06, .02, M.deep, { n: 1 })
    // the wipers, parked across the glass
    s.pipe([[e * .1, 1.56, 4.07], [e * .42, 1.63, 4.07], [e * .8, 1.6, 4.06]], .012, M.black, { fine: true }); s.bar(e * .3, 1.61, 4.075, e * .96, 1.615, 4.055, .016, M.black, near)
    // the doors: handles, steps with their treads, grab rails, the mirrors on their arms
    s.rbox(e * 1.225, 1.42, 2.36, .035, .05, .2, .015, M.chrome, { n: 1 }); s.rbox(e * 1.222, 1.39, 2.36, .012, .1, .26, .005, M.black, { n: 1 })
    s.rbox(e * 1.14, .38, 3.62, .2, .05, .52, .015, M.tread, { n: 1 }); s.rbox(e * 1.12, .36, 1.95, .24, .05, .5, .015, M.tread, { n: 1 }); for (const z of [1.72, 2.18]) s.bar(e * 1.12, .38, z, e * 1.12, .56, z, .03, M.plastic)
    s.pipe([[e * 1.2, 1.3, 2.13], [e * 1.27, 1.34, 2.13], [e * 1.25, 2.2, 2.13], [e * 1.17, 2.24, 2.13]], .016, M.yellow, { seg: 6 }); s.pipe([[e * 1.19, 1.75, 3.86], [e * 1.27, 1.78, 3.88], [e * 1.23, 2.3, 3.82], [e * 1.14, 2.34, 3.8]], .016, M.yellow, { seg: 6 })
    s.pipe([[e * 1.12, 2.55, 3.8], [e * 1.36, 2.56, 4.1], [e * 1.42, 2.4, 4.16], [e * 1.42, 1.7, 4.16], [e * 1.16, 1.66, 3.92]], .018, M.black, { seg: 6 })
    s.rbox(e * 1.42, 1.98, 4.13, .22, .42, .09, .035, M.plastic, { n: 1 }); s.box(e * 1.42, 2.01, 4.08, .17, .36, .006, M.chrome); s.rbox(e * 1.42, 1.74, 4.13, .2, .18, .09, .03, M.plastic, { n: 1 }); s.box(e * 1.42, 1.765, 4.08, .15, .13, .006, M.chrome)
    s.rbox(e * 1.2, 1.12, 3.86, .03, .05, .1, .012, M.amber, { n: 1 })
    // the arch over the front wheel
    archRing(s, e, WHEELS[0], .64)
  }
  // the light bar over the windscreen: blue domes, the speaker between them; blue flashers in the grille
  s.rbox(0, TOP + .06, 3.55, 1.9, .05, .34, .02, M.plastic, { n: 1 }); for (const e of [-1, 1]) { s.rbox(e * .66, TOP + .11, 3.55, .56, .17, .3, .06, M.blue); s.rbox(e * .55, 1.12, 4.075, .16, .05, .02, .008, M.blue, { n: 1 }) } s.rbox(0, TOP + .11, 3.55, .7, .13, .26, .03, M.white, { n: 1 }); for (let k = 0; k < 5; k++) s.box(-.2 + k * .1, TOP + .135, 3.683, .05, .08, .006, M.black, near)
  for (const e of [-.28, .28]) { s.lathe(e, TOP + .13, 3.86, [[.025, -.3], [.03, -.05], [.085, .04]], M.chrome, { axis: 'z', seg: 14 }); s.lathe(e, TOP + .13, 3.86, [[.08, .035], [.02, -.04], [0, -.04]], M.black, { axis: 'z', seg: 14 }) }
}

// the black lip of a mudguard round a wheel, on the side e
function archRing(s, e, z, r) {
  for (let k = 0; k < 12; k++) { const a = -.12 + k / 12 * (Math.PI + .24), b = -.12 + (k + 1) / 12 * (Math.PI + .24); s.bar(e * 1.225, R + Math.sin(a) * r, z + Math.cos(a) * r, e * 1.225, R + Math.sin(b) * r, z + Math.cos(b) * r, .07, M.rubber, { h: .045 }) }
}

// a wheel on the side e: the tyre and its tread, the rim with its holes and nuts. deep: the rear's, dished in
function wheel(s, e, z, deep) {
  const x = e * 1.04, S2 = pts => e > 0 ? pts : pts.map(([r, h]) => [r, -h]).reverse()
  s.lathe(x, R, z, S2([[.29, -.17], [.46, -.18], [.51, -.15], [R, -.1], [R, .1], [.51, .15], [.46, .18], [.33, .17], [.3, .14]]), M.rubber, { axis: 'x', seg: 24 })
  for (let k = 0; k < 30; k++) { const a = k / 30 * TAU; for (const q of [-1, 1]) s.bar(x + q * .03, R + Math.cos(a) * (R + .003), z + Math.sin(a) * (R + .003), x + q * .15, R + Math.cos(a + .09) * (R - .008), z + Math.sin(a + .09) * (R - .008), .035, M.under, { h: .014, fine: true }) }
  s.lathe(x, R, z, S2(deep ? [[.3, .15], [.27, .13], [.25, -.03], [.14, -.03], [.13, .1], [.1, .13], [0, .14]] : [[.3, .15], [.28, .12], [.25, .06], [.17, .12], [.12, .13], [.1, .19], [0, .2]]), M.white, { axis: 'x', seg: 22 })
  const d = deep ? -.02 : .1
  for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, c = Math.cos(a), t = Math.sin(a); s.lathe(x + e * d, R + c * .19, z + t * .19, S2([[.016, 0], [.016, .035], [0, .038]]), M.chrome, { axis: 'x', seg: 6, fine: true }); if (k % 2) s.rbox(x + e * (d - .02), R + c * .225 - .02, z + t * .225, .03, .04, .04, .015, M.black, { n: 1, fine: true }) }
}

// what lies in the locker that stands open, from z0 to z1 on the side e: hoses rolled up, nozzles, an extinguisher, tools
function locker(s, e, z0, z1, y0, y1) {
  const m = (z0 + z1) / 2, w = z1 - z0, x = e * .92
  s.box(e * .68, y0, m, .04, y1 - y0, w, M.inside); for (const z of [z0, z1]) s.box(x, y0, z, .5, y1 - y0, .03, M.inside)
  for (const y of [y0, y0 + .62, y0 + 1.2]) { s.box(x, y, m, .5, .03, w, M.alu); s.box(e * 1.165, y, m, .015, .07, w, M.alu) }
  for (let k = 0; k < 5; k++) { const z = z0 + .17 + k * (w - .3) / 4, p = k % 2 ? M.hose : M.hoseRed, q = pts => e > 0 ? pts : pts.map(([r, h]) => [r, -h]).reverse(); s.lathe(x, y0 + .27, z, [[.05, -.05], [.22, -.05], [.22, .05], [.05, .05]], p, { axis: 'z', seg: 18 }); for (const r of [.1, .15]) s.lathe(x, y0 + .27, z, q([[r, -.053], [r + .012, -.053]]), M.black, { axis: 'z', seg: 14, fine: true }); s.rbox(x + e * .1, y0 + .44, z, .06, .05, .09, .015, M.brass, { n: 1 }) }
  s.lathe(x, y0 + .65, z0 + .2, [[.085, 0], [.09, .03], [.09, .36], [.04, .43], [.025, .5], [0, .5]], M.hoseRed, { seg: 16 }); s.pipe([[x, y0 + 1.12, z0 + .2], [x + e * .12, y0 + 1.1, z0 + .22], [x + e * .13, y0 + .8, z0 + .24]], .012, M.black)
  for (let k = 0; k < 3; k++) { const z = z0 + .5 + k * .2; s.lathe(x + e * .22, y0 + .75, z, e > 0 ? [[.055, -.3], [.05, -.1], [.03, -.02], [.045, .04], [0, .045]] : [[0, -.045], [.045, -.04], [.03, .02], [.05, .1], [.055, .3]], k === 1 ? M.chrome : M.brass, { axis: 'x', seg: 14 }) }
  s.rbox(x, y0 + .65, z1 - .28, .36, .3, .36, .03, M.orange, { n: 1 }); s.pipe([[x - .12, y0 + .95, z1 - .28], [x - .1, y0 + 1.02, z1 - .28], [x + .1, y0 + 1.02, z1 - .28], [x + .12, y0 + .95, z1 - .28]], .014, M.black)
  s.bar(x + e * .16, y0 + 1.27, z0 + .1, x + e * .16, y0 + 1.27, z1 - .3, .035, M.wood); s.rbox(x + e * .16, y0 + 1.24, z1 - .25, .05, .1, .24, .015, M.hoseRed, { n: 1 }); s.rbox(x, y0 + 1.23, z0 + .3, .3, .16, .4, .02, M.green, { n: 1 })
  // (its shutter, rolled up over it, and a strip of light under it)
  s.lathe(e * 1.05, y1 - .08, m, [[0, -w / 2 + .02], [.1, -w / 2 + .02], [.1, w / 2 - .02], [0, w / 2 - .02]], M.steel, { axis: 'z', seg: 14 }); s.rbox(e * 1.0, y1 - .2, m, .05, .02, w - .1, .005, M.lens, { n: 1 })
}

function body(s, buf) {
  const [Z0, Z1] = BODY, mid = (Z0 + Z1) / 2, len = Z1 - Z0, LOW = .98, HIGH = 2.72
  // the lockers: where along the side; the front one on its left stands open
  // [from, to, how low it reaches: two of them stop over the wheel]
  const LOCKERS = [[Z0 + .14, -2.42, 1.24], [-2.28, -.66, 1.24], [-.52, Z1 - .12, LOW]], hole = LOCKERS.map(([a, b, y]) => box2((a + b) / 2, (y + HIGH) / 2, (b - a) / 2, (HIGH - y) / 2, .03)), arch = disc(WHEELS[1], R, .62)
  for (const e of [-1, 1]) {
    skin(buf, { surf: (z, y, d = 0) => [e * (HW - d), y, z], u: [Z0, Z1, 44], v: [SILL, ROOF - .1, 22], zones: [
      ...hole.map((f, i) => e > 0 && i === 2 ? { f, p: null, lip: M.alu, deep: .05 } : { f, p: M.steel, sink: .035, lip: M.alu }), { f: arch, p: null, lip: M.under, deep: .3 }, ...hole.map(f => ({ f: (z, y) => f(z, y) - .022, p: M.alu })),
      { f: (_, y) => Math.abs(y - .87) - .045, p: M.yellow }, { f: (_, y) => y - .74, p: M.white },
    ], rest: M.red })
    LOCKERS.forEach(([a, b, low], i) => {
      if (e > 0 && i === 2) return locker(s, e, a, b, low, HIGH)
      // the slats of a shutter, its handle and lock
      for (let y = low + .09; y < HIGH - .02; y += .085) { const x = e * (HW - .031), h = .012; s.box(x, y, (a + b) / 2, .012, h, b - a - .02, M.inside, near) }
      s.rbox(e * (HW - .012), low + .05, (a + b) / 2, .035, .035, (b - a) * .72, .012, M.chrome, { n: 1 }); s.lathe(e * (HW - .03), low + .16, (a + b) / 2, [[.025, -.012], [.025, .012]], M.black, { axis: 'x', seg: 10, fine: true })
    })
    // a fold-down step under the lockers, marker lamps, reflectors, the lamps over them, the arch, a mudflap
    s.rbox(e * 1.16, .5, .5, .2, .04, 1.3, .012, M.tread, { n: 1 }); s.rbox(e * 1.1, .3, .5, .3, .2, 1.4, .04, M.plastic, { n: 1 })
    for (const z of [Z0 + .25, -.85, Z1 - .25]) s.rbox(e * 1.224, .63, z, .02, .045, .1, .008, M.amber, { n: 1 }); for (const z of [-2.9, .4]) { s.rbox(e * 1.225, 2.79, z, .05, .08, .34, .02, M.plastic, { n: 1 }); s.box(e * 1.252, 2.805, z, .004, .05, .28, M.lens) } s.rbox(e * 1.225, 2.79, -2.05, .05, .08, .2, .02, M.blue, { n: 1 })
    archRing(s, e, WHEELS[1], .62); s.box(e * 1.02, .22, WHEELS[1] - .68, .34, .42, .02, M.rubber)
  }
  // its front and back walls, the roof with its raised edges and tread plate
  s.box(0, SILL, Z1 - .02, HW * 2 - .01, ROOF - SILL - .1, .03, M.red); s.box(0, SILL, Z0 + .005, HW * 2 - .01, ROOF - SILL - .1, .02, M.red)
  s.box(0, ROOF - .13, mid, HW * 2 - .04, .05, len - .02, M.tread); for (const e of [-1, 1]) { s.rbox(e * (HW - .05), ROOF - .14, mid, .12, .16, len, .035, M.red, { n: 1 }); s.pipe([[e * 1.13, ROOF, Z0 + .2], [e * 1.13, ROOF + .16, Z0 + .25], [e * 1.13, ROOF + .16, Z1 - .25], [e * 1.13, ROOF, Z1 - .2]], .02, M.chrome, { seg: 6 }); for (let k = 1; k < 4; k++) s.bar(e * 1.13, ROOF, Z0 + .2 + k * (len - .4) / 4, e * 1.13, ROOF + .16, Z0 + .2 + k * (len - .4) / 4, .025, M.chrome) }
  for (const z of [Z0, Z1]) s.rbox(0, ROOF - .14, z + (z < 0 ? .06 : -.06), HW * 2 - .04, .16, .12, .035, M.red, { n: 1 })
}

function roof(s) {
  const y = ROOF + .12
  // two ladders, one on the other, on their rests: rails and rungs
  for (const [x0, h] of [[-.78, 0], [-.78, .13]]) { for (const e of [-.21, .21]) s.bar(x0 + e, y + h, -3.62, x0 + e, y + h, 1.25 - h, .04, M.alu, { h: .085 }); for (let k = 0; k < 16; k++) s.bar(x0 - .2, y + h, -3.45 + k * .3, x0 + .2, y + h, -3.45 + k * .3, .028, M.alu, h ? {} : near) }
  for (const z of [-2.9, .5]) { s.bar(-1.08, ROOF - .02, z, -.48, ROOF - .02, z, .06, M.plastic); for (const e of [-1.08, -.48]) s.bar(e, ROOF - .1, z, e, y + .22, z, .035, M.plastic) }
  // suction hoses in their trough, a chest, the light mast folded down
  for (const [x, h] of [[.62, 0], [.84, 0], [.73, .19]]) { s.pipe([[x, ROOF + .02 + h, -3.4], [x, ROOF + .02 + h, -.2]], .085, M.black, { seg: 10 }); for (const z of [-3.44, -.2]) s.lathe(x, ROOF + .02 + h, z, [[.1, 0], [.1, .1], [0, .1]], M.brass, { axis: 'z', seg: 12 }) } for (const z of [-3, -.7]) s.bar(.5, ROOF - .06, z, .98, ROOF - .06, z, .05, M.plastic)
  s.rbox(.02, ROOF - .08, -2.35, .72, .34, 1.7, .03, M.alu, { n: 1 }); for (const z of [-2.9, -1.8]) s.rbox(.39, ROOF + .1, z, .02, .08, .06, .008, M.chrome, { n: 1 })
  // the monitor: its foot and swivel, the elbow, the barrel with its nozzle, a wheel to turn it by
  s.lathe(.45, ROOF - .08, .7, [[.2, 0], [.2, .04], [.11, .08], [.1, .3], [.13, .32], [.13, .4], [.09, .42]], M.red, { seg: 18 }); s.pipe([[.45, ROOF + .3, .7], [.45, ROOF + .5, .62], [.45, ROOF + .56, .9]], .075, M.red, { seg: 10 }); s.lathe(.45, ROOF + .56, .88, [[.1, 0], [.1, .05], [.075, .07], [.055, .8], [.09, .84], [.1, 1.02], [.07, 1.02], [.05, .9]], M.red, { axis: 'z', seg: 16 }); s.lathe(.45, ROOF + .56, 1.72, [[.105, 0], [.105, .05]], M.chrome, { axis: 'z', seg: 16 })
  s.pipe([[.36, ROOF + .36, .7], [.24, ROOF + .38, .7]], .014, M.chrome); s.lathe(.22, ROOF + .38, .7, [[.1, -.012], [.115, 0], [.1, .012], [.088, 0], [.1, -.012]], M.black, { axis: 'x', seg: 16 })
  s.lathe(-.1, ROOF - .06, 1.15, [[.1, 0], [.09, .12], [.05, .14], [.045, .5]], M.plastic, { seg: 12 }); s.bar(-.42, ROOF + .46, 1.15, .22, ROOF + .46, 1.15, .05, M.plastic); for (const e of [-.42, -.1, .22]) { s.rbox(e, ROOF + .36, 1.2, .22, .18, .09, .02, M.plastic, { n: 1 }); s.box(e, ROOF + .375, 1.247, .18, .15, .004, M.lens) }
}

// the back: the pump panel in its bay under a raised hatch, the hose reel, the ladder up to the roof, lamps and stripes
function back(s) {
  const z = BODY[0]
  s.rbox(-.22, .84, z - .005, 1.44, 1.62, .03, .02, M.alu, { n: 1 }); s.box(-.22, .9, z - .025, 1.32, 1.5, .012, M.inside)
  for (let k = 0; k < 6; k++) { const x = -.76 + k % 3 * .24, y = 2.18 - (k > 2 ? .25 : 0); s.lathe(x, y, z - .03, [[0, -.035], [.08, -.035], [.095, -.03], [.095, 0]], M.chrome, { axis: 'z', seg: 18 }); s.lathe(x, y, z - .034, [[0, -.035], [.078, -.035]], M.dial, { axis: 'z', seg: 18 }); s.bar(x, y, z - .072, x + Math.cos(k * 1.7 + 2) * .055, y + Math.sin(k * 1.7 + 2) * .055, z - .072, .01, M.tail, near) }
  for (let k = 0; k < 8; k++) s.rbox(-.02 + k % 4 * .1, 2.17 - (k > 3 ? .12 : 0), z - .035, .05, .05, .02, .01, [M.green, M.tail, M.yellow, M.black][k % 4], { n: 1 })
  // the outlets with their caps and wheels, the big suction inlet between them
  s.lathe(-.22, 1.22, z - .03, [[0, -.16], [.13, -.16], [.15, -.14], [.15, -.03], [.19, -.02], [.19, 0]], M.chrome, { axis: 'z', seg: 22 }); for (const a of [0, Math.PI / 2]) s.bar(-.22 - Math.cos(a) * .12, 1.22 - Math.sin(a) * .12, z - .2, -.22 + Math.cos(a) * .12, 1.22 + Math.sin(a) * .12, z - .2, .035, M.chrome)
  for (const x of [-.72, .28]) for (const y of [1.08, 1.48]) { s.lathe(x, y, z - .03, [[0, -.13], [.07, -.13], [.085, -.1], [.085, -.05], [.11, -.03], [.11, 0]], y > 1.3 ? M.brass : M.hoseRed, { axis: 'z', seg: 16 }); s.lathe(x + (x < 0 ? .17 : -.17), y + .1, z - .1, [[.05, -.01], [.06, 0], [.05, .01], [.04, 0], [.05, -.01]], M.tail, { axis: 'z', seg: 12 }); s.bar(x + (x < 0 ? .17 : -.17), y + .1, z - .1, x + (x < 0 ? .17 : -.17), y + .1, z, .02, M.chrome) }
  // the hatch over it, held up on its struts, and a red hose on its reel above the bay
  s.rbox(-.22, 2.5, z - .4, 1.44, .035, .84, .015, M.red, { n: 1 }); s.box(-.22, 2.49, z - .4, 1.3, .008, .7, M.lens); for (const e of [-.88, .44]) s.bar(e, 2.2, z - .04, e, 2.49, z - .55, .022, M.chrome)
  // the ladder on its right, bent over the roof's edge
  for (const x of [.68, 1.02]) s.pipe([[x, .62, z - .12], [x, ROOF + .2, z - .12], [x, ROOF + .2, z + .3], [x, ROOF - .02, z + .34]], .02, M.chrome, { seg: 7 }); for (let k = 0; k < 8; k++) s.bar(.68, .78 + k * .29, z - .12, 1.02, .78 + k * .29, z - .12, .035, M.tread); for (const y of [.8, 2.5]) for (const x of [.68, 1.02]) s.bar(x, y, z - .12, x, y, z, .02, M.chrome)
  // the bumper, a step of tread plate, the tow hitch, lamps in their clusters, slanting stripes in red and yellow
  s.rbox(0, .42, z - .1, 2.4, .16, .22, .04, M.white, { n: 1 }); s.box(0, .582, z - .12, 2.3, .012, .24, M.tread); s.rbox(0, .32, z - .16, .16, .12, .2, .03, M.black, { n: 1 }); s.rbox(-.22, .64, z - .015, .54, .115, .015, .004, M.dial, { n: 1 })
  for (const e of [-1, 1]) {
    s.rbox(e * 1.08, .72, z - .03, .16, .5, .06, .02, M.black, { n: 1 }); for (const [y, p] of [[1.06, M.amber], [.9, M.tail], [.76, M.lens]]) s.rbox(e * 1.08, y, z - .055, .12, .12, .03, .02, p, { n: 1 }); s.rbox(e * 1.06, 2.68, z - .03, .18, .11, .08, .03, M.blue, { n: 1 })
    for (let k = 0; k < 5; k++) { const y = 1.32 + k * .26; s.bar(e * 1.17, y, z - .006, e * 1.0, y + .13, z - .006, .02, M.yellow, { h: .1 }) }
  }
  s.rbox(-.22, 2.74, z - .03, .7, .07, .05, .02, M.plastic, { n: 1 }); s.box(-.22, 2.75, z - .057, .62, .045, .004, M.lens)
}

export const fireEngine = once(s => {
  const buf = s.chunks.get('m').main
  cab(s, buf); body(s, buf); roof(s); back(s)
  for (const z of WHEELS) { for (const e of [-1, 1]) wheel(s, e, z, z < 0); s.lathe(0, R, z, [[.07, -.9], [.07, .9]], M.under, { axis: 'x', seg: 8 }); s.box(0, .95, z, 2.0, .2, 1.36, M.under) }
  // under it: the frame, the gearbox and shaft, the tank and the silencer; the join between the cab and the body
  for (const e of [-.42, .42]) s.box(e, .62, .2, .09, .24, 7.4, M.under); s.box(0, .5, .2, .7, .3, 1.6, M.under); s.bar(0, .55, 2, 0, .52, -1.7, .1, M.under); s.lathe(-.85, .52, 1.15, [[0, -.32], [.17, -.32], [.17, .32], [0, .32]], M.steel, { axis: 'z', seg: 14 })
  s.box(0, SILL + .1, (BODY[1] + CAB[0]) / 2, 2.2, 2.1, .2, M.black)
  s.soft(0, 0, .2, 3.1, 8.9, { k: .6, r: .6 }); s.wall(0, .25, 2.6, 8.1, 0, 3.2)
})
// what is written on one that stands at (x, y, z) with its nose to +z, no: its number
export function letterEngine(s, x, y, z, no) {
  const on = (text, dx, dy, dz, w, h, a, fg = '#ffffff') => s.sign(text, x + dx, y + dy, z + dz, w, h, a, { bg: null, fg, glow: .35, room: 1 })
  on('BRANDKÅR', 0, 1.51, 4.115, .9, .13, 0)
  for (const e of [-1, 1]) { on('NÄSTE BRANDKÅR', e * (HW + .006), 2.8, -1.0, 1.0, .11, e * Math.PI / 2); on(no, e * (HW + .012), 1.27, 3.05, .8, .24, e * Math.PI / 2) }
  on(no, -.22, 2.62, BODY[0] - .012, .7, .12, Math.PI)
}
