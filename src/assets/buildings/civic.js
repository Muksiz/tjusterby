// Borgå's public buildings and works, in the houses' own stone, brick and plaster: the town hall, Lundi, the lukio, the chapel, the power plant, the
// publishers' house, Haikko's spa and the bus depot. Each about its middle, its front towards +z
import * as THREE from 'three/webgpu'
import { box, cyl, cone, gable, signMesh, mesh, merge, part, MAT } from '../../world/kit.js'
import { buss } from '../vehicles/bus.js'
import { kit, hip } from './sights.js'
import { storeKit, STEEL, IRON, DARK, PALE, SKIRT as SK } from './storekit.js'

const WHITE = 0xf4f0e4, GRANITE = 0x8b8880, TIN = 0x5d666c, BRICK = 0x9c4a38, BRICK2 = 0x7d3a2c, OCHRE = 0xe2c17c, WOOD = 0x5b3a26
const make = f => () => { const K = kit(), S = storeKit(K), g = new THREE.Group(); const more = f(S, g); g.add(K.done()); more?.(); return g }
const sign = (g, text, x, y, z, w, h, o) => { const s = signMesh(text, w, h, o); s.position.set(x, y, z); g.add(s) }
const chimney = ({ b }, x, y, z, h = 1.7, c = 0x8d4a3a) => { b(c, x, y, z, .7, h, .7); b(DARK, x, y + h, z, .86, .14, .86); for (const s of [-.16, .16]) b(0x6d4a3a, x + s, y + h + .14, z, .2, .26, .2) }
// a panelled double door under its lintel, up its steps
// (down: how much further than its floor's height y the ground lies under it, for more steps)
const portal = ({ b, on, add }, x, y, at, { w = 1.5, h = 2.5, c = WOOD, steps = 3, down = 0 } = {}) => {
  on('f', WHITE, x, y, at, w + .5, h + .3, .12); for (const s of [-1, 1]) { on('f', c, x + s * w / 4, y, at, w / 2 - .04, h, .18); for (const k of [.3, 1.3]) on('f', 0x74503a, x + s * w / 4, y + k, at, w / 2 - .26, .8, .22); on('f', 0xd8b45a, x + s * .1, y + 1.1, at, .05, .2, .26) }
  on('f', WHITE, x, y + h + .3, at, w + .9, .16, .4); if (!down) for (let i = 0; i < steps; i++) b(0xa19d94, x, -.4, at + .3 + i * .3, w + .8 + i * .4, y + .4 - i * (y + .1) / steps, .5);
  // (a long flight: each step a block from the wall out, down into the ground)
  else for (let n = Math.ceil((y + down) / .25), i = 0; i < n; i++) b(0xa19d94, x, -SK, at + (.45 + i * .2) / 2, w + 1.2, SK + y - .02 - i * .25, .45 + i * .2)
  add(cyl(.12, .12, .3, 8), 0xf4e6b0, { x: x + w / 2 + .5, y: y + 1.9, z: at + .2 })
}
// quoins at the corners of a w × d house
const quoins = ({ b }, w, d, y0, y1, color = WHITE) => { for (let y = y0, i = 0; y < y1 - .3; y += .5, i++) for (const s of [-1, 1]) for (const q of [-1, 1]) b(color, s * (w / 2 - (i % 2 ? .22 : .32)), y, q * (d / 2 - (i % 2 ? .32 : .22)), i % 2 ? .5 : .7, .42, i % 2 ? .7 : .5) }

