// The big room: round the fire, the long table, the piano, the bookcase and the clock.
import * as THREE from 'three/webgpu'
import { rng } from '../../world/geo.js'
import { FIRES, HEARTH, boxOf, lamp } from '../../world/cabin/cabinplan.js'
import { bevel, cloth, drum, orb, pillow, pipe, ring, rod, slab, soft, turned } from '../home/pieces.js'
import { fern, monstera, pothos } from '../home/greenery.js'
import { BRASS, IRON } from './architecture.js'
import { armchair, books, chest, curtains, cushion, festoon, framed, ledge, pendant, planar, roundRug, rug, shade, sheepskin, shelves, stool, table } from './furniture.js'
import { H, printed, put } from './items.js'

export const plant = (B, make, ...a) => { const parts = [], leaves = []; make(parts, leaves, ...a); B.parts(parts); B.parts(leaves, 'leaf') }
// a fire of birch logs on its embers: at (x, y, z), w wide
export function fire(B, x, y, z, w) {
  B.at(x, y, z, 0, () => {
    const r = rng(5)
    for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * w * .5, hot = r() < .55; const xf = { x: Math.cos(a) * d, y: r() * .02, z: Math.sin(a) * d * .5, rx: r() * 3, ry: r() * 3 }; if (hot) B.glow(orb(r.range(.012, .026), 0), [0xff4a10, 0xff7a20, 0xd83008][i % 3], xf, r.range(.25, .7)); else B.add(orb(r.range(.012, .03), 0), 0x2a2422, xf, 'soil') }
    for (const [lx, ly, lz, ry, rz] of [[-.02, .06, .05, .12, 0], [.03, .065, -.06, -.16, .05], [0, .145, 0, .5, -.1], [-.03, .12, .02, -.7, .24]]) { B.add(drum(w * .085, w * .095, w * .82, 9).translate(0, -w * .41, 0).rotateZ(H), 0x5a4a40, { x: lx, y: ly, z: lz, ry, rz }, 'birch'); for (let k = 0; k < 3; k++) B.glow(bevel(w * .2, .007, .02, .002), 0xff5a14, { x: lx + (k - 1) * w * .22, y: ly - w * .07, z: lz + w * .06, ry, rz }, .55) }
    for (const [fx, fz, fw, fh] of [[-.12, .02, .19, .3], [.09, -.02, .22, .38], [0, .05, .16, .24], [.17, .03, .12, .19], [-.2, 0, .11, .2], [.02, -.06, .2, .34]]) B.flame(fx * w / .6, .06, fz, fw * w / .6, fh * w / .6)
  })
}
const laid = (B, x, y, z, ry, c) => B.at(x, y, z, ry, () => { put(B, 'bluePlate', 0, 0, 0); put(B, 'bowl:' + c, 0, .012, 0, { s: .82, shade: false }); put(B, 'fork', -.17, .002, 0); put(B, 'knife', .165, .002, 0); put(B, 'spoon', .2, .002, 0); put(B, 'glass', .15, 0, -.17); B.card(.09, .09, 'checkRed', { x: -.23, y: .004, rx: -H, rz: .2 }, 'weave') })

