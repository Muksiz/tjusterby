// Sköldvik refinery from the inside: the plant's equipment as it looks from close by: bolted flanges, valves with their
// spindles, gauges in their cases, finned motors, manways, anchor bolts. Each is one model that stands in hundreds of places
// (oilkit.js S.part says where), drawn only near the eye (assets/oil/parts.js). Further off one sees the plain shape oilkit.js
// builds there, which the model is a little bigger than and so hides. No DOM, no three.js.
//
// A model's own axes: +z out of what it sits on (or along the pipe), +y up. Names carry their paint: 'pump|blue'.
import { PAINT as C, createModel, paint } from './oilkit.js'

const { PI, cos, sin, sqrt } = Math, TAU = PI * 2
const STEEL = paint(0x9aa0a2, .7, { tex: 'zinc' }), BRASS = paint(0xb08a3c, .7), RUBBER = paint(0x1c1e20, .2), CHROME = paint(0xc2c7c8, .85, { tex: 'sheet' }), RIB = paint(0x43484b, .4), LID = paint(0x202427, .8), SIGN = paint(0xe2b526, .5)

// n bolts on a circle of radius R round the z axis, from z0 to z1: a hexagon nut at each end and the thread past it.
// one: only the end at z1 is seen
function bolts(s, n, R, z0, z1, r, { one = false, turn = 0, at = [0, 0], p = C.dark, l = r * 1.5, q = 1 } = {}) {
  for (let k = 0; k < n; k++) {
    const a = (k + .5) / n * TAU * q + turn, x = at[0] + cos(a) * R, y = at[1] + sin(a) * R
    for (const e of one ? [1] : [-1, 1]) {
      const z = e > 0 ? z1 : z0, pts = [[r, 0], [r, l * .8], [r * .82, l], [r * .5, l], [r * .5, l * 1.5], [0, l * 1.5]]
      s.lathe(x, y, z, e > 0 ? pts : pts.map(([c, h]) => [c, -h]).reverse(), p, { axis: 'z', seg: 6, sharp: true })
    }
  }
}
// a round bar bent to a ring (R) across the z axis or, axis 'y', lying level
const hoop = (s, x, y, z, R, r, p, axis = 'z', seg = 26) => s.lathe(x, y, z, Array.from({ length: 9 }, (_, k) => { const a = -k / 8 * TAU; return [R + cos(a) * r, -sin(a) * r] }), p, { axis, seg })
const turned = (s, pts, p, seg = 28, axis = 'z', at = [0, 0, 0]) => s.lathe(...at, pts, p, { axis, seg, sharp: true })
// an electric motor along z from 0 (its fan's cowl) to 1 (the shaft's end), its body of radius 1: set down stretched to its size
function motor(s, p, R = 1, L = 1, at = [0, 0, 0], round = 1) {
  const t = pts => turned(s, pts.map(([r, z]) => [r * R, z * L]), p, 28, 'z', at), [x, y, z] = at
  t([[0, 0], [.5, 0], [.9, .03], [1.04, .07], [1.04, .2], [.97, .2], [.97, .86], [1.05, .86], [1.05, .91], [.8, .95], [.42, .97], [.2, .97]])
  for (let k = 0; k < 7; k++) s.lathe(x, y, z - .002, [[R * (.16 + k * .1), 0], [R * (.16 + k * .1), -.004], [R * (.2 + k * .1), -.004], [R * (.2 + k * .1), 0]], RUBBER, { axis: 'z', seg: 24, sharp: true })
  // (cooling fins all round, but for where the box for its cable sits)
  for (let k = 0; k < 26; k++) { const a = (k + .5) / 26 * TAU; if (round && Math.abs(a - PI / 2) < .3) continue; s.bar(x + cos(a) * R * 1.02, y + sin(a) * R * 1.02, z + L * .22, x + cos(a) * R * 1.02, y + sin(a) * R * 1.02, z + L * .84, R * .035, p, { h: R * .16 }) }
  s.lathe(x, y, z, [[R * .16, L * .95], [R * .16, L * 1.1]], CHROME, { axis: 'z', seg: 14 })
}
// the face of a gauge in front: its round case, the ring over the glass and the pipe it sits on, radius .1
function gauge(s) {
  turned(s, [[0, -.056], [.08, -.056], [.1, -.046], [.104, -.03], [.104, 0], [.114, .002], [.116, .008], [.116, .018], [.11, .026], [.1, .026], [.0975, .008]], CHROME, 40)
  s.lathe(0, 0, 0, [[.02, -.21], [.02, -.052]], BRASS, { axis: 'z', seg: 12 }); for (const z of [-.2, -.1]) s.lathe(0, 0, z, [[.02, 0], [.034, 0], [.034, .034], [.02, .034]], BRASS, { axis: 'z', seg: 6, sharp: true })
  // (the screws that hold the ring, and the plug that lets the pressure out behind)
  bolts(s, 3, .108, 0, .02, .006, { one: true, p: STEEL, l: .008 }); s.cyl(0, .1, -.026, .012, .01, RUBBER, { seg: 10 })
}
// a short pipe out of a shell with a blind or passed flange at its end, .1 thick
function stub(s) {
  turned(s, [[.19, -.1], [.19, .012], [.1, .016], [.1, .1], [.17, .1], [.17, .128], [.14, .13], [.14, .134], [.17, .136], [.17, .164], [0, .164]], STEEL, 24); bolts(s, 8, .142, .1, .164, .013)
}
// a pair of flanges on a pipe of radius 1 (across) along z, a length in metres
function flange(s, p) {
  for (const e of [-1, 1]) turned(s, e > 0 ? [[1.34, .012], [1.58, .014], [1.58, .088], [1.54, .096], [1.24, .096], [1.1, .135], [1, .15]] : [[1, -.15], [1.1, -.135], [1.24, -.096], [1.54, -.096], [1.58, -.088], [1.58, -.014], [1.34, -.012]], p, 28)
  s.lathe(0, 0, 0, [[1.52, -.014], [1.52, .014]], RUBBER, { axis: 'z', seg: 28 })
  for (const e of [-1, 1]) for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * TAU; s.lathe(cos(a) * 1.4, sin(a) * 1.4, e * .096, e > 0 ? [[.1, 0], [.1, .03], [.055, .032], [.055, .055], [0, .055]] : [[0, -.055], [.055, -.055], [.055, -.032], [.1, -.03], [.1, 0]], C.dark, { axis: 'z', seg: 6, sharp: true }) }
}
// a gate valve on a pipe of radius 1 along z, its wheel up
function valve(s) {
  for (const e of [-1, 1]) { turned(s, e > 0 ? [[1.3, 1.15], [1.58, 1.28], [1.58, 1.78], [1, 1.78], [1, 1.9]] : [[1, -1.9], [1, -1.78], [1.58, -1.78], [1.58, -1.28], [1.3, -1.15]], C.dark, 24); for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * TAU; s.lathe(cos(a) * 1.3, sin(a) * 1.3, e * 1.78, e > 0 ? [[.13, 0], [.13, .16], [.07, .17], [.07, .3], [0, .3]] : [[0, -.3], [.07, -.3], [.07, -.17], [.13, -.16], [.13, 0]], STEEL, { axis: 'z', seg: 6, sharp: true }) } }
  s.lathe(0, 0, 0, [[1.3, -1.2], [1.42, -.7], [1.46, 0], [1.42, .7], [1.3, 1.2]], C.dark, { axis: 'z', seg: 24 })
  // the bonnet, bolted on, the yoke over it with the spindle through, and the wheel
  const up = (pts, p, seg = 20) => turned(s, pts, p, seg, 'y'); up([[.95, .9], [.95, 1.72], [1.3, 1.76], [1.3, 1.94], [1.24, 1.97], [1.24, 2], [1.3, 2.03], [1.3, 2.2], [.75, 2.24], [.5, 2.5], [.5, 2.72], [0, 2.72]], C.dark)
  for (let k = 0; k < 6; k++) { const a = (k + .5) / 6 * TAU; s.cyl(cos(a) * 1.1, 2.2, sin(a) * 1.1, .12, .16, STEEL, { seg: 6 }) }
  for (const e of [-1, 1]) { s.bar(e * .62, 2.2, 0, e * .34, 2.95, 0, .2, C.dark, { h: .3 }) } up([[.45, 2.86], [.45, 3], [0, 3]], BRASS, 12); up([[.16, 2.7], [.16, 3.9], [0, 3.94]], CHROME, 10); for (let k = 0; k < 6; k++) up([[.16, 3.3 + k * .09], [.19, 3.33 + k * .09], [.16, 3.36 + k * .09]], CHROME, 10)
  hoop(s, 0, 3.08, 0, 1.31, .135, C.red, 'y', 30); up([[.34, 2.98], [.34, 3.22], [0, 3.22]], C.red, 14); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; s.bar(0, 3.1, 0, cos(a) * 1.28, 3.08, sin(a) * 1.28, .15, C.red, { h: .1 }) }
}
// a manway in a shell, its outside at z = 0: a bolted cover that swings aside on an arm
function manway(s, p) {
  turned(s, [[.56, -.08], [.56, .016], [.385, .022], [.385, .3], [.485, .302], [.485, .342], [.44, .346], [.44, .352], [.485, .356], [.485, .398], [.47, .404], [.34, .406], [.3, .42], [.16, .436], [0, .44]], p, 36); bolts(s, 20, .443, .302, .404, .017)
  for (const e of [-1, 1]) { s.pipe([[e * .1, .16, .41], [e * .1, .16, .49], [e * .1, .02, .49], [e * .1, .02, .42]], .011, STEEL) }
  s.pipe([[-.56, -.5, .33], [-.56, .68, .33], [0, .68, .46], [0, .5, .46]], .024, C.yellow, { seg: 10 }); for (const y of [-.34, .3]) { s.box(-.56, y, .3, .09, .07, .1, STEEL); s.bar(-.56, y + .035, .25, -.4, y + .035, .02, .03, STEEL, { h: .06 }) } s.cyl(0, .46, .46, .03, .05, STEEL, { seg: 6 })
}
// the glass one reads a level in, 1 high, out of a shell at z = 0
function level(s) {
  for (const y of [.08, .92]) { s.pipe([[0, y, -.05], [0, y, .13]], .022, STEEL, { seg: 10 }); turned(s, [[.022, .03], [.05, .03], [.05, .05], [.022, .05]], STEEL, 14, 'z', [0, y, 0]); s.box(0, y - .045, .14, .075, .09, .075, BRASS); s.pipe([[.03, y, .14], [.1, y, .14]], .012, BRASS); s.bar(.1, y - .05, .14, .1, y + .05, .14, .018, C.red) }
  s.box(0, .13, .14, .068, .74, .05, C.dark); s.box(0, .16, .167, .026, .68, .004, paint(0xe8e4d6, .8, { glow: .12 })); s.box(0, .16, .17, .026, .4, .004, paint(0x9a5a20, .8, { glow: .1 })); for (let k = 0; k < 6; k++) for (const e of [-1, 1]) s.lathe(e * .024, .2 + k * .12, .165, [[.008, 0], [.008, .01], [0, .01]], STEEL, { axis: 'z', seg: 6, sharp: true })
}
// the plate a steel post stands on, its anchor bolts in the concrete and its stiffeners: for a post .34 wide
function base(s, p) {
  s.rbox(0, .03, 0, .74, .035, .74, .008, p, { n: 1 }); s.box(0, 0, 0, .78, .032, .78, C.conc)
  for (const [x, z] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { s.cyl(x * .28, .065, z * .28, .045, .012, STEEL, { seg: 14 }); s.cyl(x * .28, .077, z * .28, .03, .03, C.dark, { seg: 6 }); s.cyl(x * .28, .1, z * .28, .016, .05, C.dark, { seg: 8 }) }
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const [h, r] of [[.06, .33], [.13, .28], [.2, .23]]) s.box(x * (.165 + r) / 2 + 0, .065, z * (.165 + r) / 2, x ? r - .165 : .018, h, z ? r - .165 : .018, p)
}
// a column's foot, radius 1 (across): a ring bolted to the concrete all round, with its stiffeners
function anchors(s, p) {
  turned(s, [[1.12, 0], [1.3, 0], [1.3, .05], [1.12, .05]].reverse().map(([r, y]) => [r, y]).reverse(), p, 40, 'y'); turned(s, [[1.12, .2], [1.27, .2], [1.27, .235], [1.12, .235]], p, 40, 'y')
  for (let k = 0; k < 20; k++) { const a = k / 20 * TAU, b = a + PI / 20; s.bar(cos(a) * 1.12, .125, sin(a) * 1.12, cos(a) * 1.26, .125, sin(a) * 1.26, .016, p, { h: .15 }); s.cyl(cos(b) * 1.21, .05, sin(b) * 1.21, .02, .2, C.dark, { seg: 6 }); s.cyl(cos(b) * 1.21, .235, sin(b) * 1.21, .024, .05, C.dark, { seg: 6 }) }
}
// the sheets a column is clad in, a sixth of the way round: the lap where two meet (a bead pressed into its edge) and the screws
// along it. Radius 1 (across) round the column's own axis, the upright lap at +z and up from y 0
function sheet(s, h, R, screws) {
  const SCREW = CHROME, up = h - .07
  const dot = (a, y) => { const u = sin(a), w = cos(a); s.bar(u * R, y, w * R, u * (R + .008), y, w * (R + .008), .017, SCREW, { cap: true }) }
  for (let k = 0; k < screws; k++) for (const y of [-.075, .075]) dot((k + .5) / screws * TAU / 6, y); for (let k = 1; k < 9; k++) for (const e of [-1, 1]) dot(e * .034 / R, .07 + up * k / 9)
  // (the turned edge, and a strap with its buckle half way up)
  const n = 10, y = h / 2; for (let k = 0; k < n; k++) { const a = k / n * TAU / 6, b = (k + 1) / n * TAU / 6, q = R + .004; s.bar(sin(a) * q, y, cos(a) * q, sin(b) * q, y, cos(b) * q, .012, CHROME, { h: .03 }) }
  s.rbox(sin(.3) * (R + .012), y - .03, cos(.3) * (R + .012), .09, .06, .02, .006, CHROME, { n: 1, turn: .3 })
}
// a plate with writing on it (w by h, the sign's own .006 before it), screwed to two straps that hold it off a round shell
function tag(s, w, h) {
  s.rbox(0, -h / 2 - .018, -.006, w + .036, h + .036, .01, .004, CHROME, { n: 1 }); for (const e of [-1, 1]) { s.box(e * w * .34, -h * .4, -.05, .03, h * .8, .09, STEEL); for (const y of [-1, 1]) s.lathe(e * (w / 2 + .004), y * (h / 2 + .004), .0, [[.008, 0], [.008, .004], [.004, .008], [0, .008]], STEEL, { axis: 'z', seg: 8 }) }
}