export const stadshuset = make(S => {
  const { add, b, on, pane, spout } = S
  b(GRANITE, 0, -SK, 0, 15, SK + .7, 7.4); b(OCHRE, 0, .7, 0, 14.4, 6.1, 6.8); b(GRANITE, 0, -SK, 0, 5, SK + .7, 8.2); b(OCHRE, 0, .7, 0, 4.6, 7.1, 7.6); quoins(S, 14.44, 6.84, .7, 6.6)
  for (const [y, k] of [[3.55, .26], [6.6, .34]]) { b(WHITE, 0, y, 0, 14.7, k, 7.1); b(WHITE, 0, y, 0, 4.9, k, 7.9) }
  add(hip(15.4, 7.8, 2.3), TIN, { y: 6.94 }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) add(box(.05, .05, 4.3), 0x4b5358, { x: s * (2.7 + i * .52), y: 8.02, z: 1.98, rx: Math.atan2(2.3, 3.9) }); for (const x of [-5, 5]) chimney(S, x, 7.4, -1.2, 2)
  // the gable over the middle, its cornice and coat of arms
  add(gable(4.9, 7.9, 1.8), OCHRE, { y: 7.8, ry: Math.PI / 2, sx: 7.9 / 4.9, sz: 4.9 / 7.9 }); for (const s of [-1, 1]) add(box(2.95, .2, 8.2), WHITE, { x: s * 1.24, y: 8.62, rz: -s * Math.atan2(1.8, 2.45) }); b(WHITE, 0, 7.75, 0, 5.1, .2, 8.1); add(cyl(.5, .5, .1, 16), WHITE, { y: 8.55, z: 3.96, rx: Math.PI / 2 }); on('f', 0x2f63a6, 0, 8.2, 3.98, .5, .6, .1); on('f', 0xe4b45c, 0, 8.3, 3.98, .26, .34, .13)
  // the clock turret, louvred, with its copper cap and vane
  b(WHITE, 0, 9.1, 0, 1.8, 2.7, 1.8); for (const y of [9.1, 11.65]) b(0xe6dfca, 0, y, 0, 2.05, .18, 2.05); for (const s of 'fblr') { const at = s === 'f' || s === 'r' ? .9 : -.9; on(s, DARK, 0, 9.4, at, .7, .6, .04); for (let i = 0; i < 3; i++) on(s, 0xb9b2a0, 0, 9.46 + i * .18, at, .7, .06, .08) } for (const [x, z, o] of [[0, .92, { rx: Math.PI / 2 }], [0, -.98, { rx: Math.PI / 2 }], [.98, 0, { rz: Math.PI / 2 }], [-.92, 0, { rz: Math.PI / 2 }]]) add(cyl(.5, .5, .06, 16), 0xffffff, { x, y: 10.85, z, ...o }); b(DARK, 0, 10.85, .99, .05, .36, .02); b(DARK, .11, 10.83, .99, .24, .05, .02)
  add(cone(1.5, 1.1, 8), 0x7fae9c, { y: 11.8 }); add(cyl(.3, .34, .6, 8), 0x7fae9c, { y: 12.6 }); add(cone(.42, 1.1, 8), 0x7fae9c, { y: 13.2 }); b(0xe4b45c, 0, 14.2, 0, .05, .8, .05); b(0xe4b45c, .2, 14.7, 0, .5, .16, .04)
  // windows with their sills and lintels
  for (const u of [-6.2, -4.7, -3.2, 3.2, 4.7, 6.2]) for (const s of 'fb') { const at = s === 'f' ? 3.4 : -3.4; for (const y of [1.4, 4.2]) { pane(s, u, y, at, .9, 1.7); on(s, WHITE, u, y - .22, at, 1.3, .1, .22); on(s, WHITE, u, y + 1.86, at, 1.35, .12, .24) } }
  for (const u of [-1.4, 0, 1.4]) { pane('f', u, 4.2, 3.8, .9, 2.1); on('f', WHITE, u, 6.42, 3.8, 1.3, .12, .24); pane('b', u, 4.2, -3.8, .9, 2.1) } for (const u of [-1.6, 1.6]) pane('f', u, 1.5, 3.8, .7, 1.6)
  for (const s of 'lr') for (const u of [-1.9, 0, 1.9]) for (const y of [1.4, 4.2]) { const at = s === 'r' ? 7.2 : -7.2; pane(s, u, y, at, .9, 1.7); on(s, WHITE, u, y + 1.86, at, 1.35, .12, .24) }
  // the way in: steps, a balcony over the door with its rail, a flag to each side
  portal(S, 0, .7, 3.8, { w: 1.5, h: 2.4, steps: 4 }); b(WHITE, 0, 3.62, 4.4, 3.2, .2, 1.3); for (let i = 0; i < 9; i++) b(DARK, -1.5 + i * .375, 3.8, 5, .05, .6, .05); b(DARK, 0, 4.4, 5, 3.1, .07, .07); for (const s of [-1, 1]) b(DARK, s * 1.52, 4.4, 4.45, .07, .07, 1.1); portal({ ...S, on: (s, c, a, y, at, w, h, t) => on('b', c, a, y, -at, w, h, t), b: (c, x, y, z, w, h, d) => b(c, x, y, -z, w, h, d), add: () => 0 }, 0, .7, 3.8, { w: 1.1, h: 2.2, steps: 2 })
  for (const x of [-7, 7]) for (const s of 'fb') spout(s, x, s === 'f' ? 3.42 : -3.42, 6.5)
})

