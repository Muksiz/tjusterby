// Googol's upgrades: the hay AI, the golf trip, the board's seats, the lobbyist's villa and the sauna evening. Built with
// yardkit.js, each with its front to +z, within its size in src/tycoon/placed.js KINDS. ../upgrades.js
import { ball, box, cyl, gable } from '../../../world/kit.js'
import { KIND } from '../../../world/facade.js'
import { C, TOP, bevel, ring, tone, turned, yard } from './yardkit.js'

const LOGO = [0x4285f4, 0xea4335, 0xfbbc05, 0x34a853], PLATE = [0xe9ebec, 'gloss'], LAWN = 0x6b9a48

// a rounded bush, and a palm with its ringed trunk and arching leaves
function bush({ add }, x, z, r, c = 0x3f7040, y = TOP) { add(ball(r, 2), c, { x, y: y + r * .75, z, sy: .85 }); for (let i = 0; i < 20; i++) { const a = i * 2.4, v = 1 - (i + .5) / 11.5, q = Math.sqrt(Math.max(0, 1 - v * v)); if (v > -.6) add(ball(r * .26, 0), tone(c, .9 + (i % 4) * .09), { x: x + Math.cos(a) * q * r * .92, y: y + r * .75 + v * r * .8, z: z + Math.sin(a) * q * r * .92 }) } }
function palm(K, x, z, h, ry) {
  const { add, rod, R } = K, lean = .9, at = t => [x + Math.cos(ry) * lean * t * t, TOP + h * t, z + Math.sin(ry) * lean * t * t], n = 11
  for (let i = 0; i < n; i++) { rod([0x8a6f4f, 0], at(i / n), at((i + 1) / n + .01), .17 - i * .006, 9); const p = at((i + .5) / n); add(ring(.168 - i * .006, .018, 10, 4).rotateX(Math.PI / 2), 0x6d563c, { x: p[0], y: p[1], z: p[2] }) }
  const [tx, ty, tz] = at(1); for (let i = 0; i < 4; i++) add(ball(.1, 1), 0x7a5a34, { x: tx + Math.cos(i * 1.6) * .14, y: ty - .1, z: tz + Math.sin(i * 1.6) * .14 })
  for (let k = 0; k < 11; k++) {
    const a = k / 11 * 6.283 + (k % 2) * .2, up = k % 2 ? .55 : .2, l = 1.75 + R() * .4, c = tone([k % 2 ? 0x5b9148 : 0x47793c, 0], .9 + R() * .2), p = t => [l * t, up * Math.sin(t * 2.2) * 1.2 - t * t * t * 1.25 + .05]
    for (let i = 0; i < 6; i++) { const [u0, y0] = p(i / 6), [u1, y1] = p((i + 1) / 6), m = Math.hypot(u1 - u0, y1 - y0), w = [.16, .34, .42, .38, .28, .14][i]; for (const s of [-1, 1]) add(box(m * 1.04, .018, w).translate(m / 2, 0, s * w / 2).rotateX(s * .45).rotateZ(Math.atan2(y1 - y0, u1 - u0)).translate(u0, y0, 0).rotateY(-a), c, { x: tx, y: ty, z: tz }) }
  }
}

