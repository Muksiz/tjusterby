// What the cabin's puzzles move, show and hide (world/cabin/cabinescape.js): the panel on the loft, the boathouse's doors with the
// motor in there, the cupboard by the woodshed, the jars on their bench, the smoker, the sign and the crank by the hives, the
// well's crank and bucket, the lamps on the shore and the boat's mooring line. Where they stand: cabinclues.js. Each is a
// group of its own, so that it can be moved.
import * as THREE from 'three/webgpu'
import { BEDS, BENCH, CUPBOARD, HIVE_SIGN, JARS, LAMPS, PANEL, SMOKER } from '../../world/cabin/cabinclues.js'
import { JETTY, WATER, YARD, groundAt } from '../../world/cabin/cabinplan.js'
import { bevel, drum, orb, pipe, ring, rod, slab, soft, turned } from '../home/pieces.js'
import { BRASS, IRON, STEEL, WHITE } from './architecture.js'
import { H, put } from './items.js'
import { Builder } from './kit.js'
import { outboard, packMovable } from './yard.js'

const PLANK = 0xa98a62, GREEN = 0x3f5a4a, FALU = 0x8a2f22, RED = 0xb5322a, DARK = 0x0e0b09, BEANS = [0xe9dcc0, 0x7a3a28, 0x2a2420, 0xc9a86a]
const crank = B => { B.add(pipe([[0, 0, 0], [.14, 0, 0], [.14, -.25, 0], [.3, -.25, 0]], .016, 14, 8), IRON, {}, 'brushed'); B.add(rod([.16, -.25, 0], [.3, -.25, 0], .024, 10), PLANK, {}, 'wood') }
// a page of the diary, folded
const page = (B, x, y, z, ry, rx = 0) => B.at(x, y, z, ry, () => B.add(bevel(.13, .17, .004, .001), 0xefe6cc, {}, 'paper'), { rx })

