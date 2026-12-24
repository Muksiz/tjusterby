// What stands in the simhall (issue #427): each kind of thing in the plan's list (world/bath/bathplan.js ITEMS) built in its own
// space, its front towards +z unless its function says otherwise. This file: the aula, the locker rooms, the showers and
// the saunas; poolside.js has what stands by the pools.
import * as THREE from 'three/webgpu'
import { ITEMS, ROOMS } from '../../world/bath/bathplan.js'
import { rng } from '../../world/geo.js'
import { Mesher } from './kit.js'
import { bevel, cloth, drum, orb, pillow, pipe, pot, ring, rod, slab, soft, turned } from '../home/pieces.js'
import { AERO, buildAero } from './aero.js'
import { JUNGLE, buildJungle } from './jungle.js'
import { POOLSIDE, buildSlide } from './poolside.js'

const HALF = Math.PI / 2
const OAK = 0xc4965f, OAK_DARK = 0x86603c, PINE = 0xd8a869, ASPEN = 0xe3c08d, CERAMIC = 0xf6f5f0, CHROME = 0xd6dbde, IRON = 0x2b2f32, CREAM = 0xefe7d8, TEAL = 0x1f7f86, CORAL = 0xe07a5f, SAND = 0xd9c9ae, SKY = 0xa9d3dd
const gloss = { rough: .12 }, steel = { rough: .2, metal: .85 }, mirror = { rough: .02, metal: 1, relief: 0 }
const W = 'wood', P = 'plain', B = 'brushed'

// a towel over a bar along x at the origin: front and back, how far it hangs
export function towel(m, w, front, back, color, xf = {}, surf = 'wool') {
  m.add(cloth(8, 18, (u, v) => {
    const s = v * (front + back), over = s < back ? -1 : 1, d = Math.abs(s - back), k = Math.min(1, d / .025), off = over * .02 * Math.sin(k * HALF) * (1 + .3 * Math.sin(u * 9) * d)
    return [(u - .5) * w, .012 - Math.max(0, d - .012) - (1 - Math.cos(k * HALF)) * .01, off]
  }, .006), color, xf, surf, { relief: 1.1, scale: .5 })
}
// a towel hung on a hook at (x, y, z): gathered there, its folds opening on the way down, a woven stripe near the hem
function towelOn(m, x, y, z, color, stripe, r) {
  const a = r.range(0, 6.28), len = r.range(.78, .98), wide = r.range(.3, .37), lean = r.range(-.05, .05), n = 3 + Math.floor(r() * 2)
  const f = (u, v, out = 0) => {
    const open = .05 + (wide - .05) * (1 - Math.exp(-v * 4.2)), t = (u - .5) * 2, deep = (.012 + .034 * Math.min(1, v * 2.4)) * (1 - .25 * v), w = u * n * Math.PI * 2 + a
    // (the middle hangs from the hook, the corners lower)
    return [x + t * open * .5 + Math.sin(w) * .008 + lean * v, y - v * len - Math.abs(t) * .13 * (1 - v * .55) - .012 * Math.sin(w * .5) * v, z + .012 + deep * (1 + Math.cos(w)) * .72 + out + .02 * v * (1 - t * t)]
  }
  m.add(cloth(44, 22, f), color, {}, 'wool', { scale: .45, relief: 1.2 }); m.add(cloth(44, 22, (u, v) => { const p = f(1 - u, v); p[2] -= .006; return p }), color, {}, 'wool', { scale: .45 })
  for (const [v0, v1] of [[.8, .85], [.87, .885]]) m.add(cloth(44, 2, (u, v) => f(u, v0 + (v1 - v0) * v, .0025)), stripe, {}, 'weave')
  m.add(new THREE.TorusGeometry(.014, .003, 5, 12), color, { x, y: y - .008, z }, 'weave')
}
// a white bathrobe by its loop: collar, sleeves, the belt tied round it
function robe(m, x, y, z) {
  const c = 0xf4f0e6, body = (u, v) => { const t = (u - .5) * 2, w = .08 + .19 * (1 - Math.exp(-v * 6)) + .05 * v - .035 * Math.exp(-(((v - .45) / .08) ** 2)); return [x + t * w, y - .02 - v * 1.12 - Math.abs(t) * .07 * (1 - v), z + .02 + .075 * Math.sqrt(Math.max(0, 1 - t * t * .96)) * (.6 + v * .5) + Math.cos(u * 26) * .011 * v] }
  m.add(cloth(36, 26, body), c, {}, 'wool', { scale: .45, relief: 1.2 }); m.add(cloth(4, 26, (u, v) => [x + (u - .5) * .5 * (.3 + v), y - .06 - v * 1.02, z + .004]), c, {}, 'wool')
  for (const s of [-1, 1]) {
    m.add(pipe([[x + s * .12, y - .13, z + .06], [x + s * .235, y - .3, z + .07], [x + s * .27, y - .52, z + .075], [x + s * .262, y - .7, z + .07]], .056, 18, 14), c, {}, 'wool', { scale: .45 }); m.add(new THREE.TorusGeometry(.052, .016, 8, 18).rotateX(HALF), CREAM, { x: x + s * .262, y: y - .69, z: z + .07 }, 'wool')
    m.add(pipe([[x + s * .03, y - .015, z + .06], [x + s * .085, y - .12, z + .105], [x + s * .045, y - .34, z + .128], [x + s * -.01, y - .5, z + .12]], .021, 18, 8), CREAM, {}, 'wool', { scale: .4 })
    m.add(pipe([[x, y - .52, z + .125], [x + s * .03, y - .6, z + .14], [x + s * .045, y - .86, z + .135]], .011, 12, 8), CREAM, {}, 'weave')
  }
  m.add(cloth(28, 2, (u, v) => { const p = body(u, .44 + v * .045); p[2] += .008; return p }), CREAM, {}, 'weave'); m.add(orb(.024, 2), CREAM, { x, y: y - .52, z: z + .13 }, 'weave')
}
// a swimming bag on its two cords, half full
function bag(m, x, y, z, color) {
  const g = new THREE.SphereGeometry(.17, 28, 20), Q = g.attributes.position
  for (let i = 0; i < Q.count; i++) { const h = Q.getY(i) / .17, a = Math.atan2(Q.getZ(i), Q.getX(i)), up = Math.max(0, h), k = 1 - up * up * .55 + (1 + Math.cos(a * 9)) * .05 * up; Q.setXYZ(i, Q.getX(i) * k, h > 0 ? h * .25 : h * .19, Q.getZ(i) * k * .62) }
  g.computeVertexNormals(); m.add(g, color, { x, y: y - .56, z: z + .06 }, 'weave', { scale: .6 }); m.add(new THREE.TorusGeometry(.075, .014, 8, 22).rotateX(HALF), CREAM, { x, y: y - .335, z: z + .06, sz: .62 }, 'weave')
  for (const s of [-1, 1]) m.add(pipe([[x, y, z], [x + s * .035, y - .16, z + .03], [x + s * .06, y - .34, z + .06]], .005, 10, 6), CREAM, {}, 'weave')
}
// a towel folded and rolled
const roll = (m, color, xf) => { m.add(new THREE.CylinderGeometry(.055, .055, .32, 16).rotateZ(HALF), color, xf, 'wool', { scale: .5 }); m.add(new THREE.TorusGeometry(.03, .008, 5, 14).rotateY(HALF), color, { ...xf, x: (xf.x ?? 0) + .16 }, 'wool') }
const folded = (m, n, colors, xf, w = .36, d = .26) => { for (let i = 0; i < n; i++) m.add(soft(w, .05, d, .022), colors[i % colors.length], { ...xf, y: (xf.y ?? 0) + i * .049 }, 'wool', { scale: .6 }) }

