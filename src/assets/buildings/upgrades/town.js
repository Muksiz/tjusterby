// The buses' and the council's upgrades: the envelope factory, the free coffee, the night bus, Ville's taxi stand, the council's
// rail passes and the campaign's billboard. Built with yardkit.js, each with its front to +z, within its size in
// src/tycoon/placed.js KINDS. ../upgrades.js
import { ball, box, cyl } from '../../../world/kit.js'
import { KIND } from '../../../world/facade.js'
import { C, TOP, bevel, ring, tone, turned, yard } from './yardkit.js'

const KRAFT = 0xc39a63, NIGHT = [0x24365f, 'gloss'], GREEN = [0x2f5d43, 'gloss']

// the envelope factory: brick, a saw-toothed roof with its lights to the north, a loading dock, and a big envelope on the roof
export function envelopes() {
  const K = yard(14, 10, 9), { R, b, bb, tube, add, rod, pipe, beam, solid } = K, Y = TOP, z = -1.1, w = 12.2, d = 6.8, h = 4.1
  K.ground({ c: C.asphalt, tracks: [[[4, 4.7], [4, 2.4]]], stains: [[3.6, 3.6, .5]], ragged: .3 })
  const H = K.hall({ z, w, d, h, c: C.brick, skin: false, corner: null, plinth: .35, open: [[2.9, 5.1, 2.75]] }), f = H.front
  // (piers in the brick between the windows, a cornice round the top)
  for (const [F, l] of [[H.front, w], [H.back, w], [H.left, d], [H.right, d]]) {
    const n = Math.round(l / 2.4); for (let i = 0; i <= n; i++) { const u = (i / n - .5) * (l - .3); if (F === f && u > 2.8 && u < 5.2) continue; F.b(tone(C.brick, .93), u, Y + .35, .05, .3, h - .35, .1) }
    F.b(tone(C.brick, .9), 0, Y + h - .42, .07, l + .2, .14, .14); F.b(tone(C.brick, .9), 0, Y + h - .2, .1, l + .3, .2, .2); F.b(C.tin, 0, Y + h, .04, l + .36, .06, .36)
  }
  for (let i = 0; i < 3; i++) { const u = -4.95 + i * 2.38; for (const y of [.95, 2.4]) { f.win(u, Y + y, 1.5, 1, { bars: [2, 1] }); f.b(tone(C.brick, 1.18), u, Y + y + 1.08, .04, 1.8, .16, .1) } }
  f.door(1.55, Y + .3, { c: GREEN, w: .95 }); f.b(C.tin, 1.55, Y + 2.42, .45, 1.5, .07, .9); for (const s of [-.6, .6]) rod(C.iron, f.at(1.55 + s, Y + 2.95, .05), f.at(1.55 + s, Y + 2.48, .8), .018); f.win(1.55, Y + 2.75, .9, .65, { bars: [1, 0] })
  for (const u of [-4.9, -2.45, 0, 2.45, 4.9]) for (const y of [.95, 2.4]) H.back.win(u, Y + y, 1.4, 1, { bars: [2, 1] }); for (const F of [H.left, H.right]) for (const u of [-2.1, 0, 2.1]) for (const y of [.95, 2.4]) F.win(u, Y + y, 1.3, 1, { bars: [2, 1] })
  // the saw-tooth: each tooth a slope of tin to the front and a row of panes at its back
  const roofY = Y + h, n = 4, e = (d - .4) / n
  b(C.concrete, 0, roofY - .1, z, w - .1, .12, d - .1)
  for (let i = 0; i < n; i++) {
    const back = z - d / 2 + .2 + i * e, a = Math.atan2(.95, e), L = Math.hypot(.95, e), x0 = i === n - 1 ? 2.4 : 0, W = w - .5 - x0
    add(box(W, .07, L).rotateX(a), C.tin, { x: x0 / 2, y: roofY + .5, z: back + e / 2 }); for (let u = -W / 2 + .25; u < W / 2; u += .6) add(box(.04, .05, L).rotateX(a), tone(C.tin, 1.18), { x: x0 / 2 + u, y: roofY + .56, z: back + e / 2 })
    b(C.white, x0 / 2, roofY, back + .02, W, 1, .06); const g = K.face(x0 / 2, back - .02, Math.PI), m = Math.round(W / 1.3); for (let j = 0; j < m; j++) g.win((j - (m - 1) / 2) * W / m, roofY + .22, W / m - .24, .58, { bars: [1, 0], ledge: false })
    for (const s of [-1, 1]) add(wedge(.06, .95, e), C.brick, { x: x0 / 2 + s * (W / 2 - .03), y: roofY, z: back })
  }
  // the dock: the hall is open on boxes, a lip and bumpers, a light over it
  f.opening(4, Y + .3, 2.2, 2.4, C.iron); f.b(C.concrete, 4, Y - .1, .55, 2.5, .62, 1); f.b(C.yellow, 4, Y + .44, 1.06, 2.5, .08, .02); for (const s of [-.9, .9]) f.b(C.rubber, 4 + s, Y + .1, 1.08, .22, .34, .08); f.lamp(4, Y + 3.15)
  const box1 = (x, y, q, s = .42, ry = 0) => { bb([KRAFT, 0], x, y, q, s, s * .8, s, .012, { ry }); add(box(s * 1.004, s * .803, .05), 0xd9bd8c, { x, y, z: q, ry }) }
  for (let i = 0; i < 9; i++) box1(3.3 + (i % 3) * .6, Y + .05 + Math.floor(i / 3) * .36, .6 + (i % 2) * .05, .46, (R() - .5) * .1); for (let i = 0; i < 4; i++) box1(3.5 + i * .3, Y + .52, 2.9 + (i % 2) * .42, .34, R())
  for (const [x, q, ry] of [[-3.9, 3.4, .1], [-2.35, 3.55, -.12]]) { const y = K.pallet(x, Y, q, ry, 1.15, .95); for (let i = 0; i < 12; i++) if (x < -3 || i < 7) box1(x - .28 + (i % 2) * .5, y + Math.floor(i / 4) * .33, q - .22 + Math.floor(i % 4 / 2) * .44, .41, ry); solid(x, q, 1.2, 1) }
  // the envelope on its frame of steel: paper with its flap, a seal, lamps under it
  const q = K.face(-3.6, 1.5, 0), ey = roofY + .55, W = 3.7, E = 2.3
  for (const u of [-1.5, 0, 1.5]) { beam(C.iron, q.at(u, roofY - .05, -.12), q.at(u, ey + E, -.12), .1, .1, .02); rod(C.iron, q.at(u, roofY, -1), q.at(u, ey + E * .75, -.14), .035) } for (const y of [.3, 1.9]) beam(C.iron, q.at(-1.8, ey + y, -.12), q.at(1.8, ey + y, -.12), .1, .08, .02)
  q.on(bevel(W, E, .14, .03), [0xe8cf9f, 0], 0, ey, 0); const t = .075, flap = [[-W / 2 + .05, E - .05], [0, E * .42], [W / 2 - .05, E - .05]]
  for (const [[a, c], [g, j]] of [[flap[0], flap[1]], [flap[1], flap[2]], [[-W / 2 + .05, .05], [-.42, E * .56]], [[W / 2 - .05, .05], [.42, E * .56]]]) rod([0x9a7440, 0], q.at(a, ey + c, t), q.at(g, ey + j, t), .025)
  q.on(turned([[.28, 0], [.27, .05], [.2, .09], [0, .1]], 18).rotateX(Math.PI / 2), C.red, 0, ey + E * .44, t); q.on(ring(.15, .02, 16, 5), tone(C.red, .75), 0, ey + E * .44, t + .1); for (const u of [-1.2, 0, 1.2]) q.light(u, ey - .22, .5, .5); for (const u of [-1.2, 0, 1.2]) rod(C.iron, q.at(u, ey - .1, .5), q.at(u, ey + .05, .05), .02)
  // the boiler's chimney, the ducts on the roof, a letter box by the door, bollards, a man with a sack truck
  add(turned([[.42, 0], [.36, 3], [.42, 3.05], [.42, 3.2], [.3, 3.2], [.3, 2.9]], 18), C.brick, { x: 5.2, y: roofY, z: z - 2.6 }); for (const y of [2.3, 2.6]) tube(C.iron, 5.2, roofY + y, z - 2.6, .39, .06, 18)
  bb([0xd9a92c, 'gloss'], .55, Y + .55, 2.45, .36, .5, .26, .05); b(C.iron, .55, Y, 2.45, .08, .55, .08); b(C.dark, .55, Y + .9, 2.585, .24, .035, .01); K.bollard(2.55, 2.75); K.bollard(5.5, 2.75)
  const s = K.face(1.9, 3.7, -1.2); for (const u of [-.18, .18]) rod(C.blue, s.at(u, Y + .12, 0), s.at(u, Y + 1.2, -.35), .022); s.b(C.blue, 0, Y + .08, .16, .44, .03, .34); for (const u of [-.22, .22]) s.on(cyl(.11, .11, .05, 14).rotateZ(Math.PI / 2), C.rubber, u, Y + .11, -.04)
  for (let i = 0; i < 3; i++) s.on(bevel(.4, .32, .34, .012).rotateX(-.3), [KRAFT, 0], 0, Y + .14 + i * .31, .17 - i * .1); K.worker(2.2, 4.1, Math.PI - .45, 2, 'work', { coat: 0x5f6b72, look: { hat: false, hair: 0x4a3424 } }); pipe(C.steel, [[6.22, Y + .1, -3.9], [6.22, Y + h, -3.9]], .06)
  solid(1.9, 3.8, .7, .9)
  return K.done()
}
// a triangle on its side: t thick, h high at the back (z = 0), run out to z = d
function wedge(t, h, d) { const g = box(t, h, d).translate(0, 0, d / 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) if (P.getZ(i) > d / 2 && P.getY(i) > h / 2) P.setY(i, .001); g.computeVertexNormals(); return g }

