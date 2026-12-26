// Näste's van, in metres: +x ahead, +z its right, the ground y = 0. Its body is sheet metal (skin.js) with everything cut
// out of it, its cab is what one sees from the driver's seat. As plain arrays (world/oil/oilkit.js); rides.js makes meshes of
// it. No DOM, no three.js.
import { NASTE_BLUE, NASTE_DEEP } from '../../world/refineryplan.js'
import { Buf, PAINT as C, createSite, paint } from '../../world/oil/oilkit.js'
import { both, box2, disc, poly, rounded, skin } from './skin.js'
import { smooth } from '../../world/geo.js'

export const VAN = { front: 1.72, back: -1.5, track: .84, r: .355, eye: [.44, 1.62, -.43], wheel: [1.06, 1.17, -.43], lean: .5, dials: [1.2245, 1.2447, -.43, .36, .112, .3], lamps: [2.6, .8, .74], tails: [-2.64, 1.12, .93], beacon: [.35, 2.42] }
// the steering wheel's radius, and how many times further than the front wheels it is turned
export const RIM = .185, STEERED = 2.5
// how far in under the sheet metal the cab's lining lies; where along the door its window begins, behind the mirror's plate
const LINING = .062, SAIL = 1.45
const W = 1.0, R = .1, FLAT = W - R, Q = FLAT + R * Math.PI / 2
// its outline from the side, round from under the front bumper over the roof to under the back one
const SIDE = [[2.42, .24, 0], [2.6, .27, .1], [2.665, .5, .16], [2.655, .8, .2], [2.56, 1.02, .2], [1.98, 1.235, .16], [1.16, 2.13, .3], [.5, 2.29, .5], [-1.2, 2.33, .6], [-2.54, 2.29, .2], [-2.635, 1.3, .5], [-2.665, .42, .12], [-2.55, .27, .1], [-2.4, .25, 0]]
const line = rounded(SIDE), S = (x, y) => line.at(x, y)
// what presses the plain extruded shape into a car's: narrower at the top and the nose, a crease along the waist, arches
const _s = [0, 0]
function form(x, y, z) {
  const side = smooth(.7, .97, Math.abs(z) / W), up = Math.max(0, y - 1.05), nose = Math.max(0, x - 1.5), tail = Math.max(0, -x - 2.1)
  let k = 1 - .088 * (up / 1.2) ** 1.5 - .125 * (nose / 1.16) ** 2.3 - .03 * (tail / .56) ** 2 - .028 * smooth(.55, .25, y)
  k += side * (-.016 * Math.exp(-(((y - 1.02) / .05) ** 2)) + .008 * Math.exp(-(((y - 1.1) / .05) ** 2)) - .012 * Math.exp(-(((y - .6) / .12) ** 2)))
  for (const a of [VAN.front, VAN.back]) { const d = Math.hypot(x - a, y - VAN.r); k += side * .022 * Math.exp(-(((d - .45) / .055) ** 2)) * smooth(2.6, 2.3, Math.abs(x)) }
  return [x, y, z * k]
}
const normalAt = s => { const a = line.pos(s + .012, [0, 0]), b = line.pos(s - .012, [0, 0]), l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return [(a[1] - b[1]) / l, (b[0] - a[0]) / l] }
// (the outline goes round against the clock seen from the right: outwards is to its right)
const strip = (s, q, d = 0) => {
  const [x, y] = line.pos(s, _s), n = normalAt(s), a = Math.max(0, Math.abs(q) - FLAT) / R, sn = Math.sign(q), r = R - d
  return form(x - n[0] * R + n[0] * r * Math.cos(a), y - n[1] * R + n[1] * r * Math.cos(a), a ? sn * (FLAT + Math.sin(a) * r) : q)
}
const flank = sg => (x, y, d = 0) => form(x, y, sg * (W - d))
const outline = (() => { const f = poly(line.p.filter((_, i) => i % 3 === 0 || i === line.p.length - 1)); return (x, y) => f(x, y) + R - .004 })()