function sofa(m, it) {
  const { w, d } = it, r = rng(Math.round(it.x * 7 + it.z)), WOOL = it.w > 4 ? TEAL : 0xcf8a5b, n = Math.round(w / 1.15), c = (w - .3) / n
  m.add(bevel(w - .1, .07, d - .16, .01), OAK_DARK, { y: .12 }, W); for (const x of [-1, 1]) for (const z of [-1, 1]) m.add(drum(.022, .016, .13, 12), OAK, { x: x * (w / 2 - .22), z: z * (d / 2 - .2) }, W)
  m.add(soft(w, .24, d - .04, .05), WOOL, { y: .18 }, 'weave'); m.add(soft(w, .6, .24, .09), WOOL, { y: .24, z: -d / 2 + .14 }, 'weave')
  for (const s of [-1, 1]) m.add(soft(.17, .46, d - .06, .07), WOOL, { x: s * (w / 2 - .085), y: .2 }, 'weave')
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + .15 + c * (i + .5)
    m.add(soft(c - .012, .17, d - .32, .065), WOOL, { x, y: .4, z: .1 }, 'weave'); m.add(soft(c - .03, .42, .17, .08), WOOL, { x, y: .52, z: -d / 2 + .3, rx: -.16 }, 'weave')
    m.add(pipe([[x - c / 2 + .05, .575, .46 * (d / 1.15)], [x + c / 2 - .05, .575, .46 * (d / 1.15)]], .006, 6, 6), 0x176068, {}, 'weave')
  }
  for (const [x, col, a] of [[-w / 2 + .5, CREAM, .2], [w / 2 - .52, CORAL, -.25], [w / 2 - .95, SAND, .1]]) m.add(pillow(.46, .46, .17), col, { x, y: .66 + r.range(0, .03), z: -.05, rx: HALF - .35, rz: a }, 'weave')
}
function laid(m, k) { // what somebody has on their table
  const cup = (x, z) => { m.add(turned([[0, 0], [.07, .002], [.075, .012], [.03, .008], [0, .008]], 24), CERAMIC, { x, z }, P, gloss); m.add(turned([[.02, .008], [.028, .012], [.04, .06], [.037, .06], [.026, .016], [0, .016]], 24), CERAMIC, { x, z }, P, gloss); m.add(drum(.035, .035, .001, 18), 0x4a2c18, { x, y: .052, z }, P, { rough: .1 }); m.add(ring(.014, .004, 14, 6).rotateX(HALF), CERAMIC, { x: x + .046, y: .036, z }, P, gloss) }
  const plate = (x, z) => m.add(turned([[0, 0], [.055, 0], [.09, .014], [.088, .018], [.054, .006], [0, .006]], 28), CERAMIC, { x, z }, P, gloss)
  if (k === 0) { cup(.12, .08); plate(-.13, -.02); m.add(new THREE.TorusGeometry(.034, .02, 10, 22).rotateX(HALF), 0xb97638, { x: -.13, y: .026, z: -.02 }, 'plaster', { rough: .7 }); m.add(new THREE.TorusGeometry(.034, .0185, 8, 22).rotateX(HALF), 0xf5e6e0, { x: -.13, y: .032, z: -.02 }, P, { rough: .5 }) }
  if (k === 1) { cup(-.12, .1); cup(.13, -.08); m.add(slab(.15, .004, .21), 0xfaf8f2, { x: .02, z: .16, ry: .3 }); m.add(pot(.045, .08), TEAL, { x: 0, z: 0 }, P, { rough: .3 }) }
  if (k === 2) { plate(.02, .06); m.add(slab(.09, .03, .06), 0x7a4a2c, { x: .02, y: .007, z: .06, ry: .5 }, 'plaster'); m.add(slab(.09, .012, .06), 0xf3ead9, { x: .02, y: .037, z: .06, ry: .5 }, P); m.add(turned([[0, 0], [.03, 0], [.034, .13], [.031, .13], [.028, .01], [0, .01]], 20), 0xd7ecef, { x: -.14, z: -.08 }, P, { rough: .05 }) }
}

// a room's door numbers and names on the lockers are signs; the lockers themselves: steel in a frame, a bench of slats
function lockers(m, it) {
  const { w, d, single } = it, men = it.room[0] === 'h', wide = .4, n = Math.round(w / wide), H = 1.92, C = men ? [0x7fb0ba, 0x6ea3ae] : [0xe6b39b, 0xdca48b], deep = single ? d : d / 2, r = rng(Math.round(it.x * 13))
  for (const s of single ? [1] : [1, -1]) m.at(0, 0, 0, s > 0 ? 0 : Math.PI, () => {
    const z = single ? 0 : deep / 2, f = z + deep / 2 - .02
    m.add(bevel(w, .12, deep - .1, .006), 0x5b6265, { z: z - .03 }, P); const mine = it.mine && s > 0, own = i => mine && i === MINE
    if (mine) { // (the player's own stands apart from the row's steel: a hollow with what they came with in it)
      const a = -w / 2 + wide * MINE, b = a + wide
      for (const [p, q] of [[-w / 2, a], [b, w / 2]]) m.add(slab(q - p, H - .12, deep - .03), 0xe9ebe8, { x: (p + q) / 2, y: .12, z: z - .015 }, 'sheet')
      m.at((a + b) / 2, 0, z, 0, () => myThings(m, wide, deep, H))
    } else m.add(slab(w, H - .12, deep - .03), 0xe9ebe8, { y: .12, z: z - .015 }, 'sheet'); m.add(bevel(w + .02, .03, deep + .01, .006), OAK, { y: H, z }, W)
    for (let i = 0; i < n; i++) for (const [y0, h] of own(i) ? [] : i % 5 === 3 ? [[.14, 1.74]] : [[.14, .86], [1.02, .86]]) {
      const x = -w / 2 + wide * (i + .5), ajar = r() < .1, c = C[(i + (y0 > 1 ? 1 : 0)) % 2]
      m.at(x - wide / 2 + .012, 0, f, ajar ? -r.range(.5, 1.5) : 0, () => {
        m.add(bevel(wide - .018, h, .02, .004), c, { x: wide / 2 - .012, y: y0, z: .006 }, 'sheet', { rough: .35 })
        for (let k = 0; k < 4; k++) m.add(slab(.12, .006, .003), 0x3a4246, { x: wide / 2 - .012, y: y0 + h - .07 - k * .016, z: .0165 })
        m.add(drum(.017, .017, .012, 16).rotateX(HALF), CHROME, { x: wide - .06, y: y0 + h * .52, z: .016 }, B, steel); m.add(bevel(.006, .024, .006, .001), IRON, { x: wide - .06, y: y0 + h * .52 - .012, z: .029 })
        if (r() < .35) { m.add(new THREE.TorusGeometry(.02, .004, 6, 16), [CORAL, TEAL, 0xf2c14e][i % 3], { x: wide - .06, y: y0 + h * .52 - .03, z: .03 }, 'weave'); m.add(slab(.02, .03, .003), 0xf2f2ee, { x: wide - .06, y: y0 + h * .52 - .075, z: .03 }) }
      })
      if (ajar) m.add(slab(wide - .03, h - .02, .004), 0x3c4447, { x, y: y0 + .01, z: f - .004 }, P)
    }
  })
}
const MINE = 9
// in the player's own locker: a coat on its hook, a bag, shoes, a folded towel and a cap on the shelf
function myThings(m, wide, deep, H) {
  const back = -deep / 2 + .02
  m.add(slab(wide, H - .12, .01), 0xdfe2df, { y: .12, z: back }, 'sheet'); m.add(slab(wide - .01, .012, deep - .05), 0xdfe2df, { y: .13 }, 'sheet'); m.add(slab(wide - .01, .014, deep - .06), 0xdfe2df, { y: 1.55 }, 'sheet'); m.add(slab(wide, .02, deep - .03), 0xdfe2df, { y: H - .03 }, 'sheet')
  m.add(rod([-wide / 2, 1.49, 0], [wide / 2, 1.49, 0], .008, 10), CHROME, {}, B, steel)
  m.add(soft(.3, .82, .13, .06), 0x2f5d57, { y: .6, z: -.03 }, 'wool'); for (const e of [-1, 1]) m.add(soft(.08, .62, .1, .04), 0x2a544f, { x: e * .145, y: .72, z: -.02, rz: e * .06 }, 'wool')
  for (let i = 0; i < 5; i++) m.add(drum(.011, .011, .006, 14).rotateX(HALF), 0x8a5a32, { y: .72 + i * .13, z: .042 })
  m.add(soft(.32, .24, .24, .08), CORAL, { y: .16, z: -.05 }, 'weave'); m.add(pipe([[-.09, .39, -.05], [-.07, .48, -.02], [.07, .48, -.02], [.09, .39, -.05]], .011, 20, 8), 0x8a5a32, {}, 'weave')
  for (const e of [-1, 1]) { m.add(soft(.085, .055, .2, .026), 0xf2efe6, { x: e * .06, y: .143, z: .13 }, 'weave'); m.add(slab(.088, .018, .205), 0xd9d5c8, { x: e * .06, y: .142, z: .13 }) }
  for (let i = 0; i < 3; i++) m.add(soft(.27, .045, .3, .02), [0xf4f1e8, TEAL, 0xf4f1e8][i], { y: 1.565 + i * .046, z: -.03 }, 'weave')
  m.add(turned([[0, .09], [.05, .085], [.085, .05], [.095, 0], [.09, 0], [0, .08]], 24), 0xf2c14e, { y: 1.705, z: -.02 }, P, gloss)
}
// its door, hung on its own (model.js): built shut, as in the row
export function myDoor(id) {
  const it = ITEMS.find(i => i.room === id && i.mine), wide = .4, m = new Mesher(id), men = id[0] === 'h', hinge = new THREE.Vector3(-it.w / 2 + wide * MINE + .012, 0, it.d / 2 - .02)
  m.at(it.x, ROOMS[id].y, it.z, it.ry, () => m.at(hinge.x, 0, hinge.z, 0, () => {
    const h = 1.74, y0 = .14
    m.add(bevel(wide - .018, h, .02, .004), men ? 0x2f7f92 : 0xc96f4f, { x: wide / 2 - .012, y: y0, z: .006 }, 'sheet', { rough: .3 })
    for (let k = 0; k < 4; k++) m.add(slab(.12, .006, .003), 0x3a4246, { x: wide / 2 - .012, y: y0 + h - .07 - k * .016, z: .0165 })
    m.add(bevel(.2, .3, .004, .001), 0xe7eef0, { x: wide / 2 - .012, y: 1.3, z: -.006 }, P, mirror)
    m.add(drum(.017, .017, .012, 16).rotateX(HALF), CHROME, { x: wide - .06, y: y0 + h * .52, z: .016 }, B, steel); m.add(new THREE.TorusGeometry(.02, .004, 6, 16), 0xf2c14e, { x: wide - .06, y: y0 + h * .52 - .03, z: .03 }, 'weave')
  }))
  return { geos: m.finish(), hinge: hinge.applyAxisAngle(new THREE.Vector3(0, 1, 0), it.ry).add(new THREE.Vector3(it.x, ROOMS[id].y, it.z)) }
}
function basinTop(m, w, n, { mirrors = true, wall = -.31 } = {}) { // a counter with bowls and taps, a lit mirror over it
  m.add(bevel(w, .05, .56, .008), 0xf1ede3, { y: .82 }, 'slate', { rough: .2 }); m.add(bevel(w, .1, .5, .006), OAK, { y: .72, z: -.02 }, W, { grain: 'x' })
  for (const x of [-w / 2 + .3, w / 2 - .3]) m.add(bevel(.06, .72, .4, .006), OAK_DARK, { x, z: -.04 }, W)
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + w / n * (i + .5)
    m.add(turned([[0, .01], [.1, .012], [.16, .06], [.185, .12], [.2, .125], [.195, .1], [.17, .03], [.12, 0], [0, 0]], 40), CERAMIC, { x, y: .87, z: .02 }, P, gloss); m.add(drum(.02, .02, .004, 18), CHROME, { x, y: .882, z: .02 }, B, steel)
    m.add(pipe([[x, .87, -.2], [x, 1.1, -.2], [x, 1.14, -.16], [x, 1.14, -.06], [x, 1.11, -.03]], .012, 22, 12), CHROME, {}, B, steel); m.add(rod([x + .012, .95, -.2], [x + .07, .97, -.2], .006, 8), CHROME, {}, B, steel)
    m.add(turned([[0, 0], [.028, 0], [.03, .11], [.012, .125], [.012, .15]], 18), i % 2 ? TEAL : 0x8a5a32, { x: x + .27, y: .87, z: -.14 }, P, gloss); m.add(rod([x + .27, 1.02, -.14], [x + .27, 1.03, -.09], .005, 6), CHROME)
  }
  if (mirrors) { m.add(bevel(w - .1, 1, .02, .004), 0xe7eef0, { y: 1.12, z: wall + .012 }, P, mirror); m.add(bevel(w - .04, 1.06, .012, .004), OAK, { y: 1.09, z: wall + .004 }, W) }
}