// the ends of a heat exchanger, across in its own radius, along in metres from the middle of its flange: a flat cover that is
// unbolted to get at the pipes, and a domed one
const rim = (s, p) => { turned(s, [[1, -.16], [1.2, -.095], [1.24, -.088], [1.24, -.01], [1.19, -.008], [1.19, .008], [1.24, .01], [1.24, .088], [1.2, .095], [1.08, .1]], p, 36); for (let k = 0; k < 20; k++) { const a = (k + .5) / 20 * TAU; for (const e of [-1, 1]) s.lathe(cos(a) * 1.16, sin(a) * 1.16, e * .09, e > 0 ? [[.035, 0], [.035, .03], [.02, .03], [.02, .06], [0, .06]] : [[0, -.06], [.02, -.06], [.02, -.03], [.035, -.03], [.035, 0]], C.dark, { axis: 'z', seg: 6, sharp: true }) } }
function exhead(s, p) {
  rim(s, p); turned(s, [[1.075, .09], [1.075, .3], [1.18, .31], [1.18, .345], [1.15, .35], [1.18, .355], [1.18, .41], [1.1, .425], [.86, .425], [.8, .44], [0, .44]], p, 36)
  for (let k = 0; k < 16; k++) { const a = (k + .5) / 16 * TAU; s.lathe(cos(a) * 1.08, sin(a) * 1.08, .42, [[.035, 0], [.035, .03], [.02, .03], [.02, .055], [0, .055]], C.dark, { axis: 'z', seg: 6, sharp: true }) }
  for (const e of [-1, 1]) s.pipe([[e * .22, .5, .43], [e * .22, .5, .52], [e * .22, .2, .52], [e * .22, .2, .43]], .03, STEEL); s.box(0, 1.1, .36, .16, .28, .035, STEEL); hoop(s, 0, 1.38, .377, .09, .025, STEEL, 'z', 14)
}
function exdome(s, p) {
  rim(s, p); const dome = [0, .2, .4, .6, .75, .87, .95, 1].map(t => [1.03 * sqrt(1 - t * t), .44 + t * .5]); s.lathe(0, 0, 0, [[1.03, .09], ...dome], p, { axis: 'z', seg: 36 })
  turned(s, [[1.03, .41], [1.045, .42], [1.045, .435], [1.03, .445]], p, 36); s.box(.0, -1.1, .2, .12, .12, .1, STEEL)
}
// a strap round a shell of radius 1, drawn tight with a screw; and a saddle it lies in
function strap(s) { turned(s, [[1, -.03], [1.022, -.026], [1.022, .026], [1, .03]], CHROME, 36); s.box(.72, .7, 0, .08, .08, .07, STEEL); s.bar(.66, .8, 0, .84, .66, 0, .03, C.dark) }
// a loose pump and its motor, as oilunits.js pump stands: along x, its bed's middle at the origin
function pump(s, p) {
  const at = .72, along = (pts, c, x, seg = 32) => turned(s, pts, c, seg, 'x', [x, at, 0])
  // the bed: a steel frame grouted to the concrete, bolted down
  s.rbox(-.02, .275, 0, 2.1, .09, .74, .012, RIB, { n: 1 }); for (const x of [-.95, -.1, .9]) for (const z of [-.33, .33]) { s.cyl(x, .365, z, .03, .01, STEEL, { seg: 12 }); s.cyl(x, .375, z, .021, .035, C.dark, { seg: 6 }) }
  // the motor, its feet, its cable box and the cable, its plate
  s.at(-1.1, at, 0, 1, () => motor(s, p, .36, 1.1)); for (const x of [-.82, -.3]) { s.box(x, .36, 0, .12, .08, .66, p); s.box(x, .42, 0, .09, .14, .4, p) }
  s.rbox(-.56, at + .32, 0, .3, .16, .24, .02, p); s.rbox(-.56, at + .475, 0, .32, .02, .26, .006, p, { n: 1 }); for (const x of [-.68, -.44]) for (const z of [-.1, .1]) s.cyl(x, at + .495, z, .01, .008, STEEL, { seg: 6 })
  s.lathe(-.56, at + .4, .12, [[.03, 0], [.03, .05], [0, .05]], BRASS, { axis: 'z', seg: 6, sharp: true }); s.pipe([[-.56, at + .4, .16], [-.56, at + .4, .47], [-.56, .02, .47]], .018, RUBBER, { seg: 8 }); s.rbox(-.3, at + .1, .345, .14, .09, .012, .003, CHROME, { n: 1 })
  // the coupling in its yellow cage, the bearing on its foot with an oil glass
  s.rbox(.13, .42, 0, .26, .5, .38, .05, SIGN); for (let k = -2; k <= 2; k++) for (const e of [-1, 1]) s.box(.13 + k * .042, .52, e * .19, .018, .28, .006, RUBBER)
  along([[.2, -.12], [.2, -.06], [.15, -.05], [.15, .07], [.22, .1], [.22, .14]], C.dark, .38, 24); s.box(.36, .36, 0, .14, .2, .26, C.dark); s.cyl(.36, at + .14, 0, .012, .05, BRASS, { seg: 8 }); s.cyl(.36, at + .19, 0, .026, .07, paint(0xc89a3a, .9, { glow: .06 }), { seg: 12 }); s.cyl(.36, at + .26, 0, .028, .012, BRASS, { seg: 12 })
  // its round house with the cover bolted to it, and the foot it stands on
  along([[0, -.325], [.2, -.32], [.33, -.29], [.4, -.2], [.445, -.08], [.445, .08], [.4, .2], [.33, .29], [.2, .32], [.2, .36], [0, .36]], C.steel, .72); along([[.445, -.035], [.485, -.035], [.485, -.004], [.47, 0], [.485, .004], [.485, .035], [.445, .035]], C.steel, .72)
  for (let k = 0; k < 14; k++) { const a = (k + .5) / 14 * TAU; s.lathe(.72, at + cos(a) * .462, sin(a) * .462, [[0, -.07], [.017, -.07], [.017, -.035], [.017, .035], [.017, .07], [0, .07]], C.dark, { axis: 'x', seg: 6, sharp: true }) } for (const e of [-1, 1]) s.box(.72, .36, e * .22, .2, .16, .05, C.steel)
  s.cyl(.72, at - .56 + .1, .47, .02, .07, BRASS, { seg: 8 })
  // suction in at the end, out at the top: both bolted
  for (const [x, y, ax, r] of [[1.14, at, 'x', .13], [.72, 1.24, 'y', .11]]) { s.lathe(x, y, 0, [[r, -.07], [r * 1.65, -.06], [r * 1.65, -.008], [r * 1.5, 0], [r * 1.65, .008], [r * 1.65, .06], [r, .07]], STEEL, { axis: ax, seg: 24, sharp: true }); for (let k = 0; k < 8; k++) { const a = (k + .5) / 8 * TAU, u = cos(a) * r * 1.4, v = sin(a) * r * 1.4, pts = [[0, -.09], [.014, -.09], [.014, .09], [0, .09]]; if (ax === 'x') s.lathe(x, y + u, v, pts, C.dark, { axis: ax, seg: 6, sharp: true }); else s.lathe(x + u, y, v, pts, C.dark, { axis: ax, seg: 6, sharp: true }) } }
}
// the front of a cabinet for cables and switches, as oilunits.js cabinet stands: 1.5 by 1.9 by .6
function cabinet(s, p) {
  s.box(0, 0, 0, 1.56, .1, .66, RIB); s.rbox(0, 1.9, .03, 1.64, .05, .78, .01, p, { n: 1 }); s.bar(-.82, 1.9, .42, .82, 1.9, .42, .012, p, { h: .05 })
  for (const e of [-1, 1]) {
    s.rbox(e * .372, .13, .305, .725, 1.73, .03, .01, p, { n: 1 }); for (const y of [.32, 1, 1.66]) s.cyl(e * .742, y, .325, .014, .09, STEEL, { seg: 8 })
    for (let k = 0; k < 7; k++) s.rbox(e * .372, .24 + k * .045, .322, .42, .018, .016, .006, p, { n: 1 }); for (let k = 0; k < 3; k++) { const x = e * .35 + (k - 1) * .2; s.pipe([[x, .1, -.36], [x, 1.5, -.36], [x, 1.5, -.28]], .022, RUBBER, { seg: 8 }); s.cyl(x, .1, -.36, .034, .06, STEEL, { seg: 6 }) }
  }
  // (the handle, the window with its instruments, the lamps and knobs, a bolt of lightning on yellow)
  s.rbox(.07, .95, .33, .035, .2, .03, .008, C.dark); s.cyl(.07, .9, .345, .016, .03, CHROME, { seg: 12 })
  s.rbox(-.38, 1.22, .315, .5, .3, .03, .01, C.dark); s.box(-.38, 1.245, .332, .44, .25, .002, LID); for (const x of [-.49, -.27]) { s.rbox(x, 1.28, .332, .17, .17, .008, .004, paint(0xe9e6da, .5, { glow: .18 }), { n: 1 }); s.bar(x, 1.3, .343, x + .05, 1.4, .343, .006, C.dark, { h: .002 }); s.bar(x - .06, 1.42, .342, x + .06, 1.42, .342, .005, C.red, { h: .002 }) }
  for (let k = 0; k < 4; k++) { const x = -.56 + k * .12; turned(s, [[.032, 0], [.032, .012], [.024, .014]], CHROME, 16, 'z', [x, 1.64, .32]); s.lathe(x, 1.64, .33, [[.024, 0], [.02, .016], [0, .024]], [C.hot, C.cool, C.beacon, C.cool][k], { axis: 'z', seg: 14 }) } for (const x of [.24, .36]) { turned(s, [[.034, 0], [.034, .012], [.022, .014], [.022, .04], [0, .04]], C.dark, 16, 'z', [x, 1.5, .32]); s.box(x, 1.495, .36, .008, .03, .004, C.white) }
  s.lathe(.36, 1.22, .32, [[.13, 0], [.13, .004], [0, .004]], C.dark, { axis: 'z', seg: 3, sharp: true }); s.lathe(.36, 1.22, .322, [[.11, 0], [.11, .005], [0, .005]], SIGN, { axis: 'z', seg: 3, sharp: true }); s.bar(.37, 1.285, .3285, .345, 1.22, .3285, .012, C.dark, { h: .002 }); s.bar(.345, 1.222, .3285, .378, 1.222, .3285, .012, C.dark, { h: .002 }); s.bar(.376, 1.225, .3285, .352, 1.165, .3285, .012, C.dark, { h: .002 })
}
// a ring of n bolts, radius 1 (across), their heads in metres: on a cover that is there already
const ring = (s, n, r) => { for (let k = 0; k < n; k++) { const a = (k + .5) / n * TAU; s.lathe(cos(a), sin(a), 0, [[r, 0], [r, .035], [r * .55, .036], [r * .55, .06], [0, .06]], C.dark, { axis: 'z', seg: 6, sharp: true }) } }