// the hay AI: a rack of its own in a glass shrine, its coolers humming, a bale on the roof with an aerial
export function hayAI() {
  const K = yard(8, 7, 15), { R, b, bb, add, rod, pipe, beam, solid } = K, Y = TOP, Z = -.35
  K.ground({ c: [0x9a9890, KIND.gravel] }); const P = K.pad(0, Z, 6, 5, [0xb5b3ac, KIND.plaster], { joints: 1.25 }); bb(PLATE, 0, P, Z, 4.9, .22, 3.9, .04); b(0xffffff, 0, P + .04, Z, 4.94, .05, 3.94); b(C.lamp, 0, P + .05, Z, 4.96, .03, 3.96); const F = P + .22
  bb(PLATE, 0, P, Z + 2.1, 1.5, .11, .5, .02)
  // the glass: panes between slim posts, doors in the front with their long handles
  const w = 4.5, d = 3.5, h = 2.75
  for (const x of [-1, 1]) for (const z of [-1, 1]) beam(C.steel, [x * w / 2, F, Z + z * d / 2], [x * w / 2, F + h, Z + z * d / 2], .12, .12, .03)
  for (const ry of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) {
    const side = Math.abs(Math.sin(ry)) > .5, l = side ? d : w, f = K.face(Math.sin(ry) * w / 2, Z + Math.cos(ry) * d / 2, ry), n = side ? 3 : 4
    for (let i = 0; i < n; i++) { const u = (i + .5) * l / n - l / 2; f.on(box(l / n - .05, h - .12, .03), C.clear, u, F + .06, 0); if (i) f.b(C.steel, -l / 2 + i * l / n, F, 0, .035, h, .05) } f.b(C.steel, 0, F, 0, l, .06, .08); f.b(C.steel, 0, F + h - .06, 0, l, .06, .08)
    if (!ry) for (const u of [-.07, .07]) { rod(C.chrome, f.at(u, F + .7, .09), f.at(u, F + 1.6, .09), .018); for (const y of [.8, 1.5]) rod(C.chrome, f.at(u, F + y, 0), f.at(u, F + y, .09), .012, 5) }
  }
  // the racks: servers in their rows with lights in Googol's colours, cables combed up into a tray
  for (const x of [-1.15, 0, 1.15]) {
    bb(C.iron, x, F, Z - .25, 1, 2.2, .95, .03); const f = K.face(x, Z + .23, 0); f.b(C.dark, 0, F + .08, 0, .88, 2.04, .02)
    for (let i = 0; i < 13; i++) { const y = F + .12 + i * .152; f.b(tone(C.iron, 1.35), 0, y, .012, .84, .125, .03); for (let k = 0; k < 4; k++) f.on(box(.045, .035, .02), R() < .5 ? C.lamp : [LOGO[(i + k) % 4], 'gloss'], -.34 + k * .075, y + .045, .03); f.b(C.dark, .18, y + .025, .03, .36, .07, .008) }
    for (let i = 0; i < 4; i++) pipe([LOGO[i], 'gloss'], [[x - .3 + i * .2, F + 2.18, Z - .4], [x - .3 + i * .2, F + 2.4, Z - .4], [x - .3 + i * .2, F + 2.48, Z - .7]], .02)
  }
  b(C.steel, 0, F + 2.44, Z - .8, 3.9, .03, .3); for (const s of [-1, 1]) b(C.steel, 0, F + 2.44, Z - .8 + s * .15, 3.9, .1, .015)
  // the roof, its light, the letters on its edge; the bale on a plinth up there with its aerial
  bb(PLATE, 0, F + h, Z, 5, .2, 4, .04); b(C.lamp, 0, F + h - .02, Z + .6, 3.6, .03, .12); b(tone(PLATE, .85), 0, F + h + .2, Z, 4.7, .03, 3.7); const top = F + h + .2
  K.face(0, Z + 2, 0).sign('HÖ-AI', 0, top - .1, .0, .9, .2, { bg: '#e9ebec', fg: '#4285f4', back: PLATE }); LOGO.forEach((c, i) => b([c, 'gloss'], 1.7 + i * .16, top - .14, Z + 2.01, .1, .1, .03))
  bb(C.steel, 0, top, Z, 1.5, .14, 1.2, .03); K.round(0, top + .14, Z, 0, { r: .6, l: 1.1 }); rod(C.steel, [0, top + 1.3, Z], [0, top + 2.15, Z], .022); for (let i = 0; i < 3; i++) add(ring(.2 - i * .05, .01, 16, 4).rotateX(Math.PI / 2), C.steel, { x: 0, y: top + 1.55 + i * .18, z: Z }); add(ball(.065, 2), C.tail, { x: 0, y: top + 2.2, z: Z })
  // the coolers behind, their fans, the pipes into it, the cabinet; a camera, a robot mower that has found hay
  for (const x of [-1.15, 1.15]) { bb(PLATE, x, P, Z - 2.35, 1.3, .95, .55, .04); const f = K.face(x, Z - 2.62, Math.PI); for (const u of [-.32, .32]) { f.on(cyl(.25, .25, .03, 20).rotateX(Math.PI / 2), C.dark, u, P + .5, 0); for (let i = 1; i < 4; i++) f.on(ring(.25 * i / 3, .008, 18, 4), C.steel, u, P + .5, .035); f.on(box(.5, .012, .012), C.steel, u, P + .5, .035); f.on(box(.012, .5, .012), C.steel, u, P + .25, .035) } pipe([0xd8d8d4, 0], [[x, P + .8, Z - 2.1], [x, P + 1.05, Z - 2.05], [x, P + 1.05, Z - 1.8]], .05) }
  bb(C.green, 3.2, Y, -1.4, .55, 1.15, .9, .03); K.face(3.48, -1.4, Math.PI / 2).b(C.yellow, 0, Y + .7, .005, .18, .16, .01); K.bollard(-1.3, 2.35, C.steel); K.bollard(1.3, 2.35, C.steel)
  bb([0x3b3f42, 'gloss'], -2.4, Y + .06, 2.35, .62, .18, .48, .08, { ry: .5 }); b([LOGO[3], 'gloss'], -2.4, Y + .235, 2.35, .3, .02, .14, { ry: .5 }); for (const s of [-1, 1]) add(cyl(.13, .13, .07, 14).rotateX(Math.PI / 2), C.rubber, { x: -2.55 + s * .12, y: Y + .13, z: 2.35 + s * .24, ry: .5 }); K.litter(-2.1, 2.45, .5, 40)
  K.folk(.3, 2.15, Math.PI, 0); bush(K, 3.2, 1.7, .4); bush(K, 2.7, 2.35, .3); bush(K, -3.3, -.2, .38)
  solid(0, Z, 4.9, 4); solid(0, Z - 2.35, 3.7, .6); solid(3.2, -1.4, .55, .9)
  return K.done()
}

