// Sköldvik refinery from the inside: the canteen with its kitchen and its gallery, the lecture hall, and the research
// building with its laboratories, its pilot plant and its algae. No DOM, no three.js.
import { NASTE_CSS } from '../refineryplan.js'
import { once, paint } from './oilkit.js'
import { CONTROL } from './oilground.js'
import {
  C, CLOTH, H, I, LED, armchair, at0, bench, bins, board, cabinet, chair, clock, coats, coffee, conference, counter, desk, divider, doorway, exit, extinguisher, flask, floorLamp, flowers, fridge, glass, hang, hood, kettle, lampOn, lockers, lowTable, microscope, monitor, oven, pantry, part, pillar, pot, raft, range, ring, rods, round, rug, shelf, shell, sofa, sprig, table, typing, vending,
} from './oilrooms.js'
import { FLIGHT, RUN, guard, straight } from './oilstairs.js'

// (how far off what stands in a room is still drawn)
export const NEAR = { near: 75 }, SIGN = { bg: NASTE_CSS, fg: '#ffffff', glow: .6, room: 1 }, DOOR = { bg: '#1f4b7a', fg: '#ffffff', glow: .5, room: 1 }
export const HX = CONTROL.x + 6 // where the glazed bridges run, north to south
const TAU = Math.PI * 2, near = { fine: true }
const storey = (S, h, name, k, stairs) => S.chunk(name + k, { ...NEAR, room: { x: h.x, z: h.z, w: h.w, d: h.d, y: at0(k), stairs } })

