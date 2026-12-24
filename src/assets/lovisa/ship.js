// The cargo ship at Valkom's quay: a small coaster that carries sawn timber, bow towards +x, floating with y = -.9 at the
// water. A raked bow with a bulb, a raised forecastle and poop, two deck cranes between three hatches, the timber
// stacked on them, and the house aft with its bridge and funnel. userData.timber: the deck cargo, a mesh of its own, taken
// off when the ship carries rubbish instead (world/lovisa.js). The lines are shaped with nature/hull.js.
import * as THREE from 'three/webgpu'
import { clamp, lerp } from '../../world/geo.js'
import { part, merge, box, cyl, ball, mesh } from '../../world/kit.js'
import { block, deck, rod, sheet, shell } from '../nature/hull.js'

const BLUE = 0x2d4a63, RED = 0xb03a2e, WHITE = 0xf4f1ea, DECK = 0x4f6b5c, HATCH = 0x8b9a94, STEEL = 0x8f989d, DARK = 0x1c2428, GLASS = 0x2f4a58, YELLOW = 0xe4b45c, ORANGE = 0xf07a1c, SAWN = 0xc9a26b
const WATER = -.9, MAIN = 1.2, FORE = 2.7, POOP = 2.3, N = 30, turned = Math.PI / 2
// how far along the hull the raised decks at its ends reach
const FC = 17.2, PD = -9.4

// a line round the hull from the stern, at x0, to the stem, at x1: full amidships, drawn in aft by tuck, its bow blunter
// the higher p is
const K = Array.from({ length: N + 1 }, (_, i) => i / N)
const half = (k, tuck, p) => 4 * (1 - tuck * clamp((.2 - k) / .2, 0, 1) ** 2) * (k === 1 ? 0 : Math.pow(1 - clamp((k - .7) / .3, 0, 1) ** p, .72))
const line = (x0, x1, y, tuck, p) => K.map(k => [lerp(x0, x1, k), y, half(k, tuck, p)])
// a line cut off at x = a or b, its end put exactly there
function cut(l, a, b) {
  const at = x => { const i = Math.max(1, l.findIndex(q => q[0] >= x)), [p, q] = [l[i - 1], l[i]], k = (x - p[0]) / (q[0] - p[0]); return p.map((v, j) => lerp(v, q[j], k)) }
  return [...(a > l[0][0] ? [at(a)] : []), ...l.filter(q => q[0] > a + 1e-3 && q[0] < b - 1e-3 || q === l[0] && a <= q[0] || q === l.at(-1) && b >= q[0]), ...(b < l.at(-1)[0] ? [at(b)] : [])]
}
const inset = (l, d) => l.map(([x, y, z]) => [x, y, Math.max(0, z - d)])
const along = (l, x) => cut(l, x, 99)[0][2]

// a railing over points [x, y, z]: posts, a rail and a wire under it
function railing(pts, h = .75) {
  const up = (q, k) => [q[0], q[1] + h * k, q[2]]
  return [...pts.map(q => rod(q, up(q, 1), .035, WHITE)), ...pts.slice(1).flatMap((q, i) => [rod(up(pts[i], 1), up(q, 1), .04, WHITE), rod(up(pts[i], .5), up(q, .5), .022, WHITE)])]
}
const ring = (x0, x1, y, z, step = 1.3) => {
  const n = Math.round((x1 - x0) / step), out = []
  for (let i = 0; i <= n; i++) out.push([lerp(x0, x1, i / n), y, z])
  return out
}