// a striped awning over u, from the wall out to `out`, its front edge in scallops
function awning(f, u, y, w, out, drop, n, c0, c1) {
  const a = Math.atan2(drop, out), l = Math.hypot(drop, out), e = w / n
  for (let i = 0; i < n; i++) { const q = u + (i - (n - 1) / 2) * e, c = i % 2 ? c1 : c0; f.on(box(e, .025, l).rotateX(a).translate(0, -drop / 2, out / 2), c, q, y, 0); f.on(cyl(e / 2, e / 2, .022, 12).rotateX(Math.PI / 2).scale(1, .8, 1), c, q, y - drop - .03, out - .01); f.b(c, q, y - drop - .05, out - .005, e, .07, .022) }
}
// a parasol of cloth in eight fields over a table
function parasol(K, x, z, c0, c1) {
  const { add, tube, bb } = K, Y = TOP, r = 1.15
  bb(C.concrete, x, Y, z, .5, .09, .5, .03); tube(C.pallet, x, Y, z, .025, 2.25, 8); add(ball(.045, 1), C.pallet, { x, y: Y + 2.28, z })
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832, e = .7854, p = (q, t, y) => [Math.cos(q) * t, y, Math.sin(q) * t], c = i % 2 ? c1 : c0; add(tris([...p(0, 0, 2.22), ...p(a + e, r, 1.85), ...p(a, r, 1.85), ...p(0, 0, 2.2), ...p(a, r, 1.83), ...p(a + e, r, 1.83), ...p(a, r, 1.85), ...p(a + e, r, 1.85), ...p(a + e, r * 1.01, 1.7), ...p(a, r, 1.85), ...p(a + e, r * 1.01, 1.7), ...p(a, r * 1.01, 1.7), ...p(a, r, 1.85), ...p(a + e, r * 1.01, 1.7), ...p(a + e, r, 1.85), ...p(a, r, 1.85), ...p(a, r * 1.01, 1.7), ...p(a + e, r * 1.01, 1.7)]), c, { x, y: Y, z }) }
}
function tris(v) { const g = box(1, 1, 1).toNonIndexed(); g.deleteAttribute('uv'); g.setAttribute('position', new g.attributes.position.constructor(new Float32Array(v), 3)); g.computeVertexNormals(); return g }
// a bistro table, or a chair of bent steel facing ry
const table = ({ tube, add }, x, z, c = C.white) => { tube(C.iron, x, TOP, z, .03, .74, 8); add(turned([[.24, 0], [.22, .03], [.04, .06]], 16), C.iron, { x, y: TOP, z }); add(cyl(.34, .34, .03, 22), c, { x, y: TOP + .73, z }) }
function chair(K, x, z, ry, c) { const f = K.face(x, z, ry); f.on(cyl(.18, .18, .03, 16), c, 0, TOP + .42, 0); for (const u of [-.13, .13]) for (const o of [-.13, .13]) K.rod(C.iron, f.at(u * 1.2, TOP, o * 1.2), f.at(u, TOP + .43, o), .012, 5); for (const u of [-.15, .15]) K.rod(C.iron, f.at(u, TOP + .43, -.15), f.at(u, TOP + .85, -.21), .012, 5); f.on(bevel(.34, .2, .03, .01), c, 0, TOP + .66, -.2) }
const cup = ({ add }, x, y, z, s = 1) => { add(turned([[.028, 0], [.045, .07], [.04, .07], [.028, .015]], 12).scale(s, s, s), C.white, { x, y, z }); add(cyl(.039, .039, .004, 12).scale(s, s, s), 0x3a2416, { x, y: y + .06 * s, z }) }

