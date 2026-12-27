// Sköldvik refinery from the inside, only for the story's first mission: the changing room between the south-west tower and
// the lab, where the whistleblower leads the player for workwear and they watch the safety film (story/tipster.js,
// story/tipworld.js), and what of that film is found again in warehouse 5 a while later: a safety net nobody may use, a row
// of helmets by a tank that is shut, and that no pictures may be taken. Built by oilplan.js buildSteps({ story: true })
// only. No DOM, no three.js (tests/tipster.test.js).
import { NASTE_CSS } from '../refineryplan.js'
import { I, lockers, mug, panelLamp, pot, rug, sofa } from './oilfurniture.js'
import { PAINT as C, paint } from './oilkit.js'

const { PI, sin, cos } = Math
const NASTE = { bg: NASTE_CSS, fg: '#ffffff', glow: .7 }, RED = { bg: '#b8291f', fg: '#ffffff', glow: .5 }, NOTE = { bg: '#f4f0e2', fg: '#2a2620', glow: .35 }
const WALL = paint(0xa9b0ae, .2), ROOF = paint(0x59615f, .3)

// ---------- the tower ----------
// where the whistleblower waits, at the top of the south-west flare's tower (it has been cold for years)
export const WAITS = { x: -190.4, y: 63, z: 413.8 }

// ---------- the changing room ----------
// its middle, how wide (x) and deep (z) it is over its walls, how high to the ceiling, and its floor over the ground
export const ROOM = { x: -183, z: 367.5, w: 9, d: 6.6, h: 2.8, floor: .15 }
const T = .2, W = ROOM.w / 2, D = ROOM.d / 2
// the door, in the south wall: where its middle is, how wide and high
export const DOOR = { x: ROOM.x + 3, z: ROOM.z + D - T / 2, w: 1.1, h: 2.15 }
// the same as a way that can be barred (oilstory.js barred): in through it
export const DOORWAY = { x: DOOR.x, z: DOOR.z, ux: 0, uz: -1 }
// the clothes on their hook, the sofa's two seats (the player's and the other's) and the television's picture
export const CLOTHES = { x: ROOM.x + 2.2, z: ROOM.z - D + T + .1 }
export const SEAT = { x: ROOM.x - .72, z: ROOM.z - .5 }, HIS = { x: ROOM.x - .72, z: ROOM.z + .5 }
export const TV = { x: ROOM.x - W + T + .085, z: ROOM.z, y: 1.5, w: 1.6, h: .9 }
// is one in there (well inside the door)
export const inRoom = (x, z, y = null) => Math.abs(x - ROOM.x) < W - T && Math.abs(z - ROOM.z) < D - T - .25 && (y === null || y < ROOM.h)

