// The kitchen and the pantry: the counter with its crowd of things, the open shelves, the range, the painted dresser, and
// a wall of jars.
import * as THREE from 'three/webgpu'
import { rng } from '../../world/geo.js'
import { FIRES, boxOf, lamp } from '../../world/cabin/cabinplan.js'
import { bevel, cloth, drum, orb, pipe, rod, slab, soft, turned } from '../home/pieces.js'
import { herb } from '../home/greenery.js'
import { BRASS, IRON, SAGE, STEEL } from './architecture.js'
import { chair, chest, cupPull, curtains, framed, hooks, knob, ledge, pendant, pinned, rug, shade, shelves, stool, table } from './furniture.js'
import { H, printed, put } from './items.js'
import { plant } from './stuga.js'

const TOP = .9
export function furnishKitchen(B) {
  B.in('kok', () => {
    // ---------- the counter along the yard's wall, seen from the room: its own +x is west ----------
    const c = boxOf('kok', 'bank')
    B.at(c.x, 0, c.z, Math.PI, () => {
      const w = c.w, d = c.d, x0 = -w / 2, color = SAGE, sink = [1.05, 1.75], n = 8, u = w / n
      B.add(bevel(w, .08, d - .07, .003), 0x5c6a58, { z: -.035 }, 'wood'); for (const [a, b, h] of [[x0, x0 + sink[0], TOP - .12], [x0 + sink[0], x0 + sink[1], TOP - .3], [x0 + sink[1], w / 2, TOP - .12]]) B.add(bevel(b - a, h, d - .03, .004), color, { x: (a + b) / 2, y: .08, z: -.015 }, 'wood')
      // fronts: drawers over doors, a bank of drawers, an open bay for the baking trays
      for (let i = 0; i < n; i++) {
        const x = x0 + (i + .5) * u, z = d / 2 - .012, front = (y, h, door) => { B.add(bevel(u - .014, h - .012, .02, .005), color, { x, y: y + .006, z }, 'wood', { grain: door ? 'y' : 'x', rough: .42 }); B.add(bevel(u - .12, h - .11, .008, .004), 0x95a68c, { x, y: y + .055, z: z + .012 }, 'bead', { rough: .45 }) }
        if (i === 2 || i === 5) { let y = .09; for (const h of [.27, .22, .17, .12]) { front(y, h); cupPull(B, x, y + h / 2, z + .016); y += h } } else { front(.09, .62, true); knob(B, x + (i % 2 ? -1 : 1) * (u / 2 - .05), .55, z + .012); front(.71, .16); cupPull(B, x, .785, z + .016) }
      }
      // the top: beech staves, in two lengths round the sink
      const top = (a, b, z0 = -d / 2, z1 = d / 2 + .012) => { const k = 9; for (let i = 0; i < k; i++) { const s = (z1 - z0) / k; if (b - a > .02) B.add(bevel(b - a, .04, s - .0006, .0012), [0xc08e58, 0xb98550, 0xc89862][i % 3], { x: (a + b) / 2, y: TOP - .04, z: z0 + (i + .5) * s }, 'wood', { grain: 'x', rough: .34 }) } }
      top(x0, x0 + sink[0]); top(x0 + sink[1], w / 2)
      // the sink of enamel, its brass tap, dishes left in it
      const sx = x0 + (sink[0] + sink[1]) / 2, sw = sink[1] - sink[0], E = { rough: .12 }
      B.add(bevel(sw, .02, .06, .008), 0xf2f0e8, { x: sx, y: TOP - .01, z: d / 2 - .02 }, 'plain', E); B.add(bevel(sw, .02, .09, .008), 0xf2f0e8, { x: sx, y: TOP - .01, z: -d / 2 + .045 }, 'plain', E)
      for (const s of [-1, 1]) B.add(bevel(.045, .02, d, .008), 0xf2f0e8, { x: sx + s * (sw / 2 - .022), y: TOP - .01 }, 'plain', E); B.add(slab(sw - .06, .008, d - .12), 0xe9e7de, { x: sx, y: TOP - .2 }, 'plain', E)
      for (const s of [-1, 1]) { B.add(slab(.01, .2, d - .12), 0xf2f0e8, { x: sx + s * (sw / 2 - .045), y: TOP - .2 }, 'plain', E); B.add(slab(sw - .08, .2, .01), 0xf2f0e8, { x: sx, y: TOP - .2, z: s * (d / 2 - .055) }, 'plain', E) } B.add(bevel(sw + .02, .22, .03, .008), 0xf2f0e8, { x: sx, y: TOP - .21, z: d / 2 + .004 }, 'plain', E)
      B.add(pipe([[sx, TOP, -d / 2 + .05], [sx, TOP + .2, -d / 2 + .05], [sx, TOP + .29, -d / 2 + .1], [sx, TOP + .27, -d / 2 + .2], [sx, TOP + .22, -d / 2 + .22]], .012, 20, 10), BRASS, {}, 'brushed'); for (const s of [-1, 1]) { B.add(drum(.014, .018, .05, 12), BRASS, { x: sx + s * .1, y: TOP, z: -d / 2 + .05 }, 'brushed'); for (let k = 0; k < 4; k++) B.add(rod([sx + s * .1, TOP + .056, -d / 2 + .05], [sx + s * .1 + Math.cos(k * 1.57) * .03, TOP + .056, -d / 2 + .05 + Math.sin(k * 1.57) * .03], .005, 6), BRASS, {}, 'brushed'); B.add(orb(.008), s > 0 ? 0xb0342b : 0x35597c, { x: sx + s * .1, y: TOP + .062, z: -d / 2 + .05 }) }
      const S = (what, x, y, z, ry = 0, q = {}) => put(B, what, sx + x, TOP - .19 + y, z, { ry, shade: false, ...q }); S('plate:1', -.1, .0, .02, 0); S('plate:0', -.09, .014, .03); S('bowl:1', -.09, .03, .02); S('cup:3', .12, 0, .1, 2); S('spoon', .06, .005, .0, .6); S('mug:1', .16, 0, -.06, 1)

      // ---------- on it, from the sink's end to the bread ----------
      const p = (what, x, z = 0, ry = 0, q = {}) => put(B, what, x0 + x, TOP, z, { ry, ...q })
      // the dish rack
      B.at(x0 + .68, TOP, 0, 0, () => { B.add(bevel(.5, .012, .4, .004), 0xdfe3dc, {}, 'plain', { rough: .3 }); for (const z of [-.12, .12]) for (const y of [.03, .13]) B.add(rod([-.22, y, z], [.22, y, z], .004, 6), STEEL, {}, 'brushed'); for (let i = 0; i < 12; i++) { B.add(rod([-.21 + i * .038, .03, -.12], [-.21 + i * .038, .13, -.12], .002, 5), STEEL, {}, 'brushed'); B.add(rod([-.21 + i * .038, .03, -.12], [-.21 + i * .038, .03, .12], .002, 5), STEEL, {}, 'brushed') } for (let i = 0; i < 6; i++) B.at(-.19 + i * .042, .15, -.01, H, () => put(B, 'plate:' + [0, 0, 1, 2, 0, 3][i], 0, 0, 0, { shade: false, s: .92 }), { rx: H - .1 }); for (let i = 0; i < 3; i++) put(B, 'glass', .1 + i * .06, .125, .07, { rx: Math.PI, shade: false }); put(B, 'mug:4', .15, .1, -.05, { rx: Math.PI - .2, shade: false }); put(B, 'cup:0', .08, .09, -.04, { rx: Math.PI, shade: false }) })
      p('foldedTowels:1', .22, -.12, .05, { s: .72 }); p('soapDish', 1.88, .1, .2); p('brush:0', 1.88, -.02, .3, { s: .7 }); p('bottle:2', 1.85, -.2); p('sponge', 1.83, .18, 0, { s: .62 }); p('shampoo:0', 1.94, -.18)
      p('pumpkin:0', .26, .14, 0, { s: .8 }); p('pumpkin:1', .43, .02, 1, { s: .62 })
      // the middle: baking under way
      p('mixing:0', 2.35, .05); B.add(turned([[0, 0], [.06, .006], [.1, .0], [0, .03]], 20), 0xf0e4c8, { x: x0 + 2.35, y: TOP + .075, z: .05 }, 'plaster'); { const y = TOP; B.add(rod([x0 + 2.3, y + .08, .03], [x0 + 2.47, y + .24, -.06], .008, 8), 0xd9bd92, {}, 'wood') }
      p('scale', 2.72, -.12, .15); p('basketEggs', 2.66, .16, .4); p('pack:mjol', 2.45, -.18, -.15); p('pack:socker', 2.57, -.2, .2); p('rollingPin', 2.98, .2, .35); p('flat:choklad', 3.02, .06, .5); p('measures', 2.88, .04, 1)
      { const x = x0 + 3.12, z = -.02; B.add(new THREE.CircleGeometry(.16, 24).rotateX(-H), 0xf6f0e2, { x, y: TOP + .0012, z, sx: 1.4 }, 'plaster'); B.add(drum(.12, .125, .012, 26), 0xe6cda0, { x, y: TOP + .001, z }, 'plaster'); const r = rng(4); for (let i = 0; i < 7; i++) B.add(drum(.017, .017, .008, 10), 0xc98a4a, { x: x + r.range(-.25, .25), y: TOP + .001, z: z + .19 + r() * .04 }, 'soil', { relief: .4 }) }
      p('butterDish', 3.38, .1, .3); p('jug:1', 3.36, -.17, 2.4); p('utensils', 3.55, -.2); p('board:2', 3.72, -.27, 0, { rx: H - .16, shade: false }); p('board:0', 3.92, -.262, .1, { rx: H - .12, shade: false }); p('loafCut', 3.85, .1, 1.35, { s: .9 }); p('knacke', 4.18, -.16, .3)
      p('coffeePot', 4.4, .1, 2.2); p('grinder', 4.42, -.17, .3); p('tin:0', 4.58, -.2); p('tin:1', 4.7, -.2); p('tin:3', 4.82, -.2); p('mug:3', 4.6, .12, 1); p('mug:5', 4.7, .05, 2.5); p('sugar', 4.82, .1, 0, { s: .85 }); p('candle:0', 2.12, -.18)
      // a cloth over the edge
      put(B, 'towel:1', x0 + 2.2, TOP + .005, d / 2 + .012, { shade: false, s: .8 })

      // ---------- open shelves on both sides of the window ----------
      const back = -d / 2 + .012, rack = (a, b, ys) => { for (const y of ys) { B.add(bevel(b - a, .03, .24, .005), 0xa8794a, { x: (a + b) / 2, y, z: back + .12 }, 'wood', { grain: 'x' }); for (const x of [a + .12, b - .12]) B.add(pipe([[x, y - .16, back + .004], [x, y - .06, back + .02], [x, y - .008, back + .18]], .008, 10, 6), IRON, {}, 'brushed') } }
      const L0 = x0 + .12, L1 = x0 + 1.3, R0 = w / 2 - 1.86, R1 = w / 2 - .16; rack(L0, L1, [1.42, 1.78, 2.12]); rack(R0, R1, [1.42, 1.78, 2.12])
      const s = (what, x, y, z = 0, ry = 0, q = {}) => put(B, what, x, y + .03, back + .12 + z, { ry, ...q })
      for (let i = 0; i < 3; i++) for (let k = 0; k < 5; k++) s('plate:' + [0, 1, 2][i], L0 + .16 + i * .3, 1.42 + k * .011, 0, 0, { shade: !k, s: .86 }); s('bowl:0', L0 + 1.02, 1.42); s('bowl:1', L0 + 1.02, 1.445, 0, 0, { shade: false }); s('bowl:2', L0 + 1.02, 1.47, 0, 0, { shade: false })
      for (let i = 0; i < 9; i++) s('cup:' + [0, 1, 2, 0, 3, 4, 1, 5, 0][i], L0 + .08 + i * .125, 1.78, i % 2 ? .04 : -.03, i * .4 + .4); s('teapot:0', L0 + .2, 2.12, 0, .3); s('jug:2', L0 + .5, 2.12, 0, 2); s('tureen', L0 + .86, 2.12, 0, 0, { s: .78 })
      for (let i = 0; i < 8; i++) s('flourJar:' + i, R0 + .1 + i * .125, 1.42, 0); for (const [i, k] of ['kaffe', 'havre', 'mannagryn', 'russin'].entries()) s('pack:' + k, R0 + 1.13 + i * .125, 1.42, .02, (i % 2) * .15 - .08)
      for (let i = 0; i < 16; i++) s('spice:' + i, R0 + .06 + (i % 8) * .052, 1.78, i > 7 ? .055 : -.01, .1 * Math.sin(i)); s('mill', R0 + .53, 1.78); s('saltPepper', R0 + .62, 1.78, .03); s('teapot:1', R0 + .84, 1.78, 0, 2.6); for (let i = 0; i < 4; i++) s('glass', R0 + 1.05 + (i % 2) * .09, 1.78, i > 1 ? .06 : -.04); for (let i = 0; i < 4; i++) s('wine', R0 + 1.27 + (i % 2) * .09, 1.78, i > 1 ? .06 : -.04); s('tealight:1', R0 + 1.5, 1.78, .03); s('eggcup:1', R0 + 1.6, 1.78); s('eggcup:2', R0 + 1.6, 1.78, .06)
      s('mixing:1', R0 + .18, 2.12); s('mixing:2', R0 + .48, 2.12); s('cookieTin:0', R0 + .8, 2.12); s('cookieTin:2', R0 + .8, 2.198, 0, .5, { shade: false, s: .92 }); s('crock:1', R0 + 1.1, 2.12, 0, 0, { s: .72 }); s('kettle:1', R0 + 1.43, 2.12, 0, .4, { s: .85 })
      for (let i = 0; i < 9; i++) { const x = R0 + .12 + i * .18; B.add(pipe([[x, 1.415, back + .1], [x, 1.385, back + .1], [x + .015, 1.375, back + .1], [x + .02, 1.395, back + .1]], .0025, 8, 5), BRASS, {}, 'brushed'); if (i % 2 === 0) B.at(x, 1.38, back + .1, H + .3, () => put(B, 'enamelMug', 0, -.075, -.055, { shade: false })) }
      // the two small lamps over the board, and a rail with tools between them
      for (const id of ['bank1', 'bank2']) { const [lx, ly] = lamp(id), x = c.x - lx; B.add(pipe([[x, ly + .22, back], [x, ly + .25, back + .08], [x, ly + .1, back + .13]], .007, 12, 6), BRASS, {}, 'brushed'); shade(B, x, ly + .03, back + .13, .035, .085, .09, { color: 0xf2deae }) }
      const rail = [w / 2 - 2.0, w / 2 - .35], ry0 = 1.27; B.add(rod([rail[0], ry0, back + .05], [rail[1], ry0, back + .05], .008, 8), BRASS, {}, 'brushed')
      for (const [i, what] of ['whisk', 'sieve', 'masher', 'grater', 'whisk'].entries()) put(B, what, rail[0] + .5 + i * .24, ry0 - .01, back + .055, { rz: Math.PI, shade: false, s: .72 })
    })
    curtains(B, 's1', 'curtain0', { cafe: true }); curtains(B, 'v2', 'curtain0', { tied: true })
    plant(B, herb, -4.75, 1.1, 4.72, 1.1, 3); plant(B, herb, -4.45, 1.1, 4.73, 1, 5, 0x7f9a5a, 0xe6dfcd); plant(B, herb, -3.72, 1.1, 4.72, 1.15, 7, 0x4f8a4a); put(B, 'geranium:0', -4.12, 1.1, 4.74, { s: .82 }); put(B, 'jug:0', -3.95, 1.1, 4.72, { s: .55 })
    put(B, 'cactus:0', -6.97, .948, 2.5, { s: 1.1 }); put(B, 'cactus:1', -6.97, .948, 2.66); put(B, 'geranium:2', -6.96, .948, 3.2); put(B, 'candle:0', -6.96, .948, 2.95, { s: .8 })

    // ---------- the refrigerator, round-shouldered, its door full of notes ----------
    { const t = boxOf('kok', 'kyl'); B.at(t.x, 0, t.z, Math.PI, () => {
      const E = { rough: .16 }, k = 0xe3e8dc; B.add(soft(.64, 1.52, .62, .09), k, { y: .06 }, 'plain', E); B.add(soft(.62, 1.36, .08, .035), k, { y: .13, z: .31 }, 'plain', E); B.add(bevel(.6, .06, .5, .004), 0x33332f, {}, 'plain'); B.add(pipe([[.24, 1.15, .345], [.24, 1.14, .39], [.24, .92, .39], [.24, .9, .345]], .012, 14, 8), STEEL, {}, 'brushed'); B.add(bevel(.16, .035, .01, .004), STEEL, { x: -.15, y: 1.32, z: .35 }, 'brushed')
      const z = .3525; pinned(B, 'barn0', -.13, 1.14, z, 0, .2, .148, .06); pinned(B, 'recept4', .07, 1.05, z, 0, .11, .143, -.05); pinned(B, 'lista', -.17, .94, z, 0, .13, .09, -.08); pinned(B, 'vykort1', -.02, .9, z, 0, .11, .077, .1); pinned(B, 'lapp0', .1, .85, z, 0, .075, .075, -.05); pinned(B, 'vykort6', -.17, .8, z, 0, .11, .077, .04); pinned(B, 'barn4', .02, .74, z, 0, .16, .118, -.04); pinned(B, 'foto11', -.17, .66, z, 0, .1, .077, .08)
      put(B, 'basket:.14', -.14, 1.585, 0); put(B, 'crock:0', .16, 1.585, -.02, { s: .8 }); put(B, 'cookieTin:1', .14, 1.81, 0, { s: .8, shade: false }); B.blob(0, 0, 0, .38, .4, .6)
    }) }

    // ---------- the range: something on the boil ----------
    { const [, , z] = FIRES[1], y = .84, at = (what, dx, dz, ry = 0, q = {}) => put(B, what, -4.96 + dx, y, 1.64 + dz, { ry, ...q }); at('pot:1', -.27, 0, .4); at('kettle:0', .2, 0, -.5)
      ;(B.steam ??= []).push([-4.96 + .37, y + .17, 1.66, .16, .5, .22], [-4.96 - .27, y + .17, 1.64, .22, .42, .12])
      B.at(-4.99, 1.32, 1.48, 0, () => { B.add(rod([-.5, .16, .0], [.45, .16, 0], .008, 8), IRON, {}, 'brushed'); for (const [i, w] of ['pan:1', 'pan:0', 'pan:1'].entries()) B.at(-.35 + i * .33, .15, .03, 0, () => put(B, w, 0, -.32, .02, { rx: H + Math.PI, rz: Math.PI, shade: false, s: [.75, .85, .6][i] })) })
      put(B, 'towel:0', -5.2, .77, 2.0, { shade: false, s: .8 }); ledge(B, -4.6, 1.66, z - .12, 0, 1.96, .17, 0x8a5f38)
      const m = (w, dx, q = {}) => put(B, w, -4.6 + dx, 1.66, 1.985, q); m('oilLamp:0', -.82, { s: .8 }); m('teapot:2', -.52, { s: .72, ry: .4 }); m('moka', -.26); m('waffle', .02, { s: .62, rx: 0 }); m('tin:2', .34); m('tin:4', .48); m('bottle:1', .64, { s: .85 }); m('candle:0', .82)
      put(B, 'onionBraid', -3.66, 1.75, 1.93, { s: .92, shade: false }) }
    { const k = boxOf('kok', 'vedkorg'); put(B, 'basketWood', k.x, 0, k.z); put(B, 'broom', -3.2, 0, 1.27, { rx: -.09 }) }

    // ---------- the painted dresser ----------
    { const t = boxOf('kok', 'skap'), g = 0x4f7a78; chest(B, t.x, t.z, 0, t.w, t.d, .92, [[.24, 3, 'drawer'], [.76, 3, 'door']], g, { front: 0x5c8a86, top: 0x8a5f38 })
      const ys = shelves(B, t.x, t.z - .08, 0, t.w - .04, .28, 1.24, 4, g, { y: .92, foot: .02, backColor: 0xe0d8c0 }), a = t.x - t.w / 2 + .1
      const s = (w, x, i, z = 0, ry = 0, q = {}) => put(B, w, a + x, ys[i], t.z - .06 + z, { ry, ...q })
      for (let i = 0; i < 4; i++) s('wallPlate', .1 + i * .29, 1, -.085, 0, { rx: -.14 }); for (let i = 0; i < 3; i++) s('wallPlate', .2 + i * .32, 2, -.085, 0, { rx: -.14, s: .95 }); for (let i = 0; i < 6; i++) s('cup:' + i, .04 + i * .2, 1, .06, 1 + i * .3); s('teapot:2', .18, 0, 0, .3); s('sugar', .42, 0, .02, 0, { s: .8 }); s('cakeStand', .7, 0, .04, 0, { s: .86 }); s('jug:2', 1.0, 0, 0, 2.2); s('duck', .1, 2, .05, .3, { s: .55 }); s('eggcup:0', .42, 2, .05); s('eggcup:3', .52, 2, .05); s('foto:3', .92, 2, .04, -.1, { s: .8 })
      put(B, 'basket:.17', t.x - .32, 2.2, t.z - .04, { s: .9 }); put(B, 'crock:1', t.x + .1, 2.2, t.z - .06, { s: .8 }); put(B, 'demijohn', t.x + .42, 2.2, t.z - .06, { s: .62 }); const q = (w, x, z, ry = 0) => put(B, w, t.x + x, .92, t.z + z, { ry }); q('berries:1', -.42, .13); q('napkins', .42, .14, .2); q('papers:2', .1, .13, .3) }

    // ---------- the breakfast table by the window ----------
    { const t = boxOf('kok', 'bord'), y = .74; table(B, t.x, t.z, t.w, t.d, y, 0, 0xe0d8c4, { legColor: 0x5c8a86, leg: .06 }); B.leaf(printed(cloth(16, 18, (u, v) => { const a = (u - .5) * (t.w + .36), b = (v - .5) * (t.d + .4), ex = Math.max(0, Math.abs(a) - t.w / 2), ez = Math.max(0, Math.abs(b) - t.d / 2), o = Math.max(ex, ez); return [ex ? Math.sign(a) * (t.w / 2 + .008 + Math.sin(v * 26) * .008) : a, y + .004 - o, ez ? Math.sign(b) * (t.d / 2 + .008 + Math.sin(u * 24) * .008) : b] }), 16, 18), 0xffffff, { x: t.x, z: t.z }, { surf: 'weave', art: 'oilcloth' })
      const p = (w, x, z, ry = 0, q = {}) => put(B, w, t.x + x, y + .005, t.z + z, { ry, ...q }); p('coffee:2', .18, .22, .8); p('sideplate:1', .12, .02, 0, { s: .8 }); B.at(t.x + .12, y + .03, t.z + .02, 0, () => put(B, 'bun', 0, 0, 0, { shade: false })); p('newspaper', -.12, .24, H - .2); p('glasses', -.05, .1, 2); p('bouquet:1', -.18, -.12); p('apples', .08, -.28, 0, { s: .72 }); p('carton:mjolk', -.22, .06, 1.2); p('flat:kaviar', -.06, -.02, .6, { s: .8 }) }
    chair(B, -5.92, 3.0, -H - .2, 0x5c8a86, { cushion: 3 }); chair(B, -6.5, 2.02, .15, 0xe0d8c4, { cushion: 6 })
    framed(B, 'bonadB', -6.955, 2.33, 2.88, H, .62, .33, { color: 0xb98a58, wide: .02 }); { B.at(-6.95, 1.75, 4.0, H, () => { B.add(drum(.14, .14, .035, 26).rotateX(H), 0x5c8a86, { z: .0 }, 'plain', { rough: .25 }); B.add(new THREE.CircleGeometry(.122, 26), 0xffffff, { z: .037 }, 'plain', { art: 'urtavlaB', rough: .2 }) }) }
    pinned(B, 'almanacka', -6.99, 1.62, 1.86, H, .27, .378); pinned(B, 'telefon', -6.99, 1.3, 1.9, H, .16, .11, .05)

    // ---------- the wall by the pantry's door: aprons, pans, a bench for the pail ----------
    hooks(B, -1.79, 1.72, 1.36, -H, .3, 2, 0x5c8a86, ['towel:2', 'towel:3']); framed(B, 'stilleben', -1.785, 1.72, 2.72, -H, .5, .357, { color: 0xb08a48, wide: .035 }); put(B, 'broom', -.2, 0, 4.6, { rx: 0, ry: .4 })
    hooks(B, -.075, 1.7, 3.18, -H, .2, 1, 0xe6dfcd, []); framed(B, 'bonadA', -.07, 2.28, 3.8, -H, .56, .3, { color: 0xb98a58, wide: .02 })
    put(B, 'bucket:0', -.95, 0, 3.32); put(B, 'potatoes', -1.42, 0, 3.34, { ry: .4 }); put(B, 'newsPile', -.38, 0, 3.27, { ry: H })
    B.at(-1.0, 0, 3.12, 0, () => { for (const [i, k] of ['recept0', 'recept1', 'recept2', 'recept3'].entries()) pinned(B, k, -.55 + i * .2, 1.62 + (i % 2) * .05, 0, 0, .15, .195, (i % 3 - 1) * .05); framed(B, 'haren', .5, 1.72, .01, 0, .5, .357, { color: 0x3a2a1e, wide: .03 }) })
    pendant(B, 'kok', 2.35, { color: 0x3f6a6a, r: .23 }); rug(B, 'rugA2', -4.6, 3.35, 2.6, .7); rug(B, 'rugA3', -2.6, 1.9, .75, 1.35)
    // hung under the beams: herbs, a basket, smoked sausage
    for (let i = 0; i < 7; i++) put(B, 'herbs:' + i % 4, -6.2 + i * .16, 2.32, 2.55 + (i % 2) * .05, { shade: false, s: 1.05 }); B.add(rod([-6.3, 2.33, 2.57], [-5.1, 2.33, 2.57], .007, 7), 0x8a6038, {}, 'wood')
    put(B, 'onionBraid', -5.2, 1.9, 2.55, { shade: false, s: .8 })
    stool(B, -2.35, 3.75, .15, .5, 0x5c8a86)
  })
  // ---------- the pantry: every shelf full ----------
  B.in('skafferi', () => {
    const r = rng(71), P = 0xe0d8c4, rows = [.42, .82, 1.2, 1.56, 1.92], run = (x0, x1, z, d, ry, len, fill) => { for (const [k, y] of rows.entries()) { B.add(bevel(ry ? d : len, .026, ry ? len : d, .003), P, { x: (x0 + x1) / 2, y: y - .026, z }, 'wood', { grain: ry ? 'z' : 'x' }); fill(k, y) } }
    const cans = ['krossade', 'arter', 'ananas', 'soppa'], packs = ['mjol', 'socker', 'havre', 'kaffeB', 'kakao', 'salt', 'risgryn', 'artor', 'potatismjol', 'mannagryn', 'russin', 'kaffe']
    // the long wall towards the big room: jam, pickles, more jam
    run(-1.66, -.06, 1.3, .27, 0, 1.6, (k, y) => { let x = -1.6; if (k === 0) { for (const w of ['crock:0', 'crock:1', 'demijohn', 'crock:0']) { put(B, w, x + .14, y, 1.3, { s: .82 }); x += .36 } return } while (x < -.12) { const two = k > 1; for (const z of two ? [1.225, 1.315, 1.395] : [1.24, 1.36]) put(B, k === 1 ? 'bottle:' + Math.floor(r() * 5) : 'sylt:' + Math.floor(r() * 16), x, y, z, { ry: r.range(-.25, .25), s: r.range(.92, 1.06), shade: z > 1.3 }); x += two ? .083 : .1 } })
    // the end wall: packages and tins
    run(-.42, -.06, 2.11, .3, 1, 1.27, (k, y) => { let z = 1.55; while (z < 2.7) { if (k < 2) { put(B, k ? 'can:' + cans[Math.floor(r() * 4)] : 'cookieTin:' + Math.floor(r() * 4), -.24, y, z, { ry: -H }); if (k) { put(B, 'can:' + cans[Math.floor(r() * 4)], -.33, y, z + .03, { ry: -H + .3 }); if (r() < .5) put(B, 'can:' + cans[Math.floor(r() * 4)], -.29, y + .1, z + .01, { ry: -H, shade: false }) } z += k ? .088 : .22 } else if (k < 4) { put(B, 'pack:' + packs[Math.floor(r() * 12)], -.27, y, z, { ry: -H + r.range(-.12, .12) }); put(B, 'pack:' + packs[Math.floor(r() * 12)], -.16, y, z, { ry: -H, shade: false }); z += .113 } else { put(B, ['pack:tvattmedel', 'pack:gronsapa', 'pack:sapa', 'pack:teA', 'pack:teB', 'pack:teC'][Math.floor(r() * 6)], -.24, y, z, { ry: -H }); z += .12 } } })
    // the wall by the kitchen's corner: baskets, jars of dry things, the big pots
    run(-1.66, -.06, 2.9, .27, 0, 1.6, (k, y) => { let x = -1.52; const list = [['potatoes', 'apples', 'mushrooms', 'pumpkin:0'], ['pot:0', 'pot:2', 'pot:3', 'colander', 'mixing:1'], ['flourJar:0', 'flourJar:1', 'flourJar:2', 'flourJar:3', 'flourJar:4', 'flourJar:5', 'flourJar:6', 'flourJar:7', 'flourJar:2', 'flourJar:4', 'flourJar:0', 'flourJar:1'], ['cookieTin:0', 'knacke', 'cookieTin:3', 'cheese', 'scale'], ['basket:.13', 'lantern', 'teapot:0', 'basket:.13', 'tureen']][k], step = 1.5 / list.length; for (const w of list) { put(B, w, x + step / 2 - .06, y, 2.9, { ry: Math.PI + r.range(-.2, .2), s: k === 4 ? .8 : k === 1 ? .9 : k === 3 ? .88 : 1 }); x += step } })
    for (const [x, z] of [[-1.62, 1.44], [-.45, 1.44], [-.45, 2.76], [-1.62, 2.76]]) B.add(bevel(.035, 2.1, .035, .004), P, { x, z }, 'wood')
    for (const [w, x, z] of [['bucket:1', -.85, 1.3], ['carton2:4', -.24, 2.2], ['crock:0', -1.35, 2.9]]) put(B, w, x, 0, z, { s: w === 'carton2:4' ? .75 : .95, ry: w === 'carton2:4' ? -H : 0 }); put(B, 'demijohn', -.6, 0, 2.9); for (let i = 0; i < 8; i++) put(B, 'beer', -1.42 + (i % 4) * .075, .0, 1.24 + (i >> 2) * .075, { shade: false })
    const [x, y, z] = lamp('skafferi'); B.add(rod([x, y + .03, z], [x, 2.49, z], .0035, 5), 0x2a2420); put(B, 'bulb', x, y + .02, z, { shade: false }); put(B, 'onionBraid', -1.12, 1.95, 2.66, { shade: false, s: .85 }); put(B, 'garlic', -.7, 1.56, 1.44); for (let i = 0; i < 4; i++) put(B, 'herbs:' + i, -1.5 + i * .12, 2.42, 2.2, { shade: false })
    rug(B, 'rugA1', -1.02, 2.1, .6, 1.1)
  })
}
