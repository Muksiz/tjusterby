// The garage at home, open towards the drive: its walls and its roof with a window in it, the workshop inside, the bicycle,
// the lawn mower, and the firewood and the climbers on its outside. Put into the garden's meshes by backyard.js; where it
// stands and where the window is: HOME_LAYOUT.garage. The light that falls in through the window: architecture.js.
import * as THREE from 'three/webgpu'
import { blossomAt } from './greenery.js'
import { bevel, cloth, drum, orb, piece, pillow, pipe, ring, rod, slab, soft, turned } from './pieces.js'
import { HOME_LAYOUT } from '../../world/home/homeplan.js'
import { garageSlope } from '../../world/home/homeclimate.js'

const HALF = Math.PI / 2, TAU = Math.PI * 2
const WOOD_DARK = 0x6a4c36, WOOD_WARM = 0xa97a50, WOOD_LIGHT = 0xc79f6c
const CHARCOAL = 0x3a4045, ROOF_BROWN = 0x5d3a2e, PLINTH = 0x8b877f, CONCRETE = 0xbdb9b0
const LEAF_A = 0x55853f, LEAF_DARK = 0x3b6a35
const RED = 0xcc332a, GOLD = 0xeeb83b, CREAM = 0xefe7d4
const STEEL = 0xb9c1c7, ZINC = 0xa9b6b4