export const lundi = make((S, g) => {
  const { b, on, clad, roof, unit, pipe, pane, glassFront, doors, roller, door, meters, add, bin } = S, OR = 0xe08a2e
  clad(0xe9e6de, 3, 0, 13.2, 10.2, 6.6, { step: 1.65 }); roof(3, 0, 13.2, 10.2, 6.6, { trim: DARK, lights: 4 }); unit(4.4, 6.6, -2.6, 3.4, 2.2, 1.3); unit(0, 6.6, -3, 2, 1.5, .9); pipe(8, 6.6, -3); pipe(8, 6.6, -2)
  // the brick wing, its tall glazed stair
  b(GRANITE, -6.5, -SK, 0, 6.4, SK + .3, 10.7); b(BRICK, -6.5, .3, 0, 6.2, 7.3, 10.5); for (let y = 1; y < 7.4; y += .8) for (const [s, l, at, a] of [['f', 6.2, 5.25, -6.5], ['b', 6.2, -5.25, -6.5], ['l', 10.5, -9.6, 0]]) on(s, BRICK2, a, y, at, l, .07, .03); roof(-6.5, 0, 6.2, 10.5, 7.6, { trim: BRICK2, lights: 2 }); for (let i = 0; i < 3; i++) { for (const y of [.8, 4.3]) pane('f', -8.3 + i * 1.8, y, 5.25, 1.2, y > 1 ? 2.6 : 3, { frame: DARK, bars: 1, cross: false }); for (const s of 'bl') pane(s, s === 'b' ? -8.3 + i * 1.8 : -3 + i * 3, 4.4, s === 'b' ? -5.25 : -9.6, 1.3, 1.6, { frame: DARK }) }
  // shop fronts all along under the orange canopy, offices over them
  glassFront('f', -3.2, 1.6, .5, 5.1, 2.4); doors('f', 3, 5.1, { y: .3, w: 2.2, h: 2.6 }); glassFront('f', 4.4, 9.3, .5, 5.1, 2.4); b(OR, 3, 3.45, 5.75, 12.8, .26, 1.4); b(0xb56a1c, 3, 3.38, 6.44, 12.8, .4, .06); for (let i = 0; i < 6; i++) b(0xf4f1d8, -2 + i * 2, 3.38, 5.75, .5, .08, .5)
  for (let i = 0; i < 5; i++) pane('f', -2.2 + i * 1.75, 4.3, 5.1, 1.35, 1.5, { frame: DARK, bars: 1, cross: false }); for (let i = 0; i < 5; i++) for (const s of 'rb') { if (s === 'r') { pane('r', -3.8 + i * 1.9, 4.3, 9.6, 1.3, 1.5, { frame: DARK, bars: 1, cross: false }); if (i > 1) glassFront('r', -3.8 + i * 1.9 - .8, -3.8 + i * 1.9 + .8, .5, 9.6, 2.2) } else pane('b', -2 + i * 2.4, 4.3, -5.1, 1.3, 1.5, { frame: DARK, bars: 1, cross: false }) }
  roller('b', 6.6, -5.1, 2.8, 2.8, { y: .3 }); door('b', 3.4, -5.1); meters('b', .6, -5.1); bin(-1.8, -5.7, 0x3f6b45, .1); bin(-2.8, -5.7, 0x2f63a6, .1); on('f', 0x4a4f52, 7.9, 5.4, 5.1, 3.2, .05, .4)
  for (const x of [-1.4, .4, 6.4]) { b(0x8d8a82, x, 0, 6.9, 1, .5, .6); add(new THREE.IcosahedronGeometry(.45, 1), 0x4d8a3f, { x, y: .74, z: 6.9, sy: .8 }) }
  sign(g, 'LUNDI', 7.9, 5.75, 5.42, 3.2, .9, { w: 256, h: 72, bg: '#e08a2e', fg: '#fff', font: '800 54px Rubik, sans-serif' })
})

