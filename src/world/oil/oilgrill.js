// The night shift's grill, one of what breaks the safety rules out there (oilfaults.js FAULTS 'grill'): a kettle grill with glowing coals
// and sausages, its lid hung on its side, fed by a hose from a gas bottle, by a sign that forbids open fire. A crate beside it holds the
// mustard. Built with the kit (oilkit.js) round the origin, 0 y on the ground. No DOM, no three.js (tests/side.test.js).
import { PAINT as C, createModel, paint } from './oilkit.js'

const { sin, cos, PI, sqrt, hypot } = Math, TAU = PI * 2
const ENAMEL = paint(0x24282c, .92), INSIDE = paint(0x1b1a19, .15), CHROME = paint(0xb4babc, .9), RUBBER = paint(0x1c1d1e, .25), GRIP = paint(0x8a5a32, .35), PINE = paint(0xa9814f, .12), PINE2 = paint(0x94703f, .12)
const COAL = paint(0x1d1b1a, .1), ASH = paint(0x8b857d, .05), ASH2 = paint(0x5a5550, .05), GLOW = paint(0xe8400c, 0, { glow: .45 }), GLOW2 = paint(0xb02406, 0, { glow: .3 })
const SKIN = paint(0xa04a22, .75), DONE = paint(0x7c3417, .7), RAW = paint(0xc97c62, .6), CHAR = paint(0x3a1c11, .3)
const STEEL = paint(0xdedcd2, .6), BRASS = paint(0xb58d3c, .75), HOSE = paint(0xd9622a, .4), REDPLATE = paint(0xb8291f, .4), WHITE = paint(0xf0eee6, .4), BUN = paint(0xd39a55, .15), MUSTARD = paint(0xe5b21e, .5), KETCHUP = paint(0xb3241a, .55), PAPER = paint(0xf1efe8, .1)

// how high the grate and the ground's things are, and where the bottle and the crate stand
export const GRATE = .8, BOTTLE = { x: .9, z: .1, r: .155 }, CRATE = { x: .52, z: -.56, w: .46, d: .36, h: .36 }, RIM = .302

// ----- a sausage along x, a little bent, with the grate's marks burnt into it -----
const LONG = .17, THICK = .0145
const sausage = p => {
  const m = createModel(s => {
    const h = LONG / 2, body = h - .016, end = e => [[.004, e * (h + .006)], [.005, e * h], [.0105, e * (h - .004)], [THICK, e * body]]
    s.lathe(0, 0, 0, [[0, -(h + .007)], ...end(-1)], p, { axis: 'x', seg: 10 }); s.lathe(0, 0, 0, [...end(1).reverse(), [0, h + .007]], p, { axis: 'x', seg: 10 })
    for (let k = 0, a = -body; k < 9; k++) { const b = a + body * 2 * (k % 2 ? .055 : .156); s.lathe(0, 0, 0, [[THICK, a], [THICK, b]], k % 2 && p !== RAW ? CHAR : p, { axis: 'x', seg: 10 }); a = b }
  }), P = m.main.pos
  for (let i = 0; i < m.main.n; i++) P[i * 3 + 2] += 2.6 * P[i * 3] ** 2
  return m
}
let made = null
const korv = k => (made ??= [SKIN, DONE, RAW].map(sausage))[k]

