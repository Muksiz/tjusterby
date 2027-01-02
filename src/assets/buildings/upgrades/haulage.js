// The lorries' and the diggers' upgrades: the cheap diesel, the lorry workshop, the rock crusher and the plough contract. Built
// with yardkit.js, each with its front to +z, within its size in src/tycoon/placed.js KINDS. ../upgrades.js
import { ball, box, cyl } from '../../../world/kit.js'
import { NASTE_BLUE } from '../../../world/refineryplan.js'
import { MODELS } from '../../vehicles/models.js'
import { C, TOP, bevel, ring, tone, turned, yard } from './yardkit.js'

const NASTE = [NASTE_BLUE, 'gloss'], HI = 0xd0661f

// the cheap diesel from Sköldvik: two tanks lying in their bund, and the pumps under a roof
export function diesel() {
  const K = yard(12, 8, 5), { b, bb, tube, add, rod, pipe, beam, bolts, solid } = K, Y = TOP
  K.ground({ c: C.asphalt, tracks: [[[1.2, 3.1], [5.6, 3.1]]], stains: [[3.6, 2.9, .8], [-1.4, 2.6, .5]], ragged: .3 })
  // the bund: a floor, its walls with a coping, the tanks on their saddles
  const X = -2.75, Z = -1.25, W = 5.9, D = 4.4
  b(C.concrete, X, Y - .5, Z, W, .56, D); for (const s of [-1, 1]) { b(C.concrete, X, Y, Z + s * D / 2, W + .2, .62, .2); b(C.concrete, X + s * W / 2, Y, Z, .2, .62, D); bb(tone(C.concrete, 1.1), X, Y + .62, Z + s * D / 2, W + .32, .07, .3, .02); bb(tone(C.concrete, 1.1), X + s * W / 2, Y + .62, Z, .3, .07, D, .02) }
  for (const s of [-1, 1]) {
    const z = Z + s * 1.03, y = Y + 1.45, r = .84, L = 4.9, lay = (g, c) => add(g.rotateZ(-Math.PI / 2), c, { x: X, y, z })
    lay(turned([[0, -L / 2 - .3], [r * .5, -L / 2 - .25], [r * .85, -L / 2 - .12], [r, -L / 2 + .05], [r, L / 2 - .05], [r * .85, L / 2 + .12], [r * .5, L / 2 + .25], [0, L / 2 + .3]], 28), C.white)
    for (const u of [-1.6, 0, 1.6]) lay(cyl(r + .012, r + .012, .05, 28).translate(0, u - .025, 0), tone(C.white, .84)); lay(cyl(r + .016, r + .016, .5, 28).translate(0, 1.95, 0), NASTE)
    for (const u of [-1.7, 1.7]) { bb(C.iron, X + u, Y + .06, z, .24, .75, 1.3, .03); bolts(C.chrome, [[X + u, Y + .1, z + .72], [X + u, Y + .1, z - .72]]) }
    tube(C.white, X - .7, y + r - .04, z, .24, .18, 16); tube(C.iron, X - .7, y + r + .14, z, .28, .04, 16); pipe(C.steel, [[X + .9, y + r - .05, z], [X + .9, y + r + .5, z], [X + 1.05, y + r + .5, z], [X + 1.05, y + r + .38, z]], .035)
    // (its gauge, the valve and the pipe to the pumps)
    pipe(C.steel, [[X + 2.1, y - r + .05, z], [X + 2.1, Y + .35, z], [X + 2.1, Y + .35, Z + 2], [X + 2.6, Y + .35, Z + 2], [X + 2.6, Y + .95, Z + 2], [X + 3.25, Y + .95, Z + 2], [X + 3.25, Y + .05, Z + 2]], .05); add(ring(.13, .02, 14, 5), C.red, { x: X + 2.1, y: Y + .62, z: z + .14 }); tube(C.red, X + 2.1, Y + .58, z + .06, .02, .09, 6)
  }
  // the stairs up to the lids and the walk between the tanks
  beam(C.steel, [X - 1.9, Y + 2.34, Z], [X + 1.3, Y + 2.34, Z], .1, .6); K.railing([[X - 1.9, Z + .3], [X + 1.3, Z + .3]], C.yellow, { y: Y + 2.4, h: .7 }); K.railing([[X - 1.9, Z - .3], [X + 1.3, Z - .3]], C.yellow, { y: Y + 2.4, h: .7 })
  for (const u of [-.25, .25]) rod(C.steel, [X - 3.25, Y, Z + u], [X - 1.9, Y + 2.4, Z + u], .035); for (let i = 1; i < 10; i++) b(C.steel, X - 3.25 + i * .135, Y + i * .24, Z, .16, .03, .5)
  const f = K.face(X, Z + D / 2 + .1, 0); f.sign('DIESEL', -1.2, Y + .34, .01, 1.9, .42, { fg: '#2b5f97', back: C.white })
  for (let i = 0; i < 5; i++) f.on(box(.02, .22, .01).rotateZ(.7), 0xc8402e, 1.2 + i * .1, Y + .24, .005); bb(C.red, X + 2.3, Y + .18, Z + D / 2 + .19, .26, .5, .2, .03); K.gas(X + 2.75, Z + D / 2 + .3, C.red, .62)
  // the pumps on their island under the roof, hoses, nozzles, screens
  const px = 3.35, pz = .95
  bb(C.concrete, px, Y - .1, pz, 4, .26, 1, .05); for (const x of [-1.9, 1.9]) K.bollard(px + x, pz + .72)
  for (const x of [-.7, .7]) {
    bb(C.white, px + x, Y + .16, pz, .78, 1.42, .5, .04); bb(NASTE, px + x, Y + 1.58, pz, .84, .26, .56, .05); b(NASTE, px + x, Y + .16, pz, .8, .2, .52)
    for (const s of [-1, 1]) {
      const q = K.face(px + x, pz + s * .25, s > 0 ? 0 : Math.PI)
      q.b(C.dark, 0, Y + 1.08, .01, .5, .36, .02); q.b(0xb9d0a8, 0, Y + 1.28, .025, .4, .1, .01); q.b(0xb9d0a8, 0, Y + 1.13, .025, .4, .1, .01); for (let i = 0; i < 6; i++) q.b(C.steel, -.1 + (i % 3) * .1, Y + .82 + (i > 2 ? .1 : 0), .02, .06, .06, .02)
      q.b(C.iron, .28, Y + .72, .05, .14, .3, .1); q.on(box(.05, .24, .05).rotateX(.5), C.dark, .28, Y + .84, .12); q.on(cyl(.014, .014, .18, 6).rotateX(1.2), C.steel, .28, Y + .88, .2)
      const a = q.at(.28, Y + .82, .12), m = q.at(.44, Y + .22, .24), e = q.at(.4, Y + 1.5, .04); pipe(C.rubber, [a, q.at(.36, Y + .4, .22), m, q.at(.48, Y + .7, .14), e], .022, { smooth: true, n: 18 })
    }
  }
  for (const x of [-1.5, 1.5]) { beam(C.steel, [px + x, Y, pz], [px + x, Y + 3.5, pz], .22, .2, .03); b(C.iron, px + x, Y + .16, pz, .34, .04, .34) }
  bb(C.white, px, Y + 3.5, pz - .1, 4.3, .46, 3.9, .04); for (const s of [-1, 1]) { b(NASTE, px, Y + 3.58, pz - .1 + s * 1.96, 4.32, .22, .02); b(NASTE, px + s * 2.16, Y + 3.58, pz - .1, .02, .22, 3.9) }
  for (const x of [-1.1, 1.1]) for (const z of [-1, .9]) { b(C.iron, px + x, Y + 3.46, pz + z, .7, .05, .36); b(C.lamp, px + x, Y + 3.44, pz + z, .6, .03, .28) }
  b(tone(C.white, .8), px, Y + 3.96, pz - .1, 4, .02, 3.6); K.face(px, pz + 1.86, 0).sign('DIESEL', 0, Y + 3.73, .0, 1.7, .36, { fg: '#2b5f97', back: C.white })
  // the price on its pole, the shed with the switchboard, cones, a man filling a can
  const q = K.face(5.35, -2.6, .2); for (const u of [-.42, .42]) q.b(C.steel, u, Y, 0, .08, 2.6, .08); q.b(NASTE, 0, Y + 2.3, 0, 1.15, .4, .14); q.sign('0,79', 0, Y + 1.9, .03, 1, .5, { bg: '#14181a', fg: '#f4b13c' }); q.sign('0,89', 0, Y + 1.33, .03, 1, .42, { bg: '#14181a', fg: '#e8e6da' })
  bb(C.steel, 1.6, Y, -2.9, 1.1, 1.5, .6, .03); const g = K.face(1.6, -2.6, 0); g.b(C.iron, 0, Y + .05, .005, .02, 1.4, .01); g.b(C.yellow, .28, Y + .9, .005, .18, .16, .01); for (const u of [-.35, .2]) g.vent(u, Y + .2, .3, .22)
  K.worker(4.75, 1.75, -2.4, 1, 'work', { coat: HI }); bb(C.red, 4.35, Y, 1.75, .3, .36, .16, .03); for (const [x, z] of [[-5.4, 2], [-4.8, 2.5], [.9, 2.6]]) K.cone(x, z)
  for (let i = 0; i < 3; i++) K.barrel(-.4 + i * .56, Y, 2.4, i === 1 ? C.red : C.blue)
  solid(X, Z, W + .3, D + .3); solid(px, pz, 4, 1); solid(1.6, -2.9, 1.1, .6); solid(5.35, -2.6, 1.1, .3); solid(.2, 2.4, 1.7, .6)
  return K.done()
}

