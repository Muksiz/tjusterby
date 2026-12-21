// The bathroom and the sauna (issues #416, #425), added to the interior's lists (interior.js).
import * as THREE from 'three/webgpu'
import { bevel, cloth, drum, frame, leaf, orb, piece, pillow, pipe, ring, rod, slab, soft, turned } from './pieces.js'
import { fern, herb } from './greenery.js'
import { HOME_LAYOUT } from '../../world/homeplan.js'
import { rng } from '../../world/geo.js'

const F = HOME_LAYOUT.house.floorY, HALF = Math.PI / 2
const OAK = 0xc4965f, OAK_DARK = 0x86603c, ASPEN = 0xe3c08d, CEDAR = 0xa8713f
const CERAMIC = 0xf6f5f0, CHROME = 0xd3d8db, COPPER = 0xc67a4e, IRON = 0x2b2d30, SAGE = 0x7f967f, CREAM = 0xefe7d8

// a towel hung over a bar along `along` ('x' or 'z') at (x, y, z)
function towel(o, along, x, y, z, w, front, back, color, gap = .02) {
  o.add(cloth(10, 24, (u, v) => {
    const s = v * (front + back), over = s < back ? -1 : 1, d = Math.abs(s - back), k = Math.min(1, d / .025)
    const off = over * gap * Math.sin(k * HALF) * (1 + .25 * Math.sin(u * 9) * d), at = (u - .5) * w, fall = y + .012 - Math.max(0, d - .012) - (1 - Math.cos(k * HALF)) * .01
    return along === 'x' ? [x + at, fall, z + off] : [x + off, fall, z + at]
  }, .006), color, {}, 'wool', { relief: 1.1, scale: .5 })
}

