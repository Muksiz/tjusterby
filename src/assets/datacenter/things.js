// The data center's things made once and set down many times (dckit.js model, put). No three.js.
import { TAU, paint } from '../../world/datacenter/dckit.js'

export const G = (c, k = 1, beat = 0) => paint(c, 'plain', { glow: k, beat })
const BLACK = [0x14171a, 'plain'], STEEL = [0xaab0b4, 'steel'], DARK = [0x33393e, 'steel'], WHITE = [0xe8eaeb, 'plain']
const LED = [0x34ff88, 0x34ff88, 0x4fc8ff, 0xffa83a]
// how the top of a drum of radius r lying on its side falls away (dckit.js wall, fall)
export const round = r => Array.from({ length: 7 }, (_, i) => [r * Math.sin(i * Math.PI / 12), r * (1 - Math.cos(i * Math.PI / 12))])
export function models(K) {
  // a server rack, its front to +z: 0.9 wide, 1.1 deep
  const rack = (c, tall = 2.2) => k => {
    k.box(0, 0, 0, .9, tall, 1.1, [c, 'steel'], { bottom: false }); k.box(0, .06, .552, .8, tall - .14, .004, 0xffffff, { art: 'rackfront' })
    k.box(-.43, 0, .57, .04, tall, .05, DARK).box(.43, 0, .57, .04, tall, .05, DARK); k.wall(-.45, .45, -.55, .55, 0, tall)
    k.fine(() => { for (let i = 0; i < 11; i++) for (let j = 0; j < 3; j++) k.box(-.3 + j * .035, .2 + i * (tall - .5) / 11, .56, .014, .014, .006, G(LED[(i * 3 + j) % 4], 1, 1 + (i * 37 + j * 91) % 250), { only: 'z+' }); for (let j = 0; j < 4; j++) k.sag([-.36 + j * .2, tall - .06, -.5], [-.3 + j * .2, .3, -.56], .12, .013, [[0x2a7fd0, 0xe0a92a, 0x2a7fd0, 0xc43c3c][j], 'cable'], 5, 4) })
  }
  K.model('rack', rack(0x2b3035)); K.model('rackw', rack(0xc9ced1)); K.model('rackr', rack(0x5a4a40))
  // a light in the ceiling: hangs from y
  K.model('panel', k => { k.box(0, -.05, 0, 1.18, .05, .58, WHITE).box(0, -.056, 0, 1.1, .01, .5, G(0xf2f7ff, .9)) })
  K.model('tube', k => { k.box(0, -.09, 0, .16, .07, 1.5, WHITE).box(0, -.115, 0, .07, .03, 1.42, G(0xe6f3ff, 1)) })
  K.model('bulb', k => { k.tube([[0, 0, 0], [0, -.9, 0]], .006, BLACK, 4).cyl(0, -1, 0, .025, .1, BLACK, { n: 8 }).ball(0, -1.06, 0, .055, G(0xffc981, 1), 6) })
  K.model('lantern', k => { k.cyl(0, 0, 0, .05, 2.7, DARK, { n: 8 }).lathe(0, 2.7, 0, [[.05, 0], [.17, .08], [.2, .34], [.02, .5]], DARK, 8).cyl(0, 2.8, 0, .13, .22, G(0xffd08a, 1), { n: 8 }); k.wall(-.08, .08, -.08, .08, 0, 2.7, false) })
  // office things
  K.model('desk', k => { k.box(0, .7, 0, 1.6, .035, .8, [0xd9d2c3, 'wood']); for (const x of [-.74, .74]) k.box(x, 0, 0, .05, .7, .7, WHITE); k.box(.5, .08, .05, .4, .6, .6, WHITE); k.wall(-.8, .8, -.4, .4, 0, .74, false); k.fine(() => { for (let i = 0; i < 3; i++) k.box(.5, .14 + i * .19, .36, .14, .02, .02, STEEL) }) })
  K.model('monitor', k => { k.cyl(0, 0, 0, .11, .015, BLACK).box(0, 0, -.02, .05, .16, .03, BLACK).box(0, .12, 0, .58, .36, .03, BLACK) })
  K.model('keyboard', k => k.box(0, 0, 0, .44, .02, .15, BLACK).quad([[-.21, .021, .07], [.21, .021, .07], [.21, .021, -.07], [-.21, .021, -.07]], [0, 1, 0], 0xffffff, 'keys'))
  K.model('mouse', k => k.ball(0, .012, 0, .035, BLACK, 6, .5))
  K.model('mug', k => { k.cyl(0, 0, 0, .04, .095, 0xf4f4f2, { n: 12, caps: false }).cyl(0, 0, 0, .036, .095, 0xe8e6e0, { n: 12, caps: false, inside: true }).cyl(0, .06, 0, .036, .012, 0x3a2212, { n: 12 }).tube(Array.from({ length: 7 }, (_, i) => { const a = -1.4 + i * .47; return [.038 + Math.cos(a) * .028, .05 + Math.sin(a) * .03, 0] }), .006, 0xf4f4f2, 5).box(0, .035, .0405, .03, .03, .002, 0x4285f4) })
  K.model('photo', k => k.at(0, .075, 0, { rx: -.25 }, () => k.box(0, -.075, 0, .2, .15, .012, 0x5c4426, { art: 'photo' })))
  K.model('plant', k => { k.lathe(0, 0, 0, [[.05, 0], [.075, .12], [.07, .13]], 0xd8d4cc, 10); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, l = .16 + (i % 3) * .06; k.tube([[0, .1, 0], [Math.cos(a) * l * .4, .1 + l, Math.sin(a) * l * .4], [Math.cos(a) * l, .06 + l * 1.1, Math.sin(a) * l]], t => .014 * (1 - t) + .002, [0x3f7d3c, 'leaf'], 4) } })
  K.model('phone', k => { k.box(0, 0, 0, .2, .045, .2, BLACK).quad([[-.04, .047, .09], [.09, .047, .09], [.09, .047, -.09], [-.04, .047, -.09]], [0, 1, 0], 0xffffff, 'phone').box(-.07, .045, 0, .05, .035, .2, BLACK) })
  K.model('office chair', k => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; k.tube([[0, .09, 0], [Math.cos(a) * .3, .06, Math.sin(a) * .3]], .02, BLACK, 5).ball(Math.cos(a) * .3, .03, Math.sin(a) * .3, .03, BLACK, 5) } k.cyl(0, .08, 0, .03, .36, STEEL, { n: 8 }).box(0, .44, 0, .48, .08, .46, [0x31475c, 'carpet']).box(0, .62, .23, .44, .52, .06, [0x31475c, 'carpet']).box(0, .5, .25, .06, .2, .03, BLACK); k.step(-.22, .22, -.21, .21, 0, .52) })
  K.model('partition', k => { k.box(0, 0, 0, 1.8, 1.55, .06, [0x7e93a3, 'carpet']).box(0, 1.55, 0, 1.84, .03, .08, STEEL); k.wall(-.92, .92, -.06, .06, 0, 1.55, true, { top: 1.58 }) })
  K.model('bin', k => k.cyl(0, 0, 0, .13, .32, BLACK, { r2: .16, n: 10 }))
  K.model('sheet', k => k.quad([[-.105, 0, .148], [.105, 0, .148], [.105, 0, -.148], [-.105, 0, -.148]], [0, 1, 0], 0xffffff, 'paper').quad([[-.105, -.001, -.148], [.105, -.001, -.148], [.105, -.001, .148], [-.105, -.001, .148]], [0, -1, 0], 0xf2f0e8))
  // the waiting room
  K.model('chair', k => { for (const [x, z] of [[-.2, -.18], [.2, -.18], [-.2, .2], [.2, .2]]) k.tube([[x, 0, z], [x * .9, .43, z * .9]], .012, STEEL, 5); k.box(0, .43, 0, .46, .04, .44, [0xb5562f, 'plain']).at(0, .46, -.21, { rx: -.16 }, () => k.box(0, .06, 0, .44, .36, .025, [0xb5562f, 'plain'])); k.step(-.23, .23, -.2, .22, 0, .47).step(-.22, .22, -.29, -.2, 0, .86) })
  // the archive: a block of card drawers, 1 m wide, 0.6 deep, 2.4 high
  K.model('drawers', k => { k.box(0, 0, 0, 1, 2.4, .6, [0x6a4a28, 'wood'], { bottom: false }); const A = ['drawer', 'drawer2', 'drawer3']; for (let i = 0; i < 5; i++) for (let j = 0; j < 12; j++) k.box(-.4 + i * .2, .08 + j * .19, .305, .188, .175, .012, 0xffffff, { art: A[(i * 5 + j * 3) % 3], only: 'z+' }); k.box(0, 2.4, .02, 1, .06, .68, [0x54381d, 'wood']) })
  K.model('drawer out', k => { k.box(0, 0, .2, .184, .13, .44, [0x7a5a30, 'wood']).box(0, -.02, .43, .188, .175, .012, 0xffffff, { art: 'drawer' }); for (let i = 0; i < 9; i++) k.at(0, .1, .04 + i * .04, { rx: -.12 }, () => k.box(0, 0, 0, .16, .06 + (i % 3) * .012, .003, 0xf3ead0)) })
  K.model('banker', k => { k.cyl(0, 0, 0, .09, .02, [0xb08d3e, 'steel']).cyl(0, 0, 0, .012, .34, [0xb08d3e, 'steel'], { n: 6 }).at(0, .36, 0, { rz: Math.PI / 2 }, () => k.cyl(0, -.17, 0, .075, .34, paint(0x1f8a4c, 'plain', { glow: .28, rough: .15 }), { n: 12, a0: -1.6, a1: 1.6, caps: false })).box(0, .32, 0, .28, .02, .03, G(0xffe3a8, 1)) })
  // stalks of glass fibre: a clump, each lit at its tip
  K.model('stalk', k => { for (let i = 0; i < 5; i++) { const a = i * 2.4, r = .07 + i * .05, h = 1.9 + (i * 7 % 5) * .13, x = Math.cos(a) * r, z = Math.sin(a) * r; k.tube([[x, 0, z], [x * 2, h, z * 2]], t => .012 * (1 - t * .6), [0xd6b45a, 'plain'], 3); k.tube([[x * 2, h - .04, z * 2], [x * 2.1, h + .12, z * 2.1], [x * 2.3, h + .3, z * 2.3]], t => .028 * Math.sin(.5 + t * 2.4), G(i % 3 ? 0xffd873 : 0x9fe0ff, .34, i === 4 ? 40 : 0), 3) } })
  K.model('reed', k => { for (let i = 0; i < 6; i++) { const a = i * 2.1, r = .1 + i * .03; k.at(Math.cos(a) * r, 0, Math.sin(a) * r, a, () => k.tube([[0, 0, 0], [.04, .35, 0], [.16, .62, 0], [.32, .7, 0]], t => .02 * (1 - t) + .004, [[0x3c8a52, 0x2f6fa0, 0x8a8f3c][i % 3], 'cable'], 3)) } })
  // a clip of bent wire, half a metre long (those in the drifts are as big as one's forearm)
  K.model('clip', k => { const P = [], arc = (cx, r, a0, a1) => { for (let i = 0; i <= 4; i++) { const a = a0 + (a1 - a0) * i / 4; P.push([cx + Math.cos(a) * r, 0, Math.sin(a) * r]) } }; P.push([-.05, 0, -.045]); arc(.13, .045, -1.571, 1.571); arc(-.14, .06, 1.571, 4.712); arc(.17, .075, -1.571, 1.571); P.push([-.1, 0, .075]); P.forEach((p, i) => { p[1] = i * .0012 }); k.tube(P, .009, paint(0xffffff, 'plain', { rough: .2, metal: 1 }), 4) })
  K.model('candle', k => { k.cyl(0, 0, 0, .03, .3, 0xe8e6da, { n: 7 }).ball(0, .335, 0, .022, G(0x7fd0ff, 1), 5, 1.7) })
  K.model('pew', k => { k.box(0, .42, 0, 4.4, .05, .42, DARK).box(0, .42, .24, 4.4, .5, .05, DARK); for (const x of [-2.15, 0, 2.15]) k.box(x, 0, .05, .07, .92, .5, DARK); k.wall(-2.2, 2.2, -.22, .3, 0, .92, false, { ghost: true }).step(-2.2, 2.2, -.21, .21, 0, .47).step(-2.2, 2.2, .21, .28, 0, .92); k.fine(() => { for (let i = 0; i < 9; i++) k.box(-2 + i * .5, .7, .27, .4, .09, .01, 0xffffff, { art: 'switchfront' }) }) })
  // round trees as something would make them that has read of trees
  K.model('tree', k => { k.cyl(0, 0, 0, .16, 1.5, [0x6a4a30, 'boards'], { n: 7 }).ball(0, 2.5, 0, 1.25, [0x4f8a3c, 'leaf'], 8); k.wall(-.18, .18, -.18, .18, 0, 2, true, { top: Infinity }) })
  K.model('tree2', k => { k.cyl(0, 0, 0, .14, .8, [0x5a3d28, 'boards'], { n: 6 }).cyl(0, .8, 0, 1.1, 3.4, [0x2f5c38, 'leaf'], { r2: 0, n: 9 }); k.wall(-.18, .18, -.18, .18, 0, 2, true, { top: Infinity }) })
  // a cow with a leg too many
  K.model('cow', k => { const c = [0xffffff, 'plain']; k.box(0, .75, 0, 1.5, .75, .62, c, { art: 'cow', face: 'z+z-y+x+x-' }).box(.95, 1.05, 0, .5, .42, .36, c, { art: 'cow', face: 'z+z-' }).box(1.23, 1.05, 0, .1, .2, .3, 0xe0a898); for (const [x, z] of [[-.6, -.2], [-.6, .2], [.6, -.2], [.6, .2], [0, 0]]) k.box(x, 0, z, .14, .78, .14, 0xf2eee6); for (const s of [-1, 1]) k.box(.85, 1.4, s * .24, .1, .06, .18, 0x2a2320).tube([[.95, 1.47, s * .1], [.98, 1.62, s * .17]], .02, 0xd8cfb8, 4).box(1.1, 1.3, s * .185, .05, .05, .01, 0x111111); k.tube([[-.75, 1.4, 0], [-.85, 1, 0], [-.84, .7, 0]], .02, 0xf2eee6, 4); k.wall(-.8, 1.25, -.32, .32, 0, 1.5, true, { ghost: true }).step(-.75, .75, -.31, .31, 0, 1.5).step(.75, 1.28, -.18, .18, 0, 1.47, { slick: true }) })
  K.model('fence', k => { for (const x of [-.9, .9]) k.box(x, 0, 0, .09, 1, .09, [0xe8e6de, 'boards']); for (const y of [.35, .75]) k.box(0, y, 0, 1.9, .1, .03, [0xe8e6de, 'boards']); k.wall(-.95, .95, -.05, .05, 0, 1, false) })
  // circuit board furniture, as big as houses
  K.model('resistor', k => { k.at(0, .75, 0, { rz: Math.PI / 2 }, () => k.lathe(0, -1.7, 0, [[.05, 0], [.55, .05], [.62, .35], [.5, .7], [.5, 2.7], [.62, 3.05], [.55, 3.35], [.05, 3.4]], [0xd8c49a, 'plain'], 16)); for (const [x, c] of [[-.85, 0x7a4a1e], [-.3, 0x111111], [.25, 0xc13030], [.8, 0xc9a227]]) k.at(x, .75, 0, { rz: Math.PI / 2 }, () => k.cyl(0, -.13, 0, .515, .26, c, { n: 16, caps: false })); for (const s of [-1, 1]) k.tube([[s * 1.6, .75, 0], [s * 2.3, .75, 0], [s * 2.5, .6, 0], [s * 2.5, -.1, 0]], .1, STEEL, 8).cyl(s * 2.5, 0, 0, .42, .16, [0xd3d7da, 'steel'], { r2: .12, n: 10 }); k.wall(-1.8, 1.8, -.55, .55, .1, 1.4, true, { ghost: true }).step(-1.7, 1.7, -.5, .5, .1, 1.27, { along: 'x', fall: [[0, 0], [.25, .07], [.4, .2], [.5, .5]] }) })
  K.model('cap', k => { k.cyl(0, 0, 0, 1.6, .5, BLACK, { n: 20 }).cyl(0, .5, 0, 1.5, 5, [0x27457a, 'plain'], { n: 20 }).cyl(0, 5.5, 0, 1.5, .1, STEEL, { n: 20 }).box(0, 5.6, 0, 2.6, .03, .12, BLACK).box(0, 5.6, 0, .12, .03, 2.6, BLACK); k.wall(-1.4, 1.4, -1.4, 1.4, 0, 5.6); for (let i = 0; i < 5; i++) k.box(1.46, 1 + i * .9, 0, .1, .5, .3, 0xdfe6ee) })
  K.model('led lamp', k => { k.tube([[-.18, 0, 0], [-.18, 3, 0]], .05, STEEL, 5).tube([[.18, 0, 0], [.18, 3, 0]], .05, STEEL, 5).cyl(0, 3, 0, .5, .12, [0xffffff, 'plain'], { n: 12 }).lathe(0, 3.1, 0, [[.42, 0], [.42, .6], [.3, .9], [0, 1.02]], G(0xffffff, .8), 12); k.wall(-.24, .24, -.08, .08, 0, 3, false) })
  K.model('electron', k => k.ball(0, .28, 0, .22, G(0x8fe9ff, 1), 7).box(0, .26, -.7, .1, .05, 1.1, G(0x2aa7ff, .7)))
}
// a sign on two posts
export function signpost(K, x, z, ry, art, w, h, up = 1.5) { K.at(x, 0, z, ry, () => { for (const s of [-1, 1]) K.box(s * w * .38, 0, -.04, .06, up + h, .06, STEEL); K.box(0, up, 0, w, h, .03, 0xffffff, { art }); K.box(0, up, -.02, w, h, .02, DARK); K.wall(-w * .42, w * .42, -.1, .05, 0, up + h, false) }) }
// the inside of a car, its door towards +z at the floor (0, 0, 0); door panels are apart (they move)
export function liftCar(K, { r, h, door, dh, gap }, { lone = false, theme = 0x9aa2a8 } = {}) {
  const W = [theme, 'steel'], q = (P, n, p, a) => K.quad(P, n, p, a), e = r + gap, d = door / 2
  q([[-r, 0, e], [r, 0, e], [r, 0, -r], [-r, 0, -r]], [0, 1, 0], [0x3a3f45, 'vent']); q([[-r, h, -r], [r, h, -r], [r, h, r], [-r, h, r]], [0, -1, 0], W)
  q([[-r, 0, -r], [r, 0, -r], [r, h, -r], [-r, h, -r]], [0, 0, 1], paint(theme, 'steel', { rough: .12 })); q([[-r, 0, r], [-r, 0, -r], [-r, h, -r], [-r, h, r]], [1, 0, 0], W); q([[r, 0, -r], [r, 0, r], [r, h, r], [r, h, -r]], [-1, 0, 0], W)
  for (const s of [-1, 1]) { q([[s > 0 ? d : -r, 0, r], [s > 0 ? r : -d, 0, r], [s > 0 ? r : -d, h, r], [s > 0 ? d : -r, h, r]], [0, 0, -1], W); K.box(s * (d + .04), 0, r + gap / 2, .08, dh, gap, [0x2b2f34, 'steel']); K.box(s * (r - .04), .9, 0, .04, .05, 1.7, [0xd8dde0, 'steel']); K.wall(s > 0 ? d : -e, s > 0 ? e : -d, r - .05, e, 0, h); K.wall(s > 0 ? r : -e, s > 0 ? e : -r, -e, e, 0, h) }
  q([[-d, dh, r], [d, dh, r], [d, h, r], [-d, h, r]], [0, 0, -1], W); K.box(0, dh, r + gap / 2, door + .16, .08, gap, [0x2b2f34, 'steel']); K.wall(-e, e, -e, -r, 0, h); K.wall(-d, d, r - .05, e, dh, h)
  K.box(0, h - .03, 0, 1.3, .02, 1.3, G(0xfff0d8, .9)); K.card(r - .012, 1.35, .72, .26, .56, -Math.PI / 2, 'liftpanel', { glow: .12 })
  K.lamp(0, h - .3, 0, 0xffedd0, 2.4, 4.5); K.floor(-r, r, -r, e + .05, 0)
  if (lone) { const o = r + .28; K.box(0, h, 0, o * 2, .1, o * 2, [0x50575d, 'panel']); for (const s of [-1, 1]) K.box(s * (o - .01), 0, 0, .02, h, o * 2, [0x6b7379, 'panel']); K.box(0, 0, -o, o * 2, h, .02, [0x6b7379, 'panel']); for (const s of [-1, 1]) K.box(s * (d + (o - d) / 2), 0, e, o - d, h, .02, [0x6b7379, 'panel']); K.box(0, dh, e, door, h - dh, .02, [0x6b7379, 'panel']) }
}