// the lorry workshop: two high doors, one open on a tractor unit in for service, its tools, pit lights and tyres
export function verkstad() {
  const K = yard(14, 11, 6), { R, b, bb, tube, add, rod, pipe, solid } = K, Y = TOP
  K.ground({ c: C.asphalt, tracks: [[[3, 5.3], [3, 1]], [[-3, 5.3], [-3, 2]]], stains: [[3.2, 4.2, .7], [-2.2, 3.9, .5], [.3, 4, .4]], ragged: .3 })
  const z = -1.75, w = 12.6, d = 6.7, h = 4.9, skin = [0x7f95a1, 'gloss'], H = K.hall({ z, w, d, h, c: skin, open: [[.95, 5.05, 4.1]], corner: C.iron }), f = H.front
  b(C.yellow, 0, Y + 4.42, z, w + .2, .22, d + .2)
  const top = K.roof({ z, w, d, y: Y + h, rise: 1.25, c: [0x43494d, 'gloss'], ends: skin })
  f.opening(3, Y + .04, 4.1, 4.02, C.yellow); f.plates(-3.2, Y + .06, 4, 4, C.white); f.door(0, Y + .1, { c: C.iron, step: false })
  for (let i = 0; i < 4; i++) b(tone(C.steel, .95), 3, Y + 3.72 - i * .02, .5 - i * .62, 3.95, .05, .56) // (the open door's plates, run up under the roof)
  for (const u of [-3.2, 3]) f.light(u, Y + 4.72, .22, 1.1); f.sign('VERKSTAD', 0, Y + 5.16, .42, 5.2, .74, { bg: '#1f2629', fg: '#f3f0e6' })
  for (const u of [-4.3, -1.5, 1.5, 4.3]) H.back.win(u, Y + 2.5, 1.7, .9, { bars: [2, 0], frame: C.iron }); H.back.door(0, Y + .3, { c: C.iron, pane: false, step: false })
  for (const F of [H.left, H.right]) { for (const u of [-1.9, .2]) F.win(u, Y + 2.3, 1.5, .9, { bars: [2, 0], frame: C.iron }); F.cabinet(1.9, Y + 1) ; F.vent(1.9, Y + 3) }
  // inside: the lorry, racks with parts, the lamps, a trolley of tools, a hoist on its beam
  K.model(MODELS.dragbil(1), 3, -1.2, -Math.PI / 2, .7, Y + .05)
  for (const y of [.5, 1.2, 1.9]) { b(C.iron, 3, Y + y, -4.6, 4, .05, .55); for (let i = 0; i < 8; i++) bb([0x8a6a45, 0x2b5f97, 0xa23023, 0x565d61][Math.floor(R() * 4)], 1.3 + i * .48, Y + y + .05, -4.6, .32, .2 + R() * .32, .4, .02) }
  for (const x of [1.05, 4.95]) b(C.iron, x, Y, -4.6, .07, 2.5, .5); for (const x of [1.6, 4.4]) b(C.lamp, x, Y + 4.4, -1.6, .16, .06, 3.4); b(C.yellow, 3, Y + 4.2, -2.4, 4, .24, .16)
  // outside: a trolley jack, the tool cabinet, tyres in stacks, oil, a battery of gas, a compressor
  const q = K.face(.15, 3.15, -.5); q.on(bevel(.72, .72, .42, .03), C.red, 0, Y + .12, 0); for (let i = 0; i < 4; i++) { q.b(tone(C.red, .8), 0, Y + .2 + i * .16, .215, .64, .13, .02); q.b(C.chrome, 0, Y + .28 + i * .16, .24, .4, .02, .03) } for (const u of [-.28, .28]) for (const o of [-.14, .14]) q.on(ball(.06, 1), C.rubber, u, Y + .06, o); q.b(C.dark, 0, Y + .84, 0, .68, .02, .38)
  for (let j = 0; j < 2; j++) for (let i = 0; i < 4 - j; i++) K.tyre(-5.7 + j * 1.05, Y + i * .33, 3.05 + j * .35, { r: .5, t: .16 }); K.tyre(-5.15, Y, 4.25, { r: .5, t: .16, stand: .5, rim: true })
  K.barrel(5.75, Y, 2.5, C.blue); K.barrel(6.2, Y, 2.9, C.blue); K.barrel(5.7, Y, 3.1, C.green); K.gas(-.95, 1.85, C.red); K.gas(-1.15, 1.95, C.blue)
  add(cyl(.24, .24, 1, 16).rotateZ(Math.PI / 2), C.orange, { x: -5.4, y: Y + .42, z: 1.95 }); bb(C.iron, -5.9, Y + .64, 1.95, .5, .32, .3, .03); tube(C.iron, -5.6, Y + .96, 1.95, .1, .12, 12); for (const x of [-5.7, -6.1]) b(C.iron, x, Y, 1.95, .05, .2, .4)
  pipe(C.orange, [[-5.4, Y + .5, 2.15], [-4.9, Y + .04, 2.5], [-4, Y + .03, 2.3], [-3.2, Y + .03, 3], [-2.1, Y + .03, 2.7]], .022, { smooth: true, n: 26 })
  for (const u of [-3.4, 3]) { const p = top.at(u, 2.5); add(turned([[.24, -.3], [.24, .25], [.4, .27], [.38, .42], [.14, .58], [0, .6]], 16), C.steel, { x: p[0], y: p[1], z: p[2] }) }
  const s = top.at(5.2, 1.8, -1); pipe(C.steel, [[s[0], s[1] - .3, s[2]], [s[0], s[1] + 1.5, s[2]]], .11, { seg: 10 })
  K.worker(1.45, 3.75, 1.2, 1, 'work', { coat: HI }); K.worker(-1.4, 3.1, .5, 2, 'stand', { coat: 0x7f2f28 }); K.bollard(.72, 1.95); K.bollard(5.28, 1.95); K.cone(1.1, 4.9); K.cone(4.9, 4.9); rod(C.steel, [-2, Y, 1.75], [-1.95, Y + 1.2, 1.66], .025)
  solid(3, 3, 2.3, 2.6); solid(-5.3, 3.3, 2, 1.4); solid(5.9, 2.8, .9, 1); solid(.15, 3.15, .8, .6)
  return K.done()
}