// the golf trip to Marbella: a green cut in stripes, its bunker and pond, palms, the buggy and two of the council
export function golf() {
  const K = yard(22, 16, 16), { R, b, bb, tube, add, rod, beam, patch } = K, Y = TOP
  K.ground({ c: [LAWN, KIND.straw], ragged: .9, step: .7 })
  patch(-2.4, .6, 7, 5.3, tone([LAWN, KIND.straw], 1.12), { y: Y + .025 }); patch(-2.6, .6, 5.5, 4, 0x86bf5c, { y: Y + .05, ragged: .05 })
  // (the mower's stripes over the green, lighter and darker)
  for (let i = 0; i < 9; i++) { const x = -7.2 + i * 1.15 + .2, t = (x + 2.6) / 5.5, l = Math.sqrt(Math.max(0, 1 - t * t)) * 7; if (i % 2 && l > 1) b(0x94cb69, x, Y + .052, .6, 1.1, .006, l * .96) }
  tube(C.dark, -3.2, Y + .05, .2, .1, .012, 16); add(ring(.1, .012, 18, 4).rotateX(Math.PI / 2), C.white, { x: -3.2, y: Y + .063, z: .2 }); rod(C.white, [-3.2, Y, .2], [-3.2, Y + 2.3, .2], .018, 8); rod(C.red, [-3.2, Y + .9, .2], [-3.2, Y + 1.2, .2], .02, 8)
  for (let i = 0; i < 8; i++) { const s = k => Math.sin(k * 1.1) * .05 * k / 8; add(box(.1, .46 - i * .05, .012), C.red, { x: -3.13 + i * .095, y: Y + 1.84 + i * .025, z: .2 + s(i), ry: -Math.atan2(s(i + 1) - s(i), .095) }) }
  // a bunker: sand raked in rings, a lip of turf; the pond with its stones and reeds
  const lip = (x, z, rx, rz, c, r, n, seed) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283, k = 1 + (Math.sin(a * 2 + seed) + Math.sin(a * 3 - seed) * .6) * .07; add(ball(r * (.8 + R() * .4), 0), tone(c, .88 + R() * .2), { x: x + Math.cos(a) * rx * k, y: Y + .02, z: z + Math.sin(a) * rz * k, sy: .5 }) } }
  for (const [x, z, rx, rz] of [[6, -3.9, 2.4, 1.5], [3.3, -6, 1.4, .8]]) { patch(x, z, rx, rz, [0xe2cf9c, KIND.gravel], { y: Y + .035, ragged: .05 }); for (let i = 1; i < 4; i++) add(ring(1, .008, 28, 3).rotateX(Math.PI / 2).scale(rx * i / 4, 1, rz * i / 4), 0xcdb981, { x, y: Y + .04, z }); lip(x, z, rx, rz, [LAWN, KIND.straw], .24, 46, 1) }
  rod(C.wood, [6.6, Y + .08, -3.2], [7.7, Y + .1, -2.9], .018); b(C.iron, 6.55, Y + .05, -3.22, .07, .05, .5)
  patch(6.3, 4, 2.9, 2.1, [0x2f6f8c, 'gloss'], { y: Y + .035, ragged: .06 }); patch(6.3, 4, 2.2, 1.5, [0x28607c, 'gloss'], { y: Y + .038, ragged: .06 }); for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283; K.stone(6.3 + Math.cos(a) * 2.95, Y + .04, 4 + Math.sin(a) * 2.15, .16 + R() * .16, [0x9a958a, 0xb3aa98, 0x827d74][i % 3]) }
  for (let i = 0; i < 26; i++) { const a = 3.6 + R() * 1.1, q = .86 + R() * .12, x = 6.3 + Math.cos(a) * 2.9 * q, z = 4 + Math.sin(a) * 2.1 * q, h = .5 + R() * .5; rod([0x5f8a3e, 0], [x, Y, z], [x + (R() - .5) * .2, Y + h, z + (R() - .5) * .2], .012, 4); if (i % 3 === 0) tube([0x6b4526, 0], x, Y + h - .1, z, .025, .16, 6) } for (let i = 0; i < 4; i++) add(cyl(.18, .18, .012, 14), 0x4f8a45, { x: 5 + i * .42, y: Y + .045, z: 4.6 + (i % 2) * .35 })
  // the palms, bushes in flower, a low white wall with a roof of tiles on it
  palm(K, -9, -5.4, 5, .6); palm(K, 9.2, .2, 4.3, 2.5); palm(K, -7.2, -5.2, 3.7, 3.6); for (const [x, z, r, c] of [[-9.6, -4.1, .55, 0xb9457a], [-7, -6.6, .5, 0x4a7c40], [9.5, 1.7, .5, 0xb9457a], [8.9, -6.2, .6, 0x4a7c40], [-9.6, 4.9, .45, 0x4a7c40]]) bush(K, x, z, r, c)
  bb([0xefe9da, KIND.plaster], -2.9, Y - .2, -7, 7, 1.2, .34, .03); for (let i = 0; i < 24; i++) for (const s of [-1, 1]) add(cyl(.1, .1, .36, 8).rotateX(Math.PI / 2 + s * .5), tone([0xb5623c, 0], .9 + R() * .2), { x: -6.25 + i * .29, y: Y + (s > 0 ? 1.13 : .98), z: -7 + (s > 0 ? 0 : -.34) }); K.face(-2.9, -6.83, 0).sign('MARBELLA', 0, Y + .55, .0, 2.4, .46, { bg: '#efe9da', fg: '#2b5f97', back: C.brass })
  // the buggy: its body, seats, screen and roof, the bags behind
  const gx = .9, gz = 6, W = PLATE
  bb(W, gx, Y + .24, gz, 2, .2, 1, .06); bb(W, gx + .72, Y + .4, gz, .6, .36, .98, .12); bb(W, gx - .5, Y + .4, gz, .9, .26, .98, .08); for (const s of [-.23, .23]) { bb(C.tar, gx - .38, Y + .66, gz + s, .46, .1, .42, .04); bb(C.tar, gx - .64, Y + .74, gz + s, .1, .36, .42, .04, { rz: .15 }) }
  for (const x of [-.68, .74]) for (const s of [-.48, .48]) { K.tyre(gx + x, Y, gz + s, { r: .2, t: .08, stand: 0, rim: true }); add(ring(.25, .035, 14, 6, Math.PI), W, { x: gx + x, y: Y + .22, z: gz + s * 1.02 }) }
  for (const s of [-.44, .44]) { rod(C.iron, [gx + .62, Y + .74, gz + s], [gx + .36, Y + 1.58, gz + s], .02); rod(C.iron, [gx - .78, Y + .66, gz + s], [gx - .74, Y + 1.58, gz + s], .02); b(C.lamp, gx + 1.02, Y + .52, gz + s * .75, .02, .09, .16) } bb(W, gx - .2, Y + 1.58, gz, 1.5, .06, 1.1, .03); add(box(.015, .78, .84).rotateZ(.3), C.clear, { x: gx + .5, y: Y + .78, z: gz }); add(ring(.13, .016, 14, 5).rotateY(Math.PI / 2).rotateZ(-.5), C.dark, { x: gx + .26, y: Y + .94, z: gz + .22 })
  for (const [s, c] of [[-.22, C.red], [.22, C.blue]]) { add(cyl(.13, .11, .7, 12).rotateZ(.14), c, { x: gx - .92, y: Y + .42, z: gz + s }); for (let i = 0; i < 4; i++) { const u = gx - 1.02 + (i % 2) * .08, v = gz + s - .05 + (i >> 1) * .1; rod(C.steel, [u, Y + 1, v], [u - .05, Y + 1.32, v], .01, 4); bb(C.iron, u - .05, Y + 1.3, v, .05, .07, .09, .015) } }
  // the players: one putting, one watching with his club for a stick; balls
  K.folk(-4.3, .9, 1.9, 3, Y + .05); rod(C.steel, [-4.0, Y + .72, .98], [-3.86, Y + .09, .86], .011, 5); bb(C.iron, -3.84, Y + .06, .84, .05, .05, .14, .01); K.folk(-2, 2.1, -2.4, 6, Y + .05); rod(C.steel, [-2.28, Y + .7, 2], [-2.34, Y + .07, 1.9], .011, 5)
  for (const [x, z] of [[-3.72, .72], [-3.35, .42], [5.6, -3.8]]) add(ball(.035, 1), C.white, { x, y: Y + .08, z })
  // the tee's marker, a bench under the palm
  for (const z of [3.4, 4.2]) add(ball(.07, 1), C.red, { x: -8.3, y: Y + .08, z }); for (let i = 0; i < 3; i++) b(C.plank, -8.6, Y + .42, -3.3 + i * .13, 1.5, .04, .11); for (const u of [-.6, .6]) beam(C.iron, [-8.6 + u, Y, -3.17], [-8.6 + u, Y + .42, -3.17], .3, .06, .02)
  const o = K.done(); o.userData.solids = [] // (a green is walked on)
  return o
}