// the free coffee: a cart on spoked wheels with its machine and cups, an awning, a table under a parasol
export function coffee() {
  const K = yard(6, 5, 10), { b, bb, tube, add, rod, solid } = K, Y = TOP, X = -.85, Z = -.55
  K.ground({ c: [0x9a8f7c, KIND.gravel] }); const f = K.face(X, Z + .62, 0), B = K.face(X, Z - .62, Math.PI)
  // the cart: a boarded body with panels and a brass rail, a top of stone
  bb(C.tar, X, Y + .42, Z, 2.3, .08, 1.24, .02); bb(GREEN, X, Y + .5, Z, 2.2, .52, 1.16, .03); for (const F of [f, B]) for (const u of [-.73, 0, .73]) { F.b(tone(GREEN, 1.25), u, Y + .56, -.03, .66, .4, .02); F.b(GREEN, u, Y + .6, -.02, .56, .32, .02) }
  bb([0xd8d2c4, 'gloss'], X, Y + 1.02, Z, 2.5, .06, 1.4, .02); rod(C.brass, [X - 1.2, Y + .95, Z + .74], [X + 1.2, Y + .95, Z + .74], .018)
  for (const x of [-.72, .72]) for (const s of [-1, 1]) {
    const lay = g => g.rotateX(0), p = { x: X + x, y: Y + .42, z: Z + s * .7 }; add(lay(ring(.4, .025, 26, 6)), C.rubber, p); add(ring(.37, .015, 26, 5), C.brass, p); add(cyl(.05, .05, .1, 12).translate(0, -.05, 0).rotateX(Math.PI / 2), C.brass, p); for (let i = 0; i < 6; i++) add(box(.016, .74, .016).translate(0, -.37, 0).rotateZ(i / 6 * Math.PI), C.tar, p)
  }
  for (const s of [-.35, .35]) rod(C.tar, [X - 1.1, Y + .62, Z + s], [X - 1.75, Y + .78, Z + s], .025); rod(C.brass, [X - 1.75, Y + .78, Z - .4], [X - 1.75, Y + .78, Z + .4], .02)
  // the machine: its body, groups, a cup under each, the boiler's dome with an eagle's worth of brass; a grinder, cups, buns
  const mx = X - .5, my = Y + 1.08; bb(C.chrome, mx, my + .08, Z - .1, .78, .36, .4, .05); b(C.iron, mx, my, Z, .8, .06, .56); for (const u of [-.3, .3]) b(C.chrome, mx + u, my, Z + .1, .04, .1, .3); b(C.red, mx, my + .34, Z + .105, .6, .06, .01)
  for (const u of [-.2, .2]) { add(cyl(.05, .05, .07, 12), C.iron, { x: mx + u, y: my + .24, z: Z + .17 }); rod(C.tar, [mx + u, my + .25, Z + .2], [mx + u, my + .23, Z + .38], .016); cup(K, mx + u, my + .06, Z + .17) }
  for (let i = 0; i < 10; i++) cup(K, mx - .28 + (i % 5) * .14, my + .44, Z - .2 + Math.floor(i / 5) * .16); tube(C.iron, mx + .62, my, Z - .15, .09, .24, 12); add(turned([[.06, 0], [.12, .18], [.12, .22], [0, .23]], 12), C.tar, { x: mx + .62, y: my + .24, z: Z - .15 })
  add(cyl(.19, .19, .02, 18), C.white, { x: X + .75, y: my + .12, z: Z + .2 }); tube(C.white, X + .75, my, Z + .2, .04, .12, 10); for (let i = 0; i < 6; i++) add(ball(.06, 1), 0xb97a3a, { x: X + .75 + Math.cos(i * 1.05) * .1, y: my + .16, z: Z + .2 + Math.sin(i * 1.05) * .1, sy: .7 }); for (let i = 0; i < 4; i++) cup(K, X + .35 + (i % 2) * .15, my, Z + .36 + (i > 1 ? -.15 : 0), 1.2)
  // the posts and the awning on both sides of a ridge, bulbs along its edge, the cup on top
  for (const x of [-1.1, 1.1]) for (const s of [-1, 1]) rod(C.brass, [X + x, Y + 1.05, Z + s * .6], [X + x, Y + 2.2, Z + s * .6], .022)
  rod(C.brass, [X - 1.2, Y + 2.6, Z], [X + 1.2, Y + 2.6, Z], .02); for (const ry of [0, Math.PI]) awning(K.face(X, Z, ry), 0, Y + 2.6, 2.6, 1, .42, 10, 0xa8322a, 0xf1ead8)
  for (let i = 0; i < 9; i++) add(ball(.03, 1), C.lamp, { x: X - 1.1 + i * .275, y: Y + 2.06 - Math.sin(i / 8 * Math.PI) * .05, z: Z + .95 })
  add(turned([[0, .02], [.17, .02], [.24, .12], [.31, .5], [.33, .52], [.3, .52], [.23, .14], [0, .12]], 24), C.white, { x: X, y: Y + 2.62, z: Z }); add(cyl(.285, .285, .02, 22), 0x3a2416, { x: X, y: Y + 3.06, z: Z }); add(ring(.13, .035, 16, 7, Math.PI), C.white, { x: X + .29, y: Y + 2.9, z: Z, rz: -Math.PI / 2 }); add(turned([[0, 0], [.34, .02], [.42, .07], [.4, .07], [0, .04]], 24), C.white, { x: X, y: Y + 2.59, z: Z })
  f.sign('GRATIS KAFFE', 0, Y + .77, .02, 1.5, .28, { bg: '#f1ead8', fg: '#2f5d43', back: C.brass })
  // the table under its parasol, two at it, the man at the cart, a board
  table(K, 1.75, 1.05); parasol(K, 1.75, 1.05, 0x2f5d43, 0xf1ead8); chair(K, 1.1, 1.15, Math.PI / 2, GREEN); chair(K, 2.2, 1.65, -2.5, GREEN); for (const [x, z] of [[1.6, 1], [1.92, 1.15]]) cup(K, x, Y + .76, z, 1.3)
  const q = K.face(.75, .45, .3); for (const s of [-1, 1]) q.on(box(.5, .8, .03).rotateX(s * .2), C.tar, 0, Y, -s * .15); q.on(box(.4, .62, .01).rotateX(-.2), 0x24302a, 0, Y + .1, .15); for (let i = 0; i < 3; i++) q.on(box(.28 - i * .06, .03, .01).rotateX(-.2), 0xe8e6da, 0, Y + .56 - i * .13, .06 + i * .026)
  K.folk(X + .2, Z - 1.15, 0, 3); K.folk(X + .3, 1.05, Math.PI - .2, 1); for (const [x, z] of [[-2.55, .9], [2.5, -1.3]]) { add(turned([[.17, 0], [.24, .38], [.26, .4], [.2, .4], [.2, .34], [0, .34]], 14), [0x9a5a3c, 0], { x, y: Y, z }); for (let i = 0; i < 7; i++) add(ball(.13, 1), i % 2 ? 0x3f7040 : 0x568a4c, { x: x + Math.cos(i * 2.4) * .11, y: Y + .46 + (i % 3) * .1, z: z + Math.sin(i * 2.4) * .11 }) }
  solid(X, Z, 2.5, 1.5); solid(1.75, 1.05, .6, .6)
  return K.done()
}