// the rock crusher: hopper, jaws with their flywheel, the engine, a belt up to the heap, one to the side for the fines
export function kross() {
  const K = yard(14, 9, 7), { R, b, bb, tube, add, rod, pipe, beam, bolts, solid } = K, Y = TOP, X = -2.4
  K.ground({ tracks: [[[-6.6, 3.2], [6.5, 3]]], stains: [[1, 1.4, .8]] })
  // the tracks it stands on, its chassis
  for (const s of [-1, 1]) {
    const z = s * 1; bb(C.iron, X, Y + .14, z, 3.5, .42, .36, .12)
    for (const x of [-1.72, 1.72]) add(cyl(.3, .3, .42, 18).rotateX(Math.PI / 2), C.iron, { x: X + x, y: Y + .34, z: z - .21 })
    for (let i = 0; i < 24; i++) for (const y of [.01, .63]) b(C.dark, X - 1.72 + i * .15, Y + y, z, .11, .06, .5); for (const x of [-1, 1]) for (const a of [-.9, -.3, .3, .9]) add(box(.07, .1, .5).translate(.33, 0, 0).rotateZ(a + (x < 0 ? Math.PI : 0)), C.dark, { x: X + x * 1.72, y: Y + .33, z })
    for (let i = 0; i < 5; i++) add(cyl(.12, .12, .44, 12).rotateX(Math.PI / 2), C.steel, { x: X - 1.1 + i * .55, y: Y + .22, z: z - .22 })
    beam(C.yellow, [X - 2.5, Y + .95, s * .62], [X + 2.7, Y + .95, s * .62], .32, .18)
  }
  for (const x of [-2, -.5, 1.2, 2.5]) beam(C.yellow, [X + x, Y + .92, -.62], [X + x, Y + .92, .62], .2, .14)
  // the jaw box: thick sides with ribs, the flywheel and its belt, the jaw's shaft
  bb(C.yellow, X + .1, Y + 1.12, 0, 1.5, 1.35, 1.2, .05); for (const s of [-1, 1]) { for (const u of [-.55, -.2, .2, .55]) b(C.yellow, X + .1 + u, Y + 1.14, s * .63, .06, 1.28, .09); for (const y of [1.3, 1.9, 2.4]) b(C.yellow, X + .1, Y + y, s * .64, 1.5, .06, .1) }
  for (const s of [-1, 1]) { const g = (q, c) => add(q.rotateX(Math.PI / 2), c, { x: X + .45, y: Y + 2.05, z: s * .88 }); g(ring(.52, .09, 26, 8).rotateX(Math.PI / 2), C.iron); g(cyl(.13, .13, .3, 14).translate(0, -.15, 0), C.steel); for (let i = 0; i < 6; i++) g(box(.07, .06, .9).rotateY(i / 6 * Math.PI), C.iron) }
  // the hopper: four sloping plates with their stays, rocks in it
  const hx = X - 1.5, hy = Y + 2.15
  for (const s of [-1, 1]) { add(box(2.7, 1.15, .06).translate(0, 0, 0).rotateX(s * .5), C.yellow, { x: hx, y: hy, z: s * .55 }); for (const u of [-1.1, -.4, .3, 1]) add(box(.06, 1.1, .1).translate(0, 0, s * .07).rotateX(s * .5), C.yellow, { x: hx + u, y: hy, z: s * .55 }); add(box(2.76, .1, .14), C.iron, { x: hx, y: hy + .98, z: s * 1.1 }) }
  add(box(.06, 1.2, 1.7).rotateZ(.5), C.yellow, { x: hx - 1.2, y: hy, z: 0 }); b(C.iron, hx - 1.78, hy + .98, 0, .12, .1, 2.2); b(C.iron, hx, hy - .1, 0, 2.5, .1, 1.1)
  for (let i = 0; i < 26; i++) K.stone(hx - 1 + R() * 2.1, hy + .25 + R() * .55, (R() - .5) * 1.25, .16 + R() * .2)
  for (const x of [-1.15, .1]) for (const s of [-1, 1]) rod(C.yellow, [hx + x, Y + 1.05, s * .6], [hx + x, hy + .45, s * .85], .05)
  // the engine in its housing: louvres, the exhaust, a ladder and a platform with its rail
  const ex = X + 1.75; bb(C.yellow, ex, Y + 1.12, 0, 1.35, .95, 1.3, .06); for (const s of [-1, 1]) { const f = K.face(ex, s * .65, s > 0 ? 0 : Math.PI); for (const u of [-.32, .32]) f.vent(u, Y + 1.4, .48, .5); f.b(C.dark, 0, Y + 1.2, .01, 1.2, .08, .02) }
  pipe(C.iron, [[ex - .3, Y + 2.05, -.3], [ex - .3, Y + 2.75, -.3], [ex - .15, Y + 2.95, -.3]], .06); tube(C.iron, ex + .25, Y + 2.05, .25, .15, .3, 14); tube(C.steel, ex + .25, Y + 2.33, .25, .18, .06, 14)
  b(C.steel, X + 1.4, Y + 1.06, 1.05, 2.4, .05, .75); K.railing([[X + .2, 1.4], [X + 2.6, 1.4], [X + 2.6, .7]], C.yellow, { y: Y + 1.1, h: .75 }); for (const u of [-.18, .18]) rod(C.yellow, [X + .55 + u, Y, 1.72], [X + .55 + u, Y + 1.1, 1.42], .025); for (let i = 1; i < 5; i++) rod(C.yellow, [X + .37, Y + i * .22, 1.72 - i * .06], [X + .73, Y + i * .22, 1.72 - i * .06], .018)
  const p = K.face(X + 2, 1.44, 0); p.cabinet(0, Y + 1.15, .5, .55, C.iron); for (const [u, c] of [[-.12, C.green], [0, C.yellow], [.12, C.red]]) p.on(ball(.035, 1), c, u, Y + 1.55, .23)
  // the belts and their heaps
  const up = K.conveyor([X + .3, Y + .72, 0], [4.35, Y + 3.1, 0], { w: .8, legs: [.62], belt: C.rubber }); for (let i = 0; i < 34; i++) { const q = up.at(.08 + i * .0265, .13, (R() - .5) * .35); K.stone(q[0], q[1], q[2], .06 + R() * .07) }
  for (const s of [-1, 1]) rod(C.iron, [X + 2.45, Y + 1, s * .6], up.at(.55, -.05, s * .4), .05)
  K.heap(5, 0, 1.75, 1.75, 0x8a867e, { rocks: 34 }); K.conveyor([X + .2, Y + .6, -1], [X + .9, Y + 1.75, -3], { w: .5, legs: [.8] }); K.heap(X + 1, -3.3, .95, .95, 0xa09a8c, { rocks: 8 })
  // blasted rock waiting, a worker by the rail, a spare jaw and a barrel
  for (let i = 0; i < 26; i++) { const a = R() * 6.28, q = R() * 1; K.stone(-5.4 + Math.cos(a) * q * 1.1, Y + .2 + (1 - q) * .55, 2.3 + Math.sin(a) * q * .9, .2 + R() * .26) }
  for (let i = 0; i < 9; i++) K.stone(-6.2 + R() * 12, Y + .03, -3.8 + R() * 7.4, .05 + R() * .07)
  K.worker(.1, 2.5, -2.3, 1, 'stand', { coat: HI }); K.barrel(.9, Y, -2.3, C.blue); K.barrel(1.45, Y, -2.45, C.red); const y = K.pallet(2.6, Y, 2.5, .2, 1.2, .9); bb(C.iron, 2.6, y, 2.5, 1, .16, .7, .03, { ry: .2 }); for (let i = 0; i < 7; i++) add(box(.06, .07, .68), C.iron, { x: 2.6 + (i - 3) * .14 * Math.cos(.2), y: y + .16, z: 2.5 - (i - 3) * .14 * Math.sin(.2), ry: .2 })
  bolts(C.chrome, [-.5, -.17, .17, .5].map(u => [X + .1 + u, Y + 2.48, .5]))
  solid(X, 0, 5.6, 2.7); solid(5, 0, 2.7, 2.7); solid(X + .9, -2.5, 1.6, 2.3); solid(-5.4, 2.3, 2, 1.7); solid(2.6, 2.5, 1.2, .9)
  return K.done()
}