// the board's seats: Googol Finland's glass boardroom on its legs, the table laid for a meeting
export function boardroom() {
  const K = yard(12, 9, 17), { b, bb, tube, add, rod, pipe, beam, solid } = K, Y = TOP, Z = -.5, w = 9, d = 5, F = Y + 2.15, h = 2.45, wood = [0x6f4c30, 'gloss']
  K.ground({ c: [0x9a9890, KIND.gravel] }); K.pad(0, Z, 9.6, 5.6, [0xb5b3ac, KIND.plaster], { joints: 1.4 })
  // what carries it: four legs in a V, steel under the floor
  for (const x of [-3.3, 3.3]) for (const z of [-1.6, 1.6]) { tube(C.concrete, x, Y, Z + z, .32, .16, 20); for (const s of [-.75, .75]) rod(C.white, [x, Y + .12, Z + z], [x + s, F - .14, Z + z], .09, 12) }
  for (const z of [-1.6, 1.6]) beam(C.iron, [-4.3, F - .2, Z + z], [4.3, F - .2, Z + z], .26, .2); for (let i = 0; i < 7; i++) beam(C.iron, [-4.2 + i * 1.4, F - .12, Z - 2.3], [-4.2 + i * 1.4, F - .12, Z + 2.3], .14, .1, .02)
  bb(PLATE, 0, F - .06, Z, w + .5, .26, d + .5, .05); b([0x8a6a48, KIND.boards], 0, F + .2, Z, w - .1, .02, d - .1); const G = F + .2
  for (const ry of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) {
    const side = Math.abs(Math.sin(ry)) > .5, l = side ? d : w, f = K.face(Math.sin(ry) * w / 2, Z + Math.cos(ry) * d / 2, ry), n = side ? 4 : 7
    if (ry !== Math.PI) for (let i = 0; i < n; i++) { f.on(box(l / n - .04, h - .1, .03), C.clear, (i + .5) * l / n - l / 2, G + .05, 0) } else { f.b(wood, 0, G, 0, l, h, .1); for (let i = 1; i < 12; i++) f.b(tone(wood, .7), -l / 2 + i * l / 12, G, .05, .03, h, .02) }
    for (let i = 0; i <= n; i++) f.b(C.iron, -l / 2 + i * l / n, G, .02, .05, h, .1); f.b(C.iron, 0, G, .02, l, .05, .1); f.b(C.iron, 0, G + h - .06, .02, l, .06, .1)
  }
  // the roof, its light panels inside, the plant on top with its fans, the letters on the edge
  bb(PLATE, 0, G + h, Z, w + 1, .3, d + 1, .06); b(C.iron, 0, G + h + .06, Z, w + 1.02, .05, d + 1.02); const T = G + h + .3; b([0x8d9092, KIND.gravel], 0, T - .01, Z, w + .6, .02, d + .6)
  for (const x of [-2.6, 0, 2.6]) b(C.lamp, x, G + h - .05, Z, 1.9, .05, .22); bb(PLATE, 2.3, T, Z - 1, 2.2, .7, 1.4, .05); for (const u of [-.5, .5]) { tube(C.iron, 2.3 + u, T + .7, Z - 1, .4, .05, 20); for (let i = 0; i < 3; i++) add(ring(.12 * (i + 1), .01, 18, 4).rotateX(Math.PI / 2), C.steel, { x: 2.3 + u, y: T + .77, z: Z - 1 }) } for (let i = 0; i < 9; i++) for (const s of [-1, 1]) b(C.iron, 1.4 + i * .225, T + .12, Z - 1 + s * .7, .15, .45, .02); pipe(PLATE, [[1.2, T + .3, Z - 1], [.2, T + .3, Z - 1], [.2, T - .05, Z - 1]], .1, { seg: 10 })
  for (const x of [-3.4, -2, -.6]) { add(box(1.25, .04, 1.9).rotateX(.35), [0x1e2c44, 'gloss'], { x, y: T + .42, z: Z - .3 }); for (let i = 1; i < 4; i++) add(box(.012, .045, 1.9).rotateX(.35).translate(-.62 + i * .31, 0, 0), C.steel, { x, y: T + .42, z: Z - .3 }); for (const u of [-.5, .5]) rod(C.steel, [x + u, T, Z - 1], [x + u, T + .72, Z - 1.1], .02) }
  const q = K.face(0, Z + d / 2 + .5, 0); q.sign('GOOGOL FINLAND', -1.6, G + h + .57, -.06, 4.2, .48, { bg: '#f3f4f4', fg: '#4285f4', back: PLATE })
  // the table: a long oval of walnut, a seat in each colour, screens, water, a bowl; the screen on the wall
  add(cyl(.72, .72, .07, 30).scale(3.6, 1, 1), wood, { x: 0, y: G + .72, z: Z }); for (const x of [-1.5, 1.5]) { tube(C.iron, x, G, Z, .09, .72, 12); add(turned([[.42, 0], [.4, .04], [.08, .08]], 20), C.iron, { x, y: G, z: Z }) }
  const chair = (x, z, ry, c) => { const f = K.face(x, z, ry), p = [c, 0]; f.on(bevel(.46, .1, .46, .04), p, 0, G + .42, 0); f.on(bevel(.44, .62, .08, .035).rotateX(-.12), p, 0, G + .52, -.24); f.on(cyl(.025, .025, .34, 8), C.chrome, 0, G + .08, 0); for (let i = 0; i < 5; i++) f.on(box(.25, .03, .035).translate(.125, 0, 0).rotateY(i * 1.257), C.chrome, 0, G + .05, 0); for (const u of [-.25, .25]) f.on(bevel(.05, .04, .3, .015), C.dark, u, G + .68, -.05) }
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) chair(-2 + i, Z + s * 1.12, s > 0 ? Math.PI : 0, LOGO[(i + (s > 0 ? 2 : 0)) % 4]); chair(-3.05, Z, Math.PI / 2, 0x25282b); chair(3.05, Z, -Math.PI / 2, 0x25282b)
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const x = -2 + i, f = K.face(x, Z + s * .42, s > 0 ? Math.PI : 0); if ((i + s) % 3) { f.b(C.steel, 0, G + .79, 0, .3, .012, .2); f.on(box(.3, .2, .01).rotateX(.2), C.iron, 0, G + .8, .1) } else f.b(0xf4f2ea, 0, G + .79, 0, .2, .008, .28); tube([0xbfd6de, 'gloss'], x + .22, G + .79, Z + s * .36, .025, .1, 8) }
  add(turned([[.05, 0], [.1, .01], [.2, .1], [.18, .1], [.08, .03]], 18), C.white, { x: 0, y: G + .79, z: Z }); for (let i = 0; i < 5; i++) add(ball(.05, 1), [0x7fae3c, 0xc8402e][i % 2], { x: Math.cos(i * 1.26) * .08, y: G + .87, z: Z + Math.sin(i * 1.26) * .08 })
  const s = K.face(0, Z - d / 2 + .06, 0); s.b(C.dark, 0, G + .85, .02, 2.6, 1.3, .05); s.b(0x1b2b4a, 0, G + .9, .05, 2.5, 1.2, .01); for (let i = 0; i < 7; i++) s.b([LOGO[i % 4], 'gloss'], -.9 + i * .3, G + 1, .058, .2, .15 + i * i * .018, .01); K.folk(-3.6, Z + 1.7, 2.2, 6, G); K.folk(.9, Z - 1.9, 0, 2, G)
  // the stairs up to its door, glass at their side, a plant at their foot
  const sx = -4.95, n = 11; for (let i = 0; i < n; i++) bb(C.concrete, sx, Y + .12 + i * .195, 3.45 - i * .27, 1, .07, .32, .015); for (const u of [-.42, .42]) { beam(C.iron, [sx + u, Y + .05, 3.6], [sx + u, F + .05, .6], .18, .07, .02); rod(C.chrome, [sx + u * 1.12, Y + 1.05, 3.5], [sx + u * 1.12, F + 1.15, .6], .022); for (const t of [0, .33, .66, 1]) rod(C.chrome, [sx + u * 1.12, Y + .1 + t * 2.05, 3.5 - t * 2.9], [sx + u * 1.12, Y + 1.05 + t * 2.13, 3.5 - t * 2.9], .016) } bb(C.concrete, sx, F - .02, -.05, 1, .12, 1.2, .02); tube(C.iron, sx - .3, Y, -.4, .05, F - Y, 10); K.railing([[sx - .46, .55], [sx - .46, -.6], [sx + .3, -.6]], C.chrome, { y: F + .1, h: .9 })
  for (const [x, z] of [[-3.2, 3.2], [2.2, 3.3], [4.4, 3.1]]) { bb(C.concrete, x, Y, z, 1.3, .42, .6, .03); for (const u of [-.35, .05, .42]) bush(K, x + u, z, .26, 0x4a7c40, Y + .36) } LOGO.forEach((c, i) => bb([c, 'gloss'], -.95 + i * .55, Y, 3.45, .42, .36 + (i % 2) * .12, .42, .05))
  solid(-3.3, Z - 1.6, .7, .7); solid(3.3, Z - 1.6, .7, .7); solid(-3.3, Z + 1.6, .7, .7); solid(3.3, Z + 1.6, .7, .7); solid(sx, 1.6, 1.1, 3.9); solid(-3.2, 3.2, 1.3, .6); solid(2.2, 3.3, 1.3, .6); solid(4.4, 3.1, 1.3, .6)
  return K.done()
}

