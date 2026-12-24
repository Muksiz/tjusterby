// What stands by the pools of the simhall (issue #427), each in its own space (furniture.js furnish). The water a thing
// belongs to lies towards -z.
import * as THREE from 'three/webgpu'
import { SLIDE_LINE } from '../../world/bath/bathplan.js'
import { rng } from '../../world/geo.js'
import { ROOM_SKINS } from './skins.js'
import { bevel, cloth, drum, orb, pipe, ring, rod, slab, smooth, soft, turned } from '../home/pieces.js'

const HALF = Math.PI / 2, P = 'plain', W = 'wood', B = 'brushed'
const CHROME = 0xd6dbde, steel = { rough: .14, metal: .95 }, gloss = { rough: .12 }, IRON = 0x2b2f32, WHITE = 0xf6f5f0, OAK = 0xc4965f, TEAL = 0x1f7f86, CORAL = 0xe07a5f, SUN = 0xf2c14e, CREAM = 0xefe7d8, PINE = 0xd8a869
const tile = (c, s = 10, k = 'grid', r = .14, v = .12) => ({ c, s, r, v, k })
const chrome = (m, pts, r = .021, seg = 40) => m.add(pipe(pts, r, seg, 14), CHROME, {}, B, steel)
const foot = (m, x, y, z) => m.add(turned([[0, 0], [.05, 0], [.05, .008], [.03, .02], [.022, .03]], 24), CHROME, { x, y, z }, B, steel)

