// Sköldvik refinery from the inside: the rooms of the control building (oilcontrol.js). The ground floor: the hall with its
// lockers, the panel the plant was started from, and the relay room; the first: where the night shift eats, plays and
// looks at the refinery on a table; the second: the control room, a horseshoe of mimic panels round the operators' desks.
// No DOM, no three.js.
import { BUILDINGS, TANKS, UNITS, NASTE_CSS } from '../refineryplan.js'
import { BOX, ROAD_RECTS, S as SCALE, X, Z, inside, pave, wooded } from './oilground.js'
import {
  CLOTH, I, LED, armchair, bins, board, cabinet, chair, clock, coats, coffee, cooler, copier, exit, extinguisher, floorLamp, flowers, glass, hang, lampOn, lockers, lowTable, monitor, mug, pantry, phone, pillar, pot, ring, rods, round, rug, shelf, skirt, sofa, table, typing, vending, vitrine,
} from './oilfurniture.js'

const TAU = Math.PI * 2, W = 14.4, near = { fine: true }
const SIGN = { bg: NASTE_CSS, fg: '#ffffff', glow: .6, room: 1 }, BLUE = { bg: '#1f4b7a', fg: '#ffffff', glow: .7, room: 1 }

// y(k): the storeys' floors; beside(rect): a floor's rectangle in the pieces that leave what is open in it open
export function controlRooms(S, rnd, y, beside = r => [r]) {
  const c = S.world(0, 0, 0), storey = k => S.chunk('control' + k, { near: 70, room: { x: c[0], z: c[2], w: 30, d: 30, y: y(k), stairs: [c[0] - 12, c[2] - 6.4] } })
  storey(0); hall(S, y(0), rnd, beside); storey(1); shift(S, y(1), rnd); storey(2); control(S, y(2), rnd)
}