function hull(g) {
  const bottom = line(-18.4, 21.6, -2.4, .75, 2), low = line(-19.4, 22.4, WATER - .1, .3, 2.1), water = line(-19.6, 22.6, WATER + .16, .24, 2.15), stripe = line(-19.7, 22.7, WATER + .3, .22, 2.2)
  const main = line(-20.3, 24, MAIN, .1, 2.6)
  g.push(...shell([bottom, low, water, stripe, main], [RED, RED, WHITE, BLUE]), deck(bottom, RED, { under: true }))
  // the bulb under the stem
  g.push(part(ball(.75, 2), RED, { x: 22.3, y: -1.75, sx: 2, sy: .85, sz: .9 }))
  // the main deck, and the raised ends over it: their sides go on up from it
  g.push(deck(main, DECK))
  const fl = cut(main, FC, 99), top = fl.map(([x, , z], i) => { const k = i / (fl.length - 1); return [x + k, FORE, z + (k < 1 ? .28 * Math.sin(Math.PI * k) : 0)] })
  g.push(...shell([fl, top], [BLUE]), deck(top, DECK))
  // (its bulwark, standing round the bow)
  const lip = top.map(([x, , z], i) => [x + .3 * i / top.length, FORE + .55, z]), inner = inset(lip, .1).map(([x, y, z], i) => [x - (i === top.length - 1 ? .25 : 0), y, z]), base = inner.map(([x, , z]) => [x, FORE, z])
  g.push(...shell([top, lip], [BLUE]))
  for (const s of [-1, 1]) { const on = l => l.map(([x, y, z]) => [x, y, s * z]); g.push(sheet([on(lip), on(inner)], WHITE, s < 0), sheet([on(inner), on(base)], BLUE, s < 0)) }
  const pl = cut(main, -99, PD), ph = pl.map(([x, , z]) => [x, POOP, z])
  g.push(...shell([pl, ph], [BLUE]), deck(ph, DECK), sheet([[[PD, MAIN, along(main, PD)], [PD, MAIN, -along(main, PD)]], [[PD, POOP, along(main, PD)], [PD, POOP, -along(main, PD)]]], WHITE))
  // the bulwark along the main deck, with its stays, a white strake outside, and the rubbing bands
  const side = cut(main, PD, FC)
  for (const s of [-1, 1]) {
    const on = (l, y, d = 0) => l.map(([x, , z]) => [x, y, s * (z - d)])
    g.push(sheet([on(side, MAIN), on(side, MAIN + .62)], BLUE, s < 0), sheet([on(side, MAIN + .62), on(side, MAIN + .62, .1)], WHITE, s < 0), sheet([on(side, MAIN + .62, .1), on(side, MAIN, .1)], BLUE, s < 0))
    for (let x = PD + 1.2; x < FC; x += 1.6) g.push(part(box(.06, .55, .22), BLUE, { x, y: MAIN, z: s * (along(main, x) - .2) }))
    g.push(sheet([on(side, MAIN - .5, -.05), on(side, MAIN - .34, -.05)], WHITE, s < 0))
    // the draught marks, and the anchor in its hawse
    for (const x of [-17.2, 1.5, 19.4]) for (let k = 0; k < 5; k++) g.push(part(box(k % 2 ? .3 : .46, .07, .04), WHITE, { x, y: WATER + .42 + k * .22, z: s * (lerp(along(stripe, x), along(main, x), .06 + k * .105) + .02), ry: x > 9 ? s * .3 : 0 }))
    const ax = 21.1, az = lerp(along(main, ax), along(top, ax), .3)
    g.push(part(cyl(.42, .42, .1, 14), DARK, { x: ax, y: MAIN + .1, z: s * (az - .02), rx: s * turned, ry: 0 }), part(box(.16, .95, .14), STEEL, { x: ax, y: MAIN - .75, z: s * (az + .02), ry: s * .7 }), part(box(.85, .2, .2), STEEL, { x: ax, y: MAIN - .85, z: s * (az + .02), ry: s * .7 }))
  }
  // the rudder and the propeller
  g.push(part(box(1.1, 1.7, .16), RED, { x: -19.6, y: -2.5 }), part(cyl(.2, .25, .7, 10), YELLOW, { x: -18.3, y: -1.75, rz: turned }))
  for (let i = 0; i < 4; i++) g.push(part(box(.08, .72, .3).rotateY(.6).rotateX(i * turned), YELLOW, { x: -18.75, y: -1.75 }))
  return { main, top, poop: ph }
}

// where the hatches lie along the deck, their middles
const HOLDS = [-5.1, 3.4, 11.9], LONG = 6.8, CRANES = [-.85, 7.65]
const HATCH_Y = MAIN + .75

