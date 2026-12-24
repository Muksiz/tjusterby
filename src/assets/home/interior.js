// The rooms of the player's A-frame, furnished piece by piece (issues #416, #425): the bedroom under its oil
// painting, the lounge with its wood stove, the hall, the kitchen and the table. wetrooms.js has the bathroom and the
// sauna, greenery.js the plants. Everything solid is one mesh, everything that lets light through another; the
// pictures on the walls follow the catalogue (world/home/homeart.js).
import * as THREE from 'three/webgpu'
import { Fn, mix, positionLocal, renderGroup, sin, smoothstep, texture, uniform, uv, vec2, vec3, vec4 } from 'three/tsl'
import { contactShadows } from './finish.js'
import { fern, fig, herb, branches, monstera, pothos, snake } from './greenery.js'
import { bevel, cloth, drum, Foliage, frame, join, orb, piece, pillow, pipe, ring, rod, slab, soft, spread, startPieces, turned, underRoof } from './pieces.js'
import { createSurfaces } from './surfaces.js'
import { furnishWetRooms } from './wetrooms.js'
import { HOME_LAYOUT, homeClockHour } from '../../world/home/homeplan.js'
import { PAINTINGS, PRINTS, PRINT_SPOTS, homeArt } from '../../world/home/homeart.js'
import { rng } from '../../world/geo.js'

const OAK = 0xc4965f, OAK_DARK = 0x86603c, WALNUT = 0x6b4730
const SAGE = 0x7f967f, SAGE_DARK = 0x5d7562
const CREAM = 0xefe7d8, LINEN = 0xe2d8c5, TERRA = 0xc0643f, OCHRE = 0xd29c3e
const IRON = 0x2b2d30, CHROME = 0xd3d8db, BRASS = 0xcfa456, COPPER = 0xc67a4e, CERAMIC = 0xf3f1ea
const BOOKS = [TERRA, 0x3b5c72, OCHRE, SAGE_DARK, 0x8a4236, CREAM, 0x4c6b58, 0x7a5a70, 0x2f3f52, 0xb9a27c]

const F = HOME_LAYOUT.house.floorY
const HALF = Math.PI / 2, TAU = Math.PI * 2

// the rows of things the rooms are made of
function lists() {
  const o = { parts: [], leaves: [], glass: [], glow: [] }
  o.add = (geo, color, xf, surf, opts) => { o.parts.push(piece(geo, color, xf, surf, opts)) }
  o.pane = (geo, color, xf) => { o.glass.push(piece(geo, color, xf, 'plain', { rough: .05 })) }
  o.lit = (geo, color, xf) => { o.glow.push(piece(geo, color, xf)) }
  return o
}
// a cup, bowl or vase from its outline, hollow
export const vessel = (outer, wall = .004, seg = 24) => turned([...outer, ...outer.slice().reverse().map(([r, y], i) => [Math.max(0, r - wall), i === outer.length - 1 ? y + wall : y])], seg)
export const cupShape = (r, h) => vessel([[0, 0], [r * .82, 0], [r * .96, h * .12], [r, h * .55], [r, h]], .0035, 20)
export function mug(o, x, y, z, color, a = 0, r = .041) {
  o.add(cupShape(r, .092), color, { x, y, z }, 'plain', { rough: .28 })
  o.add(drum(r * .92, r * .92, .002, 16), 0x3a2217, { x, y: y + .078, z }, 'plain', { rough: .12 })
  o.add(new THREE.TorusGeometry(.027, .0055, 7, 14, Math.PI).rotateZ(-HALF), color, { x: x + Math.cos(a) * r * .95, y: y + .048, z: z - Math.sin(a) * r * .95, ry: a }, 'plain', { rough: .28 })
}
function book(o, x, y, z, w, h, d, color, xf = {}) {
  // lying: covers and a block of pages
  o.add(bevel(w, h, d, .002), color, { x, y, z, ...xf }, 'weave', { rough: .7, relief: .5 })
  o.add(slab(w * .98, h * .7, d * .97), 0xf1e9d8, { x: x + w * .015 * Math.cos(xf.ry ?? 0), y: y + h * .15, z: z - w * .015 * Math.sin(xf.ry ?? 0), ...xf }, 'rough', { relief: .3, grain: 'z' })
}
// a row of standing books along z from za, their spines at x facing dir
function shelfOfBooks(o, x, y, za, zb, dir, seed, tall = .24) {
  const r = rng(seed)
  for (let z = za; z < zb;) {
    const t = r.range(.016, .042), h = tall * r.range(.72, 1), d = r.range(.12, .165), lean = r() < .07 ? .16 : 0
    if (z + t > zb) break
    const color = BOOKS[Math.floor(r() * BOOKS.length)]
    o.add(bevel(d, h, t * .94, .003), color, { x: x - dir * d / 2, y, z: z + t / 2 + lean * h / 2, rx: lean }, 'weave', { rough: .62, relief: .4 })
    if (r() < .6) for (const k of [.16, .8]) o.add(slab(.002, .008, t * .8), r() < .5 ? BRASS : CREAM, { x: x + dir * .0006, y: y + h * k, z: z + t / 2 }, 'plain')
    z += t + lean * h
  }
}

// ---------- the bedroom ----------
function bedroom(o) {
  const { bed, painting, dogBed, bowl } = HOME_LAYOUT, { add } = o, { x: bx, z: bz, w, d } = bed, r = rng(31)
  // a sheepskin by the bed: a ragged outline, higher in the middle
  add(cloth(14, 20, (u, v) => {
    const a = u * 2 - 1, b = v * 2 - 1, wide = .36 * (1 + .12 * Math.sin(b * 5) - .3 * b * b * b * b) + .02 * Math.sin(b * 31)
    return [bx - w / 2 - .52 + a * wide, F + .006 + .032 * (1 - a * a) * (1 - b ** 4), bz + .5 + b * .62 + .03 * Math.sin(a * 9)]
  }), 0xf3ecdf, {}, 'wool', { relief: 2.4, scale: .6 })
  // the frame: side boards on tapered legs, a slatted headboard with a softened rail
  for (const s of [-1, 1]) add(bevel(.04, .19, d + .08, .008), OAK, { x: bx + s * (w / 2 + .03), y: F + .15, z: bz }, 'wood')
  add(bevel(w + .1, .19, .04, .008), OAK, { x: bx, y: F + .15, z: bz + d / 2 + .03 }, 'wood')
  add(slab(w, .03, d), OAK_DARK, { x: bx, y: F + .2, z: bz }, 'wood')
  for (const s of [-1, 1]) for (const t of [-1, 1]) add(drum(.032, .022, .17, 12), OAK_DARK, { x: bx + s * (w / 2 - .02), y: F, z: bz + t * (d / 2 - .05) }, 'wood')
  const hz = bz - d / 2 - .02
  add(soft(w + .16, .075, .05, .022), OAK, { x: bx, y: F + 1.1, z: hz }, 'wood')
  add(bevel(w + .06, .06, .035), OAK, { x: bx, y: F + .42, z: hz }, 'wood')
  for (let i = 0; i <= 17; i++) add(bevel(i % 17 ? .034 : .055, i % 17 ? .66 : 1.12, i % 17 ? .022 : .045, .007), OAK, { x: bx - w / 2 + i * w / 17, y: F + (i % 17 ? .45 : 0), z: hz }, 'wood')
  add(slab(w + .02, .9, .012), OAK_DARK, { x: bx, y: F + .2, z: hz - .016 }, 'wood')
  // mattress, sheet, and a duvet that has been slept under
  add(soft(w - .04, .22, d - .04, .06), 0xf4f0e8, { x: bx, y: F + .23, z: bz }, 'weave', { relief: .5 })
  const top = F + .47, wrinkle = (p, q) => .011 * Math.sin(p * 7 + q * 3) + .008 * Math.sin(p * 3 - q * 9 + 1.7) + .006 * Math.sin(p * 17 + q * 5)
  const drape = (z0, z1, over, y, hang, lift = 1) => (u, v) => {
    const half = w / 2 + .02, all = half + hang, p = (u * 2 - 1) * all, q = z0 + (z1 - z0) * v, out = Math.max(0, Math.abs(p) - half + .05)
    const fall = Math.min(1, out / .1), side = Math.sign(p), foot = Math.max(0, q - (bz + d / 2 - .06)), down = Math.max(0, out - .05), droop = foot > 0 ? Math.min(foot, .4) : 0
    const x = out ? side * (half - .05 + .075 * Math.sin(fall * HALF) + .016 * Math.sin(q * 13 + side)) : p
    return [bx + x + side * (y - top) * (out ? .6 : 0), y + wrinkle(p, q) * lift - (1 - Math.cos(fall * HALF)) * .06 - Math.max(down, droop * .9) + over * Math.sin(v * Math.PI) * .02, Math.min(q, bz + d / 2 + .035 + .012 * Math.sin(p * 11)) ]
  }
  add(cloth(34, 30, drape(bz - .48, bz + d / 2 + .26, 1, top + .035, .24), .02), 0xf6f2ea, {}, 'weave', { relief: .7 })
  add(cloth(34, 6, drape(bz - .62, bz - .3, 2, top + .052, .2), .02), SAGE, {}, 'weave', { relief: .7 })
  add(cloth(34, 10, drape(bz + .34, bz + .86, 0, top + .068, .33), .012), TERRA, {}, 'wool', { relief: 1.1 })
  // the throw's tassels
  for (const s of [-1, 1]) for (let i = 0; i < 22; i++) { const z = bz + .35 + i * .0235; add(rod([bx + s * (w / 2 + .05), top - .25, z], [bx + s * (w / 2 + .052), top - .325, z + r.range(-.006, .006)], .0028, 4), TERRA, {}, 'wool') }
  for (const s of [-1, 1]) {
    add(pillow(.78, .5, .2, 12), 0xf8f5ee, { x: bx + s * .47, y: top - .01, z: bz - .85, rx: .55, rz: s * .03 }, 'weave', { relief: .6 })
    add(pillow(.68, .44, .19, 12), s < 0 ? LINEN : 0xf8f5ee, { x: bx + s * .44, y: top + .05, z: bz - .66, rx: .8, ry: s * .08 }, 'weave', { relief: .6 })
  }
  add(pillow(.52, .32, .16, 12), 0x8a5a44, { x: bx + .03, y: top + .04, z: bz - .42, rx: .95, ry: -.1 }, 'wool', { relief: .9 })
  // nightstands: a drawer over an open shelf
  for (const s of [-1, 1]) {
    const x = s < 0 ? 1.4 : 3.86, z = -5.36, nw = s < 0 ? .34 : .42
    for (const y of [0, .16, .47]) add(bevel(nw, .025, .36), OAK, { x, y: F + .05 + y, z }, 'wood', { grain: 'x' })
    for (const k of [-1, 1]) add(bevel(.022, .44, .36), OAK, { x: x + k * (nw / 2 - .011), y: F + .06, z }, 'wood')
    for (const k of [-1, 1]) for (const l of [-1, 1]) add(drum(.014, .01, .07, 8), OAK_DARK, { x: x + k * (nw / 2 - .04), y: F, z: z + l * .14 }, 'wood')
    add(bevel(nw - .055, .14, .02, .005), 0xcfa26a, { x, y: F + .355, z: z + .175 }, 'wood', { grain: 'x' })
    add(slab(nw - .05, .15, .01), 0x4a3524, { x, y: F + .35, z: z + .16 }, 'plain')
    add(orb(.011, 2), BRASS, { x, y: F + .425, z: z + .195 }, 'brushed')
    const y = F + .545
    add(turned([[0, 0], [.05, 0], [.055, .01], [.07, .06], [.062, .12], [.02, .17], [.012, .2], [0, .2]], 26), s < 0 ? 0xe4d6bd : SAGE_DARK, { x: x - s * .03, y, z: z - .06 }, 'plain', { rough: .3 })
    o.lit(turned([[.125, .19], [.085, .36]], 26), 0xffefd0, { x: x - s * .03, y, z: z - .06 })
    book(o, x + s * .02, F + .235, z, nw * .55, .03, .2, s < 0 ? 0x3b5870 : 0x8c3b2e, { ry: .1 })
    book(o, x + s * .02, F + .265, z, nw * .5, .022, .18, OCHRE, { ry: -.12 })
    // (the art catalogue on the left one: buildCatalog)
    if (s > 0) { add(drum(.045, .045, .035, 20), BRASS, { x: x + .1, y: y + .012, z: z + .08, rx: HALF - .2 }, 'brushed'); add(drum(.038, .038, .002, 20), CREAM, { x: x + .1, y: y + .018, z: z + .116, rx: HALF - .2 }) }
  }
  // the dresser along the low wall: six drawers with shadow gaps
  const X = 4.27, Z = -2.25
  add(bevel(.5, .66, 1.4, .008), OAK, { x: X, y: F + .12, z: Z }, 'wood')
  add(soft(.54, .03, 1.46, .012), 0xcfa26a, { x: X, y: F + .78, z: Z }, 'wood')
  for (const k of [-1, 1]) for (const l of [-1, 1]) add(drum(.024, .016, .13, 10), OAK_DARK, { x: X + k * .19, y: F, z: Z + l * .62 }, 'wood')
  for (let i = 0; i < 3; i++) for (const k of [-1, 1]) {
    const y = F + .15 + i * .208, z = Z + k * .345
    add(slab(.004, .2, .67), 0x3f2c1d, { x: X - .251, y, z }, 'plain'); add(bevel(.022, .19, .66, .006), 0xcb9c64, { x: X - .262, y: y + .005, z }, 'wood')
    for (const m of [-1, 1]) add(orb(.013, 2), BRASS, { x: X - .285, y: y + .1, z: z + m * .17 }, 'brushed')
  }
  add(vessel([[0, 0], [.05, 0], [.085, .06], [.08, .13], [.035, .19], [.032, .23], [.042, .25]], .004, 26), 0x9db0a2, { x: X, y: F + .81, z: Z - .45 }, 'plain', { rough: .35 })
  branches(o.parts, o.leaves, X, F + 1.0, Z - .45, .45, 12)
  o.parts.push(...frame(.2, .26, .02, .016, OAK_DARK, { x: X + .1, y: F + .945, z: Z + .3, ry: -HALF + .3, rx: 0 }))
  add(slab(.17, .23, .004), 0x8fa9b5, { x: X + .1, y: F + .83, z: Z + .3, ry: -HALF + .3 }, 'plain')
  add(vessel([[0, 0], [.07, .004], [.09, .022]], .003), BRASS, { x: X - .05, y: F + .81, z: Z + .02 }, 'brushed')

  // the painting's stepped walnut and gilt frame, a brass light over it
  const { x: px, y: py, z: pz, w: pw, h: ph } = painting
  for (const [grow, t, depth, color, surf, rough] of [[.17, .05, .034, WALNUT, 'wood', .35], [.09, .028, .05, 0x5a3a26, 'wood', .35], [.04, .022, .04, BRASS, 'brushed', .28]]) {
    o.parts.push(...frame(pw + grow, ph + grow, t, depth, color, { x: px, y: py, z: pz + depth / 2 - .02 }, surf, { rough }, .007))
  }
  add(rod([px - .32, py + ph / 2 + .13, pz + .21], [px + .32, py + ph / 2 + .13, pz + .21], .017, 14), BRASS, {}, 'brushed')
  add(pipe([[px, py + ph / 2 + .06, pz], [px, py + ph / 2 + .19, pz + .05], [px, py + ph / 2 + .2, pz + .16], [px, py + ph / 2 + .135, pz + .21]], .007, 14, 8), BRASS, {}, 'brushed')
  o.lit(slab(.58, .006, .014), 0xffe9b5, { x: px, y: py + ph / 2 + .111, z: pz + .208 })

  // the dog's bed: round, a soft middle in a ring of long fluff, and its bowl of water on a mat
  const { x: dx, z: dz, r: dr } = dogBed, fluff = new Foliage(), q = rng(57)
  add(turned([[0, 0], [dr * .84, 0], [dr * .9, .03], [dr * .86, .07], [dr * .6, .085], [0, .075]], 40), 0xe0d1bb, { x: dx, y: F, z: dz }, 'wool', { relief: 1.6, scale: .6 })
  add(new THREE.TorusGeometry(dr - .1, .082, 12, 44).rotateX(HALF), 0xe6d8c4, { x: dx, y: F + .085, z: dz }, 'wool', { relief: 2, scale: .6 })
  for (let i = 0; i < 6400; i++) {
    // (tufts standing out of the ring all round, and lying short over the middle)
    const a = q.range(0, TAU), rim = i % 4, b = q.range(-.5, Math.PI + .25), ca = Math.cos(a), sa = Math.sin(a), out = Math.cos(b), up = Math.sin(b)
    if (rim) {
      const at = dr - .1 + out * .08, l = q.range(.035, .062), tx = q.range(-.45, .45), ty = q.range(-.4, .3)
      const vx = ca * out - sa * tx, vz = sa * out + ca * tx, vy = up + ty, n = Math.hypot(vx, vy, vz) || 1
      fluff.add(dx + ca * at, F + .085 + up * .078, dz + sa * at, vx / n, vy / n, vz / n, l, .013, [0xeee3d2, 0xe2d3bd, 0xf6eee2][i % 3], q.range(.78, 1.06), ca * out * .7, Math.max(.2, up), sa * out * .7)
    } else {
      const at = (dr - .16) * Math.sqrt(q()), c = q.range(0, TAU)
      fluff.add(dx + ca * at, F + .078, dz + sa * at, Math.cos(c) * .8, .6, Math.sin(c) * .8, .03, .011, i % 8 ? 0xe9dcc8 : 0xdccbb2, q.range(.9, 1.1), 0, 1, 0)
    }
  }
  o.leaves.push(fluff.geometry())
  add(soft(.6, .012, .5, .006), 0xb39468, { x: bowl.x, y: F, z: bowl.z }, 'wicker')
  add(turned([[0, 0], [.19, 0], [.2, .008], [.168, .088], [.158, .092], [.148, .084], [.135, .03], [0, .026]], 32), 0x2a6470, { x: bowl.x, y: F + .012, z: bowl.z }, 'plain', { rough: .22 })
  add(ring(.163, .006, 32, 8), CREAM, { x: bowl.x, y: F + .101, z: bowl.z }, 'plain', { rough: .25 })
  add(drum(.145, .145, .002, 28), 0x9cc6d2, { x: bowl.x, y: F + .08, z: bowl.z }, 'plain', { rough: .04, metal: .5 })
}

