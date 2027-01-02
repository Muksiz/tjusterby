// The hay's upgrades: the hydraulic press, the turbo workshop, the silage for Sweden and the hay kiosk. Built with yardkit.js,
// each with its front to +z, within its size in src/tycoon/placed.js KINDS. ../upgrades.js
import { ball, box, cyl } from '../../../world/kit.js'
import { MODELS } from '../../vehicles/models.js'
import { C, TOP, bevel, ring, tone, turned, yard } from './yardkit.js'

// the hydraulic hay press: loose hay goes up the belt and into its chamber, the ram presses it, and a bale comes out on the rollers
export function press() {
  const K = yard(9, 7, 1), { R, add, b, bb, tube, rod, pipe, beam, bolts, solid } = K, X = -.9, Z = -.5, Y = TOP
  K.ground({ tracks: [[[2.9, 3.3], [3.1, -.6]]], stains: [[-3, 1.3, .8]] })
  const F = K.pad(-.95, -.55, 5.6, 4.1)
  // the bed: two deep sections along, plate over them, its feet bolted down
  for (const z of [-.62, .62]) beam(C.iron, [X - 1.75, F + .16, Z + z], [X + 1.75, F + .16, Z + z], .32, .26, .04)
  bb(C.red, X, F + .32, Z, 3.3, .14, 1.9, .03)
  // the four posts, the crown they carry: two girders with stiffeners, a plate on top
  for (const x of [-1.28, 1.28]) for (const z of [-.78, .78]) {
    beam(C.red, [X + x, F, Z + z], [X + x, F + 3.5, Z + z], .34, .26, .045)
    b(C.iron, X + x, F, Z + z, .56, .05, .46); bolts(C.chrome, [-.22, .22].flatMap(u => [-.17, .17].map(v => [X + x + u, F + .07, Z + z + v])))
    for (const y of [.46, 3.06]) b(C.red, X + x, F + y, Z + z, .38, .035, .3)
  }
  for (const z of [-.78, .78]) {
    beam(C.red, [X - 1.62, F + 3.32, Z + z], [X + 1.62, F + 3.32, Z + z], .62, .3, .05)
    for (const u of [-.95, -.42, .42, .95]) b(C.red, X + u, F + 3.06, Z + z, .035, .52, .28)
  }
  for (const u of [-1.25, -.5, .5, 1.25]) beam(C.red, [X + u, F + 3.42, Z - .7], [X + u, F + 3.42, Z + .7], .36, .2, .04)
  bb(C.red, X, F + 3.63, Z, 1.5, .1, 1.5, .03)
  // (the cylinder through it: its flange, its barrel, the oil's ways in)
  add(turned([[.5, 0], [.52, .03], [.52, .13], [.5, .16], [.37, .16], [.35, .2], [.35, .86], [.37, .9], [.43, .92], [.43, 1.06], [.4, 1.1], [0, 1.1]], 24), C.iron, { x: X, y: F + 3.72, z: Z })
  bolts(C.chrome, Array.from({ length: 12 }, (_, i) => [X + Math.cos(i / 12 * 6.283) * .445, F + 3.9, Z + Math.sin(i / 12 * 6.283) * .445]), .03, .06)
  bolts(C.chrome, Array.from({ length: 8 }, (_, i) => [X + Math.cos(i / 8 * 6.283) * .34, F + 4.84, Z + Math.sin(i / 8 * 6.283) * .34]), .03, .06)
  tube(C.iron, X, F + 2.72, Z, .36, .38, 20); tube(C.chrome, X, F + 1.9, Z, .19, .9, 20)
  // (the platen on it, its ribs and its guides down the posts)
  bb(C.iron, X, F + 1.72, Z, 2.06, .16, 1.36, .03); tube(C.iron, X, F + 1.86, Z, .34, .1, 20)
  for (const u of [-.72, -.36, .36, .72]) b(C.iron, X + u, F + 1.86, Z, .05, .17, 1.2); b(C.iron, X, F + 1.86, Z, 1.9, .14, .05)
  for (const x of [-1, 1]) for (const z of [-.5, .5]) bb(C.yellow, X + x * 1.07, F + 1.68, Z + z, .2, .36, .22, .02)
  // the chamber: its sides of plate with ribs round them, and the bale being pressed
  for (const s of [-1, 1]) {
    b(C.green, X, F + .46, Z + s * .71, 2.1, .78, .05)
    for (const y of [.5, .84, 1.16]) b(C.green, X, F + y, Z + s * .76, 2.14, .07, .07)
    for (const u of [-.95, -.32, .32, .95]) b(C.green, X + u, F + .46, Z + s * .76, .06, .78, .06)
  }
  for (let i = 0; i < 16; i++) { const h = 1.22 - R() * .05; add(box(.126, h, 1.34 - R() * .06), tone(C.hay, .8 + R() * .34), { x: X - .97 + i * .13, y: F + .46, z: Z }) }
  for (const u of [-.6, 0, .6]) b(0x3f6e9a, X + u, F + .46, Z, .025, 1.235, 1.37)
  K.litter(X, Z + 1.6, 1.5, 110); K.litter(X - 2.4, Z + .2, 1, 60); K.litter(1.4, .1, 1, 60)
  // the belt that feeds it, and the loose hay on it and at its foot
  const up = K.conveyor([-3.95, .42, -1.75], [-2.05, 2.02, -.85], { w: .78, c: C.green, legs: [.55], cleats: 9 })
  for (let i = 0; i < 9; i++) { const [x, y, z] = up.at(.06 + i * .11, .1); add(ball(.24 + R() * .09, 1), tone(C.hay, .84 + R() * .3), { x, y, z, sy: .55, ry: R() * 6 }) }
  K.heap(-3.5, -2.35, .78, .75, tone(C.hay, .96)); K.litter(-3.3, -2.1, 1.1, 70)
  for (const s of [-1, 1]) b(C.green, -1.98, F + 1.2, Z + s * .6, .6, .75, .04, { rz: -.3 })
  // the rollers out of it, a bale on them
  for (const z of [-.5, .5]) { b(C.iron, 1.35, F + .34, Z + z, 1.75, .12, .07); for (const x of [.62, 2.1]) b(C.iron, x, F - .1, Z + z, .07, .46, .07) }
  for (let i = 0; i < 9; i++) add(cyl(.045, .045, .96, 10).rotateX(Math.PI / 2), C.steel, { x: .56 + i * .2, y: F + .44, z: Z - .48 })
  K.bale(1.45, F + .49, Z, 0, [1.3, .7, .86])
  // the power pack: the oil's tank, the motor and its pump, the valves, the hoses up to the cylinder
  const px = -2.95, pz = 1.02
  bb(C.green, px, Y, pz, 1.3, .62, .8, .05); b(C.iron, px, Y + .62, pz, 1.2, .04, .7); tube(C.iron, px + .5, Y + .62, pz + .22, .06, .12, 10); b(C.glass, px + .2, Y + .2, pz + .405, .07, .3, .02)
  add(cyl(.2, .2, .56, 18).rotateZ(Math.PI / 2), tone(C.blue, 1.05), { x: px + .1, y: Y + .9, z: pz - .08 })
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; add(box(.44, .05, .016).translate(0, .19, 0).rotateX(a), tone(C.blue, .9), { x: px - .2, y: Y + .9, z: pz - .08 }) }
  add(cyl(.215, .19, .12, 18).rotateZ(Math.PI / 2), C.iron, { x: px + .18, y: Y + .9, z: pz - .08 }); bb(C.blue, px - .2, Y + 1.06, pz - .08, .2, .14, .2, .02); bb(C.iron, px + .4, Y + .68, pz - .08, .3, .4, .34, .04)
  bb(C.steel, px + .36, Y + .66, pz + .24, .42, .22, .2, .02); for (const u of [.24, .36, .48]) { tube(C.red, px + u, Y + .88, pz + .24, .035, .08, 8) }
  pipe(C.rubber, [[px + .42, Y + 1.05, pz - .1], [px + .8, Y + 1.5, pz - .3], [X - 1.66, F + 2.6, Z + 1.05], [X - 1.2, F + 3.95, Z + .95], [X - .38, F + 4.66, Z + .1]], .042, { smooth: true, n: 26 })
  pipe(C.rubber, [[px + .3, Y + .9, pz + .24], [px + .95, Y + 1.2, pz + .1], [X - 1.5, F + 2.4, Z + 1.16], [X - .98, F + 3.2, Z + .98], [X - .36, F + 3.0, Z + .16]], .042, { smooth: true, n: 26 })
  // the panel the man runs it from
  const q = K.face(.95, 1.2, .25); q.b(C.iron, 0, Y, 0, .12, .8, .12); q.on(bevel(.6, .46, .22, .03).rotateX(-.35), C.steel, 0, Y + .78, 0)
  q.b(C.iron, 0, Y + 1.24, -.09, .5, .03, .1); [[C.red, -.15], [C.green, 0], [C.yellow, .15]].forEach(([c, u]) => q.on(cyl(.04, .04, .05, 10).rotateX(Math.PI / 2 - .35), c, u, Y + 1, .1)); tube(C.red, .8, Y + 1.24, 1.12, .05, .1, 10)
  K.worker(1.1, 1.95, Math.PI + .25, 1, 'work')
  // a rail round the ram's side, hatched boards along the bed
  K.railing([[-2.3, 1.35], [.3, 1.35]], C.yellow, { y: F })
  for (let i = 0; i < 12; i++) b(i % 2 ? C.dark : C.yellow, X - 1.52 + i * .276, F + .33, Z + .965, .276, .1, .02)
  // what has been pressed: on pallets, two high
  for (const [x, z, n] of [[3.1, -2.25, 3], [3.25, -.75, 2], [1.4, -2.6, 1]]) {
    const y = K.pallet(x, Y, z, 0, 1.5, 1.35)
    for (let j = 0; j < n; j++) for (const s of j === 2 ? [0] : [-.33, .33]) K.bale(x + (R() - .5) * .06, y + j * .6, z + s, (R() - .5) * .07, [1.36, .6, .64])
  }
  K.litter(3, -1.4, 1.5, 90); K.barrel(-3.9, Y, 2.1, C.blue); K.barrel(-3.35, Y, 2.35, C.red)
  rod(C.pallet, [2.5, Y, 2.35], [2.28, Y + 1.25, 1.75], .02); K.round(3.2, Y, 1.9, .5)
  solid(X, Z, 3.4, 2.1); solid(-3.2, -1.4, 1.9, 1.5); solid(px, pz, 1.3, .8); solid(3, -1.6, 1.7, 2.8); solid(1.4, -2.6, 1.5, 1.3); solid(.95, 1.2, .6, .3); solid(1.4, Z, 1.8, 1.1)
  return K.done()
}