function cargo(g) {
  for (const x of HOLDS) {
    g.push(part(box(LONG, .6, 6), HATCH, { x, y: MAIN }), part(box(LONG + .16, .15, 6.2), WHITE, { x, y: MAIN + .6 }))
    // the covers' folds, and the coaming's stiffeners
    for (let k = 1; k < 5; k++) g.push(part(box(.07, .05, 6.1), DARK, { x: x - LONG / 2 + k * LONG / 5, y: HATCH_Y }))
    for (const s of [-1, 1]) for (let k = 0; k <= 6; k++) g.push(part(box(.08, .55, .14), HATCH, { x: x - LONG / 2 + .2 + k * (LONG - .4) / 6, y: MAIN, z: s * 3.05 }))
  }
  for (const [i, x] of CRANES.entries()) {
    // a deck crane: its pillar, the house with the cab, the jib laid down aft over the cargo on its wires, the hook
    const y = MAIN + 4.6, tip = [x - 7.2, y + 1.15, 0]
    g.push(part(cyl(.55, .75, .5, 14), YELLOW, { x, y: MAIN }), part(cyl(.5, .55, 4.1, 14), YELLOW, { x, y: MAIN + .5 }), part(cyl(.72, .72, .18, 14), DARK, { x, y: y - .1 }))
    g.push(block([[x - .75, y + .08], [x + .85, y + .08], [x + .85, y + 1.5], [x + .1, y + 2.3], [x - .35, y + 2.3], [x - .75, y + 1.2]], .62, YELLOW), part(box(.8, .85, .5), WHITE, { x: x - .5, y: y + .2, z: .86 }), part(box(.72, .5, .42), GLASS, { x: x - .58, y: y + .5, z: .92 }), part(box(.5, .7, .9), DARK, { x: x + .95, y: y + .35 }))
    for (const s of [-1, 1]) {
      g.push(rod([x - .7, y + .5, s * .42], [tip[0], tip[1], s * .16], .1, YELLOW), rod([x - .1, y + 2.25, s * .2], [tip[0] + .2, tip[1] + .1, s * .1], .025, DARK))
      for (let k = 0; k < 5; k++) { const a = .1 + k * .18, b = a + .09, q = (t, e) => [lerp(x - .7, tip[0], t), lerp(y + .5, tip[1], t), e * lerp(.42, .16, t)]; g.push(rod(q(a, s), q(b, -s), .035, YELLOW)) }
    }
    g.push(part(cyl(.22, .22, .5, 10), DARK, { x: tip[0], y: tip[1], z: -.25, rx: turned }), rod(tip, [tip[0], tip[1] - .6, 0], .025, DARK), part(box(.24, .34, .2), i ? RED : ORANGE, { x: tip[0], y: tip[1] - .92 }))
    // the rungs up the pillar
    for (let k = 0; k < 8; k++) g.push(part(box(.05, .04, .4), WHITE, { x: x + .62, y: MAIN + .7 + k * .45 }))
  }
  // vents and the walkway's bollards between the hatches
  for (const x of CRANES) for (const s of [-1, 1]) g.push(part(cyl(.13, .13, .9, 8), WHITE, { x, y: MAIN, z: s * 2.3 }), part(cyl(.26, .2, .22, 10), WHITE, { x, y: MAIN + .9, z: s * 2.3 }))
}