export function furnishWetRooms(o) {
  const { add } = o, { sauna, bathroom } = HOME_LAYOUT, wall = bathroom.z1 - .125, r = rng(63)

  // ---------- the bathroom ----------
  // toilet, its back to the north wall
  const tx = -2.2, gloss = { rough: .12 }
  add(soft(.36, .36, .16, .035, 4), CERAMIC, { x: tx, y: F + .4, z: wall - .09 }, 'plain', gloss); add(soft(.385, .035, .185, .014), CERAMIC, { x: tx, y: F + .76, z: wall - .09 }, 'plain', gloss)
  add(drum(.026, .026, .007, 24), CHROME, { x: tx, y: F + .795, z: wall - .09 }, 'brushed')
  add(turned([[0, 0], [.115, 0], [.12, .015], [.098, .1], [.11, .2], [.165, .31], [.186, .37], [.186, .395], [.15, .395], [.135, .34], [.07, .24], [0, .21]], 40), CERAMIC, { x: tx, y: F, z: wall - .38, sz: 1.24 }, 'plain', gloss)
  add(soft(.22, .36, .22, .05), CERAMIC, { x: tx, y: F + .02, z: wall - .2 }, 'plain', gloss)
  add(turned([[.115, 0], [.19, 0], [.197, .008], [.19, .02], [.125, .022], [.115, .012]], 40), 0xfbfaf6, { x: tx, y: F + .396, z: wall - .38, sz: 1.24 }, 'plain', gloss)
  add(drum(.188, .19, .016, 40), 0xfbfaf6, { x: tx, y: F + .42, z: wall - .185, sz: 1.2, rx: -HALF + .16 }, 'plain', gloss)
  add(drum(.055, .055, .002, 20), 0xa9c8cf, { x: tx, y: F + .232, z: wall - .39 }, 'plain', { rough: .04 })
  // paper on its holder, a spare tower, a brush
  const px = -1.7, pz = wall - .5
  add(rod([-1.49, F + .68, pz], [-1.62, F + .68, pz], .007, 10), CHROME, {}, 'brushed'); add(rod([-1.56, F + .68, pz - .075], [-1.56, F + .68, pz + .075], .006, 10), CHROME, {}, 'brushed')
  add(new THREE.CylinderGeometry(.052, .052, .1, 24).rotateX(HALF), 0xfaf8f2, { x: -1.56, y: F + .655, z: pz }, 'plaster'); add(slab(.002, .1, .098), 0xfaf8f2, { x: -1.612, y: F + .56, z: pz }, 'plaster')
  for (let i = 0; i < 3; i++) add(turned([[.02, 0], [.052, 0], [.054, .006], [.054, .094], [.052, .1], [.02, .1]], 22), 0xfaf8f2, { x: px + .02, y: F + .012 + i * .101, z: wall - .1 }, 'plaster')
  add(turned([[0, 0], [.045, 0], [.05, .1], [.04, .11], [.012, .115], [.006, .32], [0, .33]], 18), 0x3b4246, { x: tx + .3, y: F + .012, z: wall - .1 }, 'plain', { rough: .4 })

  // the vanity: oak drawers on the wall, a stone bowl, a round mirror ringed with light
  const vx = -3.55, vz = wall - .235, vt = F + .8
  add(bevel(.92, .4, .44, .006), OAK, { x: vx, y: vt - .43, z: vz }, 'wood', { grain: 'x' }); add(soft(.96, .03, .47, .01), 0x3f464b, { x: vx, y: vt - .03, z: vz }, 'slate', { rough: .3 })
  for (const s of [0, 1]) { add(slab(.88, .19, .004), 0x3b2a1c, { x: vx, y: vt - .425 + s * .197, z: vz - .221 }); add(bevel(.89, .186, .018, .004), 0xcb9c64, { x: vx, y: vt - .424 + s * .197, z: vz - .23 }, 'wood', { grain: 'x' }); add(bevel(.2, .012, .02, .004), 0x2f3336, { x: vx, y: vt - .26 + s * .197, z: vz - .245 }, 'brushed') }
  add(turned([[0, 0], [.1, 0], [.13, .015], [.185, .09], [.195, .125], [.188, .128], [.175, .09], [.11, .024], [0, .018]], 40), 0xe9e6de, { x: vx, y: vt, z: vz }, 'plain', { rough: .2 }); add(drum(.016, .016, .004, 16), CHROME, { x: vx, y: vt + .018, z: vz }, 'brushed')
  add(pipe([[vx, vt, wall - .04], [vx, vt + .24, wall - .04], [vx, vt + .285, wall - .075], [vx, vt + .285, wall - .16], [vx, vt + .26, wall - .185]], .01, 26, 12), CHROME, {}, 'brushed'); add(rod([vx + .01, vt + .1, wall - .04], [vx + .065, vt + .12, wall - .04], .006, 10), CHROME, {}, 'brushed')
  const my = F + 1.42
  o.lit(new THREE.TorusGeometry(.325, .008, 8, 56), 0xfff3d8, { x: vx, y: my, z: wall - .012 }); add(drum(.315, .315, .014, 56).rotateX(-HALF), IRON, { x: vx, y: my, z: wall - .004 }); add(new THREE.CircleGeometry(.312, 56).rotateY(Math.PI), 0xe8eef0, { x: vx, y: my, z: wall - .02 }, 'plain', { rough: .02, metal: 1, relief: 0 })
  add(turned([[0, 0], [.028, 0], [.03, .006], [.03, .09], [.01, .1], [.01, .12]], 18), 0x7a4a22, { x: vx + .33, y: vt, z: wall - .1 }, 'plain', { rough: .15 }); add(rod([vx + .33, vt + .12, wall - .1], [vx + .33, vt + .135, wall - .14], .004, 6), IRON)
  add(turned([[0, 0], [.03, 0], [.032, .08], [.028, .08], [.026, .008], [0, .008]], 18), 0x9db0a2, { x: vx + .38, y: vt, z: wall - .22 }, 'plain', { rough: .3 }); for (const [s, c] of [[-1, 0xc0643f], [1, 0x3b5c72]]) add(rod([vx + .38, vt + .01, wall - .22], [vx + .38 + s * .02, vt + .17, wall - .21], .003, 6), c)
  herb(o.parts, o.leaves, vx - .34, vt, vz + .05, 1.05, 41, 0x5f9a63, CREAM)
  for (let i = 0; i < 3; i++) add(soft(.36, .055, .24, .024), [CREAM, SAGE, CREAM][i], { x: vx - .18, y: F + .012 + i * .053, z: vz + .04 }, 'wool')
  add(turned([[0, 0], [.13, 0], [.16, .26], [.148, .26], [.12, .02], [0, .02]], 26), 0xb58d58, { x: vx + .28, y: F + .012, z: vz + .04 }, 'wicker')

  // towels on hooks and a rail by the sauna, a mat, a stool with a sponge
  add(rod([-1.55, F + 1.32, -3.42], [-1.55, F + 1.32, -2.88], .009, 12), CHROME, {}, 'brushed'); for (const z of [-3.4, -2.9]) add(rod([-1.5, F + 1.32, z], [-1.55, F + 1.32, z], .009, 10), CHROME, {}, 'brushed')
  towel(o, 'z', -1.555, F + 1.32, -3.15, .4, .62, .5, SAGE)
  add(cloth(14, 18, (u, v) => [-2.75 + (u - .5) * .52, F + .014 + .006 * Math.sin(u * 11 + v * 5) ** 2, -2.62 + (v - .5) * .8], .012), 0xe9e0cf, {}, 'wool', { relief: 2 })
  const sx = -4.18, sz = -2.42
  add(soft(.32, .03, .26, .012), 0xb98654, { x: sx, y: F + .4, z: sz }, 'wood'); for (const a of [-1, 1]) for (const b of [-1, 1]) add(rod([sx + a * .13, F + .01, sz + b * .1], [sx + a * .1, F + .4, sz + b * .08], .012, 10, .016), 0xa06f42, {}, 'wood')
  add(soft(.11, .06, .08, .025), 0xe0b75a, { x: sx + .05, y: F + .43, z: sz }, 'soil'); add(turned([[0, 0], [.03, 0], [.03, .12], [.012, .14], [.012, .16], [0, .165]], 18), 0x54757a, { x: sx - .08, y: F + .43, z: sz + .03 }, 'plain', { rough: .25 })

  // the shower: a clear screen on a chrome track, a rain head on its riser, a slot drain
  o.pane(slab(1.3, 2.05, .008), 0xdcf0f2, { x: -3.9, y: F + .03, z: -2.76 })
  add(bevel(1.32, .025, .025, .004), CHROME, { x: -3.9, y: F + .012, z: -2.76 }, 'brushed'); add(rod([-3.25, F + .03, -2.76], [-3.25, F + 2.1, -2.76], .011, 12), CHROME, {}, 'brushed'); add(rod([-4.0, F + 2.08, -2.76], [-3.22, F + 2.08, -2.76], .011, 12), CHROME, {}, 'brushed')
  const hx = -3.78, hz = -3.53
  add(pipe([[hx, F + .95, hz], [hx, F + 1.9, hz], [hx, F + 2.0, hz + .03], [hx, F + 2.02, hz + .14], [hx, F + 2.02, hz + .28], [hx, F + 1.98, hz + .31]], .011, 40, 12), CHROME, {}, 'brushed')
  add(turned([[0, 0], [.135, 0], [.137, .006], [.12, .014], [.03, .022], [.016, .04], [0, .04]], 44), CHROME, { x: hx, y: F + 1.94, z: hz + .31 }, 'brushed'); for (let i = 0; i < 30; i++) { const a = i * 2.4, q = .022 * Math.sqrt(i); add(drum(.003, .003, .003, 5), 0x3a3f43, { x: hx + Math.cos(a) * q, y: F + 1.938, z: hz + .31 + Math.sin(a) * q }) }
  add(soft(.26, .05, .05, .018), CHROME, { x: hx, y: F + .93, z: hz }, 'brushed'); for (const s of [-1, 1]) add(drum(.021, .024, .04, 18).rotateZ(-s * HALF), CHROME, { x: hx + s * .13, y: F + .955, z: hz }, 'brushed')
  add(pipe([[hx + .03, F + .93, hz + .01], [hx + .1, F + .55, hz + .05], [hx + .17, F + .8, hz + .05], [hx + .1, F + 1.38, hz + .04]], .007, 40, 8), 0xb7bec2, {}, 'brushed'); add(rod([hx + .1, F + 1.38, hz + .04], [hx + .06, F + 1.54, hz + .07], .011, 12), CHROME, {}, 'brushed'); add(drum(.036, .03, .018, 20), CHROME, { x: hx + .056, y: F + 1.535, z: hz + .078, rx: 1.1 }, 'brushed')
  add(bevel(.7, .006, .07, .002), 0x9aa1a5, { x: -3.85, y: F + .012, z: -3.4 }, 'brushed', { grain: 'x' }); for (let i = 0; i < 16; i++) add(slab(.03, .002, .008), 0x24282b, { x: -4.16 + i * .041, y: F + .017, z: -3.4 })
  add(bevel(.3, .014, .1, .004), OAK_DARK, { x: -3.42, y: F + 1.08, z: -3.52 }, 'wood'); for (let i = 0; i < 3; i++) add(turned([[0, 0], [.025, 0], [.026, .1 + i * .02], [.01, .12 + i * .02], [.01, .14 + i * .02], [0, .14 + i * .02]], 16), [0xe9e2d2, 0x8fa893, 0x54757a][i], { x: -3.52 + i * .075, y: F + 1.094, z: -3.52 }, 'plain', { rough: .28 })
  // a fern hung in the damp
  fern(o.parts, o.leaves, -2.75, F + 1.86, -2.05, .95, 11); for (let i = 0; i < 3; i++) { const a = i * 2.09; add(rod([-2.75 + Math.cos(a) * .1, F + 2.0, -2.05 + Math.sin(a) * .1], [-2.75, F + 2.62, -2.05], .003, 4), 0xe5dcc6, {}, 'weave') }

  // ---------- the sauna ----------
  const cx = (sauna.x0 + sauna.x1) / 2, w = sauna.x1 - sauna.x0 - .3
  for (const [y, z0, n] of [[.46, -4.4, 4], [.92, -4.86, 6]]) {
    for (let i = 0; i < n; i++) add(soft(w, .03, .092, .009, 1), i % 3 === 1 ? 0xdab47e : ASPEN, { x: cx, y: F + y, z: z0 - i * .102 }, 'wood', { rough: .7 })
    add(bevel(w, .09, .026), ASPEN, { x: cx, y: F + y - .092, z: z0 + .035 }, 'wood', { rough: .7 })
    for (const x of [sauna.x0 + .3, cx, sauna.x1 - .32]) { add(bevel(.045, .06, n * .102), 0xc99a62, { x, y: F + y - .06, z: z0 - (n - 1) * .051 }, 'wood'); add(bevel(.05, y - .05, .05), 0xc99a62, { x, y: F + .02, z: z0 - .03 }, 'wood') }
  }
  for (let i = 0; i < 3; i++) add(soft(w - .1, .075, .02, .008, 1), CEDAR, { x: cx, y: F + 1.2 + i * .11, z: -5.52 + i * .012 }, 'wood'); for (const x of [-4.1, -3, -1.95]) add(bevel(.04, .36, .03), CEDAR, { x, y: F + 1.18, z: -5.55 }, 'wood')
  o.lit(slab(w - .2, .012, .014), 0xffb357, { x: cx, y: F + .845, z: -4.86 })
  // the stove: a cage of steel bars filled with stones, a rail round it
  const { x: kx, z: kz } = sauna.kiuas
  add(soft(.44, .4, .44, .02), 0x3a3d40, { x: kx, y: F + .06, z: kz }, 'sheet', { rough: .5 }); for (const a of [-1, 1]) for (const b of [-1, 1]) add(drum(.018, .018, .08, 8), IRON, { x: kx + a * .17, y: F, z: kz + b * .17 })
  for (const y of [.47, .6, .74]) o.parts.push(...frame(.47, .47, .012, .012, 0x4a4e52, { x: kx, y: F + y, z: kz, rx: HALF }, 'brushed', { rough: .45 }))
  for (let i = -5; i <= 5; i++) for (const s of [-1, 1]) { add(rod([kx + i * .044, F + .44, kz + s * .23], [kx + i * .044, F + .76, kz + s * .23], .0045, 6), 0x4a4e52, {}, 'brushed', { rough: .45 }); add(rod([kx + s * .23, F + .44, kz + i * .044], [kx + s * .23, F + .76, kz + i * .044], .0045, 6), 0x4a4e52, {}, 'brushed', { rough: .45 }) }
  for (let k = 2; k < 6; k++) for (let i = k < 4 ? 8 : 0; i < 16; i++) { const a = i * 2.4 + k, q = .052 * Math.sqrt(i + .3) * (k === 5 ? .75 : 1), s = r.range(.8, 1.2); add(orb(.046, 1), [0x565b60, 0x44484c, 0x6a6c6c][(i + k) % 3], { x: kx + Math.cos(a) * q, y: F + .48 + k * .062, z: kz + Math.sin(a) * q, sx: s, sy: s * .72, sz: s * 1.1, ry: a, rz: r.range(-.5, .5) }, 'stone') }
  o.lit(slab(.36, .01, .36), 0xff5a1f, { x: kx, y: F + .63, z: kz })
  for (const s of [0, 1]) { const at = s ? { x: kx + .36, z: kz + .02 } : { x: kx + .02, z: kz + .34 }; add(soft(s ? .035 : .74, .05, s ? .72 : .035, .012), ASPEN, { ...at, y: F + .74 }, 'wood') }
  for (const [x, z] of [[kx + .36, kz + .34], [kx + .36, kz - .3]]) add(bevel(.045, .79, .045, .008), 0xc99a62, { x, y: F + .01, z }, 'wood')
  // a coopered bucket with its ladle, a whisk of birch twigs, the thermometer, a cushion and a lantern shade
  const bx = -2.0, bz = -4.52, by = F + .49
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; add(bevel(.044, .2, .013, .003), i % 3 ? 0xd9b27a : 0xc99a62, { x: bx + Math.cos(a) * .105, y: by, z: bz + Math.sin(a) * .105, ry: HALF - a }, 'wood') }
  for (const y of [.035, .155]) add(ring(.114, .005, 32, 6), COPPER, { x: bx, y: by + y, z: bz }, 'brushed'); add(drum(.1, .1, .004, 24), 0x7fa9b4, { x: bx, y: by + .15, z: bz }, 'plain', { rough: .05 })
  add(pipe([[bx - .11, by + .19, bz], [bx - .07, by + .3, bz], [bx + .07, by + .3, bz], [bx + .11, by + .19, bz]], .006, 20, 8), 0x9a6a3e, {}, 'wood'); add(rod([bx + .02, by + .1, bz + .02], [bx + .17, by + .36, bz + .08], .007, 8), 0xc99a62, {}, 'wood'); add(turned([[0, 0], [.03, .004], [.042, .03], [.039, .03], [.028, .008], [0, .006]], 20), COPPER, { x: bx + .01, y: by + .13, z: bz + .015 }, 'brushed')
  for (let i = 0; i < 34; i++) {
    const a = r.range(-.45, .45), l = r.range(.2, .36), b = r.range(-.4, .4), from = [-1.6, F + 1.55, -4.55], to = [-1.62 - Math.abs(b) * .12, F + 1.55 - Math.cos(a) * l, -4.55 + Math.sin(a) * l]
    if (i % 2) add(rod(from, to, .0022, 4), 0x6a4a30, {}, 'bark'); o.leaves.push(piece(leaf('oval', .06, .04, { seg: 3, droop: .4 }), i % 3 ? 0x5c8544 : 0x779a50, { x: to[0], y: to[1], z: to[2], ry: r.range(0, 6), rz: r.range(-1.4, -.3) }, 'leaf', { own: true }))
  }
  add(drum(.02, .02, .14, 10), 0xe5dcc6, { x: -1.6, y: F + 1.52, z: -4.55 }, 'weave')
  add(turned([[0, 0], [.085, 0], [.09, .008], [.085, .024], [.072, .026], [.07, .016], [0, .016]], 32).rotateZ(HALF), CEDAR, { x: -1.56, y: F + 1.62, z: -5.05 }, 'wood'); add(drum(.07, .07, .002, 28).rotateZ(HALF), 0xf5ecd8, { x: -1.577, y: F + 1.62, z: -5.05 }); add(rod([-1.582, F + 1.62, -5.05], [-1.582, F + 1.655, -5.0], .002, 4), 0xb03a2a)
  add(pillow(.36, .28, .1, 10), 0xe9e0cf, { x: -2.05, y: F + .95, z: -5.25, rx: -.5 }, 'weave'); add(cloth(12, 20, (u, v) => { const z = -5.3 + v * .62; return [-3.2 + (u - .5) * .46, F + .953 + .003 * Math.sin(u * 20 + v * 7) - Math.max(0, z + 4.83) * 1.15, Math.min(z, -4.805)] }, .005), 0xd9cdb6, {}, 'weave', { relief: 1.5 })
}