// ---------- the lounge ----------
function lounge(o) {
  const { add } = o, r = rng(77)
  // the sofa faces +x, to the television
  const sx = 1.38, sz = 3.25
  add(soft(.88, .17, 2.24, .05), SAGE_DARK, { x: sx, y: F + .14, z: sz }, 'weave')
  for (const a of [-1, 1]) for (const b of [-1, 1]) add(drum(.026, .017, .15, 12), OAK_DARK, { x: sx + a * .36, y: F, z: sz + b * 1.0, rz: a * -.08 }, 'wood')
  add(soft(.2, .62, 2.24, .085, 4), SAGE_DARK, { x: sx - .35, y: F + .2, z: sz, rz: .06 }, 'weave')
  for (const a of [-1, 1]) add(soft(.86, .4, .17, .08, 4), SAGE_DARK, { x: sx + .01, y: F + .2, z: sz + a * 1.07 }, 'weave')
  for (let i = -1; i <= 1; i++) {
    const z = sz + i * .652
    add(soft(.68, .17, .645, .062, 4), SAGE, { x: sx + .1, y: F + .295 + (i ? 0 : .006), z }, 'weave')
    // (piping round the seat, a button in each back cushion)
    const p = [[.4, -.3], [.4, .3], [-.2, .3], [-.2, -.3]].map(([a, b]) => new THREE.Vector3(sx + .06 + a * .93, F + .455, z + b * .97))
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, true, 'catmullrom', .12), 40, .0055, 5, true), SAGE_DARK, {}, 'weave')
    add(pillow(.6, .47, .24, 12, .05), SAGE, { x: sx - .27, y: F + .66, z, rz: -HALF + .22, rx: 0, ry: 0, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -HALF + .24)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, HALF, 0))) }, 'weave')
  }
  const lean = (yaw, tip) => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, -HALF + tip, 'YXZ')).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, HALF, 0)))
  add(pillow(.44, .44, .16, 12), OCHRE, { x: sx - .1, y: F + .64, z: sz + .72, q: lean(-.25, .4) }, 'wool', { relief: .6, scale: .4 })
  add(pillow(.42, .42, .15, 12), TERRA, { x: sx - .08, y: F + .63, z: sz - .78, q: lean(.3, .42) }, 'weave')
  add(pillow(.36, .36, .14, 12), CREAM, { x: sx + .04, y: F + .6, z: sz - .6, q: lean(.15, .55) }, 'wool')
  // a knitted throw over the arm and down its side
  add(cloth(12, 26, (u, v) => {
    const s = v * 1.16, z0 = sz + .72, reach = [[0, F + .474, z0], [.24, F + .49, z0 + .24], [.33, F + .625, z0 + .28], [.5, F + .63, z0 + .43], [.6, F + .52, z0 + .465], [1.16, F + .06, z0 + .475]]
    let k = 0
    while (k < reach.length - 2 && s > reach[k + 1][0]) k++
    const a = reach[k], b = reach[k + 1], t = (s - a[0]) / (b[0] - a[0]), wave = .008 * Math.sin(u * 19 + v * 5)
    return [sx - .02 + (u - .5) * .52 + v * .05, a[1] + (b[1] - a[1]) * t + wave * (1 - Math.min(1, v * 1.2)), a[2] + (b[2] - a[2]) * t + wave * 1.3 * v]
  }, .012), 0xe9dfcc, {}, 'wool', { relief: 1.8, scale: 1.4 })
  for (let i = 0; i < 24; i++) { const x = sx - .22 + i * .0225; add(rod([x, F + .07, sz + 1.196], [x + r.range(-.008, .008), F + .012, sz + 1.2], .0032, 4), 0xe9dfcc, {}, 'wool') }

  // the coffee table: a rounded top, a shelf of slats, magazines and small things
  const tx = 2.7, tz = 3.25, top = F + .43
  add(soft(.66, .036, 1.22, .016), OAK, { x: tx, y: top - .036, z: tz }, 'wood', { rough: .36 })
  for (const a of [-1, 1]) for (const b of [-1, 1]) add(rod([tx + a * .27, F, tz + b * .54], [tx + a * .22, top - .03, tz + b * .47], .014, 12, .021), OAK_DARK, {}, 'wood')
  for (let i = -3; i <= 3; i++) add(bevel(.05, .014, .98, .004), OAK, { x: tx + i * .068, y: F + .16, z: tz }, 'wood')
  for (const b of [-1, 1]) add(bevel(.46, .022, .03), OAK_DARK, { x: tx, y: F + .14, z: tz + b * .47 }, 'wood')
  for (let i = 0; i < 4; i++) add(bevel(.21, .008, .28, .002), BOOKS[(i * 3 + 1) % 10], { x: tx + .02 - i * .008, y: F + .174 + i * .008, z: tz + .2, ry: .1 - i * .13 }, 'plain', { rough: .35 })
  book(o, tx - .03, top, tz + .34, .23, .035, .31, 0x35566d, { ry: .15 })
  book(o, tx - .02, top + .035, tz + .34, .2, .028, .27, 0xb45a3c, { ry: -.1 })
  add(turned([[0, 0], [.13, 0], [.15, .016], [.146, .02], [.125, .008], [0, .008]], 32), 0x8a6240, { x: tx + .04, y: top, z: tz - .3 }, 'wood', { rough: .4 })
  mug(o, tx - .16, top, tz - .02, 0xe8e2d6, 2.4)
  add(drum(.026, .026, .075, 18), 0xf5ecd8, { x: tx + .08, y: top + .012, z: tz - .28 }, 'plain', { rough: .5 })
  o.pane(cupShape(.04, .1), 0xf3f8f8, { x: tx + .08, y: top + .01, z: tz - .28 })
  herb(o.parts, o.leaves, tx - .02, top + .008, tz - .34, .8, 3, 0x6a9468, CREAM)
  // reading glasses left on the book
  for (const s of [-1, 1]) { add(new THREE.TorusGeometry(.019, .0017, 6, 18), 0x2b2320, { x: tx - .02 + s * .024, y: top + .083, z: tz + .37, rx: -.25 }, 'plain', { rough: .2 }); add(rod([tx - .02 + s * .042, top + .085, tz + .37], [tx - .02 + s * .03, top + .067, tz + .27], .0014, 4), 0x2b2320, {}, 'plain') }

  // walnut media bench with slatted sliding doors, the television, speakers, the record player
  const cx = 4.06, cz = 3.25, ct = F + .5
  add(bevel(.42, .32, 2.3, .008), WALNUT, { x: cx, y: F + .16, z: cz }, 'wood')
  add(soft(.45, .025, 2.36, .01), WALNUT, { x: cx, y: ct - .025, z: cz }, 'wood', { rough: .34 })
  for (const a of [-1, 1]) for (const b of [-1, 1]) add(rod([cx + a * .17, F, cz + b * 1.04], [cx + a * .15, F + .17, cz + b * .98], .012, 10, .02), OAK_DARK, {}, 'wood')
  add(slab(.004, .27, 2.22), 0x21160f, { x: cx - .212, y: F + .185, z: cz }, 'plain')
  for (let z = -1.09; z < 1.1; z += .0235) if (Math.abs(z) > .36) add(bevel(.018, .27, .0145, .003), 0x7a5237, { x: cx - .222, y: F + .185, z: cz + z }, 'wood')
  for (const y of [.2, .33]) add(slab(.006, .012, .68), WALNUT, { x: cx - .21, y: F + y, z: cz }, 'wood')
  add(soft(.24, .055, .42, .008), IRON, { x: cx, y: F + .345, z: cz - .08 }, 'plain', { rough: .3 }); add(soft(.03, .02, .012, .004), 0x9adcf0, { x: cx - .122, y: F + .36, z: cz + .02 }, 'plain')
  add(soft(.17, .013, .5, .005), 0x24272a, { x: cx, y: ct, z: cz }, 'brushed', { rough: .4 }); add(soft(.03, .1, .16, .01), 0x24272a, { x: cx + .03, y: ct, z: cz }, 'brushed', { rough: .4 })
  add(soft(.034, .775, 1.35, .009), 0x17191b, { x: cx + .01, y: ct + .075, z: cz }, 'plain', { rough: .3 })
  add(slab(.002, .737, 1.31), 0x050506, { x: cx - .0085, y: ct + .0945, z: cz }, 'plain', { rough: .1 }) // (switched off)
  add(soft(.05, .4, .8, .02), 0x202326, { x: cx + .035, y: ct + .2, z: cz }, 'plain', { rough: .5 })
  for (const s of [-1, 1]) {
    const z = cz + s * .93, fx = cx - .115
    add(bevel(.2, .33, .19, .008), 0x7a5237, { x: cx - .01, y: ct, z }, 'wood', { rough: .32 }); add(slab(.006, .31, .175), 0x1f2022, { x: fx, y: ct + .01, z }, 'weave')
    for (const [y, q] of [[.115, .066], [.245, .026]]) {
      add(turned([[q * .3, 0], [q * .85, .014], [q, .016], [q * 1.12, .012], [q * 1.12, 0]], 26).rotateZ(HALF), 0x2b2d30, { x: fx, y: ct + y, z }, 'plain', { rough: .5 })
      add(orb(q * .36, 2), y > .2 ? BRASS : 0x35383b, { x: fx - .003, y: ct + y, z, sx: .5 }, 'plain', { rough: .3, metal: y > .2 ? .8 : 0 })
    }
  }
  // (the record player on the crate's side of the bench, a record on it)
  const qz = 4.72, qy = F + .43
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) add(bevel(.38, .125, .016), OAK, { x: 4.1, y: F + .02 + k * .138, z: qz + s * .2 }, 'rough')
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) add(bevel(.016, .125, .4), OAK, { x: 4.1 + s * .185, y: F + .02 + k * .138, z: qz }, 'rough')
  for (let i = 0; i < 26; i++) add(slab(.31, .31 + (i * 7 % 3) * .006, .0055), BOOKS[(i * 7 + 2) % 10], { x: 4.1, y: F + .05, z: qz - .17 + i * .0128, rx: .03 }, 'plain', { rough: .4 })
  add(soft(.4, .012, .44, .005), OAK, { x: 4.1, y: qy, z: qz }, 'wood'); add(soft(.36, .055, .42, .01), WALNUT, { x: 4.1, y: qy + .012, z: qz }, 'wood', { rough: .3 })
  add(drum(.148, .148, .016, 40), 0xaeb4b8, { x: 4.09, y: qy + .068, z: qz - .04 }, 'brushed'); add(drum(.145, .145, .003, 40), 0x131315, { x: 4.09, y: qy + .084, z: qz - .04 }, 'brushed', { rough: .28, metal: .2 })
  add(drum(.049, .049, .0015, 24), TERRA, { x: 4.09, y: qy + .087, z: qz - .04 }); add(drum(.0035, .0035, .012, 8), CHROME, { x: 4.09, y: qy + .087, z: qz - .04 }, 'brushed')
  add(drum(.02, .022, .04, 14), CHROME, { x: 4.21, y: qy + .067, z: qz + .16 }, 'brushed'); add(pipe([[4.21, qy + .112, qz + .16], [4.17, qy + .113, qz + .08], [4.13, qy + .096, qz + .04]], .004, 12, 6), CHROME, {}, 'brushed')

  // the floor lamp: a brass stem from a heavy foot, a pleated shade
  const lx = 1.05, lz = 4.72
  add(turned([[0, 0], [.15, 0], [.155, .01], [.145, .022], [.03, .032], [.012, .05]], 32), BRASS, { x: lx, y: F, z: lz }, 'brushed'); add(rod([lx, F + .04, lz], [lx, F + 1.62, lz], .009, 12), BRASS, {}, 'brushed')
  o.lit(turned([[.235, 1.44], [.155, 1.76]], 40), 0xffefd0, { x: lx, y: F, z: lz })
  for (const [q, y] of [[.236, 1.44], [.156, 1.757]]) add(ring(q, .004, 40, 6), 0xd9c9a6, { x: lx, y: F + y, z: lz }, 'weave')
  add(rod([lx + .08, F + 1.46, lz], [lx + .08, F + 1.28, lz], .0015, 4), BRASS, {}, 'brushed'); add(orb(.008, 1), BRASS, { x: lx + .08, y: F + 1.275, z: lz }, 'brushed')

  // the stove: a drum of cast iron on a slate hearth, its door towards the room
  const kx = 3.9, kz = .35
  add(turned([[0, 0], [.66, 0], [.67, .008], [.665, .032], [.65, .038], [0, .038]], 40), 0x5a6168, { x: kx, y: F, z: kz }, 'slate')
  // (cast in three: a foot, a top, and between them the firebox, open behind its glass towards the room)
  const cast = { rough: .5, metal: .4, relief: .25 }, gap = .62
  add(turned([[0, .05], [.3, .05], [.32, .06], [.32, .2], [.335, .205], [.335, .225], [.32, .23], [.32, .36], [0, .36]], 44), IRON, { x: kx, y: F, z: kz }, 'stone', cast)
  add(turned([[0, .77], [.32, .77], [.32, .9], [.35, .91], [.355, .93], [.35, .955], [.3, .965], [0, .965]], 44), IRON, { x: kx, y: F, z: kz }, 'stone', cast)
  const wrap = (q, h) => new THREE.CylinderGeometry(q, q, h, 38, 1, true, Math.PI * 1.5 + gap, TAU - gap * 2).translate(0, h / 2, 0)
  add(wrap(.32, .41), IRON, { x: kx, y: F + .36, z: kz }, 'stone', cast); add(wrap(.275, .41), 0x6a574a, { x: kx, y: F + .36, z: kz }, 'brick', { rough: .95 })
  add(drum(.275, .275, .014, 30), 0x8d8780, { x: kx, y: F + .36, z: kz }, 'soil', { relief: 1.4 })
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + .5; add(drum(.022, .03, .05, 8), IRON, { x: kx + Math.cos(a) * .24, y: F + .03, z: kz + Math.sin(a) * .24 }, 'sheet') }
  add(ring(.12, .005, 28), 0x1c1d1f, { x: kx, y: F + .967, z: kz }, 'sheet')
  o.parts.push(...frame(.4, .44, .045, .035, 0x202225, { x: kx - .318, y: F + .56, z: kz, ry: HALF }, 'sheet', { rough: .45 }, .009))
  // (its glass is so clean that it isn't there: a pane before the flames would only grey them)
  for (const s of [-1, 1]) add(slab(.05, .41, .06), IRON, { x: kx - .29, y: F + .36, z: kz + s * .19 }, 'stone', cast)
  add(rod([kx - .35, F + .6, kz + .19], [kx - .385, F + .6, kz + .19], .008, 8), CHROME, {}, 'brushed'); add(rod([kx - .385, F + .52, kz + .19], [kx - .385, F + .66, kz + .19], .011, 12), CHROME, {}, 'brushed')
  add(bevel(.06, .05, .3, .008), 0x202225, { x: kx - .325, y: F + .265, z: kz }, 'sheet')
  // birch laid in a cross, charred underneath
  for (const [x, y, a] of [[-.1, .4, .12], [.02, .4, -.2], [-.05, .455, .75]]) { const l = .15, c = Math.cos(a) * l, d = Math.sin(a) * l; add(rod([kx + x - d, F + y, kz - c], [kx + x + d, F + y + .015, kz + c], .03, 9), 0x59483a, {}, 'bark') }
  // a kettle keeping warm, logs in a basket, the fire irons
  add(vessel([[0, 0], [.09, 0], [.105, .03], [.095, .1], [.05, .135]], .003, 28), COPPER, { x: kx + .06, y: F + .966, z: kz + .1 }, 'brushed'); add(turned([[0, 0], [.05, 0], [.03, .016], [.006, .02], [.01, .032], [0, .036]], 20), COPPER, { x: kx + .06, y: F + 1.1, z: kz + .1 }, 'brushed')
  add(pipe([[kx + .06, F + 1.02, kz + .19], [kx + .06, F + 1.05, kz + .24], [kx + .06, F + 1.1, kz + .26]], .011, 10, 8), COPPER, {}, 'brushed'); add(pipe([[kx + .06, F + 1.09, kz + .04], [kx + .06, F + 1.2, kz + .05], [kx + .06, F + 1.2, kz + .15], [kx + .06, F + 1.09, kz + .16]], .006, 14, 6), 0x2a2523, {}, 'plain')
  add(turned([[0, 0], [.2, 0], [.25, .12], [.24, .3], [.225, .3], [.225, .05], [0, .05]], 28), 0xb58d58, { x: 4.12, y: F, z: -.42 }, 'wicker')
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4, q = .045 * Math.sqrt(i) * 1.05, x = 4.12 + Math.cos(a) * q, z = -.42 + Math.sin(a) * q, h = .3 + (i * 5 % 4) * .035
    add(drum(.037, .037, h, 10), 0xe9e4d8, { x, y: F + .1, z, rx: Math.sin(a) * .1, rz: -Math.cos(a) * .1 }, 'bark'); add(drum(.032, .032, .004, 10), 0xd8b27c, { x: x + Math.cos(a) * .1 * (h - .01), y: F + .1 + h - .002, z: z + Math.sin(a) * .1 * h, rx: Math.sin(a) * .1, rz: -Math.cos(a) * .1 }, 'wood')
  }
  add(drum(.07, .08, .015, 18), IRON, { x: 4.36, y: F, z: .98 }, 'sheet'); add(rod([4.36, F, .98], [4.36, F + .62, .98], .007, 8), IRON, {}, 'sheet')
  for (let i = 0; i < 3; i++) { const a = i * 2.09, x = 4.36 + Math.cos(a) * .045, z = .98 + Math.sin(a) * .045; add(rod([x, F + .12, z], [x, F + .56, z], .0045, 6), IRON, {}, 'sheet'); add(orb(.012, 1), BRASS, { x, y: F + .565, z }, 'brushed'); add(i ? slab(.045, .07, .006) : drum(.024, .03, .08, 10), i ? IRON : 0x8d6a42, { x, y: F + .06, z }, i ? 'sheet' : 'wicker') }
}