const KINDS = {
  // ---------- the aula ----------
  desk(m, it) {
    const { w, d } = it
    // (a long wave of oak laths, a stone top, a lower stretch for whoever sits)
    for (let i = 0; i < w / .06; i++) { const x = -w / 2 + .03 + i * .06, b = Math.sin(i * .11) * .05; m.add(bevel(.044, .98, .045, .006), i % 7 === 3 ? 0xb5834c : OAK, { x, y: .06, z: -d / 2 + .06 - b }, W) }
    m.add(slab(w - .06, 1, .02), 0x3b2c1e, { y: .04, z: -d / 2 + .16 }); m.add(slab(w - .02, .06, d - .2), IRON, { z: .04 })
    m.add(soft(w * .7, .05, .5, .015), 0xf1ede3, { x: -w * .15, y: 1.06, z: -d / 2 + .22 }, 'slate', { rough: .18 }); m.add(soft(w * .28, .05, .62, .015), 0xf1ede3, { x: w * .355, y: .76, z: -d / 2 + .3 }, 'slate', { rough: .18 }); m.add(soft(w - .04, .04, .6, .012), OAK, { y: .72, z: d / 2 - .32 }, W, { grain: 'x' })
    for (const s of [-1, 1]) m.add(bevel(.06, 1.06, d - .04, .01), OAK, { x: s * (w / 2 - .03) }, W)
    for (const x of [-2.4, .6]) { m.add(bevel(.52, .33, .025, .006), IRON, { x, y: .92, z: .12, rx: -.12 }, P, { rough: .3 }); m.add(slab(.48, .29, .004), 0x9fd4dc, { x, y: .94, z: .136, rx: -.12 }, P, { rough: .1 }); m.add(rod([x, .76, .1], [x, .98, .1], .02, 10), IRON); m.add(bevel(.24, .012, .18, .004), IRON, { x, y: .76, z: .1 }); m.add(bevel(.42, .018, .14, .004), 0xe9e9e4, { x, y: .76, z: .36 }) }
    m.add(turned([[0, 0], [.045, 0], [.046, .006], [.04, .012], [.036, .03], [.018, .048], [0, .05]], 24), 0xd9b25c, { x: 1.4, y: 1.11, z: -.28 }, B, { rough: .15, metal: 1 }); m.add(orb(.007, 1), IRON, { x: 1.4, y: 1.163, z: -.28 })
    // bands to lend, folded maps, a jar of plasters, a sign that they'll be back in a moment (signs.js)
    for (let i = 0; i < 7; i++) m.add(new THREE.TorusGeometry(.03, .005, 6, 18).rotateX(HALF), [CORAL, TEAL, 0xf2c14e][i % 3], { x: -1 + (i % 4) * .05, y: 1.118 + Math.floor(i / 3) * .009, z: -.3 + (i % 3) * .03 }, P)
    for (let i = 0; i < 6; i++) m.add(slab(.1, .002, .21), [0xf7f3e8, 0xdff0ee][i % 2], { x: 2.35, y: 1.11 + i * .002, z: -.32, ry: i * .06 })
    m.add(turned([[0, 0], [.05, 0], [.055, .1], [.045, .12], [.045, .13], [0, .13]], 24), 0xd7ecef, { x: -3.6, y: 1.11, z: -.3 }, P, { rough: .05 })
    for (const x of [-1.9, 1.1]) { m.add(drum(.2, .2, .05, 24), TEAL, { x, y: .52, z: .95 }, 'weave'); m.add(drum(.025, .025, .5, 10), CHROME, { x, z: .95 }, B); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; m.add(rod([x, .1, .95], [x + Math.cos(a) * .26, .05, .95 + Math.sin(a) * .26], .014, 6), CHROME, {}, B); m.add(orb(.025, 1), IRON, { x: x + Math.cos(a) * .26, y: .026, z: .95 + Math.sin(a) * .26 }) } m.add(soft(.36, .3, .05, .02), TEAL, { x, y: .72, z: 1.16 }, 'weave') }
  },
  deskback(m, it) {
    const { w, d } = it, r = rng(5)
    m.add(bevel(w, 2.5, .06, .006), 0xe9dcc6, { z: d / 2 - .03 }, 'plaster'); for (let i = 0; i <= 6; i++) m.add(bevel(.035, 2.46, d - .06, .005), OAK, { x: -w / 2 + w * i / 6, z: -.03 }, W)
    for (const y of [0, .62, 1.18, 1.74, 2.42]) m.add(bevel(w, .035, d - .06, .005), OAK, { y, z: -.03 }, W, { grain: 'x' })
    // its back, towards the windows: a panel of slats, and a board of cork where everybody pins what they have lost
    const k = d / 2
    m.add(bevel(w, .1, .03, .006), OAK_DARK, { z: k + .012 }, W, { grain: 'x' }); m.add(bevel(w, .05, .05, .008), OAK, { y: 1.02, z: k + .02 }, W, { grain: 'x' }); m.add(bevel(w, .04, .07, .008), OAK, { y: 2.46, z: k + .01 }, W, { grain: 'x' })
    for (let i = 0; i < w / .09; i++) m.add(bevel(.062, .9, .022, .005), i % 7 === 3 ? 0xb98a55 : OAK, { x: -w / 2 + .045 + i * .09, y: .11, z: k + .012 }, W)
    for (const [x, W2] of [[-2.7, 2.6], [2.4, 3]]) {
      m.add(bevel(W2, 1.12, .02, .004), 0xb98d5f, { x, y: 1.2, z: k + .01 }, 'soil', { relief: .5, scale: .5, rough: .95 })
      for (const s of [-1, 1]) { m.add(bevel(.05, 1.2, .035, .006), OAK_DARK, { x: x + s * W2 / 2, y: 1.16, z: k + .016 }, W); m.add(bevel(W2 + .1, .05, .035, .006), OAK_DARK, { x, y: s > 0 ? 2.31 : 1.16, z: k + .016 }, W, { grain: 'x' }) }
      for (let i = 0; i < W2 * 5; i++) {
        const a = r.range(.15, .3), b = r.range(.18, .32), px = x - W2 / 2 + .25 + (i + .5) / (W2 * 5) * (W2 - .5) + r.range(-.05, .05), py = 1.32 + (i % 3) * .3 + r.range(-.03, .03), c = [0xfbf7ec, 0xf6e2a4, 0xd4ecea, 0xf3cfc0, 0xfbf7ec][i % 5], turn = r.range(-.07, .07)
        m.add(slab(a, b, .002), c, { x: px, y: py, z: k + .022 + (i % 4) * .0015, rz: turn }, P, { rough: .85 })
        for (let q = 0; q < 4; q++) m.add(slab(a * (q === 3 ? .4 : .74), .007, .001), q ? 0x8a9498 : TEAL, { x: px - (q === 3 ? a * .17 : 0), y: py + b * (.74 - q * .16), z: k + .0245 + (i % 4) * .0015, rz: turn }, P, { rough: .9 })
        m.add(orb(.011, 1), [CORAL, TEAL, 0xf2c14e][i % 3], { x: px, y: py + b * .93, z: k + .032 }, P, gloss)
      }
    }
    // the hall's name over it, on a board that stands on the shelves
    m.add(bevel(6.52, 1.06, .07, .01), TEAL, { y: 2.57, z: .012 }, P, { rough: .4 })
    // towels to hire, goggles, floats, files
    for (let i = 0; i < 6; i++) for (const y of [.655, 1.215, 1.775]) {
      const x = -w / 2 + w * (i + .5) / 6, k = r()
      if (k < .4) for (const o of [-.36, 0, .36]) folded(m, 4 + Math.floor(r() * 4), [CREAM, 0xffffff, SKY], { x: x + o, y, z: -.05 }, .32, .3)
      else if (k < .6) for (let j = 0; j < 9; j++) m.add(bevel(.07, .3, .24, .004), [TEAL, 0xb9c9c6, CORAL, CREAM][Math.floor(r() * 4)], { x: x - .4 + j * .08, y, z: -.04 }, P)
      else if (k < .8) for (let j = 0; j < 6; j++) m.add(soft(.05, .3, .28, .02), [0xf2c14e, SKY, CORAL][j % 3], { x: x - .3 + j * .09, y, z: -.04, rz: .08 }, P, { rough: .7 })
      else for (let j = 0; j < 3; j++) m.add(turned([[0, 0], [.13, 0], [.15, .22], [.14, .22], [.12, .02], [0, .02]], 24), 0xc59f68, { x: x - .35 + j * .35, y, z: -.04 }, 'wicker')
    }
  },
  totem(m, it) { // what the price list hangs on
    m.add(bevel(it.w, 2.3, .07, .008), OAK, { y: .05, z: 0 }, W); m.add(bevel(it.w + .12, .05, .42, .01), IRON, {}, P, { rough: .4 }); m.add(bevel(it.w + .02, .04, .09, .006), OAK_DARK, { y: 2.35 }, W, { grain: 'x' })
    m.add(bevel(.9, .22, .02, .004), OAK_DARK, { y: .5, z: .1, rx: -.2 }, W, { grain: 'x' }); m.add(bevel(.9, .015, .09, .004), OAK_DARK, { y: .5, z: .06 }, W, { grain: 'x' }); for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) m.add(slab(.15, .21, .002), [0xf7f3e8, 0xdff0ee, 0xf6d9c4, 0xf4e6ae][i], { x: -.33 + i * .22, y: .52, z: .055 + k * .005, rx: -.12 }, P, { rough: .5 })
  },
  gates(m) { // the way to the locker rooms: three readers and their glass leaves, standing open
    for (const z of [1.4, 2.7, 4]) { m.add(soft(1.1, .98, .16, .05), 0xe9ecea, { y: 0, z }, 'sheet', { rough: .28 }); m.add(bevel(1.06, .02, .14, .004), IRON, { y: .98, z }, P, { rough: .2 }); m.lit(slab(.16, .004, .08), 0x7df0b4, { x: -.3, y: 1.001, z }, 1.6); m.add(slab(1.0, .5, .008), 0xcfe8e6, { y: .3, z: z + .085 }, P, { rough: .08 }) }
  },
  sofa,
  lowtable(m, it) { m.add(soft(it.w, .035, it.d, .012), OAK, { y: .36 }, W, { grain: 'x' }); for (const x of [-1, 1]) for (const z of [-1, 1]) m.add(rod([x * (it.w / 2 - .1), 0, z * (it.d / 2 - .1)], [x * (it.w / 2 - .16), .36, z * (it.d / 2 - .16)], .016, 10, .022), OAK_DARK, {}, W); for (let i = 0; i < 3; i++) m.add(slab(.21, .006, .28), [0xe9f3f2, 0xf3dcc8, 0xd7e3c8][i], { x: -.3 + i * .02, y: .395 + i * .006, z: .05, ry: .3 - i * .35 }, P, { rough: .3 }); m.at(.35, .395, 0, .4, () => laid(m, 0)) },
  rug(m) { m.add(soft(3.6, .014, 2.6, .006), 0xe7d9c0, {}, 'wool', { scale: 1.6 }); for (let i = 0; i < 5; i++) m.add(soft(3.3, .003, .1, .001), [TEAL, CORAL, 0xd9b36a][i % 3], { y: .0135, z: -1 + i * .5 }, 'wool') },
  counter(m, it) {
    const { w, d } = it
    m.add(bevel(w, .9, d - .16, .01), 0x3f6f70, { y: .06 }, 'rough', { grain: 'y', rough: .5 }); m.add(slab(w, .06, d - .24), IRON); m.add(soft(w + .06, .05, d, .015), 0xf1ede3, { y: .96 }, 'slate', { rough: .16 })
    for (let i = 0; i < w / .2; i++) m.add(bevel(.17, .74, .02, .005), i % 2 ? 0x4b8082 : 0x457879, { x: -w / 2 + .1 + i * .2, y: .14, z: -d / 2 + .08 }, P, { rough: .16 })
    m.add(rod([-w / 2, .18, -d / 2 - .06], [w / 2, .18, -d / 2 - .06], .02, 10), 0xd9b25c, {}, B, { rough: .2, metal: .95 })
    // the machine, the till, cakes under glass, cups, a jar of straws
    m.at(3.6, 1.01, .1, Math.PI, () => { m.add(soft(.95, .4, .52, .05), CORAL, { y: .06 }, P, { rough: .15 }); m.add(bevel(.97, .06, .54, .01), CHROME, { y: 0 }, B, steel); m.add(bevel(.9, .02, .5, .006), CHROME, { y: .46 }, B, steel); for (const x of [-.25, .25]) { m.add(drum(.045, .045, .07, 20), CHROME, { x, y: .2, z: .24 }, B, steel); m.add(rod([x, .23, .28], [x, .21, .42], .014, 10), IRON); } for (const x of [-.44, .44]) m.add(pipe([[x, .34, .24], [x, .3, .32], [x, .16, .34]], .008, 12, 8), CHROME, {}, B, steel); for (let i = 0; i < 12; i++) m.add(turned([[.02, 0], [.036, .055], [.033, .055], [.016, .004]], 16), CERAMIC, { x: -.36 + (i % 6) * .14, y: .48, z: -.1 + Math.floor(i / 6) * .14 }, P, gloss) })
    m.at(1.9, 1.01, 0, Math.PI, () => { m.add(bevel(.34, .06, .3, .01), IRON, {}, P, { rough: .3 }); m.add(bevel(.32, .24, .02, .005), IRON, { y: .07, rx: -.5 }, P, { rough: .3 }); m.add(slab(.29, .21, .003), 0xcfeae6, { y: .085, z: .011, rx: -.5 }, P, { rough: .1 }) })
    for (const [x, k] of [[-.2, 0], [-.9, 1], [-1.6, 2]]) { m.add(turned([[0, 0], [.09, 0], [.02, .02], [.018, .1], [.03, .12], [.17, .13], [.17, .14], [0, .14]], 32), CERAMIC, { x, y: 1.01, z: .05 }, P, gloss); if (k) { m.add(drum(.13, .13, .07, 32), [0, 0x8a5130, 0xf2e3c4][k], { x, y: 1.15, z: .05 }, 'plaster'); m.add(drum(.132, .132, .02, 32), [0, 0xf6efe0, 0xd96f79][k], { x, y: 1.215, z: .05 }, P, { rough: .3 }); for (let i = 0; i < 8; i++) m.add(orb(.014, 2), [0, 0x5a3018, 0xc83a4a][k], { x: x + Math.cos(i * .785) * .1, y: 1.243, z: .05 + Math.sin(i * .785) * .1 }, P, { rough: .3 }) } else for (let i = 0; i < 9; i++) m.add(new THREE.TorusGeometry(.036, .021, 9, 20).rotateX(HALF), [0xb97638, 0xc58344][i % 2], { x: x + Math.cos(i * 1.05) * (i > 5 ? .04 : .1), y: 1.17 + (i > 5 ? .036 : 0), z: .05 + Math.sin(i * 1.05) * (i > 5 ? .04 : .1) }, 'plaster', { rough: .75 }) }
  },
  counterback(m, it) {
    const { w, d } = it, r = rng(9)
    m.add(bevel(w, .9, d, .01), OAK, {}, W, { grain: 'x' }); m.add(soft(w + .04, .04, d + .03, .012), 0xf1ede3, { y: .9 }, 'slate', { rough: .16 }); for (let i = 0; i < 9; i++) { m.add(bevel(w / 9 - .02, .72, .02, .005), 0xcfa06a, { x: -w / 2 + w / 9 * (i + .5), y: .1, z: -d / 2 - .012 }, W); m.add(bevel(.2, .014, .02, .004), 0xd9b25c, { x: -w / 2 + w / 9 * (i + .5), y: .74, z: -d / 2 - .03 }, B, { rough: .2, metal: .95 }) }
    for (const y of [1.55, 2.02]) { m.add(bevel(w - 3, .04, .3, .006), OAK, { x: 1.4, y, z: d / 2 - .16 }, W, { grain: 'x' }); for (let i = 0; i < 26; i++) { const x = -w / 2 + 3.1 + i * .29, k = r(); if (k < .5) m.add(turned([[0, 0], [.03, 0], [.045, .08], [.041, .08], [.027, .008], [0, .008]], 20), [CERAMIC, SKY, 0xf3dcc8][i % 3], { x, y: y + .04, z: d / 2 - .16 }, P, gloss); else if (k < .85) m.add(turned([[0, 0], [.034, 0], [.036, .15], [.014, .2], [.014, .26], [0, .26]], 20), [0x6d9a5b, 0xc9803f, 0xb6d8d8][i % 3], { x, y: y + .04, z: d / 2 - .16 }, P, { rough: .06 }) } }
    m.at(-4.4, .94, 0, Math.PI, () => { m.add(soft(.6, .46, .5, .03), CHROME, {}, B, steel); m.add(slab(.42, .28, .006), 0x1c2426, { y: .1, z: .25 }, P, { rough: .06 }); m.add(rod([-.2, .42, .27], [.2, .42, .27], .01, 10), CHROME, {}, B, steel) })
  },
  glasscase(m, it) {
    const { w, d } = it
    m.add(bevel(w, .34, d, .01), OAK, {}, W, { grain: 'x' }); for (const y of [.36, .74, 1.1]) m.add(slab(w - .04, .015, d - .06), 0xd7ecea, { y }, P, { rough: .05 }); m.add(bevel(w, .04, d, .01), OAK, { y: 1.44 }, W, { grain: 'x' })
    for (const x of [-1, 1]) for (const z of [-1, 1]) m.add(bevel(.03, 1.1, .03, .004), 0xd9b25c, { x: x * (w / 2 - .015), y: .34, z: z * (d / 2 - .015) }, B, { rough: .2, metal: .95 })
    m.pane([w / 2, .36, -d / 2], [-w / 2, .36, -d / 2], [-w / 2, 1.44, -d / 2], [w / 2, 1.44, -d / 2]); m.lit(slab(w - .1, .01, .03), 0xffe2b8, { y: 1.42, z: -d / 2 + .08 }, 3)
    for (const [i, y] of [.375, .755, 1.115].entries()) for (let k = 0; k < 7; k++) { const x = -w / 2 + .22 + k * .33, z = -.04; m.add(turned([[0, 0], [.06, 0], [.1, .012], [.098, .016], [.06, .006], [0, .006]], 24), CERAMIC, { x, y, z }, P, gloss); if ((k + i) % 3 === 0) m.add(new THREE.TorusGeometry(.036, .021, 9, 20).rotateX(HALF), 0xb97638, { x, y: y + .026, z }, 'plaster'); else if ((k + i) % 3 === 1) { m.add(pillow(.17, .1, .05, 8), 0xd29a55, { x, y: y + .008, z, ry: .4 }, 'plaster'); m.add(slab(.12, .008, .07), 0x86b05a, { x, y: y + .032, z, ry: .4 }, P) } else { m.add(drum(.05, .042, .05, 20), 0xc98d4a, { x, y: y + .006, z }, 'plaster'); m.add(orb(.045, 2), 0xf4e6df, { x, y: y + .06, z, sy: .5 }, P, { rough: .4 }) } }
  },
  table(m, it) { m.add(turned([[0, .74], [.4, .74], [.42, .75], [.42, .765], [.4, .775], [0, .775]], 48), OAK, {}, W); m.add(drum(.035, .035, .72, 18), IRON, { y: .02 }, P, { rough: .35 }); m.add(turned([[0, 0], [.26, 0], [.26, .012], [.05, .03], [.04, .05]], 36), IRON, {}, P, { rough: .35 }); m.at(0, .775, 0, it.x, () => laid(m, it.laid ?? 1)) },
  chair(m, it) { // bent wood: four legs, a seat, a hooped back
    const c = [OAK, OAK, TEAL, CORAL][Math.abs(Math.round(it.x * 3 + it.z * 5)) % 4], s = c === OAK ? W : P
    m.add(turned([[0, .44], [.19, .44], [.2, .452], [.19, .466], [0, .46]], 32), c, {}, s, { rough: .4 }); for (const x of [-1, 1]) for (const z of [-1, 1]) m.add(rod([x * .2, 0, z * .19], [x * .13, .44, z * .13], .011, 10, .016), c, {}, s, { rough: .4 })
    m.add(ring(.165, .008, 28, 8), c, { y: .22 }, s, { rough: .4 }); m.add(pipe([[-.165, .45, -.1], [-.185, .7, -.17], [-.12, .86, -.22], [0, .89, -.23], [.12, .86, -.22], [.185, .7, -.17], [.165, .45, -.1]], .013, 36, 10), c, {}, s, { rough: .4 }); m.add(cloth(8, 4, (u, v) => { const x = (u - .5) * .32; return [x, .7 + v * .12, -.185 - v * .025 - .03 * (1 - (u * 2 - 1) ** 2)] }, .008), c, {}, s, { rough: .4 })
  },
  board(m, it) { for (const s of [-1, 1]) m.add(bevel(.08, 2.35, .08, .01), OAK, { x: s * (it.w / 2 - .02) }, W); m.add(bevel(it.w, 1.6, .06, .01), OAK, { y: .65 }, W, { grain: 'x' }); for (const s of [-1, 1]) m.add(bevel(.14, .05, .5, .01), OAK_DARK, { x: s * (it.w / 2 - .02) }, W) },
  shop(m, it) { // swim caps, goggles, trunks for whoever forgot theirs
    const { w, d } = it, r = rng(21)
    m.add(bevel(w, 2.1, .04, .006), 0xe9dcc6, { z: -d / 2 + .02 }, W, { grain: 'x' }); for (const s of [-1, 1]) m.add(bevel(.05, 2.16, d, .01), OAK, { x: s * (w / 2 - .025) }, W); for (const y of [.12, .66, 1.12]) m.add(bevel(w - .1, .035, d - .08, .006), OAK, { y }, W, { grain: 'x' })
    m.add(rod([-w / 2 + .05, 1.82, .1], [w / 2 - .05, 1.82, .1], .014, 10), CHROME, {}, B, steel)
    for (let i = 0; i < 17; i++) { const x = -w / 2 + .2 + i * .185, c = [TEAL, CORAL, 0xf2c14e, 0x31507a, 0xe9a6b8][i % 5]; m.add(pipe([[x, 1.86, .1], [x, 1.8, .1], [x, 1.78, .1]], .003, 6, 5), CHROME); m.add(cloth(6, 6, (u, v) => { const wd = .15 + v * .03; return [x + Math.sin(u * 7) * .008, 1.77 - v * .36, .1 + (u - .5) * wd * 2] }, .006), c, {}, 'weave') }
    for (let i = 0; i < 11; i++) { m.add(orb(.085, 3), [CORAL, 0xffffff, TEAL, 0xf2c14e][i % 4], { x: -w / 2 + .28 + i * .285, y: 1.155, z: 0, sy: .85 }, P, { rough: .35 }); folded(m, 2 + Math.floor(r() * 5), [CREAM, SKY, 0xf0b9a2], { x: -w / 2 + .3 + i * .285, y: .695, z: 0 }, .25, .3); m.add(turned([[0, 0], [.1, 0], [.11, .2], [.1, .2], [0, .02]], 20), [0xc59f68, TEAL][i % 2], { x: -w / 2 + .28 + i * .285, y: .155, z: 0 }, i % 2 ? P : 'wicker') }
  },
  trophies(m, it) {
    const { w, d } = it, GOLD = 0xe0b24e
    m.add(bevel(w, .4, d, .01), OAK_DARK, {}, W, { grain: 'x' }); m.add(bevel(w, 1.9, .03, .006), 0x27484c, { y: .4, z: -d / 2 + .015 }, P); for (const y of [.4, .98, 1.56, 2.28]) m.add(bevel(w, .025, d, .004), y > 2 ? OAK_DARK : 0xd7ecea, { y }, y > 2 ? W : P, { rough: .1 }); for (const s of [-1, 1]) m.add(bevel(.04, 1.9, d, .006), OAK_DARK, { x: s * (w / 2 - .02), y: .4 }, W)
    m.pane([-w / 2, .42, d / 2], [w / 2, .42, d / 2], [w / 2, 2.28, d / 2], [-w / 2, 2.28, d / 2]); m.lit(slab(w - .1, .01, .03), 0xffe6c2, { y: 2.26, z: d / 2 - .06 }, 3)
    const cup = (x, y, s, c) => { m.add(turned([[0, 0], [.07, 0], [.07, .05], [.03, .06], [.016, .1], [.02, .14], [.07, .18], [.095, .27], [.09, .36], [.083, .36], [.085, .27], [.05, .19], [0, .17]], 30), c, { x, y, sx: s, sy: s, sz: s }, B, { rough: .16, metal: 1 }); for (const e of [-1, 1]) m.add(new THREE.TorusGeometry(.055 * s, .007 * s, 8, 20), c, { x: x + e * .1 * s, y: y + .27 * s, sy: 1.2 }, B, { rough: .16, metal: 1 }) }
    for (let i = 0; i < 8; i++) { cup(-w / 2 + .4 + i * .52, .425, 1.15 - (i % 3) * .18, [GOLD, 0xd5dade, 0xc98a55][i % 3]); cup(-w / 2 + .6 + i * .5, 1.005, .85 + (i % 2) * .25, [0xd5dade, GOLD][i % 2]) } for (let i = 0; i < 9; i++) { const x = -w / 2 + .45 + i * .43; m.add(drum(.05, .05, .006, 24).rotateX(HALF), [GOLD, 0xd5dade, 0xc98a55][i % 3], { x, y: 1.86, z: -d / 2 + .04 }, B, { rough: .2, metal: 1 }); for (const s of [-1, 1]) m.add(slab(.018, .2, .002), [0x2a5fa0, 0xffffff][s > 0 ? 1 : 0], { x: x + s * .022, y: 1.89, z: -d / 2 + .035, rz: -s * .18 }, 'weave') }
  },
  pot() {}, bed() {}, // (tropic.js)
  viewbench(m, it) { m.add(soft(it.w, .1, it.d, .04), TEAL, { y: .4 }, 'weave'); m.add(bevel(it.w - .04, .05, it.d - .06, .008), OAK, { y: .35 }, W, { grain: 'x' }); for (const s of [-1, 1]) m.add(bevel(.05, .35, it.d - .1, .008), OAK, { x: s * (it.w / 2 - .3) }, W) },
  bin(m) { m.add(turned([[0, 0], [.17, 0], [.19, .56], [.19, .62], [.175, .64], [.12, .645], [.115, .62], [.17, .58]], 36), 0xe4e7e4, {}, 'sheet', { rough: .3 }); m.add(ring(.188, .008, 36, 8), OAK, { y: .56 }, W); m.add(drum(.115, .115, .002, 24), 0x1f2426, { y: .6 }) },
  // ---------- the corridor and the locker rooms ----------
  bench(m, it) { // laths on a steel frame
    const { w, d } = it, n = Math.round(d / .1)
    for (let i = 0; i < n; i++) m.add(soft(w, .032, d / n - .018, .01), PINE, { y: .43, z: -d / 2 + d / n * (i + .5) }, W, { grain: 'x' }); for (const s of [-1, 1]) { const x = s * (w / 2 - .28); m.add(pipe([[x, .012, -d / 2 + .03], [x, .4, -d / 2 + .05], [x, .42, -d / 2 + .08], [x, .42, d / 2 - .08], [x, .4, d / 2 - .05], [x, .012, d / 2 - .03]], .016, 30, 10), CHROME, {}, B, steel); m.add(rod([x, .012, -d / 2 + .03], [x, .012, d / 2 - .03], .016, 10), CHROME, {}, B, steel) }
    if (/Omk/.test(it.room) && Math.abs(it.z - 15) < .1) { folded(m, 2, [CREAM, SKY], { x: .7, y: .462 }); m.add(soft(.36, .2, .22, .08), [TEAL, CORAL, 0x4a5b73][Math.abs(Math.round(it.x)) % 3], { x: -.6, y: .462, ry: .2 }, 'weave'); m.add(pipe([[-.72, .64, 0], [-.68, .76, 0], [-.52, .76, 0], [-.48, .64, 0]], .009, 14, 8), IRON, {}, 'weave') }
  },
  hooks(m, it) { // what hangs in the corridor: towels by a corner or a loop, a bathrobe now and then, a swimming bag
    m.add(bevel(it.w, .12, .025, .006), OAK, { y: 1.7 }, W, { grain: 'x' }); m.add(bevel(it.w, .02, .2, .005), OAK, { y: 1.98, z: .09 }, W, { grain: 'x' }); for (let x = -it.w / 2 + .3; x < it.w / 2; x += 1.08) m.add(bevel(.025, .2, .16, .005), OAK_DARK, { x, y: 1.79, z: .08 }, W)
    const r = rng(33), C = [0x4a5b73, CORAL, 0x6b7d5c, CREAM, SKY, 0xe8c268]
    for (let i = 0; i < it.w / .3; i++) {
      const x = -it.w / 2 + .15 + i * .3; m.add(pipe([[x, 1.77, .02], [x, 1.76, .07], [x, 1.8, .085]], .007, 10, 8), CHROME, {}, B, steel)
      if (i % 5 === 1 || i % 5 === 3) towelOn(m, x, 1.79, .078, C[(i * 5 + 1) % 6], C[(i + 3) % 6], r)
      else if (i === 7) robe(m, x, 1.79, .085)
      else if (i === 10 || i === 15) bag(m, x, 1.785, .085, i === 10 ? TEAL : 0x35506b)
      else if (i % 5 === 0 && i) { m.add(new THREE.TorusGeometry(.045, .004, 6, 18), IRON, { x, y: 1.745, z: .085, sy: 1.4 }, P); for (const s of [-1, 1]) m.add(new THREE.SphereGeometry(.026, 14, 10), 0x4fb3c4, { x: x + s * .034, y: 1.68, z: .095, sz: .5, sy: .75 }, P, { rough: .06 }) }
    }
    // shoes on the shelf nobody is meant to use for shoes; caps
    for (let i = 0; i < 7; i++) if (i % 3) m.add(new THREE.SphereGeometry(.1, 18, 9, 0, Math.PI * 2, 0, HALF), C[i % 6], { x: -it.w / 2 + .6 + i * .78, y: 2, z: .09, sy: .8 }, P, { rough: .4 }); else folded(m, 3, [CREAM, SKY], { x: -it.w / 2 + .6 + i * .78, y: 2, z: .09 }, .3, .17)
  },
  lockers,
  screen(m, it) { m.block([-it.w / 2, it.w / 2, -it.d / 2, it.d / 2], 0, 2.2, { c: it.room[0] === 'h' ? 0x86b5bb : 0xe9b79c, s: 10, r: .14, v: .16, k: 'bond' }); m.add(bevel(it.w + .04, .04, it.d + .04, .008), OAK, { y: 2.2 }, W, { grain: 'x' }) },
  vanity(m, it) { basinTop(m, it.w, Math.round(it.w / 1.1)); for (const x of [-it.w / 2 + .35, it.w / 2 - .35]) { m.add(new THREE.CylinderGeometry(.04, .04, .19, 18).rotateX(HALF), 0xf1f1ee, { x, y: 1.32, z: -.2 }, P, { rough: .3 }); m.add(pipe([[x, 1.28, -.16], [x, 1.1, -.1], [x + .06, 1, -.12], [x + .02, 1.18, -.26]], .007, 24, 6), IRON) } for (let i = 0; i < 2; i++) { m.add(soft(.4, .05, .34, .02), CORAL, { x: -.5 + i, y: .47, z: .62 }, 'weave'); m.add(drum(.018, .018, .45, 10), CHROME, { x: -.5 + i, y: .02, z: .62 }, B, steel); m.add(turned([[0, 0], [.17, 0], [.17, .01], [.03, .025]], 28), CHROME, { x: -.5 + i, z: .62 }, B, steel) } },
  mirrorwall(m, it) { m.add(bevel(it.w, 1.9, .03, .005), OAK, { y: .15 }, W); m.add(bevel(it.w - .08, 1.82, .02, .004), 0xe7eef0, { y: .19, z: .012 }, P, mirror) },
  swimdryer(m) { m.add(soft(.4, .7, .36, .05), 0xe9ecea, { y: .55, z: -.05 }, 'sheet', { rough: .25 }); m.add(slab(.36, .5, .3), 0x8c9598, { y: .05, z: -.07 }); m.add(turned([[0, 0], [.14, 0], [.15, .02], [.14, .035], [0, .05]], 32), CHROME, { y: 1.25, z: -.05 }, B, steel); m.lit(slab(.05, .012, .005), 0x7df0b4, { y: 1.12, z: .133 }, 2) },
  // ---------- the showers ----------
  showerwall(m, it) { const men = it.room[0] === 'h', t = { c: men ? 0x6fb0b8 : 0xe7a98e, s: 10, r: .12, v: .18, k: 'bond' }, w = { c: men ? 0xeaf3f2 : 0xf6ebe0, s: 10, r: .12, v: .06, k: 'bond' }; m.block([-it.w / 2, it.w / 2, -it.d / 2, it.d / 2], 0, 1.1, t, 'nsew'); m.block([-it.w / 2, it.w / 2, -it.d / 2, it.d / 2], 1.1, 2.3, w, 'nsew'); m.add(bevel(it.w + .03, .04, it.d + .03, .008), men ? 0xdcebea : 0xf4e2d2, { y: 2.3 }, P, gloss) },
  shower(m, it) {
    // a rail, a rain head and a hand shower, a thermostat, soap, and the grate in the floor
    const c = { rough: .14, metal: .95 }
    m.add(rod([0, 1, .05], [0, 2.16, .05], .011, 12), CHROME, {}, B, c); m.add(pipe([[0, 2.12, .05], [0, 2.2, .07], [0, 2.22, .14], [0, 2.22, .36]], .011, 18, 10), CHROME, {}, B, c); m.add(turned([[0, .03], [.02, .03], [.1, .012], [.115, .008], [.115, 0], [0, 0]], 40), CHROME, { y: 2.17, z: .36 }, B, c); m.add(turned([[0, 0], [.1, 0]], 32).rotateX(Math.PI), 0x596266, { y: 2.169, z: .36 }, P)
    m.add(new THREE.CylinderGeometry(.024, .024, .3, 20).rotateZ(HALF), CHROME, { y: 1.05, z: .06 }, B, c); for (const s of [-1, 1]) { m.add(new THREE.CylinderGeometry(.028, .028, .05, 20).rotateZ(HALF), CHROME, { x: s * .16, y: 1.05, z: .06 }, B, c); m.add(rod([s * .08, 1.05, 0], [s * .08, 1.05, .05], .012, 10), CHROME, {}, B, c) }
    m.add(pipe([[.03, 1.03, .07], [.12, .72, .12], [.02, .62, .13], [-.06, .95, .11], [-.02, 1.5, .1]], .007, 40, 8), 0xc4cace, {}, B, c); m.add(rod([-.02, 1.48, .1], [-.02, 1.62, .14], .012, 10), CHROME, {}, B, c); m.add(drum(.045, .04, .02, 24), CHROME, { x: -.02, y: 1.61, z: .16, rx: 1.1 }, B, c)
    m.add(bevel(.24, .012, .1, .004), CHROME, { x: .24, y: 1.18, z: .055 }, B, c); m.add(turned([[0, 0], [.026, 0], [.028, .12], [.012, .135], [.01, .16], [0, .16]], 18), [CORAL, TEAL, 0xf2c14e][Math.abs(Math.round(it.x * 2 + it.z)) % 3], { x: .2, y: 1.192, z: .055 }, P, gloss); m.add(soft(.07, .025, .045, .01), 0xf4e9cf, { x: .3, y: 1.192, z: .055 }, P, { rough: .3 })
    m.add(bevel(.16, .006, .16, .003), CHROME, { y: .002, z: .55 }, B, c); for (let i = 0; i < 6; i++) m.add(slab(.12, .002, .008), 0x20262a, { y: .008, z: .5 + i * .02 })
  },
  stalls(m, it) { // toilets behind doors that end a hand off the floor
    const n = 4, w = it.w / n, men = it.room[0] === 'h'
    for (let i = 0; i <= n; i++) m.add(bevel(.03, 1.95, it.d - .06, .006), 0xf1f3f0, { x: -it.w / 2 + w * i, y: .14 }, 'sheet', { rough: .3 }); m.add(bevel(it.w, .04, .05, .006), CHROME, { y: 2.09, z: it.d / 2 - .04 }, B, steel)
    for (let i = 0; i < n; i++) { const x = -it.w / 2 + w * (i + .5); m.add(bevel(w - .06, 1.86, .028, .006), men ? 0x7fb0ba : 0xe6b39b, { x, y: .18, z: it.d / 2 - .03 }, 'sheet', { rough: .3 }); m.add(drum(.022, .022, .02, 18).rotateX(HALF), CHROME, { x: x + w / 2 - .1, y: 1.06, z: it.d / 2 }, B, steel); m.lit(slab(.05, .014, .003), 0x7df0b4, { x: x + w / 2 - .1, y: 1.12, z: it.d / 2 - .014 }, 1) }
  },
  sinks(m, it) { basinTop(m, it.w, 3, { wall: -.33 }) },
  towels(m, it) { m.add(rod([-it.w / 2, 1.62, .06], [it.w / 2, 1.62, .06], .012, 12), CHROME, {}, B, steel); for (const s of [-1, 0, 1]) m.add(rod([s * (it.w / 2 - .05), 1.62, -.1], [s * (it.w / 2 - .05), 1.62, .06], .01, 10), CHROME, {}, B, steel); for (let i = 0; i < 4; i++) towel(m, .46, .66 + (i % 2) * .08, .5, [CREAM, CORAL, SKY, 0xffffff][i], { x: -it.w / 2 + .36 + i * .56, y: 1.62, z: .06 }); m.add(bevel(it.w, .03, .26, .006), OAK, { y: 1.86, z: 0 }, W, { grain: 'x' }); for (let i = 0; i < 8; i++) roll(m, [CREAM, SKY][i % 2], { x: -it.w / 2 + .3 + (i % 4) * .58, y: 1.945 + (i > 3 ? .1 : 0), z: 0 }) },
  // ---------- the saunas ----------
  saunabench(m, it) { // two steps of aspen, their fronts laths; a rest, and a lit screen of laths up the wall
    const { w, d, low } = it, back = -d / 2
    for (const [y, z0, z1, l] of [[.48, .04, d / 2, low], [.96, back, .02, w]]) {
      const n = Math.round((z1 - z0) / .115); for (let i = 0; i < n; i++) m.add(soft(l - .02, .034, (z1 - z0) / n - .014, .011), i % 3 ? ASPEN : 0xdcb67f, { y: y - .034, z: z0 + (z1 - z0) * (i + .5) / n }, W, { grain: 'x' })
      m.add(bevel(l - .04, .1, .03, .006), 0xc99b62, { y: y - .137, z: z1 - .03 }, W, { grain: 'x' })
      const foot = y < .5 ? .03 : .5; for (let i = 0; i < l / .085; i++) m.add(bevel(.034, y - .14 - foot, .02, .004), 0xc99b62, { x: -l / 2 + .05 + i * .085, y: foot, z: z1 - .05 }, W)
      for (let i = 0; i < 5; i++) m.add(bevel(.05, y - .05, .05, .006), 0xb98a52, { x: -l / 2 + .1 + (l - .2) * i / 4, z: z1 - .1 }, W)
    }
    for (let i = 0; i < 4; i++) m.add(soft(w - .1, .085, .028, .01), ASPEN, { y: 1.18 + i * .125, z: back + .1 - i * .012, rx: -.08 }, W, { grain: 'x' })
    // (the screen: laths a hand from the wall, a strip of light behind its foot)
    m.lit(slab(w - .3, .02, .03), 0xffb067, { y: 1.8, z: back + .035 }, 1.7); m.add(bevel(w - .2, .06, .05, .008), 0xc99b62, { y: 1.72, z: back + .09 }, W, { grain: 'x' })
    for (let i = 0; i < (w - .24) / .062; i++) m.add(bevel(.03, .92, .024, .004), i % 4 ? 0xd9ad74 : 0xc08d54, { x: -w / 2 + .13 + i * .062, y: 1.86, z: back + .07 }, W)
    for (const x of w > 5.5 ? [-1.5, 0, 1.5] : [-1.4, .6]) for (let i = 0; i < 5; i++) m.add(soft(.4, .022, .05, .008), ASPEN, { x, y: .965 + .02 + Math.sin(i / 4 * 1.5) * .1, z: back + .34 - i * .055, rx: -.25 - i * .1 }, W, { grain: 'x' })
    if (it.towel) { m.add(cloth(8, 12, (u, v) => [1.6 + (u - .5) * .6, .966 + .004 * Math.sin(u * 9 + v * 5), back + .1 + v * .52], .012), CREAM, {}, 'wool'); m.add(cloth(8, 6, (u, v) => [1.6 + (u - .5) * .6, .966 - v * .3, .035 + .004 * Math.sin(u * 14)], .012), CREAM, {}, 'wool') }
    else if (w < 5.5) for (const x of [-2, -1.72]) { // whisks of birch on their hooks
      m.at(x, 1.62, back + .17, 0, () => {
        const r = rng(Math.round(x * 100) + 900); m.add(drum(.022, .018, .16, 12), 0x9a6d3f, { y: .16 }, W); m.add(ring(.024, .006, 20, 6), 0xd8c08a, { y: .19 }, 'wool')
        for (let i = 0; i < 90; i++) { const a = r.range(0, 6.28), k = r(), y = .14 - k * .46, R = .02 + Math.sin(Math.min(1, k * 1.2) * 1.9) * .1 * r.range(.4, 1), s = r.range(.03, .05), g = new THREE.CircleGeometry(s, 6); g.scale(.72, 1, 1); m.add(g, [0x6d8f3c, 0x4f7a34, 0x84a04a][i % 3], { x: Math.cos(a) * R, y, z: Math.max(-.07, Math.sin(a) * R), ry: -a + HALF, rx: r.range(-.6, .6) }, P, { rough: .7 }, 'leaf') }
      })
    }
  },
  pail(m) { // pail and ladle, a stool under them
    m.add(soft(.4, .035, .32, .012), ASPEN, { y: .3 }, W, { grain: 'x' }); for (const x of [-.15, .15]) for (const z of [-.11, .11]) m.add(bevel(.035, .3, .035, .005), 0xb98a52, { x, z }, W)
    m.at(0, .335, 0, 0, () => { for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; m.add(bevel(.042, .24, .014, .004), ASPEN, { x: Math.sin(a) * .13, z: Math.cos(a) * .13, ry: a }, W) } for (const y of [.05, .19]) m.add(ring(.139, .006, 36, 6), 0xc67a4e, { y }, B, { rough: .25, metal: .9 }); m.add(drum(.125, .125, .004, 28), 0x7fa9ad, { y: .19 }, P, { rough: .03 }); m.add(pipe([[-.13, .23, 0], [-.1, .36, 0], [.1, .36, 0], [.13, .23, 0]], .007, 22, 8), 0xc67a4e, {}, B); m.add(rod([.02, .16, .02], [.12, .5, .16], .008, 10), ASPEN, {}, W); m.add(turned([[0, 0], [.03, .004], [.042, .03], [.039, .03], [.027, .008], [0, .006]], 20), 0xc67a4e, { x: .01, y: .13, z: .01 }, B, { rough: .25, metal: .9 }) })
  },
  kiuas(m) { // the great Harvia: a firebox with a glass door, its cage heaped with stones, the flue through the roof, a rail round it
    const r = rng(77), BLACK = 0x23272a, SOOT = { rough: .5, metal: .35 }, bars = 44
    m.add(drum(.86, .88, .05, 56), 0x4b4f52, {}, 'stone', { scale: .6 }); m.add(drum(.5, .54, .05, 48), BLACK, { y: .05 }, P, SOOT)
    m.add(turned([[0, .1], [.5, .1], [.52, .13], [.52, .6], [.5, .64], [0, .64]], 64), BLACK, {}, B, { rough: .42, metal: .5 }); for (const y of [.14, .6]) m.add(ring(.523, .008, 64, 6), 0x8b9296, { y }, B, { rough: .22, metal: .9 })
    // the door: an arch of glass, the fire behind it, a handle turned of birch
    const face = (R, a0, a1, y0, y1, color, to, up = 0) => { const n = 14, g = new THREE.BufferGeometry(), pos = [], uv = [], idx = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, k = (i / n - .5) * 2; pos.push(Math.sin(a) * R, y0, Math.cos(a) * R, Math.sin(a) * R, y1 + up * Math.sqrt(Math.max(0, 1 - k * k)), Math.cos(a) * R); uv.push(i / n, 0, i / n, 1); if (i) { const q = i * 2; idx.push(q - 2, q, q - 1, q - 1, q, q + 1) } } g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); if (to) m.lit(g, color, {}, to); else m.add(g, color, {}, B, { rough: .3, metal: .8 }) }
    face(.533, -.5, .5, .16, .44, 0x5b6266, 0, .12); face(.538, -.43, .43, .19, .42, 0x3a0f04, .9, .1); face(.54, -.4, .4, .19, .25, 0xff7a24, 2.2, .05); face(.541, -.3, .3, .19, .27, 0xffb648, 2.6, .04)
    m.add(rod([.29, .27, .49], [.29, .39, .49], .013, 12), 0xc79a63, {}, W); for (const y of [.27, .39]) m.add(rod([.27, y, .45], [.29, y, .49], .006, 8), 0x9aa1a5, {}, B, { rough: .25, metal: .9 }); m.add(soft(.3, .035, .02, .006), 0x6b7276, { y: .115, z: .535 }, B, { rough: .3, metal: .8 })
    // the cage and what lies in it
    m.lit(drum(.4, .4, .5, 32), 0xff5a18, { y: .66 }, .55)
    for (let i = 0; i < bars; i++) { const a = i / bars * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); m.add(pipe([[c * .52, .6, s * .52], [c * .6, .72, s * .6], [c * .61, 1.05, s * .61], [c * .585, 1.4, s * .585]], .0075, 14, 6), 0x3a4044, {}, B, { rough: .32, metal: .8 }) }
    for (const [y, R] of [[.74, .605], [1.06, .615], [1.4, .59]]) m.add(ring(R, .012, 72, 8), y > 1.3 ? 0xaeb5b9 : 0x3a4044, { y }, B, { rough: .2, metal: .9 })
    for (let i = 0; i < 520; i++) {
      const top = i > 400, k = top ? (i - 400) / 120 : i / 400, a = i * 2.39996, R = top ? .54 * Math.sqrt(k) : r.range(.44, .555), y = top ? 1.36 + .13 * (1 - k) + r.range(-.02, .02) : .7 + k * .68, s = r.range(.045, .078), g = new THREE.IcosahedronGeometry(s, 1), Q = g.attributes.position
      if (top && R < .13) continue
      for (let q = 0; q < Q.count; q++) { const n = 1 + .24 * Math.sin(Q.getX(q) * 60 + i) * Math.cos(Q.getZ(q) * 52 + i * 2); Q.setXYZ(q, Q.getX(q) * n * 1.15, Q.getY(q) * n * .82, Q.getZ(q) * n) }
      g.computeVertexNormals(); m.add(g, [0x6a6663, 0x565351, 0x7c7872, 0x4a4a4c, 0x7d6a5f][i % 5], { x: Math.cos(a) * R, y, z: Math.sin(a) * R, ry: a }, 'stone', { scale: .5 })
    }
    // the flue, its collar and the plate where it goes through the roof
    m.add(drum(.1, .1, 1.62, 32), BLACK, { y: 1.3 }, B, { rough: .4, metal: .5 }); for (const y of [1.62, 2.2]) m.add(ring(.103, .012, 40, 8), 0xaeb5b9, { y }, B, { rough: .2, metal: .9 }); m.add(turned([[.1, 2.76], [.3, 2.86], [.32, 2.9], [.1, 2.9]], 40), 0xaeb5b9, {}, B, { rough: .25, metal: .9 })
    // the rail: eight posts and two rounds of aspen
    for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2, b = (i + 1.5) / 8 * Math.PI * 2, R = .84; if (i === 1) { for (const e of [a, b]) m.add(bevel(.05, .8, .05, .008), ASPEN, { x: Math.cos(e) * R, z: Math.sin(e) * R, ry: -e }, W); } const at = (a + b) / 2, l = 2 * R * Math.sin(Math.PI / 8) + .03; m.add(bevel(.05, .8, .05, .008), ASPEN, { x: Math.cos(a) * R, z: Math.sin(a) * R, ry: -a }, W); m.add(soft(.07, .045, l, .014), ASPEN, { x: Math.cos(at) * R * .924, y: .8, z: Math.sin(at) * R * .924, ry: -at }, W, { grain: 'z' }); if (i !== 1) m.add(soft(.035, .07, l, .01), 0xdcb67f, { x: Math.cos(at) * R * .924, y: .46, z: Math.sin(at) * R * .924, ry: -at }, W, { grain: 'z' }) }
  },
  steambench(m, it) { const men = it.room[0] === 'h', t = { c: men ? 0x5f97c4 : 0x6cbcc4, s: 5, r: .1, v: .4, k: 'penny' }; steamSeat(m, it.w, it.d, t) },
  steambench2(m, it) { const men = it.room[0] === 'h', t = { c: men ? 0x5f97c4 : 0x6cbcc4, s: 5, r: .1, v: .4, k: 'penny' }; steamSeat(m, it.w, it.d, t) },
  steamwell(m) { const g = { c: 0xd8b56a, s: 5, r: .14, v: .3, k: 'penny' }; m.lathe(0, 0, [[.42, 0], [.42, .1], [.3, .24], [.26, .5], [.34, .62], [.45, .7], [.45, .76], [.38, .77], [.34, .66], [0, .6]], g, { seg: 40 }); m.add(drum(.36, .36, .004, 36), 0x7fc3cb, { y: .72 }, P, { rough: .03 }); m.add(turned([[0, 0], [.05, 0], [.03, .06], [.02, .2], [.05, .24], [.02, .28], [0, .29]], 24), 0xd9b25c, { y: .7 }, B, { rough: .2, metal: .95 }) },
}
// a seat of small tiles in one soft line: up from the floor, over the knee, back, and up the wall
function steamSeat(m, w, d, t) {
  const prof = [[d / 2 - .1, 0], [d / 2 - .02, .1], [d / 2, .34], [d / 2 - .03, .43], [d / 2 - .1, .465], [0, .45], [-d / 2 + .3, .47], [-d / 2 + .16, .56], [-d / 2 + .06, .8], [-d / 2 + .02, 1.05], [-d / 2, 1.1]], pts = [], uv = [], nor = []
  let v = 0
  const N = prof.map((_, i) => { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [0, -(b[0] - a[0]) / l, (b[1] - a[1]) / l] })
  for (let i = 0; i + 1 < prof.length; i++) { const [z0, y0] = prof[i], [z1, y1] = prof[i + 1], l = Math.hypot(z1 - z0, y1 - y0), Q = [[-w / 2, y0, z0], [w / 2, y0, z0], [w / 2, y1, z1], [-w / 2, y1, z1]], T = [[-w / 2, v], [w / 2, v], [w / 2, v + l], [-w / 2, v + l]], M = [N[i], N[i], N[i + 1], N[i + 1]]; for (const k of [0, 1, 2, 0, 2, 3]) { pts.push(Q[k]); uv.push(T[k]); nor.push(M[k]) } v += l }
  m.tris(pts, t, { uv, nor })
  for (const s of [-1, 1]) for (let i = 1; i + 1 < prof.length; i++) { const c = [s * w / 2, 0, -d / 2], a = [s * w / 2, prof[i][1], prof[i][0]], b = [s * w / 2, prof[i + 1][1], prof[i + 1][0]]; m.tris(s > 0 ? [c, b, a] : [c, a, b], t) }
}

export function furnish(m, id, low) {
  const extra = {}
  for (const it of ITEMS) if (it.room === id) {
    const make = KINDS[it.kind] ?? POOLSIDE[it.kind] ?? AERO[it.kind] ?? JUNGLE[it.kind]
    if (!make) { if (!extra.missing) extra.missing = []; extra.missing.push(it.kind); continue }
    m.at(it.x, it.y ?? ROOMS[id].y, it.z, it.ry, () => make(m, it, low))
  }
  if (id === 'manet') buildSlide(m)
  if (id === 'aero') buildAero(m)
  if (id === 'djungel') buildJungle(m, low)
  return extra
}