// ---------- the ground floor ----------
function hall(S, g, rnd, beside) {
  const top = g + 4.2
  // the porter's desk by the way in, with the cameras in front of them
  S.rbox(9.5, g, 2.4, 3.8, 1.04, .7, .04, I.slats, { n: 1 }); S.box(9.5, g + .07, 2.76, 3.7, .025, .012, I.glim); S.rbox(9.5, g + 1.04, 2.45, 4, .05, .9, .02, I.white, { n: 2 }); S.rbox(9.5, g + .72, 1.9, 3.7, .035, .6, .01, I.birch, { n: 1 }); S.wall(9.5, 2.3, 3.9, 1.1, g, g + 1.1); S.soft(9.5, g, 2.3, 4.3, 1.7, { k: .5, r: .35 }); S.soft(9.5, g, 3.2, 4, .9, { light: .4, k: 0, r: .4 })
  S.at(9.5, g, 1.95, 2, () => { monitor(S, -.7, .755, -.1, .15, 'cam'); monitor(S, 0, .755, -.13, 0, 'alarm'); monitor(S, .7, .755, -.1, -.15, 'cam'); typing(S, 0, .755, .16, 0) }); chair(S, 9.5, g, .95, .2, 'task', CLOTH[1]); mug(S, 8.2, g + .755, 1.85, 1); phone(S, 10.75, g + .755, 1.85, -.4, I.black); flowers(S, 11, g + 1.09, 2.5, 2); S.lathe(8.3, g + 1.09, 2.55, [[.055, 0], [.06, .01], [.045, .045], [.012, .055], [.012, .07], [0, .072]], I.brass, { seg: 14, fine: true }); S.rbox(9.2, g + 1.09, 2.6, .34, .02, .24, .004, I.navy, { n: 1 }); for (const e of [-1, 1]) hang(S, 9.5 + e, g + 2.5, 2.4, { p: I.brass, r: .22, drop: 1.65, pool: g + 1.1 })
  rug(S, 9.4, g, 7.6, 4.6, 3.6, I.navy, I.sand); sofa(S, 12.9, g, 7.6, 3, 2.6, CLOTH[0], CLOTH[4]); armchair(S, 7.7, g, 7, 1.4, CLOTH[4]); lowTable(S, 10.9, g, 7.6, .5);
  // where a badge is held up to be let in: stainless gates, card readers, glass wings
  for (const x of [5.2, 6.5]) {
    S.rbox(x, g, 2.4, .26, .08, 1.34, .02, I.dark, { n: 1 })
    S.rbox(x, g + .07, 2.4, .24, .93, 1.3, .05, I.steel, { n: 2 })
    S.rbox(x, g + 1, 2.4, .26, .035, 1.32, .015, I.black, { n: 1 })
    // (card reader pads and directional status LEDs on both ends)
    for (const q of [-.42, .42]) {
      S.rbox(x, g + 1.036, 2.4 + q, .15, .012, .24, .005, I.dark, { n: 1, fine: true })
      S.box(x, g + 1.046, 2.4 + q, .1, .005, .16, LED[1], near)
      S.box(x, g + .78, 2.4 + Math.sign(q) * .655, .14, .18, .014, I.black, near)
      S.lathe(x, g + .87, 2.4 + Math.sign(q) * .665, [[.022, 0], [0, .005]], LED[1], { axis: 'z', seg: 8, fine: true })
    }
    S.wall(x, 2.4, .24, 1.3, g, g + 1); S.soft(x, g, 2.4, .6, 1.6, { k: .45, r: .22 })
  }
  S.lathe(5.33, g + .85, 2.4, [[.055, -.02], [.055, .04], [0, .045]], I.chrome, { axis: 'x', seg: 12, fine: true })
  S.bar(5.32, g + .85, 2.4, 6.02, g + .85, 2.2, .045, I.chrome, { cap: true })
  S.glass([5.33, g + .3, 2.4], [5.88, g + .3, 2.4], [5.88, g + .83, 2.4], [5.33, g + .83, 2.4])
  S.glass([6.37, g + .3, 2.4], [5.95, g + .3, 2.4], [5.95, g + .83, 2.4], [6.37, g + .83, 2.4])
  // the lockers, their bench, boots, helmets and what must be worn
  lockers(S, 1.8, g, -13.35, 0, 11, I.blue, I.low); S.rbox(1.8, g + .42, -11.9, 4, .05, .36, .015, I.birch, { n: 1 }); for (const e of [-1.6, 0, 1.6]) S.rbox(1.8 + e, g, -11.9, .06, .42, .3, .01, I.dark, { n: 1 }); S.wall(1.8, -11.9, 4, .36, g, g + .5); S.soft(1.8, g, -11.9, 4.2, .7, { k: .45, r: .2 }); for (let k = 0; k < 6; k++) for (const e of [-.06, .06]) { S.rbox(.2 + k * .55 + e, g, -11.92, .09, .1, .27, .035, [I.black, I.tan][k % 2], { n: 1, fine: true }); S.rbox(.2 + k * .55 + e, g + .06, -12, .09, .22, .1, .03, [I.black, I.tan][k % 2], { n: 1, fine: true }) }
  coats(S, 6.6, g, -13.98 + .1, 0, 4.4, rnd); S.sign('SKYDDSHJÄLM OBLIGATORISK\nRÖKNING FÖRBJUDEN', 6.6, g + 2.9, -13.98, 4.4, .9, 0, BLUE); cabinet(S, 10.4, g, -13.65, 0, { w: 1.4, h: 1.9, n: 5, p: I.yellow }); S.sign('NÖDUTRUSTNING', 10.4, g + 1.72, -13.38, 1.1, .16, 0, { bg: '#1a7f45', fg: '#fff', room: 1 }); for (let k = 0; k < 3; k++) S.lathe(10 + k * .4, g + 1.9, -13.65, [[.15, 0], [.145, .03], [.11, .12], [.05, .165], [0, .17]], [I.white, I.yellow, I.red][k], { seg: 14 })
  S.sign('DAGAR UTAN OLYCKA: 0', W - .42, g + 2.9, -8.6, 4.4, .7, -Math.PI / 2, { bg: '#16221d', fg: '#ffd23a', glow: .8, room: 1 }); board(S, 'sitemap1', W - .42, g + 1.6, -8.6, -Math.PI / 2, 2.6, 1.6); board(S, 'cork', W - .42, g + 1.7, 11, -Math.PI / 2, 2, 1.2, I.birch); clock(S, W - .42, g + 3.4, 1.4, -Math.PI / 2)
  // the panel it was all started from, in 1965, behind glass — with real 3D starter lever, toggle switches, brass gauges & spotlights
  S.rbox(1.6, g, -4.6, 3.6, .25, 1.6, .03, I.slats, { n: 1 }); S.rbox(1.6, g + .25, -5, 3.1, 2.1, .4, .04, I.panel, { n: 2 }); S.screen('mimic3', 1.6, g + 1.65, -4.795, 2.8, 1.2, 0); S.screen('gauges1', 1.6, g + .93, -4.79, 2.8, .22, 0); S.rbox(1.6, g + .25, -4.5, 3, .5, .6, .04, I.panel, { n: 1 }); S.screen('switches0', 1.6, g + .78, -4.5, 2.8, .5, 0, 1.3)
  // (the historic red starter lever & 3D rotary knobs / brass bezels on the 1965 desk)
  S.rbox(1.6, g + .76, -4.46, .24, .04, .22, .008, I.brass, { n: 1, fine: true })
  S.bar(1.6, g + .79, -4.46, 1.6, g + .98, -4.38, .022, I.chrome, { cap: true, fine: true })
  S.lathe(1.6, g + 1, -4.37, [[0, -.035], [.035, 0], [0, .035]], I.red, { seg: 12, fine: true })
  for (let k = 0; k < 10; k++) {
    const ux = .45 + k * .255
    if (Math.abs(ux - 1.6) < .16) continue
    S.lathe(ux, g + .76, -4.45, [[.024, 0], [.024, .016], [.014, .02], [.014, .034], [0, .034]], k % 3 ? I.black : I.brass, { seg: 8, fine: true })
    S.lathe(ux, g + .775, -4.58, [[.015, 0], [0, .012]], LED[k % 3], { seg: 6, fine: true })
  }
  for (const u of [.5, 1.6, 2.7]) S.lathe(u, g + 2.48, -4.15, [[.045, 0], [.03, .09], [0, .095]], I.black, { seg: 10, fine: true })
  S.wall(1.6, -4.6, 3.6, 1.6, g, g + 2.6); vitrine(S, 1.6, -4.6, 3.5, 1.5, g + .25, g + 2.6); S.box(1.6, g + 2.6, -4.6, 3.54, .05, 1.54, I.black); S.box(1.6, g + 2.59, -4.3, 3, .012, .1, I.lamp); S.soft(1.6, g, -4.6, 4.2, 2.3, { k: .5, r: .4 }); S.sign('KNAPPEN DÄR ALLT BÖRJADE · 1965', 1.6, g + .13, -3.795, 2.4, .15, 0, { bg: '#c29a4a', fg: '#2a2320', glow: .2, room: 1 })
  for (const [x, z] of [[5.8, -8], [5.8, 5.4], [-.4, 5.4]]) pillar(S, x, g, z, 4.2 - .05, I.sage); bins(S, 12.6, g, 13.6, 2, 3); cooler(S, 3.2, g, 13.5, 2); extinguisher(S, -2, g, -13.9); vending(S, -.4, g, 13.4, 2, 1); vending(S, .7, g, 13.4, 2, 0); for (let k = 0; k < 3; k++) board(S, 'poster' + k, -2.88, g + 1.9, -9.6 + k * 1.9, Math.PI / 2, 1.2, 1.7, I.birch); exit(S, W - .42, g + 2.95, -3, -Math.PI / 2); 
  for (let x = 0; x <= 12; x += 4.8) for (let z = -10; z <= 11; z += 4.4) { S.box(x, g + 4.225, z, 2.4, .02, .6, I.white); S.box(x, g + 4.218, z, 2.34, .01, .54, I.lamp) }
  skirt(S, W - .33, -W + .4, W - .33, -4.3, g, 1); skirt(S, W - .33, -1.7, W - .33, W - .4, g, 1); skirt(S, -2.9, -W + .4, W - .4, -W + .33, g, 1); skirt(S, -2.9, W - .33, W - .4, W - .33, g, -1)
  // the first barrel, on its plinth, with bung plugs, interior spotlights, and brass velvet-rope stanchions; and a bench round a tree
  S.rbox(2.6, g, 9.4, 1.9, .5, 1.9, .03, I.slats, { n: 1 }); S.box(2.6, g + .04, 9.4, 1.94, .025, 1.94, I.glim); S.rbox(2.6, g + .5, 9.4, 2, .05, 2, .015, I.white, { n: 1 })
  S.lathe(2.6, g + .55, 9.4, [[.29, 0], [.3, .02], [.285, .04], [.285, .28], [.3, .3], [.285, .32], [.285, .56], [.3, .58], [.285, .6], [.285, .85], [.3, .88], [.27, .87], [0, .86]], I.brass, { seg: 26 })
  S.lathe(2.74, g + 1.41, 9.4, [[.036, 0], [.036, .024], [.024, .028], [0, .028]], I.dark, { seg: 10, fine: true })
  S.lathe(2.48, g + 1.41, 9.46, [[.022, 0], [.022, .02], [0, .02]], I.dark, { seg: 8, fine: true })
  vitrine(S, 2.6, 9.4, 1.5, 1.5, g + .55, g + 1.9); S.box(2.6, g + 1.9, 9.4, 1.54, .04, 1.54, I.black); S.box(2.6, g + 1.89, 9.4, .8, .012, .8, I.lamp)
  for (const e of [-.55, .55]) for (const q of [-.55, .55]) S.lathe(2.6 + e, g + 1.81, 9.4 + q, [[.038, 0], [.025, .07], [0, .075]], I.black, { seg: 8, fine: true })
  // (four brass stanchions with draping red velvet rope around the 1965 barrel plinth)
  const sp = [[-1.18, -1.18], [1.18, -1.18], [1.18, 1.18], [-1.18, 1.18]]
  for (let k = 0; k < 4; k++) {
    const [ax, az] = sp[k], [bx, bz] = sp[(k + 1) % 4]
    S.lathe(2.6 + ax, g, 9.4 + az, [[.11, 0], [.11, .025], [.03, .05], [.022, .82], [.042, .86], [.036, .91], [0, .93]], I.brass, { seg: 12, fine: true })
    S.pipe([[2.6 + ax, g + .82, 9.4 + az], [2.6 + (ax + bx) / 2, g + .62, 9.4 + (az + bz) / 2], [2.6 + bx, g + .82, 9.4 + bz]], .018, I.red, { seg: 6, fine: true })
  }
  S.sign('DET FÖRSTA FATET · 1965', 2.6, g + .34, 10.36, 1.6, .16, 0, { bg: '#c29a4a', fg: '#2a2320', glow: .2, room: 1 }); S.wall(2.6, 9.4, 2, 2, g, g + 2); S.soft(2.6, g, 9.4, 2.7, 2.7, { k: .5, r: .4 })
  // (round bench round a tree — round fig pot nested cleanly inside the clay surround so no square box pokes through)
  S.lathe(8.2, g, 11.4, [[1.15, .1], [1.2, .14], [1.2, .42], [1.16, .46], [.62, .46]], I.birch, { seg: 30 }); S.lathe(8.2, g, 11.4, [[1.05, 0], [1.05, .12]], I.black, { seg: 24 }); S.ring(8.2, g + .11, 11.4, 1.07, .016, I.brass, { seg: 24, fine: true })
  S.lathe(8.2, g, 11.4, [[.6, .4], [.63, .7], [.56, .7], [.54, .62], [0, .62]], I.clayware, { seg: 24 }); S.lathe(8.2, g + .625, 11.4, [[.54, 0], [0, .035]], I.soil, { seg: 18 })
  pot(S, 8.2, g + .1, 11.4, 0, 1.25); S.post(8.2, 11.4, 1.15, g, g + .45); S.post(8.2, 11.4, .6, g, g + 1.1); S.soft(8.2, g, 11.4, 3, 3, { k: .5, r: .6 })
  // ----- the relay room, on a floor of its own: racks to the ceiling, cables over them, batteries, and somebody's ladder -----
  S.box(-3, g, -3, .16, 4.2, 22, I.wall); S.wall(-3, -3, .2, 22, 0, 4.6); S.box(-3, g, 11.6, .16, 4.2, 5, I.wall); S.wall(-3, 11.6, .2, 5, 0, 4.6); S.box(-3, g + 2.25, 8.55, .16, 1.95, 1.1, I.wall); for (const z of [8.02, 9.08]) S.rbox(-3, g, z, .2, 2.25, .07, .01, I.white, { n: 1 }); S.box(-3, g + 2.19, 8.55, .2, .07, 1.1, I.white); S.wall(-3, 8.55, .2, 1.1, g + 2.19, 4.6) // (a doorway at z 8 to 9.1)
  for (const [x0, z0, x1, z1] of beside([-14.1, -14, -3.1, 14])) S.box((x0 + x1) / 2, g + .001, (z0 + z1) / 2, x1 - x0, .012, z1 - z0, I.raised)
  for (let i = 0; i < 2; i++) { const x = -7.7 + i * 3; S.rbox(x, g, -8.25, .9, 2.2, 6.6, .02, I.black, { n: 1 }); S.soft(x, g, -8.25, 1.4, 7, { k: .55, r: .25 }); for (let k = 0; k < 6; k++) { const z = -11 + k * 1.1; S.wall(x, z, .9, 1.06, g, g + 2.2); for (const e of [-1, 1]) S.screen('rack' + (k + i * 3 + (e > 0 ? 1 : 0)) % 4, x + e * .455, g + 1.12, z, .98, 1.98, e * Math.PI / 2) } S.box(x, g + 2.8, -4, .5, .05, 17, I.steel); for (let k = 0; k < 6; k++) S.bar(x - .2 + k * .08, g + 2.86, -12.4, x - .2 + k * .08, g + 2.86, 4.4, .035, [I.blue, I.yellow, I.black, I.red, I.green, I.grey][k]); for (let k = 0; k < 5; k++) { S.bar(x, g + 2.85, -12 + k * 4, x, top, -12 + k * 4, .02, I.dark); S.pipe([[x, g + 2.84, -11 + k * 1.1], [x + .3, g + 2.84, -11 + k * 1.1], [x + .3, g + 2.2, -11 + k * 1.1]], .025, I.black, near) } }
  for (let k = 0; k < 4; k++) { S.rbox(-13.6, g, 1.6 + k * 1.05, .7, 1.9, 1, .03, I.white, { n: 1 }); S.screen('gauges' + k % 3, -13.24, g + 1.55, 1.6 + k * 1.05, .8, .22, Math.PI / 2); for (let q = 0; q < 8; q++) S.box(-13.24, g + .3 + q * .1, 1.6 + k * 1.05, .012, .03, .75, I.dark, near); S.lathe(-13.24, g + 1.25, 1.35 + k * 1.05, [[.035, 0], [0, .012]], LED[k % 3], { axis: 'x', seg: 8 }) } S.wall(-13.6, 3.2, .7, 4.2, g, g + 1.9); S.soft(-13.5, g, 3.2, 1.3, 4.6, { k: .5, r: .3 }); S.sign('BATTERIER · RÖR EJ', -13.23, g + 1.78, 3.2, 1.6, .16, Math.PI / 2, { bg: '#e2b526', fg: '#16221d', room: 1 })
  table(S, -8.6, g, 13.2, 3.4, .8, I.birch); for (let k = 0; k < 11; k++) { const x = -10 + k * .28; S.bar(x, g + 1.4 + k % 3 * .1, 14.02, x, g + 1.15, 14.02, .03, [I.chrome, I.red, I.yellow][k % 3], near) } S.box(-8.6, g + 1.5, 14.05, 3.2, .9, .02, I.birch); lampOn(S, -9.9, g + .755, 13.2, .55); monitor(S, -7.4, g + .755, 13.3, Math.PI, 'text'); S.rbox(-8.9, g + .755, 13.1, .5, .16, .36, .02, I.blue, { n: 1 }); S.screen('trend', -8.9, g + .86, 12.915, .24, .1, Math.PI); mug(S, -8.2, g + .755, 13, 2); chair(S, -8.4, g, 12.4, .2, 'stool', CLOTH[3]); shelf(S, -5.2, g, 13.75, 2, 2.4, 2.2, rnd, false, I.grey)
  for (const e of [-.25, .25]) { S.bar(-5 + e, g, 5.6, -5 + e * .8, g + 2.1, 5.25, .05, I.yellow); S.bar(-5 + e, g, 4.8, -5 + e * .8, g + 2.1, 5.2, .035, I.yellow) } for (let k = 1; k < 7; k++) S.bar(-5.24, g + k * .3, 5.6 - k * .05, -4.76, g + k * .3, 5.6 - k * .05, .07, I.steel, { h: .025 }); S.post(-5, 5.2, .35, g, g + 1.6); for (let z = -9; z <= 11; z += 5) { S.box(-9, g + 4.225, z, 2.4, .02, .6, I.white); S.box(-9, g + 4.218, z, 2.34, .01, .54, I.lamp) } S.rbox(-13.7, g, 9.2, .8, 2.3, 1.6, .04, I.white, { n: 1, solid: true }); for (let k = 0; k < 10; k++) S.box(-13.29, g + .5 + k * .14, 9.2, .012, .04, 1.3, I.dark, near)
  S.sign('RELÄRUM', -2.9, g + 2.75, 8.55, 1.5, .3, Math.PI / 2, { bg: '#e2b526', fg: '#16221d', glow: .6, room: 1 })
  for (const [x, z, k] of [[13.5, 13.4, 0], [2, 13.3, 1], [13.4, 4.7, 1], [13.4, -5.4, 3], [4.6, -4.4, 2]]) pot(S, x, g, z, k, 1.1)
}