export const lukio = make(S => {
  const { add, b, on, pane, spout } = S, W = 0xd9a866
  b(GRANITE, 0, -SK, 0, 11.4, SK + .6, 8); b(W, 0, .6, 0, 11, 7.5, 7.6); b(WHITE, 0, 3.2, 0, 11.2, .2, 7.8); b(WHITE, 0, 8, 0, 11.7, .3, 8.3); quoins(S, 11.04, 7.64, .6, 8); add(hip(12, 8.6, 2.1), 0x8e3b2b, { y: 8.3 }); for (const x of [-3.4, 3.4]) chimney(S, x, 9, -1, 1.9); add(hip(1.8, 1.8, .7), 0x7fae9c, { y: 11.1 }); b(WHITE, 0, 10, 0, 1.4, 1.1, 1.4)
  const row = (s, us, at) => { for (const u of us) for (const y of [1.2, 3.8, 6.1]) { if (s === 'f' && Math.abs(u) < 1.4) continue; pane(s, u, y, at, 1.1, 1.45); on(s, WHITE, u, y + 1.62, at, 1.5, .1, .22) } }
  const U = [-4.5, -2.75, -.9, .9, 2.75, 4.5]; row('f', U, 3.8); row('b', U, -3.8); row('r', [-2.4, 0, 2.4], 5.5); row('l', [-2.4, 0, 2.4], -5.5)
  // the middle bay: its stairs' windows, a gable over the eaves, the portal
  b(W, 0, .6, 3.95, 3.6, 7.9, .5); for (const s of [-1, 1]) b(WHITE, s * 1.75, .6, 4.1, .34, 7.9, .36); b(WHITE, 0, 8.5, 3.6, 4, .18, 1.4); add(gable(4, 2.6, 1.2), 0x8e3b2b, { y: 8.68, z: 2.9, ry: Math.PI / 2, sx: 2.6 / 4, sz: 4 / 2.6 }); for (const y of [3.9, 6.2]) for (const u of [-.6, .6]) pane('f', u, y, 4.2, .95, 1.5); portal(S, 0, .6, 4.2, { w: 1.7, h: 2.3, steps: 3 })
  for (const x of [-5.3, 5.3]) spout('f', x, 3.82, 8)
})

export const kapell = make(S => {
  const { add, b, on, pane } = S
  b(GRANITE, 0, -SK, 0, 5, SK + .4, 7.5); b(WHITE, 0, .4, 0, 4.4, 3.4, 6.9); b(0xe0dac8, 0, 3.6, 0, 4.7, .22, 7.2)
  { const a = Math.atan2(2.6, 2.5), l = Math.hypot(2.6, 2.5) + .3; add(gable(7, 4.5, 2.55), WHITE, { y: 3.8, ry: Math.PI / 2 }); for (const s of [-1, 1]) { add(box(l, .16, 7.6), DARK, { x: s * 1.3, y: 5.02, rz: -s * a }); for (let i = 0; i < 9; i++) add(box(l, .22, .06), 0x22262a, { x: s * 1.3, y: 5.02, z: -3.5 + i * .87, rz: -s * a }) } b(0x22262a, 0, 6.36, 0, .3, .12, 7.6) }
  // the bell turret: louvres, a spire with its cross
  b(WHITE, 0, 5.4, 2.3, 1.15, 2.4, 1.15); for (const y of [6.3, 7.8]) b(0xe0dac8, 0, y, 2.3, 1.35, .13, 1.35); for (const u of 'fblr') { const at = { f: 2.875, b: 1.725, r: .575, l: -.575 }[u], a = u === 'f' || u === 'b' ? 0 : 2.3; on(u, DARK, a, 6.6, at, .55, .95, .04); for (let i = 0; i < 4; i++) on(u, 0xb9b2a0, a, 6.68 + i * .22, at, .55, .06, .08) } add(cone(1.02, 2.2, 4), DARK, { y: 7.93, z: 2.3, ry: Math.PI / 4 }); b(0xe4b45c, 0, 10, 2.3, .07, .9, .07); b(0xe4b45c, 0, 10.5, 2.3, .44, .07, .07)
  for (const s of 'lr') for (const u of [-2.2, -.1, 2]) { const at = s === 'r' ? 2.2 : -2.2; pane(s, u, 1.35, at, .7, 1.75, { bars: 1 }); on(s, 0xe0dac8, u, 1.15, at, 1.1, .1, .2) } add(cyl(.42, .42, .1, 14), 0x33424a, { y: 5.1, z: 3.46, rx: Math.PI / 2 }); pane('b', 0, 1.6, -3.45, 1.1, 2)
  portal(S, 0, .4, 3.45, { w: 1.2, h: 2.1, steps: 2 }); for (const s of [-1, 1]) { b(GRANITE, s * 1.5, 0, 4.1, .5, .5, .5); add(new THREE.IcosahedronGeometry(.34, 1), 0x3f7a3a, { x: s * 1.5, y: .74, z: 4.1 }) }
})

