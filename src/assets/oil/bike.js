// Näste's works bicycle, in metres: +x ahead, the ground y = 0. A heavy old roadster in the company's blue: mudguards, a
// chain case, a wire basket in front, a toolbox behind. As plain arrays (world/oil/oilkit.js); rides.js makes meshes of it.
import { NASTE_DEEP } from '../../world/refineryplan.js'
import { PAINT as C, createSite, paint } from '../../world/oil/oilkit.js'

export const BIKE = { front: .56, back: -.56, r: .345, crank: [-.03, .3], head: [.415, .7], tilt: .27, eye: [-.12, 1.62, 0], grip: [.27, 1.075, .285], lamp: [.6, .8] }
const M = { blue: paint(NASTE_DEEP, .88), pale: paint(0x6fb4ea, .8), chrome: paint(0xd8dddf, .95), steel: paint(0xa9b0b3, .75), rubber: paint(0x141617, .12), black: paint(0x17191b, .4), leather: paint(0x5a3620, .4), box: paint(0x2b2f32, .3), red: paint(0xc01810, .8), glass: paint(0xf0f4ef, .9), wood: paint(0x9a7448, .3), cream: paint(0xe8e2cc, .7) }
const of = fn => { const s = createSite(); s.chunk('b'); fn(s); const c = s.chunks.get('b'); return [c.main, c.fine] }
// a strip bent over a wheel, w wide, its edges turned down
function guard(s, x, r, a, b, w) {
  const m = s.chunks.get('b').main, n = 22, prof = [[-1, -.35], [-.9, -.08], [-.5, .0], [0, .03], [.5, 0], [.9, -.08], [1, -.35]]
  let last = null
  for (let k = 0; k <= n; k++) { const t = a + (b - a) * k / n, c = Math.cos(t), q = Math.sin(t), ring = prof.map(([z, d]) => { const R = r + d * .06, l = Math.hypot(1, z * .8); return m.v(x + c * R, BIKE.r + q * R, z * w / 2, c / l, q / l, z * .8 / l, Math.abs(z) < .2 ? M.pale : M.blue) }); if (last) for (let i = 0; i + 1 < ring.length; i++) { m.q(last[i], last[i + 1], ring[i + 1], ring[i]) } last = ring }
}

