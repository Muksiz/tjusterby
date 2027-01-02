// Sköldvik refinery from the inside, only for the story's first mission: the old office deep in the abandoned corner, where the
// keys to the control building hang, its one door, which they open, and the logbook up in there
// (story/keys.js the rules, story/keysworld.js what moves). Built by oilplan.js buildSteps({ story: true }) only. No DOM, no three.js
// (tests/controlkeys.test.js).
import { rng } from '../geo.js'
import { DOOR as INTO, HOUSE } from './oilcontrol.js'
import { chair, mug, shelf } from './oilfurniture.js'
import { CONTROL } from './oilground.js'
import { PAINT as C, paint } from './oilkit.js'

const { abs, sin, cos, max } = Math
const BOARDS = paint(0x74392c, .06), BOARDS2 = paint(0x633026, .06), TRIM = paint(0xb7ae9a, .1), FELT = paint(0x34373a, .15), PLANK = paint(0x6b5a45, .1), PANEL = paint(0x8a6a48, .15, { room: 1 }), PANEL2 = paint(0x7c5e40, .15, { room: 1 }), FLOOR = paint(0x5d4c3a, .2, { room: 1 }), CEIL = paint(0xa39b86, .05, { room: 1 }), DESK = paint(0x6b452a, .3, { room: 1 }), BRASS = paint(0xb8923e, .7, { room: 1 }), PAPER = paint(0xd9cfb4, .05, { room: 1 }), BLACK = paint(0x1b1b1d, .4, { room: 1 }), GLOW = paint(0xffb65a, 0, { glow: 1 })
const NOTE = { bg: '#e6dcc0', fg: '#3a3026', glow: .25, room: 1 }, OLD = { bg: '#5d5a4a', fg: '#c9bfa0' }

// ---------- the old office ----------
// its middle, how wide (x) and deep (z) it is over its walls, how high to the ceiling, and its floor over the ground
export const OFFICE = { x: -58, z: 427.4, w: 9.2, d: 6.4, h: 2.6, floor: .15 }
const T = .18, W = OFFICE.w / 2, D = OFFICE.d / 2
// its door, in the north wall towards the trail; from there one sees the board with the keys
export const OFFICE_DOOR = { x: OFFICE.x + 1.2, z: OFFICE.z - D + T / 2, w: 1.1, h: 2.1 }
// the hook the keys hang on (y: over the floor), and the photograph from 1965 beside the board
export const KEYS_AT = { x: OFFICE.x + 1.8, y: 1.36, z: OFFICE.z + D - T - .07 }
export const PHOTO_AT = { x: OFFICE.x - .75, y: 1.62, z: OFFICE.z + D - T - .025, w: .9, h: .64 }
// from the forest's trail to its door: kept clear of trees
export const KEYS_PATH = [[-60, 409.5], [-58.6, 415], [OFFICE_DOOR.x, 421], [OFFICE_DOOR.x, OFFICE_DOOR.z]]
export const inOffice = (x, z, up = null) => abs(x - OFFICE.x) < W - T && abs(z - OFFICE.z) < D - T && (up === null || up < OFFICE.h)

