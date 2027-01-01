// The little models that stand on the board of Den försvunna kärnan, one behind each room's tile, and the pieces: GEM-1 as the old
// computer it is, and the two technicians. All the rooms are two meshes: what is lit, and what shines by itself.
import * as THREE from 'three/webgpu'
import { NODES } from '../../world/boardgame/board.js'
import { ball, box, cone, cyl, gable, merge, part } from '../../world/kit.js'

const PI = Math.PI, GREY = 0x8d97a0, DARK = 0x2b3036, WHITE = 0xe9e6dc, LED = 0x52ffa0, ICE = 0x8fe4ff, WARM = 0xffc070, RED = 0xd94a3d, WOOD = 0xa8743f, LEAF = 0x4f8a4a
const ring = (r, t) => new THREE.TorusGeometry(r, t, 6, 20)
// each: (s, l) => ...: s(geometry, colour, where) a part that is lit, l(...) one that shines. 1.9 wide, .9 deep, the front towards +z
const frames = (s, l, c, glow) => { for (let i = 0; i < 4; i++) { const k = 1 - i * .2, z = .3 - i * .22; for (const e of [-1, 1]) s(box(.08, k, .1), c, { x: e * .5 * k, z }); s(box(k + .08, .08, .1), c, { y: k - .04, z }) } l(box(.16, .3, .02), glow, { z: -.42 }) }
const stairs = s => { for (let i = 0; i < 6; i++) s(box(.24, .15 * (i + 1), .6), i % 2 ? WHITE : GREY, { x: -.6 + i * .24 }) }
const desk = (s, l, up = 1) => { s(box(1.1, .07, .6), 0xd8c9a8, { y: .45 }); for (const e of [-1, 1]) s(box(.07, .45, .5), GREY, { x: e * .48 }); s(box(.42, .32, .04), DARK, { y: up > 0 ? .58 : .12, z: -.1 }); l(box(.36, .26, .01), 0x8fd0ff, { y: up > 0 ? .61 : .15, z: -.075 }) }
const MODELS = {
  entre(s, l) { s(box(1.7, .9, .4), 0x55606a, {}); l(box(1.1, .6, .02), 0xbfe6ff, { z: .21 }); s(box(.05, .62, .04), DARK, { z: .22 }); s(box(1.9, .08, .8), WHITE, { y: .9, z: .1 }) },
  grus(s) { s(cone(.62, .75, 9), 0xc49a5e, { x: -.5 }); s(cone(.4, .5, 8), 0xa87f48, { x: .05, z: .25 }); s(box(.5, .18, .36), DARK, { x: .62 }); s(box(.34, .3, .3), 0xf0b21c, { x: .62, y: .18 }); s(box(.09, .6, .09), 0xf0b21c, { x: .42, y: .32, rz: .8 }); s(box(.09, .45, .09), 0xf0b21c, { x: .02, y: .38, rz: -.5 }) },
  hall(s, l) { for (let i = 0; i < 6; i++) { const x = (i % 3 - 1) * .55, z = i < 3 ? -.25 : .22, h = i < 3 ? 1 : .8; s(box(.38, h, .3), DARK, { x, z }); for (let j = 0; j < 4; j++) l(box(.2, .03, .01), (i + j) % 3 ? LED : ICE, { x, y: .2 + j * .16, z: z + .155 }) } },
  gang(s, l) { frames(s, l, 0xb9c2a8, 0xdfffc8) },
  drift(s, l) { s(box(1.6, .3, .35), DARK, { z: .2 }); for (let i = -1; i <= 1; i++) { s(box(.5, .42, .05), GREY, { x: i * .55, y: .5, z: -.15, ry: -i * .3 }); l(box(.44, .36, .01), i ? 0x6fb6ff : 0xffe2a0, { x: i * .55, y: .53, z: -.12, ry: -i * .3 }) } },
  papper(s) { for (let i = 0; i < 9; i++) s(box(.42, .3 + (i * 7 % 5) * .15, .3), i % 2 ? 0xf3ecd8 : 0xdcd2b8, { x: (i % 3 - 1) * .5 + (i % 2) * .06, z: (Math.floor(i / 3) - 1) * .32, ry: i * .7 % .3 }) },
  kontor(s, l) { desk(s, l) }, kontor2(s, l) { for (const e of [-1, 1]) s(box(.06, 1.05, .06), DARK, { x: e * .75 }); s(box(1.6, .06, .7), GREY, { y: 1.05 }); s(box(1.1, .07, .6), 0xd8c9a8, { y: .62 }); for (const e of [-1, 1]) s(box(.07, .36, .5), GREY, { x: e * .48, y: .69 }); s(box(.42, .32, .04), DARK, { y: .28 }); l(box(.36, .26, .01), 0x8fd0ff, { y: .31, z: .025 }) },
  arkiv(s) { for (let i = -1; i <= 1; i++) { s(box(.5, 1, .4), WOOD, { x: i * .54 }); for (let j = 0; j < 4; j++) s(box(.4, .17, .03), 0xd9a864, { x: i * .54, y: .08 + j * .23, z: .2 + (i + j === 2 ? .12 : 0) }) } },
  vant(s, l) { for (let i = -1; i <= 1; i++) { const back = i === 1 ? 1 : -1; s(box(.42, .06, .38), 0x3f7fa8, { x: i * .52, y: .3 }); s(box(.42, .42, .05), 0x3f7fa8, { x: i * .52, y: .34, z: back * .19 }); for (const e of [-1, 1]) s(box(.04, .3, .34), GREY, { x: i * .52 + e * .17 }) } l(box(.7, .2, .02), 0xff6a4a, { y: 1, z: -.2 }); s(box(.8, .28, .03), DARK, { y: .96, z: -.23 }) },
  trapp1: stairs, trapp4(s, l) { stairs(s); l(ball(.08), 0xd6c2ff, { x: .6, y: 1.15 }) },
  kulvert(s, l) { s(new THREE.CylinderGeometry(.5, .5, 1.5, 16, 1, true), 0x7b8684, { y: .5, rz: PI / 2 }); s(ring(.5, .07), GREY, { x: .75, y: .5, ry: PI / 2 }); s(ring(.5, .07), GREY, { x: -.75, y: .5, ry: PI / 2 }); l(box(.6, .03, .1), 0x54e0c0, { y: .02, z: .42 }) },
  skog(s, l) { for (const [x, z, h] of [[-.6, .1, .9], [-.2, -.25, 1.15], [.2, .2, .8], [.55, -.15, 1.05]]) { s(cyl(.05, .08, h, 6), 0x3b4350, { x, z }); for (let i = 0; i < 5; i++) { const a = i * 1.26 + x; s(box(.03, .42, .03), i % 2 ? 0xd05a4a : 0x4a7fd0, { x: x + Math.cos(a) * .14, y: h - .36, z: z + Math.sin(a) * .14, rz: -Math.cos(a) * .6, rx: Math.sin(a) * .6 }) } l(ball(.05), LED, { x, y: h + .04, z }) } },
  sjo(s, l) { l(new THREE.CylinderGeometry(.85, .85, .04, 28), 0x1f7fa8, { y: .03, sz: .55 }); l(ring(.35, .012), 0xbfefff, { y: .06, rx: PI / 2, sy: .55 }); for (const [x, z, r] of [[-.75, .1, .16], [.7, -.2, .2], [.45, .4, .1]]) s(ball(r), GREY, { x, y: .06, z }); s(box(.5, .05, .16), WOOD, { x: -.1, y: .1, z: -.1, ry: .4 }); s(box(.03, .4, .03), WOOD, { x: -.1, y: .1, z: -.1 }) },
  krymp(s, l) { frames(s, l, 0xa88bd0, 0xf0d0ff) },
  ror(s) { for (const [x, z, c] of [[-.55, 0, 0xc9743a], [-.15, .2, GREY], [.25, -.1, 0xc9743a], [.6, .15, 0x4f8fa8]]) { s(cyl(.1, .1, .85, 10), c, { x, z }); s(ball(.13), c, { x, y: .85, z }) } s(new THREE.CylinderGeometry(.08, .08, 1.3, 10), GREY, { y: .55, rz: PI / 2 }); s(ring(.17, .03), RED, { x: -.15, y: .5, z: .34 }) },
  falt(s, l) { s(box(1.7, .05, .8), 0x5a4a2c, {}); for (let i = 0; i < 24; i++) { const x = (i % 8 - 3.5) * .21, z = (Math.floor(i / 8) - 1) * .26, h = .45 + (i * 5 % 4) * .09; s(box(.025, h, .025), 0xc9a94a, { x, z }); l(box(.05, .08, .05), i % 3 ? 0xffe28a : LED, { x, y: h, z }) } },
  olad(s) { for (const [x, z, w, h] of [[-.55, 0, .5, .5], [0, -.15, .45, .9], [.5, .1, .5, .35], [0, .3, .3, .2]]) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) s(box(w / 2, h / 2, w), (i + j) % 2 ? 0xff4fd8 : 0x15151a, { x: x + (i - .5) * w / 2, y: j * h / 2, z }) },
  kated(s, l) { for (const e of [-1, 1]) { s(box(.2, 1, .3), GREY, { x: e * .72 }); s(cone(.16, .35, 4), 0x5a6b7a, { x: e * .72, y: 1, ry: PI / 4 }) } s(ring(.52, .07), WHITE, { y: .58 }); for (let i = 0; i < 5; i++) s(box(.15, .46, .03), 0x9fb2c0, { x: Math.sin(i * 1.257) * .24, y: .35 + Math.cos(i * 1.257) * .24, rz: -i * 1.257 }); l(ball(.09), WARM, { y: .58, z: .06 }) },
  hack(s) { const c = 0x3f7a3c; for (const [x, z, w, d] of [[0, -.38, 1.6, .16], [-.72, 0, .16, .6], [.72, .05, .16, .7], [-.2, -.05, .16, .5], [.28, .15, .6, .16], [-.35, .36, .8, .16]]) s(box(w, .48, d), c, { x, z }); s(ball(.12), LEAF, { x: .72, y: .58, z: .38 }) },
  by(s, l) { const house = (x, z, c, k) => { s(box(.5 * k, .36 * k, .4 * k), c, { x, z }); s(gable(.5 * k, .4 * k, .24 * k, .04), 0x4a3b36, { x, y: .36 * k, z }); l(box(.1 * k, .12 * k, .01), WARM, { x: x - .1 * k, y: .13 * k, z: z + .205 * k }) }; house(-.5, .05, 0xa83a2c, 1.1); house(.25, -.2, 0xd9b55a, 1); house(.62, .22, 0xa83a2c, .8); s(cyl(.03, .04, .3, 6), WHITE, { x: -.05, z: .3 }); s(ball(.17), LEAF, { x: -.05, y: .42, z: .3 }) },
  hemma(s, l) { s(box(.84, .32, .6), 0xe9e0cc, {}); s(gable(.84, .6, .62, .07), 0x33383d, { y: .32 }); l(box(.3, .24, .01), WARM, { x: 0, y: .07, z: .305 }); l(box(.16, .16, .01), WARM, { x: 0, y: .42, z: .305 }); s(box(.5, .26, .46), WHITE, { x: .72 }); s(box(.58, .05, .54), 0x33383d, { x: .72, y: .26 }); s(cone(.17, .6, 7), 0x2f5c38, { x: -.72, z: -.05 }) },
  gem(s) { const P = new THREE.CatmullRomCurve3([[.5, .2], [-.45, .2], [-.7, .45], [-.45, .7], [.5, .7], [.72, .5], [.5, .33], [-.3, .33], [-.42, .46], [-.3, .57], [.35, .57]].map(([x, y]) => new THREE.Vector3(x, y, 0))); s(new THREE.TubeGeometry(P, 60, .05, 8), 0xc9d2da, { rx: -.25 }); for (const [x, z, a] of [[-.5, .3, .4], [.1, .36, 2], [.55, .3, 1]]) s(ring(.11, .02), 0xc9d2da, { x, y: .03, z, rx: PI / 2, sx: 1.6, rz: a }) },
  rod(s, l) { frames(s, l, 0xb8322c, 0xff5040) },
  glas(s, l) { for (const [x, z, a] of [[-.6, 0, .2], [-.2, .2, -.7], [.2, -.15, .5], [.62, .1, -.2]]) { s(box(.5, .9, .03), 0x9fd6dc, { x, z, ry: a }); l(box(.02, .9, .035), 0xd8ffff, { x: x + Math.cos(a) * .25, z: z - Math.sin(a) * .25, ry: a }) } },
  schakt(s, l) { s(ring(.62, .09), 0xf0b21c, { y: .08, rx: PI / 2, sy: .62 }); l(new THREE.CylinderGeometry(.55, .55, .02, 24), 0x0a2433, { y: .02, sz: .62 }); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; s(box(.04, .3, .04), 0xf0b21c, { x: Math.cos(a) * .62, y: .1, z: Math.sin(a) * .39 }) } s(ring(.62, .025), 0xf0b21c, { y: .42, rx: PI / 2, sy: .62 }) },
  kret(s, l) { s(box(1.7, .06, .8), 0x1f6b3f, {}); s(box(.5, .14, .4), 0x17181c, { x: -.15, y: .06 }); for (const x of [.4, .66]) { s(cyl(.12, .12, .6, 12), 0x27457a, { x, y: .06, z: -.1 }); s(cyl(.12, .12, .02, 12), GREY, { x, y: .66, z: -.1 }) } for (let i = 0; i < 4; i++) l(box(.05, .02, .3), 0xffd27a, { x: -.34 + i * .13, y: .06, z: .3 }); l(ball(.06), RED, { x: -.68, y: .14, z: .15 }) },
  vit(s, l) { l(box(1.3, .03, .8), 0xe9eef2, {}); s(box(.5, .38, .4), 0xd8d0b4, { y: .22 }); l(box(.34, .24, .01), 0x6cff9a, { y: .29, z: .205 }); s(box(.6, .1, .5), 0xc9c0a2, { y: .1 }); s(box(.5, .05, .2), 0xc9c0a2, { y: .04, z: .4 }) },
}