// the night bus from Borgå: a glass shelter with its bench and lit board, the stop's pole with a moon on it
export function nightBus() {
  const K = yard(9, 5, 11), { b, bb, add, rod, beam, solid } = K, Y = TOP, Z = -.9
  K.ground({ c: C.asphalt, tracks: [[[-4.2, 1.7], [4.2, 1.7]]], ragged: .25 }); const F = K.pad(0, -.75, 7.6, 2.7, [0x8f8d86, KIND.plaster], { joints: .9, lip: .1 }); bb(tone(C.concrete, 1.15), 0, Y - .1, .66, 7.7, .24, .2, .03); b(C.yellow, 0, F + .002, .38, 7.4, .006, .14)
  // the shelter: a frame of steel, glass at the back and the ends, a curved roof with its light
  const w = 4.6, d = 1.4, h = 2.25, at = [-w / 2, -w / 6, w / 6, w / 2]
  for (const x of at) { beam(C.iron, [x, F, Z - d / 2], [x, F + h, Z - d / 2], .09, .09, .02); b(C.iron, x, F, Z - d / 2, .22, .03, .22) } for (const x of [-w / 2, w / 2]) { beam(C.iron, [x, F, Z + d / 2 - .25], [x, F + h, Z + d / 2 - .25], .09, .09, .02); rod(C.iron, [x, F + .35, Z - d / 2], [x, F + .35, Z + d / 2 - .25], .025); rod(C.iron, [x, F + h - .15, Z - d / 2], [x, F + h - .15, Z + d / 2 - .25], .025); add(box(.03, h - .6, d - .36), C.clear, { x, y: F + .4, z: Z - .125 }) }
  for (let i = 0; i < 3; i++) add(box(w / 3 - .14, h - .6, .03), C.clear, { x: -w / 3 + i * w / 3, y: F + .4, z: Z - d / 2 }); for (const y of [.35, h - .15]) rod(C.iron, [-w / 2, F + y, Z - d / 2], [w / 2, F + y, Z - d / 2], .025)
  for (let i = 0; i < 7; i++) { const a = -.36 + i * .12; add(box(w + .5, .07, .3).rotateX(a * .8), NIGHT, { x: 0, y: F + h + .2 - a * a * 1.2, z: Z + .1 + a * 2.25 }) } bb(NIGHT, 0, F + h + .02, Z + .98, w + .52, .34, .1, .03); b(C.lamp, 0, F + h + .03, Z + .05, w - 1, .04, .14)
  K.face(0, Z + 1.03, 0).sign('NATTBUSS', -.5, F + h + .19, 0, 2.2, .26, { bg: '#24365f', fg: '#f6e6a8', back: NIGHT })
  // the bench of slats, the timetable in its case, a bin, an ashtray nobody empties
  for (let i = 0; i < 4; i++) b(C.plank, -.6, F + .45, Z - .5 + i * .11, 2.5, .04, .09); for (let i = 0; i < 2; i++) b(C.plank, -.6, F + .68 + i * .14, Z - .6, 2.5, .1, .035); for (const x of [-1.7, -.6, .5]) { b(C.iron, x, F, Z - .34, .05, .45, .4); b(C.iron, x, F + .4, Z - .58, .05, .46, .04) }
  const q = K.face(1.55, Z - d / 2 + .06, 0); q.b(C.iron, 0, F + .75, .0, .72, 1, .06); q.b(0xf1eee0, 0, F + .8, .035, .62, .9, .01); for (let i = 0; i < 9; i++) q.b(i ? 0x8b9199 : 0x24365f, i % 2 ? -.03 : 0, F + 1.58 - i * .085, .045, i % 2 ? .46 : .52, i ? .025 : .06, .004)
  add(turned([[.15, 0], [.19, .02], [.2, .7], [.16, .74], [.16, .68], [0, .68]], 16), GREEN, { x: 2.75, y: F, z: Z - .2 }); b(C.iron, 2.75, F + .74, Z - .2, .34, .02, .05)
  // the pole: the round sign, a crescent and stars, the lines' plates, lit from a bent arm
  const px = 3.4, pz = .1, p = K.face(px, pz, 0); rod(C.steel, [px, F, pz], [px, F + 3.15, pz], .045, 10); add(turned([[.14, 0], [.13, .05], [.05, .08]], 14), C.iron, { x: px, y: F, z: pz })
  p.on(cyl(.5, .5, .08, 32).rotateX(Math.PI / 2), NIGHT, 0, F + 2.75, .03); p.on(ring(.49, .03, 32, 6), C.white, 0, F + 2.75, .07); for (let i = 0; i < 15; i++) { const a = -1.35 + i * .193 + Math.PI, r = .3, t = .085 * Math.sin((i + .7) / 15.4 * Math.PI) + .008; p.on(ball(t, 1), C.lamp, Math.cos(a) * r + .07, F + 2.75 + Math.sin(a) * r, .12) }
  for (const [u, y] of [[.2, .16], [.12, -.08], [.28, -.06]]) p.on(ball(.028, 1), C.lamp, u, F + 2.75 + y, .12); [[NIGHT, '#24365f', 'N1'], [NIGHT, '#24365f', 'N2']].forEach(([, bg, t], i) => p.sign(t, 0, F + 2 - i * .32, .06, .42, .24, { bg, fg: '#f6e6a8', back: C.white }))
  K.folk(1.9, Z + .1, .3, 2, F); K.folk(-2.9, -.2, .9, 5, F); bb(C.tar, -2.55, F, -.05, .34, .4, .2, .05)
  solid(0, Z - .55, 4.8, .5); solid(2.75, Z - .2, .4, .4); solid(px, pz, .2, .2)
  return K.done()
}