// the timber on the hatches: packages of boards, some wrapped at the mill, held by uprights and lashed down
function timber() {
  const g = []
  for (const [h, x] of HOLDS.entries()) {
    for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++) for (let i = 0; i < 5; i++) {
      const n = (h * 7 + j * 5 + k * 3 + i * 11) % 10, X = x + (j - .5) * 3.3, Y = HATCH_Y + .08 + k * 1.04, Z = (i - 2) * 1.16, wrapped = n < 4
      g.push(part(box(3.14, .92, 1.08), wrapped ? WHITE : [SAWN, 0xd6b27c, 0xbd935c][n % 3], { x: X, y: Y, z: Z }))
      if (wrapped) g.push(part(box(3.16, .2, 1.1), n % 2 ? 0x2f7a52 : 0x2f6fb3, { x: X, y: Y + .36, z: Z }))
      // the boards' ends and layers, and the laths between the packages
      else for (const y of [.22, .45, .68]) g.push(part(box(3.15, .025, 1.09), 0x9c7644, { x: X, y: Y + y, z: Z }))
      if (i === 2) for (const u of [-1, 1]) g.push(part(box(.1, .09, 5.7), 0x8a6a40, { x: X + u, y: Y - .08 }))
    }
    const top = HATCH_Y + 2.06
    for (const u of [-2.7, -1, 1, 2.7]) {
      g.push(part(box(.09, .03, 5.86), 0xe07a2a, { x: x + u, y: top }))
      for (const s of [-1, 1]) g.push(rod([x + u, top, s * 2.92], [x + u, MAIN + .3, s * 3.45], .03, 0xe07a2a))
    }
    for (const u of [-3.2, -1.7, 0, 1.7, 3.2]) for (const s of [-1, 1]) g.push(part(box(.14, 2.1, .12), STEEL, { x: x + u, y: HATCH_Y - .1, z: s * 3.0 }))
  }
  return mesh(merge(g))
}