function kettle(s) {
  // the bowl: enamel outside, a rolled rim, sooty inside
  s.lathe(0, 0, 0, [[0, .455], [.09, .462], [.17, .5], [.24, .57], [.285, .66], [RIM - .002, .76], [RIM, .8]], ENAMEL, { seg: 32 })
  s.lathe(0, 0, 0, [[RIM, .8], [RIM + .011, .805], [RIM + .013, .814], [RIM + .005, .823], [RIM - .007, .82]], CHROME, { seg: 32 })
  s.lathe(0, 0, 0, [[RIM - .007, .82], [.291, .76], [.272, .68], [.2, .67], [0, .675]], INSIDE, { seg: 32 })
  // three legs: one in front in a rubber foot, two behind on an axle with wheels
  const foot = (a, y) => [cos(a) * .35, y, sin(a) * .35], legs = [[PI / 2, .02], [PI * 7 / 6, .08], [PI * 11 / 6, .08]]
  for (const [a, y] of legs) s.pipe([[cos(a) * .2, .55, sin(a) * .2], foot(a, y)], .0125, C.alu, { seg: 8 })
  s.lathe(0, 0, .35, [[0, 0], [.022, 0], [.022, .045], [.014, .055]], RUBBER, { seg: 10 })
  s.bar(-.37, .08, -.175, .37, .08, -.175, .014, C.steel)
  for (const e of [-1, 1]) { s.lathe(e * .36, .08, -.175, [[.05, -.018], [.078, -.018], [.08, 0], [.078, .018], [.05, .018]], RUBBER, { axis: 'x', seg: 18 }); s.lathe(e * .36, .08, -.175, [[0, -.014], [.05, -.014], [.05, .014], [0, .014]], C.alu2, { axis: 'x', seg: 14, sharp: true }) }
}
function kettleFine(s) {
  // the wire shelf between the legs, the pan for the ashes under the bowl with its lever
  const at = (a, y) => { const r = .2 + (.55 - y) / .55 * .15; return [cos(a) * r, y, sin(a) * r] }, L = [PI / 2, PI * 7 / 6, PI * 11 / 6].map(a => at(a, .22))
  L.forEach((p, i) => { const q = L[(i + 1) % 3]; s.bar(...p, ...q, .008, CHROME) })
  for (let k = 1; k < 8; k++) { const t = k / 8, e = i => L[i].map((v, j) => v + (L[0][j] - v) * t); s.bar(...e(1), ...e(2), .005, CHROME) }
  s.lathe(0, .36, 0, [[0, 0], [.1, .004], [.125, .03], [.12, .031], [.097, .01], [0, .006]], C.alu, { seg: 20 }); for (const a of [.4, 2.5, 4.6]) s.bar(cos(a) * .11, .385, sin(a) * .11, cos(a) * .13, .48, sin(a) * .13, .006, CHROME)
  s.bar(0, .45, 0, .06, .425, .2, .008, CHROME); s.lathe(.06, .425, .2, [[0, -.012], [.01, -.008], [.01, .008], [0, .012]], GRIP, { seg: 8 })
  // the wooden grip on its right, with the tongs and the scraper on hooks
  for (const e of [-.075, .075]) s.pipe([[.295, .75, e], [.365, .755, e], [.365, .775, e * .8]], .006, CHROME)
  s.lathe(.367, .778, 0, [[0, -.092], [.011, -.09], [.015, -.05], [.015, .05], [.011, .09], [0, .092]], GRIP, { axis: 'z', seg: 10 })
  for (const e of [-.012, .012]) s.bar(.388, .755, .035 + e * .4, .39, .47, .035 + e, .009, CHROME, { h: .003 }); s.lathe(.387, .77, .035, [[.012, -.003], [.016, 0], [.012, .003], [.008, 0], [.012, -.003]], CHROME, { axis: 'x', seg: 10 })
  s.bar(.388, .765, -.045, .388, .55, -.045, .012, GRIP); s.bar(.388, .55, -.045, .388, .5, -.045, .006, CHROME); s.box(.388, .42, -.045, .003, .08, .07, CHROME)
  // the bed of coals: black, ashen and glowing lumps
  for (let k = 0; k < 74; k++) {
    const a = k * 2.39996, r = .262 * sqrt((k + .5) / 74), q = .017 + (k * 7 % 5) * .0025, y = .676 + (1 - (r / .27) ** 2) * .032 + (k * 3 % 4) * .004
    s.lathe(cos(a) * r, y, sin(a) * r, [[0, -q * .4], [q, 0], [q * .85, q * .8], [0, q * 1.25]], [COAL, GLOW2, ASH, COAL, ASH2, GLOW, COAL][(k * 5 + (k >> 2)) % 7], { seg: 5, sharp: true })
  }
  s.lathe(0, .674, 0, [[.268, 0], [0, .012]], GLOW2, { seg: 20 })
  // the grate: a ring, two bearers and the rods, each as long as the ring is wide there
  const R = .284
  s.ring(0, GRATE, 0, R, .007, CHROME, { seg: 32 }); for (const e of [-.13, .13]) s.bar(-sqrt(R * R - e * e), GRATE - .006, e, sqrt(R * R - e * e), GRATE - .006, e, .006, CHROME)
  for (let k = -10; k <= 10; k++) { const x = k * .0265, h = sqrt(R * R - x * x); s.bar(x, GRATE, -h, x, GRATE, h, .0045, CHROME) }
  // the sausages: five in a row, two that have rolled off by themselves
  const y = GRATE + .003 + THICK
  for (const [x, z, a, k] of [[-.03, -.115, .05, 0], [-.045, -.06, -.06, 1], [-.02, -.004, .08, 0], [-.04, .052, -.04, 1], [-.015, .108, .06, 0], [.16, -.05, 1.35, 2], [.165, .1, 1.85, 1]]) s.stamp(korv(k), x, y, z, a)
}
// the lid, hung by its hook on the left side of the rim
function lid(s) {
  const x = -.345, y = .56, dome = [[0, -.2], [.1, -.194], [.19, -.165], [.255, -.115], [.295, -.05], [.305, 0]]
  s.lathe(x, y, 0, dome, ENAMEL, { axis: 'x', seg: 32 }); s.lathe(x, y, 0, dome.map(([r, h]) => [r * .97, h * .96]).reverse(), INSIDE, { axis: 'x', seg: 32 }); s.lathe(x, y, 0, [[.296, .001], [.308, -.004], [.31, .006], [.296, .008]], CHROME, { axis: 'x', seg: 32 })
}
function lidFine(s) {
  const x = -.345, y = .56
  s.pipe([[x - .01, y + .29, 0], [x - .005, y + .315, 0], [x + .045, y + .3, 0], [x + .05, y + .255, 0]], .005, CHROME)
  // its grip, the draught plate with its holes and the thermometer (which says far too much)
  for (const e of [-.06, .06]) s.bar(x - .18, y, e, x - .235, y, e, .008, CHROME); s.lathe(x - .238, y, 0, [[0, -.082], [.011, -.08], [.015, -.04], [.015, .04], [.011, .08], [0, .082]], GRIP, { axis: 'z', seg: 10 })
  s.lathe(x - .164, y + .19, 0, [[0, -.008], [.042, -.008], [.042, .008]], C.alu, { axis: 'x', seg: 16, sharp: true }); for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + .4; s.lathe(x - .174, y + .19 + sin(a) * .024, cos(a) * .024, [[0, 0], [.008, 0]], C.black, { axis: 'x', seg: 8 }) }
  s.lathe(x - .172, y - .17, 0, [[0, -.012], [.033, -.012], [.036, -.006], [.036, .02]], CHROME, { axis: 'x', seg: 18, sharp: true }); s.lathe(x - .186, y - .17, 0, [[0, 0], [.029, 0]], WHITE, { axis: 'x', seg: 18 }); s.bar(x - .188, y - .17, 0, x - .188, y - .186, .02, .003, REDPLATE)
}
function bottle(s) {
  const { x, z, r } = BOTTLE
  s.lathe(x, 0, z, [[.12, .05], [.12, 0], [.126, 0], [.126, .05]], C.steel, { seg: 24 })
  s.lathe(x, 0, z, [[.08, .035], [.126, .045], [r - .004, .075], [r, .11], [r, .4], [r - .006, .435], [.125, .48], [.075, .512], [.034, .522], [.034, .54]], STEEL, { seg: 28 })
  s.lathe(x, 0, z, [[r, .385], [r + .0015, .388], [r + .0015, .412], [r - .001, .415]], REDPLATE, { seg: 28 })
  // the collar round the valve, open towards the grill
  for (let k = 0; k < 14; k++) { const a = PI + .75 + k * (TAU - 1.5) / 14, e = a + (TAU - 1.5) / 14, p = b => [x + cos(b) * .088, z + sin(b) * .088], [ax, az] = p(a), [bx, bz] = p(e), hole = k % 5 === 2; s.bar(ax, hole ? .518 : .56, az, bx, hole ? .518 : .56, bz, .005, STEEL, { h: hole ? .045 : .13 }); s.bar(ax, .628, az, bx, .628, bz, .012, STEEL) }
}
function bottleFine(s) {
  const { x, z, r } = BOTTLE
  s.lathe(x, 0, z, [[r, .24], [r + .0025, .243], [r + .0025, .25], [r, .253]], C.alu2, { seg: 28 })
  s.lathe(x, .535, z, [[.02, 0], [.02, .02], [.013, .024], [.013, .06], [.006, .062], [.006, .078]], BRASS, { seg: 10, sharp: true }); s.lathe(x, .612, z, [[0, 0], [.03, 0], [.034, .007], [.03, .014], [0, .012]], C.dark, { seg: 12 })
  // the regulator, and the hose by way of the ground to a tap under the bowl's rim, where no hose should go
  s.bar(x, .572, z, x - .055, .572, z, .016, BRASS); s.lathe(x - .075, .557, z, [[0, 0], [.034, .002], [.036, .012], [.022, .026], [.012, .034], [0, .034]], C.blue, { seg: 16 })
  const way = [[x - .105, .57, z], [x - .16, .545, z + .02], [x - .215, .4, z + .06], [x - .245, .17, z + .12], [x - .29, .025, z + .2], [x - .37, .013, z + .27], [x - .46, .013, z + .22], [x - .5, .03, z + .1], [x - .515, .16, z + .05], [x - .535, .4, z + .04], [x - .575, .575, z + .035], [.293, .62, .13]]
  s.pipe(way, .0095, HOSE, { seg: 7, bend: 9 }); for (const [a, b] of [[way[0], way[1]], [way.at(-1), way.at(-2)]]) { const l = hypot(...a.map((v, i) => b[i] - v)), q = a.map((v, i) => v + (b[i] - v) / l * .025); s.bar(...a, ...q, .023, CHROME) }
  s.bar(.245, .62, .13, .3, .62, .13, .02, BRASS); s.bar(.28, .63, .13, .28, .655, .13, .007, BRASS); s.bar(.262, .657, .13, .305, .657, .13, .012, C.red, { h: .006 })
  // what it holds, on a plate riveted to it
  s.box(x, .2, z + r - .008, .19, .085, .014, WHITE); for (const e of [-.086, .086]) for (const y of [.21, .275]) s.lathe(x + e, y, z + r + .006, [[.004, 0], [0, .003]], CHROME, { axis: 'z', seg: 6 }); s.box(x, .211, z + r - .006, .155, .063, .014, REDPLATE)
  s.sign('GASOL', x, .2425, z + r + .012, .15, .058, 0, { bg: '#b8291f', fg: '#ffffff', glow: .5 })
}
// open fire forbidden: said in a picture and in words, on both sides of the post
function sign(s) {
  const x = -.9, y = 2.02
  s.lathe(x, 0, 0, [[.19, 0], [.19, .05], [.17, .075], [.03, .085]], C.conc, { seg: 20 }); s.lathe(x, 0, 0, [[.024, .08], [.024, 2.27], [0, 2.28]], C.steel, { seg: 12 })
  s.box(x, 1.255, .032, .84, .49, .012, WHITE); s.box(x, 1.255, -.032, .84, .49, .012, WHITE)
  for (const e of [1, -1]) {
    s.box(x, 1.275, e * .036, .8, .45, .012, REDPLATE); s.sign('ÖPPEN ELD\nFÖRBJUDEN', x, 1.5, e * .046, .8, .45, e > 0 ? 0 : PI, { bg: '#b8291f', fg: '#ffffff', glow: .5 })
    const disc = (r, z, p) => s.lathe(x, y, e * z, e > 0 ? [[0, -.006], [r, -.006], [r, 0], [0, 0]] : [[0, 0], [r, 0], [r, .006], [0, .006]], p, { axis: 'z', seg: 32, sharp: true })
    disc(.24, .036, REDPLATE); disc(.19, .039, WHITE)
    s.lathe(x, y - .05, e * .042, e > 0 ? [[.082, 0], [0, 0]] : [[0, 0], [.082, 0]], C.black, { axis: 'z', seg: 24 }); for (const [dx, l, w] of [[0, .23, .15], [-.045, .15, .075], [.05, .17, .06]]) s.leaf(x + dx, y - .065, e * .042, PI / 2, PI / 2, l, w, C.black, { droop: 0 })
    s.bar(x - .145, y + .145, e * .045, x + .145, y - .145, e * .045, .006, REDPLATE, { h: .042 })
  }
  for (const h of [1.36, 1.64, 1.9, 2.14]) s.box(x, h, 0, .075, .022, .06, C.steel, { fine: true })
}
function crate(s) {
  const { x, z, w, d, h } = CRATE
  for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(x + a * (w / 2 - .03), 0, z + b * (d / 2 - .03), .035, h - .018, .035, PINE2)
  for (let k = 0; k < 3; k++) { const y = .02 + k * .115, p = k % 2 ? PINE2 : PINE; for (const b of [-1, 1]) { s.box(x, y, z + b * (d / 2 - .007), w, .092, .014, p); s.box(x + b * (w / 2 - .007), y, z, .014, .092, d - .028, p) } }
  for (let k = 0; k < 4; k++) s.box(x, h - .018, z + (k - 1.5) * d / 4, w + .02, .018, d / 4 - .008, k % 2 ? PINE : PINE2)
}
// mustard, ketchup, the buns in their bag and a paper plate
function crateFine(s) {
  const { x, z, h } = CRATE, squeeze = (dx, dz, p, k) => { s.lathe(x + dx, h, z + dz, [[0, 0], [.027, .002], [.03, .012], [.03, .1 * k], [.026, .125 * k], [.013, .14 * k]], p, { seg: 14 }); s.lathe(x + dx, h + .14 * k, z + dz, [[.014, 0], [.014, .012], [.004, .045], [0, .046]], p === MUSTARD ? KETCHUP : WHITE, { seg: 10 }); s.lathe(x + dx, h + .035, z + dz, [[.0306, 0], [.0306, .05]], PAPER, { seg: 14 }) }
  squeeze(-.17, -.09, MUSTARD, 1); squeeze(-.095, -.115, KETCHUP, 1.1)
  s.lathe(x - .1, h, z + .07, [[.055, .002], [.09, .014], [.088, .016], [.054, .005], [0, .005]], PAPER, { seg: 22 }); s.stamp(korv(1), x - .11, h + .02, z + .06, .5); s.stamp(korv(0), x - .09, h + .02, z + .1, .35)
  for (let k = 0; k < 6; k++) { const bx = x + .07 + (k % 2) * .075, bz = z - .07 + (k >> 1) * .068; s.rbox(bx, h, bz, .07, .042, .062, .02, BUN, { puff: .006 }) }
}