// add(geo, colour, place, surface, options): into the yard's mesh; glass: its panes; leaves, blooms: its Foliage; r: rng
export function buildGarage(add, glass, leaves, blooms, r) {
  const g = HOME_LAYOUT.garage, w = g.x1 - g.x0, d = g.z1 - g.z0, cx = (g.x0 + g.x1) / 2, cz = (g.z0 + g.z1) / 2, h = g.h, rise = g.rise, t = .24
  add(slab(w + .2, .2, d + .2), PLINTH, { x: cx, y: -.14, z: cz }, 'stone'); add(slab(w, .07, d + .5), CONCRETE, { x: cx, z: cz + .2 }, 'stone', { rough: .62 })
  for (const z of [1.2, 3.6]) add(slab(w - .5, .002, .012), 0x77736b, { x: cx, y: .0695, z }) // (sawn joints)
  // walls: boards on the outside, plywood on studs inside
  const wall = (x, z, len, ry) => add(slab(len, h, t), CHARCOAL, { x, y: .05, z, ry }, 'plain')
  wall(cx, g.z0 + t / 2, w, 0); wall(g.x0 + t / 2, cz, d, HALF); wall(g.x1 - t / 2, cz, d, HALF)
  const boards = (x0, z0, x1, z1, nx, nz) => { const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / .19); for (let i = 0; i < n; i++) { const k = (i + .5) / n; add(bevel(len / n - .006, h, .022), 0x474e53, { x: x0 + (x1 - x0) * k + nx * .011, y: .05, z: z0 + (z1 - z0) * k + nz * .011, ry: nx ? HALF : 0 }, 'wood', { grain: 'y', rough: .7, relief: 1.4 }) } }
  boards(g.x0, g.z0, g.x1, g.z0, 0, -1); boards(g.x0, g.z0, g.x0, g.z1, -1, 0); boards(g.x1, g.z0, g.x1, g.z1, 1, 0)
  const ply = 0xd0b088
  for (let i = 0; i < 4; i++) add(bevel((w - .5) / 4 - .008, h - .1, .02), ply, { x: g.x0 + .25 + (i + .5) * (w - .5) / 4, y: .08, z: g.z0 + t + .01 }, 'wood', { grain: 'y', rough: .8 })
  for (const s of [0, 1]) for (let i = 0; i < 5; i++) add(bevel(.02, h - .1, (d - .3) / 5 - .008), ply, { x: s ? g.x1 - t - .01 : g.x0 + t + .01, y: .08, z: g.z0 + .27 + (i + .5) * (d - .3) / 5 }, 'wood', { grain: 'y', rough: .8 })
  add(bevel(w, .36, .28, .012), 0x474e53, { x: cx, y: h - .31, z: g.z1 - .14 }, 'wood'); add(bevel(w + .14, .1, .06), 0xf4efe2, { x: cx, y: h - .33, z: g.z1 + .02 }); for (const x of [g.x0 + .06, g.x1 - .06]) add(bevel(.14, h, .06), 0xf4efe2, { x, y: .05, z: g.z1 + .015 })
  garageRoof(add, glass)
  for (let z = g.z0 + 1; z <= g.z1 - .6; z += 1.6) { add(bevel(w - .5, .14, .07), WOOD_LIGHT, { x: cx, y: h - .14, z }, 'wood'); for (const s of [-1, 1]) add(rod([cx + s * 1.3, h - .02, z], [cx + s * .1, h + rise - .25, z], .035, 6), WOOD_LIGHT, {}, 'wood') }
  ledBatten(add, glass, cx, h - .14, cz + .4)

  // the workbench: planks on trestles, a vice, a drill, jars, a radio, and the tools on their board
  const bz = g.z0 + .68, top = 1.0
  for (let i = 0; i < 5; i++) add(bevel(w - 1.1, .05, .152), [WOOD_LIGHT, 0xbb9462, 0xd0a874][i % 3], { x: cx, y: top - .05, z: bz - .31 + i * .155 }, 'rough')
  add(bevel(w - 1.2, .1, .04), WOOD_WARM, { x: cx, y: top - .16, z: bz + .33 }, 'rough'); add(bevel(w - 1.3, .03, .5), WOOD_WARM, { x: cx, y: .32, z: bz }, 'rough')
  for (const x of [g.x0 + .75, cx - .9, cx + .9, g.x1 - .75]) for (const s of [-1, 1]) add(bevel(.09, .88, .09), WOOD_WARM, { x, y: .07, z: bz + s * .28 }, 'rough')
  add(bevel(2.6, .95, .02), 0xb48d5e, { x: cx, y: 1.28, z: g.z0 + .275 }, 'plain', { rough: .8 })
  for (let i = 0; i < 25; i++) for (let j = 0; j < 9; j++) add(new THREE.CircleGeometry(.006, 5), 0x4a3522, { x: cx - 1.2 + i * .1, y: 1.35 + j * .1, z: g.z0 + .297 })
  const pz = g.z0 + .31
  for (let i = 0; i < 7; i++) { const x = cx - 1.15 + i * .115, l = .15 + i * .022; add(bevel(.016, l, .008), STEEL, { x, y: 2.05 - l, z: pz }, 'brushed'); for (const y of [2.05 - l, 2.05]) add(new THREE.TorusGeometry(.017, .007, 6, 12, y > 2 ? 4.6 : TAU).rotateZ(-.7), STEEL, { x, y, z: pz }, 'brushed') }
  add(rod([cx - .2, 1.62, pz + .01], [cx - .2, 1.94, pz + .01], .013, 8), 0xa06a38, {}, 'wood'); add(bevel(.13, .04, .035), STEEL, { x: cx - .2, y: 1.93, z: pz + .01 }, 'brushed')
  { const s = new THREE.Shape([[0, 0], [.42, .05], [.42, .08], [0, .15]].map(p => new THREE.Vector2(...p))); add(new THREE.ExtrudeGeometry(s, { depth: .003, bevelEnabled: false }), STEEL, { x: cx + .05, y: 1.86, z: pz }, 'brushed'); add(soft(.1, .16, .025, .01), 0xb0602e, { x: cx + .01, y: 1.85, z: pz + .004 }, 'wood') }
  for (let i = 0; i < 6; i++) { const x = cx + .62 + i * .09; add(drum(.013, .016, .1, 10), [RED, GOLD, 0x2e648c][i % 3], { x, y: 1.86, z: pz + .01 }, 'plain', { rough: .3 }); add(rod([x, 1.86, pz + .01], [x, 1.7 - i * .012, pz + .01], .004, 6), STEEL, {}, 'brushed') }
  add(new THREE.TorusGeometry(.12, .014, 8, 26), 0xe2702c, { x: cx + .95, y: 1.5, z: pz + .02 }); add(new THREE.TorusGeometry(.1, .014, 8, 26), 0xe2702c, { x: cx + .95, y: 1.51, z: pz + .045 }); add(bevel(.6, .05, .02), GOLD, { x: cx + .2, y: 1.42, z: pz }, 'plain', { rough: .3 })
  const box0 = cx - 1.45
  for (let i = 0; i < 3; i++) add(soft(.6, .1, .3, .012), 0xc22e24, { x: box0, y: top + i * .103, z: bz - .05 }, 'plain', { rough: .25 }); for (let i = 0; i < 3; i++) add(bevel(.3, .014, .02), STEEL, { x: box0, y: top + .045 + i * .103, z: bz + .108 }, 'brushed'); add(pipe([[box0 - .17, top + .31, bz - .05], [box0 - .15, top + .37, bz - .05], [box0 + .15, top + .37, bz - .05], [box0 + .17, top + .31, bz - .05]], .009, 16, 8), STEEL, {}, 'brushed')
  const vx = cx + 1.5
  add(drum(.07, .085, .04, 18), 0x3b607a, { x: vx, y: top, z: bz + .15 }, 'plain', { rough: .4 }); add(soft(.1, .12, .24, .015), 0x3b607a, { x: vx, y: top + .03, z: bz + .15 }, 'plain', { rough: .4 }); for (const z of [.2, .28]) add(bevel(.17, .09, .03), 0x3b607a, { x: vx, y: top + .11, z: bz + z }, 'plain', { rough: .4 }); add(rod([vx, top + .09, bz + .28], [vx, top + .09, bz + .42], .012, 10), STEEL, {}, 'brushed'); add(rod([vx - .1, top + .09, bz + .4], [vx + .1, top + .09, bz + .4], .006, 8), STEEL, {}, 'brushed')
  for (let i = 0; i < 5; i++) { const x = cx + .3 + i * .1; add(drum(.036, .036, .085, 16), [0x9a7b52, 0x8a9094, 0xb5854a][i % 3], { x, y: top, z: bz - .24 }, 'soil', { relief: .4 }); add(drum(.038, .038, .014, 16), 0xb0a48c, { x, y: top + .085, z: bz - .24 }, 'brushed') }
  add(soft(.3, .17, .1, .02), 0x2e5f66, { x: cx - .55, y: top, z: bz - .2 }, 'plain', { rough: .35 }); add(drum(.055, .055, .008, 24).rotateX(HALF), 0x20262a, { x: cx - .62, y: top + .085, z: bz - .147 }, 'weave'); add(drum(.022, .022, .012, 18).rotateX(HALF), CREAM, { x: cx - .47, y: top + .1, z: bz - .145 }); add(rod([cx - .42, top + .16, bz - .2], [cx - .28, top + .45, bz - .22], .003, 5), STEEL, {}, 'brushed')
  for (let i = 0; i < 9; i++) add(new THREE.TorusGeometry(.018, .004, 4, 8, 4), 0xd9b27c, { x: vx - .4 + r.range(-.25, .25), y: top + .004, z: bz + r.range(-.05, .3), rx: HALF, rz: r.range(0, 6) }, 'wood')

  // shelves on the left: paint, oil, boxes
  const sx = g.x0 + .48, sz = cz + .55
  for (const y of [.12, .62, 1.12, 1.62]) add(bevel(.4, .03, 2.2), WOOD_WARM, { x: sx, y, z: sz }, 'rough'); for (const a of [-1, 1]) for (const b of [-1, 0, 1]) add(bevel(.045, 1.95, .045), WOOD_WARM, { x: sx + a * .18, y: .07, z: sz + b * 1.08 }, 'rough')
  for (let k = 0; k < 4; k++) for (let z = sz - .95; z < sz + .95;) {
    const kind = Math.floor(r() * 4), y = .15 + k * .5, c = [0xd9a438, 0x2e648c, 0xc93a2e, 0x4f7d52, 0xe5e1d6, 0x6b5b8a][Math.floor(r() * 6)]
    if (kind === 0) { add(drum(.085, .085, .19, 22), 0xc9ced1, { x: sx, y, z: z + .09 }, 'brushed'); add(drum(.0865, .0865, .11, 22), c, { x: sx, y: y + .035, z: z + .09 }, 'plain', { rough: .5 }); add(drum(.078, .078, .006, 22), 0xaab0b4, { x: sx, y: y + .188, z: z + .09 }, 'brushed'); z += .2 }
    if (kind === 1) { add(soft(.2, .24, .11, .02), c, { x: sx, y, z: z + .06 }, 'plain', { rough: .35 }); add(drum(.02, .024, .03, 12), 0x202325, { x: sx + .05, y: y + .235, z: z + .06 }); z += .14 }
    if (kind === 2) { const s = r.range(.24, .36); add(bevel(.32, .24, s, .003), 0xb98f60, { x: sx, y, z: z + s / 2 }, 'plaster'); add(slab(.322, .001, .05), 0xd9c193, { x: sx, y: y + .2405, z: z + s / 2 }); z += s + .04 }
    if (kind === 3) { add(turned([[0, 0], [.07, 0], [.085, .15], [.09, .155], [.08, .155], [.066, .01], [0, .01]], 20), ZINC, { x: sx, y, z: z + .1 }, 'brushed', { rough: .45 }); z += .24 }
  }
  // winter tyres in a pile
  const tx = g.x1 - .72, tz = cz - .35, tread = [[.2, 0], [.27, -.01], [.325, .0], [.35, .03], [.352, .1], [.352, .13], [.35, .2], [.325, .23], [.27, .24], [.2, .23]]
  for (let k = 0; k < 4; k++) {
    const x = tx + r.range(-.02, .02), z = tz + r.range(-.02, .02), y = .085 + k * .243
    add(turned(tread, 36), 0x26282b, { x, y, z }, 'plain', { rough: .85 }); for (let i = 0; i < 44; i++) { const a = i * TAU / 44; add(slab(.012, .17, .024), 0x1d1f21, { x: x + Math.cos(a) * .353, y: y + .03, z: z + Math.sin(a) * .353, ry: -a }) }
    add(turned([[0, .16], [.05, .165], [.07, .15], [.16, .13], [.19, .19], [.205, .2], [.205, .02]], 30), 0xaeb5ba, { x, y, z }, 'brushed')
    if (k === 3) for (let i = 0; i < 5; i++) { const a = i * TAU / 5; add(bevel(.12, .02, .04), 0xc3cacf, { x: x + Math.cos(a) * .12, y: y + .15, z: z + Math.sin(a) * .12, ry: -a }, 'brushed') }
  }
  // the button that brings the Supra back, on its box by the opening
  const { recall: b } = HOME_LAYOUT
  add(soft(.05, .2, .14, .012), GOLD, { x: b.x, y: b.y - .1, z: b.z }, 'plain', { rough: .4 }); add(drum(.036, .036, .018, 24).rotateZ(HALF), STEEL, { x: b.x - .032, y: b.y, z: b.z }, 'brushed'); add(drum(.028, .034, .03, 24).rotateZ(HALF), RED, { x: b.x - .052, y: b.y, z: b.z }, 'plain', { rough: .3 }); add(rod([b.x + .01, b.y + .1, b.z], [b.x + .01, g.h, b.z], .009, 8), STEEL, {}, 'brushed')
  // the bicycle against the wall
  bicycle(add, g.x1 - .5, cz + 1.0, .07)
  mower(add, HOME_LAYOUT.mower, .07)
  // birch logs in the lean-to, end on
  const fx = g.x0 - .3, fz = cz - .5
  for (const s of [-1, 1]) { add(bevel(.5, .08, .08), WOOD_DARK, { x: fx, y: .02, z: fz + s * .8 }, 'rough'); for (const a of [-1, 1]) add(bevel(.06, 1.36 + a * -.06, .06), WOOD_DARK, { x: fx + a * .22, z: fz + s * 1.14 }, 'rough') }
  for (let j = 0; j < 9; j++) for (let i = 0; i < 17; i++) { const q = r.range(.054, .066), z = fz - 1.04 + i * .13 + (j % 2) * .065, y = .16 + j * .114, x = fx + r.range(-.025, .025); if (z > fz + 1.08) continue; add(new THREE.CylinderGeometry(q, q, .42, 9, 1, true).rotateZ(HALF), i * 7 % 5 ? 0xe9e4d8 : 0x8b6c50, { x, y, z }, 'bark'); add(new THREE.CircleGeometry(q, 9).rotateY(-HALF), [0xd8b27c, 0xc99d68, 0xe2c08e][(i + j) % 3], { x: x - .211, y, z }, 'wood') }
  add(slab(.72, .04, 2.5), ROOF_BROWN, { x: fx - .03, y: 1.33, z: fz, rz: .16 }, 'sheet')
  // trellises on the garden side, clematis up them
  for (const side of [-1, 1]) {
    const x = cx + side * 1.42
    for (let i = -4; i <= 4; i++) { add(bevel(.032, 1.96, .02), WOOD_WARM, { x: x + i * .203, y: .24, z: g.z0 - .08 }, 'rough'); add(bevel(1.81, .032, .02), WOOD_WARM, { x, y: 1.22 + i * .22, z: g.z0 - .1 }, 'rough') }
    for (let i = 0; i < 6; i++) add(pipe([0, .3, .6, 1].map(k => [x + (i - 2.5) * .12 + Math.sin(k * 5 + i) * .22, k * 2, g.z0 - .13]), .008, 18, 5), 0x6a5238, {}, 'bark')
    for (let i = 0; i < 640; i++) {
      const y = 2.15 * Math.pow(r(), .8), a = r.range(0, TAU), lx = x + Math.sin(y * 4 + side) * .3 + r.range(-.62, .62)
      leaves.add(lx, y, g.z0 - .15 - r.range(0, .12), Math.cos(a) * .7, r.range(-.8, .1), -.5, r.range(.1, .16), .09, i % 3 ? LEAF_A : LEAF_DARK, r.range(.7, 1.15), Math.cos(a) * .3, .5, -.8)
      if (i % 20 === 0) blossomAt(blooms, lx, y + .05, g.z0 - .3, .075, i % 40 ? 0x8d6bb8 : 0xb78fd0, r, 6, 0, -1)
    }
  }
}