// the house aft: four storeys, the bridge out over the ship's sides, the funnel behind it
function house(g, poop) {
  const tier = (x0, x1, y, h, z) => g.push(part(box(x1 - x0, h, z * 2), WHITE, { x: (x0 + x1) / 2, y }), part(box(x1 - x0 + .5, .12, z * 2 + .5), 0xc9cbc6, { x: (x0 + x1) / 2, y: y + h - .06 }))
  tier(-17.6, -10.6, POOP, 1.7, 3.1); tier(-17.2, -11, POOP + 1.7, 1.7, 3); tier(-16.6, -11.3, POOP + 3.4, 1.7, 2.9)
  const B = POOP + 5.1
  g.push(part(box(3.9, 1.75, 5.8), WHITE, { x: -13.35, y: B }), part(box(1.7, .16, 8.4), 0xc9cbc6, { x: -12.4, y: B - .02 }), part(box(4.5, .2, 6.4), BLUE, { x: -13.3, y: B + 1.75 }), part(box(4.1, .1, 6), WHITE, { x: -13.3, y: B + 1.95 }))
  // the bridge's windows, leaning out, with their mullions; the wings' bulwarks
  g.push(block([[-11.42, B + .75], [-11.36, B + .75], [-11.12, B + 1.5], [-11.42, B + 1.5]], 2.75, GLASS)); for (let k = 0; k <= 7; k++) g.push(rod([-11.34, B + .72, -2.75 + k * 5.5 / 7], [-11.1, B + 1.54, -2.75 + k * 5.5 / 7], .05, WHITE))
  for (const s of [-1, 1]) {
    g.push(part(box(3.1, .7, .06), GLASS, { x: -13.1, y: B + .78, z: s * 2.9 })); for (const x of [-14, -13.1, -12.2]) g.push(part(box(.09, .75, .1), WHITE, { x, y: B + .76, z: s * 2.9 }))
    g.push(part(box(1.7, .75, .08), WHITE, { x: -12.4, y: B + .14, z: s * 4.18 }), part(box(.08, .75, 1.3), WHITE, { x: -11.58, y: B + .14, z: s * 3.55 }), part(box(.08, .75, 1.3), WHITE, { x: -13.22, y: B + .14, z: s * 3.55 }))
    // the sidelights on the wings: green to starboard, red to port
    g.push(part(box(.4, .26, .14), s > 0 ? 0x19b677 : 0xe63220, { x: -12.2, y: B + .55, z: s * 4.28 }), part(box(.5, .06, .24), DARK, { x: -12.2, y: B + .49, z: s * 4.28 }))
    // portholes and doors down the sides, a stair from storey to storey, railings round the decks
    for (const [y, z, x0, n] of [[POOP + .75, 3.1, -16.8, 5], [POOP + 2.5, 3, -16.5, 5], [POOP + 4.2, 2.9, -15.9, 4]]) for (let k = 0; k < n; k++) g.push(part(box(.5, .46, .04), DARK, { x: x0 + k * 1.15, y: y - .03, z: s * z }), part(box(.4, .36, .06), GLASS, { x: x0 + k * 1.15, y: y + .02, z: s * z }))
    g.push(part(box(.7, 1.35, .06), BLUE, { x: -11.2, y: POOP + .08, z: s * 3.1 }), part(box(.24, .24, .08), GLASS, { x: -11.2, y: POOP + .95, z: s * 3.1 }))
    for (const [x0, y, z] of [[-17.8, POOP + 1.7, 3.28], [-17.4, POOP + 3.4, 3.18]]) g.push(...railing(ring(x0, -10.8, y, s * z, 1.4), .65))
    g.push(...railing(cut(poop, -99, PD).map(([x, y, z]) => [x, y, s * (z - .12)]), .7))
    // the lifeboats in their davits
    g.push(part(ball(1, 2), ORANGE, { x: -15.4, y: POOP + 4.35, z: s * 3.72, sx: 1.5, sy: .55, sz: .56 }), part(box(2.9, .1, 1.16), WHITE, { x: -15.4, y: POOP + 4.24, z: s * 3.72 }), part(box(.9, .5, .7), ORANGE, { x: -15.9, y: POOP + 4.6, z: s * 3.72 }))
    for (const x of [-16.4, -14.4]) g.push(rod([x, POOP + 3.4, s * 2.95], [x, POOP + 5.2, s * 3.1], .08, WHITE), rod([x, POOP + 5.2, s * 3.1], [x, POOP + 5.35, s * 3.75], .08, WHITE), rod([x, POOP + 5.35, s * 3.75], [x, POOP + 4.8, s * 3.75], .025, DARK))
    // life rings on the front
    g.push(part(new THREE.TorusGeometry(.26, .08, 6, 14).rotateY(turned), ORANGE, { x: -10.92, y: POOP + 2.6, z: s * 2.4 }))
  }
  for (const [y, x, w] of [[POOP + .72, -10.6, 5], [POOP + 2.47, -11, 5], [POOP + 4.17, -11.3, 5]]) for (let k = 0; k < w; k++) g.push(part(box(.04, .56, .74), DARK, { x, y: y - .04, z: (k - 2) * 1.05 }), part(box(.06, .46, .64), GLASS, { x, y, z: (k - 2) * 1.05 }))
  // the mast over the bridge with its yard, radars and lamp; a radome; aerials
  const M = B + 2.05
  g.push(part(cyl(.11, .17, 3.2, 8), WHITE, { x: -13.6, y: M }), part(box(.14, .12, 2.6), WHITE, { x: -13.6, y: M + 2.2 }), part(box(.9, .08, .6), WHITE, { x: -13.2, y: M + 1.35 }), part(box(.2, .14, 1.9), DARK, { x: -13, y: M + 1.6, ry: .5 }), part(cyl(.09, .11, .2, 8), STEEL, { x: -13, y: M + 1.42 }), part(cyl(.1, .1, .22, 8), 0xfff6d8, { x: -13.6, y: M + 3.2 }))
  g.push(part(cyl(.14, .18, .4, 8), WHITE, { x: -14.7, y: M, z: 1.9 }), part(ball(.45, 2), WHITE, { x: -14.7, y: M + .75, z: 1.9 }), rod([-14.9, M, -2], [-14.9, M + 2.3, -2], .025, STEEL), rod([-12, M, 2.4], [-12, M + 1.7, 2.4], .02, STEEL)); for (const s of [-1, 1]) g.push(rod([-13.6, M + 2.9, 0], [-14.9, M, s * 1.1], .02, DARK), rod([-13.6, M + 2.25, s * 1.2], [-13.6, M + 2.65, s * 1.2], .02, STEEL))
  // the funnel: the owner's yellow with a blue band and a black top, its pipes, the louvres
  const F = POOP + 3.4
  g.push(block([[-19.1, F - 1.7], [-17.2, F - 1.7], [-17.2, F], [-19.1, F]], 1.5, WHITE))
  const bandAt = (y0, y1, c, w = .95) => g.push(block([[-18.95 - (y0 - F) * .1, y0], [-17.15 - (y0 - F) * .16, y0], [-17.15 - (y1 - F) * .16, y1], [-18.95 - (y1 - F) * .1, y1]], w, c))
  bandAt(F, F + 1.6, YELLOW); bandAt(F + 1.6, F + 2.4, BLUE, .96); bandAt(F + 2.4, F + 3, YELLOW); bandAt(F + 3, F + 3.35, DARK, .97)
  for (const [x, z] of [[-18.7, -.4], [-18.7, .4], [-18.1, 0]]) g.push(part(cyl(.15, .15, .7, 8), DARK, { x, y: F + 3.3, z })); for (let k = 0; k < 4; k++) for (const s of [-1, 1]) g.push(part(box(1, .07, .05), DARK, { x: -18.15, y: F + .4 + k * .2, z: s * .96 }))
  // the ensign at the stern
  g.push(rod([-20, POOP, 0], [-20.7, POOP + 2.3, 0], .04, WHITE), part(box(1.5, .9, .03), WHITE, { x: -21.4, y: POOP + 1.35 }), part(box(.24, .9, .05), 0x1f4f9a, { x: -21.15, y: POOP + 1.35 }), part(box(1.5, .24, .05), 0x1f4f9a, { x: -21.4, y: POOP + 1.68 }))
  for (const s of [-1, 1]) g.push(part(cyl(.32, .32, .8, 10), DARK, { x: -18.9, y: POOP + .45, z: s * 2.4 - .4, rx: turned }), part(box(.9, .3, 1), STEEL, { x: -18.9, y: POOP, z: s * 2.4 }))
}