function build(model, at, size, lit, shine) { const put = list => (geo, c, p = {}) => { const g = part(geo, c, p); g.scale(size, size, size).translate(...at); list.push(g) }; model(put(lit), put(shine)) }
// → { lit, shine }: the geometries of all the rooms. place(x, y): where a point of the board is, [x, z]
export function roomMinis(place, top) {
  const lit = [], shine = []
  for (const id in MODELS) { const { x, y } = NODES[id], [X, Z] = place(x, y - 1.4); build(MODELS[id], [X, top, Z], .86, lit, shine) }
  return { lit: merge(lit), shine: merge(shine) }
}

// the players' pieces, .5 across and 1.1 high, looking to +z
export const COLOURS = { gem1: 0x7fd8f0, goran: 0xff9b3d, anneli: 0xe85a7a }
const person = (vest, hair) => (s, l) => {
  s(cyl(.3, .33, .08, 20), vest, {}); for (const e of [-1, 1]) { s(box(.12, .34, .15), 0x2d3648, { x: e * .09, y: .08 }); s(box(.09, .32, .1), vest, { x: e * .24, y: .44, rz: e * .18 }) }
  s(box(.36, .38, .22), vest, { y: .42 }); s(box(.37, .05, .23), 0xf4f1d0, { y: .54 }); s(ball(.15, 2), 0xe8b892, { y: .95 }); s(ball(.155, 2), hair, { y: .98, z: -.04 }); s(new THREE.SphereGeometry(.18, 16, 8, 0, PI * 2, 0, PI / 2), 0xfff3d8, { y: 1 }); s(cyl(.21, .21, .025, 16), 0xfff3d8, { y: .99, z: .03 }); l(ball(.05), 0xfff0b0, { y: 1.08, z: .16 })
}
const PIECES = {
  gem1(s, l) { s(cyl(.33, .36, .08, 20), 0x2aa7c9, {}); s(box(.56, .12, .46), 0xc9c0a2, { y: .08 }); s(box(.5, .46, .42), 0xe2dabf, { y: .22 }); s(box(.4, .34, .02), 0x1b2a30, { y: .28, z: .21 }); for (const e of [-1, 1]) l(box(.06, .12, .01), 0xa6f4ff, { x: e * .09, y: .42, z: .225 }); l(box(.2, .03, .01), 0xa6f4ff, { y: .34, z: .225 }); s(cyl(.012, .012, .26, 5), DARK, { x: .16, y: .68 }); l(ball(.045), 0x7fd8f0, { x: .16, y: .96 }) },
  goran: person(COLOURS.goran, 0x6b5a48), anneli: person(COLOURS.anneli, 0xc9a04a),
}
export function pieceParts(id) { const lit = [], shine = []; build(PIECES[id], [0, 0, 0], 1, lit, shine); return { lit: merge(lit), shine: merge(shine) } }