// ---------- the canteen and its kitchen ----------
// a tray somebody has eaten from, or is about to: a plate, a glass, a knife and fork
const TRAY = [0, 1, 2].map(k => once(S => {
  S.rbox(0, 0, 0, .44, .014, .32, .006, [I.forest, I.clay, I.navy][k], { n: 1 }); S.lathe(-.04, .014, 0, [[.07, 0], [.125, .016], [.12, .018], [.075, .006], [0, .006]], I.white, { seg: 18 })
  if (k < 2) { S.lathe(-.07, .02, -.02, [[.055, 0], [.045, .02], [0, .028]], [I.yellow, I.wood][k], { seg: 9, fine: true }); S.lathe(-.01, .02, .04, [[.045, 0], [.03, .018], [0, .024]], [I.walnut, I.red][k], { seg: 8, fine: true }); for (let i = 0; i < 6; i++) S.leaf(0, .025, -.05, i, .4, .06, .035, I.plant3, near) }
  glass(S, .15, .014, -.08); S.bar(.12, .02, .02, .12, .02, .14, .012, I.chrome, { h: .004, fine: true }); S.bar(-.2, .02, -.1, -.2, .02, .1, .014, I.chrome, { h: .004, fine: true }); S.box(.17, .014, .07, .08, .006, .1, I.paper, near)
}))
const SHELLS = [I.birch, I.sage, I.clay, I.navy, I.birch]
function longTable(S, x, y, z, k = 0) {
  table(S, x, y, z, 2.4, .9, I.birch)
  for (const e of [-1, 1]) for (const u of [-.8, 0, .8]) { const v = Math.round(Math.abs(Math.sin(x * 3.1 + z * 7.7 + u * 5 + e) * 40)); chair(S, x + u, y, z + e * (.66 + v % 4 * .05), (e > 0 ? Math.PI : 0) + (v % 5 - 2) * .09, 'shell', SHELLS[(k + v) % 5]); if (v % 5 < 2) S.stamp(TRAY[v % 3](), x + u, y + .755, z + e * .24, e > 0 ? 0 : Math.PI) }
  if (k % 2) flowers(S, x, y + .755, z, k); else sprig(S, x, y + .755, z, I.clayware)
  S.lathe(x + .22, y + .755, z, [[.022, 0], [.024, .06], [.014, .075], [0, .08]], I.chrome, { seg: 9, fine: true }); S.lathe(x + .29, y + .755, z, [[.022, 0], [.024, .06], [.014, .075], [0, .08]], I.dark, { seg: 9, fine: true }); S.rbox(x - .27, y + .755, z, .12, .1, .08, .01, I.steel, { n: 1, fine: true }); S.box(x - .27, y + .85, z, .09, .03, .06, I.paper, near)
}
export function dining(S, h, rnd, story = false) {
  const { w, d } = h, W = w / 2, D = d / 2, stairs = [h.x - W + 2.2, h.z - 4.8]
  shell(S, { w, d, floors: 2, wall: paint(0xa9674a, .15), band: C.cream, doors: [{ side: 'e', at: 2, w: 3 }, { side: 'n', at: HX - h.x, k: 1, w: 2.7, h: 2.9 }, { side: 's', at: HX - h.x, k: 1, w: 2.7, h: 2.9 }], blind: ['w0'], stairs: { x: -W + .5, z: -8.4 }, floor: [I.tile, I.oak], inner: [I.sand, I.wall] })
  S.sign('MATSAL', W + .08, 3.6, 2, 3.4, .7, Math.PI / 2, { ...SIGN, room: 0 })
  const y = at0(0), top = y + H - .42; storey(S, h, 'canteen', 0, stairs)
  S.box(9.4, y + .001, 0, 14, .012, 2 * D - .7, I.plank); S.box(-5.2, y + .001, -1.6, 14, .012, 18, I.tilesd)
  part(S, -12.2, -D + .4, -12.2, 7.6, y, { p: I.tiles }); part(S, -12.2, 7.6, 2, 7.6, y, { doors: [5, 12.6], p: I.tiles })
  // the serving line: slats of wood under steel, food under glass and warm lamps
  S.rbox(2.1, y + .1, -2.6, .85, .8, 13.4, .02, I.slats, { n: 1 }); S.box(2.1, y, -2.6, .7, .1, 13.2, I.black); S.wall(2.1, -2.6, .9, 13.4, y, y + .95); S.rbox(2, y + .9, -2.6, 1.05, .05, 13.5, .015, I.steel, { n: 1 }); for (const e of [0, .14, .28]) S.bar(2.72 + e, y + .84, -9.2, 2.72 + e, y + .84, 4, .03, I.chrome); for (let k = 0; k < 8; k++) S.bar(2.5, y + .8, -9 + k * 1.85, 3.02, y + .81, -9 + k * 1.85, .04, I.dark); S.soft(2.6, y, -2.6, 1.8, 13.8, { k: .5, r: .4 })
  S.box(2, y + 2.6, -2.6, .7, H - 3.02, 13.4, I.naste); S.box(2.36, y + 2.6, -2.6, .02, .05, 13.4, I.glim); S.rbox(2, y, -10, .5, H - .4, 1.4, .03, I.naste, { n: 1, solid: true }); S.rbox(2, y, 5.8, .3, H - .4, 3.4, .03, I.naste, { n: 1, solid: true }); S.box(2, y + 2.58, -2.6, .5, .02, 13, I.lamp)
  const FOOD = [I.steel, I.yellow, I.red, I.green, I.walnut, I.orange, I.white, I.plant3, I.clay]
  for (let k = 0; k < 9; k++) {
    const z = -8.4 + k * 1.35; S.rbox(1.95, y + .945, z, .64, .02, 1.12, .008, I.black, { n: 1 })
    for (const e of [-.27, .27]) { S.rbox(1.95, y + .95, z + e, .5, .05, .46, .012, I.steel, { n: 1 }); S.rbox(1.95, y + .965, z + e, .45, .055, .41, .02, FOOD[(k * 2 + (e > 0)) % 9], { n: 2, puff: .025 }); for (let i = 0; i < 7; i++) S.lathe(1.8 + (i * 5 % 7) * .045, y + 1.035, z + e - .13 + i * .042, [[.03, 0], [.022, .018], [0, .022]], FOOD[(k * 2 + i) % 9], { seg: 6, fine: true }); S.bar(1.78, y + 1.04, z + e, 1.55, y + 1.12, z + e + .05, .014, I.chrome, near) }
    S.glass([2.46, y + 1.2, z - .66], [2.46, y + 1.2, z + .66], [2.1, y + 1.62, z + .66], [2.1, y + 1.62, z - .66]); S.bar(2.1, y + 1.62, z - .675, 2.1, y + 1.62, z + .675, .03, I.chrome); S.bar(2.1, y + .95, z - .675, 2.1, y + 1.62, z - .675, .03, I.chrome); S.bar(2.46, y + 1.2, z - .675, 2.1, y + 1.62, z - .675, .02, I.chrome, near)
    hang(S, 1.95, y + 2.1, z, { p: I.brass, r: .13, drop: .5 }); S.soft(1.95, y + 1.03, z, .7, 1.2, { light: .6, k: 0, r: .3 })
  }
  board(S, 'menu', 2.4, y + 3.35, -2.6, Math.PI / 2, 5.4, 1.15, I.brass); S.sign('SVART & RÖTT', 2.37, y + 3.35, 1.7, 2.2, .5, Math.PI / 2, { bg: null, fg: '#ffd9a0', glow: 1, room: 1 }); S.sign('GRÖNT (EV.)', 2.37, y + 3.35, -6.9, 2.2, .5, Math.PI / 2, { bg: null, fg: '#a8e0b8', glow: 1, room: 1 })
  // trays, the till, drinks, bread, where one leaves one's plate
  S.rbox(3.3, y, 5, .62, .72, .56, .03, I.slats, { n: 1, solid: true }); for (let k = 0; k < 9; k++) S.rbox(3.3, y + .72 + k * .022, 5, .44, .02, .34, .006, [I.forest, I.clay, I.navy][k % 3], { n: 1, turn: Math.PI / 2 + (k % 3 - 1) * .04 }); S.spot('menu', 4.2, y, -3, 'Läs', 2)
  S.at(3.4, y, -10, 0, () => { S.rbox(0, 0, 0, 1.6, .9, .7, .03, I.slats, { n: 1 }); S.rbox(0, .9, 0, 1.7, .04, .8, .012, I.white, { n: 1 }); S.wall(0, 0, 1.7, .8, 0, 1); for (const e of [-.5, 0, .5]) { S.lathe(e, .94, -.12, [[.12, 0], [.13, .02], [.12, .34], [.13, .36], [0, .4]], e ? GLOWJUICE[e > 0 ? 1 : 0] : I.chrome, { seg: 18 }); S.box(e, .98, .03, .03, .05, .06, I.black, near) } for (let k = 0; k < 10; k++) glass(S, -.6 + k * .12, .94, .24) })
  vending(S, W - .95, y, -10, 3, 1); vending(S, W - .95, y, -8.9, 3, 0); coffee(S, 6.1, y + .95, -10.45, 0); S.rbox(6.2, y, -10.45, 1.5, .91, .62, .03, I.slats, { n: 1, solid: true }); S.rbox(6.2, y + .91, -10.45, 1.6, .04, .7, .012, I.white, { n: 1 }); coffee(S, 6.65, y + .95, -10.45, 0); bins(S, 8.2, y, -10.55, 0, 4)
  let k = 0; for (const x of [6.3, 9.7, 13.6]) for (const z of [-7.6, -4.6, 6.6, 9.2]) if (z !== 9.2 || x < 13) longTable(S, x, y, z, k++); longTable(S, 8.4, y, .2, 3)
  for (const x of [6.3, 9.7, 13.6]) for (const z of [-7.6, -4.6, 6.6]) hang(S, x, y + 2.35, z, { p: [I.forest, I.clay, I.brass][Math.abs(x + z | 0) % 3], r: .32, drop: 1.8, pool: y + .76 }); for (const [x, z] of [[8, -6.1], [8, 7.9], [13, 7.9]]) for (const e of [-1.5, 0, 1.5]) raft(S, x, y + 3.7, z + e, 5, .5, [CLOTH[4], CLOTH[1], CLOTH[3]][Math.round(e) + 1 >> 1])
  for (const [x, z] of [[4.9, 6], [11.9, -1.6], [11.9, 4.4]]) pillar(S, x, y, z, top - y, I.naste)
  S.rbox(15.9, y, 6, .5, .44, 3, .03, I.slats, { n: 1 }); S.rbox(15.9, y + .44, 6, .52, .09, 3, .035, CLOTH[1], { n: 1 }); S.wall(15.9, 6, .5, 3, y, y + .5); board(S, 'art1', 5.6, y + 2, D - .42, Math.PI, 3, 1.5, I.birch); board(S, 'art4', 9.7, y + 2, D - .42, Math.PI, 3, 1.5, I.birch); board(S, 'poster1', 13.2, y + 2, D - .42, Math.PI, 1.2, 1.7, I.birch); clock(S, 4.4, y + 3.3, D - .42, Math.PI)
  // ----- the kitchen -----
  S.sign('KÖK', -4.4, y + 2.6, 7.7, 1, .3, 0, DOOR); range(S, -5.2, y, -5.4, 7, rnd); range(S, -5.2, y, -.6, 7, rnd); for (let q = 0; q < 4; q++) oven(S, -11.6, y, -7.6 + q * 1.05, 1); for (let q = 0; q < 3; q++) kettle(S, -11.3, y, -2.2 + q * 1.6)
  counter(S, -4.6, y, 3.6, 0, 6.4, 1, { shelf: false }); counter(S, -9.4, y, 7, 2, 3.4, .8, { sink: true, shelf: true }); counter(S, -2.4, y, 7, 2, 2.6, .8, { sink: true, shelf: true }); counter(S, 0, y, -2.6, 1, 9, .7); for (let q = 0; q < 3; q++) fridge(S, -10.2 + q * 1.5, y, -D + .9, 0); counter(S, -3.6, y, -D + .9, 0, 5, .8, { shelf: true })
  for (let q = 0; q < 9; q++) S.lathe(.05, y + .93, -6.4 + q * .95, [[.13, 0], [.15, .02 * (3 + q % 5)], [.14, .02 * (3 + q % 5)], [0, .02 * (2 + q % 5)]], I.white, { seg: 14, fine: true })
  for (let q = 0; q < 7; q++) { const x = -7.2 + q * .85; if (q % 3 === 0) { S.rbox(x, y + .93, 3.6, .5, .03, .32, .01, I.birch, { n: 1 }); S.bar(x - .2, y + .97, 3.75, x + .1, y + .97, 3.73, .035, I.chrome, { h: .006, fine: true }); S.bar(x + .1, y + .97, 3.73, x + .22, y + .97, 3.72, .025, I.black, near); for (let i = 0; i < 6; i++) S.lathe(x - .1 + i * .035, y + .985, 3.55, [[0, -.008], [.03, -.007], [.03, .007], [0, .008]], [I.red, I.green, I.orange][q % 9 / 3], { axis: 'x', seg: 8, fine: true }) } else { S.lathe(x, y + .93, 3.56, [[.12, 0], [.19, .1], [.18, .1], [.11, .01], [0, .01]], I.steel, { seg: 16 }); for (let i = 0; i < 8; i++) S.lathe(x + Math.cos(i * 2.4) * .08, y + .97 + i * .008, 3.56 + Math.sin(i * 2.4) * .08, [[.01, 0], [.045, .04], [.02, .08], [0, .085]], [I.red, I.yellow, I.green, I.walnut][q % 4], { seg: 8, fine: true }) } }
  // (knives on the wall, sacks, a mixer, dishes on their way through the machine)
  for (let q = 0; q < 9; q++) { const z = -1.5 + q * .13; S.box(-12.13, y + 1.55, z + .1, .012, .2 + q % 3 * .06, .035, I.chrome, near); S.box(-12.12, y + 1.43, z + .1, .025, .12, .03, I.black, near) } S.box(-12.13, y + 1.62, -.85, .03, .05, 1.3, I.birch); for (const [x, z, a] of [[-11.5, 3.4, .1], [-11.55, 4.1, -.2], [-11, 3.8, .5]]) S.rbox(x, y, z, .5, .62, .38, .13, { ...I.birch, tex: 90 }, { puff: .03, turn: a }); S.wall(-11.4, 3.8, 1, 1.2, y, y + .6)
  S.at(-11.2, y, 5.6, 1, () => { S.rbox(0, 0, 0, .5, .3, .7, .06, I.white, { n: 1 }); S.rbox(0, .3, -.22, .26, .75, .26, .08, I.white, { n: 1 }); S.rbox(0, 1, .02, .28, .26, .72, .1, I.white, { n: 2 }); S.lathe(0, .42, .16, [[.1, 0], [.21, .12], [.24, .4], [.23, .4]], I.chrome, { seg: 18 }); S.lathe(0, .55, .16, [[.012, 0], [.012, .45]], I.steel, { seg: 6 }); S.post(0, 0, .35, 0, 1.2) })
  S.at(-6, y, 7.05, 2, () => { S.rbox(0, 0, 0, .9, 1.55, .8, .03, I.steel, { n: 1 }); S.bar(-.35, 1.05, .43, .35, 1.05, .43, .03, I.chrome); S.rbox(-.85, .84, 0, .8, .05, .7, .01, I.steel, { n: 1 }); S.box(-.85, .89, 0, .5, .1, .5, I.blue); for (let i = 0; i < 6; i++) S.lathe(-1.03 + i * .07, 1.02, 0, [[0, -.006], [.12, -.004], [.12, .004], [0, .006]], I.white, { axis: 'x', seg: 14, fine: true }); S.wall(-.4, 0, 1.8, .8, 0, 1.5) })
  // (the walk-in cold room, its door ajar)
  S.box(-1.2, y, -D + 1.6, 2.2, 2.6, 2.4, I.white, { solid: true }); S.rbox(-1.2, y + .06, -D + 2.84, 1.05, 2.2, .1, .02, I.steel, { n: 1 }); S.bar(-.82, y + .9, -D + 2.95, -.82, y + 1.4, -D + 2.95, .05, I.black); S.screen('text', -.3, y + 1.6, -D + 2.81, .26, .16, 0); S.sign('KYLRUM +2°', -1.2, y + 2.45, -D + 2.85, 1.2, .22, 0, DOOR); S.person(-5.2, y, -3, 0, 'work'); S.spot('kitchen', -5, y, 2.4, 'Smaka', 1.6); S.spot('coldroom', -1.2, y, -D + 3.9, 'Kika in', 1.1)
  S.lathe(-3.6, y + .93, 3.4, [[.16, 0], [.17, .02], [.17, .26], [.18, .27], [.16, .27], [.15, .2], [0, .2]], I.steel, { seg: 18 }); S.lathe(-3.6, y + 1.135, 3.4, [[.155, 0], [0, .004]], I.orange, { seg: 16 }); S.pipe([[-3.5, y + 1.1, 3.4], [-3.38, y + 1.38, 3.45]], .012, I.birch)
  for (const [x, z, q] of [[W - 1, -6.6, 0], [W - 1, D - 1, 1], [4.4, D - .9, 0], [W - 1, 4, 3], [4.7, 3.2, 1]]) pot(S, x, y, z, q)
  // the way in from the stairs, behind the kitchen
  board(S, 'cork', -9.6, y + 1.75, D - .41, Math.PI, 2.4, 1.2, I.birch); board(S, 'schedule', -6.4, y + 1.75, D - .41, Math.PI, 2, 1.2, I.dark); lockers(S, -2.4, y, D - .62, 2, 8, I.sage, I.white); coats(S, .8, y, D - .46, 2, 2.2, rnd); extinguisher(S, -14.4, y, D - .52, -.32)

  // ----- the gallery over it: more tables, a piano nobody plays, billiards, the way on -----
  const g = at0(1); storey(S, h, 'canteen', 1, stairs); k = 0
  for (const [x, z] of [[-9, -8], [-5, -8], [-1, -8], [-9, -3.6], [-5, -3.6], [-1, -3.6], [-9, 1], [-5, 1], [-1, 1], [-9, 6], [-5, 6], [-1, 6], [12.6, -8], [12.6, -3.6], [8, 1], [12, 1]]) { round(S, x, g, z, 4, .55, 'shell', SHELLS[k++ % 4]); hang(S, x, g + 2.35, z, { p: [I.clay, I.forest, I.brass][k % 3], r: .3, drop: 1.8, pool: g + .76 }); if (k % 2) flowers(S, x, g + .75, z, k); else S.lathe(x, g + .75, z, [[.04, 0], [.045, .07], [.04, .07], [.036, .01], [0, .01]], I.glim, { seg: 10 }) }
  billiards(S, 7.9, g, -6, story); rug(S, 10.2, g, 8, 6.4, 4.2, I.clay, I.sand); sofa(S, 8.4, g, 9.8, 2, 2.8, CLOTH[1], CLOTH[4]); sofa(S, 12, g, 9.8, 2, 2.8, CLOTH[1], CLOTH[3]); lowTable(S, 10.2, g, 8, .55, I.walnut); armchair(S, 8.3, g, 6.7, .5, CLOTH[4]); armchair(S, 12.1, g, 6.7, -.5, CLOTH[4]); floorLamp(S, 6.6, g, 9.9)
  piano(S, 14.6, g, 4.2); S.spot('piano', 13.4, g, 5.4, 'Spela en ton', 1.2); for (let q = 0; q < 3; q++) shelf(S, -7.4 + q * 2.3, g, D - .65, 2, 2.2, 2, rnd, false, I.walnut)
  board(S, 'poster1', -W + .45, g + 1.8, 3, Math.PI / 2, 1.3, 1.8, I.walnut); board(S, 'poster0', -W + .45, g + 1.8, 5, Math.PI / 2, 1.3, 1.8, I.walnut); board(S, 'poster2', -W + .45, g + 1.8, 7, Math.PI / 2, 1.3, 1.8, I.walnut); for (let q = 0; q < 3; q++) board(S, 'art' + (q + 1), -9 + q * 4, g + 2.05, -D + .42, 0, 2, 1.2, I.birch); S.sign('← HUVUDKONTOR      AULA →', HX - h.x - 1.6, g + 2.6, 0, 3.4, .32, Math.PI / 2, { ...SIGN, double: true }); rods(S, HX - h.x - 1.6, g + 2.76, 0, Math.PI / 2, 3.4, g + H - .42)
  for (const [x, z] of [[1.4, -5.8], [1.4, 3.4], [5.9, -2.4], [5.9, 4.2]]) pillar(S, x, g, z, H - .42, I.naste); pantry(S, -13.7, g, D - .68, 2, 3, { p: I.naste, top: I.birch, back: I.tiles })
  for (const [x, z, q] of [[W - 1, -D + 1, 1], [1.4, D - 1, 0], [5.6, -D + 1, 3], [-11.6, D - 1, 2], [W - 1, D - 1, 0], [6, 6.4, 3]]) pot(S, x, g, z, q)
}
const GLOWJUICE = [{ ...I.orange, gloss: 230, glow: 40 }, { ...I.red, gloss: 230, glow: 30 }]
const CLOTHGREEN = { ...I.green, tex: 90, gloss: 10 }
function billiards(S, x, y, z, story = false) {
  S.rbox(x, y + .5, z, 1.5, .28, 2.7, .04, I.walnut, { n: 1 }); S.box(x, y + .782, z, 1.22, .01, 2.42, CLOTHGREEN)
  // (baulk line and D-semicircle on the baize)
  S.box(x, y + .793, z + .68, 1.2, .002, .008, I.white, near)
  for (const e of [-1, 1]) {
    S.rbox(x + e * .68, y + .77, z, .14, .06, 2.7, .02, I.walnut, { n: 1 }); S.rbox(x, y + .77, z + e * 1.28, 1.5, .06, .14, .02, I.walnut, { n: 1 })
    // (the cushions, in the same cloth, with a gap at each pocket)
    for (const q of [-1, 1]) S.rbox(x + e * .627, y + .788, z + q * .595, .042, .046, 1.03, .008, CLOTHGREEN, { n: 1 })
    S.rbox(x, y + .788, z + e * 1.227, 1.05, .046, .042, .008, CLOTHGREEN, { n: 1 })
    // (mother-of-pearl sight diamonds along the walnut rails)
    for (const u of [-.88, -.44, .44, .88]) S.box(x + e * .685, y + .831, z + u, .016, .003, .016, I.paper, near)
    for (const u of [-.32, 0, .32]) S.box(x + u, y + .831, z + e * 1.285, .016, .003, .016, I.paper, near)
    for (const q of [-1, 1]) {
      S.lathe(x + e * .58, y + .02, z + q * 1.12, [[.05, 0], [.07, .1], [.05, .2], [.08, .48]], I.walnut, { seg: 12 })
      S.lathe(x + e * .58, y, z + q * 1.12, [[.056, 0], [.056, .035]], I.brass, { seg: 10, fine: true })
    }
    // (six pockets with brass corner/side trim plates and hanging black drop-nets)
    for (const q of [-1, 0, 1]) {
      const px = x + e * .6, pz = z + q * 1.19
      S.lathe(px, y + .787, pz, [[.055, .046], [0, .046]], I.black, { seg: 12 })
      S.ring(px, y + .835, pz, .064, .016, I.brass, { seg: 14, fine: true })
      S.lathe(px, y + .62, pz, [[.042, 0], [.052, .12], [.058, .17]], I.black, { seg: 10, fine: true })
    }
  }
  // (blue chalk cubes resting on the rails and wooden triangle rack hanging on the side)
  S.rbox(x + .69, y + .83, z + .22, .026, .024, .026, .004, I.blue, { n: 1, fine: true })
  S.rbox(x - .69, y + .83, z - .55, .026, .024, .026, .004, I.blue, { n: 1, turn: .4, fine: true })
  for (const [a, b] of [[[0, 0], [-.14, -.24]], [[0, 0], [.14, -.24]], [[-.14, -.24], [.14, -.24]]]) S.bar(x + .76, y + .74 + a[1], z - .4 + a[0], x + .76, y + .74 + b[1], z - .4 + b[0], .014, I.birch, near)
  if (!story) { const ball = (u, v, p) => S.lathe(x + u, y + .82, z + v, [[0, -.028], [.02, -.02], [.028, 0], [.02, .02], [0, .028]], p, { seg: 9 }), P = [I.yellow, I.blue, I.red, I.navy, I.orange, I.forest, I.clay, I.black]; let k = 0; for (let j = 0; j < 4; j++) for (let i = 0; i <= j; i++) ball((i - j / 2) * .058, -.55 - j * .05, P[k++ % 8]); ball(.1, .7, I.white); S.bar(x - .1, y + .84, z + .85, x - .3, y + .88, z + 2.1, .018, I.birch) } S.soft(x, y, z, 2, 3.1, { k: .55, r: .4 }); S.wall(x, z, 1.5, 2.7, y, y + .8)
  S.rbox(x, y + 1.9, z, .5, .16, 1.8, .04, I.naste, { n: 1 }); S.box(x, y + 1.89, z, .4, .012, 1.7, I.lamp); for (const e of [-.7, .7]) S.bar(x, y + 2.05, z + e, x, y + 4.18, z + e, .012, I.brass); S.soft(x, y + .796, z, 1.2, 2.3, { light: .5, k: 0, r: .4 })
}
function piano(S, x, y, z) {
  S.rbox(x, y + .55, z, 1.45, .32, 1.5, .1, I.black, { n: 2 }); S.rbox(x + .45, y + .55, z - .25, .9, .32, 1, .12, I.black, { n: 2 })
  for (const [a, b] of [[-.5, .55], [-.5, -.55], [.6, -.2]]) {
    S.lathe(x + a, y + .04, z + b, [[.035, 0], [.05, .1], [.07, .51]], I.black, { seg: 10 })
    S.lathe(x + a, y, z + b, [[.03, 0], [.032, .045]], I.brass, { seg: 8, fine: true })
  }
  // (pedal lyre with twin pillars, diagonal stay, box and 3 brass pedals)
  S.rbox(x - .38, y + .08, z, .1, .09, .3, .015, I.black, { n: 1, fine: true })
  for (const e of [-.09, .09]) S.bar(x - .38, y + .15, z + e, x - .38, y + .56, z + e, .022, I.black, near)
  S.bar(x - .35, y + .15, z, x - .08, y + .56, z, .016, I.brass, near)
  for (const e of [-.09, 0, .09]) S.bar(x - .38, y + .11, z + e, x - .53, y + .095, z + e, .022, I.brass, { h: .01, fine: true })
  // (angled grand lid, brass prop stick, interior cast-brass harp struts & strings)
  S.bar(x + .1, y + .87, z + .62, x + .1, y + 1.62, z - .1, 1.4, I.black, { h: .02 })
  S.bar(x - .15, y + .87, z + .45, x - .15, y + 1.38, z + .12, .016, I.brass, near)
  S.box(x, y + .873, z, 1.2, .004, 1.1, I.brass)
  for (let k = 0; k < 10; k++) S.bar(x - .48, y + .882, z - .48 + k * .1, x + .54, y + .882, z - .32 + k * .055, .004, I.chrome, near)
  for (const u of [-.35, 0, .35]) S.bar(x - .5, y + .89, z + u, x + .52, y + .89, z + u * .5, .022, I.brass, { h: .018, fine: true })
  // (keybed, keys, fallboard lip, music desk with sheet music, and padded leather bench)
  S.box(x - .82, y + .68, z, .22, .05, 1.36, I.black); S.box(x - .84, y + .73, z, .16, .015, 1.24, I.paper)
  S.rbox(x - .7, y + .75, z, .04, .11, 1.32, .01, I.black, { n: 1, fine: true })
  for (let k = 0; k < 25; k++) if (![2, 6].includes(k % 7)) S.box(x - .8, y + .742, z - .6 + k * .049, .09, .014, .022, I.black, near)
  S.rbox(x - 1.35, y + .42, z, .36, .1, .8, .035, I.leather, { n: 1 }); for (const e of [-1, 1]) for (const q of [-1, 1]) S.bar(x - 1.35 + e * .13, y, z + q * .33, x - 1.35 + e * .13, y + .43, z + q * .33, .04, I.black)
  S.rbox(x - .55, y + .88, z, .04, .3, .5, .01, I.black, { n: 1, lean: -.2 }); S.box(x - .59, y + .93, z, .006, .24, .36, I.paper); S.bar(x - .62, y + .91, z - .24, x - .62, y + .91, z + .24, .014, I.brass, near)
  S.soft(x, y, z, 2.2, 2, { k: .5, r: .45 }); S.wall(x, z, 1.5, 1.5, y, y + .92)
}