function forecastle(g, top) {
  // the foremast with its light, the windlasses, their chains to the hawse pipes, bollards, the break's ladder and doors
  g.push(part(cyl(.1, .17, 4.2, 8), WHITE, { x: 19, y: FORE }), part(box(.12, .1, 1.5), WHITE, { x: 19, y: FORE + 3.2 }), part(cyl(.1, .1, .22, 8), 0xfff6d8, { x: 19, y: FORE + 4.2 }), rod([19, FORE + 4, 0], [24.4, FORE + .4, 0], .02, DARK))
  for (const s of [-1, 1]) {
    g.push(part(box(.9, .45, .9), STEEL, { x: 20.4, y: FORE, z: s * 1 }), part(cyl(.36, .36, .7, 12), DARK, { x: 20.4, y: FORE + .55, z: s * 1 - .35, rx: turned }), part(cyl(.44, .44, .08, 12), RED, { x: 20.4, y: FORE + .55, z: s * 1.38 - .04, rx: turned }), rod([20.7, FORE + .5, s * 1], [21.6, FORE + .05, s * 1.5], .06, DARK))
    for (const [x, z] of [[18, 3], [22.7, 1.3]]) for (const u of [-.22, .22]) g.push(part(cyl(.13, .13, .42, 8), DARK, { x: x + u, y: FORE, z: s * z }), part(cyl(.17, .17, .07, 8), DARK, { x: x + u, y: FORE + .42, z: s * z }))
    g.push(part(box(.05, 1.25, .75), BLUE, { x: FC - .02, y: MAIN + .1, z: s * 1.5 }))
  }
  g.push(sheet([[[FC, MAIN, -along(top, FC)], [FC, MAIN, along(top, FC)]], [[FC, FORE, -along(top, FC)], [FC, FORE, along(top, FC)]]], WHITE), part(box(1.2, .3, 1), WHITE, { x: 17.9, y: FORE, z: 0 }))
  g.push(...railing([-3, -1.5, 0, 1.5, 3].map(z => [FC + .1, FORE, z]), .7))
  for (let k = 0; k < 6; k++) g.push(part(box(.06, .05, .5), YELLOW, { x: FC - .08, y: MAIN + .2 + k * .25, z: 2.7 }))
}

// the ship, its hull, house and gear one mesh and its timber another
function ship() {
  const g = [], { top, poop } = hull(g)
  cargo(g); house(g, poop); forecastle(g, top)
  const o = new THREE.Group(), load = timber()
  o.add(mesh(merge(g)), load)
  o.userData.timber = load
  return o
}

export { ship }
