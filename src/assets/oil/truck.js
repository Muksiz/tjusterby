// The cab of Näste's trucks as one sits in it, in metres: +x ahead, +z its right, the ground y = 0, the tractor's middle at
// x = 0 (world/oil/oildrive.js KINDS.truck). What one sees of the truck from outside is the map's own model (tankers.js), whose
// windows can't be seen through, so from the driver's seat this is drawn in its cab's place (truckrig.js). As plain arrays
// (world/oil/oilkit.js). No DOM, no three.js.
import { NASTE_BLUE, NASTE_DEEP } from '../../world/refineryplan.js'
import { Buf, PAINT as C, createSite, paint } from '../../world/oil/oilkit.js'
import { profile } from './skin.js'

// wheel, lean, dials: as van.js VAN's. rim: the steering wheel's radius; steered: how many times further than the front wheels it
// is turned; room: the box the eye is in while one sits in the cab [x0, x1, y0, y1, z] (outside it the truck is seen whole);
// lamps, tails: its headlights, and the trailer's tail lights behind the kingpin
export const TRUCK_CAB = {
  front: 2.23, back: -2.6, track: 1.42, r: .67, eye: [2.2, 3.02, -.82], wheel: [2.86, 2.52, -.82], lean: .7, rim: .225, steered: 6,
  dials: [3.165, 2.53, -.82, .47, .147, .36], room: [.45, 3.5, 1.55, 4.3, 1.5], lamps: [3.6, 1.02, 1.36], tails: [12.95, .88, 1.3],
}
const R = { room: .3 }, M = {
  dash: paint(0x24282c, .28, R), dash2: paint(0x3a4147, .3, R), soft: paint(0x565d61, .16, R), wall: paint(0x9a978c, .08, R), roof: paint(0xbdbbb0, .05, R), floor: paint(0x1a1c1e, .1, R),
  seat: paint(0x2a3134, .08, R), seat2: paint(NASTE_BLUE, .1, R), trim: paint(0x9aa2a5, .7, R), black: paint(0x0c0e10, .5, R), wood: paint(0x7a4f2c, .6, R), curtain: paint(NASTE_DEEP, .04, R), sheet: paint(0xd9dde0, .06, R), warn: paint(0xff5a2a, 0, { glow: .7 }), dot: paint(0xf2f4ec, .1, { glow: .25, room: .3 }), lamp: paint(0xe9eee6, 0, { glow: .42, room: .3 }),
  paper: paint(0xf2efe2, .05, R), cup: paint(0xeae4d2, .4, R), steel: paint(0xaeb6ba, .8, R), hivis: paint(0xe8e337, .12, { glow: .1, room: .3 }),
  // (outside: the truck's own grey)
  grey: paint(0x61676a, .4), rubber: paint(0x141617, .1), mirror: paint(0x07080a, .2) /* (black: they show nothing) */, glass: paint(0x8fa6ad, 1),
}
// the cab's own colour, outside, unless another is asked for (tanker.js tankerPaint)
const COAT = 0x3b55a3
// the windscreen from its foot to its top, how far out its sides and the doors' windows are, and the doors' windows along them
const FOOT = [3.56, 2.4], HEAD = [3.45, 3.66], SIDE = 1.56, WINDOW = { x0: 1.72, x1: 3.3, y0: 2.4, y1: 3.56 }, BACK = .45, FLOOR = 1.55, TOP = 4.3