const M = {
  white: paint(0xf0f1ec, .86), blueSide: paint(NASTE_DEEP, .86), pale: paint(0x6fb4ea, .84), plastic: paint(0x23272a, .25), shell: paint(0x3a4146, .3), rubber: paint(0x141617, .1), black: paint(0x0b0d0e, .6), chrome: paint(0xd8dddf, .95), silver: paint(0xa9b0b3, .7), bowl: paint(0x5b6468, .9),
  mirror: paint(0x07080a, .2) /* (black: they show nothing) */, red: paint(0xb01810, .8), amber: paint(0xd87a12, .8), glass: paint(0x8fa6ad, 1), under: paint(0x101213, .05),
  dash: paint(0x2b2f32, .3, { room: .3 }), dash2: paint(0x3d4347, .32, { room: .3 }), soft: paint(0x565d61, .16, { room: .3 }), roof: paint(0xb9b8ae, .05, { room: .3 }), seat: paint(0x2a3134, .08, { room: .3 }), seat2: paint(NASTE_BLUE, .1, { room: .3 }), mat: paint(0x191b1c, .05, { room: .3 }), trim: paint(0x9aa2a5, .7, { room: .3 }), dial: paint(0xe9eee6, 0, { glow: .42, room: .3 }), blue: paint(0x59c8ff, 0, { glow: .6 }), dot: paint(0xf2f4ec, .1, { glow: .25, room: .3 }), warn: paint(0xff5a2a, 0, { glow: .7 }), wood: paint(0x9a7448, .2, { room: .3 }), hivis: paint(0xe8e337, .12, { glow: .1, room: .3 }), paper: paint(0xf2efe2, .05, { room: .3 }), cup: paint(0xeae4d2, .4, { room: .3 }), helmet: paint(0xf4f5f0, .75, { room: .3 }), skinny: paint(0xc98f68, .25, { room: .3 }), pine: paint(0x1f7a46, .1, { room: .3 }), tool: paint(0xb8291f, .5, { room: .3 }), blueBox: paint(0x2f69a3, .5, { room: .3 }), shelf: paint(0x8b9296, .5, { room: .3 }), ply: paint(0xa98a5c, .15, { room: .3 }),
}
const WIND = [S(1.93, 1.29), S(1.2, 2.09)], REAR = [S(-2.6, 1.98), S(-2.62, 1.3)], sMid = (a, b) => [(a + b) / 2, Math.abs(b - a) / 2]
const sweep = (x, y) => .66 + .94 * smooth(-.1, -2.75, x) ** 1.35 - y