// the turbo workshop: a red hall, one door open on a tractor with its bonnet up against the bench, a big turbo on show outside
export function turbo() {
  const K = yard(14, 10, 2), { R, b, bb, tube, add, pipe, solid } = K, Y = TOP
  K.ground({ tracks: [[[2.9, 4.8], [2.9, 1.8]]], stains: [[-1.2, 3.6, .7], [2.6, 3.8, .5]] })
  const F = K.pad(0, 2.9, 12.2, 1.5, C.concrete), z = -1.25, w = 12, d = 6.7, h = 3.9, red = [0x8f3a2f, 'gloss']
  const H = K.hall({ z, w, d, h, c: red, open: [[1, 4.8, 3.2]] }), f = H.front
  const top = K.roof({ z, w, d, y: Y + h, rise: 1.5, c: C.tin, ends: red })
  f.opening(2.9, Y + .04, 3.8, 3.14, C.white); f.plates(-3, Y + .1, 3.8, 3.1, C.white); f.door(-.1, F, { c: C.iron, step: false })
  for (const u of [-3, 2.9]) f.lamp(u, Y + 3.45)
  f.sign('TURBO', 0, Y + 4.28, .1, 3.6, .8, { bg: '#1f2629', fg: '#f09a35', font: 'italic 900 78px Rubik, sans-serif' })
  for (const u of [-4.4, 0, 4.4]) { H.back.win(u, Y + 1.5, 1.5, .9, { bars: [2, 0] }); H.back.vent(u + 1.6, Y + 2.6) }
  for (const u of [-1.5, 1.5]) { H.left.win(u, Y + 1.4, 1.1, 1); H.right.win(u, Y + 1.4, 1.1, 1) }
  // inside: the tractor, a bench with its tools over it, a lamp
  K.model(MODELS.traktor(), 2.9, .3, -Math.PI / 2, .7, Y + .05)
  b(C.wood, 2.9, Y + .75, -3.9, 4, .07, .8); for (const x of [1.1, 4.7]) b(C.iron, x, Y, -3.9, .08, .75, .7); b(C.pallet, 2.9, Y + 1.25, -4.4, 3.6, 1.1, .04)
  for (let i = 0; i < 9; i++) b(i % 3 ? C.steel : C.red, 1.4 + i * .37, Y + 1.45 + R() * .2, -4.36, .06, .35 + R() * .3, .03)
  for (const x of [1.6, 4.1]) b(C.lamp, x, Y + 3.5, -1, .14, .06, 2.4)
  // the turbo on its stand: the snail of its housing, the wheel's mouth, the flange, pipes
  const tx = -3.3, tz = 3.15, ty = F + .92
  bb(C.iron, tx, F, tz, .9, .1, .7, .02); tube(C.iron, tx, F + .1, tz, .1, .5, 12)
  for (let i = 0; i < 22; i++) { const a = i / 21 * 5.6 + .7, r = .17 + i * .0075, q = .42 - i * .003; add(ball(r, 2), C.steel, { x: tx + Math.cos(a) * q, y: ty + Math.sin(a) * q, z: tz, sz: .9 }) }
  add(cyl(.3, .3, .34, 20).rotateX(Math.PI / 2), C.steel, { x: tx, y: ty, z: tz - .12 }); add(turned([[.2, .0], [.3, .02], [.33, .16], [.35, .17], [.35, .2], [.31, .2], [.27, .12], [.1, .02]], 22).rotateX(Math.PI / 2), C.chrome, { x: tx, y: ty, z: tz + .2 })
  for (let i = 0; i < 9; i++) add(box(.022, .26, .1).rotateX(.5).rotateZ(i / 9 * 6.283), C.chrome, { x: tx, y: ty, z: tz + .26 }); add(turned([[.07, 0], [.04, .12], [0, .14]], 10).rotateX(Math.PI / 2), C.brass, { x: tx, y: ty, z: tz + .24 })
  add(cyl(.24, .24, .36, 18).rotateX(Math.PI / 2), [0x7a4a34, 'gloss'], { x: tx, y: ty, z: tz - .48 })
  // what lies about: tyres, barrels, gas, exhaust pipes, a flue and a fan on the roof
  for (let i = 0; i < 4; i++) K.tyre(6.1, Y + i * .31, 3.5, { r: .52, t: .15 }); K.tyre(5.2, Y, 3.2, { r: .62, t: .17, stand: -.3, rim: true })
  K.barrel(-5.6, F, 2.9, C.blue); K.barrel(-5.05, F, 3.1, C.red); K.barrel(-5.5, F, 3.5, C.green); K.gas(-6.35, -.4, C.red); K.gas(-6.35, -.1, C.blue)
  const s = top.at(-4.3, 2.2, -1); pipe(C.steel, [[s[0], s[1] - .3, s[2]], [s[0], s[1] + 1.7, s[2]]], .15, { seg: 12 }); add(turned([[.3, 0], [.02, .2]], 14), C.steel, { x: s[0], y: s[1] + 1.78, z: s[2] })
  for (const u of [-1, 3]) { const p = top.at(u, 3.1); add(turned([[.2, -.3], [.2, .25], [.32, .27], [.3, .42], [.12, .55], [0, .56]], 16), C.steel, { x: p[0], y: p[1], z: p[2] }) }
  K.worker(.6, 3.2, 2.2, 2, 'work'); K.bollard(.75, 2.45); K.bollard(5.05, 2.45)
  solid(tx, tz, .9, .7); solid(6, 3.5, 1.2, 1); solid(-5.4, 3.1, 1.2, .9)
  return K.done()
}