export function buildPuzzles(M, { low = false } = {}) {
  const root = new THREE.Group(); root.name = 'puzzles'
  // build(B) round a pivot at (x, y, z) turned ry, as a group
  const part = (name, x, y, z, ry, build, { outdoors = true, casts = true, to = root } = {}) => {
    const B = new Builder()
    B.in('puzzle', () => build(B))
    const g = packMovable(B, M, low, name, casts, outdoors)
    g.position.set(x, y, z); g.rotation.y = ry; to.add(g)
    return g
  }

  // ---------- the loft: a little door in the boards, the key on its nail behind it ----------
  const { w, h } = PANEL, inside = { outdoors: false, casts: false }
  const niche = part('panel niche', PANEL.x, PANEL.y, PANEL.z, H, B => { B.add(slab(w, h, .004), DARK, { z: .004 }); for (const s of [-1, 1]) { B.add(bevel(.03, h, .05, .004), 0x7a5230, { x: s * (w / 2 + .012), z: .024 }, 'wood', { grain: 'y' }); B.add(bevel(w + .054, .03, .05, .004), 0x7a5230, { y: s > 0 ? h : -.03, z: .024 }, 'wood', { grain: 'x' }) } }, inside)
  const key = part('key', PANEL.x, PANEL.y, PANEL.z, H, B => { B.at(.07, .26, .02, 0, () => { B.add(ring(.03, .007, 18, 7), BRASS, {}, 'brushed'); B.add(rod([0, -.03, 0], [0, -.16, 0], .007, 8), BRASS, {}, 'brushed'); for (const y of [-.15, -.12]) B.add(slab(.035, .016, .008), BRASS, { x: .018, y }, 'brushed') }); page(B, -.08, .04, .02, 0) }, inside)
  const panel = part('panel door', PANEL.x + .052, PANEL.y, PANEL.z + w / 2, H, B => { for (let i = 0; i < 3; i++) B.add(bevel(w / 3 - .003, h, .016, .003), 0x9a6a3e, { x: (i + .5) * w / 3 }, 'wood', { grain: 'y' }) }, inside)

  // ---------- the boathouse: its doors, the motor on a trestle inside ----------
  const S = YARD.bathus, sy = groundAt(S.x, S.z), face = S.z + S.d / 2 + .04
  const doors = [-1, 1].map(s => part('boathouse door', S.x + s * 1.43, sy, face, 0, B => { B.add(bevel(1.42, 2.1, .04, .005), GREEN, { x: -s * .715 }, 'plank', { grain: 'y' }); for (const y of [.35, 1.65]) B.add(bevel(1.2, .06, .02, .004), IRON, { x: -s * .66, y, z: .03 }, 'brushed'); if (s > 0) B.add(bevel(.14, .18, .05, .01), IRON, { x: -1.36, y: 1.02, z: .045 }, 'brushed') }))
  part('trestle', S.x, sy, S.z + 1.5, 0, B => { B.add(bevel(.9, .08, .1, .006), PLANK, { y: .82 }, 'wood', { grain: 'x' }); for (const a of [-1, 1]) for (const b of [-1, 1]) B.add(rod([a * .36, .84, 0], [a * .44, 0, b * .28], .025, 8), PLANK, {}, 'wood') })
  const motor = part('motor', S.x, sy + .66, S.z + 1.64, 0, outboard)

  // ---------- the cupboard by the woodshed, facing east ----------
  const C = CUPBOARD, cy = groundAt(C.x, C.z), front = C.x + C.d / 2
  part('cupboard', C.x, cy, C.z, H, B => {
    const W = C.w, D = C.d, T = C.h
    for (const s of [-1, 1]) B.add(bevel(.04, T, D, .005), FALU, { x: s * (W / 2 - .02) }, 'plank', { grain: 'y' })
    B.add(bevel(W, T, .03, .005), FALU, { z: -D / 2 + .02 }, 'plank', { grain: 'y' }); for (const y of [0, .62, T - .04]) B.add(bevel(W - .06, .04, D - .04, .005), PLANK, { y }, 'wood', { grain: 'x' }); B.add(bevel(W + .14, .05, D + .16, .008), 0x4a4744, { y: T + .02, rx: .1 }, 'shingle')
    B.blob(0, 0, 0, W * .6, D * .8, .5)
  })
  const petrol = part('petrol', C.x, cy, C.z, H, B => { B.at(.1, .66, .02, .1, () => { B.add(soft(.34, .38, .17, .035), RED, {}, 'plain', { rough: .35 }); B.add(pipe([[-.1, .38, 0], [-.09, .45, 0], [.06, .45, 0], [.07, .38, 0]], .013, 14, 7), RED); B.add(drum(.03, .03, .05, 12), 0x1c1c1c, { x: .13, y: .38 }); for (const s of [-1, 1]) B.add(bevel(.3, .02, .004, .001), 0x8f241e, { y: .18, z: .087, rz: s * .8 }) }); page(B, -.28, .66, .1, .2, -.1) })
  const hatches = [-1, 1].map(s => part('cupboard door', front + .012, cy + .03, C.z - s * C.w / 2, H, B => { const q = C.w / 2 - .004; B.add(bevel(q, C.h - .05, .03, .005), FALU, { x: -s * q / 2 }, 'plank', { grain: 'y' }); for (const y of [.2, 1.2]) B.add(bevel(q * .8, .05, .014, .003), IRON, { x: -s * q * .42, y, z: .02 }, 'brushed') }))
  const lock = part('lock', front + .05, cy + .78, C.z, H, B => { B.add(bevel(.3, .05, .02, .004), IRON, { y: .1 }, 'brushed'); B.add(pipe([[-.045, .05, .03], [-.045, .13, .03], [.045, .13, .03], [.045, .05, .03]], .01, 16, 7), STEEL, {}, 'brushed'); B.add(bevel(.15, .1, .05, .01), BRASS, { y: -.04, z: .03 }, 'brushed'); for (let i = 0; i < 4; i++) B.add(rod([-.052 + i * .033, .01, .05], [-.03 + i * .033, .01, .05], .024, 12), 0xf0ead8, {}, 'plain', { rough: .4 }) })

  // ---------- the bench by the greenhouse, its five jars facing west ----------
  part('jars', BENCH.x, groundAt(BENCH.x, BENCH.z), BENCH.z, -H, B => {
    const { w: W, d: D, h: T } = BENCH
    for (let i = 0; i < 4; i++) B.add(bevel(W, .03, D / 4 - .006, .005), 0x9a9184, { y: T - .03, z: (i - 1.5) * D / 4 }, 'wood', { grain: 'x' })
    for (const a of [-1, 1]) for (const b of [-1, 1]) B.add(bevel(.06, T - .03, .06, .005), 0x9a9184, { x: a * (W / 2 - .08), z: b * (D / 2 - .05) }, 'wood', { grain: 'y' })
    JARS.forEach(([crop, n], i) => B.at((i - 2) * .36, T, .04, 0, () => {
      B.glass(turned([[0, .002], [.088, .002], [.095, .014], [.095, .21], [.07, .235], [.07, .25]], 24), 0xe4eeec); B.add(drum(.076, .076, .03, 20), [BRASS, WHITE, RED][i % 3], { y: .245 }, 'brushed')
      // (the seeds as big as they can be, so that they can be counted)
      for (let k = 0; k < n; k++) { const row = k / 3 | 0, of = Math.min(3, n - row * 3), x = ((k % 3) - (of - 1) / 2) * .052; B.add(orb(.024, 2), BEANS[i % 4], { x, y: .03 + row * .046, z: .05, sz: .7 }, 'plain', { rough: .35 }) }
      B.card(.13, .13, 'gronsak' + BEDS.indexOf(crop), { y: .36, z: .03, rx: -.1 }, 'paper'); B.add(bevel(.14, .14, .006, .001), PLANK, { y: .29, z: .024, rx: -.1 }, 'wood')
    }))
  })

  // ---------- the smoker in the attic ----------
  const smoker = part('smoker', SMOKER.x, SMOKER.y, SMOKER.z, .6, B => { B.add(drum(.07, .07, .2, 20), STEEL, {}, 'brushed'); B.add(turned([[.07, .2], [.05, .27], [.018, .33], [.016, .36], [0, .36]], 20), STEEL, {}, 'brushed'); for (const s of [-1, 1]) B.add(bevel(.16, .2, .012, .004), 0x8a5a34, { y: .02, z: -.11 - (s > 0 ? 0 : .07), rx: s * .08 }, 'wood'); B.add(soft(.14, .17, .06, .02), 0x5a2f20, { y: .035, z: -.145 }, 'plain', { rough: .7 }) }, inside)

  // ---------- by the hives: the sign, and the crank on a lid ----------
  const hg = groundAt(HIVE_SIGN.x, HIVE_SIGN.z)
  part('hive sign', HIVE_SIGN.x, hg, HIVE_SIGN.z, -H - .5, B => { B.add(rod([0, -.2, -.02], [0, 1.3, -.02], .035, 8), PLANK, {}, 'bark'); B.add(bevel(.78, .4, .025, .005), PLANK, { y: .92 }, 'wood', { grain: 'x' }); B.card(.72, .343, 'bikupeskylt', { y: 1.12, z: .0135 }, 'paper') })
  const [bx, bz] = YARD.bikupor[0], lid = part('crank', bx - .2, groundAt(bx, bz) + .99, bz - .14, .6, B => B.at(0, 0, 0, 0, () => crank(B), { rx: H }))

  // ---------- the well, which stands turned .3 (yard.js) ----------
  const W0 = YARD.brunn, well = new THREE.Group(); well.name = 'well'; well.position.set(W0.x, groundAt(W0.x, W0.z), W0.z); well.rotation.y = .3; root.add(well)
  const winch = part('winch', .78, 1.1, 0, 0, crank, { to: well })
  const bucket = part('bucket', 0, 0, .07, 0, B => { put(B, 'woodBucket:0', 0, 0, 0, { shade: false, s: .9 }); B.add(rod([0, .3, 0], [0, 1.6, 0], .008, 5), 0xc9b07a) }, { to: well })
  const tin = part('tin', 0, .17, 0, .5, B => { B.add(bevel(.17, .07, .12, .008), 0x4f6a6a, {}, 'plain', { rough: .35 }); B.add(bevel(.18, .02, .13, .006), 0x3f5a5a, { y: .065 }, 'plain', { rough: .35 }) }, { to: bucket })

  // ---------- the lamps on the shore ----------
  const lamps = LAMPS.map((p, i) => {
    part('shore lamp', p.x, p.y, p.z, i, B => { B.add(rod([0, -.3, 0], [0, 1.25, 0], .045, 10), WHITE, {}, 'wood'); B.add(rod([0, .7, 0], [0, .95, 0], .048, 10), RED, {}, 'wood'); B.add(bevel(.22, .02, .22, .005), IRON, { y: 1.25 }); B.add(new THREE.ConeGeometry(.17, .12, 4).rotateY(Math.PI / 4), IRON, { y: 1.62 }); for (const a of [-1, 1]) for (const b of [-1, 1]) B.add(rod([a * .09, 1.26, b * .09], [a * .09, 1.56, b * .09], .008, 5), IRON); B.glass(slab(.17, .29, .17), 0xe4eeec, { y: 1.265 }) })
    return part('shore light', p.x, p.y, p.z, 0, B => { B.glow(drum(.055, .045, .2, 14), 0xffb45a, { y: 1.29 }, .84); B.glow(orb(.03, 1), 0xffe2a0, { y: 1.5 }, .84) }, { casts: false })
  })

  // ---------- the line from the jetty to the boat's bow ----------
  const b = YARD.bat, ry = b.ry, nx = b.x - 2.3 * Math.sin(ry), nz = b.z - 2.3 * Math.cos(ry), px = JETTY.x1 + .06, jy = JETTY.y
  const line = part('mooring line', 0, 0, 0, 0, B => B.add(pipe([[px, jy + .38, -40.6], [(px + nx) / 2, jy - .04, (-40.6 + nz) / 2], [nx, WATER + .5, nz]], .012, 14, 5), 0xc9b07a, {}, 'weave'), { casts: false })
  return { root, niche, key, panel, doors, motor, petrol, hatches, lock, smoker, lid, winch, bucket, tin, lamps, line }
}