export function buildVan({ low = false } = {}) {
  const body = new Buf(), glass = new Buf(), g = low ? .17 : .05, n = l => Math.max(2, Math.round(l / g))
  // ----- the flanks -----
  const arches = [VAN.front, VAN.back].map(x => ({ f: both(disc(x, VAN.r, .435), (_, y) => -y - 9), p: null, lip: M.under, deep: .16 }))
  // (the door's window, but for its foremost corner: a blind plate there carries the mirror)
  const door = poly([[1.62, 1.33], [1.03, 1.98], [.5, 2.0], [.46, 1.27]], .045), opening = both(door, x => x - SAIL)
  for (const sg of [-1, 1]) {
    const surf = flank(sg), off = { f: (x, y) => -outline(x, y), p: null }
    skin(body, { surf, u: [-2.68, 2.68, n(5.36)], v: [.22, 2.36, n(2.14)], zones: [
      off, ...arches, { f: opening, p: M.glass, to: glass, sink: .014, lip: M.rubber, deep: LINING + .002 }, { f: door, p: M.plastic },
      { f: (_, y) => y - .44, p: M.plastic }, { f: (x, y) => -sweep(x, y), p: M.blueSide }, { f: (x, y) => -(sweep(x, y) + .055), p: M.pale },
    ], rest: M.white })
    if (!low) {
      // (its inside: the cab's dark below the window and light above, the load's bare ply)
      const liner = (u, zones, rest) => skin(body, { surf, u, v: [.3, 2.32, 26], zones: [{ f: (x, y) => -outline(x, y), p: null }, ...arches.map(a => ({ f: a.f, p: null })), { f: opening, p: null }, { f: door, p: M.dash }, ...zones], rest, depth: LINING, flip: true })
      liner([-.4, 2.5, 36], [{ f: (_, y) => y - 1.23, p: M.dash2 }], M.roof); liner([-2.6, -.4, 26], [{ f: (_, y) => y - 1.5, p: M.ply }], M.silver)
    }
  }
  // ----- over the top, from bumper to bumper -----
  const [wm, wh] = sMid(...WIND), [rm, rh] = sMid(...REAR), lamp = box2(S(2.63, .8), .87, .105, .19, .05), grille = box2(S(2.66, .66), 0, .085, .55, .03), lamps = (u, v) => lamp(u, Math.abs(v)), wind = (u, v) => box2(wm, 0, wh, .905 + (u - WIND[0]) * -.012, .07)(u, v), pane = box2(rm, .43, rh, .345, .06), panes = (u, v) => pane(u, Math.abs(v)), tail = box2(S(-2.65, 1.12), 1.0, .42, .085, .02), tails = (u, v) => tail(u, Math.abs(v)), low1 = box2(S(2.66, .4), 0, .05, .7, .02)
  // (the blue runs out over the front corners, down into the bumper)
  const over = (u, v = 9) => { const [x, y] = line.pos(u, [0, 0]); return x < 0 ? -sweep(x, y) : y - .66 + Math.max(0, FLAT + .06 - Math.abs(v)) * .7 }
  skin(body, { surf: strip, u: [0, line.length, n(line.length)], v: [-Q, Q, n(Q * 2)], zones: [
    { f: wind, p: M.glass, to: glass, sink: .014, lip: M.black, deep: LINING + .002 }, { f: (u, v) => wind(u, v) - .035, p: M.black },
    { f: panes, p: M.glass, to: glass, sink: .014, lip: M.rubber, deep: LINING + .002 }, { f: lamps, p: M.bowl, sink: .075, lip: M.black }, { f: grille, p: M.under, sink: .06, lip: M.black }, { f: low1, p: M.under, sink: .05, lip: M.plastic },
    { f: (u, v) => Math.max(tails(u, v), box2(S(-2.65, 1.0), 0, .06, 2, 0)(u, v)), p: M.amber }, { f: (u, v) => Math.max(tails(u, v), box2(S(-2.65, .8), 0, .06, 2, 0)(u, v)), p: M.chrome }, { f: tails, p: M.red },
    { f: u => line.pos(u, [0, 0])[1] - .5, p: M.plastic }, { f: over, p: M.blueSide }, { f: (u, v) => over(u, v) - .055, p: M.pale },
  ], rest: M.white })
  if (!low) {
    // (the lining goes round the corners down to the flanks', so that no sky shows between them)
    skin(body, { surf: strip, u: [S(1.99, 1.24), S(-2.6, .5), 90], v: [-Q, Q, 40], zones: [{ f: wind, p: null }, { f: panes, p: null }, { f: u => u - S(1.4, 1.86), p: M.dash }, { f: u => u - S(-.4, 2.33), p: M.roof }], rest: M.silver, depth: LINING, flip: true })
    // the lamps' clear covers
    skin(glass, { surf: strip, u: [S(2.63, .8) - .12, S(2.63, .8) + .12, 8], v: [-Q, Q, 60], zones: [{ f: lamps, p: M.glass }], rest: null, depth: .004 })
  }
  const s = createSite(); s.chunk('van')
  const V = s.chunks.get('van').main
  // ----- under it, and what is set on it -----
  s.box(0, .27, 0, 4.7, .05, 1.5, M.under); for (const x of [VAN.front, VAN.back]) for (const sg of [-1, 1]) { s.box(x, .3, sg * .58, .9, .62, .04, M.under); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI, e = (k + 1) / 8 * Math.PI; s.bar(x + Math.cos(a) * .435, .355 + Math.sin(a) * .435, sg * .76, x + Math.cos(e) * .435, .355 + Math.sin(e) * .435, sg * .76, .36, M.under, { h: .02 }) } }
  for (const x of [VAN.front, VAN.back]) s.lathe(x, VAN.r, 0, [[.05, -.75], [.05, .75]], M.under, { axis: 'z', seg: 8 })
  // (a strip of paint or rubber along the flank's surface; raised: how far it stands out)
  const along = (sg, pts, w, p, raised = .002) => { const f = flank(sg); for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], N = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .12)); for (let k = 0; k < N; k++) { const A = f(a[0] + (b[0] - a[0]) * k / N, a[1] + (b[1] - a[1]) * k / N, -raised), B = f(a[0] + (b[0] - a[0]) * (k + 1) / N, a[1] + (b[1] - a[1]) * (k + 1) / N, -raised), l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * w / 2, ny = (b[0] - a[0]) / l * w / 2, I = [[A, 1], [B, 1], [B, -1], [A, -1]].map(([c, e]) => V.v(c[0] + nx * e, c[1] + ny * e, c[2], 0, 0, sg, p)); V.q(...I) } } }
  for (const sg of [-1, 1]) {
    // the gaps round the doors, the mouldings, the rail of the sliding door, handles, indicators, the fuel flap
    along(sg, [[.42, .46], [.4, 1.25], [.44, 2.07], [1.08, 2.07], [1.72, 1.3], [1.98, 1.14], [1.96, .82]], .011, M.black); along(sg, [[1.2, .46], [.42, .46]], .011, M.black)
    if (low) continue
    along(sg, [[.34, .5], [.34, 2.12], [-1.0, 2.13], [-1.0, .98], [-1.02, .5]], .009, M.black); along(sg, [[-1.02, 1.36], [-2.35, 1.34]], .035, M.black, .001); along(sg, [[-1.02, 1.36], [-2.35, 1.34]], .012, M.silver, .004)
    along(sg, [[1.16, .56], [-.98, .56]], .05, M.plastic, .012); along(sg, [[-2.0, .56], [-2.62, .58]], .05, M.plastic, .012)
    for (const [x, y] of [[.58, 1.13], [-.84, 1.13]]) { const p = flank(sg)(x, y, 0); s.rbox(p[0], y - .03, p[2] + sg * .02, .2, .035, .035, .012, M.plastic); s.rbox(p[0], y - .05, p[2] + sg * .001, .24, .075, .012, .006, M.black, { n: 1 }) }
    s.rbox(2.2, .93, flank(sg)(2.2, .96)[2], .09, .035, .02, .008, M.amber, { n: 1 })
    if (sg > 0) along(sg, [[-1.9, 1.02], [-1.9, 1.2], [-1.72, 1.2], [-1.72, 1.02], [-1.9, 1.02]], .007, M.black)
    // the mirrors: a foot on the blind plate in the window's corner, an arm, the shell, the glass, an indicator
    const m = flank(sg)(1.55, 1.36, 0), out = m[2] + sg * .21; s.rbox(1.56, 1.325, m[2], .15, .15, .04, .018, M.shell); s.rbox(1.58, 1.345, m[2] + sg * .07, .085, .11, .2, .03, M.shell)
    s.rbox(m[0] + .03, 1.33, out, .12, .33, .21, .05, M.shell); s.rbox(m[0] + .035, 1.37, out, .13, .25, .2, .06, M.white); s.box(m[0] - .032, 1.355, out, .004, .28, .165, M.mirror); s.rbox(m[0] + .1, 1.42, out + sg * .065, .02, .03, .07, .008, M.amber, { n: 1 })
    // the sill's step
    s.rbox(.86, .3, sg * .955, .62, .05, .12, .02, M.plastic)
  }
  // the nose: slats, the badge, the lamps' insides, fog lamps, the plate, the wipers
  for (let k = 0; k < (low ? 2 : 5); k++) s.rbox(2.615, .585 + k * .036, 0, .03, .012, 1.06, .005, k === 2 ? M.chrome : M.plastic, { n: 1 })
  s.lathe(2.672, .665, 0, [[.0, .02], [.055, .018], [.07, .006], [.07, -.02]], M.blueSide, { axis: 'x', seg: 20 }); s.lathe(2.672, .665, 0, [[.07, .008], [.078, .01], [.08, -.02]], M.chrome, { axis: 'x', seg: 20 })
  if (!low) {
    for (const sg of [-1, 1]) {
      s.lathe(2.52, .8, sg * .76, [[.02, .0], [.05, .03], [.07, .07], [.074, .075], [.06, .03]], M.chrome, { axis: 'x', seg: 18 }); s.lathe(2.535, .8, sg * .76, [[.0, .045], [.035, .035], [.05, .0]], C.white, { axis: 'x', seg: 14 })
      for (let k = 0; k < 4; k++) s.rbox(2.535 - k * .012, .795, sg * (.6 + k * .018) , .02, .07, .012, .004, M.chrome, { n: 1 }); s.lathe(2.48, .8, sg * .865, [[.0, .02], [.03, .03], [.045, .06], [.05, .06]], M.amber, { axis: 'x', seg: 12 })
      s.lathe(2.65, .4, sg * .6, [[.0, .028], [.045, .022], [.055, .0]], M.chrome, { axis: 'x', seg: 14 })
      // the wipers, lying at the windscreen's foot
      const z = sg * .34 - .06, on = (u, q) => strip(WIND[0] + u, q, -.022); s.pipe([on(-.02, z - .3), on(.05, z - .1), on(.1, z + .05)], .007, M.black, { seg: 5 }); s.bar(...on(.045, z - .28), ...on(.15, z + .33), .012, M.black, { h: .02 })
    }
    s.rbox(2.668, .37, 0, .012, .115, .53, .004, M.paper, { n: 1 })
    // the lines of the bonnet
    for (const sg of [-1, 1]) for (let k = 0; k < 6; k++) { const a = strip(S(2.5, 1.04) + k * .09, sg * (.78 + k * .012), -.0015), b = strip(S(2.5, 1.04) + (k + 1) * .09, sg * (.78 + (k + 1) * .012), -.0015); s.bar(...a, ...b, .008, M.black, { h: .002 }) }
    for (let k = 0; k < 14; k++) { const u = S(2.5, 1.04), a = strip(u, -.78 + k * .1115, -.0015), b = strip(u, -.78 + (k + 1) * .1115, -.0015); s.bar(...a, ...b, .008, M.black, { h: .004 }) }
  }
  // the back: the gap between its doors, hinges, handle, plate, step, a ladder up to the roof
  s.box(-2.655, .52, 0, .012, 1.72, .012, M.black)
  if (!low) {
    for (const sg of [-1, 1]) for (const y of [.75, 1.25, 1.75]) s.rbox(-2.65, y, sg * .88, .05, .07, .05, .012, M.plastic, { n: 1 })
    s.rbox(-2.672, .98, .09, .035, .1, .035, .01, M.plastic); s.rbox(-2.668, .72, -.4, .012, .115, .53, .004, M.paper, { n: 1 }); s.rbox(-2.7, .4, 0, .16, .06, 1.7, .02, M.plastic)
    // the roof: a rack with a ladder and pipes on it, the lamp bar
    for (const x of [.2, -1, -2.2]) { s.bar(x, 2.44, -.8, x, 2.44, .8, .035, M.silver); for (const z of [-.8, .8]) s.bar(x, 2.29, z, x, 2.45, z, .03, M.silver) }
    for (const z of [-.8, .8]) s.bar(.35, 2.46, z, -2.4, 2.46, z, .03, M.silver)
    for (const z of [-.62, -.28]) s.bar(.1, 2.485, z, -2.45, 2.485, z, .03, M.silver, { h: .06 }); for (let k = 0; k < 9; k++) s.bar(-.05 - k * .28, 2.485, -.62, -.05 - k * .28, 2.485, -.28, .025, M.silver)
    s.pipe([[.2, 2.5, .3], [-2.4, 2.5, .3]], .045, C.naste, { seg: 10 }); s.pipe([[.2, 2.5, .43], [-2.4, 2.5, .43]], .045, C.yellow, { seg: 10 }); s.pipe([[.1, 2.49, .54], [-2.2, 2.49, .54]], .03, M.silver, { seg: 8 })
  }
  s.rbox(VAN.beacon[0], 2.27, 0, .2, .05, 1.1, .02, M.plastic); for (const z of [-.42, .42]) s.rbox(VAN.beacon[0], 2.32, z, .17, .1, .22, .035, M.amber)
  if (!low) cab(s)
  return { body: [body, s.chunks.get('van').main, s.chunks.get('van').fine], glass }
}