export const kraftverk = make(S => {
  const { add, b, on, clad, roof, unit, pipe, pane, roller, door, meters, spout } = S, BL = 0x3c6e8f
  // the boiler hall, the lower turbine hall beside it, the pipe bridge between
  clad(0xb9c0c4, -1.8, 0, 10.6, 10, 7.2, { step: .7 }); roof(-1.8, 0, 10.6, 10, 7.2, { trim: BL, lights: 4 }); for (const s of 'fblr') on(s, BL, s === 'f' || s === 'b' ? -1.8 : 0, 6.1, { f: 5, b: -5, r: 3.5, l: -7.1 }[s], s === 'f' || s === 'b' ? 10.7 : 10.1, .8, .1); clad(0x8a99a3, 5.5, 1, 4, 7.6, 4.4, { step: .7 }); roof(5.5, 1, 4, 7.6, 4.4, { trim: BL, lights: 0 })
  for (let i = 0; i < 4; i++) pane('f', -5.8 + i * 1.75, 1.4, 5, 1.3, 3.8, { frame: DARK, bars: 1 }); roller('f', 1.8, 5, 2.6, 3.4, { panes: true }); for (const x of [-5, -1.8, 1.4]) pane('b', x, 2, -5, 1.8, 2.8, { frame: DARK, bars: 2 }); for (const z of [-3, 0, 3]) pane('l', z, 2, -7.1, 1.8, 2.8, { frame: DARK, bars: 2 }); door('f', 5.6, 4.8); door('b', 3.2, -5); meters('b', -3.4, -5); pane('r', 1, 1.6, 7.5, 1.8, 1.4, { frame: DARK, bars: 2, cross: false }); spout('f', -6.9, 5, 6.8)
  unit(-4.4, 7.2, -2.4, 2.6, 1.8); unit(-.6, 7.2, -2.6, 2, 1.6, .9); pipe(-3, 7.2, 2, 1.6, .32); pipe(-1.6, 7.2, 2, 1.6, .32); add(cyl(.5, .5, 3.2, 12), STEEL, { x: 3.6, y: 5.6, z: -3.6, rz: -Math.PI / 2 })
  // the chimney on its foot, its rings, ladder and lights
  b(0xa19d94, 4.8, -SK, -3.6, 3.4, SK + .7, 3.2); add(cyl(.82, 1.2, 21, 18), 0xd8d4c8, { x: 4.8, z: -3.6 }); for (const y of [14.6, 18.4]) add(cyl(1.21 - y * .0181, 1.24 - y * .0181, 1.5, 18), 0xb5382d, { x: 4.8, y, z: -3.6 }); add(cyl(1.02, 1.02, .16, 18), IRON, { x: 4.8, y: 17.6, z: -3.6 }); add(cyl(.92, .86, .4, 18), DARK, { x: 4.8, y: 20.9, z: -3.6 }); for (const s of [-.16, .16]) b(IRON, 4.8 + s, 1, -2.42, .05, 16.6, .05, { rx: -.014 }); for (let y = 1.3; y < 17.4; y += .55) b(IRON, 4.8, y, -2.42 - y * .013, .34, .04, .04)
  // the hot-water store, banded, with its stair, and the pipes into the ground
  add(cyl(1.75, 1.75, .5, 20), 0xa19d94, { x: 6, y: -.3, z: 6 }); add(cyl(1.6, 1.6, 5.4, 20), 0xe4ded0, { x: 6, y: .1, z: 6 }); for (const y of [1.6, 3.2, 4.8]) add(cyl(1.64, 1.64, .1, 20), PALE, { x: 6, y, z: 6 }); add(cone(1.72, .6, 20), PALE, { x: 6, y: 5.5, z: 6 }); for (const s of [-.2, .2]) b(IRON, 6 + s, .2, 7.66, .05, 5.6, .05); for (let y = .5; y < 5.6; y += .4) b(IRON, 6, y, 7.66, .4, .04, .04); for (const y of [2.6, 5.4]) b(IRON, 6, y, 7.6, .9, .05, .5); for (const s of [-.3, .3]) { add(cyl(.16, .16, 1.9, 10), [0xb5382d, 0x2f63a6][s > 0 ? 1 : 0], { x: 3.6 + s, y: 0, z: 5.6 }); add(cyl(.16, .16, 1.4, 10), [0xb5382d, 0x2f63a6][s > 0 ? 1 : 0], { x: 3.6 + s, y: 1.8, z: 4.95, rx: Math.PI / 2 }) }
})