export function buildFrame() {
  return of(s => {
    const [cx, cy] = BIKE.crank, seat = [-.235, .84], T = (pts, r, p = M.blue) => s.pipe(pts, r, p, { seg: 10 })
    // the tubes, with a pale band at the seat, lugs where they meet
    T([[cx, cy, 0], [...seat, 0]], .0165); T([[-.205, .76, 0], [.05, .775, 0], [.385, .82, 0]], .0155); T([[.4, .745, 0], [.17, .48, 0], [cx, cy, 0]], .019); T([[.365, .9, 0], [.418, .7, 0]], .021)
    for (const e of [-1, 1]) { T([[cx, cy, e * .03], [-.12, .305, e * .05], [BIKE.back, BIKE.r, e * .062]], .0095); T([[-.205, .765, e * .016], [-.26, .7, e * .035], [BIKE.back, BIKE.r, e * .062]], .0085); s.lathe(BIKE.back, BIKE.r, e * .066, [[0, -.008], [.024, -.008], [.024, .008], [0, .008]], M.steel, { axis: 'z', seg: 10 }) }
    s.lathe(cx, cy, 0, [[.026, -.045], [.026, .045]], M.blue, { axis: 'z', seg: 14 }); T([[-.17, .663, 0], [-.18, .69, 0]], .0172, M.cream)
    T([[...seat, 0], [-.262, .915, 0]], .0135, M.chrome); s.lathe(-.236, .835, 0, [[.021, 0], [.021, .022]], M.chrome, { seg: 10 })
    // the saddle: broad, sprung, its leather worn
    s.rbox(-.31, .955, 0, .16, .045, .2, .022, M.leather, { puff: .012, n: 3 }); s.rbox(-.2, .957, 0, .2, .04, .075, .02, M.leather, { n: 3 }); for (const e of [-1, 1]) { s.pipe(Array.from({ length: 19 }, (_, k) => [-.355 + Math.cos(k * 1.05) * .016, .9 + k * .003, e * .055 + Math.sin(k * 1.05) * .016]), .0035, M.chrome, { seg: 5 }); s.pipe([[-.34, .9, e * .055], [-.25, .905, e * .02], [-.13, .95, e * .012]], .0045, M.chrome, { seg: 5 }) }
    guard(s, BIKE.back, .378, -.2, 2.95, .062); for (const e of [-1, 1]) s.pipe([[BIKE.back, BIKE.r, e * .068], [BIKE.back - .36, .33, e * .03]], .0035, M.chrome, { seg: 5 })
    // the chain in its case, on the right: a long rounded box over sprocket and chain
    s.rbox(-.28, .245, .072, .66, .13, .022, .01, M.blue, { turn: 0 }); s.lathe(cx, cy, .062, [[0, 0], [.1, 0], [.105, .006], [.1, .022], [0, .024]], M.blue, { axis: 'z', seg: 24 }); s.lathe(cx, cy, .062, [[.085, .0225], [.09, .0255], [.095, .0225]], M.pale, { axis: 'z', seg: 24 }); s.lathe(BIKE.back, BIKE.r, .062, [[0, 0], [.055, 0], [.055, .022], [0, .024]], M.blue, { axis: 'z', seg: 16 })
    // the carrier with a toolbox strapped on, the red lamp, the reflector
    for (const e of [-1, 1]) { s.pipe([[-.28, .765, e * .04], [-.34, .785, e * .07], [-.86, .785, e * .07]], .006, M.steel, { seg: 6 }); s.pipe([[-.74, .78, e * .07], [BIKE.back, BIKE.r, e * .07]], .0055, M.steel, { seg: 6 }) } for (let k = 0; k < 6; k++) s.pipe([[-.4 - k * .088, .787, -.07], [-.4 - k * .088, .787, .07]], .0045, M.steel, { seg: 5 })
    s.rbox(-.62, .796, 0, .36, .16, .2, .018, M.box); s.rbox(-.62, .93, 0, .37, .035, .21, .014, M.blue); s.pipe([[-.7, .965, 0], [-.69, .995, 0], [-.55, .995, 0], [-.54, .965, 0]], .007, M.steel, { seg: 6 }); for (const x of [-.72, -.52]) { s.box(x, .794, 0, .022, .173, .213, M.leather); s.rbox(x, .89, .107, .03, .03, .008, .003, M.chrome, { n: 1 }) }
    s.rbox(-.885, .7, 0, .03, .05, .07, .01, M.red); s.rbox(-.868, .705, 0, .02, .085, .05, .005, M.chrome, { n: 1 })
    // the number plate in the frame, the stand, the pump
    s.box(.07, .57, 0, .22, .14, .006, M.cream); s.pipe([[-.12, .29, -.05], [-.2, .02, -.17], [-.24, .012, -.19]], .009, M.steel, { seg: 6 }); s.pipe([[-.055, .4, .0], [-.055, .4, 0], [-.17, .72, .0]].map(([x, y], i) => [x - .03, y, i ? 0 : 0]), .012, M.chrome, { seg: 8 })
  })
}
// all that turns with the handlebar, in the bicycle's frame (rides.js hangs it on the head)
export function buildFork() {
  return of(s => {
    const ax = [BIKE.front, BIKE.r], P = (pts, r, p = M.blue) => s.pipe(pts, r, p, { seg: 9 })
    for (const e of [-1, 1]) { P([[.425, .68, e * .035], [.47, .55, e * .05], [.51, .44, e * .052], [...ax, e * .055]], .011); s.lathe(...ax, e * .06, [[0, -.008], [.015, -.008], [.015, .008], [0, .008]], M.steel, { axis: 'z', seg: 8 }); s.pipe([[...ax, e * .06], [.9, .2, e * .03]], .0035, M.chrome, { seg: 5 }); s.pipe([[...ax, e * .06], [.83, .62, e * .03]], .0035, M.chrome, { seg: 5 }) }
    s.rbox(.42, .665, 0, .05, .035, .1, .012, M.chrome); guard(s, BIKE.front, .378, -.62, 1.95, .062)
    // the stem and the bar, swept back to the grips, brake levers and cables, the bell
    P([[.365, .9, 0], [.35, .96, 0], [.375, 1.0, 0]], .013, M.chrome); s.lathe(.365, .9, 0, [[.024, -.01], [.024, .01]], M.chrome, { seg: 12 })
    for (const e of [-1, 1]) {
      P([[.375, 1.0, 0], [.385, 1.02, e * .1], [.37, 1.07, e * .22], [.3, 1.078, e * .27], [.16, 1.07, e * .3]], .0115, M.chrome); P([[.3, 1.078, e * .27], [.155, 1.0695, e * .301]], .017, M.leather); s.lathe(.15, 1.069, e * .302, [[0, -.004], [.019, -.003], [.019, .004]], M.black, { axis: 'x', seg: 10 })
      P([[.35, 1.066, e * .235], [.33, 1.045, e * .26], [.21, 1.035, e * .295]], .0055, M.chrome); s.pipe([[.36, 1.055, e * .22], [.5, 1.05, e * .12], [.47, .9, e * .03], [.43, .72, e * .02]], .0035, M.black, { seg: 5 })
    }
    s.lathe(.372, 1.09, -.17, [[.006, -.02], [.006, 0], [.03, .0], [.03, .006], [.024, .02], [.01, .028], [0, .029]], M.chrome, { seg: 18 }); s.rbox(.4, 1.095, -.17, .02, .006, .012, .002, M.chrome, { n: 1 })
    // the lamp on its bracket
    P([[.4, .84, 0], [.46, .84, 0], [.5, .8, 0]], .006, M.steel); s.lathe(.55, BIKE.lamp[1], 0, [[0, -.075], [.02, -.07], [.043, -.03], [.05, .02], [.052, .035], [.046, .036]], M.chrome, { axis: 'x', seg: 20 }); s.lathe(.55, BIKE.lamp[1], 0, [[.046, .03], [.02, .036], [0, .038]], M.glass, { axis: 'x', seg: 18 })
    // the basket: hoops and wires on a wooden bottom, something forgotten in it
    const x0 = .475, x1 = .79, w = .19, y0 = .875, y1 = 1.075, at = (t, k) => [[x0 + .01 * k, -w - .02 * k], [x1 + .03 * k, -w - .02 * k], [x1 + .03 * k, w + .02 * k], [x0 + .01 * k, w + .02 * k]][t % 4]
    for (let i = 0; i <= 4; i++) { const k = i / 4, y = y0 + (y1 - y0) * k; for (let t = 0; t < 4; t++) { const a = at(t, k), b = at(t + 1, k); s.bar(a[0], y, a[1], b[0], y, b[1], i === 4 ? .009 : .0035, M.steel) } }
    for (let t = 0; t < 4; t++) for (let j = 0; j < 9; j++) { const f = j / 9, a = at(t, 0), b = at(t + 1, 0), c = at(t, 1), d = at(t + 1, 1); s.bar(a[0] + (b[0] - a[0]) * f, y0, a[1] + (b[1] - a[1]) * f, c[0] + (d[0] - c[0]) * f, y1, c[1] + (d[1] - c[1]) * f, .003, M.steel) }
    s.box((x0 + x1) / 2, y0 - .004, 0, x1 - x0, .009, w * 2, M.wood); for (const e of [-1, 1]) s.pipe([[.52, y0, e * .1], [BIKE.front, BIKE.r + .02, e * .065]], .006, M.steel, { seg: 6 })
    s.lathe(.7, y0 + .008, .09, [[.036, 0], [.037, .12], [.03, .15], [.032, .18], [0, .185]], C.steel, { seg: 14 }); s.lathe(.7, y0 + .008, .09, [[.0375, .03], [.0378, .1]], M.blue, { seg: 14 }); s.rbox(.6, y0 + .006, -.06, .16, .05, .2, .02, paint(0xe8e337, .1), { turn: .3 }); s.rbox(.6, y0 + .05, -.06, .17, .012, .04, .004, M.steel, { n: 1, turn: .3 })
  })
}
export function buildBikeWheel() {
  return of(s => {
    const r = BIKE.r
    s.lathe(0, 0, 0, [[r - .036, -.013], [r - .02, -.021], [r - .006, -.015], [r, 0], [r - .006, .015], [r - .02, .021], [r - .036, .013]], M.rubber, { axis: 'z', seg: 40 }); s.lathe(0, 0, 0, [[r - .021, .0213], [r - .029, .0195]], M.cream, { axis: 'z', seg: 40 }); s.lathe(0, 0, 0, [[r - .029, -.0195], [r - .021, -.0213]], M.cream, { axis: 'z', seg: 40 })
    s.lathe(0, 0, 0, [[r - .034, .014], [r - .05, .011], [r - .054, 0], [r - .05, -.011], [r - .034, -.014]], M.chrome, { axis: 'z', seg: 36 }); s.lathe(0, 0, 0, [[.012, -.05], [.024, -.04], [.024, -.034], [.014, -.03], [.014, .03], [.024, .034], [.024, .04], [.012, .05]], M.chrome, { axis: 'z', seg: 12 })
    for (let k = 0; k < 32; k++) { const a = k / 32 * 6.283, e = k % 2 ? 1 : -1, b = a + (k % 4 < 2 ? .55 : -.55); s.bar(Math.cos(b) * .022, Math.sin(b) * .022, e * .036, Math.cos(a) * (r - .05), Math.sin(a) * (r - .05), 0, .0022, M.steel) }
    s.rbox(.19, -.02, 0, .06, .04, .012, .005, paint(0xe88a1a, .7, { glow: .1 }), { n: 1 })
  })
}
// the pedals on their arms, round the crank's axle
export function buildCrank() {
  return of(s => { for (const e of [-1, 1]) { s.bar(0, 0, e * .1, e * .165, 0, e * .115, .022, M.chrome, { h: .012 }); s.pipe([[e * .165, 0, e * .11], [e * .165, 0, e * .2]], .006, M.steel, { seg: 6 }); s.rbox(e * .165, -.012, e * .16, .085, .024, .075, .008, M.black, { n: 1 }); s.rbox(e * .165 + .043, -.006, e * .16, .004, .012, .05, .001, paint(0xe88a1a, .7, { glow: .1 }), { n: 1 }) } s.lathe(0, 0, 0, [[.012, -.12], [.012, .12]], M.steel, { axis: 'z', seg: 8 }) })
}
// from afar, wheels and all
export function buildFarBike() {
  return of(s => {
    for (const x of [BIKE.front, BIKE.back]) s.lathe(x, BIKE.r, 0, [[.3, -.015], [.345, -.015], [.345, .015], [.3, .015], [.3, -.015]], M.rubber, { axis: 'z', seg: 14 })
    const b = (a, c, w, p = M.blue) => s.bar(a[0], a[1], 0, c[0], c[1], 0, w, p); b([-.03, .3], [-.25, .92], .035); b([-.2, .77], [.385, .82], .032); b([.4, .74], [-.03, .3], .038); b([.37, .95], [.56, .345], .035); b([-.2, .76], [-.56, .345], .025); b([-.03, .3], [-.56, .345], .025)
    s.box(-.26, .94, 0, .26, .05, .17, M.leather); s.box(-.62, .8, 0, .36, .16, .2, M.blue); s.box(.63, .87, 0, .32, .2, .38, M.steel); s.bar(.3, 1.075, -.29, .3, 1.075, .29, .03, M.chrome)
  })
}