export function buildTruckCab(colour = COAT) {
  const coat = paint(colour, .5), s = createSite(), glass = new Buf(), W = WINDOW, both = f => { f(-1); f(1) }
  s.chunk('cab'); const b = s.chunks.get('cab').main
  // ----- the glass -----
  { const n = [1, .09, 0], v = (x, y, z) => glass.v(x, y, z, ...n, M.glass); glass.q(v(...FOOT, SIDE), v(...FOOT, -SIDE), v(...HEAD, -SIDE), v(...HEAD, SIDE)) }
  both(e => { const v = (x, y) => glass.v(x, y, e * SIDE, 0, 0, e, M.glass), c = [v(W.x0, W.y0), v(W.x1 + .1, W.y0), v(W.x1, W.y1), v(W.x0, W.y1)]; glass.q(...e > 0 ? c : c.reverse()) })
  // ----- the shell: floor, front, doors, the sleeping cabin, the roof -----
  s.box(2, FLOOR - .06, 0, 3.2, .06, SIDE * 2, M.floor); s.box(3.6, FLOOR, 0, .08, FOOT[1] - FLOOR, SIDE * 2 + .1, M.dash); s.box(3.5, HEAD[1], 0, .1, TOP - HEAD[1], SIDE * 2, M.roof)
  s.box(BACK - .04, FLOOR, 0, .08, TOP - FLOOR, SIDE * 2, M.wall); s.box(2, TOP, 0, 3.2, .06, SIDE * 2, M.roof)
  both(e => {
    const z = e * (SIDE + .04)
    s.box((W.x0 + 3.6) / 2, FLOOR, z, 3.6 - W.x0, W.y0 - FLOOR, .08, M.dash2); s.box((BACK + W.x0) / 2, FLOOR, z, W.x0 - BACK, TOP - FLOOR, .08, M.wall); s.box((W.x0 + 3.5) / 2, W.y1, z, 3.5 - W.x0, TOP - W.y1, .08, M.roof)
    // the corner post, slim, its foot in the dashboard, and a handle to climb in by; the post behind the door
    s.pipe([[3.52, 2.3, e * 1.53], [3.44, 3.75, e * 1.53]], .075, M.dash, { seg: 12 }); s.bar(3.36, 2.38, e * 1.56, 3.3, 3.62, e * 1.56, .1, M.dash, { h: .1 })
    s.pipe([[3.36, 2.8, e * 1.46], [3.33, 2.85, e * 1.38], [3.3, 3.3, e * 1.38], [3.3, 3.35, e * 1.46]], .014, M.black, { seg: 7 }); s.rbox(W.x0 - .03, FLOOR, e * 1.51, .14, 2.6, .12, .03, M.soft)
    // the window's frame, the armrest with its switches, the pocket, the pull, the loudspeaker
    s.bar(W.x0, W.y0, e * 1.54, W.x1 + .1, W.y0, e * 1.54, .05, M.black); s.bar(W.x0, W.y1, e * 1.54, W.x1, W.y1, e * 1.54, .05, M.black)
    s.rbox(2.35, 2.12, e * 1.47, .95, .07, .16, .025, M.dash); s.rbox(2.28, 2.185, e * 1.465, .7, .022, .11, .01, M.soft, { puff: .006 }); for (let k = 0; k < 4; k++) s.rbox(2.62 + k * .045, 2.195, e * 1.45, .03, .012, .03, .004, M.black, { n: 1 })
    s.rbox(2.35, 1.62, e * 1.49, 1.1, .2, .12, .03, M.dash); s.pipe([[2.75, 2.19, e * 1.48], [2.8, 2.32, e * 1.46], [3.0, 2.33, e * 1.46], [3.05, 2.19, e * 1.48]], .014, M.trim, { seg: 8 }); s.lathe(2.95, 1.95, e * 1.5, [[0, e * -.02], [.08, e * -.02], [.09, 0]], M.black, { axis: 'z', seg: 18 })
    // curtains drawn back beside the windscreen and before the bunk, on their rail
    for (let k = 0; k < 5; k++) { s.rbox(3.4 - k * .018, 2.47, e * (1.45 - k * .012), .026, 1.2, .03, .012, M.curtain, { n: 1 }); s.rbox(1.5 - (k % 2) * .03, 1.9, e * (1.44 - k * .06), .05, 2.1, .07, .022, M.curtain, { n: 1 }) }
    // the mirrors: two arms out from the door's corner, a tall one and a wide one under it
    const x = 3.5, out = e * 1.98
    for (const y of [2.72, 3.44]) s.bar(3.42, y, e * 1.62, x, y, out - e * .08, .035, M.rubber)
    s.rbox(x + .04, 2.86, out, .16, .62, .3, .05, coat); s.box(x - .043, 2.9, out, .004, .54, .245, M.mirror); s.rbox(x + .04, 2.58, out, .15, .24, .3, .05, coat); s.box(x - .038, 2.61, out, .004, .18, .245, M.mirror)
    // the sun visor inside, folded up
    s.rbox(3.3, 3.62, e * .78, .05, .16, 1.2, .02, M.dash, { lean: .5 })
  })
  // the visor outside over the windscreen, and the wipers at its foot
  s.box(3.72, 3.68, 0, .3, .1, 3.3, M.grey); s.box(3.66, 2.3, 0, .1, .08, 3.2, M.rubber)
  for (const z of [-1.05, .15]) { s.pipe([[3.62, 2.41, z], [3.61, 2.47, z + .25], [3.61, 2.5, z + .5]], .012, M.rubber, { seg: 6 }); s.bar(3.61, 2.45, z + .1, 3.6, 2.56, z + .95, .016, M.rubber, { h: .03 }) }
  // ----- the dashboard, bent round the driver -----
  const top = [[3.05, 2.36], [3.1, 2.42], [3.25, 2.44], [3.56, 2.41]], front = [[3.42, FLOOR], [3.28, 1.8], [3.14, 2.05], [3.06, 2.22], [3.05, 2.36]]
  profile(b, -SIDE, SIDE, top, M.dash); profile(b, -SIDE, SIDE, front, M.dash2)
  s.rbox(3.045, 2.2, 0, .03, .022, 3.06, .008, M.trim, { n: 1 })
  // (the seal along the windscreen's foot)
  s.pipe([[3.53, 2.42, -1.5], [3.53, 2.42, 1.5]], .035, M.dash, { seg: 8 })
  // the hood over the dials (TRUCK_CAB.dials: painted by rides.js), and what is under it
  const [dx, dy, dz, dw, dh] = TRUCK_CAB.dials
  s.rbox(dx + .16, dy + dh / 2 + .005, dz, .42, .045, dw + .13, .02, M.dash, { lean: .02 }); both(e => s.rbox(dx + .14, dy - .12, dz + e * (dw / 2 + .035), .36, .23, .055, .02, M.dash)); s.rbox(dx + .09, dy - dh / 2 - .03, dz, .1, dh + .05, dw + .05, .02, M.black, { lean: -.36 })
  // the middle, turned towards the driver: vents, the radio, the heater, rows of switches, the hazard lights' button
  s.rbox(3.14, 1.98, -.14, .32, .44, .62, .05, M.dash, { turn: -.35 })
  const mid = (z, y, w, h, d, p, r = .006) => { const c = Math.cos(-.35), t = Math.sin(-.35), lx = -.17; s.rbox(3.14 + lx * c + z * t, y, -.14 - lx * t + z * c, w, h, d, r, p, { n: 1, turn: -.35 }) }
  for (const z of [-.17, .17]) { mid(z, 2.29, .02, .1, .2, M.black, .012); for (let k = 0; k < 4; k++) mid(z, 2.302 + k * .021, .03, .006, .18, M.trim, .002) }
  mid(0, 2.19, .02, .075, .4, M.black); mid(-.06, 2.212, .03, .03, .16, M.dot); for (const z of [-.175, .175]) mid(z, 2.21, .045, .036, .036, M.trim, .012)
  for (let j = 0; j < 2; j++) for (let k = 0; k < 8; k++) mid(-.195 + k * .056, 2.125 - j * .055, .025, .036, .042, j === 0 && k === 3 ? M.warn : j && k === 6 ? M.lamp : M.dash2, .005)
  for (const z of [-.13, 0, .13]) mid(z, 2.0, .05, .04, .04, M.trim, .014)
  // vents at both ends, the glove boxes, papers and a thermos where the passenger's knees would be
  for (const z of [-1.32, .62, 1.32]) { s.rbox(3.05, 2.24, z, .03, .09, .2, .014, M.black, { n: 1 }); for (let k = 0; k < 4; k++) s.box(3.032, 2.255 + k * .019, z, .012, .005, .18, M.trim) }
  for (const z of [.55, 1.12]) { s.rbox(3.11, 1.98, z, .05, .2, .5, .015, M.dash, { lean: -.3 }); s.rbox(3.055, 2.14, z, .02, .02, .1, .006, M.trim, { n: 1 }) }
  s.rbox(3.3, 2.442, .72, .3, .006, .22, .002, M.paper, { n: 1, turn: .25 }); s.rbox(3.27, 2.449, .7, .34, .008, .25, .002, M.wood, { n: 1, turn: .4 }); s.rbox(3.27, 2.458, .7, .3, .003, .21, .001, M.paper, { n: 1, turn: .4 }); s.box(3.2, 2.462, .62, .012, .012, .13, M.black)
  s.rbox(3.3, 2.44, 1.18, .16, .035, .3, .015, M.hivis, { puff: .012, turn: -.2 })
  // the cups on the dash's edge, the thermos in the console between the seats
  s.lathe(3.13, 2.415, .34, [[.05, 0], [.05, .02], [.042, .02], [.042, .004]], M.black, { seg: 16 }); s.lathe(3.13, 2.42, .34, [[.028, 0], [.039, .105], [.035, .105], [.032, .09], [0, .09]], M.cup, { seg: 16 }); s.lathe(3.13, 2.42, .34, [[.0335, .035], [.0372, .078]], M.seat2, { seg: 16 })
  s.rbox(2.3, FLOOR, 0, .9, .42, .42, .04, M.dash); s.lathe(2.55, 1.97, .08, [[.05, 0], [.052, .02], [.052, .2], [.03, .235], [.034, .24], [.034, .3], [0, .305]], M.steel, { seg: 18 }); s.rbox(2.2, 1.97, -.02, .34, .03, .28, .01, M.paper, { n: 1, turn: .15 })
  // the parking brake's yellow knob and the trailer's red one
  for (const [z, p] of [[-.46, C.yellow], [-.38, C.red]]) { s.lathe(3.0, 2.12, z, [[0, -.05], [.022, -.05], [.026, -.035], [.012, -.02], [.012, .05]], p, { axis: 'x', seg: 14 }) }
  // the column with its stalks (the gears are on the right one), the pedals
  const D = TRUCK_CAB.wheel
  s.pipe([[3.2, 1.75, dz], [D[0] + .045, D[1] - .05, dz]], .055, M.dash, { seg: 12 }); s.rbox(D[0] + .09, D[1] - .15, dz, .17, .12, .16, .03, M.dash, { lean: -.7 })
  both(e => { s.pipe([[D[0] + .05, D[1] - .045, dz + e * .06], [D[0] + .03, D[1] - .02, dz + e * .23]], .009, M.black, { seg: 7 }); s.rbox(D[0] + .03, D[1] - .035, dz + e * .24, .022, .03, .055, .009, M.black, { n: 1 }) })
  for (const [z, w] of [[dz + .02, .11], [dz + .19, .09]]) { s.rbox(3.18, FLOOR + .06, z, .025, .24, w, .01, M.black, { lean: -.6 }) }
  // ----- the seats on their air bellows, belts, the bunk behind them -----
  const seat = z => {
    s.lathe(2.05, FLOOR, z, [[.17, 0], [.2, .05], [.16, .1], [.2, .15], [.16, .2], [.18, .25]], M.black, { seg: 18 }); s.rbox(2.05, FLOOR + .25, z, .5, .09, .46, .03, M.dash)
    s.rbox(2.08, FLOOR + .34, z, .54, .15, .52, .055, M.seat, { puff: .022 }); both(e => s.rbox(2.08, FLOOR + .36, z + e * .225, .52, .16, .1, .045, M.seat2, { puff: .01 }))
    s.rbox(1.8, FLOOR + .44, z, .14, .72, .5, .055, M.seat, { puff: .03, lean: .14 }); both(e => s.rbox(1.83, FLOOR + .46, z + e * .22, .15, .64, .1, .045, M.seat2, { puff: .012, lean: .14 })); s.rbox(1.69, FLOOR + 1.17, z, .11, .2, .29, .045, M.seat, { puff: .012, lean: .1 })
    s.rbox(2.05, FLOOR + .66, z + .3, .4, .06, .07, .022, M.dash)
  }
  seat(-.82); seat(.82)
  s.rbox(.95, FLOOR, 0, .9, .42, SIDE * 2, .03, M.dash2); s.rbox(.95, FLOOR + .42, 0, .88, .16, SIDE * 2 - .04, .06, M.sheet, { puff: .015 }); s.rbox(.97, FLOOR + .56, .3, .86, .06, 2.2, .03, M.seat2, { puff: .03 }); s.rbox(.95, FLOOR + .57, -1.2, .6, .12, .5, .055, M.sheet, { puff: .03 })
  // shelves over the windscreen with the radio for the others on the road, its microphone on a curly lead; lamps in the roof
  s.rbox(3.27, 3.86, 0, .42, .04, SIDE * 2, .015, M.dash); s.rbox(3.07, 3.86, 0, .03, .1, SIDE * 2, .012, M.dash); for (const z of [-.75, .75]) s.rbox(3.27, 3.9, z, .4, .4, .03, .01, M.dash)
  s.rbox(3.12, 3.92, -.2, .26, .085, .3, .012, M.black); s.rbox(2.985, 3.945, -.25, .01, .035, .1, .004, M.dot, { n: 1 }); s.lathe(2.985, 3.962, -.09, [[0, -.025], [.017, -.025], [.02, 0]], M.trim, { axis: 'x', seg: 14 })
  s.pipe(Array.from({ length: 15 }, (_, k) => [3.0 + (k % 2) * .014, 3.93 - k * .021 + (k > 11 ? (k - 11) * .02 : 0), .02 + k * .003]), .006, M.black, { seg: 5 }); s.rbox(3.02, 3.64, .06, .03, .085, .06, .012, M.black)
  s.rbox(2.3, TOP - .03, 0, .16, .03, .5, .01, M.lamp, { n: 1 })
  // two dice under the shelf, as there have to be
  for (const [z, y] of [[.42, 3.6], [.47, 3.55]]) { s.pipe([[3.3, 3.87, .445], [3.3, y + .06, z]], .002, M.black, { seg: 4 }); s.rbox(3.3, y, z, .058, .058, .058, .01, M.seat2, { turn: z * 9 }); for (const [u, w] of [[-.014, -.014], [.014, .014]]) { const a = z * 9; s.rbox(3.3 - Math.cos(a) * .03 + Math.sin(a) * u, y + .024 + w, z + Math.sin(a) * .03 + Math.cos(a) * u, .004, .01, .01, .002, M.paper, { n: 1, turn: a }) } }
  return { body: [b, s.chunks.get('cab').fine], glass }
}

// the steering wheel in its own plane: round the x axis, the driver at -x, as the van's
export function buildTruckSteering(colour = COAT) {
  const coat = paint(colour, .5), s = createSite(), r = TRUCK_CAB.rim, n = 44; s.chunk('s')
  s.pipe(Array.from({ length: n + 1 }, (_, k) => [0, Math.cos(k / n * 6.2832) * r, Math.sin(k / n * 6.2832) * r]), .0175, C.black, { seg: 10 })
  for (const a of [1.35, -1.35, 2.5, -2.5]) { const y = Math.cos(a), z = Math.sin(a); s.pipe([[.035, y * .05, z * .05], [.025, y * .13, z * .13], [0, y * r, z * r]], .015, M.dash, { seg: 7 }) }
  s.rbox(.035, -.085, 0, .05, .16, .2, .035, M.dash, { puff: .008 }); s.lathe(0, 0, 0, [[0, -.007], [.026, -.006], [.031, .004]], coat, { axis: 'x', seg: 20 })
  for (const e of [-1, 1]) for (const y of [-.035, 0]) s.rbox(.012, y, e * .125, .012, .026, .04, .005, M.dash2, { n: 1 })
  return s.chunks.get('s').main
}