// ---------- the cab ----------
function cab(s) {
  const D = VAN.wheel
  s.box(.55, .5, 0, 2.6, .03, 1.86, M.mat); s.box(1.72, .5, 0, .06, .75, 1.86, M.dash)
  // the dashboard: a rolled shape from door to door, a hood over the instruments, a shelf before the passengers
  const roll = (z0, z1, pts, p, seg = 1) => { const b = s.chunks.get('van').main; for (let k = 0; k < seg; k++) { const a = z0 + (z1 - z0) * k / seg, e = z0 + (z1 - z0) * (k + 1) / seg; for (let i = 0; i + 1 < pts.length; i++) { const [p0, p1] = [pts[i], pts[i + 1]], l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, nx = -(p1[1] - p0[1]) / l, ny = (p1[0] - p0[0]) / l, I = [[p0, a], [p1, a], [p1, e], [p0, e]].map(([q, z]) => b.v(q[0], q[1], z, nx, ny, 0, p)); b.q(...I) } } }
  const top = [[1.96, 1.2], [1.86, 1.225], [1.62, 1.262], [1.42, 1.25], [1.33, 1.215], [1.3, 1.17]].reverse(), front = [[1.3, 1.17], [1.285, 1.1], [1.29, .98], [1.33, .86], [1.42, .72], [1.5, .6], [1.6, .52]].reverse()
  roll(-.94, .94, top, M.dash); roll(-.94, .94, front, M.dash2)
  s.rbox(1.29, 1.035, .1, .035, .022, 1.5, .008, M.trim, { n: 1 })
  // (the seal along the windscreen's foot)
  s.pipe(Array.from({ length: 13 }, (_, k) => strip(WIND[0] + .002, -.89 + k * .1483, .042)), .026, M.dash, { seg: 8 })
  // the hood over the dials (VAN.dials: painted by rides.js, its needles too)
  s.rbox(1.42, 1.235, D[2], .28, .085, .46, .04, M.dash, { lean: -.1 }); s.rbox(1.255, 1.165, D[2], .1, .135, .4, .03, C.black, { lean: -.3 })
  // vents, switches, the radio, the heater's knobs
  for (const z of [-.76, -.13, .37, .76]) { s.rbox(1.292, 1.085, z, .03, .085, .15, .02, C.black); for (let k = 0; k < 4; k++) s.box(1.274, 1.1 + k * .018, z, .012, .005, .13, M.trim); s.box(1.268, 1.12, z, .012, .022, .012, M.trim) }
  for (let k = 0; k < 3; k++) { const z = -.06 + k * .11; s.lathe(1.283, .955, z, [[.0, -.034], [.022, -.034], [.026, -.02], [.028, .0]], M.trim, { axis: 'x', seg: 16 }); s.box(1.247, .972, z, .004, .012, .004, M.dot) }
  s.rbox(1.31, .83, .05, .05, .075, .3, .01, C.black, { lean: -.35 }); for (let k = 0; k < 6; k++) s.rbox(1.283, .842, -.06 + k * .042, .02, .018, .03, .005, k === 2 ? M.warn : M.dash2, { n: 1 })
  s.rbox(1.262, .905, .045, .02, .035, .05, .008, M.warn, { n: 1 })
  // the glove box, papers in the shelf over it
  s.rbox(1.305, .85, .52, .03, .17, .5, .015, M.dash, { lean: -.12 }); s.rbox(1.275, .97, .52, .02, .02, .1, .006, M.trim, { n: 1 })
  s.rbox(1.6, 1.262, .5, .22, .006, .32, .002, M.paper, { n: 1, turn: .2 }); s.rbox(1.58, 1.268, .5, .3, .005, .22, .002, M.wood, { n: 1, turn: .35 }); s.box(1.5, 1.273, .47, .05, .012, .08, M.trim)
  // the gear lever on its bulge in the dashboard, the handbrake, the cup in its holder
  s.rbox(1.24, .76, .04, .2, .12, .2, .04, M.dash); s.pipe([[1.2, .87, .02], [1.12, .97, .02]], .011, M.trim, { seg: 8 }); s.lathe(1.2, .865, .02, [[.05, 0], [.035, .03], [.014, .06]], C.black, { seg: 14 }); s.lathe(1.11, .965, .02, [[.012, 0], [.026, .012], [.028, .035], [.018, .052], [0, .056]], C.black, { seg: 14 })
  s.lathe(1.22, 1.05, .2, [[.045, 0], [.045, .03], [.037, .03], [.037, .005]], C.black, { seg: 16 }); s.lathe(1.22, 1.055, .2, [[.026, 0], [.036, .1], [.033, .1], [.03, .085], [0, .085]], M.cup, { seg: 16 }); s.lathe(1.22, 1.055, .2, [[.0308, .035], [.0338, .07]], C.naste, { seg: 16 })
  // pedals, the column and its stalks
  for (const [z, w] of [[-.56, .07], [-.42, .08], [-.28, .05]]) { s.rbox(1.42, .6, z, .02, .1, w, .008, C.black, { lean: .5 }); s.pipe([[1.42, .68, z], [1.55, .95, z]], .009, M.trim, { seg: 6 }) }
  s.pipe([[1.36, 1.07, D[2]], [D[0] + .03, D[1] - .02, D[2]]], .045, M.dash, { seg: 12 }); s.rbox(1.17, 1.07, D[2], .16, .1, .13, .03, M.dash, { lean: -.4 }); for (const e of [-1, 1]) { s.pipe([[1.13, 1.15, D[2] + e * .05], [1.1, 1.17, D[2] + e * .19]], .008, C.black, { seg: 7 }); s.rbox(1.098, 1.156, D[2] + e * .2, .02, .025, .045, .008, C.black, { n: 1 }) }
  // the doors: a long armrest with its switches, the pull, the pocket with its bottle, the speaker, the lock's button
  for (const e of [-1, 1]) {
    s.rbox(.92, .98, e * .872, .62, .055, .1, .022, M.dash); s.rbox(.92, 1.03, e * .865, .5, .02, .07, .01, M.soft, { puff: .006 }); s.pipe([[.98, 1.03, e * .875], [1.0, 1.13, e * .855], [1.15, 1.14, e * .855], [1.2, 1.03, e * .875]], .012, M.trim, { seg: 8 })
    for (let k = 0; k < 2; k++) s.rbox(1.12 + k * .06, 1.05, e * .86, .035, .01, .022, .004, C.black, { n: 1 }); s.rbox(.95, .55, e * .885, .8, .14, .09, .02, M.dash2); s.lathe(1.25, .82, e * .9, [[.0, -.0], [.07, -.0], [.08, e * -.01], [.08, e * .02]], C.black, { axis: 'z', seg: 18 })
    s.lathe(.72, .57, e * .86, [[.03, 0], [.033, .02], [.033, .15], [.014, .19], [.014, .21], [0, .21]], M.blueBox, { seg: 12 })
    // (the pillars' trim, and a handle to climb in by)
    const post = (t, q = 0, d = .075) => strip(S(1.99, 1.24) + (S(1.13, 2.11) - S(1.99, 1.24)) * t, e * (FLAT - q), d)
    s.pipe(Array.from({ length: 9 }, (_, k) => post(k / 8, -.03)), .05, M.roof, { seg: 10 }); s.pipe([post(.34, .01), post(.37, .04, .14), post(.66, .04, .14), post(.69, .01)], .011, C.black, { seg: 7 })
    s.rbox(.42, .52, e * .86, .1, 1.68, .08, .025, M.dash2); s.pipe([[.4, 1.75, e * .81], [.38, 1.2, e * .76], [.36, .62, e * .8]], .012, C.black, { seg: 5 })
    // the visors, folded up; the driver's with a card behind it
    s.rbox(.98, 2.075, e * .42, .17, .022, .48, .01, M.roof, { lean: -.24 }); if (e < 0) s.rbox(.97, 2.072, -.5, .09, .004, .06, .001, M.paper, { n: 1, lean: -.24 })
  }
  // the mirror in the middle, its spruce, the lamp in the roof
  s.pipe([[1.09, 2.1, 0], [1.125, 2.04, 0], [1.13, 1.97, 0]], .009, C.black, { seg: 6 }); s.rbox(1.12, 1.92, 0, .03, .065, .23, .014, C.black); s.box(1.103, 1.928, 0, .003, .05, .21, M.mirror)
  s.pipe([[1.12, 1.925, .06], [1.115, 1.85, .06]], .0015, C.black, { seg: 3 }); for (let k = 0; k < 3; k++) { const y = 1.79 - k * .022, w = .018 + k * .011, b = s.chunks.get('van').main; for (const n of [-1, 1]) { const I = [[y, -w], [y, w], [y + .035, 0]].map(([a, z]) => b.v(1.115 + n * .0015, a, .06 + z, n, 0, 0, M.pine)); b.t(...I) } }
  s.rbox(.7, 2.165, 0, .12, .03, .2, .01, M.dial, { n: 1 })
  // the seats: the driver's own, and a bench for two with a jacket and a helmet left on it
  const seat = (z, w, p2) => {
    s.rbox(.32, .56, z, .46, .2, w * .8, .03, M.dash); s.rbox(.36, .74, z, .5, .15, w, .055, M.seat, { puff: .022 }); for (const e of [-1, 1]) s.rbox(.36, .77, z + e * (w / 2 - .045), .48, .15, .09, .04, p2, { puff: .01 })
    s.rbox(.09, .84, z, .13, .62, w * .94, .055, M.seat, { puff: .03, lean: .16 }); for (const e of [-1, 1]) s.rbox(.12, .86, z + e * (w / 2 - .05), .14, .56, .09, .04, p2, { puff: .012, lean: .16 }); for (const e of [-.06, .06]) s.pipe([[-.01, 1.44, z + e], [-.03, 1.56, z + e]], .007, M.trim, { seg: 6 }); s.rbox(-.02, 1.52, z, .1, .17, .25, .045, M.seat, { puff: .012, lean: .1 })
    for (let k = 0; k < 3; k++) s.rbox(.36, .905, z - .1 + k * .1, .42, .006, .008, .003, p2, { n: 1 })
  }
  seat(-.43, .5, M.seat2); seat(.17, .44, M.seat2); seat(.62, .44, M.seat2)
  s.rbox(.3, .92, .62, .3, .035, .34, .016, M.hivis, { puff: .03, turn: .4 }); s.rbox(.3, .955, .62, .31, .008, .05, .004, M.trim, { n: 1, turn: .4 }); s.lathe(.4, .955, .6, [[.15, 0], [.135, .012], [.125, .02], [.12, .07], [.095, .12], [.05, .145], [0, .15]], M.helmet, { seg: 22 }); s.rbox(.4, 1.09, .6, .2, .02, .03, .01, C.naste, { n: 1 })
  // the bulkhead with its window, shelves and boxes in the load behind it
  // (cut to the van's own shape, wall to wall and up to the roof)
  const bx = -.41, yr = line.pos(S(bx, 2.33), [0, 0])[1] - R, r = R - LINING + .008, b = s.chunks.get('van').main, wide = y => form(bx, y, y < yr ? W - R + r : FLAT + Math.sqrt(Math.max(0, r * r - (y - yr) ** 2)))[2]
  const ys = [.5, .8, 1.1, 1.45, 1.95, 2.1, yr, ...[.3, .6, .85, 1].map(k => yr + r * k)]
  for (const n of [-1, 1]) for (let i = 0; i + 1 < ys.length; i++) { const y0 = ys[i], y1 = ys[i + 1], v = (y, z) => b.v(bx + n * .015, y, z, n, 0, 0, M.dash2); for (const e of [-1, 1]) { const z0 = y0 === 1.45 ? e * .44 : 0; b.q(v(y0, z0), v(y0, e * wide(y0)), v(y1, e * wide(y1)), v(y1, z0)) } }
  for (const y of [1.435, 1.935]) s.box(bx, y, 0, .045, .03, .94, M.dash); for (const z of [-.455, .455]) s.box(bx, 1.45, z, .045, .5, .03, M.dash)
  for (let k = 0; k < 7; k++) s.bar(-.42, 1.45, -.39 + k * .13, -.42, 1.95, -.39 + k * .13, .01, M.trim)
  s.box(-1.5, .5, 0, 2.2, .04, 1.72, M.ply)
  for (const e of [-1, 1]) { for (const y of [.95, 1.35, 1.75]) { s.box(-1.45, y, e * .68, 1.7, .025, .34, M.shelf); s.box(-1.45, y, e * .515, 1.7, .08, .015, M.shelf) } for (const x of [-.62, -1.45, -2.28]) s.box(x, .54, e * .68, .03, 1.55, .34, M.shelf); for (let k = 0; k < 9; k++) s.rbox(-.75 - k * .17, [.975, 1.375][k % 2], e * .67, .14, .13, .24, .015, [M.blueBox, M.tool, M.shelf, M.seat2][(k + (e > 0 ? 1 : 0)) % 4], { n: 1 }) }
  s.rbox(-2.05, .54, -.2, .42, .24, .24, .02, M.tool); s.pipe([[-2.2, .8, -.2], [-2.18, .85, -.2], [-1.92, .85, -.2], [-1.9, .8, -.2]], .012, C.black, { seg: 6 }); s.lathe(-1.6, .54, .2, [[.12, 0], [.12, .02], [.04, .03], [.02, .5], [0, .5]], C.orange, { seg: 14 })
}