// a lamp out of doors: a cap over the jar it burns in (that glows by itself, assets/oil/glows.js) and the wires round it
function lamp(s) {
  turned(s, [[.05, .24], [.05, .2], [.1, .17], [.25, .1], [.265, .06], [.255, .05], [.09, .09], [.09, .03], [0, .03]].reverse(), C.dark, 26, 'y')
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, u = cos(a), w = sin(a); s.pipe([[u * .12, .07, w * .12], [u * .12, -.11, w * .12], [0, -.17, 0]], .006, STEEL, { seg: 4 }) } hoop(s, 0, -.03, 0, .12, .006, STEEL, 'y', 16)
}

// what there is. reach: how near the eye it is drawn (m, through the everyday lens)
const MADE = {
  gauge: [gauge, 24], stub: [stub, 24], flange: [(s, p) => flange(s, C[p]), 22], valve: [valve, 25], manway: [(s, p) => manway(s, C[p]), 34], level: [level, 24], base: [(s, p) => base(s, C[p]), 20],
  anchors: [(s, p) => anchors(s, C[p]), 24], sheet: [(s, h, R, n) => sheet(s, +h, +R, +n), 11], tag: [(s, w, h) => tag(s, +w, +h), 16], exhead: [(s, p) => exhead(s, C[p]), 36], exdome: [(s, p) => exdome(s, C[p]), 36], strap: [strap, 26],
  lamp: [lamp, 26], pump: [(s, p) => pump(s, C[p]), 40], motor: [(s, p) => motor(s, C[p], 1, 1, [0, 0, 0], 0), 40], cabinet: [(s, p) => cabinet(s, C[p]), 30], ring: [(s, n, r) => ring(s, +n, +r), 20],
}
export const reachOf = name => MADE[name.split('|')[0]][1]
const models = new Map()
// its shape (oilkit.js createModel), made the first time it is asked for. A name that ends in '|rust' has stood unpainted for decades
export function partModel(name) {
  if (!models.has(name)) { const [kind, ...how] = name.split('|'), old = how.at(-1) === 'rust'; if (old) how.pop(); models.set(name, createModel(s => { s.rust(old); MADE[kind][0](s, ...how) })) }
  return models.get(name)
}