// ---------- the first floor: the shift's own ----------
function shift(S, f, rnd) {
  const top = f + 4.2
  pantry(S, 4, f, -13.68, 0, 8.4, { p: I.naste, top: I.birch, back: I.tiles, up: false }); S.rbox(-.9, f, -13.5, .9, 2, .75, .03, I.steel, { n: 1, solid: true }); S.box(-.9, f + 1.1, -13.11, .86, .012, .01, I.dark); S.bar(-.55, f + 1.2, -13.06, -.55, f + 1.7, -13.06, .025, I.chrome); S.box(-1.1, f + 1.55, -13.115, .14, .18, .006, I.yellow); S.box(-.9, f + 1.4, -13.115, .16, .2, .006, I.paper)
  S.spot('coffee', 7.6, f, -12.3, 'Ta kaffe', 1.6)
  S.rbox(4, f, -11, 4.6, .98, .7, .04, I.slats, { n: 1, solid: true }); S.rbox(4, f + .98, -11, 4.9, .05, .95, .02, I.birch, { n: 1 }); S.soft(4, f, -11, 5.2, 1.3, { k: .5, r: .3 }); for (const e of [-1.7, -.6, .6, 1.7]) { chair(S, 4 + e, f, -10.15, Math.PI, 'stool', CLOTH[4]); hang(S, 4 + e, f + 2.2, -11, { p: I.naste, r: .2, drop: 1.95, pool: f + 1.04 }) } mug(S, 3, f + 1.03, -11, 0); mug(S, 5.2, f + 1.03, -10.9, 3); S.lathe(4.1, f + 1.03, -11.1, [[.12, .02], [.17, .08], [.16, .08], [.11, .03], [0, .03]], I.walnut, { seg: 18 }); for (let k = 0; k < 7; k++) S.lathe(4.1 + Math.cos(k * 1.05) * (k ? .08 : 0), f + 1.09 + (k ? 0 : .04), -11.1 + Math.sin(k * 1.05) * (k ? .08 : 0), [[0, -.036], [.036, 0], [0, .036]], [I.orange, I.green, I.red][k % 3], { seg: 8, fine: true })
  for (const [x, z, p] of [[-1, -6.4, I.clay], [4, -6.6, I.birch], [10.5, -5.4, I.sage]]) { round(S, x, f, z, 4, .72, 'shell', p); hang(S, x, f + 2.3, z, { p: I.brass, r: .34, drop: 1.85, pool: f + .76 }); flowers(S, x, f + .75, z, Math.abs(x) | 0) }
  // the refinery on its table: the real plan, a metre to a hundred and thirty
  S.rbox(4, f, 5.6, 7.3, .72, 4.9, .05, I.slats, { n: 1 }); S.box(4, f + .06, 5.6, 7.34, .03, 4.94, I.glim); S.rbox(4, f + .72, 5.6, 7.7, .08, 5.3, .025, I.walnut, { n: 1 }); S.wall(4, 5.6, 7.7, 5.3, f, f + .8); S.soft(4, f, 5.6, 8.4, 6, { k: .5, r: .5 }); model(S, 4, f + .8, 5.6)
  for (const [a, b, c, d] of [[.2, 3, 7.8, 3], [7.8, 3, 7.8, 8.2], [7.8, 8.2, .2, 8.2], [.2, 8.2, .2, 3]]) { S.glass([a, f + .8, b], [c, f + .8, d], [c, f + 1.05, d], [a, f + 1.05, b]); S.bar(a, f + 1.05, b, c, f + 1.05, d, .025, I.chrome) } S.box(4, f + 3.4, 5.6, 7, .06, .12, I.black); for (const e of [-3, -1, 1, 3]) { S.lathe(4 + e, f + 3.12, 5.6, [[.12, 0], [.11, .14], [.04, .24], [0, .24]], I.black, { seg: 14 }); S.lathe(4 + e, f + 3.13, 5.6, [[.105, 0], [0, -.01]], I.lamp, { seg: 12 }); S.bar(4 + e, f + 3.4, 5.6, 4 + e, top, 5.6, .015, I.black) } S.soft(4, f + .806, 5.6, 7, 4.6, { light: .35, k: 0, r: .8 })
  S.spot('model', 4, f, 9.2, 'Titta', 1.8); S.sign('SKÖLDVIK · SKALA 1:130', 4, f + .4, 8.06, 2.6, .2, 0, { bg: '#c29a4a', fg: '#2a2320', glow: .2, room: 1 })
  // sofas before a screen, a football table, bunks behind a curtain for those who only shut their eyes
  rug(S, -7.4, f, 5.4, 5, 6.2, I.naste, I.sand); sofa(S, -5.2, f, 5.4, 3, 3.4, CLOTH[0], CLOTH[4]); sofa(S, -7.6, f, 8.2, 2, 2.4, CLOTH[0], CLOTH[3]); armchair(S, -7.8, f, 2.6, .3, CLOTH[4]); lowTable(S, -7.6, f, 5.4, .6, I.walnut); floorLamp(S, -5.2, f, 7.8); S.rbox(-9.9, f, 5.4, .5, .5, 2.8, .03, I.walnut, { n: 1, solid: true }); S.rbox(-9.95, f + .7, 5.4, .06, 1.1, 1.9, .02, I.black, { n: 1 }); S.screen('slides0', -9.915, f + 1.25, 5.4, 1.84, 1.03, Math.PI / 2); S.box(-9.95, f + .5, 5.4, .2, .2, .5, I.black); S.box(-10.2, f, 5.4, .1, 2.6, 4, I.slats); S.wall(-10.2, 5.4, .12, 4, f, f + 2.6)
  S.at(10.8, f, .6, 0, () => {
    S.rbox(0, .62, 0, .75, .26, 1.3, .03, I.walnut, { n: 1 }); S.box(0, .885, 0, .62, .006, 1.16, { ...I.green, tex: 90 })
    // (white pitch markings: center line, center circle, and penalty boxes)
    S.box(0, .891, 0, .6, .002, .012, I.white, near); S.ring(0, .892, 0, .09, .008, I.white, { seg: 16, fine: true })
    for (const e of [-1, 1]) {
      S.box(0, .891, e * .44, .32, .002, .01, I.white, near)
      for (const q of [-.16, .16]) S.box(q, .891, e * .51, .01, .002, .14, I.white, near)
      // (recessed goal mouth, goal frame, and sliding score-bead rods over each end)
      S.box(0, .888, e * .585, .2, .08, .06, I.black, near)
      S.rbox(0, .94, e * .615, .26, .025, .04, .006, I.white, { n: 1, fine: true })
      S.bar(-.14, .98, e * .63, .14, .98, e * .63, .008, I.chrome, near)
      for (let b = 0; b < 5; b++) S.rbox(-.11 + b * .032 + (b > 2 ? .08 : 0), .965, e * .63, .02, .028, .02, .005, e > 0 ? I.red : I.blue, { n: 1, fine: true })
      // (table legs with leveling feet, side walls, and ball-return chutes)
      for (const q of [-1, 1]) { S.bar(e * .32, .02, q * .56, e * .28, .64, q * .5, .07, I.dark); S.lathe(e * .32, 0, q * .56, [[.048, 0], [.048, .022]], I.chrome, { seg: 10, fine: true }) }
      S.rbox(e * .345, .88, 0, .06, .065, 1.3, .01, I.walnut, { n: 1 }); S.rbox(0, .88, e * .62, .75, .065, .06, .01, I.walnut, { n: 1 })
      S.rbox(e * .375, .71, .32, .02, .09, .14, .006, I.black, { n: 1, fine: true })
    }
    // (8 player rods with rubber bumpers, sculpted players with heads & jerseys, and ribbed handles)
    for (let k = 0; k < 8; k++) {
      const z = -.49 + k * .14, team = k % 2 ? I.red : I.blue
      S.bar(-.55, .97, z, .55, .97, z, .014, I.chrome)
      for (const e of [-1, 1]) S.lathe(e * .305, .97, z, [[.018, -.016], [.018, .016]], I.black, { axis: 'x', seg: 8, fine: true })
      S.lathe(k % 2 ? .6 : -.6, .97, z, [[.018, -.065], [.023, -.03], [.02, 0], [.023, .03], [.018, .065]], I.black, { axis: 'x', seg: 10 })
      for (let q = 0; q < 2 + k % 3; q++) {
        const u = (q - (1 + k % 3) / 2) * .16
        S.box(u, .9, z, .024, .048, .022, I.white, near)
        S.box(u, .945, z, .034, .05, .026, team, near)
        S.lathe(u, 1.005, z, [[0, -.012], [.014, 0], [0, .014]], I.sand, { seg: 8, fine: true })
      }
    }
    S.lathe(.05, .89, .1, [[0, 0], [.015, .015], [0, .03]], I.white, { seg: 10 }); S.soft(0, 0, 0, 1.2, 1.7, { k: .5, r: .25 }); S.wall(0, 0, .8, 1.35, 0, .89)
  })
  for (let k = 0; k < 2; k++) {
    const z = 11, x = -12.2 + k * 2.4
    S.at(x, f, z + 1.4, 0, () => {
      for (const h of [.35, 1.5]) {
        S.rbox(0, h, 0, 1, .1, 2.1, .02, I.birch, { n: 1 }); S.rbox(0, h + .1, 0, .94, .16, 2, .06, I.white, { puff: .015 })
        S.rbox(0, h + .2, .75, .6, .12, .36, .05, I.paper, { puff: .02 }); S.rbox(0, h + .17, -.3, .98, .13, 1.3, .055, [CLOTH[0], CLOTH[1]][k], { puff: .02 })
        // (reading wall-lamp by the pillow and folded wool throw across the foot)
        S.rbox(0, h + .22, -.82, .94, .06, .34, .025, CLOTH[4], { n: 1, fine: true })
        S.bar(-.46, h + .48, .85, -.38, h + .48, .85, .016, I.brass, near)
        S.lathe(-.34, h + .44, .85, [[.042, 0], [.024, .07], [0, .075]], I.dark, { seg: 10, fine: true })
        S.lathe(-.34, h + .442, .85, [[.036, 0], [0, .005]], I.glim, { seg: 8, fine: true })
      }
      // (upper bunk safety rail + brass curtain rod with half-drawn privacy curtain)
      S.bar(-.5, 1.88, -.6, -.5, 1.88, .65, .035, I.birch); S.bar(-.5, 1.6, 0, -.5, 1.88, 0, .03, I.birch)
      S.bar(.52, 2.02, -1.04, .52, 2.02, 1.04, .016, I.chrome, near)
      for (let i = 0; i < 4; i++) S.rbox(.53, .42, .52 + i * .13, .035, 1.58, .12, .012, CLOTH[2], { n: 1, fine: true })
      for (const e of [-1, 1]) for (const q of [-1, 1]) S.rbox(e * .5, 0, q * 1.05, .07, 2.05, .07, .015, I.birch, { n: 1 })
      for (let q = 1; q < 5; q++) S.bar(.52, q * .34, -.95, .52, q * .34, -.6, .035, I.birch); S.bar(.52, 0, -.6, .52, 2, -.6, .05, I.birch)
      S.soft(0, 0, 0, 1.3, 2.4, { k: .55, r: .25 }); S.wall(0, 0, 1.05, 2.15, 0, 1.8)
    })
  }
  S.sign('VILA (HÖGST 8 H)', -11, f + 2.5, W - .46, 1.8, .26, Math.PI, SIGN); rods(S, -11, f + 2.62, W - .45, 0, 1.8, top)
  lockers(S, -6.6, f, W - .6, 2, 8, I.sage, I.white); shelf(S, -3.2, f, W - .55, 2, 2.2, 2, rnd, false, I.birch); shelf(S, -.8, f, W - .55, 2, 2.2, 2, rnd, false, I.birch); board(S, 'schedule', -10.12, f + 1.6, -.8, Math.PI / 2, 2.4, 1.5, I.white); S.box(-10.2, f, -.8, .08, 2.8, 2.9, I.sage); S.wall(-10.2, -.8, .12, 2.9, f, f + 2.8); cooler(S, 9.2, f, -13.55, 0); bins(S, 10.8, f, -13.6, 0); vending(S, 12.3, f, -13.45, 0, 1)
  S.sign('LUGNA GATAN', 4, f + 2.7, -W + .5, 4, .5, 0, SIGN); rods(S, 4, f + 2.93, -W + .49, 0, 4, top); clock(S, 10.7, f + 2.9, -W + .5, 0); rods(S, 10.7, f + 3.08, -W + .48, 0, .38, top); for (const [x, z] of [[-1.6, 1.4], [9.6, 1.9 + 7.8], [-1.6, -9.2]]) pillar(S, x, f, z, 4.2, I.naste, .2)
  for (const [x, z, k] of [[13.2, 13.2, 1], [13.2, -10.6, 0], [-3.6, 9.6, 0], [13.2, 3.4, 3], [-9.6, -12.8, 1], [9.4, 13, 3], [-3.6, -13.2, 3]]) pot(S, x, f, z, k)
  S.person(5.6, f, -9.2, Math.PI, 'stand')
}
// the plant as it lies, small: water, roads, units with their columns, tanks, houses, woods, two flares burning
function model(S, x, y, z) {
  const k = 1 / 130, mx = (BOX.x0 + BOX.x1) / 2, mz = (BOX.z0 + BOX.z1) / 2, P = (a, b) => [x + (b - mz) * k, z - (a - mx) * k], q = SCALE * k
  S.box(x, y, z, 7.4, .012, 4.9, I.blue)
  // (the land in squares, green or paved)
  const n = 13; for (let a = BOX.x0 + n / 2; a < BOX.x1; a += n) { let from = null, was = null; const put = to => { if (was === null) return; const [u0, v] = P(a, from), [u1] = P(a, to); S.box((u0 + u1) / 2, y + .012, v, u1 - u0, .012, n * k, was ? I.stone : I.green) }; for (let b = BOX.z0 + n / 2; b < BOX.z1 + n; b += n) { const now = b < BOX.z1 && inside(a, b) ? pave(a, b) < 0 : null; if (now !== was) { put(b - n / 2); from = b - n / 2; was = now } } }
  for (const [x0, z0, x1, z1] of ROAD_RECTS) { const [u, v] = P((x0 + x1) / 2, (z0 + z1) / 2), w = (z1 - z0) * k, d = (x1 - x0) * k; S.box(u, y + .024, v, w, .002, d, I.dark); S.box(u, y + .026, v, w > d ? w : .004, .0008, w > d ? .004 : d, I.white, near) }
  for (const t of TANKS) { const [u, v] = P(X(t.x), Z(t.z)), r = t.r * q; S.lathe(u, y + .02, v, [[r, 0], [r, t.h * q], [0, t.h * q + r * .16]], I.white, { seg: 18, sharp: true }); S.ring(u, y + .02 + t.h * q, v, r, .005, I.steel, { seg: 12, fine: true }) }
  UNITS.forEach((b, i) => { const [u, v] = P(X(b.x), Z(b.z)), w = b.d * q, d = b.w * q; S.box(u, y + .02, v, w, .008, d, I.grey); for (let j = 0; j < 7; j++) { const e = ((j * 5 + i) % 7 / 6 - .5) * .8 * d, c = ((j * 3 + i) % 4 / 3 - .5) * .6 * w, h = .08 + (j * 7 + i * 3) % 9 * .028, r = .012 + (j + i) % 3 * .006; S.lathe(u + c, y + .028, v + e, [[r, 0], [r, h], [0, h + r]], [I.steel, I.white, I.brass][(i + j) % 3], { seg: 9 }); S.box(u - c * .7, y + .028, v + e * .8, .05, .03 + j % 3 * .025, .035, [I.sage, I.clay, I.steel][j % 3]) } S.box(u, y + .09, v, .012, .005, d * .9, I.yellow); S.box(u, y + .028, v + d * .4, w * .7, .1, .012, I.yellow, near); S.lathe(u + w * .3, y + .1, v, [[0, 0], [.006, .006], [0, .012]], LED[i % 3], { seg: 6 }) })
  for (const b of BUILDINGS) { const [u, v] = P(X(b.x), Z(b.z)); S.box(u, y + .02, v, b.d * q, b.h * q * 1.2, b.w * q, b.kind === 'control' ? I.yellow : I.white); S.box(u, y + .02 + b.h * q * .6, v, b.d * q + .002, .01, b.w * q + .002, I.glim) }
  for (let a = BOX.x0 + 8; a < BOX.x1; a += 15) for (let b = BOX.z0 + 8; b < BOX.z1; b += 15) if (wooded(a, b)) { const [u, v] = P(a + (b * 7 % 5), b + (a * 3 % 5)), h = .07 + Math.abs(a * 13 + b * 7) % 5 * .012; S.lathe(u, y + .02, v, [[.03, .015], [0, h]], (a + b | 0) % 3 ? I.plant : I.plant2, { seg: 6 }) }
  for (const [a, b] of [[-196, 366], [60, -426]]) { const [u, v] = P(a, b); S.lathe(u, y + .02, v, [[.012, 0], [.007, .55], [.012, .56], [0, .57]], I.red, { seg: 8 }); S.lathe(u, y + .59, v, [[.012, 0], [.02, .03], [0, .09]], LED[2], { seg: 8 }) }
  // (a ship at the jetty: larger than it should be, somebody liked it)
  const [su, sv] = P(286, 30); S.rbox(su, y + .012, sv, 1.1, .1, .2, .05, I.red, { n: 2 }); S.box(su, y + .11, sv, .9, .01, .16, I.clay); S.box(su + .42, y + .11, sv, .12, .13, .16, I.white); S.box(su - .1, y + .12, sv, .8, .015, .02, I.white)
}