// The roof: two slopes of sheet metal with standing seams on boards that show from below, closed in the gables, gutters
// along the eaves, and a window in the left slope, for the sun comes from there
function garageRoof(add, glass) {
  const g = HOME_LAYOUT.garage, { h, rise, window: win } = g, cx = (g.x0 + g.x1) / 2, cz = (g.z0 + g.z1) / 2
  const { E, a, L, z0: za, z1: zb } = garageSlope(), T = .1
  // on a slope: s up it from the eave, z along the garage, n out of the roof
  const xf = (side, s, z, n) => ({ x: cx + side * (E - s * Math.cos(a) + n * Math.sin(a)), y: h + s * Math.sin(a) + n * Math.cos(a), z, rz: -side * a })
  const lay = (side, sa, sb, a1, b1, n, t, color, surf, opts, edge = 0) => add(edge ? bevel(sb - sa, t, b1 - a1, edge) : slab(sb - sa, t, b1 - a1), color, xf(side, (sa + sb) / 2, (a1 + b1) / 2, n), surf, opts)
  const s0 = win.t0 * L, s1 = win.t1 * L
  // the parts of a slope between sa and sb round the window
  const round = (side, sa, sb, put) => {
    if (side > 0) return put(sa, sb, za, zb)
    if (sa < s0) put(sa, Math.min(sb, s0), za, zb)
    if (sb > s1) put(Math.max(sa, s1), sb, za, zb)
    const p = Math.max(sa, s0), q = Math.min(sb, s1)
    if (q > p) { put(p, q, za, win.z0); put(p, q, win.z1, zb) }
  }
  for (const side of [-1, 1]) {
    round(side, 0, L, (p, q, c, d) => lay(side, p, q, c, d, -.03, .03, ROOF_BROWN, 'sheet'))
    for (let s = 0, i = 0; s < L - .02; s += .155, i++) round(side, s + .002, Math.min(L, s + .153), (p, q, c, d) => { if (q - p > .02) lay(side, p, q, c, d, -T, T - .032, [WOOD_LIGHT, 0xbd955f, 0xcfa873][i * 5 % 3], 'wood', { grain: 'z', rough: .75 }) })
    for (let z = za + .06; z < zb; z += .43) {
      const cut = side < 0 && z > win.z0 - .1 && z < win.z1 + .1
      for (const [p, q] of cut ? [[0, s0 - .1], [s1 + .1, L]] : [[0, L]]) lay(side, p, q, z - .009, z + .009, 0, .032, 0x6b4536, 'sheet')
    }
    lay(side, -.02, 0, za, zb, -T - .03, T + .03, 0x3d2b25, 'sheet')
    for (const z of [za, zb]) lay(side, -.02, L + .02, z - .02, z + .02, -T - .05, T + .09, 0x3d2b25, 'rough', {}, .006)
    // the gutter and its pipe
    const gx = cx + side * (E + .06)
    add(new THREE.CylinderGeometry(.06, .06, zb - za, 14, 1, true, -HALF, Math.PI).rotateZ(Math.PI).rotateX(HALF), 0x3d2b25, { x: gx, y: h - .04, z: (za + zb) / 2 }, 'sheet')
    const w = (g.x1 - g.x0) / 2
    add(pipe([[gx, h - .09, g.z0 + .1], [cx + side * (w + .06), h - .36, g.z0 + .1], [cx + side * (w + .06), .2, g.z0 + .1], [cx + side * (w + .2), .08, g.z0 + .1]], .036, 26, 10), 0x3d2b25, {}, 'sheet')
    // the plate on the wall that carries it
    add(bevel(.12, .16, g.z1 - g.z0 - .1), WOOD_LIGHT, { x: cx + side * (w - .13), y: h + .03, z: cz }, 'wood', { grain: 'z' })
    add(bevel(.24, .022, zb - za, .004), 0x4f3127, { x: cx + side * .1, y: h + rise - .016, z: (za + zb) / 2, rz: -side * a }, 'sheet')
  }
  add(bevel(.05, .16, zb - za - .1), WOOD_LIGHT, { x: cx, y: h + rise - .3, z: (za + zb) / 2 }, 'wood', { grain: 'z' })
  // the gables over the back wall and the opening
  const under = x => h + rise * (1 - Math.abs(x) / E) - T / Math.cos(a) + .01, w = (g.x1 - g.x0) / 2
  for (const z of [g.z0 + .02, g.z1 - .16]) {
    const s = new THREE.Shape([[-w, h + .04], [w, h + .04], [w, under(w)], [0, under(0)], [-w, under(w)]].map(p => new THREE.Vector2(...p)))
    add(new THREE.ExtrudeGeometry(s, { depth: .14, bevelEnabled: false }), 0x474e53, { x: cx, z }, 'wood', { grain: 'y', rough: .7, relief: 1.4 })
  }
  // the window: flashing outside, white reveals through the roof and a casing below, a pine sash in two lights, the panes
  const { z0, z1 } = win, mid = (z0 + z1) / 2, METAL = 0x33373b, WHITE = 0xf1ece1, PINE = 0xd2a26a, white = { rough: .5 }
  for (const [p, q, c, d] of [[s0 - .09, s0 + .025, z0 - .09, z1 + .09], [s1 - .025, s1 + .09, z0 - .09, z1 + .09], [s0, s1, z0 - .09, z0 + .025], [s0, s1, z1 - .025, z1 + .09]]) lay(-1, p, q, c, d, -.01, .06, METAL, 'sheet', { rough: .42 }, .01)
  for (const [p, q, c, d] of [[s0, s0 + .022, z0, z1], [s1 - .022, s1, z0, z1], [s0, s1, z0, z0 + .022], [s0, s1, z1 - .022, z1]]) lay(-1, p, q, c, d, -T - .02, T + .02, WHITE, 'plain', white)
  for (const [p, q, c, d] of [[s0 - .07, s0 + .01, z0 - .07, z1 + .07], [s1 - .01, s1 + .07, z0 - .07, z1 + .07], [s0, s1, z0 - .07, z0 + .01], [s0, s1, z1 - .01, z1 + .07]]) lay(-1, p, q, c, d, -T - .02, .02, WHITE, 'plain', white, .005)
  for (const [p, q, c, d] of [[s0 + .02, s0 + .08, z0 + .02, z1 - .02], [s1 - .08, s1 - .02, z0 + .02, z1 - .02], [s0 + .02, s1 - .02, z0 + .02, z0 + .08], [s0 + .02, s1 - .02, z1 - .08, z1 - .02], [s0 + .02, s1 - .02, mid - .045, mid + .045]]) lay(-1, p, q, c, d, -.065, .055, PINE, 'wood', {}, .005)
  for (const z of [(z0 + mid) / 2, (mid + z1) / 2]) {
    lay(-1, s0 + .044, s0 + .056, z - .08, z + .08, -.09, .012, 0xc9a45a, 'brushed')
    glass.push(piece(slab(s1 - s0 - .14, .008, z1 - mid - .1), 0xd4f0f8, xf(-1, (s0 + s1) / 2, z, -.035), 'plain', { rough: .05 }))
  }
}