// the plough contract: a shed of salt, two ploughs on their stands, marker poles in their rack
export function plog() {
  const K = yard(11, 8, 8), { b, bb, tube, add, rod, pipe, bolts, solid } = K, Y = TOP
  K.ground({ c: C.asphalt, tracks: [[[1.4, 3.8], [-2.4, 1]]], stains: [[-2.2, 2, .6]], ragged: .3 })
  // the shed: three walls of planks between posts on a concrete foot, open on its heap of salt
  const X = -2.3, Z = -1.35, w = 5.4, d = 4.1, h = 3, H = K.hall({ x: X, z: Z, w, d, h, c: C.wood, skin: false, inner: C.wood, plinth: .9, open: [[-2.35, 2.35, 2.5]], corner: null }), f = H.front
  for (const F of [H.left, H.right]) for (const u of [-1.95, 0, 1.95]) F.b(C.tar, u, Y + .9, .04, .18, h - .9, .1); for (const u of [-2.6, -.9, .9, 2.6]) H.back.b(C.tar, u, Y + .9, .04, .18, h - .9, .1)
  K.roof({ x: X, z: Z, w, d, y: Y + h, rise: 1, c: [0x5f7480, 'gloss'], ends: C.wood }); f.opening(0, Y, 4.7, 2.46, C.tar)
  K.heap(X - .2, Z - .45, 1.75, 1.75, 0xdfe3e4); K.heap(X + 1.3, Z + .9, .6, .45, 0xdfe3e4); f.sign('VÄGSALT', 0, Y + 3.32, .32, 2, .48, { bg: '#2b5f97', fg: '#f3f0e6', back: C.white })
  f.light(0, Y + 2.38, .16, .8)
  // a plough: its curved blade with ribs behind, the rubber under it, the push frame, lamps and flags at its ends
  const plough = (x, z, ry, c) => {
    const F = K.face(x, z, ry), n = 10, r = .78, at = i => { const a = -1.15 + i / n * 2; return [Math.sin(a) * r + r * .95, -Math.cos(a) * r + r] }, L = 2.7
    for (let i = 0; i < n; i++) { const [y0, o0] = at(i), [y1, o1] = at(i + 1), l = Math.hypot(y1 - y0, o1 - o0), a = Math.atan2(o1 - o0, y1 - y0); F.on(box(L, l + .012, .035).rotateX(a), c, 0, Y + .22 + y0, o0 * 1 + .1); for (const u of [-1.2, -.6, 0, .6, 1.2]) F.on(box(.05, l + .01, .14).translate(0, 0, -.08).rotateX(a), tone(c, .8), u, Y + .22 + y0, o0 + .1) }
    for (const u of [-.9, 0, .9]) F.b(C.iron, u, Y + .05, .3, .88, .24, .05); bolts(C.chrome, [-1.2, -.8, -.4, 0, .4, .8, 1.2].map(u => F.at(u, Y + .2, .34)), .025, .03)
    F.b(C.iron, 0, Y + .5, -.22, 1.9, .14, .14); for (const u of [-.55, .55]) { rod(C.iron, F.at(u, Y + .55, -.25), F.at(u * .6, Y + .55, -1.05), .055) }
    F.b(C.iron, 0, Y + .28, -1.1, 1, .6, .1); for (const u of [-.35, .35]) { rod(C.chrome, F.at(u, Y + .85, -1.02), F.at(u * 1.5, Y + .95, -.3), .025); rod(C.iron, F.at(u, Y + .85, -1.02), F.at(u * 1.25, Y + .9, -.66), .042) }
    for (const u of [-1.3, 1.3]) { rod(C.orange, F.at(u, Y + 1.55, .2), F.at(u, Y + 2.1, .2), .02); F.b(C.orange, u, Y + 1.95, .2, .16, .14, .01) } for (const u of [-.75, .75]) { F.b(C.iron, u, Y + .1, -.45, .1, .16, .5); F.b(C.pallet, u, Y, -.45, .3, .1, .6) }
    solid(x, z, 2.8, 1.3, ry)
  }
  plough(2.5, .95, -.12, C.orange); plough(3.1, -2.2, .1, C.yellow)
  // marker poles in a rack, the spreader's hopper, a shovel, sacks on a pallet
  for (const x of [-4.95, -3.55]) { rod(C.iron, [x, Y, 2.2], [x, Y + .8, 2.2], .03); b(C.iron, x, Y, 2.2, .08, .03, .6) } rod(C.iron, [-4.95, Y + .75, 2.2], [-3.55, Y + .75, 2.2], .03)
  for (let i = 0; i < 11; i++) { const x = -4.85 + i * .12, z = 2.35 + (i % 3) * .06; rod(C.orange, [x, Y, z], [x, Y + 1.7, z - .24], .022, 5); rod(C.white, [x, Y + 1.25, z - .176], [x, Y + 1.5, z - .212], .024, 5) }
  const y = K.pallet(.2, Y, 2.6, -.2, 1.2, .9); for (let i = 0; i < 6; i++) add(bevel(.5, .17, .36, .07), tone(C.white, .9 + (i % 2) * .1), { x: .2 + (i % 2 ? .27 : -.27), y: y + Math.floor(i / 2) * .165, z: 2.6, ry: -.2 })
  rod(C.wood, [.72, Y + .1, -.35], [.62, Y + 1.35, -.5], .022); bb(C.steel, .74, Y, -.3, .3, .34, .04, .015, { rx: -.1 }); K.worker(-.9, 2.3, .6, 0, 'stand', { coat: HI })
  K.cone(4.9, 2.9); K.cone(4.3, 3.1); K.post(5, -3.4, 4.2, -.9); tube(C.iron, .9, Y, -3.3, .3, .8, 14); pipe(C.rubber, [[.9, Y + .8, -3.3], [1.2, Y + 1.1, -3.3], [1.5, Y + .4, -3.2], [1.9, Y + .04, -3]], .035, { smooth: true })
  solid(.2, 2.6, 1.2, .9); solid(-4.25, 2.3, 1.5, .4)
  return K.done()
}