// ---------- the hall ----------
function hall(o) {
  const { add } = o
  add(soft(1.1, .018, .64, .008), 0xa07d50, { x: -1.5, y: F + .004, z: 5.1 }, 'wicker', { relief: 1.5 })
  for (const s of [-1, 1]) add(slab(1.02, .002, .025), 0x5c4630, { x: -1.5, y: F + .022, z: 5.1 + s * .26 }, 'wicker')
  // a narrow console with a drawer, a round mirror over it
  const x = -3.5, z = 5.42
  add(soft(1.06, .03, .32, .01), OAK, { x, y: F + .76, z }, 'wood'); add(bevel(.98, .13, .28), OAK, { x, y: F + .63, z }, 'wood'); add(bevel(.42, .02, .26), OAK, { x, y: F + .2, z }, 'wood', { grain: 'x' })
  for (const s of [-1, 1]) { add(bevel(.45, .1, .014, .004), 0xcfa26a, { x: x + s * .24, y: F + .645, z: z - .142 }, 'wood'); add(orb(.011, 2), BRASS, { x: x + s * .24, y: F + .695, z: z - .158 }, 'brushed') }
  for (const a of [-1, 1]) for (const b of [-1, 1]) add(rod([x + a * .47, F, z + b * .11], [x + a * .45, F + .64, z + b * .11], .013, 10, .02), OAK_DARK, {}, 'wood')
  add(bevel(.94, .018, .24), OAK, { x, y: F + .2, z }, 'wood')
  add(turned([[.3, 0], [.335, 0], [.34, .012], [.335, .03], [.31, .034], [.3, .02]], 48).rotateX(-HALF), OAK_DARK, { x, y: F + 1.44, z: 5.685 }, 'wood', { rough: .35 })
  add(new THREE.CircleGeometry(.305, 48).rotateY(Math.PI), 0xe8eef0, { x, y: F + 1.44, z: 5.668 }, 'plain', { rough: .03, metal: 1, relief: 0 })
  add(vessel([[0, 0], [.05, .002], [.1, .03], [.115, .055]], .005, 26), 0xd8cbb2, { x: x + .3, y: F + .79, z }, 'plain', { rough: .35 })
  for (let i = 0; i < 3; i++) add(new THREE.TorusGeometry(.014, .002, 5, 14), i ? BRASS : CHROME, { x: x + .29 + i * .012, y: F + .815, z: z + i * .01 - .01, rx: 1.2, ry: i }, 'brushed')
  herb(o.parts, o.leaves, x - .34, F + .79, z, 1.05, 8, 0x4f8a4a, 0x7f9a94)
  for (const s of [-1, 1]) add(soft(.3, .15, .22, .02), s < 0 ? 0xb58d58 : 0xa67f4d, { x: x + s * .23, y: F + .22, z }, 'wicker')
  // wellingtons and walking boots on a tray
  add(soft(.62, .02, .32, .008), 0x3b4246, { x: -2.62, y: F, z: 5.5 }, 'plain')
  for (let p = 0; p < 2; p++) for (const s of [-1, 1]) {
    const bx = -2.76 + p * .28 + s * .058, tall = p ? .17 : .33, color = p ? 0x7a5232 : 0x3f5b42
    add(soft(.092, .075, .27, .034), color, { x: bx, y: F + .032, z: 5.47 }, 'plain', { rough: p ? .7 : .35 }); add(slab(.094, .02, .272), 0x24211f, { x: bx, y: F + .02, z: 5.47 }, 'plain')
    add(drum(.052, .046, tall, 16), color, { x: bx, y: F + .06, z: 5.555 }, 'plain', { rough: p ? .7 : .35 }); add(ring(.05, .006, 16, 6), p ? 0xc7a878 : 0x2f4532, { x: bx, y: F + .06 + tall, z: 5.555 }, p ? 'wool' : 'plain')
    if (p) for (let k = 0; k < 4; k++) add(rod([bx - .025, F + .1 + k * .026, 5.49 + k * .004], [bx + .025, F + .105 + k * .026, 5.49 + k * .004], .0025, 4), OCHRE, {}, 'weave')
  }
  // the coat stand: a parka, a scarf, a hat
  const hx = -3.92, hz = 4.72
  add(turned([[0, 0], [.17, 0], [.175, .012], [.05, .04], [.022, .06], [.019, 1.5], [.03, 1.53], [0, 1.57]], 20), OAK_DARK, { x: hx, y: F, z: hz }, 'wood', { grain: 'y' })
  for (let i = 0; i < 4; i++) { const a = i * HALF + .4; add(pipe([[hx, F + 1.36, hz], [hx + Math.cos(a) * .09, F + 1.37, hz + Math.sin(a) * .09], [hx + Math.cos(a) * .13, F + 1.45, hz + Math.sin(a) * .13]], .009, 10, 6), OAK_DARK, {}, 'wood') }
  add(cloth(30, 12, (u, v) => {
    const a = u * Math.PI * 2, w = v < .1 ? .06 + v * 1.2 : .18 + (v - .1) * .06, fold = 1 + .08 * Math.sin(a * 5 + v * 2) * v
    return [hx + .1 + Math.cos(a) * w * .55 * fold, F + 1.4 - v * .74, hz - .06 + Math.sin(a) * w * fold]
  }), 0x42604a, {}, 'weave', { relief: .8 })
  for (const s of [-1, 1]) add(pipe([[hx + .1, F + 1.3, hz - .06 + s * .15], [hx + .13, F + 1.05, hz - .06 + s * .215], [hx + .15, F + .8, hz - .06 + s * .2]], .05, 14, 10), 0x42604a, {}, 'weave')
  add(pipe([[hx + .02, F + 1.36, hz - .15], [hx + .11, F + 1.38, hz - .06], [hx + .02, F + 1.36, hz + .03]], .045, 12, 8), 0xb7a68a, {}, 'wool')
  for (const s of [-1, 1]) add(cloth(5, 14, (u, v) => [hx - .1 + s * .03 + .01 * Math.sin(v * 9 + s), F + 1.4 - v * (.62 + s * .08), hz + .07 + (u - .5) * .14 + s * .02], .01), OCHRE, {}, 'wool')
  add(turned([[0, .13], [.06, .125], [.09, .08], [.1, .01], [.095, 0], [.085, .01], [0, .1]], 24), TERRA, { x: hx, y: F + 1.52, z: hz }, 'wool', { relief: 1.4 })
  // a low bookcase under the slope
  const bx = -4.27, bz = 3.78, W = 1.2
  for (const y of [.03, .36, .68, .98]) add(bevel(.3, .024, W), OAK, { x: bx, y: F + y, z: bz }, 'wood')
  for (const s of [-1, 0, 1]) add(bevel(.3, .97, .024), OAK, { x: bx, y: F + .02, z: bz + s * (W / 2 - .012) }, 'wood')
  add(slab(.01, .95, W - .02), 0x9c7448, { x: bx - .14, y: F + .03, z: bz }, 'wood')
  for (let i = 0; i < 3; i++) for (const s of [0, 1]) if (i !== 1 || s) shelfOfBooks(o, bx + .125, F + .055 + i * .325, bz - W / 2 + .035 + s * W / 2, bz - .03 + s * W / 2 - (i === 2 && s ? .2 : 0), 1, 40 + i * 2 + s, .27)
  add(vessel([[0, 0], [.06, 0], [.1, .07], [.07, .15], [.045, .17]], .005), 0x54757a, { x: bx, y: F + .385, z: bz - .4 }, 'plain', { rough: .25 }); add(soft(.17, .12, .2, .02), 0xb58d58, { x: bx + .02, y: F + .385, z: bz - .16 }, 'wicker')
  add(orb(.085, 3), 0x5f8fa6, { x: bx, y: F + 1.12, z: bz + .4 }, 'plain', { rough: .3 }); add(new THREE.TorusGeometry(.1, .004, 6, 30), BRASS, { x: bx, y: F + 1.12, z: bz + .4, ry: .5 }, 'brushed'); add(turned([[0, 0], [.06, 0], [.055, .012], [.01, .02], [.008, .036]], 20), BRASS, { x: bx, y: F + 1.004, z: bz + .4 }, 'brushed')
  for (let i = 0; i < 3; i++) book(o, bx, F + 1.004 + i * .03, bz - .28, .17, .029, .24, BOOKS[i * 3], { ry: i * .12 })
  pothos(o.parts, o.leaves, bx + .02, F + 1.0, bz + .06, null, .55, .9, 17)
  add(vessel([[0, 0], [.07, 0], [.085, .12], [.08, .13]], .006), CREAM, { x: bx + .02, y: F + 1.004, z: bz + .06 }, 'plain', { rough: .35 })
}