export const bokhus = make(S => {
  const { add, b, on, pane, spout, door } = S, w = 9.4, d = 14.6, W = w / 2 - .15, D = d / 2 - .15
  b(GRANITE, 0, -SK, 0, w, SK + .5, d); b(BRICK, 0, .5, 0, w - .3, 8.4, d - .3); for (let y = 1; y < 8.6; y += .62) for (const [s, l, at] of [['f', w - .3, D], ['b', w - .3, -D], ['r', d - .3, W], ['l', d - .3, -W]]) on(s, BRICK2, 0, y, at, l, .05, .03)
  for (const y of [3.35, 8.6]) b(y > 4 ? 0x7f3a2d : 0xd6c7a4, 0, y, 0, w + (y > 4 ? .2 : 0), y > 4 ? .34 : .16, d + (y > 4 ? .2 : 0)); b(0x6f7678, 0, 8.9, 0, w - .4, .1, d - .4); for (const s of [-1, 1]) { b(0x7f3a2d, 0, 8.8, s * (d / 2 - .1), w + .2, .55, .3); b(0x7f3a2d, s * (w / 2 - .1), 8.8, 0, .3, .55, d + .2) }
  b(BRICK, 2.4, 8.9, -4, 3, 2.9, 3); b(0x7f3a2d, 2.4, 11.8, -4, 3.3, .22, 3.3); pane('f', 2.4, 9.9, -2.5, 1.2, 1.1); chimney(S, -2.6, 8.9, 3, 2.2, BRICK2); chimney(S, -2.6, 8.9, -3.4, 2.2, BRICK2)
  const o = { frame: WHITE, bars: 2 }, one = (s, u, y, at) => { pane(s, u, y, at, 1.35, 1.75, o); on(s, 0xd6c7a4, u, y - .24, at, 1.75, .1, .2); on(s, BRICK2, u, y + 1.88, at, 1.7, .24, .1) }
  for (const y of [1.25, 3.95, 6.45]) { for (let i = 0; i < 4; i++) { const u = -3.2 + i * 2.13; if (y > 2 || i !== 1) one('f', u, y, D); if (y > 2 || i !== 2) one('b', u, y, -D) } for (let i = 0; i < 6; i++) for (const s of 'lr') one(s, -5.6 + i * 2.25, y, s === 'r' ? W : -W) }
  portal(S, -1.07, .5, D, { w: 1.5, h: 2.3, down: 1.5 }); door('b', 1.07, -D, { y: .5 }); on('f', 0xd6c7a4, -1.07, 3.05, D, 2.6, .3, .3); for (const x of [-4.2, 4.2]) spout('f', x, D, 8.4)
  // a shop window full of books
  on('f', DARK, 2.1, 1, D + .04, 3.8, .1, .3); for (let i = 0; i < 9; i++) on('f', [0xa8322a, 0x2f63a6, 0xe0b13a, 0x3f7a4a][i % 4], .6 + i * .36, 1.1, D + .1, .2, .3 + (i % 3) * .07, .12); add(box(3.9, .08, 1), 0x7f3a2d, { x: 2.1, y: 3.15, z: D + .5, rx: .25 })
})