function office(s) {
  const { x: X, z: Z, w, d, h } = OFFICE, dx = OFFICE_DOOR.x - X, d0 = dx - OFFICE_DOOR.w / 2, d1 = dx + OFFICE_DOOR.w / 2, y = OFFICE.floor, top = y + h
  s.chunk('gamlakontoret', { near: 190 })
  s.at(X, 0, Z, 0, () => {
    s.box(0, -.4, 0, w + .1, .4 + y - .03, d + .1, C.conc2); s.box(0, y - .03, 0, w - .2, .03, d - .2, FLOOR); s.floor(-W, -D, W, D, y, { draw: false })
    for (let k = 1; k < 16; k++) s.box(-W + k * w / 16, y, 0, .012, .003, d - .4, PANEL2, { fine: true })
    // a wall from u0 to u1: weathered boards standing up outside, panel inside, and what one bumps into
    const wall = (side, u0, u1, a = y - .2, b = top, solid = true) => {
      const lx = side === 'n' || side === 's', e = side === 's' || side === 'e' ? 1 : -1, off = (lx ? D : W) - T / 2, m = (u0 + u1) / 2, l = u1 - u0
      const put = (o, t, p, q = m, wide = l) => lx ? s.box(q, a, e * o, wide, b - a, t, p) : s.box(e * o, a, q, t, b - a, wide, p)
      put(off, T - .06, BOARDS2); put(off - T / 2, .02, PANEL)
      const n = max(1, Math.round(l / .3)); for (let k = 0; k < n; k++) put(off + T / 2 - .02, .03, k % 3 ? BOARDS : BOARDS2, u0 + (k + .5) * l / n, l / n - .025)
      if (solid) if (lx) s.wall(m, e * off, l, T, a - .6, b); else s.wall(e * off, m, T, l, a - .6, b)
    }
    // windows: one still has its glass, one is boarded up, one stands empty
    const window = (side, u, kind) => {
      const lx = side === 'n' || side === 's', e = side === 's' || side === 'e' ? 1 : -1, off = (lx ? D : W) - T / 2, a = y + .95, b = y + 2.05, P = (v, q, o = off) => lx ? [u + v, q, e * o] : [e * o, q, u + v]
      wall(side, u - .65, u + .65, y - .2, a, false); wall(side, u - .65, u + .65, b, top, false); if (lx) s.wall(u, e * off, 1.3, T, -.6, top); else s.wall(e * off, u, T, 1.3, -.6, top)
      // (its frame stands out past the panel and the boards on both sides)
      for (const v of [-.65, .65]) s.bar(...P(v, a - .045), ...P(v, b + .045), T + .04, TRIM, { cap: true }); for (const q of [a, b]) s.bar(...P(-.58, q), ...P(.58, q), T + .04, TRIM, { h: .09 })
      if (kind !== 'tom') { s.bar(...P(0, a), ...P(0, b), .06, TRIM); s.bar(...P(-.65, (a + b) / 2), ...P(.65, (a + b) / 2), .05, TRIM) }
      if (kind === 'glas') s.glass(P(-.65, a), P(.65, a), P(.65, b), P(-.65, b))
      if (kind === 'spikat') for (const [q, r] of [[.2, .06], [.52, -.05], [.86, .04]]) s.bar(...P(-.85, a + q - r, off + T / 2 + .045), ...P(.85, a + q + r, off + T / 2 + .045), .035, PLANK, { h: .2 })
    }
    wall('n', -W, -3.05); window('n', -2.4, 'glas'); wall('n', -1.75, d0); wall('n', d1, W); wall('n', d0, d1, y + OFFICE_DOOR.h, top, false); s.wall(dx, -D + T / 2, OFFICE_DOOR.w, T, y + OFFICE_DOOR.h, top)
    wall('s', -W, W); wall('e', -D, -.65); window('e', 0, 'spikat'); wall('e', .65, D); wall('w', -D, -.05); window('w', .6, 'glas'); wall('w', 1.25, D)
    for (const a of [-1, 1]) for (const b of [-1, 1]) s.box(a * W, y - .25, b * D, .16, h + .25, .16, TRIM)
    // the door, on one hinge and ajar since the last one went
    // (the frame lines the opening: it reaches LIP in past the wall's ends, so that they are never in one plane with it)
    const LIP = .02, fz = -D + T / 2, lintel = y + OFFICE_DOOR.h - LIP
    for (const [x, e] of [[d0, 1], [d1, -1]]) s.box(x + e * (LIP - .08) / 2, y, fz, .08 + LIP, lintel - y, T + .06, TRIM)
    s.box(dx, lintel, fz, OFFICE_DOOR.w + .16, .08 + LIP, T + .06, TRIM); s.box(dx, y - .04, fz, OFFICE_DOOR.w - 2 * LIP, .055, T + .05, PLANK)
    // its leaf: q out from the hinge, v out from its middle to either side; it has sunk a little
    const open = .34, hx = d1 + .01, hz = -D - .045, L = OFFICE_DOOR.w - 2 * LIP - .02, leaf = (q, up, v = 0) => [hx + q * sin(open) + v * cos(open), y + up - q * .012, hz - q * cos(open) + v * sin(open)]
    s.bar(...leaf(0, 1.05), ...leaf(L, 1.05), .05, PLANK, { h: 2.03, cap: true })
    for (const up of [.3, 1.75]) s.cyl(hx - .012, y + up, hz + .005, .014, .12, C.iron, { seg: 8 })
    for (const e of [-1, 1]) { s.bar(...leaf(L - .1, .98, e * .027), ...leaf(L - .05, .98, e * .027), .012, BRASS, { h: .18, cap: true }); s.bar(...leaf(L - .075, 1.02, e * .025), ...leaf(L - .075, 1.02, e * .075), .018, BRASS); s.bar(...leaf(L - .066, 1.02, e * .075), ...leaf(L - .19, 1.02, e * .075), .018, BRASS, { cap: true }) }
    s.box(dx, -.05, -D - .5, 1.5, .14, .9, C.conc2)
    // the roof: two slopes of felt, with a ridge, moss and what has come up through it
    const up = 1.15, over = .45, at = v => top + up * (1 - abs(v) / (D + over))
    s.box(0, top, 0, w - .1, .05, d - .1, CEIL)
    for (const e of [-1, 1]) { s.bar(0, top + up, 0, 0, top, e * (D + over), w + .7, FELT, { h: .1 }); for (const x of [-W, W]) for (let k = 0; k < 9; k++) { const v = e * (k + .5) * D / 9; s.box(x - Math.sign(x) * T / 2, top, v, T, max(.02, at(v) - top - .06), D / 9, k % 2 ? BOARDS : BOARDS2) } }
    { const n = 16, l = 2 * (D + over) / n; for (let k = 0; k < n; k++) { const v = -D - over + (k + .5) * l; s.wall(0, v, w + .7, l, top, at(v) + .05) } }
    for (let k = 0; k < 34; k++) { const x = sin(k * 12.9) * W, v = sin(k * 7.7) * D; s.plant(k % 9 === 4 ? 'fern' : 'moss', x, at(v), v, .6 + (k % 4) * .15) }
    s.plant('birch', -2.7, at(1.4) - .05, 1.4, .32)
    s.sign('KONTOR', dx - 1.35, y + 2.28, -D - .02, 1.1, .26, Math.PI, OLD)
    for (let k = 0; k < 14; k++) { const e = k % 2 ? 1 : -1, x = sin(k * 5.1) * W; s.plant(k % 3 ? 'fern' : 'grass', x, 0, e < 0 && abs(x - dx) < 1.4 ? D + .95 : e * (D + .95), .9 + (k % 3) * .2) }

    // ----- inside -----
    // a storm lantern somebody has hung from the ceiling, of the same kind as along the trail
    s.bar(.4, top - .42, .5, .4, top, .5, .015, BLACK); s.lathe(.4, top - .78, .5, [[.09, 0], [.1, .05], [.06, .07]], C.iron, { seg: 10 }); s.lathe(.4, top - .71, .5, [[.06, 0], [.075, .09], [.05, .18]], GLOW, { seg: 10 }); s.lathe(.4, top - .53, .5, [[.09, 0], [.03, .07], [0, .11]], C.iron, { seg: 10 }); s.lamp(.4, top - .66, .5, 'warm', 1.5, { body: false, dark: true })
    // the board with the hooks, all empty but one, each with its number
    const bz = D - T - .03, kx = KEYS_AT.x - X - .56
    s.box(kx, y + 1.18, bz, 1.5, .92, .03, PANEL2); for (const e of [-1, 1]) s.box(kx + e * .75, y + 1.16, bz - .005, .04, .96, .05, DESK); for (const e of [0, 1]) s.box(kx, y + 1.15 + e * .93, bz - .005, 1.54, .04, .05, DESK)
    s.sign('NYCKLAR', kx, y + 1.98, bz - .02, .5, .11, Math.PI, NOTE)
    for (let k = 0; k < 10; k++) { const x = kx + .56 - (k % 5) * .28, v = y + 1.72 - (k / 5 | 0) * .4; s.bar(x, v + .06, bz - .015, x, v + .06, bz - .06, .012, BRASS); s.bar(x, v + .055, bz - .06, x, v + .08, bz - .065, .012, BRASS); s.sign(`${'AB'[k / 5 | 0]}${k % 5 + 1}`, x, v + .125, bz - .02, .1, .05, Math.PI, NOTE) }
    // the desk under the photograph: a typewriter with a letter begun, a telephone, a mug, papers the damp has been at
    const px = PHOTO_AT.x - X - .35, pz = D - T - .42
    s.box(px, y + .72, pz, 1.9, .05, .78, DESK); for (const e of [-.7, .7]) { s.box(px + e, y, pz, .42, .72, .7, PANEL2); for (let k = 0; k < 3; k++) { s.box(px + e, y + .06 + k * .22, pz - .355, .36, .19, .015, DESK); s.box(px + e, y + .15 + k * .22, pz - .37, .1, .02, .02, BRASS, { fine: true }) } } s.wall(px, pz, 1.9, .78, y, y + .77)
    s.rbox(px + .1, y + .77, pz + .02, .42, .11, .36, .03, BLACK, { n: 1 }); s.lathe(px + .1, y + .93, pz + .1, [[0, -.23], [.035, -.23], [.035, .23], [0, .23]], BLACK, { axis: 'x', seg: 12 }); s.box(px + .1, y + .93, pz + .13, .21, .2, .006, PAPER); for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) s.box(px - .06 + k * .04, y + .88 - r * .012, pz - .06 - r * .04, .026, .012, .026, TRIM, { fine: true })
    s.rbox(px - .62, y + .77, pz + .05, .24, .09, .2, .03, BLACK, { n: 1 }); s.lathe(px - .62, y + .86, pz + .02, [[.07, 0], [.065, .012], [0, .014]], TRIM, { seg: 14 }); s.bar(px - .75, y + .9, pz + .1, px - .49, y + .9, pz + .1, .05, BLACK)
    mug(s, px + .58, y + .77, pz - .1, 3); for (let k = 0; k < 7; k++) s.box(px - .25 + sin(k * 4) * .16, y + .771 + k * .003, pz - .2 + sin(k * 7) * .06, .21, .003, .29, PAPER, { fine: true })
    chair(s, px + .15, y, pz - .85, .5, 'shell', PANEL2)
    // binders on their shelf, a coat nobody came back for, the calendar as it was left, a pail under where it drips
    shelf(s, -W + T + .2, y, -1.2, Math.PI / 2, 2, 2, rng(1965), false, PANEL2)
    s.bar(3.3, y + 1.75, D - T - .02, 4.1, y + 1.75, D - T - .02, .03, DESK, { h: .1 }); s.rbox(3.7, y + .78, D - T - .16, .5, .92, .16, .07, paint(0x3f4a3c, .05, { room: 1 }), { n: 1, puff: .02 }); for (const e of [-1, 1]) s.bar(3.7 + e * .24, y + 1.6, D - T - .17, 3.7 + e * .3, y + .95, D - T - .15, .12, paint(0x3f4a3c, .05, { room: 1 }))
    s.sign('NOVEMBER\n1987', W - T - .02, y + 1.6, 1.75, .5, .4, -Math.PI / 2, NOTE)
    s.lathe(2.9, y, -1.6, [[.13, 0], [.16, .3], [.15, .3], [.12, .02], [0, .02]], C.alu2, { seg: 16 }); s.lathe(2.9, y + .22, -1.6, [[.148, 0], [0, .002]], C.window, { seg: 16 })
    s.box(-2.2, y + .001, -.4, 1.3, .02, .5, CEIL); s.plant('fern', W - .55, y - .05, -D + .55, .7); s.plant('moss', 2.9, y - .02, -1.5, .7); s.plant('moss', -3.6, y - .02, 2.2, .8)
    s.spot('nycklar', KEYS_AT.x - X, y, D - T - .75, 'Ta nycklarna', 1.3)
  })
  // (no tree so near that its branches come in through the walls, nor before the door)
  s.bare = [...s.bare ?? [], [X - W - 3.6, X + W + 3.6, Z - D - 3.6, Z + D + 3.6], [X - 3.2, X + 3.6, 412.5, Z - D]]
}