// ---------- the kitchen and the table ----------
function kitchen(o) {
  const { add } = o, kx = -4.15, face = kx + .33, za = -.4, zb = 2.76, top = F + .9
  // carcass on a recessed plinth, then its fronts from the fridge to the end
  add(slab(.58, .78, zb - za), SAGE_DARK, { x: kx, y: F + .1, z: (za + zb) / 2 }, 'plain'); add(slab(.5, .1, zb - za - .06), 0x2c302d, { x: kx, y: F, z: (za + zb) / 2 }, 'plain')
  add(bevel(.62, .88, .022), SAGE, { x: kx + .01, y: F, z: zb }, 'plain', { rough: .45 })
  const pull = (y, z, w) => { add(rod([face + .035, y, z - w / 2], [face + .035, y, z + w / 2], .0055, 10), BRASS, {}, 'brushed'); for (const s of [-1, 1]) add(rod([face, y, z + s * (w / 2 - .015)], [face + .035, y, z + s * (w / 2 - .015)], .004, 6), BRASS, {}, 'brushed') }
  const front = (z, w, y, h) => {
    // a frame round a sunken panel
    add(slab(.01, h, w), SAGE, { x: face - .013, y: F + y, z }, 'plain', { rough: .42 })
    const t = Math.min(.055, h * .28)
    o.parts.push(...frame(w, h, t, .018, SAGE, { x: face - .004, y: F + y + h / 2, z, ry: HALF }, 'plain', { rough: .42 }, .004))
  }
  const cols = [[-.1, .56, 'drawers'], [.5, .6, 'oven'], [1.32, .98, 'sink'], [2.09, .5, 'drawers'], [2.55, .38, 'door']]
  for (const [z, w, kind] of cols) {
    if (kind === 'drawers') for (const [y, h] of [[.12, .29], [.42, .24], [.67, .18]]) { front(z, w - .008, y, h); pull(F + y + h - .045, z, .16) }
    if (kind === 'door') { front(z, w - .008, .12, .73); pull(F + .78, z, .12) }
    if (kind === 'sink') for (const s of [-1, 1]) { front(z + s * w / 4, w / 2 - .008, .12, .73); add(rod([face + .035, F + .66, z + s * .045], [face + .035, F + .8, z + s * .045], .0055, 10), BRASS, {}, 'brushed') }
    if (kind === 'oven') {
      add(soft(.03, .13, .59, .006), 0x1d1f21, { x: face - .004, y: F + .725, z }, 'plain', { rough: .22 }); for (let i = 0; i < 4; i++) add(drum(.017, .019, .022, 18).rotateZ(-HALF), CHROME, { x: face + .01, y: F + .79, z: z - .21 + i * .14 }, 'brushed')
      add(soft(.03, .5, .59, .008), 0x232628, { x: face - .002, y: F + .215, z }, 'brushed', { rough: .35 }); add(slab(.004, .33, .45), 0x0d0b0a, { x: face + .013, y: F + .27, z }, 'plain', { rough: .06 }); add(slab(.02, .08, .59), 0x232628, { x: face - .008, y: F + .12, z }, 'brushed')
      add(rod([face + .055, F + .67, z - .26], [face + .055, F + .67, z + .26], .009, 12), CHROME, {}, 'brushed'); for (const s of [-1, 1]) add(rod([face, F + .67, z + s * .24], [face + .055, F + .67, z + s * .24], .006, 8), CHROME, {}, 'brushed')
      // a checked tea towel over the handle
      add(cloth(10, 20, (u, v) => { const b = v < .45 ? face + .066 : face + .044, y = v < .45 ? F + .68 - (.45 - v) * .75 : F + .68 - (v - .45) * .62; return [b + .004 * Math.sin(u * 15), v > .42 && v < .48 ? F + .682 : y, z - .16 + u * .17] }, .003), 0xe9e2d2, {}, 'weave', { relief: 1.3 })
      for (const k of [.2, .5, .8]) add(cloth(1, 10, (u, v) => [face + .069 + .003 * Math.sin((k + u * .05) * 15), F + .676 - (1 - v) * .33, z - .16 + (k + u * .06) * .17]), TERRA, {}, 'weave')
    }
  }
  // oak worktop in staves round the sink's hole
  const sinkZ = 1.32, sw = .56, sx0 = -4.36, sx1 = -3.94
  const stave = (x0, x1, a, b) => { const n = Math.max(1, Math.round((x1 - x0) / .062)), w = (x1 - x0) / n; for (let i = 0; i < n; i++) add(bevel(w, .038, b - a, .0012), [0xc79a62, 0xbd8e57, 0xd0a56e][(i * 5 + Math.round(a * 7)) % 3 & 3] ?? OAK, { x: x0 + (i + .5) * w, y: top - .018, z: (a + b) / 2 }, 'wood', { rough: .34 }) }
  stave(kx - .31, kx + .36, za - .01, sinkZ - sw / 2); stave(kx - .31, kx + .36, sinkZ + sw / 2, zb + .03); stave(kx - .31, sx0, sinkZ - sw / 2, sinkZ + sw / 2); stave(sx1, kx + .36, sinkZ - sw / 2, sinkZ + sw / 2)
  const ty = top + .02, sxm = (sx0 + sx1) / 2, d = .17
  add(slab(sx1 - sx0, .004, sw), 0xb4bbbf, { x: sxm, y: ty - d, z: sinkZ }, 'brushed')
  for (const s of [-1, 1]) { add(slab(.004, d, sw), 0xb4bbbf, { x: sxm + s * (sx1 - sx0) / 2, y: ty - d, z: sinkZ }, 'brushed'); add(slab(sx1 - sx0, d, .004), 0xb4bbbf, { x: sxm, y: ty - d, z: sinkZ + s * sw / 2 }, 'brushed') }
  o.parts.push(...frame(sx1 - sx0 + .03, sw + .03, .018, .005, 0xc3c9cc, { x: sxm, y: ty + .002, z: sinkZ, rx: -HALF }, 'brushed')); add(drum(.032, .032, .004, 20), 0x8a9094, { x: sxm, y: ty - d + .003, z: sinkZ }, 'brushed')
  add(drum(.024, .026, .03, 18), CHROME, { x: -4.4, y: ty - .002, z: sinkZ }, 'brushed'); add(pipe([[-4.4, ty, sinkZ], [-4.4, ty + .22, sinkZ], [-4.37, ty + .31, sinkZ], [-4.28, ty + .34, sinkZ], [-4.2, ty + .3, sinkZ], [-4.19, ty + .24, sinkZ]], .0105, 34, 12), CHROME, {}, 'brushed'); add(rod([-4.4, ty + .05, sinkZ + .02], [-4.38, ty + .09, sinkZ + .09], .006, 8), CHROME, {}, 'brushed')
  // glazed tiles up to the slope, a shelf hung under it
  add(slab(.014, .42, zb - za + .02), 0xf0efe8, { x: -4.565, y: top + .02, z: (za + zb) / 2 }, 'tile')
  const sy = F + 1.44, shx = -4.07
  add(bevel(.19, .026, 2.1), OAK, { x: shx, y: sy, z: 1.45 }, 'wood'); for (const z of [.55, 1.45, 2.35]) add(pipe([[shx + .07, sy, z], [shx + .08, sy + .24, z], [shx + .02, sy + .36, z]], .005, 10, 6), BRASS, {}, 'brushed')
  for (let i = 0; i < 6; i++) add(vessel([[0, 0], [.05, .003], [.085, .014]], .003, 26), i % 2 ? CERAMIC : 0xb9cbc2, { x: shx, y: sy + .026 + i * .0085, z: .62 }, 'plain', { rough: .22 })
  for (let i = 0; i < 4; i++) mug(o, shx + .02, sy + .026, .84 + i * .105, [SAGE_DARK, CERAMIC, TERRA, 0x54757a][i], 1.2, .036)
  for (let i = 0; i < 5; i++) { const z = 1.4 + i * .115; o.pane(cupShape(.045, .12), 0xeaf4f4, { x: shx, y: sy + .026, z }); add(drum(.04, .04, .085 - (i % 3) * .018, 16), [0xc98a42, 0x7e9456, 0xb25a3b, 0xe3cd94, 0x5b3a26][i], { x: shx, y: sy + .031, z }, 'soil', { relief: .4 }); add(drum(.044, .044, .016, 18), OAK, { x: shx, y: sy + .146, z }, 'wood') }
  herb(o.parts, o.leaves, shx, sy + .026, 2.1, .85, 21, 0x5c9150); pothos(o.parts, o.leaves, shx + .03, sy + .02, 2.36, null, .5, .75, 23); add(vessel([[0, 0], [.055, 0], [.065, .1]], .004), 0x7f9a94, { x: shx, y: sy + .026, z: 2.36 }, 'plain', { rough: .3 })
  // the hob with a pot and a pan on it
  const hz = .5
  add(soft(.5, .008, .58, .004), 0x111214, { x: kx + .04, y: ty, z: hz }, 'plain', { rough: .05 }); for (const [a, b, q] of [[-.11, -.14, .09], [-.11, .15, .07], [.12, -.14, .07], [.12, .15, .1]]) add(ring(q, .0008, 32, 4), 0x9aa0a4, { x: kx + .04 + a, y: ty + .008, z: hz + b })
  add(vessel([[0, 0], [.088, 0], [.092, .006], [.092, .11], [.096, .112]], .003, 32), CHROME, { x: kx - .07, y: ty + .008, z: hz - .14 }, 'brushed'); add(turned([[0, .018], [.05, .013], [.095, 0]], 32), CHROME, { x: kx - .07, y: ty + .12, z: hz - .14 }, 'brushed'); add(orb(.013, 2), IRON, { x: kx - .07, y: ty + .148, z: hz - .14 }); for (const s of [-1, 1]) add(new THREE.TorusGeometry(.022, .004, 6, 12, Math.PI).rotateX(HALF).rotateY(s * HALF), IRON, { x: kx - .07, y: ty + .09, z: hz - .14 + s * .092 })
  add(vessel([[0, 0], [.1, 0], [.125, .04]], .005, 32), 0x1d1e20, { x: kx + .16, y: ty + .008, z: hz + .15 }, 'stone', { rough: .55, relief: .2 }); add(rod([kx + .27, ty + .04, hz + .19], [kx + .4, ty + .055, hz + .28], .009, 8, .012), 0x1d1e20, {}, 'plain')
  // coffee, bread, knives, wooden spoons, oil
  const cz = 2.5
  add(soft(.2, .03, .27, .01), IRON, { x: kx - .06, y: ty, z: cz }, 'brushed'); add(soft(.09, .3, .11, .01), 0xc3c9cc, { x: kx - .1, y: ty + .03, z: cz - .075 }, 'brushed'); add(soft(.13, .045, .26, .01), IRON, { x: kx - .06, y: ty + .28, z: cz }, 'plain', { rough: .35 })
  o.pane(vessel([[0, 0], [.055, 0], [.066, .05], [.045, .12]], .003), 0xe5efef, { x: kx - .05, y: ty + .032, z: cz + .055 }); add(drum(.06, .052, .05, 20), 0x2b150b, { x: kx - .05, y: ty + .036, z: cz + .055 }, 'plain', { rough: .1 }); add(turned([[.03, 0], [.062, .07]], 22), IRON, { x: kx - .05, y: ty + .2, z: cz + .055 })
  add(soft(.25, .022, .4, .01), 0x9a6d42, { x: kx + .08, y: ty, z: 2.0 }, 'wood'); add(new THREE.CapsuleGeometry(.05, .17, 6, 18).rotateX(HALF).scale(1, .82, 1), 0xb97a3c, { x: kx + .06, y: ty + .062, z: 1.96, ry: .12 }, 'stone', { rough: .8, scale: .4 }); for (let i = 0; i < 4; i++) add(soft(.07, .004, .012, .002), 0xe9c994, { x: kx + .06, y: ty + .101, z: 1.89 + i * .045, ry: .5 }, 'soil'); add(drum(.043, .043, .014, 18).rotateX(HALF), 0xe8cf9f, { x: kx + .07, y: ty + .05, z: 2.13, rx: -.9 }, 'soil', { relief: .5 })
  add(soft(.006, .002, .16, .001), 0xd3d8db, { x: kx + .18, y: ty + .025, z: 1.96, ry: .1 }, 'brushed'); add(soft(.018, .014, .1, .006), 0x3a2519, { x: kx + .187, y: ty + .021, z: 2.09, ry: .1 }, 'wood')
  add(vessel([[0, 0], [.055, 0], [.062, .14]], .005), 0xe6dcc8, { x: -4.38, y: ty, z: .98 }, 'plain', { rough: .3 }); for (let i = 0; i < 5; i++) { const a = i * 1.3, x = -4.38 + Math.cos(a) * .06, z = .98 + Math.sin(a) * .06, y = ty + .25 + (i % 3) * .02; add(rod([-4.38, ty + .02, .98], [x, y, z], .005, 6), i % 2 ? OAK : OAK_DARK, {}, 'wood'); add(orb(.022, 2), i % 2 ? OAK : OAK_DARK, { x, y: y + .015, z, sx: .4, sy: 1.4 }, 'wood') }
  o.pane(vessel([[0, 0], [.034, 0], [.034, .14], [.012, .19], [.012, .23]], .003), 0x9aa348, { x: -4.4, y: ty, z: .1 }); add(vessel([[0, 0], [.03, 0], [.03, .07], [.024, .09]], .003), OAK, { x: -4.38, y: ty, z: .2 }, 'wood')
  herb(o.parts, o.leaves, -4.36, ty, 1.72, 1.05, 31, 0x4f9040)

  // the fridge, rounded and cream, magnets and a child's drawing on it
  const fx = -3.74, fz = -.95, fh = 1.52
  add(soft(.62, fh - .06, .66, .075, 5), 0xeee3c8, { x: fx, y: F + .06, z: fz }, 'plain', { rough: .22 }); add(slab(.5, .06, .56), 0x2b2d2f, { x: fx, y: F, z: fz }, 'plain')
  add(slab(.012, .006, .64), 0x5b574c, { x: fx + .306, y: F + 1.05, z: fz }, 'plain')
  for (const [y, h] of [[1.12, .2], [.66, .32]]) { add(rod([fx + .345, F + y, fz - .25], [fx + .345, F + y + h, fz - .25], .011, 12), CHROME, {}, 'brushed'); for (const k of [.02, h - .02]) add(rod([fx + .3, F + y + k, fz - .25], [fx + .345, F + y + k, fz - .25], .008, 8), CHROME, {}, 'brushed') }
  add(slab(.002, .2, .15), 0xfbf8f0, { x: fx + .3115, y: F + .74, z: fz + .06, rx: .04 }, 'plain'); add(slab(.003, .05, .06), 0xcf5a45, { x: fx + .3118, y: F + .8, z: fz + .06 }); add(slab(.003, .02, .12), 0x5d9a57, { x: fx + .3118, y: F + .77, z: fz + .06 }); for (const [y, z, c] of [[.945, .06, TERRA], [1.3, .1, OCHRE], [1.24, -.02, 0x3b5c72], [1.36, .02, SAGE_DARK]]) add(drum(.014, .014, .007, 16).rotateZ(-HALF), c, { x: fx + .309, y: F + y, z: fz + z }, 'plain', { rough: .3 })
  add(turned([[0, 0], [.13, 0], [.16, .11], [.15, .12], [.12, .02], [0, .02]], 28), 0xb58d58, { x: fx, y: F + fh, z: fz + .06 }, 'wicker')
  for (let i = 0; i < 6; i++) { const a = i * 2.4; add(orb(.038, 2), i % 2 ? 0xd8b27c : 0x9c6a38, { x: fx + Math.cos(a) * .07, y: F + fh + .06 + (i % 3) * .02, z: fz + .06 + Math.sin(a) * .07 }, 'soil', { relief: .3 }) }

  // ---- the table ----
  const tx = -2.12, tz = 1.48, tt = F + .75
  add(soft(.88, .032, 1.36, .013), OAK, { x: tx, y: tt - .032, z: tz }, 'wood', { rough: .36 })
  for (const s of [-1, 1]) { add(bevel(.022, .07, 1.1), OAK, { x: tx + s * .34, y: tt - .1, z: tz }, 'wood'); add(bevel(.66, .07, .022), OAK, { x: tx, y: tt - .1, z: tz + s * .54 }, 'wood') }
  for (const a of [-1, 1]) for (const b of [-1, 1]) add(rod([tx + a * .39, F, tz + b * .61], [tx + a * .35, tt - .03, tz + b * .55], .015, 14, .027), OAK_DARK, {}, 'wood')
  add(cloth(6, 40, (u, v) => { const z = (v - .5) * 1.72, over = Math.max(0, Math.abs(z) - .685), k = over ? 1 : 0; return [tx - .17 + u * .34, tt + .003 + .0015 * Math.sin(v * 40 + u * 9) - over * .98 - k * .004, tz + Math.sign(z) * Math.min(Math.abs(z), .69 + k * .006)] }), LINEN, {}, 'weave', { relief: 1.4 })
  for (const k of [.12, .88]) add(cloth(1, 40, (u, v) => { const z = (v - .5) * 1.72, over = Math.max(0, Math.abs(z) - .685), kk = over ? 1 : 0; return [tx - .17 + (k + u * .04) * .34, tt + .0055 + .0015 * Math.sin(v * 40 + k * 9) - over * .98 - kk * .004, tz + Math.sign(z) * Math.min(Math.abs(z), .69 + kk * .008)] }), TERRA, {}, 'weave')
  add(vessel([[0, 0], [.055, 0], [.06, .012], [.13, .05], [.155, .085]], .006, 34), 0xe9e2d4, { x: tx, y: tt + .005, z: tz }, 'plain', { rough: .25 })
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, q = i ? .068 : 0, kind = i % 3, y = tt + .058 + (i ? .012 : .04)
    add(kind === 1 ? orb(.038, 3) : turned([[0, .006], [.012, 0], [.031, .012], [.039, .036], [.033, .06], [.014, .071], [0, .062]], 20).translate(0, -.034, 0), [0xb8322a, 0xe08a2c, 0x9db648][kind], { x: tx + Math.cos(a) * q, y, z: tz + Math.sin(a) * q, rx: a % 1, rz: (a * 3) % 1 }, kind === 1 ? 'soil' : 'plain', { rough: .32, relief: kind === 1 ? .12 : 1 })
    if (kind !== 1) add(rod([tx + Math.cos(a) * q, y + .028, tz + Math.sin(a) * q], [tx + Math.cos(a) * q + .004, y + .046, tz + Math.sin(a) * q], .0014, 4), 0x4a3524, {}, 'bark')
  }
  for (const s of [-1, 1]) {
    const x = tx + s * .29, z = tz + s * .27, y = tt + .001
    add(vessel([[0, 0], [.075, 0], [.085, .006], [.128, .018]], .004, 36), 0xf1ede3, { x, y, z }, 'plain', { rough: .22 }); add(ring(.127, .0018, 40, 5), 0x37536b, { x, y: y + .0185, z }, 'plain', { rough: .25 })
    add(pillow(.13, .13, .012, 6), 0x9fb0a2, { x: x - s * .01, y: y + .007, z, ry: .78 }, 'weave')
    mug(o, x + s * .02, y, z + .22, SAGE_DARK, s > 0 ? .4 : 2.6); o.pane(cupShape(.033, .105), 0xeaf4f6, { x: x - s * .13, y, z: z - .16 })
    for (const k of [0, 1]) { add(soft(.13, .003, .007, .0014), CHROME, { x: x + s * .02, y, z: z - .155 - k * .022 }, 'brushed'); add(soft(.05, .003, k ? .02 : .014, .0014), CHROME, { x: x - s * .065, y: y + .001, z: z - .155 - k * .022 }, 'brushed') }
  }
  for (const s of [-1, 1]) { add(turned([[0, 0], [.036, 0], [.034, .008], [.009, .016], [.009, .07], [.017, .078], [.017, .09]], 20), BRASS, { x: tx + .01, y: tt + .004, z: tz + s * .3 }, 'brushed'); add(drum(.0085, .01, s > 0 ? .15 : .12, 12), 0xf5ecd8, { x: tx + .01, y: tt + .088, z: tz + s * .3 }, 'plain', { rough: .5 }) }
  // spindle-backed chairs, a sheepskin on one
  for (const [i, [cx, z, a]] of [[tx + .62, tz - .33, -HALF], [tx + .6, tz + .34, -HALF - .1], [tx - .62, tz + .02, HALF + .06]].entries()) {
    const c = Math.cos(a), s = Math.sin(a), to = (x, y, w) => [cx + x * c + w * s, F + y, z - x * s + w * c], bar = (p, q, r1, r2, col, sides = 10) => add(rod(to(...p), to(...q), r1, sides, r2), col, {}, 'wood')
    add(cloth(10, 10, (u, v) => { const p = u * 2 - 1, q = v * 2 - 1, k = 1 - .13 * p * p * q * q; return to(p * .215 * k, .455 - .016 * (1 - p * p) * (1 - q * q), q * .205 * k) }, .03), OAK, {}, 'wood', { grain: 'x' })
    for (const p of [-1, 1]) for (const q of [-1, 1]) bar([p * .2, 0, q * .2], [p * .15, .43, q * .14], .0105, .0165, OAK_DARK)
    for (const q of [-1, 1]) bar([-.178, .19, q * .173], [.178, .19, q * .173], .008, .008, OAK_DARK); bar([0, .19, -.17], [0, .19, .17], .008, .008, OAK_DARK)
    const crest = t => [t * .235, .86 - .03 * t * t, -.265 + .05 * t * t]
    for (let k = -3; k <= 3; k++) { const t = k / 3.3; bar([t * .17, .44, -.165], crest(t), .0065, .0055, OAK, 7) }
    add(pipe([-1, -.5, 0, .5, 1].map(t => to(...crest(t))), .017, 20, 10), OAK, {}, 'wood')
    if (i === 2) add(cloth(10, 14, (u, v) => { const p = u * 2 - 1, q = v; return q < .55 ? to(p * .2, .476 + .012 * (1 - p * p), .2 - q * .66) : to(p * .19, .476 + (q - .55) * .84, -.175 - (q - .55) * .17 + .025 * p * p) }, .016), 0xefe8da, {}, 'wool', { relief: 2.2, scale: .6 })
  }
  // the pendant: cane woven round a bell
  const px = tx, py = F + 2.02, bell = t => .33 * Math.pow(1 - t, .55) + .05
  o.add(rod([px, py + .42, tz], [-1.65, 4.5, tz], .004, 6), 0x2b2724, {}, 'weave'); add(turned([[0, 0], [.03, 0], [.032, .05], [.012, .06], [0, .06]], 16), BRASS, { x: px, y: py + .39, z: tz }, 'brushed')
  for (let i = 0; i < 30; i++) { const a = i * Math.PI / 15; for (const s of [-1, 1]) add(pipe([0, .3, .6, .85, 1].map(t => [px + Math.cos(a + s * t * .6) * bell(t), py + t * .4, tz + Math.sin(a + s * t * .6) * bell(t)]), .0032, 8, 4), 0xcba46a, {}, 'plain') }
  for (const t of [0, .12, .45, .75, .97]) add(ring(bell(t), t ? .004 : .009, 40, 6), 0xb98e54, { x: px, y: py + t * .4, z: tz }, 'plain')
  o.lit(orb(.055, 2), 0xffe4a0, { x: px, y: py + .2, z: tz }); add(drum(.018, .022, .07, 12), BRASS, { x: px, y: py + .25, z: tz }, 'brushed')
}