// The LED batten under the tie beams, switched off: a white housing with cooling ribs, end caps and clips, the two rows of
// diodes on their strips behind a clear cover, the steel wires it hangs in and its lead to the wall
function ledBatten(add, glass, x, y, z) {
  const l = 1.86, w = .15, top = y - .1, white = { rough: .35 }
  add(soft(w, .034, l, .01), 0xeceeed, { x, y: top - .034, z }, 'plain', white)
  for (let i = -3; i <= 3; i++) add(slab(.004, .012, l - .16), 0xc3c9cc, { x: x + i * .017, y: top, z }, 'brushed')
  add(slab(w - .022, .003, l - .05), 0xf6f6f2, { x, y: top - .038, z }, 'plain', { rough: .25 })
  for (const s of [-1, 1]) {
    add(slab(.017, .0022, l - .1), 0xdfe2df, { x: x + s * .034, y: top - .0402, z }, 'plain', { rough: .4 })
    for (let i = 0; i < 46; i++) add(slab(.0085, .0018, .0085), 0xe2c65a, { x: x + s * .034, y: top - .042, z: z + (i - 22.5) * .0385 }, 'plain', { rough: .2 })
    // the end caps, and the clips that hold the cover
    add(soft(w + .008, .064, .026, .008), 0xd5d9da, { x, y: top - .062, z: z + s * (l / 2 + .006) }, 'plain', white); add(soft(.05, .012, .004, .002), 0x8d9498, { x, y: top - .036, z: z + s * (l / 2 + .02) }, 'plain')
    for (const k of [-.5, .06, .62]) add(soft(.01, .034, .03, .003), STEEL, { x: x + s * (w / 2 + .001), y: top - .044, z: z + k }, 'brushed')
    // the wires, from a ring on the housing up to its hook in the roof's ridge board
    const wz = z + s * .62, up = HOME_LAYOUT.garage.h + HOME_LAYOUT.garage.rise - .3
    add(soft(.05, .006, .03, .002), STEEL, { x, y: top + .012, z: wz }, 'brushed'); add(new THREE.TorusGeometry(.009, .0022, 6, 14), STEEL, { x, y: top + .026, z: wz }, 'brushed')
    add(rod([x, top + .034, wz], [x, up, wz], .0016, 5), 0x9aa2a7, {}, 'brushed'); add(drum(.012, .012, .008, 12), STEEL, { x, y: up - .006, z: wz }, 'brushed')
  }
  // the cover: a shallow trough of clear plastic
  const trough = []
  for (let i = 0; i <= 10; i++) { const k = -HALF + i / 10 * Math.PI; trough.push([Math.sin(k) * (w / 2 - .004), -.036 - Math.pow(Math.cos(k), .6) * .024]) }
  glass.push(piece(cloth(10, 1, (u, v) => { const p = trough[Math.round(u * 10)]; return [x + p[0], top + p[1], z + (.5 - v) * l] }), 0xf2f6f6, {}, 'plain', { rough: .2 }))
  // the driver, the gland, and the lead along the tie beam to the wall and down it
  add(soft(.07, .03, .2, .006), 0xf1f2f0, { x, y: top + .012, z: z - .2 }, 'plain', white); add(drum(.009, .009, .02, 12).rotateX(HALF), 0x26292b, { x, y: top + .028, z: z - .32 })
  const tie = HOME_LAYOUT.garage.z0 + 2.6, wall = HOME_LAYOUT.garage.x1 - .28
  add(pipe([[x, top + .028, z - .3], [x, top + .05, z - .42], [x + .02, y + .15, tie + .1], [x + .12, y + .155, tie]], .0045, 26, 7), 0xe4e6e4, {}, 'plain', white); add(rod([x + .12, y + .155, tie], [wall, y + .155, tie], .0045, 7), 0xe4e6e4, {}, 'plain', white)
  add(rod([wall, y + .16, tie], [wall, 1.36, tie], .0045, 7), 0xe4e6e4, {}, 'plain', white); add(soft(.03, .085, .085, .006), 0xf1f2f0, { x: wall + .008, y: 1.28, z: tie }, 'plain', white); add(soft(.012, .05, .036, .003), 0xfafaf7, { x: wall - .01, y: 1.297, z: tie, rz: .08 }, 'plain', { rough: .25 })
}