const WINDOW = { x0: -3.4, x1: .5, y0: 1, y1: 2.25 }
function changing(s) {
  s.chunk('omkladning', { room: { x: ROOM.x, y: 1.5, z: ROOM.z, r: 9 } })
  s.at(ROOM.x, 0, ROOM.z, 0, () => {
    const y = ROOM.floor, top = y + ROOM.h, dx = DOOR.x - ROOM.x, d0 = dx - DOOR.w / 2, d1 = dx + DOOR.w / 2
    s.box(0, 0, 0, ROOM.w + .6, y, ROOM.d + .6, C.conc); s.floor(-W - .3, -D - .3, W + .3, D + .3, y, { draw: false }); s.box(0, y, 0, ROOM.w - .2, .008, ROOM.d - .2, I.tile)
    // a wall along x (at z) or along z (at x), from u0 to u1: outside, inside, and what one bumps into
    const wall = (side, u0, u1, y0 = y, y1 = top) => {
      const lx = side === 'n' || side === 's', e = side === 's' || side === 'e' ? 1 : -1, off = (lx ? D : W) - T / 2, m = (u0 + u1) / 2, l = u1 - u0
      const put = (o, t, p) => lx ? s.box(m, y0, e * o, l, y1 - y0, t, p) : s.box(e * o, y0, m, t, y1 - y0, l, p)
      put(off + .03, .14, WALL); put(off - .07, .06, y1 <= y + 1 ? I.low : I.wall)
    }
    const solid = (side, u0, u1, y0 = 0) => { const lx = side === 'n' || side === 's', e = side === 's' || side === 'e' ? 1 : -1, off = (lx ? D : W) - T / 2; if (lx) s.wall((u0 + u1) / 2, e * off, u1 - u0, T, y0, top + .3); else s.wall(e * off, (u0 + u1) / 2, T, u1 - u0, y0, top + .3) }
    for (const side of ['n', 'e', 'w']) { const L = side === 'n' ? W : D; wall(side, -L, L); solid(side, -L, L) }
    wall('s', -W, WINDOW.x0); wall('s', WINDOW.x0, WINDOW.x1, y, WINDOW.y0); wall('s', WINDOW.x0, WINDOW.x1, WINDOW.y1, top); wall('s', WINDOW.x1, d0); wall('s', d1, W); wall('s', d0, d1, y + DOOR.h, top)
    solid('s', -W, d0); solid('s', d1, W); solid('s', d0, d1, y + DOOR.h)
    s.glass([WINDOW.x0, WINDOW.y0, D - .1], [WINDOW.x1, WINDOW.y0, D - .1], [WINDOW.x1, WINDOW.y1, D - .1], [WINDOW.x0, WINDOW.y1, D - .1])
    for (const x of [WINDOW.x0, (WINDOW.x0 + WINDOW.x1) / 2, WINDOW.x1]) s.bar(x, WINDOW.y0, D - .1, x, WINDOW.y1, D - .1, .07, C.dark)
    for (const v of [WINDOW.y0, WINDOW.y1]) s.bar(WINDOW.x0, v, D - .08, WINDOW.x1, v, D - .08, .07, C.dark)
    for (const x of [d0 - .03, d1 + .03]) s.box(x, y, D - .1, .06, DOOR.h + .04, .24, C.dark); s.box(dx, y + DOOR.h, D - .1, DOOR.w + .12, .06, .24, C.dark)
    // the roof, with an edge to it, and a canopy over the door with its lamp
    s.box(0, top, 0, ROOM.w + .5, .16, ROOM.d + .5, ROOF); s.box(0, top - .02, 0, ROOM.w - .3, .02, ROOM.d - .3, I.ceil); s.wall(0, 0, ROOM.w + .5, ROOM.d + .5, top, top + .16)
    s.box(dx, y + 2.5, D + .55, 1.9, .08, 1.2, C.steel); s.wall(dx, D + .55, 1.9, 1.2, y + 2.5, y + 2.58)
    s.bar(dx, y + 2.42, D + .5, dx, y + 2.5, D + .5, .1, C.dark); s.lamp(dx, y + 2.36, D + .5, 'warm', 1.6, { body: false }); s.cyl(dx, y + 2.38, D + .5, .1, .05, C.warm, { seg: 10 })
    s.sign('OMKLÄDNING', -1.45, 2.62, D + .06, 3, .42, 0, NASTE)
    // inside: light, lockers, the rail with the one set of clothes under its lamp, a bench before it
    for (const x of [-2.4, 2.2]) { panelLamp(s, x, top - .02, 0, 1.5, .4); s.lamp(x, top - .35, 0, 'warm', 1.1, { see: false }) }
    lockers(s, -1.9, y, -D + T + .3, 0, 9)
    s.box(2.2, y + 1.72, -D + T + .03, 2.4, .09, .04, I.birch)
    for (let k = 0; k < 6; k++) s.pipe([[1.2 + k * .4, y + 1.76, -D + T + .05], [1.2 + k * .4, y + 1.74, -D + T + .13], [1.2 + k * .4, y + 1.78, -D + T + .15]], .009, I.chrome, { fine: true })
    s.sign('LÅNA GÄRNA.\nLÄMNA TILLBAKA DIG SJÄLV', 2.2, y + 2.22, -D + T + .02, 1.5, .4, 0, NOTE)
    for (const x of [2.95, 4]) s.box(x, y, -D + T + .55, .06, .42, .34, C.dark); s.rbox(3.48, y + .42, -D + T + .55, 1.3, .05, .38, .015, I.birch, { n: 1 }); s.wall(3.48, -D + T + .55, 1.3, .38, y, y + .47)
    // the sofa with its back to the room, and what it is turned to
    rug(s, SEAT.x - ROOM.x - 1.2, y + .008, 0, 2.2, 2.6)
    sofa(s, SEAT.x - ROOM.x + .12, y, 0, 3, 2.3)
    s.rbox(TV.x - ROOM.x - .035, TV.y - TV.h / 2 - .05, 0, .07, TV.h + .1, TV.w + .1, .02, I.black, { n: 1 })
    s.rbox(-W + T + .24, y, 0, .42, .5, 1.7, .02, I.birch, { n: 1 }); s.wall(-W + T + .24, 0, .42, 1.7, y, y + .5); mug(s, -W + T + .25, y + .5, .6, 2)
    pot(s, -W + .6, y, D - .65)
    s.sign('DUSCHA EFTER SKIFTET', W - T - .01, y + 1.75, -.6, 1.6, .34, -PI / 2, RED)
  })
}

// ---------- outside warehouse 5 ----------
// where the night guard stands, which way he looks and the button in its box on the wall beside the doors
export const GUARD = { x: 236.1, z: 5.3, a: -PI / 2 }, BUTTON = { x: 237.62, z: 4.6, y: 1.25 }
function post(s) {
  s.chunk('vaktpost', { near: 70 })
  s.box(BUTTON.x, BUTTON.y - .2, BUTTON.z, .16, .4, .3, C.yellow); s.lathe(BUTTON.x - .08, BUTTON.y, BUTTON.z, [[0, -.05], [.06, -.045], [.065, 0]], C.red, { axis: 'x', seg: 14 })
}