// ---------- on the walls and in the windows ----------
function hangings(o) {
  const { add } = o, z = -1.5, x = -2.63
  // a woven picture on the bathroom's wall: hills under a low sun
  add(rod([x - .62, 2.4, z + .03], [x + .62, 2.4, z + .03], .014, 12), WALNUT, {}, 'wood'); add(pipe([[x - .55, 2.41, z + .03], [x, 2.62, z + .01], [x + .55, 2.41, z + .03]], .003, 12, 4), LINEN, {}, 'weave')
  add(slab(1.04, 1.1, .012), 0xeadfca, { x, y: 1.29, z: z + .03 }, 'weave', { relief: 1.6, scale: 1.6 }); add(drum(.155, .155, .006, 48).rotateX(HALF), TERRA, { x: x + .2, y: 2.1, z: z + .036 }, 'wool')
  for (let k = 0; k < 4; k++) add(cloth(40, 1, (u, v) => { const h = [.62, .46, .31, .17][k] + .1 * Math.sin(u * (4 + k) + k * 2.1); return [x - .52 + u * 1.04, 1.29 + (1 - v) * h, z + .04 + k * .005] }), [0xa9b9ae, 0xd29c3e, 0x7f967f, 0x34565d][k], {}, 'wool', { relief: 1.2 })
  for (let i = 0; i < 52; i++) add(rod([x - .51 + i * .02, 1.29, z + .036], [x - .51 + i * .02 + .004 * Math.sin(i * 7), 1.2 - .02 * Math.abs(Math.sin(i * .3)), z + .036], .003, 4), 0xeadfca, {}, 'weave')
  // the clock by the bathroom door (its hands: buildClock)
  const cx = -1.335, cy = F + 1.8, cz = -3.25
  add(turned([[0, 0], [.17, 0], [.178, .01], [.17, .032], [.158, .034], [.155, .022], [0, .022]], 44).rotateZ(-HALF), WALNUT, { x: cx, y: cy, z: cz }, 'wood'); add(drum(.153, .153, .002, 40).rotateZ(-HALF), CREAM, { x: cx + .022, y: cy, z: cz })
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; add(slab(.002, i % 3 ? .014 : .026, .004), IRON, { x: cx + .025, y: cy + Math.cos(a) * .125 - .008, z: cz + Math.sin(a) * .125, rx: a }) }
  add(drum(.008, .008, .004, 12).rotateZ(-HALF), BRASS, { x: cx + .026, y: cy, z: cz }, 'brushed')
  // linen curtains: gathered beside the front window and the terrace doors
  const curtain = (xa, xb, y0, y1, cz, dir, color) => add(cloth(44, 8, (u, v) => { const f = Math.sin(u * Math.PI * 14), t = .5 + v * .5; return [xa + (xb - xa) * u + .008 * Math.sin(v * 4 + u * 30), y1 - (y1 - y0) * v, cz + dir * (.045 + f * .034 * t + .01 * Math.sin(u * 9 + v * 3))] }), color, {}, 'weave', { relief: 1.4 })
  const bar = (xa, xb, y, cz, dir) => { add(rod([xa, y, cz + dir * .045], [xb, y, cz + dir * .045], .011, 12), BRASS, {}, 'brushed'); for (const e of [xa, xb]) { add(orb(.02, 2), BRASS, { x: e, y, z: cz + dir * .045 }, 'brushed'); add(rod([e, y, cz], [e, y, cz + dir * .045], .007, 8), BRASS, {}, 'brushed') } }
  curtain(.12, .5, F + .02, 2.74, 5.62, -1, 0xe9e0cf); curtain(3.2, 3.5, F + .02, 2.74, 5.62, -1, 0xe9e0cf); bar(.06, 3.42, 2.76, 5.62, -1)
}