// ---------- the bicycle and the mower ----------
function bicycle(add, x, z, y0) {
  // side on along z, leaning a little to the wall
  const R = .33, front = z + .54, back = z - .5, hub = y0 + R + .02, crank = [x, hub - .05, z - .06], seat = [x + .055, hub + .5, z - .2], head = [x + .05, hub + .48, z + .37], teal = 0x2f7a68, tube = { rough: .25 }
  const bar = (a, b, q, c = teal, surf = 'plain', o = tube) => add(rod(a, b, q, 10), c, {}, surf, o)
  for (const wz of [front, back]) {
    add(new THREE.TorusGeometry(R, .017, 10, 44).rotateY(HALF), 0x222427, { x: x + .01, y: hub, z: wz }, 'plain', { rough: .85 }); add(new THREE.TorusGeometry(R - .02, .008, 8, 44).rotateY(HALF), STEEL, { x: x + .01, y: hub, z: wz }, 'brushed'); bar([x - .04, hub, wz], [x + .06, hub, wz], .016, STEEL, 'brushed')
    for (let i = 0; i < 28; i++) { const a = i * TAU / 28, b = a + (i % 2 ? .5 : -.5); add(rod([x + .01 + (i % 4 < 2 ? .025 : -.025), hub + Math.sin(b) * .018, wz + Math.cos(b) * .018], [x + .01, hub + Math.sin(a) * (R - .02), wz + Math.cos(a) * (R - .02)], .0011, 3), 0xd5dade, {}, 'brushed') }
    add(pipe([.25, .8, 1.4, 2, 2.6].map(a => [x + .012, hub + Math.sin(a) * (R + .03), wz + Math.cos(a) * (R + .03)]), .012, 20, 6), teal, {}, 'plain', tube)
  }
  bar(crank, seat, .014); bar(crank, [head[0], head[1] - .1, head[2] + .02], .016); bar([seat[0], seat[1] - .06, seat[2] + .01], head, .014); for (const s of [-.035, .035]) { bar([x + s, hub, back], crank, .008); bar([x + s, hub, back], [seat[0], seat[1] - .05, seat[2]], .007); bar([x + s, hub, front], [head[0], head[1] - .12, head[2] + .03], .01) }
  bar([head[0], head[1] - .12, head[2] + .03], [head[0], head[1] + .12, head[2] - .03], .017); bar(seat, [seat[0] + .01, seat[1] + .12, seat[2] - .03], .011, STEEL, 'brushed')
  add(pillow(.15, .26, .06, 8), 0x5a3826, { x: seat[0] + .01, y: seat[1] + .11, z: seat[2] - .04 }, 'plain', { rough: .5 })
  const hy = head[1] + .2, hz = head[2] - .05; bar([head[0], head[1] + .1, head[2] - .03], [head[0], hy, hz], .012, STEEL, 'brushed'); add(pipe([[head[0] - .27, hy + .05, hz - .16], [head[0] - .22, hy + .05, hz - .02], [head[0], hy, hz + .03], [head[0] + .12, hy + .05, hz - .02], [head[0] + .16, hy + .05, hz - .16]], .011, 26, 8), STEEL, {}, 'brushed'); for (const s of [-.27, .16]) add(rod([head[0] + s, hy + .05, hz - .16], [head[0] + s, hy + .048, hz - .28], .016, 10), 0x5a3826)
  add(ring(.09, .006, 30, 6).rotateZ(HALF), STEEL, { x: x - .045, y: crank[1], z: crank[2] }, 'brushed'); bar([x - .06, crank[1], crank[2]], [x - .06, crank[1] - .15, crank[2] + .06], .008, STEEL, 'brushed'); add(soft(.09, .02, .06, .006), 0x222427, { x: x - .1, y: crank[1] - .165, z: crank[2] + .06 }); for (const s of [-1, 1]) bar([x - .045, crank[1] + s * .088, crank[2]], [x - .03, hub + s * .03, back], .0035, 0x55595c, 'brushed')
  add(turned([[0, 0], [.13, 0], [.17, .2], [.16, .2], [.122, .01], [0, .01]], 22), 0xb58d58, { x: head[0] - .02, y: hy - .16, z: hz + .22, sz: .8 }, 'wicker'); add(new THREE.CylinderGeometry(.03, .035, .06, 14).rotateX(HALF), STEEL, { x: head[0], y: head[1] + .02, z: head[2] + .1 }, 'brushed')
}
// A petrol mower, its nose towards +z: a pressed steel deck on four wheels, the engine with its cowl, starter and silencer,
// the folding handle with its bail and cables, and the grass bag. place: HOME_LAYOUT.mower, the floor it takes up
function mower(add, { x, z: middle, d }, y0) {
  const z = middle + d / 2 - .42, PAINT = 0xb5281c, BLACK = 0x1f2224, GREY = 0x3a3f43, glossy = { rough: .22 }, matt = { rough: .5 }
  // the deck: its skirt drawn out wide round the blade, rolled at the lower edge, a raised ring where the engine sits
  const deck = turned([[.268, 0], [.274, .006], [.268, .014], [.262, .02], [.258, .085], [.246, .108], [.222, .12], [.19, .124], [.178, .142], [.15, .148], [0, .148]], 44)
  add(deck, PAINT, { x, y: y0 + .055, z, sz: 1.16 }, 'plain', glossy)
  add(turned([[.255, 0], [.24, .1], [0, .1]], 36), 0x26292b, { x, y: y0 + .06, z, sz: 1.15 }, 'plain', matt)
  add(soft(.4, .1, .22, .035), PAINT, { x, y: y0 + .065, z: z - .29 }, 'plain', glossy); add(soft(.44, .04, .1, .015), PAINT, { x, y: y0 + .12, z: z + .235 }, 'plain', glossy)
  // the side chute with its flap, a pinstripe and the maker's plate
  add(soft(.05, .07, .2, .012), BLACK, { x: x + .275, y: y0 + .068, z: z + .02, rz: .25 }, 'plain', matt); add(rod([x + .268, y0 + .143, z - .08], [x + .268, y0 + .143, z + .12], .005, 8), STEEL, {}, 'brushed')
  add(ring(.2235, .0022, 48, 5), CREAM, { x, y: y0 + .176, z, sz: 1.16 }, 'plain', matt); add(soft(.12, .022, .004, .002), CREAM, { x, y: y0 + .131, z: z + .287 }, 'plain', matt); add(soft(.104, .012, .004, .002), 0x23508a, { x, y: y0 + .136, z: z + .2885 }, 'plain', matt)
  // the wheels: ribbed tyres, spoked hubs with a cap, and a lever for the height at each
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const R = b < 0 ? .1 : .088, wx = x + a * .285, wz = z + b * .255 - (b < 0 ? .06 : 0), wy = y0 + R
    add(turned([[R - .03, -.022], [R - .006, -.022], [R, -.014], [R, .014], [R - .006, .022], [R - .03, .022]], 34).rotateZ(HALF), BLACK, { x: wx, y: wy, z: wz }, 'plain', { rough: .85 })
    for (let i = 0; i < 26; i++) { const k = i * TAU / 26; add(slab(.036, .004, .007), 0x17191a, { x: wx, y: wy + Math.cos(k) * (R - .0015), z: wz + Math.sin(k) * (R - .0015), rx: k }, 'plain', { rough: .9 }) }
    add(turned([[0, -.012], [R - .032, -.012], [R - .028, .016], [R - .036, .018], [R - .042, .008], [.03, .004], [.026, .016], [0, .018]], 30).rotateZ(-a * HALF), 0xe3e0d6, { x: wx, y: wy, z: wz }, 'plain', { rough: .35 })
    for (let i = 0; i < 6; i++) { const k = i * TAU / 6; add(slab(.004, R - .058, .012).translate(0, .024, 0), 0xc9c6bc, { x: wx + a * .009, y: wy, z: wz, rx: k }, 'plain', { rough: .4 }) }
    add(drum(.011, .011, .012, 6).rotateZ(-a * HALF), STEEL, { x: wx + a * .016, y: wy, z: wz }, 'brushed'); add(rod([wx - a * .05, wy, wz], [wx, wy, wz], .008, 8), STEEL, {}, 'brushed')
    add(bevel(.006, .15, .024, .002), GREY, { x: x + a * .252, y: wy - .02, z: wz, rx: b * -.35 }, 'sheet'); add(orb(.014, 2), BLACK, { x: x + a * .252, y: wy + .115, z: wz - b * .052 }, 'plain', matt)
  }
  // the engine: block with cooling fins, the cowl with its starter's grille, the fuel cap, air filter, plug and silencer
  const ey = y0 + .2
  add(drum(.088, .098, .03, 28), GREY, { x, y: ey, z }, 'plain', matt); add(soft(.17, .075, .17, .012), 0x9aa0a3, { x, y: ey + .02, z: z + .015 }, 'brushed', { rough: .5 })
  for (let i = 0; i < 7; i++) add(bevel(.12, .004, .08, .001), 0xaab0b3, { x, y: ey + .03 + i * .0105, z: z + .115 }, 'brushed', { rough: .45 })
  add(turned([[0, 0], [.106, 0], [.114, .01], [.112, .062], [.1, .083], [.082, .09], [.078, .098], [.064, .102], [0, .102]], 36), BLACK, { x, y: ey + .085, z, sz: 1.12 }, 'plain', { rough: .32 })
  for (let i = 0; i < 24; i++) { const k = i * TAU / 24; add(slab(.026, .003, .005), 0x4b5054, { x: x + Math.cos(k) * .045, y: ey + .1865, z: z + Math.sin(k) * .05, ry: -k }, 'plain', matt) }
  add(drum(.026, .028, .007, 24), PAINT, { x, y: ey + .186, z }, 'plain', glossy); add(ring(.066, .003, 36, 6), STEEL, { x, y: ey + .187, z, sz: 1.1 }, 'brushed')
  add(soft(.05, .02, .02, .008), BLACK, { x: x + .085, y: ey + .15, z: z - .1 }, 'plain', matt)
  add(soft(.09, .07, .1, .018), 0x2c3033, { x: x - .115, y: ey + .06, z: z + .01 }, 'plain', matt); add(drum(.024, .024, .018, 20), BLACK, { x: x - .118, y: ey + .13, z: z + .01 }, 'plain', matt); for (let i = 0; i < 12; i++) { const k = i * TAU / 12; add(slab(.004, .016, .004), 0x31363a, { x: x - .118 + Math.cos(k) * .024, y: ey + .131, z: z + .01 + Math.sin(k) * .024 }, 'plain', matt) }
  add(soft(.07, .085, .11, .014), 0x2c3033, { x: x + .122, y: ey + .03, z: z + .03 }, 'plain', matt); for (let i = 0; i < 6; i++) add(slab(.002, .05, .006), 0x121314, { x: x + .1575, y: ey + .045, z: z + .03 + (i - 2.5) * .014 }, 'plain')
  add(soft(.11, .055, .05, .012), 0x8b8f90, { x, y: ey + .035, z: z + .17 }, 'brushed', { rough: .55 }); for (let i = 0; i < 5; i++) add(slab(.012, .03, .002), 0x2a2d2f, { x: x + (i - 2) * .019, y: ey + .048, z: z + .1955 }, 'plain')
  add(drum(.008, .009, .035, 10).rotateX(HALF), 0xf2efe6, { x: x + .055, y: ey + .1, z: z + .13 }, 'plain', { rough: .2 }); add(pipe([[x + .055, ey + .1, z + .168], [x + .06, ey + .125, z + .18], [x + .09, ey + .13, z + .14], [x + .1, ey + .1, z + .09]], .0045, 18, 7), BLACK, {}, 'plain', matt)
  // the handle: two tubes bolted to the deck, folded over at the wing nuts, up to a bar in foam with the bail before it
  const low = z - .3, top = [z - .96, y0 + .98], knee = [z - .56, y0 + .5], tube = { rough: .28 }
  for (const s of [-1, 1]) {
    const hx = x + s * .2
    add(bevel(.012, .075, .07, .003), GREY, { x: hx + s * .012, y: y0 + .135, z: low }, 'sheet'); add(pipe([[hx, y0 + .165, low], [hx, y0 + .27, low - .06], [hx, knee[1] + .03, knee[0] - .025]], .0115, 20, 10), BLACK, {}, 'plain', tube)
    add(drum(.012, .012, .03, 6).rotateZ(HALF), STEEL, { x: hx + .028, y: knee[1], z: knee[0] }, 'brushed'); for (const k of [-1, 1]) add(soft(.012, .03, .012, .004), BLACK, { x: hx + s * .034, y: knee[1] - .015 + k * .016, z: knee[0] + k * .01 }, 'plain', matt)
  }
  const bar = q => [[x - .2, knee[1] - .05, knee[0] + .035], [x - .2, knee[1] + .02, knee[0] - .025], [x - .2, top[1] - .06, top[0] + .05], [x - .19, top[1] - .012, top[0] + .012], [x - .16, top[1], top[0]]].map(p => q < 0 ? p : [2 * x - p[0], p[1], p[2]])
  add(pipe([...bar(-1), ...bar(1).reverse()], .0118, 80, 10), BLACK, {}, 'plain', tube)
  add(rod([x - .16, top[1], top[0]], [x + .16, top[1], top[0]], .0175, 14), 0x2b2e31, {}, 'rough', { relief: .6 }); add(rod([x - .2, y0 + .74, z - .76], [x + .2, y0 + .74, z - .76], .008, 8), BLACK, {}, 'plain', tube)
  add(pipe([[x - .212, top[1] - .1, top[0] + .085], [x - .206, top[1] - .02, top[0] + .055], [x - .17, top[1] + .018, top[0] + .04], [x + .17, top[1] + .018, top[0] + .04], [x + .206, top[1] - .02, top[0] + .055], [x + .212, top[1] - .1, top[0] + .085]], .005, 60, 8), PAINT, {}, 'plain', glossy)
  // the throttle's box and lever, the cables down to the engine, the starter's cord in its guide on the handle
  add(soft(.045, .08, .05, .01), BLACK, { x: x + .2, y: y0 + .8, z: z - .8, rx: -.7 }, 'plain', matt); add(rod([x + .212, y0 + .85, z - .79], [x + .222, y0 + .9, z - .765], .005, 8), STEEL, {}, 'brushed'); add(orb(.012, 2), PAINT, { x: x + .223, y: y0 + .905, z: z - .763 }, 'plain', glossy)
  for (const [k, c] of [[.012, BLACK], [-.008, GREY]]) add(pipe([[x + .2 + k, y0 + .79, z - .79], [x + .19 + k, y0 + .52, z - .55], [x + .185, y0 + .33, z - .33], [x + .13 + k, y0 + .29, z - .14], [x + .1, y0 + .28 + k, z - .04]], .0038, 44, 6), c, {}, 'plain', matt)
  add(pipe([[x + .085, y0 + .36, z - .1], [x + .13, y0 + .46, z - .3], [x + .188, y0 + .6, z - .63]], .0022, 16, 5), 0xe8e4d8, {}, 'weave'); add(soft(.02, .018, .085, .007), BLACK, { x: x + .182, y: y0 + .61, z: z - .635, rx: .7 }, 'plain', matt)
  // the grass bag: cloth over a wire frame, sagging, its hard top with a grip and the stitched name
  const bag = (u, v) => {
    const k = u * TAU, c = Math.cos(k), s = Math.sin(k), e = p => Math.sign(p) * Math.abs(p) ** .45, wide = .185 + .02 * Math.sin(v * Math.PI), sag = .02 * Math.sin(v * Math.PI) * (s < 0 ? 1.6 : .3)
    return [x + e(c) * wide, y0 + .235 + v * .035 + e(s) * (.125 + .02 * v) - sag, z - .37 - v * .45 + .006 * Math.sin(k * 5 + v * 9)]
  }
  add(cloth(36, 12, bag), 0x34383b, {}, 'weave', { relief: 1.6 }); add(cloth(36, 3, (u, v) => { const p = bag(u, 1); return [x + (p[0] - x) * (1 - v), y0 + .27 + (p[1] - y0 - .27) * (1 - v), p[2] - .03 * Math.sin(v * HALF)] }), 0x34383b, {}, 'weave', { relief: 1.6 })
  for (const v of [.02, .98]) add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => new THREE.Vector3(...bag(i / 24, v))), true), 60, .0055, 6, true), STEEL, {}, 'brushed')
  add(soft(.36, .022, .44, .01), PAINT, { x, y: y0 + .375, z: z - .59, rx: .1 }, 'plain', glossy); add(pipe([[x - .06, y0 + .4, z - .59], [x - .05, y0 + .43, z - .59], [x + .05, y0 + .43, z - .59], [x + .06, y0 + .4, z - .59]], .008, 18, 8), BLACK, {}, 'plain', matt)
  add(slab(.14, .034, .002), CREAM, { x, y: y0 + .25, z: z - .851 }, 'weave')
}