export const haikkospa = make(S => {
  const { b, on, clad, roof, unit, pipe, pane, glassFront, doors, door, add } = S, W2 = 0xe9e6dc, C = 0xb98a5a, G = 0xf4f4f2, o = { frame: DARK, bars: 0, cross: false }
  clad(W2, 0, 0, 20, 7, 6.9, { step: 2.5, rib: 0xd8d4c8 }); roof(0, 0, 20, 7, 6.9, { trim: DARK, lights: 0 }); unit(-6, 6.9, -1, 2.6, 1.7); unit(6.4, 6.9, -1, 2, 1.5, .9); pipe(0, 6.9, -1.6); pipe(.9, 6.9, -1.6)
  // the boarded bay over the way in
  b(GRANITE, -6.5, -SK, .2, 5.4, SK + .3, 7.4); b(C, -6.5, .3, .2, 5.2, 7.2, 7.2); for (let i = 0; i < 17; i++) on('f', 0xa0744a, -8.9 + i * .3, .4, 3.8, .05, 7, .04); roof(-6.5, .2, 5.2, 7.2, 7.5, { trim: DARK }); doors('f', -6.5, 3.8, { y: .3, w: 2.2, h: 2.5 }); b(DARK, -6.5, 3, 4.6, 4.4, .16, 1.8); for (const s of [-1, 1]) add(cyl(.07, .07, 3, 8), PALE, { x: -6.5 + s * 2, y: 0, z: 5.3 }); for (const y of [3.7, 5.6]) for (const u of [-7.8, -5.2]) pane('f', u, y, 3.8, 1.5, 1.4, o)
  // rooms with their balconies, glass-fronted, to the sea and the park
  for (const y of [.9, 3, 5]) for (let i = 0; i < 8; i++) { const u = -8.7 + i * 2.5; if (u > -3.9) pane('f', u, y, 3.5, 1.7, 1.4, o); pane('b', u, y, -3.5, 1.7, 1.5, o) }
// (a balcony under each of the upper floors' windows, but for those over the pool hall's roof and the one by the boarded bay)
  for (const y of [2.72, 4.72]) for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const u = -8.7 + i * 2.5; if (s > 0 && (i < 3 || (y < 3 && u > 2))) continue; b(G, u, y, s * 4, 2.2, .12, 1.1); S.glass.push(S.piece(box(2.1, .6, .06), 0xffffff, { x: u, y: y + .16, z: s * 4.5 })); b(IRON, u, y + .78, s * 4.5, 2.2, .05, .06); for (const e of [-1.08, 1.08]) b(IRON, u + e, y, s * 4.5, .05, .8, .05) }
  for (const s of 'lr') for (const y of [.9, 3, 5]) for (const z of [-1.8, 1]) pane(s, z, y, s === 'r' ? 10 : -10, 1.2, 1.4, o)
  // the pool hall: glass between white posts, the pool lit inside, sunbeds before it, steam from its pipe
  b(GRANITE, 6.4, -SK, 4.9, 8, SK + .3, 3); glassFront('f', 2.6, 10.2, .3, 6.2, 2.5, { frame: WHITE, bay: 1.3 }); glassFront('r', 3.6, 6.1, .3, 10.2, 2.5, { frame: WHITE, bay: 1.25 }); glassFront('l', 3.6, 6.1, .3, 2.6, 2.5, { frame: WHITE, bay: 1.25 }); b(0x4fa9c9, 6.4, .3, 4.9, 6.6, .1, 1.9); b(DARK, 6.4, 2.95, 4.9, 8.2, .24, 3.1); add(cyl(.18, .18, 1.2, 8), STEEL, { x: 9.4, y: 3.1, z: 4.4 }); for (let i = 0; i < 3; i++) { b(WHITE, 4 + i * 2.2, .1, 7.3, .7, .26, 1.7); b([0x4fa9c9, 0xe0b13a, 0xd6584a][i], 4 + i * 2.2, .36, 7.3, .62, .06, 1.5) }
  door('b', 9.4, -3.5)
})