function plants(o) {
  const { parts, leaves } = o
  fig(parts, leaves, 3.62, F, 5.12, .98, 4)
  monstera(parts, leaves, -.4, F, 5.12, 1, 2)
  monstera(parts, leaves, 4.02, F, -1.12, .72, 5)
  monstera(parts, leaves, -1.72, F, -1.12, .9, 9)
  snake(parts, leaves, 4.34, F, 1.52, 1, 3)
  snake(parts, leaves, -3.72, F, 3.1, .85, 6)
  fern(parts, leaves, 4.3, F + .81, -1.72, .9, 4)
  for (const [x, y, z, drop, seed] of [[-1.65, 2.75, .2, .95, 1], [1.65, 2.95, 2.35, .8, 3], [1.65, 2.8, -2.55, 1.05, 4]]) pothos(parts, leaves, x, y, z, [x, 4.5, z], drop, 1.05, seed)
  // trailing from boxes on the loft's edge
  for (const [x, seed] of [[-2.3, 5], [-.7, 6], [1.9, 7]]) {
    o.add(bevel(.5, .14, .15, .01), WALNUT, { x, y: 3.16, z: 3.47 }, 'wood')
    for (const d of [-.14, .14]) pothos(parts, leaves, x + d, 3.16, 3.47, null, .6, .85, seed * 3 + (d > 0))
  }
}