// Googol's lobbyist: a plastered villa with a portico, a balcony over its door, lanterns and clipped hedges
export function villa() {
  const K = yard(10, 8, 18), { b, bb, tube, add, rod, pipe, solid } = K, Y = TOP, Z = -1.15, w = 7.4, d = 4.5, h = 4.3, wall = [0xe0cfa6, KIND.plaster], trim = [0xf2eee2, KIND.plaster], black = [0x24272a, 'gloss']
  K.ground({ c: [0xa59b87, KIND.gravel], tracks: [[[0, 3.9], [0, 1.9]]] })
  const H = K.hall({ z: Z, w, d, h, c: wall, skin: false, plinth: .45, corner: null }), f = H.front
  for (const [F, l] of [[H.front, w], [H.back, w], [H.left, d], [H.right, d]]) {
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) F.b(trim, s * (l / 2 - (i % 2 ? .13 : .19)), Y + .47 + i * .425, .03, i % 2 ? .3 : .42, .38, .08)
    F.b(trim, 0, Y + 2.35, .04, l + .1, .14, .12); F.b(trim, 0, Y + h - .3, .06, l + .2, .14, .2); F.b(trim, 0, Y + h - .16, .14, l + .44, .18, .36); for (let i = 0, n = Math.round(l / .3); i < n; i++) F.b(trim, (i - (n - 1) / 2) * .3, Y + h - .25, .2, .13, .1, .16)
    const at = F === H.front ? [-2.55, 2.55] : F === H.back ? [-2.5, 0, 2.5] : [-1, 1]; for (const u of at) for (const [y, e] of [[.85, 1.25], [2.75, 1]]) { F.win(u, Y + y, .85, e, { frame: trim, bars: [1, 2], head: true }); for (const s of [-1, 1]) { F.b(C.green, u + s * .68, Y + y - .02, .05, .36, e + .04, .05); for (let i = 0; i < 7; i++) F.b(tone(C.green, .75), u + s * .68, Y + y + .07 + i * e / 7.5, .08, .28, .02, .015) } }
  }
  // the roof: hipped, of dark tin with seams, chimneys, dormers
  const R0 = 1.15, rw = w + .7, rd = d + .7, rl = rw - rd, slope = Math.hypot(R0, rd / 2), a = Math.atan2(R0, rd / 2)
  add(hipped(rw, rd, R0), black, { x: 0, y: Y + h + .02, z: Z }); for (const s of [-1, 1]) for (let i = -6; i <= 6; i++) { const x = i * .55, k = Math.min(1, (rw / 2 - Math.abs(x)) / (rd / 2)), l = slope * k; if (l > .2) add(box(.035, .045, l).translate(0, 0, -l / 2).rotateX(a), tone(black, 1.35), { x, y: Y + h + .03, z: Z + s * rd / 2, ry: s > 0 ? 0 : Math.PI }) }
  b(tone(black, 1.3), 0, Y + h + R0 - .01, Z, rl + .1, .07, .14); for (const s of [-1, 1]) for (const e of [-1, 1]) rod(tone(black, 1.35), [s * rw / 2, Y + h + .03, Z + e * rd / 2], [s * rl / 2, Y + h + R0 + .02, Z], .045, 6)
  for (const x of [-1.9, 1.9]) { b(C.brick, x, Y + h + .3, Z - .9, .5, 1.45, .4); bb(trim, x, Y + h + 1.75, Z - .9, .62, .1, .52, .02); for (const u of [-.12, .12]) tube([0x9a5a3c, 0], x + u, Y + h + 1.85, Z - .9, .07, .22, 10) }
  // the portico: steps, four columns on their plinths, the beam with its name, a balcony with balusters over it
  const pz = Z + d / 2, D = 1.35; bb(tone(C.concrete, 1.15), 0, Y - .1, pz + D / 2, 4, .55, D + .2, .03); for (let i = 0; i < 3; i++) bb(tone(C.concrete, 1.15), 0, Y - .1, pz + D + .2 + i * .26, 2.3, .42 - i * .13, .3, .02)
  for (const x of [-1.72, -.95, .95, 1.72]) { const z = pz + D - .18; bb(trim, x, Y + .45, z, .36, .1, .36, .02); add(turned([[.17, .1], [.18, .14], [.14, .2], [.145, .8], [.115, 1.76], [.14, 1.8], [.14, 1.84], [.17, 1.9]], 18), trim, { x, y: Y + .45, z }); for (let i = 0; i < 12; i++) { const c = i / 12 * 6.283; rod(tone(trim, .86), [x + Math.cos(c) * .143, Y + .68, z + Math.sin(c) * .143], [x + Math.cos(c) * .118, Y + 2.2, z + Math.sin(c) * .118], .012, 4) } bb(trim, x, Y + 2.35, z, .38, .08, .38, .02) }
  bb(trim, 0, Y + 2.43, pz + D / 2 - .02, 3.95, .32, D + .1, .02); bb(trim, 0, Y + 2.75, pz + D / 2, 4.15, .09, D + .3, .03); K.face(0, pz + D + .03, 0).sign('GOOGOL', 0, Y + 2.59, .0, 1.3, .24, { bg: '#f2eee2', fg: '#4285f4', back: trim })
  const by = Y + 2.84, bal = (x, z) => add(turned([[.05, 0], [.035, .05], [.06, .16], [.03, .32], [.05, .4]], 8), trim, { x, y: by, z }); for (let i = 0; i < 17; i++) bal(-1.84 + i * .23, pz + D); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) bal(s * 1.95, pz + .18 + i * .24); bb(trim, 0, by + .4, pz + D, 4.1, .07, .15, .02); for (const s of [-1, 1]) { bb(trim, s * 1.95, by + .4, pz + D / 2, .15, .07, D, .02); bb(trim, s * 1.95, by, pz + D, .2, .55, .2, .02); add(ball(.1, 2), trim, { x: s * 1.95, y: by + .65, z: pz + D }) }
  // (the doors, up and down, the pediment's fan light, the lanterns)
  for (const u of [-.27, .27]) { f.b(C.tar, u, Y + .46, .03, .52, 1.55, .07); for (const [y, e] of [[.55, .35], [1, .85]]) f.b(tone(C.tar, 1.3), u, Y + y, .075, .36, e, .02); f.on(ball(.03, 1), C.brass, u * .3, Y + 1.15, .1) } for (const u of [-.6, .6]) f.b(trim, u, Y + .46, .05, .14, 1.9, .14); f.b(trim, 0, Y + 2.2, .05, 1.34, .14, .14); f.on(box(1.06, .18, .03), C.glass, 0, Y + 2.02, .03); f.win(0, by + .08, 1, 1.1, { frame: trim, bars: [1, 2], ledge: false })
  for (const u of [-.9, .9]) { f.b(C.iron, u, Y + 1.7, .06, .04, .1, .12); f.on(cyl(.07, .05, .18, 6), C.lamp, u, Y + 1.56, .14); f.on(cyl(.01, .1, .08, 6), C.iron, u, Y + 1.74, .14) }
  // the clipped hedges, balls of box in urns, a brass plate, a visitor with his envelope
  for (const s of [-1, 1]) { bb([0x45713f, KIND.straw], s * 3.3, Y, 2.35, 2.2, .5, .42, .07); bb([0x45713f, KIND.straw], s * 4.25, Y, 1.2, .42, .5, 1.9, .07); const x = s * 1.55, z = 2.95; add(turned([[.13, 0], [.14, .05], [.06, .1], [.06, .16], [.2, .32], [.22, .48], [.25, .5], [.2, .5], [0, .46]], 16), trim, { x, y: Y, z }); bush(K, x, z, .24, 0x3f7040, Y + .44); solid(s * 3.3, 2.35, 2.2, .42); solid(s * 4.25, 1.2, .42, 1.9) }
  K.folk(.4, 3.3, Math.PI - .15, 4); bb([0xe0c48c, 0], .66, Y + .62, 3.2, .05, .18, .28, .01); rod(C.iron, [-.95, Y, 3.55], [-.95, Y + .7, 3.55], .02); K.face(-.95, 3.57, 0).b(C.brass, 0, Y + .62, .01, .4, .26, .03); solid(0, pz + .8, 4, 1.7); pipe(C.tin, [[w / 2 + .1, Y + h - .1, pz - .1], [w / 2 + .1, Y + .1, pz - .1]], .05)
  return K.done()
}
// a hipped roof w × d, r high (its four slopes)
function hipped(w, d, r) {
  const g = gable(w, d, r, 0, false), P = g.attributes.position, e = (w - d) / 2
  for (let i = 0; i < P.count; i++) if (P.getY(i) > r / 2) P.setX(i, Math.sign(P.getX(i)) * e)
  g.computeVertexNormals(); return g
}