// ---------- the control building's door ----------
// the only way in: where its middle is, as a way that can be barred (oilstory.js barred: in through it is -x), and its two
// leaves; from and to: how far to each side of its middle it takes up room, shut
export const CONTROL_DOOR = { x: CONTROL.x + HOUSE.w / 2 - .1, z: CONTROL.z + INTO.z, w: INTO.w, h: .15 + INTO.h, ux: -1, uz: 0, from: -.16, to: .3 }
// where one stands as one unlocks it
export const UNLOCKS = { x: CONTROL_DOOR.x + 1.2, z: CONTROL_DOOR.z }

// ---------- the logbook ----------
// on a stand in the ring of light in the middle of the control room, by the firm's name in the carpet, read from the east (y: the floor there); once it is read and turned from, the
// staircase opens (story/cult.js)
export const BOOK_AT = { x: CONTROL.x + .3, y: .15 + 2 * HOUSE.floor, z: CONTROL.z, top: 1.08 }
function book(s) {
  const { x, y, z, top } = BOOK_AT
  s.chunk('loggbok', { near: 60 })
  s.at(x, y, z, 0, () => {
    s.box(0, 0, 0, .5, .05, .6, DESK); s.box(-.03, .05, 0, .16, top - .16, .3, PANEL2); s.wall(0, 0, .5, .66, 0, top)
    // (its top slopes towards the reader)
    s.bar(-.27, top + .06, 0, .27, top - .1, 0, .78, DESK, { h: .04 }); s.bar(.255, top - .08, -.36, .255, top - .08, .36, .03, DESK, { h: .05 })
    for (const e of [-1, 1]) { s.bar(-.21, top + .085, e * .165, .22, top - .042, e * .165, .33, C.naste, { h: .02 }); s.bar(-.195, top + .1, e * .155, .205, top - .017, e * .155, .3, PAPER, { h: .03 }) }
    for (let k = 0; k < 9; k++) for (const e of [-1, 1]) { const q = k / 9, u = -.15 + q * .33, v = top + .1172 - (u + .195) * .2925; s.bar(u, v, e * .155 - .11, u, v, e * .155 + .11 - (k * 7 % 4) * .02, .006, BLACK, { h: .002, fine: true }) }
    s.bar(.0, top + .075, .015, .05, top + .06, .27, .012, BRASS)
    s.spot('loggbok', .75, 0, 0, 'Läs loggboken', 1.25)
  })
}

export function keysSite(s) { office(s); book(s); s.chunk('loggbok').spot('las', UNLOCKS.x, .15, UNLOCKS.z, 'Lås upp', 1.7) }