// the silage for Sweden: two silos with their ladders and pipes, wrapped bales stacked, a trailer being loaded, the flag
export function ensilage() {
  const K = yard(16, 10, 3), { R, b, bb, tube, add, rod, pipe, beam, solid } = K, Y = TOP
  K.ground({ tracks: [[[-7.4, 2.9], [7.4, 2.6]]], stains: [[-3.4, .7, .9]] })
  const F = K.pad(-3.6, -1.9, 7.6, 4.3)
  // (a silo: sheets in rings with their bolts, ribs up it, a domed top)
  const silo = (x, z, c, r = 1.6, h = 7) => {
    tube(C.concrete, x, F - .2, z, r + .16, .38, 32)
    for (let i = 0; i < 7; i++) { add(turned([[r, 0], [r + .025, .03], [r, .06], [r, h / 7]], 28), tone(c, .95 + (i % 2) * .07), { x, y: F + .18 + i * h / 7, z }) }
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; b(tone(c, .85), x + Math.cos(a) * (r + .02), F + .18, z + Math.sin(a) * (r + .02), .05, h, .07, { ry: -a }) }
    add(turned([[r + .08, 0], [r + .08, .1], [r * .92, .42], [r * .66, .78], [r * .32, .98], [0, 1.04]], 32), C.white, { x, y: F + .18 + h, z })
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; pipe(tone(C.white, .86), [[r + .09, .1], [r * .93, .44], [r * .67, .8], [r * .33, 1]].map(([q, y]) => [x + Math.cos(a) * q, F + .18 + h + y, z + Math.sin(a) * q]), .02, { seg: 4 }) }
    tube(C.steel, x, F + 1.15 + h, z, .2, .18, 14)
    // the ladder in its cage, a hatch at the foot, the pipe the silage is blown up through
    const lz = z + r + .16; for (const u of [-.18, .18]) rod(C.steel, [x + .5 + u, F + .5, lz - .07], [x + .5 + u, F + h + .7, lz - .07], .022, 5)
    for (let y = .7; y < h + .6; y += .4) rod(C.steel, [x + .32, F + y, lz - .07], [x + .68, F + y, lz - .07], .014, 4)
    for (let y = 2; y < h + .6; y += .75) add(ring(.33, .015, 12, 4, Math.PI).rotateX(Math.PI / 2), C.steel, { x: x + .5, y: F + y, z: lz - .07 })
    for (const u of [-.32, 0, .32]) rod(C.steel, [x + .5 + u, F + 2, lz - .07 + Math.sqrt(.33 * .33 - u * u)], [x + .5 + u, F + h + .55, lz - .07 + Math.sqrt(.33 * .33 - u * u)], .012, 4)
    const f = K.face(x - .45, z + r * .97, -.28); f.on(bevel(.7, .9, .1, .03), C.iron, 0, F + .45, 0); f.b(C.yellow, .22, F + .8, .07, .05, .24, .04)
    pipe(C.steel, [[x - r - .2, F + .6, z + .2], [x - r - .2, F + h + .9, z + .2], [x - .3, F + h + 1.5, z]], .12, { seg: 10 }); for (let y = 1.2; y < h; y += 1.6) b(C.iron, x - r - .1, F + y, z + .2, .3, .06, .3)
    solid(x, z, r * 2, r * 2)
  }
  silo(-5.3, -1.95, [0x3d74a8, 'gloss']); silo(-1.5, -1.95, [0xaab2b3, 'gloss'])
  beam(C.steel, [-5.3, F + 8.45, -1.95], [-1.5, F + 8.45, -1.95], .2, .5); K.railing([[-4.9, -1.72], [-1.9, -1.72]], C.yellow, { y: F + 8.55, h: .6 })
  // the blower at their feet
  bb(C.red, -3.4, F + .1, .35, .9, .5, .7, .05); add(cyl(.45, .45, .3, 20).rotateX(Math.PI / 2), C.red, { x: -3.4, y: F + .75, z: -.1 }); pipe(C.steel, [[-3.4, F + 1.1, .05], [-3.4, F + 1.7, .05], [-3.1, F + 1.95, -.6]], .11, { seg: 10 }); for (const u of [-.3, .3]) K.tyre(-3.4 + u * 1.4, F, .35, { r: .2, t: .07, stand: Math.PI / 2 })
  // wrapped bales, white and pale green, three rows high
  const pale = [[0xe6e8e2, 'gloss'], [0xdfe6da, 'gloss'], [0xb5cbb0, 'gloss']]
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) for (const q of [0, 1]) K.round(1.95 + i * 1.3 + j * .65, Y + j * 1.1, -3.5 + q * 1.15, Math.PI / 2, { r: .64, l: 1.08, wrap: pale[Math.floor(R() * 3)] })
  solid(3.9, -2.9, 5.3, 2.3)
  // the trailer for the ferry: its bed, wheels, drawbar, stakes and load
  const tx = -2.6, tz = 2.75; bb(C.green, tx, Y + .62, tz, 5, .12, 1.7, .02); for (let i = 0; i < 12; i++) b(tone(C.plank, .85 + R() * .2), tx - 2.29 + i * .416, Y + .74, tz, .39, .03, 1.66)
  for (const s of [-1, 1]) { beam(C.iron, [tx - 2.4, Y + .5, tz + s * .5], [tx + 2.4, Y + .5, tz + s * .5], .2, .12); for (const x of [-1.3, -.5, 1.9]) K.tyre(tx + x, Y, tz + s * .75, { r: .34, t: .12, stand: 0, rim: true }); for (const x of [-2.4, 2.4]) b(C.green, tx + x, Y + .7, tz + s * .8, .07, 1.1, .07) }
  for (const x of [-2.45, 2.45]) { for (const y of [.5, 1]) b(C.green, tx + x, Y + .7 + y, tz, .05, .07, 1.6); b(C.tail, tx - 2.52, Y + .62, tz + Math.sign(x) * .7, .04, .1, .16) }
  rod(C.iron, [tx + 2.4, Y + .5, tz - .4], [tx + 3.6, Y + .45, tz], .05); rod(C.iron, [tx + 2.4, Y + .5, tz + .4], [tx + 3.6, Y + .45, tz], .05); tube(C.iron, tx + 3.3, Y, tz, .05, .45, 8)
  for (const x of [-1.65, -.4, .85]) K.round(tx + x, Y + .77, tz, Math.PI / 2, { r: .6, l: 1.3, wrap: pale[0] }); solid(tx, tz, 5, 1.8)
  // the flag: cloth in folds
  tube(C.concrete, 6.6, Y - .05, 3.3, .22, .2, 14); add(cyl(.035, .06, 6.4, 10), C.white, { x: 6.6, y: Y, z: 3.3 }); add(ball(.09, 2), C.brass, { x: 6.6, y: Y + 6.45, z: 3.3 })
  for (let i = 0; i < 16; i++) for (const [y, e, c] of [[0, .42, 0x1f5a9c], [.42, .18, 0xe8b92c], [.6, .42, 0x1f5a9c]]) { const at = k => Math.sin(k * .8) * .1 * (k / 16), a = Math.atan2(at(i) - at(i + 1), .1), cross = i === 5 || i === 6; add(box(.102, e, .02), cross ? 0xe8b92c : c, { x: 6.55 - i * .1, y: Y + 5.25 + y - i * .012, z: 3.3 + at(i), ry: -a }) }
  K.worker(1.3, 2.2, -1.9, 0, 'stand'); K.barrel(.9, Y, .3, C.blue); K.pallet(6.6, Y, .1, .3); K.pallet(6.62, Y + .13, .08, .36)
  return K.done()
}