// a wheel, round its own middle, its outside at +z: the tyre with its tread, a steel rim with a silver cover
export function buildWheel({ low = false } = {}) {
  const s = createSite(); s.chunk('w')
  const r = VAN.r, seg = low ? 12 : 36
  s.lathe(0, 0, 0, [[.2, -.105], [.24, -.112], [r - .035, -.112], [r - .012, -.1], [r, -.075], [r, .075], [r - .012, .1], [r - .035, .112], [.24, .112], [.222, .095]], M.rubber, { axis: 'z', seg })
  if (low) { s.lathe(0, 0, 0, [[.225, .09], [.2, .06], [0, .1]], M.silver, { axis: 'z', seg }); return s.chunks.get('w').main }
  for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283; for (const e of [-1, 1]) s.bar(Math.cos(a) * r, Math.sin(a) * r, e * .02, Math.cos(a + .05) * (r - .004), Math.sin(a + .05) * (r - .004), e * .1, .012, M.under, { h: .006 }) }
  s.lathe(0, 0, 0, [[.222, .095], [.215, .1], [.205, .07], [.2, .02], [.2, -.1]], M.silver, { axis: 'z', seg }); s.lathe(0, 0, 0, [[.2, .02], [.12, .055], [.09, .06], [.05, .095], [0, .1]], M.silver, { axis: 'z', seg: 24 })
  for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283, c = Math.cos(a), t = Math.sin(a); s.bar(c * .07, t * .07, .088, c * .2, t * .2, .06, .05, M.chrome, { h: .022 }); s.lathe(c * .085, t * .085, 0, [[.009, .06], [.009, .085], [0, .087]], C.dark, { axis: 'z', seg: 6 }) }
  s.lathe(0, 0, 0, [[.038, .095], [.036, .108], [0, .11]], M.blueSide, { axis: 'z', seg: 14 }); s.lathe(0, 0, 0, [[.05, -.06], [.16, -.05], [.16, -.03], [.05, -.03]], M.bowl, { axis: 'z', seg: 24 })
  return s.chunks.get('w').main
}
// the steering wheel in its own plane: round the x axis, the driver at -x
export function buildSteering() {
  const s = createSite(); s.chunk('s')
  const r = RIM, n = 40
  s.pipe(Array.from({ length: n + 1 }, (_, k) => [0, Math.cos(k / n * 6.2832) * r, Math.sin(k / n * 6.2832) * r]), .0155, C.black, { seg: 10 })
  for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI]) { const y = Math.cos(a), z = Math.sin(a); s.pipe([[.028, y * .05, z * .05], [.022, y * .1, z * .1], [0, y * r, z * r]], .014, M.dash, { seg: 7 }); if (Math.abs(z) > .5) { s.rbox(.008, -.022, z * .108, .012, .044, .05, .006, M.dash2, { n: 1 }); for (const e of [-.01, .01]) s.box(.0, e - .003, z * .108, .004, .006, .022, M.dot) } }
  s.rbox(.03, -.062, 0, .05, .124, .15, .028, M.dash, { puff: .008 }); s.lathe(.0, 0, 0, [[.0, -.007], [.022, -.006], [.026, .004]], M.blueSide, { axis: 'x', seg: 20 })
  return s.chunks.get('s').main
}
export { flank as vanFlank }