// ---------- the lecture hall ----------
const RED = paint(0x8a2f2a, .06, { room: 1, tex: 'fabric' }), SLAT = I.slats, NIGHT = paint(0x343a42, .04, { room: 1, tex: 'carpet' })
const SEAT = once(S => {
  S.rbox(0, .37, .02, .5, .1, .44, .04, RED, { n: 1, puff: .012 }); S.rbox(0, .47, -.24, .06, .56, .5, .025, RED, { n: 1, puff: .01, turn: Math.PI / 2, lean: -.12 }); S.rbox(0, .46, -.29, .015, .5, .46, .006, I.birch, { n: 1, turn: Math.PI / 2, lean: -.12 })
  S.rbox(.31, 0, -.06, .05, .58, .3, .01, I.dark, { n: 1 }); S.rbox(.31, .58, -.04, .07, .035, .36, .012, I.birch, { n: 1 }); S.box(0, .53, -.312, .06, .04, .004, I.brass, near)
})
export function lecture(S, h, rnd) {
  const { w, d } = h, W = w / 2, D = d / 2, y0 = at0(0), g = at0(1)
  shell(S, { w, d, floors: 2, wall: paint(0x5e6b70, .3), doors: [{ side: 'e', at: -10, w: 3.4 }, { side: 'n', at: HX - h.x, k: 1, w: 2.7, h: 2.9 }], blind: ['w', 's', 'e1'], voids: { 1: [[-W + .3, -7, W - .3, D - .3, true]] }, floor: [I.stone, NIGHT], inner: [I.night, I.night] })
  S.sign('AULA', W + .1, 6.6, -2, 5, 1.8, Math.PI / 2, { bg: null, fg: '#ffffff', glow: 1.2 }); S.chunk('aula0', { near: 60 })
  // ten rows down from the gallery to the floor, an aisle down the middle and one along either side
  const n = 10, rise = (g - y0) / (n + 1), run = 1.2
  for (let i = 0; i < n; i++) {
    const y = g - rise * (i + 1), z = -7 + run * (i + .5)
    S.box(0, y0, z, 24, y - y0, run, NIGHT); S.floor(-12, z - run / 2, 12, z + run / 2, y, { draw: false, thick: .05 }); S.wall(0, z, 24, run, y0, y)
    for (const e of [-1, 1]) {
      for (let k = 0; k < 14; k++) S.stamp(SEAT(), e * (1.25 + k * .66), y, z - .02, 0); S.rbox(e * .99, y, z - .1, .05, .66, .46, .015, SLAT, { n: 1 }); S.box(e * 5.54, y + .02, z - .1, 9.2, .28, .07, I.dark); S.wall(e * 5.54, z - .14, 9.3, .5, y, y + .47); S.soft(e * 5.54, y, z, 9.4, .8, { k: .5, r: .2 })
      S.box(e * .75, y + .1, z - run / 2 + .02, .16, .04, .02, I.glim); S.box(e * 11, y + .1, z - run / 2 + .02, .16, .04, .02, I.glim); S.soft(e * .75, y, z - .4, .8, .4, { light: .4, k: 0, r: .18 }); S.box(e * .9, y + .52, z + .14, .012, .06, .06, LED[2], near)
      // (steps with an edge one can see; a lower one between the rows)
      S.box(0, y - .012, z - run / 2 + .02, 2, .014, .05, I.brass); S.box(e * 11.4, y - .012, z - run / 2 + .02, 1.1, .014, .05, I.brass)
    }
  }
  for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const y = g - rise * (i + 1), z = -7 + run * i; S.rail(e * 11.95, z, e * 11.95, z + run, y) }
  // the stage: a screen as wide as a tanker between curtains, the lectern, a table for the panel, loudspeakers and light
  S.box(0, y0, 10.2, 22, .41, 5.6, SLAT); S.box(0, y0 + .4, 10.2, 22.1, .022, 5.7, I.oak); S.box(0, y0 + .3, 7.38, 22, .03, .02, I.glim); S.floor(-11, 7.4, 11, 13, y0 + .42, { draw: false, thick: .1 }); board(S, 'slides2', 0, y0 + 4.6, D - .5, Math.PI, 11, 5.4, I.black)
  for (const e of [-1, 1]) for (let k = 0; k < 13; k++) S.lathe(e * (6.2 + k * .34), y0 + .42, D - .62 - (k % 2) * .1, [[.2, 0], [.17, .3], [.15, 4], [.17, 7.6]], RED, { seg: 8 }); S.box(0, y0 + 7.7, D - .7, 22, .9, .5, RED);
  S.rbox(-6.6, y0 + .42, 9, .8, 1.06, .56, .03, SLAT, { n: 1, solid: true }); S.rbox(-6.6, y0 + 1.48, 9.03, .95, .05, .72, .015, I.walnut, { n: 1 }); S.box(-6.62, y0 + 1.532, 9.1, .24, .006, .32, I.paper); for (const e of [-.25, .25]) { S.pipe([[-6.6 + e, y0 + 1.53, 8.82], [-6.6 + e, y0 + 1.8, 8.8], [-6.6 + e * .7, y0 + 1.92, 8.98]], .008, I.black); S.lathe(-6.6 + e * .7, y0 + 1.9, 8.99, [[0, 0], [.022, .015], [.02, .06], [0, .07]], I.dark, { seg: 8 }) } glass(S, -6.25, y0 + 1.53, 9.1); lampOn(S, -6.95, y0 + 1.53, 8.95, .35); S.rbox(-6.6, y0 + .8, 8.715, .62, .36, .02, .008, I.naste, { n: 1 }); S.sign('NÄSTE', -6.6, y0 + .98, 8.695, .54, .2, Math.PI, { bg: null, fg: '#ffffff', glow: 1, room: 1 }); S.soft(-6.6, y0 + .423, 9, 1.3, 1.1, { k: .5, r: .25 })
  S.rbox(5, y0 + 1.1, 10, 4.6, .05, .9, .02, I.walnut, { n: 1 }); S.box(5, y0 + .5, 9.62, 4.4, .6, .03, RED); for (const e of [-2, 0, 2]) S.rbox(5 + e, y0 + .42, 10, .08, .68, .7, .015, I.dark, { n: 1 }); S.wall(5, 10, 4.6, .9, y0 + .42, y0 + 1.2); S.soft(5, y0 + .423, 10, 5, 1.3, { k: .5, r: .3 })
  for (let k = 0; k < 4; k++) { const x = 3.4 + k * 1.05; chair(S, x, y0 + .42, 10.75, Math.PI, 'bow'); S.lathe(x, y0 + 1.15, 9.85, [[.05, 0], [.05, .015], [.008, .02]], I.black, { seg: 10 }); S.bar(x, y0 + 1.17, 9.85, x, y0 + 1.45, 10, .012, I.black); S.lathe(x, y0 + 1.44, 10, [[0, 0], [.018, .015], [0, .06]], I.dark, { seg: 7 }); glass(S, x + .2, y0 + 1.15, 9.9); S.bar(x - .12, y0 + 1.15, 9.68, x + .12, y0 + 1.15, 9.68, .1, I.paper, { h: .1 }) } flowers(S, 6.95, y0 + 1.15, 9.9, 0); pot(S, -9.8, y0 + .42, 8.4, 1, 1.2); pot(S, 9.8, y0 + .42, 8.4, 1, 1.2); pot(S, -4.8, y0 + .42, 8.3, 3); for (const e of [-1.2, 1.2]) { S.rbox(e, y0 + .42, 7.9, .5, .28, .34, .03, I.black, { n: 1 }); S.box(e, y0 + .5, 8.075, .4, .14, .01, I.dark) }
  const top = at0(2)
  for (const e of [-1, 1]) {
    for (let k = 0; k < 4; k++) { S.rbox(e * 10.4, y0 + 4.2 + k * .72, 6.4 - k * .06, .8, .68, .55, .04, I.black, { n: 1, turn: Math.PI + e * .25 }); S.lathe(e * 10.4 - e * .02, y0 + 4.54 + k * .72, 6.1 - k * .06, [[.25, 0], [.18, .07], [.07, .09], [0, .05]], I.grey, { axis: 'z', seg: 16 }) } S.bar(e * 10.4, y0 + 7, 6.3, e * 10.4, top - .4, 6.3, .02, I.chrome)
    S.bar(-11, top - 1, 5 + e * 1.4, 11, top - 1, 5 + e * 1.4, .06, I.dark); S.bar(-11, top - .76, 5 + e * 1.4, 11, top - .76, 5 + e * 1.4, .04, I.dark); for (let k = 0; k < 22; k++) S.bar(-11 + k, top - 1, 5 + e * 1.4, -10.5 + k, top - .76, 5 + e * 1.4, .02, I.dark, near); for (let k = 0; k < 7; k++) { const x = -9 + k * 3; S.lathe(x, top - 1.42, 5 + e * 1.4, [[.17, 0], [.18, .06], [.13, .28], [.06, .34], [0, .34]], I.black, { seg: 14 }); S.lathe(x, top - 1.41, 5 + e * 1.4, [[.155, 0], [0, -.012]], [I.lamp, I.glim][k % 2], { seg: 12 }); S.soft(x * .9, y0 + .425, 9.4 + e, 2.6, 2.6, { light: .3, k: 0, r: 1.25 }) }
  }
  // slats of wood up the walls with light behind them, and sails under the ceiling
  for (const e of [-1, 1]) { for (let k = 0; k < 7; k++) { const z = -5.6 + k * 2.72; S.rbox(e * (W - .46), y0 + .5, z, .14, 7.4 + Math.sin(k * 1.9) * .5, 2.2, .03, SLAT, { n: 1 }); for (const q of [-1.13, 1.13]) S.box(e * (W - .37), y0 + .6, z + q, .03, 7, .03, I.glim) } } for (let k = 0; k < 4; k++) { S.rbox(0, top - .96 + (k % 2) * .16, -4.6 + k * 2.9, 20, .07, 2.1, .03, I.birch, { n: 1 }); for (const q of [-7, 0, 7]) S.lathe(q, top - .97 + (k % 2) * .16, -4.6 + k * 2.9, [[.12, 0], [0, -.004]], I.lamp, { seg: 14 }) } S.rbox(0, top - 1.3, -5.6, .5, .26, .6, .04, I.white, { n: 1 }); S.lathe(0, top - 1.17, -5.28, [[.07, 0], [.07, .05], [0, .05]], LED[3], { axis: 'z', seg: 12 })
  // up from the hall along the west wall to the gallery, whose railing is open there and at the aisles
  straight(S, -15, -7 + 2 * RUN + FLIGHT.landing, y0, g, 2); guard(S, -W + .4, -7.05, -16, -7.05, g); guard(S, -14, -7.05, -12, -7.05, g); S.rail(12, -7.05, W - .4, -7.05, g); S.box(0, y0, -7.06, 24, g - y0 - .4, .12, SLAT); S.wall(0, -7.06, 24, .12, y0, g - .5)
  // the foyer under the gallery: a bar, sofas on a rug, coats, those who have spoken here
  for (let k = 0; k < 4; k++) board(S, 'poster' + k, -8 + k * 5, y0 + 1.95, -7.2, Math.PI, 1.3, 1.8, I.brass); rug(S, -4.6, y0, -11.2, 9, 3.6, I.clay, I.sand); sofa(S, -7, y0, -12.4, 0, 3, RED, CLOTH[4]); sofa(S, -2.2, y0, -12.4, 0, 3, RED, CLOTH[4]); lowTable(S, -4.6, y0, -11.4, .5, I.walnut); armchair(S, -5.6, y0, -10.2, 2.6, CLOTH[2]); armchair(S, -3.6, y0, -10.2, -2.6, CLOTH[2]); floorLamp(S, -9.2, y0, -12.4); floorLamp(S, 0, y0, -12.5)
  S.rbox(8, y0, -11.9, 5, 1.04, .6, .04, SLAT, { n: 1 }); S.box(8, y0 + .06, -11.59, 4.9, .03, .012, I.glim); S.rbox(8, y0 + 1.04, -11.85, 5.2, .05, .78, .02, I.white, { n: 1 }); S.wall(8, -11.9, 5.1, .7, y0, y0 + 1.1); S.soft(8, y0, -11.7, 5.5, 1.3, { k: .5, r: .3 }); shelf(S, 6.9, y0, -12.98, 0, 2.2, 2.2, rnd, true, I.walnut); shelf(S, 9.2, y0, -12.98, 0, 2.2, 2.2, rnd, true, I.walnut); coffee(S, 9.9, y0 + 1.09, -11.95, 0); S.spot('aulacoffee', 8, y0, -10.9, 'Ta en bulle', 1.5); for (const x of [6.5, 8, 9.5]) hang(S, x, y0 + 2.2, -11.8, { p: I.brass, r: .2, drop: 1.9, pool: y0 + 1.1 })
  for (const [x, m] of [[6.4, 0], [7.3, 1], [8.2, 0]]) { S.lathe(x, y0 + 1.09, -11.8, [[.08, 0], [.03, .02], [.03, .1], [.2, .12], [.2, .13], [0, .13]], I.white, { seg: 20 }); for (let k = 0; k < 9; k++) { const a = k * 2.4, r = k ? .05 + k * .012 : 0; if (m) S.lathe(x + Math.cos(a) * r, y0 + 1.22, -11.8 + Math.sin(a) * r, [[.035, 0], [.045, .03], [0, .05]], [I.clay, I.white, I.red][k % 3], { seg: 9, fine: true }); else S.lathe(x + Math.cos(a) * r, y0 + 1.22, -11.8 + Math.sin(a) * r, [[.045, 0], [.055, .02], [.03, .045], [0, .045]], I.birch, { seg: 10, fine: true }) } } for (let k = 0; k < 12; k++) S.lathe(10.2 + (k % 4) * .1 - .9, y0 + 1.09, -11.7 + (k >> 2) * .1, [[.03, 0], [.036, .07], [.03, .07], [0, .01]], I.white, { seg: 9, fine: true })
  coats(S, 14.4, y0, -13 + .02, 0, 4, rnd); S.rbox(14.4, y0 + .4, -12.6, 3.8, .05, .36, .015, I.birch, { n: 1 }); for (const e of [-1.5, 1.5]) S.rbox(14.4 + e, y0, -12.6, .06, .4, .3, .01, I.dark, { n: 1 }); for (const x of [-11, 4]) pillar(S, x, y0, -8.6, H - .4, I.birch, .2); bins(S, 3, y0, -12.9, 0); extinguisher(S, 5, y0, -12.98, .32); clock(S, 2, y0 + 3, -7.2, Math.PI)
  rug(S, -8, g, -11.6, 5, 3, I.clay, I.sand); sofa(S, -8, g, -12.4, 0, 3, RED, CLOTH[4]); lowTable(S, -8, g, -10.9, .5, I.walnut); rug(S, 9, g, -11.6, 5, 3, I.clay, I.sand); sofa(S, 9, g, -12.4, 0, 3, RED, CLOTH[4]); lowTable(S, 9, g, -10.9, .5, I.walnut); S.sign('AULA', HX - h.x, g + 3.6, -D + .5, 2.4, .5, 0, SIGN); for (let k = 0; k < 3; k++) board(S, 'art' + k, -14 + k * 2.6, g + 2.2, -D + .4, 0, 1.6, 1, I.brass); exit(S, -16.3, g + 2.9, -7.2, 0, true); rods(S, -16.3, g + 3.04, -7.225, 0, .6, g + H - .42); S.at(-1, g, -8.2, 0, () => { for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + .5; S.bar(0, 1.35, 0, Math.cos(a) * .45, 0, Math.sin(a) * .45, .03, I.black) } S.rbox(0, 1.35, .05, .22, .24, .5, .03, I.dark, { n: 1 }); S.lathe(0, 1.47, .3, [[.07, 0], [.08, .2], [0, .19]], I.black, { axis: 'z', seg: 12 }); S.lathe(-.13, 1.55, -.05, [[0, 0], [.012, .01], [0, .012]], LED[0], { seg: 6 }); S.post(0, 0, .3, 0, 1.6) })
  S.spot('lecture', -6.6, y0 + .42, 10.2, 'Tala', 1.2); S.spot('seat2', -1.6, g - rise * 5, -7 + run * 4.5 + .35, 'Sätt dig', 1.1, { sit: [-.6, 1.18, -.35], yaw: Math.PI, pitch: -.05, seat: 'Rad fem' })
  for (const [x, y, z, k] of [[-16.6, y0, -12.4, 0], [16.6, y0, -7.8, 1], [-11.4, y0, -12.6, 3], [16.6, g, -12.4, 0], [-3.6, g, -12.5, 1], [5.4, g, -12.5, 3]]) pot(S, x, y, z, k)
}