// the sauna evening: a log cabin under turf, smoke up its flue, the deck with the tub and two of the council in it
export function sauna() {
  const K = yard(10, 8, 19), { R, b, bb, tube, add, rod, pipe, solid } = K, Y = TOP, X = -1.55, Z = -1.15, w = 5, d = 3.7, r = .135, n = 8, F = Y + .2
  K.ground({ c: [0x8f8672, KIND.gravel], stains: [[3, 1.4, 1.5]] })
  // the logs, crossing at the corners, dark at their ends; the moss between them
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.stone(X + x * w / 2, Y + .05, Z + z * d / 2, .3, 0x8d897f)
  const log = (p, q) => { rod(tone(C.log, .88 + R() * .26), p, q, r, 10); for (const [e, k] of [[p, -1], [q, 1]]) { const o = p[0] !== q[0]; add((o ? cyl(r * .86, r * .86, .012, 10).rotateZ(Math.PI / 2) : cyl(r * .86, r * .86, .012, 10).rotateX(Math.PI / 2)), 0xb88f5c, { x: e[0] + (o ? k * .006 : 0), y: e[1], z: e[2] + (o ? 0 : k * .006) }) } }
  const dx = X + 1.25, wx = X - 1.1 // (where the door and the window are)
  for (let i = 0; i < n; i++) {
    const y = F + r + i * .262, e = .28; log([X - w / 2 - e, y, Z - d / 2], [X + w / 2 + e, y, Z - d / 2])
    if (i > 5) log([X - w / 2 - e, y, Z + d / 2], [X + w / 2 + e, y, Z + d / 2]); else { const gap = i > 2 && i < 6; log([X - w / 2 - e, y, Z + d / 2], [gap ? wx - .55 : dx - .46, y, Z + d / 2]); if (gap) log([wx + .55, y, Z + d / 2], [dx - .46, y, Z + d / 2]); log([dx + .46, y, Z + d / 2], [X + w / 2 + e, y, Z + d / 2]) }
    for (const s of [-1, 1]) log([X + s * w / 2, y + .131, Z - d / 2 - e], [X + s * w / 2, y + .131, Z + d / 2 + e])
  }
  b(0x4b4a34, X, F, Z, w - .1, n * .262 + .1, d - .1); const top = F + n * .262 + .1, f = K.face(X, Z + d / 2, 0)
  // the door of planks, the window with its light, a lantern, towels and a ladle on their pegs
  f.b(C.plank, 1.25, F + .05, .05, .8, 1.52, .07); for (const u of [-.2, 0, .2]) f.b(C.tar, 1.25 + u, F + .05, .09, .012, 1.52, .01); for (const y of [.3, 1.15]) f.b(C.iron, 1.15, F + y, .1, .55, .06, .015); f.on(box(.26, .26, .02), C.glass, 1.25, F + 1.08, .09); for (const u of [.8, 1.7]) f.b(C.tar, u, F, .08, .1, 1.64, .24); f.b(C.tar, 1.25, F + 1.58, .08, 1, .1, .24); rod(C.tar, f.at(1.52, F + .6, .15), f.at(1.52, F + .95, .15), .022)
  f.win(-1.1, F + .88, .92, .62, { frame: C.tar, bars: [1, 1] }); f.lamp(.45, F + 1.5, { reach: .3 }); rod(C.wood, f.at(-.3, F + 1.45, .17), f.at(.25, F + 1.45, .17), .02); for (const [u, c] of [[-.2, 0xe8e2d2], [.1, 0xb9473a]]) { f.b(c, u, F + .85, .2, .24, .62, .03); f.b(tone([c, 0], .8), u, F + .93, .218, .24, .05, .004) }
  // the roof: boards, birch bark at the eaves, turf on top with grass and flowers
  add(gable(w, d, 1.25, 0, false), C.log, { x: X, y: top - .12, z: Z }); K.roof({ x: X, z: Z, w, d, y: top - .05, rise: 1.25, over: .5, c: [0x5f7d3f, KIND.straw], under: C.tar, made: 'felt', gutters: false })
  const A = Math.atan2(1.25, d / 2), run = d / 2 + .5; for (const s of [-1, 1]) { rod(C.log, [X - w / 2 - .5, top + 1.3 - Math.tan(A) * run, Z + s * run], [X + w / 2 + .5, top + 1.3 - Math.tan(A) * run, Z + s * run], .085, 8); for (let i = 0; i < 150; i++) { const u = (R() - .5) * (w + .9), v = R() * (run - .1), y = top + 1.28 - Math.tan(A) * v, c = [0x6f9146, 0x587a38, 0x86a355][i % 3]; add(cyl(.001, .025, .14 + R() * .14, 3), i % 17 ? c : [0xe8c94a, 0xe7e2d4][i % 2], { x: X + u, y: y - .01, z: Z + s * v, rx: (R() - .5) * .6, rz: (R() - .5) * .6 }) } }
  // the flue of stone with its cap
  for (let i = 0; i < 26; i++) { const a = i % 4, y = top + .25 + Math.floor(i / 4) * .22; K.stone(X - 1.5 + [-.14, .14, .14, -.14][a], y, Z - .75 + [-.14, -.14, .14, .14][a], .2, [0x8f8a80, 0x7c776f, 0xa19a8c][i % 3]) } bb(C.concrete, X - 1.5, top + 1.72, Z - .75, .62, .07, .62, .02); tube(C.iron, X - 1.5, top + 1.78, Z - .75, .13, .26, 12); add(cyl(.02, .22, .1, 12), C.iron, { x: X - 1.5, y: top + 2.1, z: Z - .75 })
  // the deck, its steps and rail; a bench with a bucket
  const z0 = Z + d / 2 + .12, D = 1.9; for (let i = 0; i < 13; i++) b(tone(C.plank, .86 + R() * .24), X, Y + .16, z0 + .08 + i * .147, w + .5, .045, .135); for (const x of [-2.6, -.9, .9, 2.6]) b(C.tar, X + x, Y - .1, z0 + D / 2, .12, .27, D); b(tone(C.plank, .8), X, Y + .02, z0 + D + .01, w + .5, .14, .04); bb(C.plank, X + 1.25, Y - .02, z0 + D + .22, 1.2, .1, .34, .02)
  for (const [p, q] of [[[-2.7, 1.85], [-2.7, .1]], [[-2.7, 1.85], [.35, 1.85]]]) { rod(C.log, [X + p[0], Y + .85, z0 + p[1]], [X + q[0], Y + .85, z0 + q[1]], .045); rod(C.log, [X + p[0], Y + .52, z0 + p[1]], [X + q[0], Y + .52, z0 + q[1]], .03) } for (const [x, z] of [[-2.7, .1], [-2.7, 1.85], [-1.2, 1.85], [.35, 1.85]]) rod(C.log, [X + x, Y + .1, z0 + z], [X + x, Y + .95, z0 + z], .05)
  b(C.plank, X - 1.25, Y + .58, z0 + .32, 1.7, .05, .36); for (const u of [-.7, .7]) b(C.plank, X - 1.25 + u, Y + .2, z0 + .32, .06, .38, .32); const pail = (x, y, z) => { add(turned([[.11, 0], [.14, .22], [.125, .22], [.11, .04], [0, .04]], 14), C.plank, { x, y, z }); for (const q of [.05, .17]) tube(C.brass, x, y + q, z, .125 + q * .08, .02, 14); add(ring(.13, .008, 14, 4, Math.PI), C.iron, { x, y: y + .2, z }) }; pail(X - .75, Y + .63, z0 + .3); rod(C.wood, [X - .75, Y + .72, z0 + .3], [X - .5, Y + 1.02, z0 + .28], .012); tube([0x6b4526, 'gloss'], X - 1.5, Y + .63, z0 + .34, .04, .2, 10); tube([0x6b4526, 'gloss'], X - 1.66, Y + .63, z0 + .28, .04, .2, 10)
  // the tub of staves with its hoops, steam-warm water, two of the council; its stove and its steps
  const tx = 3, tz = 1.35, tr = 1.05, th = .82; for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283; add(box(.225, th, .06).translate(0, 0, tr).rotateY(a), tone(C.plank, .8 + R() * .3), { x: tx, y: Y, z: tz }) } for (const y of [.14, .62]) add(ring(tr + .035, .018, 36, 5).rotateX(Math.PI / 2), C.iron, { x: tx, y: Y + y, z: tz }); add(ring(tr, .05, 36, 6).rotateX(Math.PI / 2).scale(1, .6, 1), tone(C.plank, 1.1), { x: tx, y: Y + th, z: tz }); add(cyl(tr - .02, tr - .02, .02, 30), [0x4f93a8, 'gloss'], { x: tx, y: Y + .66, z: tz })
  for (const [x, z, ry, i] of [[2.5, 1.1, 1.3, 1], [3.5, 1.45, -1.5, 4]]) { const g = [0xe0b08a, 0xf0c6a4][i % 2]; add(ball(.2, 2), g, { x, y: Y + .68, z, sz: .75, sx: 1.15, ry }); add(cyl(.06, .07, .12, 10), g, { x, y: Y + .82, z }); add(ball(.16, 2), g, { x, y: Y + 1.02, z }); add(ball(.168, 2), i > 2 ? 0x8d8a86 : 0x6b4a2a, { x: x - Math.sin(ry) * .03, y: Y + 1.06, z: z - Math.cos(ry) * .03, sy: .85 }); const q = K.face(x, z, ry); for (const u of [-.055, .055]) q.on(ball(.018, 1), 0x24201e, u, Y + 1.03, .15); q.on(ball(.025, 1), g, 0, Y + 1, .165); for (const s of [-1, 1]) rod([g, 0], q.at(s * .22, Y + .78, 0), q.at(s * .42, Y + .88, -.28), .045, 7) }
  for (let i = 0; i < 2; i++) bb(C.plank, tx - .1, Y, tz + 1.28 + (1 - i) * .2, .8, .2 + i * .22, .3, .02); tube(C.iron, 4.25, Y, .55, .2, .55, 14); pipe(C.iron, [[4.25, Y + .5, .55], [4.25, Y + 2.1, .55]], .055, { seg: 10 }); add(cyl(.01, .12, .08, 10), C.iron, { x: 4.25, y: Y + 2.14, z: .55 })
  // the firewood under its little roof, the block with its axe, a birch whisk on the wall, lanterns along the way
  for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) { const c = tone([0x9a7a55, 0], .8 + R() * .35); add(cyl(.075, .075, .5, 6).rotateX(Math.PI / 2), c, { x: 2.35 + i * .155 + (j % 2) * .07, y: Y + .17 + j * .135, z: -3.1 }); add(cyl(.068, .068, .006, 6).rotateX(Math.PI / 2), 0xcfa873, { x: 2.35 + i * .155 + (j % 2) * .07, y: Y + .17 + j * .135, z: -2.6 }) }
  for (const x of [2.18, 3.85]) for (const z of [-3.15, -2.6]) b(C.tar, x, Y, z, .07, 1.35 - (z < -3 ? .2 : 0), .07); add(box(2.1, .05, .95).rotateX(.3), C.tin, { x: 3.02, y: Y + 1.27, z: -2.86 }); tube(C.log, 4.3, Y, -1.7, .24, .42, 14); rod(C.wood, [4.3, Y + .5, -1.7], [3.95, Y + .95, -1.6], .018); bb(C.steel, 4.33, Y + .4, -1.71, .22, .1, .035, .01, { rz: -.7 })
  add(ball(.16, 1), 0x58803c, { x: dx + .75, y: F + 1, z: Z + d / 2 + .2, sy: 1.5, sz: .5 }); rod(C.wood, [dx + .75, F + 1.15, Z + d / 2 + .2], [dx + .75, F + 1.42, Z + d / 2 + .18], .025); for (const [x, z] of [[1.3, 3.1], [-.9, 3.2]]) { bb(C.iron, x, Y, z, .2, .03, .2, .01); tube(C.lamp, x, Y + .03, z, .05, .16, 10); add(cyl(.02, .12, .08, 4), C.iron, { x, y: Y + .22, z }); for (const u of [-.075, .075]) for (const v of [-.075, .075]) rod(C.iron, [x + u, Y + .02, z + v], [x + u, Y + .24, z + v], .008, 4) }
  solid(X, Z, w + .5, d + .5); solid(tx, tz, 2.1, 2.1); solid(3, -2.87, 1.8, .7); solid(4.25, .55, .4, .4); solid(4.3, -1.7, .5, .5)
  return K.done()
}