// the bus depot up Harabackagatan: a long hall with a door for each bus, an office at its end, and a yard with buses parked
export const depa = make((S, g) => {
  const { add, b, on, clad, roof, unit, pipe, roller, door, doors, meters, spout, pane, bin } = S, w = 33, d = 25, Z = -d / 2 + 5.8, F = Z + 5, B = Z - 5, BL = 0x2f63a6, LINE = 0xe8e6de
  clad(0xc9ced0, -2.5, Z, 26, 10, 6.2, { step: 1.05 }); roof(-2.5, Z, 26, 10, 6.2, { trim: BL, lights: 6 }); for (const [s, l, at, a] of [['f', 26, F, -2.5], ['b', 26, B, -2.5], ['l', 10, -15.5, Z]]) { on(s, BL, a, 5.1, at, l + .2, .95, .12); on(s, 0xf4f0e4, a, 4.98, at, l + .2, .12, .16) }
  for (let i = 0; i < 6; i++) { const x = -13.2 + i * 4.2; roller('f', x, F, 3.1, 4.2, { color: 0xe4e6e4, frame: 0x4b5258, panes: true }); for (const s of [-1, 1]) add(cyl(.12, .12, .95, 8), 0xf2b51d, { x: x + s * 1.9, y: .1, z: F + .55 }); on('f', 0xf4f1d8, x + 2.1, 4.4, F, .45, .18, .45) }
  for (let i = 0; i < 6; i++) pane('b', -13 + i * 4.2, 2.6, B, 2.2, 1.1, { frame: DARK, bars: 2, cross: false }); door('b', -4.6, B); meters('b', -.4, B); unit(-9, 6.2, Z - 2, 3, 2, 1.2); unit(4, 6.2, Z - 2, 2.4, 1.8); for (const x of [-4, -1.5, 1]) pipe(x, 6.2, Z + 2, 1.1, .3); for (const x of [-15.2, 10.2]) spout('b', x, B, 5.8)
  // the office in brick
  b(BRICK, 13, .1, Z + .6, 5.4, 4.3, 8.4); for (let y = .9; y < 4.2; y += .7) for (const [s, l, at, a] of [['f', 5.4, Z + 4.8, 13], ['r', 8.4, 15.7, Z + .6]]) on(s, BRICK2, a, y, at, l, .07, .03); roof(13, Z + .6, 5.4, 8.4, 4.4, { trim: DARK, lights: 1 }); unit(13, 4.4, Z - 1.6, 1.8, 1.3, .8); doors('f', 14.4, Z + 4.8, { y: .2, w: 1.3, h: 2.2 }); pane('f', 12.1, 1.1, Z + 4.8, 2, 1.5, { frame: DARK, bars: 1, cross: false }); on('f', DARK, 14.4, 2.75, Z + 4.8, 2, .12, .9); for (const z of [-2.4, 0, 2.4]) pane('r', Z + .6 + z, 1.2, 15.7, 1.5, 1.4, { frame: DARK, cross: false })
  // the yard: bays, lamps, the diesel tank in its bund with its pump, the wash's brushes
  for (const [x, z] of [[-15.9, d / 2 - .7], [15.9, d / 2 - .7], [15.9, 1]]) { add(cyl(.08, .12, 6, 6), IRON, { x, z }); b(0xf4f4f2, x, 6, z, 1, .15, .4) }
  b(0x9a9d9e, 14.4, .1, 3.9, 2.4, .4, 4.2); add(cyl(.8, .8, 3.4, 16), 0xe4e6e4, { x: 14.4, y: 1.5, z: 2.2, rx: Math.PI / 2 }); for (const z of [2.9, 4.9]) b(BL, 14.4, .4, z, 1.5, .55, .24); b(BL, 12.5, .1, 3.9, .7, 1.7, .6); b(DARK, 12.13, 1, 3.9, .04, .4, .4); b(0xf2b51d, 12.5, 1.8, 3.9, .76, .12, .66); bin(15.4, -2.4, 0x3f6b45, .1)
  return () => {
    g.add(mesh(merge([part(box(w, SK + .2, d), 0x6d6e70, { y: -SK }), ...[-15, -11.2, -7.4, -3.6].map(x => part(box(.12, .02, 11), LINE, { x, y: .2, z: 5.4 }))]), MAT.lot, { shadow: false }))
    for (const [x, z] of [[-13.1, 5.6], [-9.3, 5], [-5.5, 5.8]]) { const o = buss(); o.scale.setScalar(.7); o.position.set(x, .2, z); o.rotation.y = -Math.PI / 2; g.add(o) }
    sign(g, 'BORGÅ BUSSDEPÅ', -2.5, 5.58, F + .2, 9, .8, { w: 768, h: 72, bg: '#2f63a6', fg: '#fff', font: '700 52px Rubik, sans-serif' })
  }
})