// ---------- what of the film is in the warehouse ----------
// (inside its door: the tank to the left, the net and the sign against pictures to the right)
export const SHUT_TANK = { x: 246, z: -5.9, r: 1.25, h: 2.7 }, HELMETS = 6
const HATS = [paint(0xf4f4f0, .4), paint(0xf2c61f, .4), paint(0xf4f4f0, .4), paint(0x2f6fd1, .4)], NET = paint(0xd9702a, .1), ROPE = paint(0xe9e4d4, .1), TANK = paint(0x7d8a86, .4)
const helmet = (s, x, y, z, k) => { s.lathe(x, y, z, [[.13, 0], [.125, .05], [.09, .11], [.04, .14], [0, .145]], HATS[k % 4], { seg: 14 }); s.lathe(x, y, z, [[0, .005], [.165, 0], [.165, .012], [.13, .02]], HATS[k % 4], { seg: 14 }) }
// a camera in black with the forbidding ring in red over it, on a white plate against the wall at x, looking towards -x or +x (e)
function noPictures(s, x, y, z, e, k = 1) {
  const at = d => x + e * d
  s.box(at(.02), y - .62 * k, z, .03, 1.24 * k, 1.24 * k, I.white)
  s.box(at(.045), y - .24 * k, z, .02, .44 * k, .66 * k, I.black); s.box(at(.045), y + .2 * k, z, .02, .1 * k, .24 * k, I.black)
  s.lathe(at(.056), y - .02 * k, z, [[.165 * k, 0], [.165 * k, e * .008], [0, e * .008]], I.white, { axis: 'x', seg: 24 }); s.lathe(at(.066), y - .02 * k, z, [[.115 * k, 0], [.115 * k, e * .008], [0, e * .008]], I.black, { axis: 'x', seg: 24 })
  const R = .52 * k, n = 32
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI; s.bar(at(.09), y + sin(a) * R, z + cos(a) * R, at(.09), y + sin(b) * R, z + cos(b) * R, .03, I.red, { h: .09 * k }) }
  s.bar(at(.09), y + R * .7, z - R * .7, at(.09), y - R * .7, z + R * .7, .03, I.red, { h: .09 * k })
}
function echoes(s, { x0 }) {
  s.chunk('ekon', { near: 60 })
  // the tank, its manhole bolted shut, and the helmets in a neat row before it
  const { x, z, r, h } = SHUT_TANK
  s.lathe(x, .05, z, [[r, 0], [r, h - .35], [r * .8, h - .1], [r * .35, h], [0, h]], TANK, { seg: 26 }); s.post(x, z, r, 0, h)
  for (const v of [.35, 1.95]) s.lathe(x, v, z, [[r + .015, 0], [r + .03, .04], [r + .015, .08]], C.steel, { seg: 26 })
  s.lathe(x, 1.1, z + r - .06, [[.42, 0], [.42, .14], [0, .16]], C.steel, { axis: 'z', seg: 20 })
  for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * PI; s.lathe(x + cos(a) * .35, 1.1 + sin(a) * .35, z + r + .08, [[.03, 0], [.03, .04], [0, .04]], C.dark, { axis: 'z', seg: 6, fine: true }) }
  s.soft(x, .05, z, r * 2.5, r * 2.5, { k: .6, r: .4 })
  for (let k = 0; k < HELMETS; k++) { const hx = x - 1.1 + k * .44; helmet(s, hx, .05, z + r + .42, k); s.soft(hx, .05, z + r + .42, .5, .5, { k: .5, r: .2 }) }
  // the net, rolled up on its brackets as it came
  const nz = 9.2, nx = x0 + .55
  for (const e of [-1, 1]) { s.box(nx - .1, .62, nz + e * 1.1, .5, .07, .1, C.dark); s.box(x0 + .2, .3, nz + e * 1.1, .08, .7, .1, C.dark) }
  s.lathe(nx, .95, nz, [[0, -1.5], [.2, -1.5], [.27, -1.42], [.27, 1.42], [.2, 1.5], [0, 1.5]], NET, { axis: 'z', seg: 16 })
  for (let k = 0; k < 9; k++) s.lathe(nx, .95, nz - 1.36 + k * .34, [[.275, -.012], [.29, 0], [.275, .012]], ROPE, { axis: 'z', seg: 14, fine: true })
  s.wall(nx, nz, .56, 3, .5, 1.22)
  s.sign('SKYDDSNÄT\nFÅR EJ ANVÄNDAS, NYTT', x0 + .22, 1.85, nz, 2.3, .74, PI / 2, { bg: '#e2b526', fg: '#16221d', glow: .4 })
  // no pictures: in words, and for those who don't read
  noPictures(s, x0 + .2, 3.1, 4.6, 1); s.sign('FOTOGRAFERING FÖRBJUDEN', x0 + .22, 2.18, 4.6, 2.2, .34, PI / 2, RED)
}

// store: warehouse 5's floor plan (oilstory.js STORE)
export function safetySite(s, store) { changing(s); post(s); echoes(s, store) }
