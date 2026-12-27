// Sköldvik refinery from the inside, only in the story: what breaks the safety rules out there, for the player to come upon and
// photograph (docs/story-mode.md, Tokigheterna). Where each stands, what stands still of it and is bumped into, and where its
// people are; the people themselves and what they do: story/faultsworld.js, the rules: story/faults.js. Built by oilside.js sideSite. No
// DOM, no three.js (tests/faults.test.js).
import { NASTE_CSS } from '../refineryplan.js'
import { buildGrill } from './oilgrill.js'
import { hill } from './oilground.js'
import { PAINT as C, paint } from './oilkit.js'

const { sin, cos, PI, round } = Math, TAU = PI * 2
const WOOD = paint(0x9a7248, .15), PLASTIC = paint(0xf0f0ea, .4), BUTTON = paint(0xc8281c, .7)
const NOTE = { bg: '#f4f0e2', fg: '#2a2620', glow: .35 }, YELLOW = { bg: '#e2b526', fg: '#16221d', glow: .4 }, NASTE = { bg: NASTE_CSS, fg: '#ffffff', glow: .7 }, RED = { bg: '#b8291f', fg: '#ffffff', glow: .5 }

// ---------- where they are ----------
// { id, x, z, a: the way it is turned (quarter turns), y: how high its middle is }: what one has to aim at
export const FAULTS = [
  { id: 'slackare', x: -165.4, z: 236, a: 0, y: .8 }, { id: 'nodutgang', x: -146.4, z: 300, a: PI / 2, y: 1.4 }, { id: 'grill', x: 26, z: 197, a: 0, y: 1.1 }, { id: 'studsmatta', x: 20, z: 336, a: 0, y: 1.8 },
  { id: 'stege', x: 60, z: 166, a: 0, y: 2 }, { id: 'badring', x: 104, z: 150, a: 0, y: .6 }, { id: 'brodrost', x: -121, z: 163, a: 0, y: 1 }, { id: 'hangmatta', x: -52, z: 196, a: 0, y: 1.1 },
  { id: 'dagar', x: -164.6, z: 22, a: PI / 2, y: 1.7 }, { id: 'domino', x: 160, z: 98, a: 0, y: 2.6 }, { id: 'svets', x: 80, z: -222, a: 0, y: 1.1 }, { id: 'knapp', x: -75, z: 8, a: PI, y: 1.1 },
]
// the surface of the trampoline, how far down from the ladder's top its foot is (on the colleague's belly), the seat on the drums, the
// button one sits on, and where the torch meets the pipe
export const MAT_Y = .7, LADDER = { x: 0, y0: .39, z0: .9, y1: 4.32, z1: -.62 }, SEAT_Y = 3.16, BUTTON_Y = .62, FLAME = { x: .05, y: 1.1, z: -.15 }
// up the ladder: how far in it is at a height
const ladderZ = y => LADDER.z0 + (LADDER.z1 - LADDER.z0) * (y - LADDER.y0) / (LADDER.y1 - LADDER.y0)
// The night shift's few who do such things, each at its fault: { fault, does: story/faults.js poses, x, y, z: the feet, a: which way they
// face, both as the fault is turned; i, look: which worker (assets/people/worker.js) }
export const CREW = [
  { fault: 'studsmatta', does: 'hoppar', x: 0, y: MAT_Y, z: 0, a: .3, i: 1 },
  // (flat on his back, his head to the left)
  { fault: 'stege', does: 'ligger', x: 1.02, y: .2, z: LADDER.z0, a: PI / 2, i: 4, look: { hair: 0x6b4a2a }, flat: true },
  { fault: 'stege', does: 'byter', x: 0, y: 2.05, z: ladderZ(2.05) + .3, a: PI, i: 0 },
  { fault: 'grill', does: 'grillar', x: .05, y: 0, z: -.85, a: 0, i: 3, look: { hat: 0xb8291f, beard: 0x5a3a22 } },
  { fault: 'domino', does: 'rastar', x: -.05, y: SEAT_Y - .45, z: .02, a: 0, i: 5, look: { hair: 0x8d8a86, beard: 0x8d8a86 } },
  { fault: 'svets', does: 'svetsar', x: 0, y: 0, z: -.72, a: 0, i: 2 },
  { fault: 'knapp', does: 'sitter', x: 0, y: BUTTON_Y - .45, z: -.02, a: 0, i: 6, look: { hair: 0xb98a4a } },
]
// where something at (x, z) of a fault stands in the refinery
export const placed = (f, x, z) => ({ x: f.x + x * cos(f.a) + z * sin(f.a), z: f.z - x * sin(f.a) + z * cos(f.a) })
export const faultOf = id => FAULTS.find(f => f.id === id)