// the hay kiosk: a green boarded stall with its shutter up, a striped awning, bales for sale
export function kiosk() {
  const K = yard(7, 6, 4), { R, b, bb, add, rod, solid } = K, Y = TOP, green = [0x3b6b48, 1], w = 4.2, d = 2.5, z = -1.1, h = 2.5
  K.ground({ stains: [] }); K.litter(0, 1.3, 2.3, 170)
  const H = K.hall({ z, w, d, h, c: green, skin: false, inner: C.plank, plinth: .22, open: [[-1.5, .75, 1.98]] }), f = H.front
  f.b(green, -.375, Y + .22, -.07, 2.25, .72, .14)
  f.b(C.concrete, -.375, Y - .1, -.04, 2.3, .32, .26)
  K.roof({ z, w, d, y: Y + h, rise: 1, over: .32, c: [0x7d4634, 7], made: 'tiles', ends: green })
  // the counter, the shutter held up under the awning, shelves and small bales inside
  f.b(C.plank, -.375, Y + .94, .17, 2.5, .06, .62); for (const u of [-1.3, .55]) f.b(C.white, u, Y + .7, .2, .06, .24, .3)
  f.opening(-.375, Y + .98, 2.25, 1, C.white); f.door(1.45, Y + .2, { c: [0x2c4f37, 1], w: .78, h: 1.72 })
  for (const y of [.95, 1.5]) b(C.plank, -.4, Y + y, -2.1, 2.2, .05, .4)
  for (let i = 0; i < 4; i++) for (const y of [1, 1.55]) K.bale(-1.2 + i * .52, Y + y, -2.08, Math.PI / 2, [.34, .24, .4], 0xb83a2c)
  const n = 11, W = 2.9, arm = 1.05
  for (let i = 0; i < n; i++) { const u = -.375 + (i - (n - 1) / 2) * W / n, c = i % 2 ? 0xe9e4d4 : 0xd39a2c; f.on(box(W / n, .025, arm).rotateX(.42).translate(0, 0, arm / 2), c, u, Y + 2.1, 0); f.on(box(W / n, .2 - (i % 2) * .02, .02), c, u, Y + 1.7, arm * .96) }
  for (const u of [-1.78, 1.03]) { const a = f.at(u, Y + 1.5, 0), q = f.at(u, Y + 1.9, arm * .9); rod(C.iron, a, q, .02) }
  f.sign('HÖ', 0, Y + 2.95, .36, 1.5, .62, { bg: '#f3ead0', fg: '#35603f', back: C.tar, font: '900 88px Rubik, sans-serif' }); H.right.win(0, Y + 1, .9, .9, { bars: [1, 1] }); H.left.win(0, Y + 1, .9, .9, { bars: [1, 1] }); f.lamp(1.45, Y + 2.15, { reach: .35 })
  // the price board, bales in front on a pallet, a barrow
  const q = K.face(2.3, 1.55, -.35); for (const s of [-1, 1]) q.on(box(.72, 1.05, .04).rotateX(s * .2), C.tar, 0, Y, -s * .2 + .02); q.on(box(.6, .82, .02).rotateX(-.2), 0x24302a, 0, Y + .14, .22)
  for (let i = 0; i < 4; i++) q.on(box(.4 - (i % 2) * .14, .035, .01).rotateX(-.2), 0xe8e6da, 0, Y + .74 - i * .15, .125 + i * .03)
  const y = K.pallet(-2.3, Y, 1.5, 0, 1.45, 1.3); for (const s of [-.33, .33]) { K.bale(-2.3, y, 1.5 + s, .03); if (s < 0) K.bale(-2.28, y + .61, 1.55, -.06) }
  bb(C.green, 2.5, Y + .36, .1, .6, .3, .85, .06); K.tyre(2.5, Y, .72, { r: .18, t: .05, stand: Math.PI / 2, rim: true }); for (const s of [-.24, .24]) { rod(C.wood, [2.5 + s, Y + .36, .6], [2.5 + s, Y + .56, -.95], .022); rod(C.iron, [2.5 + s, Y, -.2], [2.5 + s, Y + .4, -.15], .02) }
  for (let i = 0; i < 6; i++) add(ball(.2, 1), tone(C.hay, .85 + R() * .3), { x: 2.5 + (R() - .5) * .25, y: Y + .68, z: .1 + (R() - .5) * .5, sy: .6 })
  K.folk(-.5, .75, Math.PI, 3); K.folk(.35, -1.4, 0, 1, Y + .02)
  solid(-2.3, 1.5, 1.45, 1.3); solid(2.5, .1, .7, 1.1)
  return K.done()
}