// ---------------- the research building ----------------
const TUBE = { ...paint(0x3fd06a, .8, { room: 1, glow: .55 }) }, AMBER = paint(0xd98a1c, .9, { room: 1, glow: .4 })
// bottles of gas, chained to the wall
const gas = (S, x, y, z, n) => { for (let k = 0; k < n; k++) { S.lathe(x + k * .27, y, z, [[.11, 0], [.115, .03], [.115, 1.2], [.09, 1.32], [.035, 1.37], [.035, 1.45], [.05, 1.46], [.05, 1.54], [0, 1.55]], [I.white, I.red, I.blue, I.green][k % 4], { seg: 16 }); S.lathe(x + k * .27, y + .7, z, [[.117, 0], [.117, .2]], I.paper, { seg: 16 }) } S.bar(x - .15, y + .95, z + .12, x + n * .27 - .12, y + .95, z + .12, .015, I.chrome); S.soft(x + (n - 1) * .135, y, z, n * .27 + .2, .6, { k: .5, r: .2 }); S.wall(x + (n - 1) * .135, z, n * .27, .26, y, y + 1.5) }
export function research(S, h, rnd) {
  const { w, d } = h, W = w / 2, D = d / 2, y = at0(0), g = at0(1)
  shell(S, { w, d, floors: 2, wall: paint(0xe8e9e4, .4), band: C.blue, doors: [{ side: 'e', at: 1, w: 3 }], stairs: { x: -W + .5, z: -8 }, voids: { 1: [[6, -D + .3, W - .3, .6]] }, floor: [I.floor, I.plank], inner: [I.wall, I.sage] })
  S.sign('FORSKNING & UTVECKLING', W + .08, 3.6, 1, 6, .6, Math.PI / 2, { bg: '#1f4b7a', fg: '#ffffff', glow: .7 }); S.chunk('lab0', NEAR)
  // two laboratories on either side of a corridor, all in glass
  part(S, -12.2, -1, 5.6, -1, y, { glass: true, doors: [4, 14] }); part(S, -12.2, 3, W - .4, 3, y, { glass: true, doors: [4, 14, 22] }); part(S, -12.2, -D + .4, -12.2, -1, y); part(S, 5.6, -D + .4, 5.6, -1, y, { glass: true }); part(S, 5, 3, 5, D - .4, y, { doors: [2] }); part(S, -12.2, 3, -12.2, D - .4, y)
  S.box(-3.3, y + .001, -6.1, 17.6, .012, 10, I.tiles); S.box(-3.6, y + .001, 7.1, 17, .012, 8, I.tiles); S.box(2, y + .002, 1, 28, .012, .12, I.blue); S.box(2, y + .002, 1.3, 28, .012, .05, I.yellow)
  for (const x of [-8.4, -3.4, 1.8]) { bench(S, x, y, -5.4, 1, 5.6, rnd); for (const e of [-1, 1]) for (const z of [-7, -4]) chair(S, x + e * 1.05, y, z, -e * Math.PI / 2, 'stool', CLOTH[0]) } for (let k = 0; k < 5; k++) hood(S, -10.8 + k * 3.1, y, -D + .95, 0); for (const z of [5.6, 8.4]) { bench(S, -4.4, y, z, 0, 9, rnd); for (const x of [-7, -4, -1.6]) chair(S, x, y, z + 1.1, Math.PI, 'stool', CLOTH[1]) } for (let k = 0; k < 4; k++) shelf(S, -9.6 + k * 3.4, y, D - .65, 2, 2.6, 2.3, rnd, k % 2 === 0)
  S.sign('OKTANLABORATORIET', -8.2, y + 2.95, -.92, 3, .3, 0, DOOR); S.sign('SMÖRJMEDEL', -8.2, y + 2.95, 2.92, 2.2, .3, Math.PI, DOOR); S.sign('ALGER', 13, y + 2.95, 2.92, 1.4, .3, Math.PI, DOOR); board(S, 'periodic', 3.2, y + 1.9, D - .42, Math.PI, 2.6, 1.7, I.white)
  // (gas in bottles, coats and goggles by the door, a fridge nobody keeps lunch in)
  gas(S, 4.2, y, -10.95, 4); fridge(S, -11.6, y, -3, 1, 1.2); S.sign('EJ MATLÅDOR', -11.17, y + 1.7, -3, .8, .16, Math.PI / 2, { bg: '#e2b526', fg: '#16221d', room: 1 }); coats(S, -11.9, y, 5.4, 1, 2.2, rnd); cabinet(S, -11.8, y, 8, 1, { w: 1.2, h: 1.4, n: 4, p: I.yellow }); S.sign('BRANDFARLIGT', -11.55, y + 1.05, 8, .8, .16, Math.PI / 2, { bg: '#b8291f', fg: '#ffffff', room: 1 }); board(S, 'plan2', -12.1, y + 1.9, 10, Math.PI / 2, 1.4, 1, I.white)
  S.person(-6, y, -4.4, Math.PI / 2, 'work'); S.person(-2, y, 7, 0, 'work'); S.spot('flask', -6.6, y, -2.2, 'Lukta', 1.4); S.rbox(4.1, y, 9.4, 1, .06, 1, .02, I.yellow, { n: 1 }); S.pipe([[4.75, y, 9.4], [4.75, y + 2.2, 9.4], [4.2, y + 2.2, 9.4]], .03, I.green); S.lathe(4.1, y + 2.08, 9.4, [[.15, 0], [.14, .02], [.03, .1]], I.green, { seg: 16 }); S.lathe(4.7, y + .95, 8.8, [[.05, 0], [.17, .06], [.16, .06], [0, .02]], I.green, { seg: 16 }); S.bar(4.8, y, 8.8, 4.8, y + .98, 8.8, .04, I.green); S.bar(4.45, y + 2.1, 9.65, 4.45, y + 1.6, 9.65, .012, I.chrome); S.sign('NÖDDUSCH', 4.93, y + 2.6, 9.4, .9, .22, -Math.PI / 2, SIGN)
  // the way in: lockers, a bench, what is being looked for
  lockers(S, 9.6, y, .1, 2, 8, I.white, I.sage); board(S, 'cork', -12.3, y + 1.7, 5.2, -Math.PI / 2, 2, 1.1, I.birch); board(S, 'spec', 5.5, y + 1.9, -1.7, -Math.PI / 2, .9, .6); extinguisher(S, -14, y, D - .52, -.32); bins(S, -14.8, y, 5, 1); lockers(S, -14.6, y, 8, 1, 8, I.sage, I.white); clock(S, -12.3, y + 3.2, 5.2, -Math.PI / 2)
  // the pilot plant: a refinery of glass two storeys high
  S.rbox(11.3, y, -5.4, 8, .12, 7, .03, I.stone, { n: 1 }); S.box(11.3, y + .121, -5.4, 7.6, .006, 6.6, I.conc); S.wall(11.3, -5.4, 7.4, 4.6, y, y + 8); for (const x of [7.8, 11.3, 14.8]) for (const z of [-7.6, -3.2]) { S.bar(x, y, z, x, y + 8, z, .1, I.yellow); S.rbox(x, y + .12, z, .3, .03, .3, .01, I.dark, { n: 1 }) } for (const q of [2.4, 4.8, 7.2]) { for (const z of [-7.6, -3.2]) S.bar(7.8, y + q, z, 14.8, y + q, z, .08, I.yellow); for (const x of [7.8, 11.3, 14.8]) S.bar(x, y + q, -7.6, x, y + q, -3.2, .08, I.yellow) } for (const [a, b] of [[7.8, 11.3], [11.3, 14.8]]) for (const q of [0, 2.4, 4.8]) S.bar(a, y + q + .1, -7.6, b, y + q + 2.35, -7.6, .03, I.yellow)
  for (const [x, r, p] of [[9, .3, I.white], [11.3, .22, I.steel], [13.5, .34, I.white]]) { S.lathe(x, y + .6, -5.4, [[0, 0], [r * 1.2, .03], [r * 1.7, .16], [r * 1.7, .9], [r, 1.2], [r, 6.6], [r * .7, 6.85], [0, 7]], p, { seg: 22 }); for (let k = 0; k < 9; k++) { S.lathe(x, y + 2 + k * .6, -5.4, [[r + .01, 0], [r + .06, 0], [r + .06, .05], [r + .01, .05]], k % 3 ? I.steel : AMBER, { seg: 20 }); if (k % 2) S.lathe(x, y + 2.2 + k * .6, -5.4 + r + .06, [[.06, -.03], [.06, .03], [0, .03]], I.white, { axis: 'z', seg: 12, fine: true }) } S.lathe(x, y + .75, -5.4, [[r * 1.72, .1], [r * 1.72, .5]], AMBER, { seg: 22 }); for (let k = 0; k < 3; k++) { const a = k * TAU / 3; S.bar(x + Math.cos(a) * r * 1.4, y + .1, -5.4 + Math.sin(a) * r * 1.4, x + Math.cos(a) * r * 1.3, y + .75, -5.4 + Math.sin(a) * r * 1.3, .04, I.dark) } }
  for (let k = 0; k < 9; k++) { const a = 8.4 + (k * 1.7) % 5.6, b = 8.6 + (k * 2.9) % 5.4, q = 1.6 + k * .66; S.pipe([[a, y + q, -4.6 + (k % 3) * .3], [a, y + q + .8, -4.6 + (k % 3) * .3], [b, y + q + .8, -4.6 + (k % 3) * .3], [b, y + q + 1.3, -5.2]], .035 + (k % 2) * .02, [I.chrome, AMBER, I.chrome, TUBE][k % 4], { seg: 8 }); S.valve(a, y + q + .3, -4.6 + (k % 3) * .3, .05, I.dark, 'y') } for (const [x, p] of [[8.4, TUBE], [10.2, AMBER], [12.4, I.white], [14.3, TUBE]]) { S.lathe(x, y + .2, -3.7, [[.2, 0], [.22, .04], [.22, .6], [.12, .72], [.05, .74], [.05, .84]], p, { seg: 18 }); S.pipe([[x, y + 1, -3.7], [x, y + 1.5, -3.7], [x, y + 1.5, -4.6]], .025, I.chrome) }
  S.screen('flow', 11.3, y + 1.55, -2.95, .9, .56, 0); S.rbox(11.3, y + .12, -3.05, 1.1, 1.8, .18, .02, I.panel, { n: 1 }); S.screen('switches1', 11.3, y + 1.02, -2.945, .9, .34, 0)
  // the algae: what the cars are to drink next, green in its tubes
  for (let k = 0; k < 4; k++) { const z = 5.2 + k * 1.75; for (let q = 0; q < 7; q++) { S.lathe(10.8, y + .4 + q * .3, z, [[0, -3.6], [.1, -3.6], [.1, 3.6], [0, 3.6]], TUBE, { axis: 'x', seg: 12 }); if (q < 6) for (const e of [-1, 1]) if ((q % 2 ? -1 : 1) === e) S.pipe([[10.8 + e * 3.6, y + .4 + q * .3, z], [10.8 + e * 3.76, y + .4 + q * .3, z], [10.8 + e * 3.76, y + .7 + q * .3, z], [10.8 + e * 3.6, y + .7 + q * .3, z]], .06, I.chrome, { seg: 8 }) } for (const e of [-3.5, 0, 3.5]) { S.box(10.8 + e, y, z, .06, 2.5, .3, I.steel); for (let q = 0; q < 7; q++) S.lathe(10.8 + e, y + .4 + q * .3, z, [[.13, -.03], [.13, .03]], I.chrome, { axis: 'x', seg: 12, fine: true }) } S.wall(10.8, z, 7.4, .4, y, y + 2.6); S.soft(10.8, y, z, 7.8, 1.5, { light: .3, k: 0, r: .7 }) } S.spot('algae', 15.4, y, 6, 'Vinka', 2); S.rbox(16, y, 9.6, .6, 1.5, .5, .03, I.white, { n: 1, solid: true }); S.screen('trend', 15.69, y + 1.1, 9.6, .4, .3, -Math.PI / 2)
  // ----- upstairs: the researchers' own rooms, microscopes, a library, and a view down into the pilot hall -----
  S.chunk('lab1', NEAR); let n = 50; for (const x of [-8.6, -4.4, -.2]) for (const z of [-8, -3.6]) { desk(S, x, g, z - .45, 2, n++); desk(S, x, g, z + .45, 0, n++); divider(S, x, g, z, 1.66, CLOTH[n % 3 ? 1 : 4], n); hang(S, x, g + 2.4, z, { p: I.naste, r: .3, drop: 1.75 }) }
  part(S, -12.2, 2.4, 5, 2.4, g, { glass: true, doors: [3.4, 13] }); part(S, 5, 2.4, 5, D - .4, g, { glass: true, doors: [4.6] })
  for (const z of [5, 8.6]) { table(S, -4, g, z, 11, 1.1, I.white); for (let k = 0; k < 6; k++) { const x = -8.6 + k * 1.85; microscope(S, x, g + .755, z); chair(S, x, g, z + .9, Math.PI, 'stool', CLOTH[0]); if (k % 2) monitor(S, x + .7, g + .755, z - .2, 0, 'micro', { w: .62, h: .46 }); else { S.rbox(x + .55, g + .755, z - .2, .3, .1, .2, .01, I.birch, { n: 1 }); for (let q = 0; q < 6; q++) S.box(x + .43 + q * .048, g + .8, z - .2, .006, .075, .16, I.paper, near) } flask(S, x + .4, g + .755, z + .3, k + 1); S.box(x - .35, g + .755, z + .25, .2, .012, .28, I.paper, near) } for (const x of [-8, -4, 0]) S.box(x, g + H - .62, z, 3.4, .06, .3, I.lamp) } S.sign('MIKROSKOPI', -8.2, g + 2.95, 2.32, 2, .3, Math.PI, DOOR); board(S, 'periodic', -4, g + 1.95, D - .42, Math.PI, 2.6, 1.6, I.white); board(S, 'plan1', 1, g + 1.95, D - .42, Math.PI, 2.4, 1.3, I.white); shelf(S, -8, g, D - .65, 2, 2.4, 2.2, rnd, true)
  rug(S, 9, g, 5.9, 5, 5, I.naste, I.sand); for (let k = 0; k < 4; k++) shelf(S, 6.6 + k * 2.4, g, D - .65, 2, 2.2, 2.6, rnd, false, I.walnut); sofa(S, 9, g, 7.8, 2, 2.8, CLOTH[0], CLOTH[4]); sofa(S, 9, g, 4, 0, 2.8, CLOTH[0], CLOTH[3]); lowTable(S, 9, g, 5.9, .55, I.walnut); floorLamp(S, 7, g, 8.4); conference(S, 13.6, g, 6, 3.4, 1.5); ring(S, 13.6, g + 2.6, 6, .7); board(S, 'plan1', W - .5, g + 1.8, 6, -Math.PI / 2, 3.2, 1.5, I.white); table(S, 6.6, g, 10, .8, 1.2, I.walnut); lampOn(S, 6.5, g + .755, 10.2, .5)
  pantry(S, .2, g, -D + .68, 0, 3.6, { p: I.sage, top: I.birch, back: I.tiles }); shelf(S, -8.6, g, -D + .65, 0, 2.2, 1.3, rnd, false, I.birch); shelf(S, -6.2, g, -D + .65, 0, 2.2, 1.3, rnd, false, I.birch); board(S, 'art3', -7.4, g + 2.3, -D + .42, 0, 1.8, 1.1, I.birch); board(S, 'cork', -W + .42, g + 1.7, 4, Math.PI / 2, 2, 1.1, I.birch); typing(S, 6.7, g + .76, 9.7, 0); extinguisher(S, -14, g, D - .52, -.32); doorway(S, -12.2, g, 9.6, Math.PI / 2, { p: I.birch, window: true })
  for (const [x, z, k] of [[W - 1, 10.4, 1], [4.2, 1.4, 0], [-12.4, -10.4, 1], [4.4, -10.4, 3], [5.6, 4.2, 0], [-W + 1, 8, 3]]) pot(S, x, g, z, k); pot(S, 6.6, y, 2, 1); pot(S, W - 1, y, -10.4, 0); pot(S, -W + 1.1, y, 2.2, 1)
}