// ---------- built ----------
const F = {
  // a fire extinguisher as a doorstop's work: holding up a door by itself
  slackare(s) { s.box(0, 0, 0, 1, 2.1, .06, C.green); s.bar(-.55, 0, 0, -.55, 2.2, 0, .08, C.dark); s.lathe(.55, 0, .28, [[.09, 0], [.09, .5], [.03, .56], [.03, .62], [0, .62]], C.red, { seg: 12 }); s.wall(0, 0, 1.1, .16, 0, 2.1); s.sign('BRANDDÖRR\nHÅLLS STÄNGD', 0, 1.5, .045, .7, .3, 0, RED) },
  // an emergency exit painted on a wall that goes nowhere
  nodutgang(s) { s.box(0, 0, 0, 3, 2.8, .3, C.brick, { solid: true }); s.sign('NÖDUTGÅNG', 0, 2.4, .17, 1.5, .34, 0, { ...NASTE, bg: '#1a7f45', glow: 1 }); s.sign(' ', 0, 1.05, .17, .95, 2, 0, { bg: '#d9d4c2', fg: '#000', glow: .2 }); s.sign('◦', .3, 1.05, .18, .15, .15, 0, NOTE) },
  grill(s) { buildGrill(s); s.post(.05, -.85, .24, 0, 1.8); s.box(1.7, 0, -.35, .62, .56, .05, C.red); for (const e of [-1, 1]) { s.sign('BRANDVAKT', 1.7, .4, -.35 + e * .03, .58, .2, e > 0 ? 0 : PI, RED); s.box(1.7 + e * .24, 0, -.35, .05, .04, .34, C.dark) } s.wall(1.7, -.35, .62, .2, 0, .58) },
  studsmatta(s) { s.lathe(0, MAT_Y, 0, [[1.5, 0], [0, 0]], C.black, { seg: 24 }); s.ring(0, MAT_Y, 0, 1.55, .12, C.blue, { seg: 24 }); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; s.bar(cos(a) * 1.5, 0, sin(a) * 1.5, cos(a) * 1.5, MAT_Y, sin(a) * 1.5, .05, C.alu2) } s.post(0, 0, 1.6, 0, .8); s.post(0, 0, .35, .8, 4); s.sign('FALLSKYDD', 0, 1.7, -1.8, 1.3, .35, 0, { ...YELLOW, double: true }); s.bar(0, 0, -1.8, 0, 1.6, -1.8, .06, C.dark) },
  // a ladder on a colleague, up to a lamp
  stege(s) {
    const { y0, z0, y1, z1 } = LADDER, n = 13
    s.lathe(0, 0, -1.1, [[.16, 0], [.16, .1], [.07, .14], [.05, 4.7], [0, 4.72]], C.steel, { seg: 10 }); s.bar(0, 4.55, -1.1, 0, 4.55, .15, .06, C.steel); s.bar(-.3, y1 - .06, z1 - .03, .3, y1 - .06, z1 - .03, .05, C.steel); s.bar(0, y1 - .06, z1 - .03, 0, 4.55, z1 - .03, .05, C.steel); s.bar(0, 4.55, .1, 0, 4.4, .1, .03, C.dark); s.lamp(0, 4.33, .1, 'warm', 1.5); s.post(0, -1.1, .1, 0, 4.7)
    for (const e of [-.19, .19]) s.bar(e, y0, z0, e, y1, z1, .035, C.alu, { h: .07 }); for (let k = 0; k < n; k++) { const t = (k + .6) / n, y = y0 + (y1 - y0) * t, z = z0 + (z1 - z0) * t; s.bar(-.19, y, z, .19, y, z, .032, C.alu) }
    s.wall(.1, z0, 1.9, .5, 0, .42); s.post(0, ladderZ(2.05) + .2, .3, .42, 3.9)
  },
  badring(s) { s.lathe(0, .02, 0, [[0, 0], [1.6, 0]], paint(0x0d0f12, 1), { seg: 22 }); s.ring(.2, .12, .1, .36, .2, C.orange, { seg: 18 }); s.lathe(.75, .2, -.4, [[0, 0], [.12, .05], [.12, .15], [0, .22]], C.yellow, { seg: 10 }); s.box(.9, .33, -.4, .1, .04, .06, C.orange); s.sign('BAD PÅ EGEN RISK', 0, 1.3, -1.7, 1.4, .35, 0, { bg: '#2f69a3', fg: '#ffffff', glow: .5, double: true }); s.bar(0, 0, -1.7, 0, 1.2, -1.7, .06, C.dark) },
  // a toaster on a gas pipe, its lead in a puddle
  brodrost(s) { s.pipe([[-1.2, 0, 0], [-1.2, .8, 0], [1.2, .8, 0], [1.2, 0, 0]], .13, C.yellow); s.rbox(0, .93, 0, .36, .22, .2, .05, C.alu); for (const e of [-.05, .05]) s.box(0, 1.12, e, .22, .1, .02, WOOD); s.bar(.18, .98, 0, .5, .02, .5, .02, C.black); s.lathe(.6, .02, .7, [[0, 0], [.6, 0]], paint(0x26343c, 1), { seg: 16 }); s.box(.6, .03, .7, .3, .05, .12, PLASTIC); s.sign('GAS', -.7, .8, .15, .4, .16, 0, RED); s.wall(0, 0, 2.6, .3, 0, 1) },
  hangmatta(s) { for (const e of [-1.7, 1.7]) { s.lathe(e, 0, 0, [[.12, -1], [.12, 2]], C.red, { seg: 10 }); s.post(e, 0, .14, -1, 2); s.valve(e, 1.8, 0, .12, C.dark, 'y') } for (let k = 0; k < 12; k++) { const f = t => [-1.6 + 3.2 * t, 1.5 - sin(t * PI) * .7, 0]; s.bar(...f(k / 12), ...f((k + 1) / 12), k > 1 && k < 10 ? .75 : .1, k % 2 ? C.naste : C.white, { h: .04 }) } for (const e of [-.6, .6]) { s.bar(e, -1, -.7, e, 2.1, -.7, .06, C.steel); s.post(e, -.7, .06, -1, 2.1) } s.box(0, 1.86, -.655, 1.64, .28, .03, C.steel); s.sign('SJÄLVSTÄNGANDE VENTIL', 0, 2, -.63, 1.6, .24, 0, NOTE) },
  dagar(s) { for (const e of [-1.2, 1.2]) s.bar(e, 0, 0, e, 2.6, 0, .1, C.steel); s.box(0, 1, 0, 2.6, 1.6, .08, C.naste, { solid: true }); s.sign('DAGAR UTAN OLYCKA', 0, 2.3, .05, 2.3, .3, 0, NASTE); s.sign('0', 0, 1.695, .05, 1, .81, 0, { ...NOTE, glow: .8 }); s.sign('REKORD: 1', 0, 1.14, .05, 1, .2, 0, NASTE); s.bar(.6, 0, .5, 1.1, 2, .1, .06, WOOD) },
  // drums stood on end like dominoes, and a chair on top
  domino(s) {
    for (let k = 0; k < 5; k++) for (let y = 0; y < (k === 2 ? 3 : 1 + (k % 2)); y++) s.lathe((k - 2) * .72 + y * .07 * (k % 2 ? 1 : -1), y * .9, y * .05, [[.29, 0], [.29, .88], [0, .85]], [C.red, C.blue, C.iron][(k + y) % 3], { seg: 12 })
    s.box(-.05, SEAT_Y - .04, .1, .42, .04, .42, WOOD); for (const [a, b] of [[-.2, -.1], [.12, -.1], [-.2, .28], [.12, .28]]) s.bar(a, 2.68, b, a, SEAT_Y - .04, b, .04, WOOD); s.box(-.05, SEAT_Y - .02, -.1, .42, .45, .04, WOOD); s.wall(0, 0, 3.6, .7, 0, 2); s.post(-.05, .05, .32, 2, 4.2); s.sign('RASTPLATS', 0, .5, .31, .9, .25, 0, NOTE)
  },
  // a gas pipe that leaks, and what is done about it
  svets(s) {
    s.pipe([[-1.5, -.2, 0], [-1.5, 1, 0], [1.5, 1, 0], [1.5, -.2, 0]], .15, C.yellow); for (const x of [-.75, .75]) s.flange(x, 1, 0, .15, C.steel); s.sign('GAS', -1.12, 1, .16, .42, .17, 0, RED); s.steam(.75, 1.15, 0, .35, { rise: 1.6, size: .35 }); s.wall(0, 0, 3.3, .32, 0, 1.17)
    for (const x of [-1.5, 1.5]) s.lathe(x, 0, 0, [[.24, 0], [.24, .06], [0, .07]], C.conc, { seg: 12 })
    for (const e of [-.73, .73]) s.bar(e, 0, -1.6, e, 2.75, -1.6, .06, C.steel); s.box(0, 2.1, -1.6, 1.4, .62, .04, C.red); for (const e of [-1, 1]) s.sign('RÖKNING DÖDAR', 0, 2.41, -1.6 + e * .025, 1.36, .56, e > 0 ? 0 : PI, RED); s.wall(0, -1.6, 1.5, .1, 0, 2.75); s.post(0, -.72, .24, 0, 1.8)
    // the bottles it burns from, and their hose
    for (const [e, p] of [[-.13, C.red], [.13, C.blue]]) s.lathe(.85 + e, .05, -.8, [[.11, 0], [.11, .95], [.04, 1.08], [.04, 1.16], [0, 1.16]], p, { seg: 12 }); s.box(.85, 0, -.8, .56, .05, .32, C.dark); s.wall(.85, -.8, .56, .32, 0, 1.2); s.pipe([[.72, 1.12, -.8], [.62, .5, -.72], [.4, .06, -.6], [.24, .4, -.5], [.2, .95, -.4]], .014, C.black, { seg: 5 })
  },
  // the button that stops everything
  knapp(s) {
    s.rbox(0, 0, 0, .9, .46, .8, .04, C.yellow); s.lathe(0, .46, 0, [[.36, 0], [.36, .05], [.33, .05]], C.dark, { seg: 24 }); s.lathe(0, .5, 0, [[.31, 0], [.31, .05], [.26, .1], [0, BUTTON_Y - .5]], BUTTON, { seg: 26 }); s.wall(0, 0, .95, .85, 0, .6); s.post(0, .1, .3, .6, 1.7)
    for (const e of [-.75, .75]) s.bar(e, 0, -.75, e, 2.75, -.75, .06, C.steel); for (const e of [-1, 1]) { s.sign('NÖDSTOPP', 0, 2.49, -.75 + e * .025, 1.38, .4, e > 0 ? 0 : PI, RED); s.sign('TRYCK BARA VID FARA', 0, 2.14, -.75 + e * .025, 1.38, .26, e > 0 ? 0 : PI, YELLOW) } s.box(0, 1.99, -.75, 1.44, .74, .03, C.dark); s.wall(0, -.75, 1.6, .1, 0, 2.75); s.box(.75, 2.75, -.75, .14, .05, .14, C.dark); s.lamp(.75, 2.86, -.75, 'red', .8)
  },
}
// where nothing may grow: before the ones that would stand hidden in the woods
export const FAULT_BARE = ['studsmatta', 'domino'].map(faultOf).map(({ x, z }) => [x - 4, x + 4, z - 3, z + 9])
export function faultSite(s) {
  s.chunk('safety', { near: 200 })
  // (one with a lamp of its own needs no light besides)
  for (const f of FAULTS) s.at(f.x, hill(f.x, f.z), f.z, round(f.a / (PI / 2)), () => { F[f.id](s); if (f.id !== 'stege') s.lamp(1.4, 3.2, 1.6, 'warm', .9, { see: false }) })
}