export const POOLSIDE = {
  start(m, it) { // a starting block: a sloping top with a grip and a foot rest, its number on the back (signs.js)
    m.add(soft(.56, .42, .5, .03), 0xe9eeee, { y: 0, z: .02 }, P, { rough: .3 }); m.add(bevel(.5, .05, .72, .012), 0x1d5f8f, { y: .47, z: -.02, rx: .12 }, 'rough', { rough: .7, scale: .3 }); m.add(soft(.46, .035, .16, .012), 0x1d5f8f, { y: .56, z: .22, rx: .5 }, 'rough', { rough: .7, scale: .3 })
    for (const s of [-1, 1]) m.add(pipe([[s * .29, .5, .12], [s * .31, .36, -.12], [s * .29, .38, -.32], [s * .2, .4, -.36]], .013, 20, 10), CHROME, {}, B, steel)
    if (it.n === 1 && it.ry < 0) laneRopes(m)
  },
  stand(m, it) {
    const { w, d } = it, t = tile(0xf1efe6, 20, 'grid', .28, .06), n = 3
    for (let i = 0; i < n; i++) { const z = -d / 2 + d / n * i, y = .45 * (i + 1); m.block([-w / 2, w / 2, z, d / 2], .45 * i, y, t, 'nsewu', true); for (let k = 0; k < 5; k++) { const L = w / 5; m.at(-w / 2 + L * (k + .5), 0, 0, 0, () => { for (let j = 0; j < 4; j++) m.add(soft(L - .5, .035, .105, .01), PINE, { y: y + .035, z: z + .2 + j * .12 }, W, { grain: 'x' }); for (const x of [-L / 2 + .5, 0, L / 2 - .5]) m.add(bevel(.05, .035, .46, .006), IRON, { x, y, z: z + .38 }) }) } }
  },
  guard(m) { // the lifeguard's chair, nobody in it: they'll be back
    for (const x of [-1, 1]) { m.add(rod([x * .5, 0, .55], [x * .32, 1.75, .3], .03, 12), WHITE, {}, P, { rough: .3 }); m.add(rod([x * .5, 0, -.65], [x * .32, 1.75, -.3], .03, 12), WHITE, {}, P, { rough: .3 }); m.add(rod([x * .32, 1.75, -.3], [x * .32, 2.5, -.4], .025, 12), WHITE, {}, P, { rough: .3 }); m.add(pipe([[x * .34, 1.75, .28], [x * .36, 2.05, .26], [x * .36, 2.08, .1], [x * .34, 2.06, -.34]], .02, 18, 10), WHITE, {}, P, { rough: .3 }) }
    for (let i = 0; i < 6; i++) m.add(soft(.74, .03, .09, .01), PINE, { y: 1.75, z: -.24 + i * .105 }, W, { grain: 'x' }); for (let i = 0; i < 5; i++) m.add(soft(.68, .09, .025, .01), PINE, { y: 1.9 + i * .115, z: -.31 - i * .016, rx: -.13 }, W, { grain: 'x' }); for (let i = 1; i < 5; i++) m.add(rod([-.52 + i * .035, i * .36, .58 - i * .05], [.52 - i * .035, i * .36, .58 - i * .05], .018, 10), CHROME, {}, B, steel)
    m.add(drum(.02, .02, .9, 10), CHROME, { x: .34, y: 2.4, z: -.4 }, B, steel); m.add(turned([[0, .3], [.4, .2], [.8, .03], [.8, 0], [.4, .17], [0, .27]], 8), CORAL, { x: .34, y: 3.1, z: -.1 }, 'weave')
    m.add(new THREE.CapsuleGeometry(.07, .55, 6, 16), 0xd9392f, { x: -.62, y: .55, z: -.1, rz: .1 }, P, { rough: .4 }); m.add(pipe([[-.6, .88, -.1], [-.46, 1.1, 0], [-.4, 1.3, .1]], .006, 10, 6), WHITE)
  },
  lounger(m, it) { // teak laths on a frame, the back raised, a thin cushion and a rolled towel
    const back = -.62, tint = [CREAM, 0x9fd0cf, 0xf0c3a4][Math.abs(Math.round(it.x * 3 + it.z)) % 3]
    m.at(0, 0, 0, 0, () => {
      for (const s of [-1, 1]) { m.add(bevel(.045, .07, 1.95, .01), OAK, { x: s * .32, y: .27 }, W, { grain: 'z' }); for (const z of [-.82, .72]) m.add(bevel(.05, .3, .05, .01), OAK, { x: s * .32, z }, W) }
      for (let i = 0; i < 12; i++) m.add(bevel(.6, .022, .078, .007), OAK, { y: .335, z: -.94 + i * .1 }, W, { grain: 'x' })
      m.add(soft(.6, .075, 1.2, .03), tint, { y: .36, z: -.38 }, 'weave')
      const c = Math.cos(back), s = Math.sin(back)
      for (let i = 0; i < 8; i++) { const l = .06 + i * .1; m.add(bevel(.6, .022, .078, .007), OAK, { y: .34 - s * l, z: .22 + c * l, rx: back }, W, { grain: 'x' }) }
      m.add(soft(.6, .075, .84, .03).translate(0, 0, .42), tint, { y: .365, z: .2, rx: back }, 'weave'); m.add(new THREE.CapsuleGeometry(.075, .36, 6, 16).rotateZ(HALF), WHITE, { y: .47 - s * .68, z: .24 + c * .68 }, 'wool', { scale: .6 })
      m.add(rod([-.3, .32, .74], [-.3, .62, .7], .012, 8), CHROME, {}, B); m.add(rod([.3, .32, .74], [.3, .62, .7], .012, 8), CHROME, {}, B)
    })
  },
  mushroom(m) { // a water mushroom in the children's pool
    m.add(turned([[.2, -.5], [.16, -.2], [.13, .6], [.15, 1.7], [.24, 1.95]], 32), WHITE, {}, P, gloss); m.add(turned([[0, 1.86], [.3, 1.86], [1.25, 1.78], [1.36, 1.84], [1.38, 1.92], [1.15, 2.2], [.6, 2.42], [0, 2.5]], 48), CORAL, {}, P, gloss)
    for (let i = 0; i < 13; i++) { const a = i * 2.4, r = .28 + (i % 4) * .24, y = 2.47 - r * r * .3; m.add(orb(.13 + (i % 3) * .035, 3), WHITE, { x: Math.cos(a) * r, y, z: Math.sin(a) * r, sy: .28 }, P, gloss) }
  },
  minislide(m) {
    const f = t => [.42 + 1.25 * (1 - t) ** 1.1 * (1 - .12 * Math.sin(t * Math.PI)) - .42 * t * .8, -1.05 + t * 2.3]
    m.add(cloth(16, 30, (u, v) => { const [y, z] = f(v), a = (u - .5) * Math.PI; return [Math.sin(a) * .42, y + (1 - Math.cos(a)) * .34 - .1, z] }, .025), SUN, {}, P, gloss)
    for (const s of [-1, 1]) { m.add(rod([s * .3, 0, -1.42], [s * .33, 1.6, -1.1], .022, 12), CHROME, {}, B, steel); m.add(pipe([[s * .36, 0, -1.55], [s * .36, 1.9, -1.2], [s * .36, 2.05, -1.05], [s * .38, 1.75, -.7]], .02, 24, 12), CHROME, {}, B, steel); m.add(rod([s * .3, 0, -.2], [s * .3, .85, -.2], .02, 10), CHROME, {}, B, steel) } for (let i = 0; i < 4; i++) m.add(bevel(.62, .03, .16, .008), TEAL, { y: .3 + i * .33, z: -1.4 + i * .07 }, P, { rough: .4 }); m.add(bevel(.8, .04, .45, .01), TEAL, { y: 1.55, z: -1.2 }, P, { rough: .4 })
  },
  duckboat(m) { // a duck to sit on
    const Y = 0xf6c93f
    m.at(0, -.28, 0, 0, () => { m.add(orb(.72, 4), Y, { y: .4, sx: .72, sy: .52, sz: 1 }, P, gloss); m.add(orb(.4, 4), Y, { y: .62, z: .62, sx: .55, sy: .45, sz: .6, rx: .6 }, P, gloss); m.add(orb(.33, 4), Y, { y: 1.02, z: -.46 }, P, gloss); m.add(pipe([[0, .55, -.42], [0, .78, -.46]], .2, 6, 20), Y, {}, P, gloss); m.add(orb(.13, 3), 0xef7f2d, { y: .97, z: -.8, sy: .42, sx: 1.15 }, P, gloss); for (const s of [-1, 1]) { m.add(orb(.045, 2), 0x15181a, { x: s * .17, y: 1.13, z: -.72 }, P, { rough: .05 }); m.add(orb(.014, 1), WHITE, { x: s * .165, y: 1.15, z: -.763 }); m.add(orb(.36, 3), 0xf0be2f, { x: s * .48, y: .52, z: .12, sx: .22, sy: .55, sz: 1 }, P, gloss) } m.add(turned([[.16, 0], [.24, .02], [.26, .05], [.22, .05], [.14, .015]], 28), 0xe3b32c, { y: .74, z: .1, sz: 1.3 }, P, gloss) })
  },
  toybox(m) {
    const r = rng(12); for (const [x, w, z, d] of [[0, 1.4, -.38, .03], [0, 1.4, .38, .03], [-.69, .03, 0, .76], [.69, .03, 0, .76]]) for (let i = 0; i < 4; i++) m.add(bevel(w, .11, d, .006), PINE, { x, y: .03 + i * .125, z }, W, { grain: w > d ? 'x' : 'z' })
    m.add(slab(1.36, .02, .74), 0x6b5433, { y: .1 }); for (let i = 0; i < 16; i++) { const x = r.range(-.55, .55), z = r.range(-.26, .26), y = .34 + r.range(0, .22), c = [CORAL, TEAL, SUN, 0x7dc4e4, WHITE][i % 5], k = i % 3; if (k === 0) { m.add(orb(.12, 3), c, { x, y, z }, P, gloss); m.add(ring(.12, .006, 26, 6), WHITE, { x, y, z, rx: r.range(0, 1) }) } else if (k === 1) { m.add(drum(.09, .07, .15, 22), c, { x, y, z, rx: r.range(-.7, .7) }, P, { rough: .3 }) } else m.add(new THREE.TorusGeometry(.12, .04, 12, 28), c, { x, y, z, rx: r.range(.6, 1.6), ry: r.range(0, 3) }, P, gloss) }
  },
  boards(m) { m.add(bevel(1.8, .08, .7, .01), PINE, { y: .06 }, W, { grain: 'x' }); for (const s of [-1, 1]) m.add(bevel(.05, .95, .66, .008), PINE, { x: s * .87 }, W); m.add(bevel(1.7, .04, .04, .006), CHROME, { y: .72, z: -.3 }, B, steel); for (let i = 0; i < 19; i++) m.add(soft(.032, .46, .3, .012), [TEAL, CORAL, SUN][Math.floor(i / 4) % 3], { x: -.76 + i * .085, y: .15, z: 0, rz: .07 }, P, { rough: .75 }); for (let i = 0; i < 9; i++) m.add(new THREE.CapsuleGeometry(.036, 1.1, 5, 14).rotateZ(HALF), [0x7dc4e4, 0xf08bb0, 0x8fd08a][i % 3], { y: .98 + Math.floor(i / 5) * .07, z: -.25 + (i % 5) * .11 }, P, { rough: .8 }) },
  trough(m, { w, d }) { // where a high pool runs out over its deck: a stone lip either side, tiles under the water
    const t = tile(0xf4efe4, 10, 'grid', .2, .08); for (const s of [-1, 1]) m.add(soft(.16, .2, d, .04), 0xf4efe4, { x: s * (w / 2 + .06), y: -.06 }, 'stone', { rough: .4 }); m.block([-w / 2, w / 2, -d / 2, d / 2], -.4, -.1, t, 'nsu')
  },
  fallrock(m) { // the spring of the high pool: worn stones stacked, moss on what lies level, plants in between (tropic.js)
    const r = rng(31), bump = (x, y, z, i) => 1 + .15 * Math.sin(x * 3.1 + i * 3) * Math.cos(z * 3.7 + i) + .09 * Math.sin(y * 6 + x * 4 + i) + .035 * Math.sin(x * 13 + z * 9 + i) * Math.sin(y * 11 - z * 6) + .014 * Math.sin(y * 34 + Math.sin(x * 9) * 2)
    for (let i = 0; i < 19; i++) {
      const a = r.range(-2.6, 2.6), d = r.range(.2, 1.7), s = r.range(.35, .8) * (1.25 - d * .3), g = new THREE.IcosahedronGeometry(1, 7), Q = g.attributes.position, pos = []
      // (flattened where a stone has split, but round at its edges)
      for (let k = 0; k < Q.count; k++) { const x = Q.getX(k), y = Q.getY(k), z = Q.getZ(k), n = bump(x, y, z, i) * (1 - .24 * Math.max(0, x * Math.cos(i * 2.1) + z * Math.sin(i * 2.1) - .45)); pos.push(x * n * 1.2 * s, y * n * .78 * s, z * n * s) }
      const rock = [0x9a958a, 0x8b8a83, 0xa8a090][i % 3]
      m.add(smooth(pos), rock, { x: Math.sin(a) * d * 1.1, y: Math.max(.1, 1.5 - d * .95) * r.range(.5, 1.1), z: Math.cos(a) * d * .7, ry: r.range(0, 6) }, 'stone', { rough: .8, relief: 1.3, tint: i % 4 ? [0x71804f, s * .38, s * .8] : null })
    }
  },
  ladder(m) { for (const s of [-1, 1]) { chrome(m, [[s * .25, .02, .62], [s * .25, .72, .56], [s * .25, .88, .36], [s * .25, .84, .1], [s * .25, .55, -.1], [s * .25, -.3, -.14], [s * .25, -1.35, -.14], [s * .25, -1.4, -.04]], .02, 60); foot(m, s * .25, 0, .62) } for (let i = 0; i < 4; i++) { m.add(bevel(.48, .025, .09, .008), CHROME, { y: -.32 - i * .29, z: -.14 }, B, steel); for (let k = 0; k < 4; k++) m.add(bevel(.42, .004, .008, .001), 0x8d989c, { y: -.295 - i * .29, z: -.17 + k * .02 }) } },
  rail(m) { // chrome, down the steps into the water
    chrome(m, [[0, .01, .55], [0, .74, .55], [0, .9, .4], [0, .86, -.1], [0, .42, -1.2], [0, .3, -1.36], [0, -.1, -1.42], [0, -.75, -1.42]], .021, 64); foot(m, 0, 0, .55)
  },
  buoy(m) { m.add(new THREE.TorusGeometry(.33, .075, 14, 44), 0xf0f0ea, { y: 1.65, z: .1 }, P, { rough: .4 }); for (let i = 0; i < 4; i++) m.add(new THREE.TorusGeometry(.33, .078, 14, 8, .5), 0xd9392f, { y: 1.65, z: .1, rz: i * HALF + .5 }, P, { rough: .4 }); m.add(new THREE.TorusGeometry(.42, .008, 6, 44), WHITE, { y: 1.65, z: .1 }, 'weave'); m.add(bevel(.9, 1.1, .03, .008), TEAL, { y: 1.1, z: .012 }, P, { rough: .4 }); m.add(pipe([[-.2, 1.12, .05], [0, 1.02, .07], [.2, 1.12, .05]], .012, 14, 8), 0xf0a040, {}, 'weave') },
  curvebench(m, it) { const t = tile(0xb7dfc9, 12, 'scale', .12, .3); m.block([-it.w / 2, it.w / 2, -it.d / 2, it.d / 2 - .06], 0, .4, t, 'nsew'); m.add(soft(it.w + .08, .06, it.d + .04, .025), 0xf1f4ec, { y: .4 }, 'slate', { rough: .18 }) },
  parapet(m, it) { // beside the great stair: its top climbs with it
    const { w, d } = it, t = tile(0xf5f3ec, 20, 'grid', .2, .04), y = z => .95 + (1 - (z + d / 2) / d) * 2.6, a = -d / 2, b = d / 2, x = w / 2
    m.quad([-x, -1.2, a], [-x, -1.2, b], [-x, y(b), b], [-x, y(a), a], t); m.quad([x, -1.2, b], [x, -1.2, a], [x, y(a), a], [x, y(b), b], t); m.quad([-x, -1.2, b], [x, -1.2, b], [x, y(b), b], [-x, y(b), b], t); m.quad([-x, y(b), b], [x, y(b), b], [x, y(a), a], [-x, y(a), a], t); m.quad([x, 0, a], [-x, 0, a], [-x, y(a), a], [x, y(a), a], t)
  },
  edgewall(m, it) { m.block([-it.w / 2, it.w / 2, -it.d / 2, it.d / 2], 2.55, 3.55, tile(0xf5f3ec, 20, 'grid', .2, .04), 'nsewu') },
  cube(m, it) { // a tiled seat in the colours of its room
    const C = { lutande: tile(0xcfe3dc, 10), gron: tile(0x6fae70, 5, 'grid', .14, .3), grotta: tile(0xd98a52, 5, 'penny', .2, .4), blakalla: tile(0x4fc3cb, 5, 'grid', .12, .2), is: tile(0xc7e4f2, 10, 'hex', .1, .2) }[it.room] ?? tile(0xf4f4f0)
    m.block([-it.w / 2, it.w / 2, -it.d / 2, it.d / 2], 0, .45, C, 'nsewu')
  },
  coral(m, it) { // branches of glazed clay
    const r = rng(Math.round(it.x)), C = [0xf08a78, 0xf4b266, 0xd977a8, 0x7fd0d4]
    for (let i = 0; i < 9; i++) { const a = i * 2.4, d = it.r * .62 * Math.sqrt(i / 9), c = C[i % 4], h = r.range(.7, 1.9) * (1 - i * .05)
      if (i % 3 === 2) { m.at(Math.cos(a) * d, 0, Math.sin(a) * d, 0, () => m.add(turned([[0, 0], [.1, .02], [.12, .2], [.2, .42], [.42, .62], [.44, .66], [.36, .62], [.14, .42], [0, .4]], 30), c, {}, 'plaster', { rough: .35 })); continue }
      const grow = (p, dir, l, t, n) => { const q = p.map((v, k) => v + dir[k] * l); m.add(pipe([p, p.map((v, k) => (v + q[k]) / 2 + (k === 1 ? 0 : r.range(-.04, .04))), q], t, 5, 8), c, {}, 'plaster', { rough: .35 }); m.add(orb(t * 1.12, 1), c, { x: q[0], y: q[1], z: q[2] }, 'plaster', { rough: .35 }); if (n) for (let k = 0; k < 2 + (n > 1 ? 1 : 0); k++) { const b = r.range(0, 6.28), v = [dir[0] * .6 + Math.cos(b) * .62, .75, dir[2] * .6 + Math.sin(b) * .62], L = Math.hypot(...v); grow(q, v.map(e => e / L), l * .72, t * .74, n - 1) } }
      grow([Math.cos(a) * d, 0, Math.sin(a) * d], [0, 1, 0], h * .4, .085, 2) }
  },
  lanterns(m) { // pierced brass, a flame in each, three together
    for (const [x, z, s] of [[0, 0, 1], [.34, .22, .68], [-.26, .3, .52]]) m.at(x, 0, z, 0, () => {
      const c = 0xc98a48; m.add(turned([[0, 0], [.2, 0], [.2, .03], [.17, .05], [.17, .07]].map(p => p.map(v => v * s)), 28), c, {}, B, { rough: .3, metal: .9 }); m.add(turned([[.17, .8], [.18, .82], [.1, .98], [.03, 1.08], [.03, 1.12], [0, 1.13]].map(p => p.map(v => v * s)), 28), c, {}, B, { rough: .3, metal: .9 }); m.add(new THREE.TorusGeometry(.05 * s, .008, 8, 20), c, { y: 1.17 * s }, B)
      for (let i = 0; i < 10; i++) for (const k of [-1, 1]) { const a = i / 10 * Math.PI * 2, P = t => { const b = a + k * t * 1.2; return [Math.cos(b) * (.17 + .03 * Math.sin(t * Math.PI)) * s, (.07 + t * .73) * s, Math.sin(b) * (.17 + .03 * Math.sin(t * Math.PI)) * s] }; m.add(pipe([P(0), P(.33), P(.66), P(1)], .007, 12, 5), c, {}, B, { rough: .3, metal: .9 }) }
      m.add(drum(.06 * s, .06 * s, .22 * s, 18), 0xf8ecd0, { y: .07 * s }, P); m.lit(orb(.035 * s, 2), 0xffb45a, { y: .36 * s, sy: 2.1 }, 5)
    })
  },
  cage(m) { // rungs up the wall to a hatch nobody has opened
    for (const s of [-1, 1]) chrome(m, [[1.55, 0, s * .24], [1.55, 1, s * .24], [1.55, 3, s * .24], [1.55, 4.05, s * .24]], .018, 8); for (let i = 0; i < 13; i++) m.add(rod([1.55, .3 + i * .3, -.24], [1.55, .3 + i * .3, .24], .013, 10), CHROME, {}, B, steel); m.add(bevel(.9, .03, .9, .01), WHITE, { x: 1.2, y: 4.06 }, P, gloss)
  },
  wedge(m, it) { // the white slope the upper pool runs down
    const x = it.w / 2 - .05, t = tile(0xeaf3f1, 10, 'grid', .06, .05), N = 16, f = i => { const u = i / N; return [2 - .05 - 2.1 * (u * u * (3 - 2 * u)), 2 - u * 4.1] }
    for (let i = 0; i < N; i++) { const [y0, z0] = f(i), [y1, z1] = f(i + 1); m.quad([-x, y0, z0], [x, y0, z0], [x, y1, z1], [-x, y1, z1], t); for (const s of [-1, 1]) { const q = [[s * x, -.3, z0], [s * x, -.3, z1], [s * x, y1, z1], [s * x, y0, z0]]; if (s > 0) q.reverse(); m.quad(...q, t) } }
    for (const s of [-1, 1]) for (let i = 0; i < N; i++) { const [y0, z0] = f(i), [y1, z1] = f(i + 1), a = s * x - .06, b = s * x + .06; m.quad([a, y0 + .1, z0], [b, y0 + .1, z0], [b, y1 + .1, z1], [a, y1 + .1, z1], t); m.quad([b, y0 - .1, z0], [b, y1 - .1, z1], [b, y1 + .1, z1], [b, y0 + .1, z0], t); m.quad([a, y1 - .1, z1], [a, y0 - .1, z0], [a, y0 + .1, z0], [a, y1 + .1, z1], t) }
  },
  mazewall(m, it) { const q = [-it.w / 2, it.w / 2, -it.d / 2, it.d / 2], K = ROOM_SKINS.labyrint; m.block(q, 0, .9, K.dado, 'nsew'); m.block(q, .9, 1.05, K.trim, 'nsew'); m.block(q, 1.05, 4.2, K.wall, 'nsew') },
  mazehead(m, it) { // the arch over a doorway between two cells
    const t = ROOM_SKINS.labyrint, W2 = 1.2, F = it.up ? (u, y, o) => [o, y, u] : (u, y, o) => [u, y, o], N = 14, top = u => 1.85 + Math.sqrt(Math.max(0, W2 * W2 - u * u)) * .75
    for (const o of [-.18, .18]) for (let i = 0; i < N; i++) { const a = -W2 + W2 * 2 * i / N, b = -W2 + W2 * 2 * (i + 1) / N, q = [F(a, top(a), o), F(b, top(b), o), F(b, 4.2, o), F(a, 4.2, o)]; if ((o > 0) === !!it.up) q.reverse(); m.quad(...q, t.wall) }
    for (let i = 0; i < N; i++) { const a = -W2 + W2 * 2 * i / N, b = -W2 + W2 * 2 * (i + 1) / N, q = [F(a, top(a), -.18), F(b, top(b), -.18), F(b, top(b), .18), F(a, top(a), .18)]; if (it.up) q.reverse(); m.quad(...q, t.trim) }
  },
  pilaster(m, it) { const t = tile(0x6f8ae8, 5, 'grid', .13, .22); m.block([-it.w / 2, it.w / 2, -it.d / 2, it.d / 2], 0, 4.1, t, 'nsew'); m.block([-it.w / 2 - .05, it.w / 2 + .05, -it.d / 2 - .05, it.d / 2 + .05], 0, .3, tile(0xf27db4, 5, 'grid', .14, .15), 'nsewu') },
  icelantern(m, it) { // a snow lantern: balls of ice stacked in rings that lean inwards, a candle in the middle, its light between them
    const r = rng(Math.round(it.x + it.z)), ball = (R, i) => { const g = new THREE.IcosahedronGeometry(1, 4), Q = g.attributes.position, pos = []; for (let k = 0; k < Q.count; k++) { const x = Q.getX(k), y = Q.getY(k), z = Q.getZ(k), n = R * (1 + .05 * Math.sin(x * 4 + i) * Math.cos(z * 5 + i * 2) + .025 * Math.sin(y * 13 + x * 11 + i)); pos.push(x * n, y * n * .95, z * n) } return smooth(pos) }
    for (const [k, [n, d, y, R]] of [[11, .43, .115, .128], [10, .375, .3, .122], [9, .315, .47, .114], [7, .245, .625, .108], [5, .172, .765, .1]].entries()) for (let i = 0; i < n; i++) {
      const a = (i + (k % 2) / 2) / n * Math.PI * 2, e = r.range(-.012, .012)
      m.add(ball(R * r.range(.93, 1.05), i + k * 7), [0xe4f3fa, 0xd6ebf5, 0xeef8fb][(i + k) % 3], { x: Math.cos(a) * (d + e), y: y + r.range(-.008, .008), z: Math.sin(a) * (d + e), ry: r.range(0, 6) }, P, { rough: .22 })
    }
    m.add(drum(.05, .05, .66, 18), 0xf4f1e6, { y: .02 }, P, { rough: .5 }); m.lit(turned([[.33, .03], [.29, .3], [.22, .5], [.13, .68], [.05, .72]], 26), 0xbfe6ff, {}, 1.7)
    for (let i = 0; i < 5; i++) { const a = r.range(0, 6.28), R = r.range(.04, .075); m.add(ball(R, i), 0xe4f3fa, { x: Math.cos(a) * .66, y: R * .85, z: Math.sin(a) * .66 }, P, { rough: .22 }) }
  },
}
// the lanes' ropes: discs on a wire, blue and white, red towards the walls (built from block 1's own space)
function laneRopes(m) {
  const was = m.frame; m.frame = null
  for (let k = 1; k < 8; k++) { const z = -57 + 21 / 8 * k; m.add(rod([-4, -.11, z], [46, -.11, z], .006, 5), 0xd8dcdc); for (let x = -3.4, i = 0; x < 45.5; x += .25, i++) { const end = x < 1 || x > 41; m.add(drum(.055, .055, .19, 9).translate(0, -.095, 0).rotateZ(HALF), end ? 0xe0483c : i % 12 < 6 ? 0x2a74b8 : 0xf4f4ee, { x, y: -.112, z }, P, { rough: .35 }) } }
  m.frame = was
}
// the tube of the big slide, with a window all along its top, its legs, and the arms that hold it
export function buildSlide(m) {
  const R = .72, N = 36, L = SLIDE_LINE, up = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), t = new THREE.Vector3(), s = new THREE.Vector3(), n = new THREE.Vector3(), rings = []
  for (let i = 0; i < L.length; i++) { const p = L[Math.max(0, i - 1)], q = L[Math.min(L.length - 1, i + 1)]; t.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(); s.crossVectors(t, up).normalize(); n.crossVectors(s, t); rings.push(Array.from({ length: N + 1 }, (_, k) => { const b = k / N * Math.PI * 2 + HALF, c = Math.cos(b), d = Math.sin(b); a.copy(s).multiplyScalar(c).addScaledVector(n, d); return { p: [L[i][0] + a.x * R, L[i][1] + .32 + a.y * R, L[i][2] + a.z * R], n: [a.x, a.y, a.z], q: [L[i][0] + a.x * (R - .03), L[i][1] + .32 + a.y * (R - .03), L[i][2] + a.z * (R - .03)] } })) }
  // (k = 0 and N are its top: six strips either side of it are clear, and let the light in)
  const open = i => i > L.length - 9, skin = c => ({ c, surf: P, r: .1 })
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < N; k++) {
    const A = rings[i][k], C = rings[i][k + 1], D = rings[i + 1][k + 1], E = rings[i + 1][k], top = k < 6 || k >= N - 6, c = i % 14 < 1 ? 0xf4f4ee : 0x3fa9dc
    if (top) { if (!open(i) && i % 14 >= 1) { m.pane(A.p, C.p, D.p, E.p); continue } if (open(i)) continue }
    m.quad(A.p, E.p, D.p, C.p, skin(c), { nor: [A.n, E.n, D.n, C.n] }); const I = v => v.n.map(e => -e); m.quad(A.q, C.q, D.q, E.q, skin(c), { nor: [I(A), I(C), I(D), I(E)] })
  }
  { // a rounded lip round its mouth, up on the tower
    const [x, y, z] = L[0]; m.add(ring(R - .015, .045, 56, 12).rotateX(HALF).rotateY(Math.atan2(L[1][0] - x, L[1][2] - z)), WHITE, { x, y: y + .32, z }, P, { rough: .2 })
  }
  for (let i = 14; i < L.length - 16; i += 28) { const [x, y, z] = L[i]; if (y < 1.2) continue; m.add(drum(.1, .12, y - .42 + 1.5, 24), WHITE, { x, y: -1.5, z }, P, { rough: .25 }); m.add(ring(R + .02, .035, 40, 10).rotateX(HALF).rotateY(Math.atan2(L[i + 1][0] - L[i - 1][0], L[i + 1][2] - L[i - 1][2])), WHITE, { x, y: y + .32, z }, P, { rough: .25 }) }
}