// Ville's taxi stand: a boarded hut with its stove, his place marked out in front, the lit sign, the briefcase
export function taxiStand() {
  const K = yard(10, 7, 12), { b, bb, tube, add, rod, pipe, solid } = K, Y = TOP, X = -2.7, Z = -1.5, w = 3.3, d = 2.7, h = 2.3, paint = [0xc79a3f, KIND.boards]
  K.ground({ c: C.asphalt, tracks: [[[2.1, 3.1], [2.1, -.9]]], stains: [[2.2, .8, .5]], ragged: .3 })
  const H = K.hall({ x: X, z: Z, w, d, h, c: paint, skin: false, plinth: .22 }), f = H.front
  const top = K.roof({ x: X, z: Z, w, d, y: Y + h, rise: .85, over: .3, c: [0x3d3f43, 7], made: 'tiles', ends: paint })
  f.door(-1.05, Y + .2, { c: C.tar }); f.win(.45, Y + 1, 1.45, .9, { bars: [1, 1] }); f.b([0xa23023, 'gloss'], .45, Y + .66, .15, 1.5, .2, .22); for (let i = 0; i < 9; i++) f.on(ball(.085, 1), i % 3 ? 0x4c8248 : [0xd9a92c, 0xc8402e, 0xe8e2d4][i % 2], -.15 + i * .15, Y + .92, .16)
  for (const F of [H.left, H.right]) F.win(0, Y + 1, .9, .9, { bars: [1, 1] }); H.back.win(0, Y + 1.15, .8, .7, { bars: [1, 1] }); f.lamp(-1.05, Y + 2.02, { reach: .32 })
  const p = top.at(.9, 1.2, -1); b(C.brick, p[0], p[1] - .3, p[2], .42, 1.25, .42); bb(C.concrete, p[0], p[1] + .95, p[2], .52, .08, .52, .02); tube(C.iron, p[0], p[1] + 1.03, p[2], .1, .2, 10)
  f.sign('TAXI', .2, Y + 2.72, .34, 1.35, .44, { bg: '#e0ab2b', fg: '#1f2224', back: C.iron })
  // the place: its lines, worn, and the letters in the asphalt; a wheel stop
  for (const x of [.4, 3.9]) for (let i = 0; i < 6; i++) b(tone([0xe6e3d8, KIND.gravel], .9 + (i * 7 % 3) * .06), x, Y + .012, -1.25 + i * .68, .11, .014, .66); b([0xe6e3d8, KIND.gravel], 2.15, Y + .012, -1.62, 3.6, .014, .11); bb(C.concrete, 2.15, Y, -1.35, 1.7, .14, .2, .04)
  const L = { T: [[0, .42, .5, .1], [0, 0, .1, .8]], A: [[-.18, 0, .1, .8], [.18, 0, .1, .8], [0, .4, .4, .1], [0, 0, .3, .1]], X: 1, I: [[0, 0, .1, .8]] }
  ;['T', 'A', 'X', 'I'].forEach((l, i) => { const x = 1.15 + i * .64, z = 2.35, W = [0xe6e3d8, KIND.gravel]; if (l === 'X') for (const s of [-1, 1]) add(box(.1, .014, .92).rotateY(s * .48), W, { x, y: Y + .012, z }); else for (const [u, v, a, e] of L[l]) b(W, x + u, Y + .012, z - v, a, .014, e) })
  // the lit sign on its pole, the telephone, a bench with a thermos, the case he takes with him
  const sx = 4.35, sz = -2.5, q = K.face(sx, sz, .0); rod(C.iron, [sx, Y, sz], [sx, Y + 2.6, sz], .05, 10); add(turned([[.15, 0], [.14, .05], [.06, .1]], 14), C.iron, { x: sx, y: Y, z: sz }); q.on(bevel(1.24, .52, .24, .05), C.yellow, 0, Y + 2.6, 0); q.on(bevel(1.14, .42, .26, .03), C.lamp, 0, Y + 2.65, 0); q.sign('TAXI', 0, Y + 2.86, .1, 1.05, .34, { bg: '#f2bd3a', fg: '#1f2224', back: C.yellow, double: true })
  bb(C.red, sx - .02, Y + 1.15, sz + .12, .28, .4, .16, .03); b(C.iron, sx - .02, Y + 1.25, sz + .21, .05, .2, .04)
  for (let i = 0; i < 3; i++) b(C.plank, -3.05, Y + .42, .55 + i * .12, 1.25, .035, .1); for (const u of [-.5, .5]) b(C.iron, -3.05 + u, Y, .67, .05, .42, .3); tube(C.red, -3.45, Y + .455, .67, .045, .2, 12); tube(C.white, -3.45, Y + .655, .67, .035, .05, 12); tube(C.white, -3.25, Y + .455, .62, .03, .06, 12)
  const c = K.face(-.55, .7, .35); c.on(bevel(.62, .42, .17, .035), [0x6b4226, 'gloss'], 0, Y, 0); for (const u of [-.2, .2]) { c.b(0x4a2c18, u, Y, 0, .05, .425, .175); c.on(bevel(.07, .07, .02, .01), C.brass, u, Y + .25, .095) } for (const u of [-.29, .29]) for (const y of [0, .34]) c.on(bevel(.07, .08, .18, .01), C.brass, u, Y + y, 0); c.on(ring(.1, .016, 14, 6, Math.PI), 0x3a2313, 0, Y + .42, 0)
  K.folk(-.15, .15, .7, 4); pipe(C.steel, [[X + 1.72, Y, Z - 1.2], [X + 1.72, Y + 1.5, Z - 1.2]], .03); K.cone(.4, 2.9); solid(-3.05, .67, 1.3, .4); solid(sx, sz, .3, .3)
  return K.done()
}