// ---------- up on the loft ----------
// A beanbag that has been sat in: full at the foot, its back drawn up behind whoever sits looking along `face` (a yaw)
function beanbag(o, { x, z, face }, color, seed) {
  const y = HOME_LAYOUT.loft.y, c = Math.cos(face), s = Math.sin(face)
  const at = (u, v) => {
    const a = u * TAU, p = v * Math.PI, back = Math.cos(a), wide = Math.pow(Math.sin(p), .62) * (.5 - .08 * v)
    // (the crown lies towards the back; the seat sinks in front of it)
    const crease = 1 + .025 * Math.sin(a * 6 + seed + v * 5) * Math.sin(p) + .012 * Math.sin(a * 13 + v * 17), high = (1 - Math.cos(p)) / 2
    const lx = Math.sin(a) * wide * crease, lz = back * wide * crease + high * high * .1
    const h = high * (.42 + .24 * (.5 + .5 * back) * Math.sin(p)) - .05 * Math.exp(-((lx * lx + (lz + .02) ** 2) / .035)) * high
    return [x + lx * c + lz * s, y + .004 + h + .05 * high, z - lx * s + lz * c]
  }
  o.add(cloth(40, 22, (u, v) => at(1 - u, v)), color, {}, 'weave', { relief: 1.2 })
  // (piping down its panels, and a loop to carry it by)
  for (let i = 0; i < 6; i++) o.add(pipe(Array.from({ length: 9 }, (_, k) => at(i / 6, .12 + k * .1)), .0045, 24, 5), color, {}, 'weave')
  const top = at(0, .99)
  o.add(new THREE.TorusGeometry(.035, .007, 6, 16, Math.PI).rotateY(face), color, { x: top[0], y: top[1] - .01, z: top[2] }, 'weave')
}
function loft(o) {
  const { beanbags, loft: { y } } = HOME_LAYOUT
  beanbags.forEach((b, i) => beanbag(o, b, [TERRA, SAGE, OCHRE][i], i * 2))
  // a round woven mat among them, a low stool with a mug and a book
  o.add(turned([[0, 0], [.78, 0], [.8, .006], [.78, .012], [0, .012]], 48), 0xd9c8a8, { x: -.5, y, z: 4.5 }, 'wicker', { relief: 1.6 })
  for (const q of [.3, .52, .74]) o.add(ring(q, .008, 48, 5), 0xa07d50, { x: -.5, y: y + .012, z: 4.5 }, 'wicker')
  o.add(drum(.17, .17, .03, 28), OAK, { x: -.86, y: y + .26, z: 5.2 }, 'wood')
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3; o.add(rod([-.86 + Math.cos(a) * .15, y, 5.2 + Math.sin(a) * .15], [-.86 + Math.cos(a) * .1, y + .265, 5.2 + Math.sin(a) * .1], .012, 8), OAK_DARK, {}, 'wood') }
  mug(o, -.92, y + .29, 5.16, CREAM, 2)
  book(o, -.8, y + .29, 5.25, .13, .022, .18, 0x3b5c72, { ry: .5 })
}

// ---------- the hammock ----------
function buildHammock(S) {
  const { x, z, ry, pivotY } = HOME_LAYOUT.hammock, span = 1.62, r = rng(5), root = new THREE.Group()
  root.position.set(x, pivotY, z)
  root.rotation.y = ry
  const c = Math.cos(ry), s = Math.sin(ry)
  // one end is tied to the collar beam above it, the other to a post
  const bx = -1.83 - x, bz = 1.15 - z, fixed = [], hung = []
  fixed.push(piece(rod([-span, 0, 0], [bx * c - bz * s, 4.55 - pivotY, bx * s + bz * c], .011, 8), 0xe5dcc6, {}, 'weave'))
  fixed.push(piece(bevel(.115, 4.55 - F, .115, .014), 0x9a6a3e, { x: span + .06, y: F - pivotY }, 'wood', { rough: .68, relief: 1.6 }))
  for (const y of [-.02, .02]) fixed.push(piece(ring(.082, .009, 20, 6), 0xe5dcc6, { x: span + .06, y, sx: 1, sz: 1 }, 'weave'))
  fixed.push(piece(new THREE.TorusGeometry(.026, .005, 8, 18), 0xaab0b4, { x: span - .035 }, 'brushed'))
  const barX = 1.02, barY = -.78
  for (const e of [-1, 1]) {
    for (let k = -4; k <= 4; k++) hung.push(piece(rod([e * barX, barY, k * .1], [e * (span - .03), 0, 0], .0035, 5), 0xe5dcc6, {}, 'weave'))
    hung.push(piece(rod([e * barX, barY, -.48], [e * barX, barY, .48], .018, 14), OAK, {}, 'wood'))
    for (const k of [-1, 1]) hung.push(piece(orb(.024, 2), OAK_DARK, { x: e * barX, y: barY, z: k * .485 }, 'wood'))
  }
  const bed = (u, v) => { const t = u * 2 - 1, q = v * 2 - 1, slack = 1 - t * t; return [t * barX, barY - slack * (.56 - .19 * q ** 4) + .006 * Math.cos(q * 16) * slack, -q * (.42 + .12 * slack)] }
  const stripes = [TERRA, TERRA, CREAM, 0xe9e0cf, SAGE, CREAM, OCHRE, CREAM]
  for (let i = 0; i < 32; i++) hung.push(piece(cloth(1, 18, (u, v) => bed((i + u) / 32, v)), stripes[i % 8], {}, 'weave', { relief: 1.6, scale: 1.4 }))
  for (const e of [0, 1]) for (let i = 0; i < 60; i++) { const p = bed(.06 + i * .0149, e); hung.push(piece(rod(p, [p[0] + r.range(-.01, .01), p[1] - .09, p[2] + (e ? -.012 : .012)], .0022, 3), CREAM, {}, 'weave')) }
  hung.push(piece(pillow(.34, .56, .15, 12), TERRA, { x: -.66, y: barY - .335, z: 0, rz: -.42 }, 'weave'))
  hung.push(piece(cloth(8, 22, (u, v) => { const p = bed(.62 + u * .17, v); return [p[0], p[1] + .012 + .004 * Math.sin(v * 30 + u * 9), p[2] * 1.02] }, .008), OCHRE, {}, 'wool', { relief: 1.4 }))
  const mat = S.both(), post = new THREE.Mesh(join(fixed), mat), cloths = new THREE.Mesh(join(hung), mat), swing = new THREE.Group()
  for (const m of [post, cloths]) m.castShadow = m.receiveShadow = true
  swing.add(cloths)
  root.add(post, swing)
  return { root, swing }
}

// ---------- fire and steam ----------
// Flames drawn in the shader on cards facing the room: tongues that lean, split and rise. spots: [x, y, z, wide, high]
function buildFlames(spots) {
  const time = uniform(0).setGroup(renderGroup), geo = join(spots.flatMap(([x, y, z, w, h, turn = HALF], i) => {
    const g = new THREE.PlaneGeometry(w, h).toNonIndexed().rotateY(turn).translate(x, y + h / 2, z)
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(18).fill(i * 1.7), 3))
    return g
  }))
  const mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })
  mat.forceSinglePass = true
  const flame = Fn(() => {
    const p = uv(), t = time, y = p.y, seed = positionLocal.z.mul(31).add(positionLocal.x.mul(17)).mul(.05)
    const lean = sin(y.mul(7).sub(t.mul(6.3)).add(seed)).mul(.11).add(sin(y.mul(15).sub(t.mul(10.7))).mul(.05)).mul(y)
    const x = p.x.sub(.5).add(lean).abs().mul(2)
    const tongue = sin(p.x.mul(19).add(sin(t.mul(3.1)).mul(1.4))).mul(.13).add(sin(p.x.mul(9).sub(t.mul(4.3))).mul(.12))
    const edge = y.oneMinus().add(tongue.mul(y.mul(1.4))).max(0).pow(.62)
    const body = smoothstep(edge, edge.mul(.35), x).mul(smoothstep(0, .07, y))
    const hot = smoothstep(.9, .1, x.div(edge.max(.05))).mul(smoothstep(.75, 0, y))
    return vec4(mix(vec3(1, .2, .025), vec3(1, .78, .32), hot).mul(body).mul(2.2), body)
  })()
  mat.colorNode = flame.rgb
  mat.opacityNode = flame.a
  const mesh = new THREE.Mesh(geo, mat)
  return { mesh, time }
}

