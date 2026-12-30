// Sköldvik refinery from the inside: the places of what there is to do besides the story's first mission (docs/story-mode.md,
// Minigames; the rules: src/story/side.js, what moves: src/story/sideworld.js): the
// lift up the flare's tower, the bicycle race's chalk, the shortcut down (oiltub.js), the bowling lane and the tanks that
// ring. Built by
// oilplan.js buildSteps({ story: true }) only. No DOM, no three.js (tests/side.test.js).
import { PAINT as C, paint } from './oilkit.js'
import { FLARES, TANKS, NASTE_CSS } from '../refineryplan.js'
import { X, Z, hill, lift } from './oilground.js'
import { HEAP_LAMP, buildRide, inRideWay } from './oiltub.js'
import { sideSite2 } from './oilside2.js'

const { sin, cos, PI, hypot, max, min } = Math, TAU = PI * 2
const CHALK = paint(0xe9e4d4, .1), WOOD = paint(0x9a7248, .15), DARKWOOD = paint(0x6b4a2e, .15), CONE = paint(0xe8622a, .3)
const NOTE = { bg: '#f4f0e2', fg: '#2a2620', glow: .35 }, YELLOW = { bg: '#e2b526', fg: '#16221d', glow: .4 }, NASTE = { bg: NASTE_CSS, fg: '#ffffff', glow: .7 }
const ground = (x, z) => hill(x, z)
const FLARE_TOWER = { x: X(FLARES[1][0]), z: Z(FLARES[1][1]) } // (oilstory.js has it too)
const T = FLARE_TOWER

// ---------- the lift up the flare's tower ----------
export const LIFT = { x: FLARE_TOWER.x, z: FLARE_TOWER.z + 3.28, half: .72, top: 47.5, speed: 3.4 }

// ---------- the bicycle race ----------
// gates on the ground, in order; the last leads back to the first. r: how near one has to pass
export const RACE = [
  { x: -150, z: 350, r: 4 }, { x: -90, z: 348, r: 3.5 }, { x: -30, z: 347, r: 3.5 }, { x: 30, z: 356, r: 4 }, { x: 97, z: 340, r: 5 }, { x: 98.4, z: 262, r: 4.5 }, { x: 94, z: 196, r: 4.5 },
  { x: 70, z: 185.7, r: 3 }, { x: 43.4, z: 185.7, r: 2.2 }, { x: 19.2, z: 185.7, r: 2.2 }, { x: -5, z: 185.7, r: 2.2 }, { x: -20, z: 178, r: 3.5 }, { x: -34, z: 160, r: 4 }, { x: -90, z: 158.4, r: 4.5 }, { x: -150, z: 162, r: 5 }, { x: -156, z: 230, r: 4.5 }, { x: -156, z: 300, r: 4.5 },
]
export const RACE_BOARD = { x: -147, z: 341.5 }

// ---------- barrel bowling ----------
// the lane runs along +x from u = 0 at x; the player stands on the ramp behind it
export const LANE = { x: 5, z: 175, l: 30, half: 1.75, pins: 23, stand: -2.6, high: 1.1 }

// ---------- the tanks that ring ----------
export const DRUMS_AT = TANKS.filter(t => t.bund === 6).map((t, i) => ({ id: `cistern${i}`, x: X(t.x), z: Z(t.z), r: t.r * 2.4, h: t.h * 1.92 }))
const DX = DRUMS_AT.reduce((a, t) => a + t.x, 0) / 6
export const SPEAKER = { x: DX - 45, z: DRUMS_AT[0].z + 15 }