// ---------- the second floor: the control room ----------
function control(S, c, rnd) {
  // a horseshoe of tall panels, its back to the north-west, its opening towards the plant (east) and the south
  const cx = 1.5, cz = 0, r = 8.6, N = 13, a0 = Math.PI * .62, a1 = Math.PI * 1.62, top = c + 4.2
  for (let i = 0; i < N; i++) {
    const a = a0 + (a1 - a0) * (i + .5) / N, wd = 2 * r * Math.sin((a1 - a0) / N / 2) + .02, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, face = Math.atan2(-Math.cos(a), -Math.sin(a)), nx = -Math.cos(a), nz = -Math.sin(a), tx = -nz * wd / 2, tz = nx * wd / 2, at = (d, t, h) => [x + nx * d + tx * t, c + h, z + nz * d + tz * t]
    S.bar(x - tx, c + 1.67, z - tz, x + tx, c + 1.67, z + tz, .5, I.panel, { h: 3.1, cap: true }); S.bar(x - tx, c + .06, z - tz, x + tx, c + .06, z + tz, .44, I.black, { h: .12, cap: true }); S.line(x - tx, z - tz, x + tx, z + tz, c, c + 3.4, .3)
    S.screen('mimic' + i % 7, x + nx * .258, c + 2.15, z + nz * .258, wd * .95, 2, face); S.screen('gauges' + i % 3, x + nx * .262, c + 1.02, z + nz * .262, wd * .95, .26, face)
    // (each in its frame of steel, a lamp over it; behind: doors with vents)
    for (const t of [-1, 1]) S.bar(...at(.264, t * .985, .8), ...at(.264, t * .985, 3.2), .03, I.steel, { cap: true }); S.bar(...at(.28, -1, 3.2), ...at(.28, 1, 3.2), .05, I.steel, { cap: true }); S.bar(...at(.52, -.8, 3.36), ...at(.52, .8, 3.36), .07, I.black, { h: .05, cap: true }); S.bar(...at(.52, -.76, 3.333), ...at(.52, .76, 3.333), .05, I.lamp, { h: .01 }); for (const t of [-.6, .6]) S.bar(...at(.2, t, 3.24), ...at(.52, t, 3.36), .02, I.black, near)
    for (const t of [-.49, .49]) { S.bar(...at(-.258, t - .46, 1.65), ...at(-.258, t + .46, 1.65), .012, I.grey, { h: 2.9 }); for (let q = 0; q < 6; q++) S.bar(...at(-.268, t - .3, .5 + q * .07), ...at(-.268, t + .3, .5 + q * .07), .006, I.dark, { h: .025, fine: true }) }
    // (the bench along its foot: a sloping desk of switches that reaches the panels, a rail of steel before it, a telephone here and there)
    const bx = x + nx * .85, bz = z + nz * .85
    S.bar(...at(.72, -.9, .43), ...at(.72, .9, .43), .96, I.panel, { h: .74, cap: true }); S.bar(...at(.68, -.88, .04), ...at(.68, .88, .04), .88, I.black, { h: .08, cap: true }); S.line(bx - tx * .9, bz - tz * .9, bx + tx * .9, bz + tz * .9, c, c + .8, .36)
    S.screen('switches' + i % 3, bx, c + .88, bz, wd * .88, .72, face, 1.22); S.bar(...at(1.27, -.9, .82), ...at(1.27, .9, .82), .035, I.chrome, { cap: true }); for (const t of [-.8, .8]) S.bar(...at(1.2, t, .74), ...at(1.27, t, .82), .02, I.chrome, near)
    // (physical 3D rotary knobs, toggle switches & sculpted console phones along the mimic desk)
    for (let k = -3; k <= 3; k++) {
      const t = k * .22, h = .93 - (k & 1) * .045, d = .72 + (k & 1) * .16
      S.lathe(...at(d, t, h), [[.022, 0], [.022, .016], [.013, .02], [.013, .034], [0, .034]], (i + k) % 4 === 0 ? I.red : I.black, { seg: 8, fine: true })
    }
    for (const [t, p] of [[-.7, LED[i % 4]], [.72, LED[(i + 1) % 4]]]) S.lathe(...at(.66, t, .95), [[.03, 0], [.03, .015], [0, .04]], p, { seg: 9 })
    if (i % 4 === 1) phone(S, ...at(.78, .35, .92), face, i === 5 ? I.red : I.black)
    S.sign(`NÄ ${11 + i}`, x + nx * .27, c + 3.26, z + nz * .27, .8, .12, face, { bg: null, fg: '#f6f4ec', glow: .3, room: 1 }); S.soft(x + nx * 1.1, c, z + nz * 1.1, 1.8, 1.8, { k: .3, r: .8 })
    if (i % 3 === 0) { S.lathe(...at(0, 0, 3.22), [[.07, 0], [.07, .05], [.055, .06], [.055, .15], [0, .19]], i ? I.orange : LED[0], { seg: 12 }) } if (i % 2) { S.bar(...at(1.05, -.3, .86), ...at(1.05, .02, .9), .24, I.paper, { h: .012, fine: true }); S.lathe(...at(.62, .1, .98), [[.04, 0], [.043, .1], [.036, .1], [.035, .02]], [I.white, I.green, I.red][i % 3], { seg: 9, fine: true }) }
  }
  // the light over them: a ring in a dark raft of felt, a smaller one within
  for (const [q, w] of [[6.1, .16], [2.2, .12]]) { S.ring(cx, c + 3.72, cz, q, w, I.lamp, { seg: 48 }); S.ring(cx, c + 3.92, cz, q, w + .1, I.black, { seg: 48 }) } for (let k = 0; k < 12; k++) { const a = k * TAU / 12; S.bar(cx + Math.cos(a) * 2.2, c + 3.94, Math.sin(a) * 2.2, cx + Math.cos(a) * 6.1, c + 3.94, Math.sin(a) * 6.1, .05, I.black); S.bar(cx + Math.cos(a) * 6.1, c + 3.8, Math.sin(a) * 6.1, cx + Math.cos(a) * 6.1, top, Math.sin(a) * 6.1, .015, I.black, near) }
  // a mark in the carpet: the firm's own blue, and the way round
  S.lathe(cx, c + .002, cz, [[2.25, 0], [2.25, .006], [0, .006]], { ...I.naste, tex: 30 }, { seg: 40, sharp: true }); S.ring(cx, c + .006, cz, 2.3, .05, { ...I.sand, tex: 30 }, { seg: 40 }); S.sign('NÄSTE', cx, c + .012, cz, 2, .5, -Math.PI / 2, { bg: null, fg: '#dfe8dc', room: 1, lean: Math.PI / 2 - .001 }); S.soft(cx, c, cz, 13, 13, { light: .16, k: 0, r: 6 })
  // the operators' desks: an arc of screens, seen over from the panels to the windows
  for (let i = 0; i < 5; i++) {
    const a = a0 + .35 + (a1 - a0 - .7) * i / 4, x = cx + Math.cos(a) * 3.6, z = cz + Math.sin(a) * 3.6, nx = -Math.cos(a), nz = -Math.sin(a), tx = -nz, tz = nx, face = Math.atan2(nx, nz), P = (u, v, h) => [x + Math.cos(face) * u + nx * v, c + h, z - Math.sin(face) * u + nz * v]
    S.rbox(x, c + .72, z, 2, .045, .95, .018, I.birch, { n: 1, turn: face }); for (const u of [-.8, .8]) S.rbox(...P(u, 0, 0), .07, .72, .8, .02, I.dark, { n: 1, turn: face }); S.rbox(...P(0, -.4, .05), 1.7, .66, .05, .015, I.slats, { n: 1, turn: face }); S.line(x - tx, z - tz, x + tx, z + tz, c, c + .76, .4); S.soft(x, c, z, 1.9, 1.9, { k: .4, r: .8 })
    const K = ['trend', 'flow', 'alarm', 'text', 'flow', 'cam', 'spec']
    for (const [u, t] of [[-.64, .28], [0, 0], [.64, -.28]]) monitor(S, ...P(u, u ? -.14 : -.22, .765), face + t, K[(i * 3 + (u ? u > 0 ? 2 : 0 : 1)) % 7], { w: .62, h: .37 }); if (i % 2 === 0) { S.screen(K[(i + 3) % 7], ...P(0, -.25, 1.56), .86, .42, face, -.14); S.rbox(...P(0, -.275, 1.35), .9, .46, .03, .01, I.black, { n: 1, turn: face }) }
    typing(S, ...P(-.08, .22, .765), face); if (i % 2) mug(S, ...P(.72, .2, .765), i); else { S.rbox(...P(-.7, .22, .765), .23, .02, .31, .004, I.paper, { n: 1, turn: face + .2 }); S.screen('page' + i % 3, ...P(-.7, .22, .787), .2, .28, face + .2, Math.PI / 2 - .001) } if (i === 1 || i === 3) lampOn(S, ...P(-.88, -.2, .765), .6); S.pipe([P(.42, .1, .765), P(.42, .1, .95), P(.38, .22, 1.08)], .009, I.black, near); S.lathe(...P(.38, .22, 1.07), [[0, 0], [.016, .012], [0, .05]], I.dark, { seg: 7, fine: true })
    chair(S, ...P((rnd() - .5) * .3, .92, 0), face + Math.PI + (rnd() - .5) * .8, 'boss')
  }
  // the long desk by the east windows, looking out over it all: the shift leader's place, and the red button
  S.rbox(12, c + .72, 0, 1.2, .05, 9.1, .02, I.walnut, { n: 1 }); for (const z of [-4.3, -2.15, 0, 2.15, 4.3]) S.rbox(12.05, c, z, .9, .72, .07, .02, I.dark, { n: 1 }); S.rbox(12.5, c + .04, 0, .05, .68, 8.6, .01, I.slats, { n: 1 }); S.wall(12, 0, 1.2, 9, c, c + .78); S.soft(12, c, 0, 1.7, 9.5, { k: .5, r: .4 })
  for (const z of [-3.2, -1.1, 1.1, 3.2]) { const kinds = z < -2 ? ['cam', 'text'] : z < 0 ? ['flow', 'alarm'] : z < 2 ? ['trend', 'sheet'] : ['alarm', 'cam']; S.at(12.22, c, z, 3, () => { monitor(S, -.32, .77, 0, .14, kinds[0]); monitor(S, .32, .77, 0, -.14, kinds[1]); typing(S, 0, .77, .42, 0); if (z > 2) glass(S, .75, .77, .3) }); chair(S, 10.7, c, z, Math.PI / 2 + (z > 2 ? .4 : 0), 'boss') }
  lampOn(S, 12.1, c + .77, -4.3, .6); mug(S, 11.8, c + .77, -1.8, 1)
  // (red shift logbook with brass rings and pen, sculpted red hotline phone, and PA gooseneck desk microphone)
  S.rbox(11.75, c + .77, 2.2, .32, .048, .24, .008, I.red, { n: 1, turn: .2 }); S.screen('page2', 11.75, c + .822, 2.2, .2, .28, -Math.PI / 2 + .2, Math.PI / 2 - .001)
  for (const o of [-.07, 0, .07]) S.ring(11.75 + Math.sin(.2) * o, c + .822, 2.2 + Math.cos(.2) * o, .018, .005, I.chrome, { seg: 8, fine: true })
  S.bar(11.6, c + .78, 2.02, 11.72, c + .78, 1.92, .01, I.blue, near)
  phone(S, 11.9, c + .77, 0, -Math.PI / 2, I.red)
  S.rbox(12.2, c + .77, 2.1, .14, .032, .16, .01, I.dark, { n: 1, fine: true }); S.lathe(12.16, c + .803, 2.14, [[.009, 0], [0, .006]], LED[0], { seg: 6, fine: true })
  S.pipe([[12.2, c + .8, 2.1], [12.2, c + 1.05, 2.1], [12.08, c + 1.2, 2.1]], .009, I.black); S.lathe(12.08, c + 1.18, 2.1, [[0, 0], [.024, .018], [.022, .052], [0, .064]], I.dark, { seg: 10 })
  // (the RÖR EJ flare pedestal: bolted floor flange, open hinged glass/yellow safety flip-cover, bolted collar, key-switch, armed LEDs & floor conduit)
  S.rbox(12, c, 5, .64, .035, .64, .01, I.dark, { n: 1, fine: true })
  for (const e of [-.27, .27]) for (const q of [-.27, .27]) S.lathe(12 + e, c + .035, 5 + q, [[.018, 0], [.018, .016], [0, .016]], I.chrome, { seg: 6, fine: true })
  S.rbox(12, c, 5, .56, .92, .56, .03, I.steel, { n: 1, solid: true }); S.rbox(12, c + .92, 5, .5, .16, .5, .02, I.yellow, { n: 1 })
  for (const e of [-1, 1]) for (let k = 0; k < 4; k++) S.bar(11.79 + k * .12, c + .945, 5 + e * .252, 11.85 + k * .12, c + 1.055, 5 + e * .252, .005, I.black, { h: .04, fine: true })
  S.lathe(12, c + 1.08, 5, [[.22, 0], [.22, .018], [.19, .022]], I.steel, { seg: 24, fine: true })
  for (let k = 0; k < 8; k++) { const a = k * TAU / 8; S.lathe(12 + Math.cos(a) * .204, c + 1.098, 5 + Math.sin(a) * .204, [[.009, 0], [.009, .009], [0, .009]], I.dark, { seg: 6, fine: true }) }
  S.lathe(12, c + 1.08, 5, [[.19, 0], [.19, .03], [.15, .035], [.15, .08], [.135, .115], [0, .14]], I.red, { seg: 24 }); S.lathe(12, c + 1.08, 5, [[.212, 0], [.212, .02], [.18, .02]], LED[2], { seg: 32, sharp: true })
  // (key switch with brass key & status lamps on the front-left corner of the collar)
  S.lathe(11.81, c + 1.08, 4.81, [[.024, 0], [.024, .018], [.016, .022], [0, .022]], I.chrome, { seg: 10, fine: true })
  S.rbox(11.81, c + 1.1, 4.81, .008, .042, .024, .003, I.brass, { n: 1, turn: .4, fine: true })
  S.lathe(11.81, c + 1.08, 5.19, [[.018, 0], [.018, .012], [0, .022]], LED[0], { seg: 8, fine: true })
  S.lathe(11.89, c + 1.08, 5.19, [[.016, 0], [.016, .01], [0, .018]], LED[2], { seg: 8, fine: true })
  // (hinged transparent safety cover flipped open behind the button)
  S.bar(12.23, c + 1.085, 4.78, 12.23, c + 1.085, 5.22, .024, I.dark, { cap: true, fine: true })
  S.glass([12.23, c + 1.09, 4.8], [12.23, c + 1.09, 5.2], [12.34, c + 1.5, 5.2], [12.34, c + 1.5, 4.8])
  for (const z of [4.79, 5.21]) S.bar(12.23, c + 1.09, z, 12.34, c + 1.51, z, .018, I.yellow, { cap: true, fine: true })
  S.bar(12.34, c + 1.51, 4.79, 12.34, c + 1.51, 5.21, .018, I.yellow, { cap: true, fine: true })
  // (armored conduit running out the back into a floor gland)
  S.pipe([[12.28, c + .28, 5], [12.46, c + .24, 5], [12.48, c + .02, 5]], .032, I.dark, { seg: 8, fine: true })
  S.lathe(12.48, c, 5, [[.055, 0], [.055, .03], [.038, .04]], I.steel, { seg: 10, fine: true })
  S.sign('RÖR EJ', 11.744, c + 1, 5, .42, .13, -Math.PI / 2, { bg: '#16181a', fg: '#ffd23a', glow: .4, room: 1 }); S.soft(12, c, 5, 1, 1, { k: .5, r: .25 })
  S.spot('flare', 11.3, c, 4.9, 'Tryck', 1.5); S.spot('seat', 10.7, c, -1.1, 'Sätt dig', 1.1, { sit: [10.75, c + 1.32, -1.1], yaw: -Math.PI / 2, pitch: -.06 })
  S.sign('SKIFT C', 1.5, c + 3.6, -W + .2, 5.6, .36, 0, SIGN); rods(S, 1.5, c + 3.76, -W + .19, 0, 5.6, top)
  // behind the panels: the shift's books, a corner to sit in, where the paper comes out
  for (let k = 0; k < 4; k++) shelf(S, -8.4 + k * 2.3, c, -W + .72, 0, 2.2, 1.2, rnd, false, I.birch); rug(S, 10, c, -10, 5.4, 5, I.navy, I.sand); round(S, 10, c, -10, 5, .85, 'bow'); ring(S, 10, c + 2.6, -10, .75); S.box(10, c + .755, -10, .8, .004, .56, I.paper); S.screen('sitemap1', 10, c + .76, -10, .78, .54, 0, Math.PI / 2 - .001); mug(S, 10.55, c + .755, -9.8, 2); mug(S, 9.6, c + .755, -10.5, 4)
  rug(S, -9.6, c, 9.6, 5.6, 5, I.naste, I.sand); sofa(S, -12.4, c, 9.4, 1, 3, CLOTH[1], CLOTH[4]); sofa(S, -9.6, c, 12.4, 2, 2.8, CLOTH[1], CLOTH[3]); armchair(S, -7.4, c, 9.2, -1.4, I.tan); lowTable(S, -9.8, c, 9.8, .6, I.walnut); floorLamp(S, -12.6, c, 12.4)
  S.rbox(2.4, c, 12.9, 6.4, .8, .55, .02, I.birch, { n: 1, solid: true }); S.soft(2.4, c, 12.8, 6.8, 1, { k: .5, r: .28 }); for (let k = 0; k < 8; k++) { S.box(-.4 + k * .8, c + .06, 12.62, .77, .7, .01, I.white); S.box(-.4 + k * .8, c + .66, 12.61, .2, .016, .02, I.dark, near) } coffee(S, 4.8, c + .8, 12.95, 2); for (let k = 0; k < 5; k++) mug(S, 4.1 - k * .12, c + .8, 12.9 + k % 2 * .08, k); S.rbox(.2, c + .8, 12.9, .5, .3, .42, .03, I.white, { n: 1 }); S.box(.2, c + .95, 12.66, .3, .02, .1, I.paper); for (let k = 0; k < 9; k++) S.box(1.2 + k * .075, c + .8, 12.95, .068, .3, .26, [I.red, I.red, I.yellow, I.green, I.navy][k * 3 % 5], near); S.lathe(2.6, c + .8, 12.9, [[.1, 0], [.1, .04], [.02, .07], [.02, .3], [.13, .34], [.12, .5], [0, .55]], I.brass, { seg: 16 }); copier(S, 7.2, c, 13.1, 2); bins(S, 8.8, c, 13.2, 2)
  S.rbox(-11.6, c, 2.4, 1.9, .06, .5, .02, I.dark, { n: 1 }); S.box(-11.6, c + .9, 2.4, 1.9, 1.3, .04, I.white); for (const e of [-.9, .9]) S.bar(-11.6 + e, c, 2.4, -11.6 + e, c + 2.25, 2.4, .04, I.chrome); S.screen('schedule', -11.6, c + 1.55, 2.425, 1.8, 1.2, 0); S.screen('plan2', -11.6, c + 1.55, 2.375, 1.8, 1.2, Math.PI); S.wall(-11.6, 2.4, 1.9, .3, c, c + 2.2); lockers(S, -13.2 + .1, c, -11.8, 1, 5, I.sage, I.white)
  // where one shift hands over to the next: the whole plant on a lit table, standing room only
  S.rbox(7.6, c, 8.2, 1.5, .92, .8, .05, I.slats, { n: 1 }); S.rbox(7.6, c + .92, 8.2, 3, .07, 1.9, .025, I.walnut, { n: 1 }); S.box(7.6, c + .99, 8.2, 2.64, .006, 1.6, I.black); S.screen('sitemap1', 7.6, c + 1, 8.2, 2.5, 1.48, 0, Math.PI / 2 - .001); S.wall(7.6, 8.2, 2.8, 1.7, c, c + 1); S.soft(7.6, c, 8.2, 3.4, 2.4, { k: .5, r: .5 }); for (const [x, z, a] of [[5.7, 7.8, 1.5], [6.9, 9.7, 3], [8.4, 9.6, 3.3]]) chair(S, x, c, z, a, 'stool', CLOTH[4]); mug(S, 8.8, c + .99, 7.5, 3); for (const e of [-.7, .7]) hang(S, 7.6 + e, c + 2.5, 8.2, { p: I.brass, r: .24, drop: 1.6, pool: c + 1.01 })
  // (somewhere to see the other plants' weather and time)
  for (let k = 0; k < 3; k++) { const x = 6 + k * .7; clock(S, x, c + 3.35, -W + .24, 0); rods(S, x, c + 3.53, -W + .22, 0, .38, top) }
  for (const [x, z, k] of [[13, 12.8, 1], [13.2, -13, 0], [-6.4, 12.8, 0], [-13, 5.8, 3], [13, 7.6, 3], [6.6, -12.8, 1], [10, 13, 2], [-10.4, -13, 1]]) pot(S, x, c, z, k)
  S.person(cx + Math.cos(2.6) * 2.4, c, cz + Math.sin(2.6) * 2.4, Math.atan2(Math.cos(2.6), Math.sin(2.6)), 'work'); S.person(10.9, c, 7.2, Math.PI / 2, 'stand')
}