export function buildHomeInterior(S = createSurfaces({ size: 16 })) {
  startPieces(2000)
  const { sauna, dogBed, bowl, bed, painting } = HOME_LAYOUT, o = lists(), disposables = []
  bedroom(o); lounge(o); hall(o); kitchen(o); hangings(o); furnishWetRooms(o); plants(o); loft(o)

  const group = new THREE.Group()
  group.name = 'home-interior'
  const solidMat = S.mat({ side: THREE.DoubleSide, shadowSide: THREE.FrontSide }), solid = spread(underRoof(join(o.parts)), solidMat, 'home-furniture', { cell: 4 })
  const leaves = spread(underRoof(join(o.leaves)), S.both(), 'home-plants')
  const glass = new THREE.Mesh(underRoof(join(o.glass)), S.mat({ relief: false, transparent: true, opacity: .26, depthWrite: false, side: THREE.DoubleSide }))
  const glowMat = S.glow(0xffc66e, { side: THREE.DoubleSide }), glow = new THREE.Mesh(join(o.glow), glowMat)
  group.add(solid, leaves, glass, glow)

  // the painting over the bed, and the smaller pictures across from it (loaded in browsers only, each when it is hung)
  const pictures = hangPictures(S, group, solidMat, painting), hands = buildClock(group, solidMat)
  // the rug: its pattern over the wool's own tufts, with a fringe
  const rugTex = makeNordicRugTexture(), rugMat = S.mat()
  rugMat.colorNode = vec4(rugMat.colorNode.rgb.mul(texture(rugTex, positionLocal.xz.sub(vec2(2.35, 3.25)).div(vec2(3.15, 2.75)).add(.5)).rgb), 1)
  const rug = new THREE.Mesh(piece(soft(3.15, .016, 2.75, .007, 1), 0xffffff, { x: 2.35, y: F + .004, z: 3.25 }, 'wool', { relief: .8, scale: .7 }), rugMat)
  const fringe = [], r = rng(9)
  for (let z = 1.9; z < 4.61; z += .021) for (const s of [-1, 1]) fringe.push(piece(slab(.075, .005, .008), 0xe6dcc8, { x: 2.35 + s * 1.61, y: F + .004, z: z + r.range(-.004, .004), ry: r.range(-.2, .2) }, 'wool'))
  const fringeMesh = new THREE.Mesh(join(fringe), solidMat)
  for (const m of [rug, fringeMesh]) m.receiveShadow = true
  group.add(rug, fringeMesh, buildCatalog(S, solidMat, disposables))
  disposables.push(rugTex)

  const ground = F + .012
  group.add(contactShadows([
    [dogBed.x, ground, dogBed.z, dogBed.r + .1, dogBed.r + .1, .45], [bowl.x, ground, bowl.z, .36, .3, .3], [bed.x, ground, bed.z, 1.2, 1.3, .5],
    [1.38, ground + .012, 3.25, .6, 1.3, .5], [2.7, ground + .012, 3.25, .46, .8, .25], [-2.12, ground, 1.48, .8, 1, .25],
    [4.06, ground, 3.25, .4, 1.3, .5], [3.9, ground, .35, .8, .8, .4], [-3.86, ground, 1.2, .34, 1.8, .5], [-.3, ground, .55, 1.1, .6, .22],
  ]))

  const hammock = buildHammock(S)
  group.add(hammock.root)

  // the fire in the stove, lit in winter only: flames behind the glass, embers under the logs; and the table's candle
  const flames = buildFlames([[3.74, F + .4, .35, .3, .3], [3.8, F + .4, .27, .2, .25], [3.86, F + .4, .43, .2, .22]])
  const candle = buildFlames([[2.78, F + .517, 2.97, .018, .04, 0], [2.78, F + .517, 2.97, .018, .04]])
  const emberMat = S.glow(0xff4a12), embers = new THREE.Mesh(join(Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, q = .034 * Math.sqrt(i); return piece(orb(.02, 0), i % 3 ? 0xd2451a : 0x3a2018, { x: 3.83 + Math.cos(a) * q, y: F + .382, z: .35 + Math.sin(a) * q, sy: .7, ry: a }) })), emberMat)
  flames.mesh.name = 'stove-fire'
  group.add(flames.mesh, candle.mesh, embers)

  // steam from the sauna's stones, when water is thrown on them
  const steamPuffs = []
  for (let i = 0; i < 10; i++) {
    // (soft cards turned to the eye)
    const m = new THREE.SpriteNodeMaterial({ color: 0xf4f8fc, transparent: true, depthWrite: false }), fade = uniform(0), d = uv().sub(.5).length().mul(2)
    m.opacityNode = smoothstep(1, 0, d).pow(1.6).mul(fade)
    const mesh = new THREE.Sprite(m)
    mesh.visible = false
    group.add(mesh)
    steamPuffs.push({ mesh, fade, age: 99, life: 2.6, vx: 0, vy: .5, vz: 0 })
  }
  function triggerLoyly() {
    steamPuffs.forEach((p, i) => {
      const a = i * .9
      p.age = -i * .07
      p.life = 2.4 + (i % 3) * .5
      p.vx = Math.cos(a) * .16; p.vy = .46 + (i % 3) * .12; p.vz = Math.sin(a) * .16
      p.mesh.position.set(sauna.kiuas.x + Math.cos(a) * .12, F + 1, sauna.kiuas.z + Math.sin(a) * .12)
    })
  }

  // climate: homeclimate.js's; tod: the time of day (daytime.js), for the clock on the wall
  function update(clock, dt, lampK, climate = null, tod = .34) {
    const burning = (climate?.winter ?? 1) > .5
    flames.mesh.visible = embers.visible = burning
    flames.time.value = candle.time.value = clock
    emberMat.emissiveIntensity = 1.5 + Math.sin(clock * 2.3) * .35
    hands.update(tod, dt)
    glowMat.emissiveIntensity = .5 + lampK * 1.5
    for (const p of steamPuffs) {
      if (p.age > p.life) { p.mesh.visible = false; continue }
      p.age += dt
      p.mesh.visible = p.age >= 0
      if (!p.mesh.visible) continue
      const u = Math.min(1, p.age / p.life)
      p.mesh.position.x += p.vx * dt; p.mesh.position.y += p.vy * dt * (1 - u * .6); p.mesh.position.z += p.vz * dt
      p.mesh.scale.setScalar(.35 + u * 1.5)
      p.fade.value = Math.sin(u * Math.PI) * .3
    }
  }

  return { group, hammock, triggerLoyly, update, setArt: pictures.set, dispose() { pictures.dispose(); for (const d of disposables) d.dispose() } }
}

// ---------- the pictures, their catalogue and the clock ----------
const BROWSER = typeof document !== 'undefined' && typeof document.createElementNS === 'function'
// What hangs where, by the catalogue (world/home/homeart.js): only the pictures on show are fetched, a new one takes the old
// one's place once it has come
function hangPictures(S, group, frames, { x, y, z, w, h }) {
  const base = import.meta.env?.BASE_URL ?? '/', shown = new Set()
  let bed = null, gone = false
  const picture = (w, h) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), S.light(S.plain({ map: new THREE.Texture(), roughness: .5 })))
  const load = (mesh, file, done) => {
    if (!BROWSER) return
    new THREE.TextureLoader().load(base + file, tex => {
      if (gone || !done()) { tex.dispose(); return }
      tex.colorSpace = THREE.SRGBColorSpace
      tex.anisotropy = 8
      const old = mesh.material.map
      mesh.material.map = tex
      old.dispose()
    })
  }
  const canvas = picture(w, h)
  canvas.name = 'painting'
  canvas.position.set(x, y, z + .016)
  group.add(canvas)
  const prints = Object.fromEntries(PRINTS.map((p, i) => {
    const spot = PRINT_SPOTS[p.id], root = new THREE.Group(), pw = spot.h * p.aspect, pic = picture(pw, spot.h)
    root.name = 'print-' + p.id
    root.add(new THREE.Mesh(join(frame(pw + .044, spot.h + .044, .024, .026, [0x2a2522, OAK_DARK, 0x2a2522, 0xb98654][i], {}, 'wood', { rough: .45 })), frames), pic)
    pic.position.z = .004
    root.position.set(-1.354, spot.y, spot.z)
    root.rotation.y = HALF
    root.visible = false
    group.add(root)
    return [p.id, { root, pic, file: p.file }]
  }))
  function set(choice) {
    const art = homeArt(choice), p = PAINTINGS.find(p => p.id === art.bed)
    if (bed !== p.id) { bed = p.id; load(canvas, p.file, () => bed === p.id) }
    for (const id in prints) {
      const one = prints[id]
      one.root.visible = art.prints.includes(id)
      if (one.root.visible && !shown.has(id)) { shown.add(id); load(one.pic, one.file, () => true) }
    }
  }
  return { set, dispose() { gone = true; canvas.material.map.dispose(); for (const id in prints) prints[id].pic.material.map.dispose() } }
}
// the catalogue itself, on the nightstand
function buildCatalog(S, mat, disposables) {
  const { x, z } = HOME_LAYOUT.catalog, y = F + .545, root = new THREE.Group(), cv = document.createElement('canvas')
  cv.width = 192; cv.height = 224
  const c = cv.getContext('2d')
  c.fillStyle = '#f1e8d6'; c.fillRect(0, 0, 192, 224)
  const sky = c.createLinearGradient(0, 62, 0, 150)
  sky.addColorStop(0, '#54718f'); sky.addColorStop(1, '#e9a765')
  c.fillStyle = sky; c.fillRect(18, 62, 156, 104)
  c.fillStyle = '#8c2a20'; for (let i = 0; i < 4; i++) c.fillRect(28 + i * 36, 118 - i % 2 * 8, 30, 26 + i % 2 * 8)
  c.fillStyle = '#33506a'; c.fillRect(18, 144, 156, 22)
  c.fillStyle = '#23201d'; c.font = '700 40px Georgia, serif'; c.textAlign = 'center'; c.fillText('KONST', 96, 46)
  c.font = '15px Georgia, serif'; c.fillText('Katalog för hemmet', 96, 196)
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  disposables.push(tex)
  const cover = new THREE.Mesh(new THREE.PlaneGeometry(.18, .21).rotateX(-HALF).translate(0, .0232, 0), S.light(S.plain({ map: tex, roughness: .35 })))
  const pages = new THREE.Mesh(join([piece(slab(.178, .018, .206), 0xf6f1e6, { y: .002 }, 'rough', { relief: .3 }), piece(slab(.182, .002, .212), 0x8a3a2c, {}), piece(slab(.182, .002, .212), 0xf1e8d6, { y: .0205 })]), mat)
  root.add(pages, cover)
  root.name = 'art-catalog'
  root.position.set(x, y, z)
  root.rotation.y = .14
  return root
}
// The hands of the wall clock: they stand at the part of the day's own hour, and run on to the next when it changes
function buildClock(group, mat) {
  const hands = [[.075, .008], [.112, .005]].map(([l, w]) => { const m = new THREE.Mesh(piece(rod([0, 0, 0], [0, l, 0], w / 2, 5), IRON), mat); m.position.set(-1.307, F + 1.8, -3.25); group.add(m); return m })
  let hour = null
  return {
    update(tod, dt) {
      const to = homeClockHour(tod)
      if (hour === to) return
      if (hour === null) hour = to
      const left = (to - hour + 24) % 24
      hour = left < .01 ? to : (hour + Math.min(left, dt * (.4 + left * 1.6))) % 24
      hands[0].rotation.x = -hour / 12 * TAU
      hands[1].rotation.x = -(hour % 1) * TAU
    },
  }
}

// Procedural woven Scandinavian geometric wool rug canvas texture
function makeNordicRugTexture() {
  const cv = document.createElement('canvas')
  cv.width = 1024; cv.height = 1024
  const c = cv.getContext('2d')
  c.scale(2, 2)
  c.fillStyle = '#ece3d2'
  c.fillRect(0, 0, 512, 512)
  // Subtle horizontal woven warp threads
  for (let y = 0; y < 512; y += 4) {
    c.fillStyle = y % 8 === 0 ? 'rgba(130,112,92,0.09)' : 'rgba(255,250,240,0.08)'
    c.fillRect(0, y, 512, 2)
  }
  // Terracotta & sage border bands
  c.strokeStyle = '#c66947'; c.lineWidth = 14; c.strokeRect(24, 24, 464, 464)
  c.strokeStyle = '#6f8772'; c.lineWidth = 6; c.strokeRect(42, 42, 428, 428)
  // Nordic geometric diamond lattice in center
  c.strokeStyle = '#536858'; c.lineWidth = 5
  for (let x = 96; x <= 416; x += 80) {
    for (let y = 96; y <= 416; y += 80) {
      c.beginPath()
      c.moveTo(x, y - 34); c.lineTo(x + 34, y); c.lineTo(x, y + 34); c.lineTo(x - 34, y); c.closePath()
      c.stroke()
      c.fillStyle = ((x + y) / 80) % 2 === 0 ? '#c66947' : '#d8a54a'
      c.beginPath()
      c.moveTo(x, y - 12); c.lineTo(x + 12, y); c.lineTo(x, y + 12); c.lineTo(x - 12, y); c.closePath()
      c.fill()
    }
  }
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