// the council's rail passes: a ticket pavilion in the first class's red and gold, eight-sided, a carpet up to its window
export function passes() {
  const K = yard(6, 5, 13), { b, bb, tube, add, rod, pipe, solid } = K, Y = TOP, Z = -.55, red = [0x7a2130, 'gloss'], dark = [0x551420, 'gloss'], oct = (r, h, r2 = r) => cyl(r2, r, h, 8).toNonIndexed().rotateY(Math.PI / 8)
  const flat = g => { g.computeVertexNormals(); return g }, lay = (g, c, y) => add(flat(g), c, { x: 0, y, z: Z })
  K.ground({ c: [0x9a9488, KIND.gravel] }); lay(oct(1.95, .5), C.concrete, Y - .3); lay(oct(1.75, .14), tone(C.concrete, 1.15), Y + .2); const F = Y + .34, ap = Math.cos(Math.PI / 8)
  lay(oct(1.5, .75), red, F); lay(oct(1.58, .1), C.brass, F); lay(oct(1.56, .06), C.brass, F + .75); lay(oct(1.5, .55), red, F + 1.75); lay(oct(1.2, 1.1), C.dark, F + .75)
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, f = K.face(Math.sin(a) * 1.5 * ap, Z + Math.cos(a) * 1.5 * ap, a), W = 1.5 * 2 * Math.sin(Math.PI / 8)
    f.b(tone(red, 1.25), 0, F + .2, -.01, W - .34, .46, .04); f.b(dark, 0, F + .25, 0, W - .44, .36, .04); f.b(tone(red, 1.25), 0, F + 1.85, -.01, W - .3, .3, .04)
    if (i !== 4) { f.win(0, F + .9, W - .3, .78, { frame: C.brass, bars: [i ? 1 : 0, 0], ledge: false }) } else { f.b(red, 0, F + .7, -.06, W, 1.1, .1); f.b(tone(red, 1.3), 0, F + .05, .0, .72, 1.75, .05); f.on(ball(.04, 1), C.brass, .28, F + .85, .05) }
    const c = a + Math.PI / 8; add(turned([[.085, 0], [.085, .1], [.055, .14], [.05, 1.95], [.085, 2.02], [.1, 2.12]], 10), C.brass, { x: Math.sin(c) * 1.53, y: F + .15, z: Z + Math.cos(c) * 1.53 })
    for (let k = 0; k < 5; k++) f.on(ball(.05, 1), C.brass, (k - 2) * .22, F + 2.3, .27)
  }
  // (the window in front: a counter, a grille, a lamp on either side)
  const f = K.face(0, Z + 1.5 * ap, 0); f.b([0xcfc8b8, 'gloss'], 0, F + .78, .16, 1.15, .06, .36); for (const u of [-.42, .42]) f.on(turned([[.02, 0], [.05, .1], [.05, .16]], 8), C.brass, u, F + .62, .2); for (let i = 0; i < 5; i++) rod(C.brass, f.at(-.28 + i * .14, F + .95, .09), f.at(-.28 + i * .14, F + 1.35, .09), .01, 5)
  // the roof: a cornice, a bell of copper red with gold ribs, a lantern, a winged wheel
  lay(oct(1.85, .1, 1.95), C.brass, F + 2.3); lay(oct(1.98, .08), dark, F + 2.4); const bell = [[1.95, 0], [1.5, .2], [1.12, .48], [.86, .78], [.62, .98], [.34, 1.1]]
  for (let i = 1; i < bell.length; i++) lay(oct(bell[i - 1][0], bell[i][1] - bell[i - 1][1], bell[i][0]), dark, F + 2.48 + bell[i - 1][1])
  for (let i = 0; i < 8; i++) { const c = i * Math.PI / 4 + Math.PI / 8; pipe(C.brass, bell.map(([r, y]) => [Math.sin(c) * r, F + 2.48 + y, Z + Math.cos(c) * r]), .025, { seg: 5 }) }
  lay(oct(.36, .06), C.brass, F + 3.57); tube(C.lamp, 0, F + 3.63, Z, .2, .3, 8); for (let i = 0; i < 8; i++) { const c = i * Math.PI / 4; rod(C.brass, [Math.sin(c) * .25, F + 3.6, Z + Math.cos(c) * .25], [Math.sin(c) * .25, F + 3.94, Z + Math.cos(c) * .25], .018, 5) } add(turned([[.36, 0], [.34, .05], [.1, .2], [.03, .3], [.03, .42], [0, .43]], 16), C.brass, { x: 0, y: F + 3.93, z: Z }); add(ring(.13, .022, 18, 6), C.brass, { x: 0, y: F + 4.46, z: Z }); for (let i = 0; i < 3; i++) add(box(.02, .24, .02).translate(0, -.12, 0).rotateZ(i * 1.047), C.brass, { x: 0, y: F + 4.46, z: Z }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) add(bevel(.3 - i * .06, .05, .02, .01).translate(s * .2, 0, 0).rotateZ(s * (.5 - i * .25)), C.brass, { x: s * .1, y: F + 4.42 - i * .03, z: Z })
  f.sign('1:a KLASS', 0, F + 2.02, .03, .86, .2, { bg: '#551420', fg: '#e3bd62', back: C.brass })
  // the steps, the carpet, posts with their velvet ropes, laurels in tubs
  for (let i = 0; i < 2; i++) bb(tone(C.concrete, 1.1), 0, Y, 1.2 + i * .28, 1.5, .24 - i * .12, .3, .02); const C2 = [0x9c2136, KIND.straw]; b(C2, 0, Y + .02, 1.95, .84, .03, .9); b(C2, 0, Y + .13, 1.48, .84, .03, .3); b(C2, 0, Y + .25, 1.2, .84, .03, .3); for (const s of [-1, 1]) b(C.brass, s * .41, Y + .025, 1.95, .03, .03, .9)
  for (const s of [-1, 1]) { const P = [[s * .72, 1.55], [s * .78, 2.2]]; for (const [x, z] of P) { add(turned([[.14, 0], [.13, .03], [.03, .07], [.025, .78], [.05, .8], [.05, .84], [0, .9]], 14), C.brass, { x, y: Y, z }) } pipe(C2, [0, .25, .5, .75, 1].map(t => [P[0][0] + (P[1][0] - P[0][0]) * t, Y + .76 - Math.sin(t * Math.PI) * .2, P[0][1] + (P[1][1] - P[0][1]) * t]), .03, { smooth: true })
    add(bevel(.42, .4, .42, .03), dark, { x: s * 1.95, y: Y, z: 1.15 }); add(ball(.34, 2), 0x35603a, { x: s * 1.95, y: Y + .85, z: 1.15 }); tube(C.tar, s * 1.95, Y + .4, 1.15, .03, .3, 6); for (let i = 0; i < 40; i++) { const u = i * 2.4, v = 1 - (i + .5) / 20, q = Math.sqrt(Math.max(0, 1 - v * v)); add(ball(.07, 0), i % 3 ? 0x3c6c40 : 0x4b8049, { x: s * 1.95 + Math.cos(u) * q * .33, y: Y + .85 + v * .33, z: 1.15 + Math.sin(u) * q * .33 }) } solid(s * 1.95, 1.15, .5, .5) }
  K.folk(.45, 1.95, Math.PI, 2, Y + .04); solid(0, Z, 3.3, 3.3)
  return K.done()
}