export function furnishStuga(B) {
  B.in('stuga', () => {
    // ---------- round the fire ----------
    const [fx, fy, fz] = FIRES[0]; fire(B, fx, fy - .2, fz + .13, .6)
    for (const s of [-1, 1]) { B.add(rod([fx + s * .3, .41, fz + .02], [fx + s * .3, .41, fz + .3], .012, 7), IRON, {}, 'brushed'); B.add(turned([[0, 0], [.02, 0], [.012, .04], [.018, .12], [.026, .15], [0, .18]], 12), BRASS, { x: fx + s * .3, y: .4, z: fz - .03 }, 'brushed') }
    put(B, 'poker', -3.42, .07, .2, { ry: Math.PI }); put(B, 'bellows', -5.4, .06, .02, { ry: 1.2, rz: 0 }); put(B, 'basketWood', -3.35, 0, .72)
    { const d = boxOf('stuga', 'vedlar'), r = rng(9); B.at(d.x, 0, d.z, 0, () => { B.add(bevel(d.w, .03, d.d, .005), 0x6a4a30, { y: .05 }, 'wood'); for (const s of [-1, 1]) B.add(bevel(.035, .95, d.d, .006), 0x6a4a30, { x: s * (d.w / 2 - .02) }, 'wood'); for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) put(B, 'log:' + Math.floor(r() * 3), -d.w / 2 + .11 + i * .132 + (j % 2) * .03, .135 + j * .108, r.range(-.03, .03), { ry: H + r.range(-.05, .05), rx: r() * 6, s: 1.12 }); B.blob(0, 0, 0, .7, .4, .6) }); put(B, 'basket:.16', d.x + .3, .88, d.z + .02); put(B, 'newspaper:1', d.x - .3, .885, d.z, { ry: .3 }); put(B, 'matches', d.x - .02, .886, d.z - .16, { ry: .4 }) }
    // the shelf over it, crowded as such shelves are
    const my = 1.622, mz = HEARTH.z0 - .05
    const on = (what, x, z = 0, ry = Math.PI, o = {}) => put(B, what, x, my, mz + z, { ry, ...o })
    on('mantelClock', -4.6, .04); on('candle:0', -5.55, 0); on('candle:0', -3.65, 0); on('duck', -5.2, .02, Math.PI + .25, { s: .8 }); on('foto:1', -5.0, .06, Math.PI - .12); on('foto:9', -4.22, .06, Math.PI + .1); on('bottleShip', -3.94, -.02, Math.PI + .1); on('shells', -4.9, -.08); on('matchHolder', -4.38, -.08); on('stones', -5.38, -.07); on('tealight:0', -4.2, -.11); on('tealight:1', -4.84, -.12); on('pipeStand', -4.05, -.1, Math.PI, { s: .7 })
    framed(B, 'havet', -4.6, 2.18, .366, Math.PI, .66, .47, { color: 0xb08a48, wide: .05 })
    for (let i = 0; i < 5; i++) put(B, 'herbs:' + i % 4, -5.45 + i * .1, 1.47, .13, { shade: false, s: .62 })
    // socks drying
    for (const [x, k] of [[-3.86, 0xb5433a], [-3.75, 0xe6dcc4]]) { B.add(soft(.075, .2, .02, .009), k, { x, y: 1.25, z: .09 }, 'knit'); B.add(soft(.13, .07, .022, .01), k, { x: x - .03, y: 1.2, z: .09 }, 'knit') }

    // ---------- the sofa ----------
    const s = boxOf('stuga', 'soffa')
    roundRug(B, -4.75, -1.0, 1.32)
    B.at(s.x, 0, s.z, 0, () => {
      const c = 0x4d6a66, w = s.w, S = 'weave'
      for (const a of [-1, 1]) for (const b of [-1, 1]) B.add(drum(.026, .016, .12, 10), 0x4a3020, { x: a * (w / 2 - .1), z: b * .36 }, 'wood')
      B.add(soft(w, .24, .88, .05), c, { y: .11 }, S); B.add(soft(w, .58, .24, .09), c, { y: .32, z: -.34, rx: -.1 }, S)
      for (const a of [-1, 1]) { B.add(soft(.2, .36, .86, .08), c, { x: a * (w / 2 - .1), y: .3 }, S) }
      for (let i = 0; i < 3; i++) { const u = (i - 1) * (w - .42) / 3; B.add(pillow((w - .42) / 3 + .02, .7, .2, 9), c, { x: u, y: .32, z: .1 }, S); B.add(pillow((w - .42) / 3, .46, .2, 9), c, { x: u, y: .7, z: -.12, rx: 1.3 }, S) }
      B.blob(0, 0, 0, w * .56, .62, .6)
      cushion(B, 0, -.78, .72, .1, .25, .44, { rx: 1.2 }); cushion(B, 4, -.48, .7, .08, -.12, .4, { rx: 1.15 }); cushion(B, 2, .82, .72, .1, -.3, .44, { rx: 1.2 }); cushion(B, 7, .5, .7, .13, .1, .36, { rx: 1.1 })
      // a blanket thrown over the arm, a crocheted one along the back
      B.leaf(printed(cloth(10, 16, (u, v) => { const t = v * 1.5, y = t < .55 ? .1 + t : t < .8 ? .68 + Math.sin((t - .55) / .25 * 3.14) * .02 : .67 - (t - .8) * .5, x = t < .55 ? w / 2 + .012 + Math.sin(u * 14) * .008 : t < .8 ? w / 2 - (t - .55) * .9 : w / 2 - .235 - (t - .8) * .35; return [x, y, -.02 + (u - .5) * .52 + Math.sin(t * 4) * .02] }), 10, 16), 0xffffff, {}, { surf: 'pile', art: 'quiltC' })
      B.leaf(printed(cloth(22, 8, (u, v) => [(u - .5) * 1.1 - .2, v < .4 ? .55 + v * .94 : v < .6 ? .926 + Math.sin((v - .4) / .2 * 3.14) * .012 : .926 - (v - .6) * .5, v < .4 ? -.515 - v * .1 : v < .6 ? -.555 + (v - .4) * 1.45 : -.265 + (v - .6) * .16 + Math.sin(u * 30) * .003]), 22, 8), 0xffffff, {}, { surf: 'knit', art: 'plaidC' })
      put(B, 'openBook:1', .1, .53, .16, { ry: .5 })
    })
    // the low table: an old chest top, coffee for two
    { const t = boxOf('stuga', 'soffbord'), y = .44; table(B, t.x, t.z, t.w, t.d, y, 0, 0x8a5f38, { apron: .05, leg: .07, top: .045 }); B.add(bevel(t.w - .2, .02, t.d - .16, .004), 0x8a5f38, { x: t.x, y: .14, z: t.z }, 'wood'); B.add(planar(slab(.62, .002, .4), .62, .4), 0xffffff, { x: t.x - .06, y, z: t.z }, 'weave', { art: 'cloth' })
      const p = (what, x, z, ry = 0, o = {}) => put(B, what, t.x + x, y + .003, t.z + z, { ry, ...o })
      p('coffee:0', -.28, .12, .4); p('coffee:1', .12, -.12, 2.6); p('cinnamon', -.08, .05, 0, { s: .72 }); p('candle:1', .33, .14); p('glasses', .32, -.12, 2.2); p('newspaper', .4, -.02, -.3); p('sugar', -.32, -.12, 0, { s: .75 }); p('cards', -.2, -.24, .1, { s: .8 }); p('tealight:2', .2, .2); p('bouquet:0', .02, .22, 0, { s: .62 })
      put(B, 'bookPile:1', t.x - .28, .16, t.z); put(B, 'game:0', t.x + .22, .16, t.z, { ry: .1 }); put(B, 'game:3', t.x + .22, .206, t.z, { ry: -.05 }); put(B, 'album', t.x + .2, .253, t.z, { ry: .2 }) }
    // the armchair in the corner by the window, slippers before it
    armchair(B, -6.35, -1.05, 1.05, 0x8a4a38, { cushion: 1, throwArt: 'plaidB' }); put(B, 'slippers:0', -5.72, .012, -.62, { ry: 1.5 }); put(B, 'knitting', -6.32, .5, -1.0, { ry: 1.2 }); put(B, 'yarn:0', -5.98, .012, -1.5); put(B, 'yarn:2', -5.88, .012, -1.4)
    // the rocking chair, a sheepskin on it
    B.at(-3.42, 0, -.62, -.95, () => {
      const c = 0x2f2a26
      for (const a of [-1, 1]) { B.add(pipe([[a * .24, .1, -.52], [a * .24, .03, -.25], [a * .24, .015, 0], [a * .24, .035, .3], [a * .24, .1, .5]], .018, 18, 8), c, {}, 'wood'); for (const [y0, z0, z1] of [[.42, .17, .22], [.42, -.18, -.24]]) B.add(rod([a * .2, y0, z0], [a * .24, .04, z1], .015, 9), c, {}, 'wood'); B.add(pipe([[a * .25, .66, -.22], [a * .29, .67, 0], [a * .28, .655, .24]], .019, 10, 8), c, {}, 'wood'); B.add(rod([a * .22, .43, .16], [a * .28, .655, .2], .013, 8), c, {}, 'wood'); B.add(rod([a * .21, .43, -.2], [a * .22, 1.16, -.42], .017, 9), c, {}, 'wood') }
      B.add(bevel(.48, .035, .46, .012), c, { y: .41 }, 'wood'); for (let i = -3; i < 4; i++) B.add(rod([i * .056, .44, -.2], [i * .058, 1.12, -.41], .008, 7), c, {}, 'wood'); B.add(soft(.52, .13, .03, .014), c, { y: 1.06, z: -.41, rx: -.28 }, 'wood'); B.add(new THREE.CircleGeometry(.05, 16), 0xffffff, { y: 1.125, z: -.388, rx: -.28 }, 'plain', { art: 'cushion0' })
      sheepskin(B, 0, .445, .02, .5, .5); B.at(0, .68, -.24, 0, () => sheepskin(B, 0, 0, 0, .46, .62), { rx: 1.25 }); B.blob(0, 0, 0, .36, .5, .4)
    })
    // the floor lamp behind the sofa's end
    { const [x, y, z] = lamp('golvlampa'); B.add(turned([[0, 0], [.14, 0], [.13, .02], [.03, .035], [.014, .06], [.014, y + .1], [0, y + .1]], 22), BRASS, { x, z }, 'brushed'); shade(B, x, y, z, .13, .22, .26, { color: 0xf2deae }); B.blob(x, 0, z, .18) }

    // ---------- the windows ----------
    for (const id of ['n1', 'n2', 'v1']) curtains(B, id, 'curtain1')
    for (const [what, x] of [['geranium:0', -6.35], ['foto:4', -6.08], ['geranium:1', -5.6]]) put(B, what, x, .865, -4.79, { ry: .1, s: .92 }); for (const [what, x] of [['geranium:2', -1.8], ['sailboat', -1.4], ['heather', -.98]]) put(B, what, x, .865, -4.79, { s: .85 })
    for (const [what, z] of [['geranium:0', -3.5], ['binoculars', -3.1], ['oilLamp:0', -2.6], ['geranium:1', -2.15], ['shells', -1.75]]) put(B, what, -6.98, .715, z, { ry: H, s: .95 })

    // ---------- the sideboard under the window: records and drink ----------
    { const t = boxOf('stuga', 'skank'); chest(B, t.x, t.z, 0, t.w, t.d - .02, .8, [[.3, 3, 'drawer'], [.7, 3, 'door']], 0x3f5f5c, { front: 0x48696a, top: 0x8a5f38 })
      const p = (what, x, z = 0, ry = 0, o = {}) => put(B, what, t.x + x, .8, t.z + z, { ry, ...o })
      const [lx, ly, lz] = lamp('skank'); B.add(turned([[0, 0], [.06, 0], [.075, .06], [.06, .15], [.02, .2], [.014, .3], [0, .3]], 20), 0x9a5a3c, { x: lx, y: .8, z: lz }, 'plain', { rough: .2 }); shade(B, lx, ly, lz, .08, .14, .15)
      // the wireless, the gramophone
      B.at(t.x + .33, .8, t.z, 0, () => { B.add(soft(.42, .26, .2, .03), 0x7a4a2a, {}, 'wood', { rough: .25 }); B.add(slab(.2, .15, .004), 0xc9ab74, { x: -.09, y: .06, z: .1 }, 'weave'); B.card(.17, .06, 'radio', { x: .1, y: .16, z: .1015 }, 'plain', { rough: .2 }); B.glow(slab(.165, .055, .001), 0xffb050, { x: .1, y: .132, z: .1 }, .15); for (const x of [.05, .1, .15]) B.add(drum(.014, .014, .016, 14).rotateX(H), 0xe6dcc4, { x, y: .075, z: .1 }, 'plain', { rough: .3 }) })
      p('foto:2', -.28, -.08, .2); p('foto:12', -.1, -.1, -.1); p('bottle:4', .62, -.08); p('bottle:0', .69, .02); for (const [x, z] of [[-.2, .1], [-.13, .13], [-.06, .1]]) p('wine', x, z); p('lantern', -.62, -.02, .2, { s: .7 }); p('cookieTin:3', -.4, .1, .4, { s: .8 }) }
    ledge(B, -4.42, 1.55, -4.76, 0, .9, .16); [['duck', -.3], ['sailboat', 0], ['oilLamp:1', .3]].forEach(([w, x]) => put(B, w, -4.42 + x, 1.55, -4.67, { s: .8, shade: false }))
    framed(B, 'fyren', -4.42, 2.32, -4.762, 0, .62, .44, { color: 0x3a2a1e, mat: .05 })

    // ---------- the walls ----------
    { const y = 1.92, z = -.3; B.add(rod([-6.93, y + .74, z - .56], [-6.93, y + .74, z + .56], .014, 10), 0x5a3a24, {}, 'wood'); const nx = 20, nz = 26; B.at(-6.93, 0, z, H, () => { B.add(printed(cloth(nx, nz, (u, v) => [(u - .5) * .98, y + .73 - v * 1.42, .03 + Math.sin(u * 9 + v * 2) * .008], .02), nx, nz), 0xffffff, {}, 'fur', { art: 'ryijy', relief: .7 }); for (let i = 0; i < 36; i++) B.add(slab(.008, .1, .006), 0xe0cda4, { x: (i / 35 - .5) * .96, y: y - .79, z: .032 }, 'weave') }) }
    framed(B, 'bjorkar', -6.955, 2.9, -2.6, H, .84, .6, { color: 0xa87c3c, wide: .055 }); framed(B, 'segel', -.72, 2.86, -4.762, 0, .7, .5, { color: 0xa87c3c, wide: .05 }); framed(B, 'algen', -5.9, 2.86, -4.762, 0, .84, .6, { color: 0x5a3a24, wide: .06 }); framed(B, 'vinter', -3.05, 2.86, -4.762, 0, .62, .44, { color: 0xe6dfcd, wide: .05 })
    for (const [i, x, y] of [[0, -.2, 1.72], [1, -.44, 1.96], [2, -.2, 2.2]]) put(B, 'wallPlate', x, y, -4.755, { shade: false, s: .9 + i * .02 })
    // photographs beside the arch to the corridor, and a pair of antlers
    ;[[0, -2.2, 1.98, .2], [5, -2.5, 1.74, .2], [7, -2.52, 2.12, .17], [8, -2.86, 1.96, .2], [10, -3.2, 1.75, .18], [14, -3.22, 2.12, .2], [15, -3.55, 1.95, .18]].forEach(([k, z, y, w]) => framed(B, 'foto' + k, -.1, y, z, -H, w, w * .765, { color: [0x3a2a1e, 0xb08a48, 0xe6dfcd][k % 3], wide: .018, mat: .02, glass: true }))
    B.at(-2.65, 2.62, 1.0, Math.PI, () => { B.add(soft(.2, .26, .03, .012), 0x5a3a24, { y: -.13 }, 'wood'); for (const e of [-1, 1]) { const c = [[0, 0, .02], [e * .14, .06, .1], [e * .3, .22, .12], [e * .32, .42, .1]]; B.add(pipe(c, .017, 18, 7), 0xb59a6c, {}, 'bark'); for (const [k, x, y, z] of [[1, .12, .2, .2], [2, .42, .3, .2], [2, .4, .16, .22]]) B.add(rod(c[k], [e * x, y, z], .012, 6, .004), 0xb59a6c, {}, 'bark') } })

    // ---------- the long table ----------
    { const t = boxOf('stuga', 'bord'), y = .75; rug(B, 'rugA1', t.x, t.z, 1.9, 2.75); table(B, t.x, t.z, t.w, t.d, y, 0, 0x9a6a3e, { leg: .085, apron: .1, top: .045 })
      B.leaf(printed(cloth(12, 26, (u, v) => { const a = (u - .5) * .62, l = (v - .5) * 2.3, over = Math.abs(l) - t.d / 2; return over > 0 ? [a, y + .004 - over, Math.sign(l) * (t.d / 2 + .006 + Math.sin(u * 14) * .006)] : [a, y + .0045, l] }), 12, 26), 0xffffff, { x: t.x, z: t.z }, { surf: 'weave', art: 'cloth' })
      for (const k of ['bank1', 'bank2']) { const b = boxOf('stuga', k); B.at(b.x, 0, b.z, 0, () => { B.add(bevel(b.w, .035, b.d, .008), 0x5c7f6a, { y: .42 }, 'wood', { grain: 'z' }); for (const e of [-1, 1]) B.add(bevel(b.w - .04, .42, .035, .005), 0x5c7f6a, { z: e * (b.d / 2 - .16) }, 'wood', { grain: 'y' }); B.add(bevel(.03, .09, b.d - .36, .004), 0x5c7f6a, { y: .32 }, 'wood', { grain: 'z' }); B.add(planar(soft(b.w - .03, .03, b.d - .1, .012), b.w, b.d), 0xffffff, { y: .455 }, 'rag', { art: 'stripes' }); B.blob(0, 0, 0, .24, .9, .4) }) }
      const o = (what, x, z, ry = 0, q = {}) => put(B, what, t.x + x, y + .005, t.z + z, { ry, ...q })
      for (const [i, z] of [-.62, 0, .62].entries()) { laid(B, t.x - .27, y + .005, t.z + z, -H, i % 4); laid(B, t.x + .27, y + .005, t.z + z, H, (i + 1) % 4) }
      o('candelabra', 0, .02, .3); o('tureen', 0, -.34, H, { s: .85 }); o('loafCut', 0, .4, 1.4, { s: .72 }); o('jug:0', .02, -.68, 2); o('butterDish', -.03, .68, .5, { s: .9 }); o('saltPepper', .06, .22); o('bouquet:2', 0, -.88, 0, { s: .8 }); o('wine', .1, -.18); o('wine', -.12, .22); o('bottle:0', -.09, -.13); o('berries:0', .02, .87, 0, { s: .8 }); o('tealight:0', -.08, -.52); o('tealight:0', .1, .55)
      pendant(B, 'matbord', 3.31, { kind: 'cloth', color: 0xf0d9a4, r: .27 }) }

    // ---------- the piano ----------
    { const t = boxOf('stuga', 'piano'); B.at(t.x, 0, t.z, -H, () => {
      const w = t.d, d = t.w, c = 0x4a2c1c, O = { rough: .18 }
      B.add(bevel(w, 1.18, d * .55, .008), c, { z: -d * .2 }, 'wood', O); B.add(bevel(w + .05, .035, d * .6, .01), c, { y: 1.18, z: -d * .19 }, 'wood', O); for (const s of [-1, 1]) { B.add(bevel(.07, .74, d * .9, .01), c, { x: s * (w / 2 - .035), z: .02 }, 'wood', O); B.add(turned([[0, 0], [.03, 0], [.04, .1], [.025, .2], [.045, .5], [.05, .6], [0, .6]], 14), c, { x: s * (w / 2 - .06), z: d / 2 - .05 }, 'wood', O) }
      B.add(bevel(w - .1, .06, .3, .006), c, { y: .6, z: .12 }, 'wood', O); B.card(w - .16, .15, 'klaviatur', { y: .672, z: .2, rx: -H }, 'plain', { rough: .15 })
      for (let i = 0; i < 52; i++) if (![2, 6].includes(i % 7)) B.add(bevel(.012, .012, .09, .002), 0x15120f, { x: -(w - .16) / 2 + (i + 1) * (w - .16) / 52, y: .672, z: .172 }, 'plain', { rough: .15 })
      B.add(bevel(w - .16, .13, .012, .004), c, { y: .68, z: .1, rx: -.2 }, 'wood', O); B.add(bevel(.62, .02, .05, .004), c, { y: .86, z: .1 }, 'wood', O)
      for (const s of [-1, 1]) { B.add(pipe([[s * .5, .98, .075], [s * .5, .98, .13], [s * .5, 1.02, .15]], .006, 8, 6), BRASS, {}, 'brushed'); B.add(drum(.022, .014, .014, 12), BRASS, { x: s * .5, y: 1.02, z: .15 }, 'brushed'); B.add(drum(.01, .01, .1, 10), 0xf2ead2, { x: s * .5, y: 1.034, z: .15 }); B.flame(s * .5, 1.136, .15, .014, .036) }
      B.at(-.1, .88, .11, 0, () => { B.card(.21, .28, 'noterA', { x: -.11, y: .14 }, 'paper'); B.card(.21, .28, 'noterB', { x: .11, y: .14 }, 'paper') }, { rx: -.2 })
      for (const x of [-.1, .1]) B.add(soft(.05, .02, .12, .008), BRASS, { x, y: .06, z: .14 }, 'brushed')
      B.add(printed(cloth(20, 5, (u, v) => [(u - .5) * .9, v < .75 ? 1.217 : 1.217 - (v - .75) * .5, v < .75 ? -.24 + v * .3 : .012]), 20, 5), 0xffffff, {}, 'weave', { art: 'lace', times: [1, 1] })
      const p = (what, x, z = -.12, ry = 0, q = {}) => put(B, what, x, 1.219, z, { ry, ...q }); p('foto:9', -.55, -.12, .25); p('foto:1', -.36, -.16, .05); p('foto:15', -.18, -.12, -.15); p('bouquet:1', .12, -.12, 0, { s: .75 }); p('papers:3', .55, -.12, .2)
      const [, y] = lamp('piano'); B.add(turned([[0, 0], [.05, 0], [.05, .01], [.012, .02], [.01, y - 1.19], [0, y - 1.19]], 14), BRASS, { x: .36, y: 1.216, z: -.12 }, 'brushed'); shade(B, .36, y + .03, -.12, .05, .085, .1, { color: 0x8fb49a })
      B.blob(0, 0, 0, .85, .42, .6)
    }); stool(B, -.98, -1.07, .18, .5, c0, 'cushion5') }

    // ---------- the clock and the bookcase ----------
    { const t = boxOf('stuga', 'moraklocka'); B.at(t.x, 0, t.z, Math.PI, () => {
      const c = 0x5f7f86, g = 0xcf9a3c; B.add(bevel(.42, .1, .26, .01), c, {}, 'wood'); B.add(bevel(.36, .36, .22, .02), c, { y: .1 }, 'wood')
      const body = new THREE.Shape(); body.moveTo(-.11, .46); body.bezierCurveTo(-.2, .7, -.19, .95, -.09, 1.38); body.lineTo(.09, 1.38); body.bezierCurveTo(.19, .95, .2, .7, .11, .46)
      B.add(new THREE.ExtrudeGeometry(body, { depth: .17, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: 14 }), c, { z: -.09 }, 'wood', { rough: .4 }); B.card(.15, .5, 'mora', { y: .84, z: .094 }, 'plain', { rough: .4 })
      B.add(drum(.19, .19, .2, 34).rotateX(H), c, { y: 1.55, z: -.1 }, 'wood', { rough: .4 }); B.add(ring(.165, .014, 34, 8).rotateX(H), g, { y: 1.55, z: .1 }, 'plain', { rough: .3 }); B.add(new THREE.CircleGeometry(.155, 32), 0xffffff, { y: 1.55, z: .103 }, 'plain', { art: 'urtavla', rough: .3 }); B.add(turned([[0, 0], [.06, 0], [.03, .03], [.05, .06], [.012, .1], [0, .14]], 16), g, { y: 1.74 }, 'plain', { rough: .3 }); B.blob(0, 0, 0, .28, .22, .55)
    }) }
    { const t = boxOf('stuga', 'hylla'), ys = shelves(B, t.x, t.z, Math.PI, t.w, t.d - .01, 2.05, 6, 0x7a5230, { backColor: 0x6a4a2e }); B.at(t.x, 0, t.z, Math.PI, () => {
      const x0 = -t.w / 2 + .035, w = t.w - .07
      books(B, x0, ys[0], .06, w * .55, 0, 11, { high: .31, deep: .2 }); for (let i = 0; i < 9; i++) put(B, 'record:' + i % 8, x0 + w * .6 + i * .036, ys[0], .0, { ry: H + .04 * Math.sin(i), shade: false }); books(B, x0, ys[1], .07, w, 0, 12, { high: .27 }); books(B, x0, ys[2], .07, w * .72, 0, 13, { high: .26 }); books(B, x0 + w * .3, ys[3], .07, w * .7, 0, 14, { high: .25 }); books(B, x0, ys[4], .07, w * .62, 0, 15, { high: .24, small: true })
      put(B, 'foto:6', x0 + w * .88, ys[2], .04, { ry: -.15 }); put(B, 'duck', x0 + w * .14, ys[3], .03, { s: .7, ry: .3 }); put(B, 'globe', x0 + w * .82, ys[4], .02, { s: .8 }); put(B, 'bookPile:0', x0 + w * .68, ys[4], .02, { s: .75, ry: .3 })
      const top = 2.088; put(B, 'suitcase:2', -.22, top, -.02, { s: .8 }); put(B, 'basket:.13', .3, top, 0)
    }); plant(B, pothos, t.x - .02, 2.09, t.z - .05, null, .75, 1, 4); B.add(turned([[0, 0], [.07, 0], [.1, .09], [.11, .14], [.1, .14], [0, .12]], 20), 0xe6dfcd, { x: t.x - .02, y: 2.088, z: t.z - .05 }, 'plain', { rough: .3 }) }

    // ---------- plants, rugs, lights along the beam ----------
    plant(B, monstera, -.42, 0, -2.06, .82, 5); plant(B, fern, -4.02, .0, -4.45, 1.2, 2)
    B.add(turned([[0, 0], [.13, 0], [.16, .3], [.15, .32], [0, .3]], 20), 0x7a8f8c, { x: -4.02, y: -.1, z: -4.45, sy: .3 }, 'stone')
    rug(B, 'rugA0', -2.72, -1.55, .8, 3.0); rug(B, 'rugA2', -2.65, .62, .75, .85)
    festoon(B, [[-6.9, 3.28, -2.95], [-5.6, 3.12, -2.93], [-4.4, 3.26, -2.95], [-3.2, 3.1, -2.93], [-2, 3.26, -2.95], [-1, 3.1, -2.93], [-.1, 3.28, -2.95]], 42)
    // a wreath over the veranda's door, a kantele, snow-shoes on the beam's far wall
    { const r = rng(33); for (let i = 0; i < 130; i++) { const a = i / 130 * 6.283, q = .17 + r.range(-.03, .03); B.leaf(new THREE.PlaneGeometry(.055, .02).translate(.027, 0, 0), [0x4f6f3a, 0x6f8a4a, 0x3f5f34, 0xa8322a][i % 9 === 0 ? 3 : i % 3], { x: -3.05 + Math.cos(a) * q, y: 2.4 + Math.sin(a) * q, z: -4.72 + r() * .02, rz: a + 1.2 + r(), ry: r.range(-.6, .6) }) } }
    { const guitar = (x, y, z, ry, rz) => B.at(x, y, z, ry, () => { const c = 0xb5702c; for (const [cy, r] of [[.17, .19], [.42, .145]]) B.add(drum(r, r, cy < .3 ? .09 : .086, 28).rotateX(H), c, { y: cy, z: cy < .3 ? -.045 : -.043 }, 'wood', { rough: .18 }); B.add(bevel(.2, .16, .082, .01), c, { y: .22 }, 'wood', { rough: .18 }); B.add(new THREE.CircleGeometry(.045, 20), 0x1a120c, { y: .37, z: .0465 }); B.add(bevel(.05, .5, .025, .005), 0x3a2418, { y: .5, z: .045 }, 'wood'); B.add(bevel(.07, .15, .02, .005), 0x3a2418, { y: 1.0, z: .035, rx: -.2 }, 'wood'); B.add(bevel(.13, .02, .015, .004), 0x3a2418, { y: .13, z: .05 }, 'wood'); for (let i = 0; i < 6; i++) B.add(rod([-.016 + i * .0064, .14, .062], [-.016 + i * .0064, 1.0, .073], .0006, 3), BRASS, {}, 'brushed') }, { rx: -.2, rz }); guitar(-.55, 0, -2.42, -H - .5, 0) }
    // the way in from the corridor: a cat's bowl, the light switch
    for (const [x, z, k] of [[-.32, .42, 0xa8322a], [-.32, .58, 0x35597c]]) B.add(turned([[0, .004], [.05, .004], [.065, .0], [.055, .03], [.045, .012], [0, .01]], 18), k, { x, z }, 'plain', { rough: .2 })
  })
}
const c0 = 0x4a2c1c