// ---------- built ----------
const flat = (s, x0, z0, x1, z1, x2, z2, x3, z3, p = CHALK) => { const b = s.chunks.get('chalk').main, v = (x, z) => b.v(x, ground(x, z) + .045, z, 0, 1, 0, p); b.q(v(x0, z0), v(x1, z1), v(x2, z2), v(x3, z3)) }
// a chalk line, a little uneven
const chalk = (s, ax, az, bx, bz, w = .12) => { const l = hypot(bx - ax, bz - az), n = max(1, Math.round(l / .8)), ux = (bx - ax) / l, uz = (bz - az) / l; for (let k = 0; k < n; k++) { const a = l * k / n, b = l * (k + .9) / n, q = w * (.4 + .12 * sin(k * 5.3 + ax)); flat(s, ax + ux * a - uz * q, az + uz * a + ux * q, ax + ux * b - uz * q, az + uz * b + ux * q, ax + ux * b + uz * q, az + uz * b - ux * q, ax + ux * a + uz * q, az + uz * a - ux * q) } }

function tower(s) {
  const { x, z, half: h, top } = LIFT, up = lift(x, z)
  s.chunk('towerlift', { near: 260 })
  for (const e of [-1, 1]) for (const q of [-1, 1]) s.bar(x + e * h, 0, z + q * h, x + e * h, top + 3, z + q * h, .1, C.yellow)
  for (let y = 4; y < top + 3; y += 4.35) { for (const e of [-1, 1]) s.bar(x + e * h, y, z - h, x + e * h, y, z + h, .07, C.yellow); s.bar(x - h, y, z + h, x + h, y, z + h, .07, C.yellow) }
  s.box(x, top + 3, z, 1.9, .5, 1.9, C.dark); s.lamp(x, top + 2.8, z, 'warm', 1.8); s.bar(x - h, 3.1, z + h, x + h, 3.1, z + h, .07, C.yellow); s.lamp(x, 2.9, z + h, 'warm', 1.6)
  for (const e of [-1, 1]) s.wall(x + e * (h + .05), z, .1, h * 2, -1, top + 3); s.wall(x, z + h + .05, h * 2, .1, 2.4, top + 3)
  s.sign('PERSONALHISS', x + h + .5, 1.6, z + h + .1, .9, .45, 0, { ...NASTE, double: true }); s.bar(x + h + .5, 0, z + h + .08, x + h + .5, 1.5, z + h + .08, .06, C.dark)
  s.decks.push(s.cage = { x0: x - h, z0: z - h, x1: x + h, z1: z + h, y: up + .06, thick: .1, y0: up + .06, y1: up + top })
  s.spot('hiss', x, 0, z + .5, 'Åk hissen', 1.5); s.spot('hiss', x, top, z - .6, 'Åk hissen', 1.4, { up: true })
}
function race(s) {
  s.chunk('chalk', { near: 320 })
  RACE.forEach((g, i) => {
    const a = RACE[(i + RACE.length - 1) % RACE.length], b = RACE[(i + 1) % RACE.length], l = hypot(b.x - g.x, b.z - g.z), ux = (b.x - g.x) / l, uz = (b.z - g.z) / l
    // a ring to go through with its number of dots, and arrows on the way to the next
    for (let k = 0; k < 14; k++) if (k % 5 !== 4) { const r = min(g.r - .6, 2.2), t0 = k / 14 * TAU, t1 = (k + .8) / 14 * TAU; chalk(s, g.x + cos(t0) * r, g.z + sin(t0) * r, g.x + cos(t1) * r, g.z + sin(t1) * r) }
    for (let d = 10; d < l - 6; d += 17) { const x = g.x + ux * d, z = g.z + uz * d; if (hypot(x - a.x, z - a.z) < 3) continue; chalk(s, x - ux * 1.2, z - uz * 1.2, x + ux * 1.2, z + uz * 1.2); for (const e of [-1, 1]) chalk(s, x + ux * 1.2, z + uz * 1.2, x + ux * .4 - uz * e * .7, z + uz * .4 + ux * e * .7) }
  })
  const g = RACE[0]; for (const o of [-.35, .35]) chalk(s, g.x + o, g.z - 3.4, g.x + o, g.z + 3.4, .3)
  for (let k = 0; k < 9; k++) if (k % 2) flat(s, g.x - .3, g.z - 3.4 + k * .75, g.x + .3, g.z - 3.4 + k * .75, g.x + .3, g.z - 2.65 + k * .75, g.x - .3, g.z - 2.65 + k * .75)
  s.chunk('raceboard', { near: 200 })
  const { x, z } = RACE_BOARD, y = ground(x, z); for (const e of [-1.35, 1.35]) { s.bar(x + e, y - .3, z, x + e, y + 2.7, z, .1, DARKWOOD); s.post(x + e, z, .1, y, y + 2.6) } s.box(x, y + .9, z, 2.8, 1.8, .07, DARKWOOD); s.lamp(x, y + 3, z + .7, 'warm', 1.3); s.bar(x, y + 2.7, z, x, y + 3, z + .7, .05, C.dark)
}
// the shortcut: its pipe (oiltub.js), and where one gets into the drum
function shortcut(s) {
  buildRide(s)
  s.sign('GENVÄG NER\nHÅLL I HATTEN\n/Nattskiftet', T.x + 1.7, 59.1, T.z + 1.9, .9, .55, PI * .25, { ...NOTE, double: true }); for (const e of [-.3, .3]) s.bar(T.x + 1.7 + e, 57, T.z + 1.9 - e, T.x + 1.7 + e, 59.35, T.z + 1.9 - e, .05, C.steel); s.spot('rutsch', T.x, 57, T.z + 2, 'Kliv i', 1.5, { clue: true })
  s.sign('SVAVEL\nLANDA MJUKT', HEAP_LAMP.x, ground(HEAP_LAMP.x, HEAP_LAMP.z) + 2, HEAP_LAMP.z + .1, 1.5, .6, 0, { ...YELLOW, double: true })
}
function bowling(s) {
  const { x, z, l, half: w, high: h, stand } = LANE, y = ground(x, z)
  s.chunk('bowling', { near: 220 })
  s.box(x + l / 2 - .5, y - .3, z, l + 1, .32, w * 2, paint(0xb58a56, .6)); s.floor(x - 1, z - w, x + l, z + w, y + .02, { draw: false })
  // The ten boards, a foul line and seven dark arrows for lining up the barrel.
  const boards = [0xc59a64, 0xd6ac78, 0xcfa070].map(c => paint(c, .55, { tex: 'plank' }))
  for (let k = 0; k < 10; k++) s.box(x + l / 2, y + .02, z - w + (k + .5) * .35, l, .007, .345, boards[k % 3])
  s.box(x + .52, y + .028, z, .1, .006, w * 2, C.soot)
  for (let k = -3; k <= 3; k++) {
    const u = x + 7 - Math.abs(k) * .57, v = z + k * .44
    for (const e of [-1, 1]) s.bar(u - .48, y + .035, v + e * .105, u, y + .035, v, .055, C.soot, { h: .008 })
    s.box(x + 2.2, y + .028, v, .11, .006, .07, C.soot)
  }
  for (const e of [-1, 1]) { s.box(x + l / 2 - .5, y - .1, z + e * (w + .42), l + 1, .14, .8, C.dark); s.box(x + l / 2 - .5, y, z + e * (w + .92), l + 1, .34, .2, C.yellow, { solid: true }) }
  // the ramp: a deck to stand on, a slope down to the lane, steps up behind it
  s.floor(x - 5.4, z - w, x - 1.7, z + w, y + h, { see: false, p: WOOD, rail: { n: true, s: true } }); s.box(x - 3.55, y, z, 3.7, h - .1, w * 2, DARKWOOD); s.stairs(x - 7.8, z, x - 5.4, z, y, y + h, 1.6)
  s.bar(x - 1.7, y + h - .06, z, x + .4, y - .02, z, w * 2, C.steel, { h: .1 }); s.wall(x - 1.6, z, .1, w * 2, y, y + h + 1.05)
  // the barrels that wait, and the wall at the end with the scores
  for (let k = 0; k < 6; k++) s.lathe(x - 5 + (k % 3) * .7, y + (k > 2 ? .62 : 0) + .3, z - w - .65, [[0, -.44], [.3, -.44], [.3, .44], [0, .44]], [C.red, C.blue, C.green2][k % 3], { seg: 12, axis: 'z' })
  s.box(x + l + 1.2, y, z, .4, 5.85, 9, paint(0x54605a, .2), { solid: true }); s.box(x + l + .4, y, z, .5, .9, w * 2, C.black); for (const e of [-3.6, 3.6]) { s.bar(x + l + 1.1, y + 5.8, z + e, x + l, y + 6.17, z + e, .06, C.steel); s.lamp(x + l, y + 6.05, z + e, 'sodium', 2) } for (const e of [6, 14, 22]) { s.bar(x + e, y, z - 3.4, x + e, y + 4, z - 3.4, .08, C.steel); s.bar(x + e, y + 4, z - 3.4, x + e, y + 4, z - 3.1, .06, C.steel); s.lamp(x + e, y + 3.9, z - 3.1, 'sodium', 1.8) }
  s.sign('NATTSKIFTETS BOWLING', x - 3.6, y + h + 2.6, z - w - .1, 3.4, .5, 0, { ...NASTE, double: true }); for (const e of [-5.3, -1.9]) s.bar(x + e, y + h, z - w - .1, x + e, y + h + 2.9, z - w - .1, .07, C.steel)
  s.spot('bowla', x + stand - .2, y + h, z, 'Rulla ett fat', 1.6)
}
function drums(s) {
  s.chunk('drumsigns', { near: 200 })
  DRUMS_AT.forEach((t, i) => { const y = .05; s.sign(['DO', 'RE', 'MI', 'FA', 'SO', 'LA'][i], t.x, y + 3.2, t.z + t.r + .06, 1.5, .8, 0, YELLOW); s.spot('cistern', t.x, 0, t.z, 'Slå', t.r + 1.9, { clue: true, n: i }) })
  const { x, z } = SPEAKER, y = ground(x, z); s.lathe(x, y, z, [[.1, 0], [.07, 5]], C.steel, { seg: 8 }); s.post(x, z, .14, y, y + 5); for (const a of [0, 1, 2, 3]) s.at(x, y + 4.6, z, a, () => s.lathe(.3, 0, 0, [[.05, -.2], [.12, 0], [.34, .3]], C.alu, { seg: 14, axis: 'x' })); s.lamp(x, y + 3.6, z + .3, 'warm', .8, { see: false }); s.sign('HÖGTALARE 4\nTRYCK FÖR MUSIK', x, y + 1.5, z + .13, .8, .4, 0, NASTE); s.spot('hogtalare', x, y, z + .5, 'Lyssna', 1.7, { clue: true })
}
// the gap in the railings where the lift stops, and where the pipe starts (before anything is built)
export function sideOpenings(s) { s.open(LIFT.x, T.z + 2.5, LIFT.top, 1.4); s.open(T.x, T.z + 2.5, 57, 1.4) }
export function sideSite(s) {
  // (where nothing may grow: the bowling lane, before the board)
  const L = LANE, B = RACE_BOARD; s.bare = [[L.x - 9, L.x + L.l + 3, L.z - 5, L.z + 5], [B.x - 4, B.x + 4, B.z - 2, B.z + 7]]
  // (no tree grows in the race's way)
  RACE.forEach((a, i) => { const b = RACE[(i + 1) % RACE.length], n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 2); for (let k = 0; k < n; k++) { const x = a.x + (b.x - a.x) * k / n, z = a.z + (b.z - a.z) * k / n; s.bare.push([x - 1.5, x + 1.5, z - 1.5, z + 1.5]) } })
  // (nor any tree where the drum swings)
  s.noTree = inRideWay
  tower(s); race(s); shortcut(s); bowling(s); drums(s); sideSite2(s)
}
export { CONE }