// the election campaign: a billboard on its frame of steel, lit from below
export function campaign() {
  const K = yard(10, 4, 14), { b, bb, add, rod, beam, bolts, solid } = K, Y = TOP, W = 8.4, E = 3.7, y0 = Y + 1.75
  K.ground({}); const f = K.face(0, 0, 0)
  for (const x of [-3, 0, 3]) {
    bb(C.concrete, x, Y - .3, -.35, .8, .55, 1.9, .05); beam(C.iron, [x, Y + .25, -.16], [x, y0 + E, -.16], .22, .2, .03, true); beam(C.iron, [x, Y + .25, -1.1], [x, y0 + E * .72, -.3], .14, .14, .025, true); b(C.iron, x, Y + .25, -.16, .4, .04, .42); bolts(C.chrome, [[x - .15, Y + .31, 0], [x + .15, Y + .31, 0], [x - .15, Y + .31, -.32], [x + .15, Y + .31, -.32]])
    for (const [a, c] of [[.9, .5], [2.2, 1.9]]) rod(C.iron, [x, Y + a, -.95 + a * .13], [x, Y + c + .3, -.2], .03)
  }
  for (const [a, c] of [[-3, 0], [3, 0]]) { rod(C.iron, [a, Y + .5, -.16], [c, y0 + 1.4, -.16], .025); rod(C.iron, [c, Y + .5, -.16], [a, y0 + 1.4, -.16], .025) }
  for (const y of [.25, 1.3, 2.4, 3.45]) beam(C.iron, [-W / 2 + .1, y0 + y, -.06], [W / 2 - .1, y0 + y, -.06], .12, .07, .02); for (let i = 0; i < 8; i++) f.b(C.steel, -W / 2 + (i + .5) * W / 8, y0, .0, W / 8 - .01, E, .03)
  for (const s of [-1, 1]) f.b(C.white, s * (W / 2 + .03), y0 - .09, .05, .12, E + .18, .14); for (const y of [-.09, E]) f.b(C.white, 0, y0 + y, .05, W, .1, .14)
  f.sign('RÖSTA\nRÄTT', 0, y0 + E / 2, .0, W - .1, E - .1, { w: 1024, h: 444, font: '900 176px Rubik, sans-serif', bg: '#3f7be0', fg: '#ffffff', back: C.white })
  // the walk under it with its rail, the ladder, the lamps on their arms
  for (let i = 0; i < 21; i++) b(C.steel, -4.1 + i * .41, y0 - .38, .42, .38, .03, .56); for (const z of [.16, .68]) b(C.iron, 0, y0 - .44, z, W, .07, .04); for (const x of [-3, 0, 3]) rod(C.iron, [x, y0 - .9, -.1], [x, y0 - .42, .62], .03)
  for (const u of [-.16, .16]) rod(C.steel, [3.75 + u, Y, .8], [3.75 + u, y0 + .3, .74], .02); for (let y = .25; y < 1.95; y += .24) rod(C.steel, [3.59, Y + y, .79], [3.91, Y + y, .79], .012, 5)
  for (let i = 0; i < 5; i++) { const x = -3.4 + i * 1.7; rod(C.iron, [x, y0 - .4, .66], [x, y0 - .26, 1.1], .022); add(bevel(.42, .12, .2, .03).rotateX(-.7), C.iron, { x, y: y0 - .3, z: 1.14 }); add(box(.36, .015, .15).rotateX(-.7), C.lamp, { x, y: y0 - .18, z: 1.06 }) }
  bb(C.steel, -3, Y + .9, .02, .42, .6, .18, .02); rod(C.steel, [-3, Y, .02], [-3, Y + .9, .02], .025); K.worker(-1.5, 1.15, Math.PI - .3, 2, 'work', { coat: 0x3f7be0, look: { hat: false, hair: 0xc9a25a } }); bb(C.white, -.75, Y, 1, .34, .3, .3, .03); bb([0x3f7be0, 0], -2.1, Y, 1.25, .3, .24, .3, .02)
  for (const x of [-3, 0, 3]) solid(x, -.4, .6, 1.7)
  return K.done()
}