export function buildGrill(s) {
  kettle(s); lid(s); bottle(s); sign(s); crate(s)
  // (the small things are a piece of their own, drawn only by somebody near enough to see them)
  s.chunk('grill', { near: 45 })
  kettleFine(s); lidFine(s); bottleFine(s); crateFine(s)
  s.soft(0, 0, 0, 1.1, 1, { k: .55, r: .4 }); s.soft(BOTTLE.x, 0, BOTTLE.z, .5, .5, { k: .6, r: .16 }); s.soft(CRATE.x, 0, CRATE.z, .66, .56, { k: .6, r: .13 }); s.soft(-.9, 0, 0, .56, .56, { k: .5, r: .14 })
  s.chunk('safety')
  // open fire, its light on what lies over it, and a little smoke. (The crate with its bottles is too high to be taken for a step.)
  for (const [x, z, k] of [[-.17, .02, .1], [.12, -.13, .13], [.1, .1, .09]]) s.fire(x, .72, z, k)
  s.lamp(0, 1.02, 0, 'ember', 1, { body: false }); s.steam(0, .95, 0, .3, { rise: .7, size: .28 })
  s.post(0, 0, .36, 0, .95); s.post(BOTTLE.x, BOTTLE.z, BOTTLE.r, 0, .65); s.post(-.9, 0, .06, 0, 2.3); s.wall(CRATE.x, CRATE.z, CRATE.w, CRATE.d, 0, CRATE.h + .2)
}
