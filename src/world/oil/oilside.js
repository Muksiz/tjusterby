// Sköldvik refinery from the inside: the places of what there is to do besides the story's first mission (docs/story-mode.md,
// Side missions; the rules: src/story/side.js, what moves: src/story/sideworld.js). The boxes of the archive from 1975, the
// lift up the flare's tower, the three valves, the bicycle race's chalk, the greased pipe, the bowling lane, the tanks that
// ring, the cat's hiding places, the sauna in an old tank, the safety inspector's findings and the birds' perches. Built by
// oilplan.js buildSteps({ story: true }) only. No DOM, no three.js (tests/side.test.js).
import { PAINT as C, paint } from './oilkit.js'
import { FLARES, TANKS } from '../refineryplan.js'
import { X, Z, hill, lift } from './oilground.js'

const { sin, cos, PI, hypot, atan2, max, min, abs } = Math, TAU = PI * 2
const CARD = paint(0xb08a58, .1), PAPER = paint(0xf1ead6, .1), CHALK = paint(0xe9e4d4, .1), WOOD = paint(0x9a7248, .15), DARKWOOD = paint(0x6b4a2e, .15), CONE = paint(0xe8622a, .3), GOLD = paint(0xe2b526, .4), TOWEL = paint(0xd9e4ea, .1), BIRCH = paint(0x5f8a3a, .1), SULFUR = paint(0xe6cf2a, .05), GREASE = paint(0xc9ced0, .95), PLASTIC = paint(0xf0f0ea, .4)
const NOTE = { bg: '#f4f0e2', fg: '#2a2620', glow: .35 }, YELLOW = { bg: '#e2b526', fg: '#16221d', glow: .4 }, GREEN = { bg: '#1f7a46', fg: '#ffffff', glow: .7 }, RED = { bg: '#b8291f', fg: '#ffffff', glow: .5 }
const ground = (x, z) => hill(x, z)
const FLARE_TOWER = { x: X(FLARES[1][0]), z: Z(FLARES[1][1]) } // (oilstory.js has it too)

// ---------- the archive ----------
// { id, x, z, y: what floor it stands on, as walked (null: the ground) }: a box of papers each (its text: side.js DOCS)
export const DOCS_AT = [
  { id: 'vagn', x: -184.4, z: 419.6, y: null }, { id: 'pump', x: -88.4, z: 421, y: null }, { id: 'kyl', x: -189.2, z: 148.6, y: 1.02 },
  { id: 'aula', x: -193.4, z: 217.4, y: 2.42 }, { id: 'labb', x: -189.6, z: 353.9, y: 9.77 }, { id: 'direktor', x: -194.4, z: 122.4, y: 13.85 },
  { id: 'norr', x: 1.6, z: -27, y: .12 }, { id: 'smedja', x: 173.4, z: -27, y: .12 },
]

// ---------- the lift up the flare's tower ----------
export const LIFT = { x: FLARE_TOWER.x, z: FLARE_TOWER.z + 3.28, half: .72, top: 47.5, speed: 3.4 }

// ---------- the night shift ----------
export const GORAN = { x: 117.6, z: 70.2, a: 1.4 }

// ---------- the flare's three valves, in the order the note gives ----------
export const NOTE_AT = { x: -7.6, z: 430.2 }
export const VALVES = [
  { id: 'sjunger', x: 18, z: 214, a: 0 }, { id: 'grater', x: -143, z: 213, a: PI / 2 }, { id: 'fryser', x: 108, z: 104, a: PI },
]

// ---------- the bicycle race ----------
// gates on the ground, in order; the last leads back to the first. r: how near one has to pass
export const RACE = [
  { x: -150, z: 350, r: 4 }, { x: -90, z: 348, r: 3.5 }, { x: -30, z: 347, r: 3.5 }, { x: 30, z: 356, r: 4 }, { x: 97, z: 340, r: 5 }, { x: 98.4, z: 262, r: 4.5 }, { x: 94, z: 196, r: 4.5 },
  { x: 70, z: 185.7, r: 3 }, { x: 43.4, z: 185.7, r: 2.2 }, { x: 19.2, z: 185.7, r: 2.2 }, { x: -5, z: 185.7, r: 2.2 }, { x: -20, z: 178, r: 3.5 }, { x: -34, z: 160, r: 4 }, { x: -90, z: 158.4, r: 4.5 }, { x: -150, z: 162, r: 5 }, { x: -156, z: 230, r: 4.5 }, { x: -156, z: 300, r: 4.5 },
]
export const RACE_BOARD = { x: -147, z: 341.5 }

// ---------- the greased pipe ----------
export const PIPE_R = .62
const T = FLARE_TOWER
// from the tower's top ring once round it, over the trees and the truck park's edge, to a heap of sulphur
export const SLIDE_PATH = (() => {
  const p = [[T.x, 57.4, T.z + 3.3], [T.x + 2, 56.6, T.z + 7]]
  for (let k = 0; k <= 9; k++) { const a = PI * .36 - k / 9 * TAU * .98; p.push([T.x + cos(a) * 15.5, 54.5 - k * 2.4, T.z + sin(a) * 15.5]) }
  p.push([T.x + 5, 29.4, T.z + 34], [T.x - 10, 25, T.z + 54], [T.x - 38, 20.5, T.z + 66], [T.x - 66, 16.5, T.z + 62], [T.x - 90, 13, T.z + 74], [T.x - 104, 9.4, T.z + 96], [T.x - 122, 5.6, T.z + 110], [T.x - 142, 2.7, T.z + 111])
  return p
})()
// the path as a curve worked out once: { l: how long, at(s, o) into { x, y, z, tx, ty, tz, turn }: where, which way, and how much it bends aside }
export const slideCurve = (() => {
  let c = null
  return () => {
    if (c) return c
    const P = SLIDE_PATH, pts = [], cr = (a, b, d, e, t) => .5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t)
    for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 24; k++) { const g = j => P[max(0, min(P.length - 1, j))]; pts.push([0, 1, 2].map(q => cr(g(i - 1)[q], g(i)[q], g(i + 1)[q], g(i + 2)[q], k / 24))) }
    pts.push(P.at(-1))
    const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + hypot(...pts[i].map((v, q) => v - pts[i - 1][q])))
    const l = d.at(-1), N = Math.ceil(l * 2), A = new Float32Array((N + 1) * 7)
    let j = 0
    for (let i = 0; i <= N; i++) { const s = i / N * l; while (j < d.length - 2 && d[j + 1] < s) j++; const t = (s - d[j]) / (d[j + 1] - d[j] || 1); for (let q = 0; q < 3; q++) A[i * 7 + q] = pts[j][q] + (pts[j + 1][q] - pts[j][q]) * t }
    for (let i = 0; i <= N; i++) { const a = max(0, i - 2), b = min(N, i + 2), v = [0, 1, 2].map(q => A[b * 7 + q] - A[a * 7 + q]), m = hypot(...v); v.forEach((e, q) => { A[i * 7 + 3 + q] = e / m }) }
    for (let i = 0; i <= N; i++) { const a = max(0, i - 3), b = min(N, i + 3), h = k => atan2(A[k * 7 + 5], A[k * 7 + 3]), w = h(b) - h(a); A[i * 7 + 6] = atan2(sin(w), cos(w)) / ((b - a) * l / N) }
    return c = { l, at(s, o) { const f = max(0, min(N - 1e-4, s / l * N)), i = f | 0, t = f - i, g = q => A[i * 7 + q] + (A[i * 7 + 7 + q] - A[i * 7 + q]) * t; o.x = g(0); o.y = g(1); o.z = g(2); o.tx = g(3); o.ty = g(4); o.tz = g(5); o.turn = g(6); return o } }
  }
})()
// what sits on it: { s: how far along, a: where round it (0 on top, + to the right) }
export const BUMPS = (() => { const o = [], l = slideCurve().l; for (let s = 26, k = 0; s < l - 16; s += 12.5 - (k % 3), k++) o.push({ s, a: [-.42, .46, 0, -.5, .1, .5, -.12][k % 7] }); return o })()
export const HEAP = { x: SLIDE_PATH.at(-1)[0] - 4.2, z: SLIDE_PATH.at(-1)[2], r: 5.2, h: 2.3 }

// ---------- barrel bowling ----------
// the lane runs along +x from u = 0 at x; the player stands on the ramp behind it
export const LANE = { x: 5, z: 175, l: 30, half: 1.75, pins: 23, stand: -2.6, high: 1.1 }

// ---------- the tanks that ring ----------
export const DRUMS_AT = TANKS.filter(t => t.bund === 6).map((t, i) => ({ id: `cistern${i}`, x: X(t.x), z: Z(t.z), r: t.r * 2.4, h: t.h * 1.92 }))
const DX = DRUMS_AT.reduce((a, t) => a + t.x, 0) / 6
export const SPEAKER = { x: DX - 45, z: DRUMS_AT[0].z + 15 }

// ---------- the cat ----------
export const POSTERS = [{ x: -168.6, z: 160.6, a: PI / 2 }, { x: -198.4, z: -3.4, a: 0 }, { x: 112, z: 75.6, a: 0 }]
// where she hides, one after the other: y: what she lies on
export const HIDES = [{ x: -128, z: 214, y: .95 }, { x: -52, z: 166, y: 1.25 }, { x: 60, z: 214, y: 1.05 }]
export const CAT_BED = { x: -166.8, z: 157.4 }
export const TRAIL = [[-166, 161], [-158, 172], [-150, 190], [-138, 206], [-129, 211.6], [-112, 206], [-92, 178], [-70, 168], [-54, 163.6], [-38, 168], [-30, 200], [0, 206], [30, 208], [58, 211.6]]
export const TRAIL_ENDS = [4, 8, 13]

// ---------- the sauna ----------
const SAUNA_TANK = TANKS.filter(t => t.bund === 10)[3]
export const SAUNA = { x: X(SAUNA_TANK.x), z: Z(SAUNA_TANK.z), r: SAUNA_TANK.r * 2.4, h: SAUNA_TANK.h * 1.92, room: 3.3, door: PI / 2 } // (its door to the south)
export const SAUNA_THINGS = [{ id: 'handduk', x: -183.6, z: 307.4, y: 3.95 }, { id: 'skopa', x: -192.6, z: 158.4, y: .95 }, { id: 'vihta', x: -14.6, z: 429, y: null }]
export const inSauna = (x, z, y = 0) => hypot(x - SAUNA.x, z - SAUNA.z) < SAUNA.r - .1 && y < SAUNA.room + 5
export const isSaunaTank = t => t === SAUNA_TANK

// ---------- the safety inspector ----------
export const VEST = { x: -166.6, z: 248.2 }, REPORT = { x: -168.4, z: 112.4 }
// what is wrong, and where one has to aim: { id, x, z, a: the way it is turned, y: how high its middle is }
export const FAULTS = [
  { id: 'slackare', x: -165.4, z: 236, a: 0, y: .8 }, { id: 'nodutgang', x: -146.4, z: 300, a: PI / 2, y: 1.4 }, { id: 'grill', x: 26, z: 197, a: 0, y: .9 }, { id: 'studsmatta', x: 5, z: 330, a: 0, y: .8 },
  { id: 'stege', x: 60, z: 166, a: 0, y: 2.2 }, { id: 'badring', x: 104, z: 150, a: 0, y: .6 }, { id: 'brodrost', x: -121, z: 163, a: 0, y: 1 }, { id: 'hangmatta', x: -52, z: 196, a: 0, y: 1.1 },
  { id: 'dagar', x: -164.6, z: 22, a: PI / 2, y: 1.7 }, { id: 'domino', x: 160, z: 98, a: 0, y: 1.6 },
]

// ---------- the birds ----------
// each its perches, the first its own: [x, z, y over the ground]; it flies to the next when somebody comes too near
export const BIRDS = [
  { id: 'berguv', at: [[-132, 201.6, 26.4], [91.2, 220.8, 26.4]] }, { id: 'slaguggla', at: [[-20, 345, 5.2], [8, 341, 5.2]] }, { id: 'lappuggla', at: [[-141, 384, 5.4], [-150, 366, 5.4]] },
  { id: 'hornuggla', at: [[108, 131, 4.6], [72, 146, 4.6]] }, { id: 'parluggla', at: [[-66, 150, 4.4], [-30, 148, 4.4]] }, { id: 'havsorn', at: [[141.6, 134.4, 27]] },
]

// ---------- built ----------
const flat = (s, x0, z0, x1, z1, x2, z2, x3, z3, p = CHALK) => { const b = s.chunks.get('chalk').main, v = (x, z) => b.v(x, ground(x, z) + .045, z, 0, 1, 0, p); b.q(v(x0, z0), v(x1, z1), v(x2, z2), v(x3, z3)) }
// a chalk line, a little uneven
const chalk = (s, ax, az, bx, bz, w = .12) => { const l = hypot(bx - ax, bz - az), n = max(1, Math.round(l / .8)), ux = (bx - ax) / l, uz = (bz - az) / l; for (let k = 0; k < n; k++) { const a = l * k / n, b = l * (k + .9) / n, q = w * (.4 + .12 * sin(k * 5.3 + ax)); flat(s, ax + ux * a - uz * q, az + uz * a + ux * q, ax + ux * b - uz * q, az + uz * b + ux * q, ax + ux * b + uz * q, az + uz * b - ux * q, ax + ux * a + uz * q, az + uz * a - ux * q) } }

function archive(s) {
  s.chunk('archive', { near: 90 })
  for (const d of DOCS_AT) {
    const y = d.y === null ? ground(d.x, d.z) + .02 : d.y - lift(d.x, d.z)
    s.at(d.x, y, d.z, 0, () => { s.box(0, 0, 0, .46, .3, .34, CARD); s.box(0, .3, 0, .5, .05, .38, CARD); s.box(.06, .32, .02, .3, .1, .24, PAPER); s.sign('1975', 0, .17, .175, .3, .12, 0, NOTE); s.lamp(0, .8, .3, 'warm', .3, { body: false }) })
    s.spot('dok', d.x, y, d.z, 'Läs', 1.7, { clue: true, n: d.id })
  }
}
function tower(s) {
  const { x, z, half: h, top } = LIFT, up = lift(x, z)
  s.chunk('towerlift', { near: 260 })
  for (const e of [-1, 1]) for (const q of [-1, 1]) s.bar(x + e * h, 0, z + q * h, x + e * h, top + 3, z + q * h, .1, C.yellow)
  for (let y = 4; y < top + 3; y += 4.35) { for (const e of [-1, 1]) s.bar(x + e * h, y, z - h, x + e * h, y, z + h, .07, C.yellow); s.bar(x - h, y, z + h, x + h, y, z + h, .07, C.yellow) }
  s.box(x, top + 3, z, 1.9, .5, 1.9, C.dark); s.lamp(x, top + 2.8, z, 'green', 1.4); s.lamp(x, 2.9, z + h, 'green', 1.2)
  for (const e of [-1, 1]) s.wall(x + e * (h + .05), z, .1, h * 2, -1, top + 3); s.wall(x, z + h + .05, h * 2, .1, 2.4, top + 3)
  s.sign('PERSONALHISS\nENDAST MED KORT', x + h + .5, 1.6, z + h + .1, .9, .45, 0, { ...GREEN, double: true }); s.bar(x + h + .5, 0, z + h + .08, x + h + .5, 1.5, z + h + .08, .06, C.dark)
  s.decks.push(s.cage = { x0: x - h, z0: z - h, x1: x + h, z1: z + h, y: up + .06, thick: .1, y0: up + .06, y1: up + top })
  s.spot('hiss', x, 0, z + .5, 'Åk hissen', 1.5); s.spot('hiss', x, top, z - .6, 'Åk hissen', 1.4, { up: true })
}
function coffee(s) { s.chunk('goran', { near: 60 }); s.spot('goran', GORAN.x, .1, GORAN.z, 'Prata med Göran', 2.3, { clue: true }) }
function valves(s) {
  s.chunk('valves', { near: 200 })
  { const { x, z } = NOTE_AT, y = ground(x, z); s.bar(x, y - .3, z, x, y + 1.5, z, .09, DARKWOOD); s.box(x, y + 1.05, z + .05, .62, .5, .03, WOOD); s.sign('TILL DEN SOM\nKAN STÄNGA\nDEN SATANS\nFACKLAN', x, y + 1.3, z + .08, .5, .42, 0, NOTE); s.lamp(x, y + 1.75, z + .4, 'warm', .4, { body: false }); s.spot('lapp', x, y, z + .3, 'Läs', 1.7, { clue: true }) }
  for (const v of VALVES) s.at(v.x, ground(v.x, v.z), v.z, 0, () => {
    s.box(0, 0, 0, 2.6, .18, 1.6, C.conc); s.pipe([[-1, 0, 0], [-1, 1.05, 0], [1, 1.05, 0], [1, 0, 0]], .2, v.id === 'fryser' ? C.white : C.green); s.cyl(0, .8, 0, .32, .5, C.dark, { seg: 14 }); s.wall(0, 0, 2.6, 1.6, 0, .18); s.wall(0, 0, 2.3, .44, 0, 1.25)
    for (const e of [-1, 1]) s.flange(e * .55, 1.05, 0, .2, C.steel)
    s.sign({ sjunger: 'V-1', grater: 'V-2', fryser: 'V-3' }[v.id], 0, .45, .81, .5, .22, 0, YELLOW); s.lamp(0, 2.3, .6, 'cold', .8, { body: false }); s.bar(1.2, 0, .7, 1.2, 2.4, .7, .05, C.steel); s.bar(1.2, 2.4, .7, 0, 2.4, .7, .05, C.steel)
    if (v.id === 'sjunger') s.steam(.9, 1.3, 0, .5, { rise: 3, size: .5 }); if (v.id === 'grater') s.cyl(-.6, .18, .5, .3, .03, paint(0x22333c, 1), { seg: 16 }); if (v.id === 'fryser') { for (let k = 0; k < 7; k++) s.lathe(-.8 + k * .27, .84, .1 * (k % 2), [[.03, 0], [0, -.22 - .08 * (k % 3)]], paint(0xd8eef6, .9), { seg: 6 }); s.box(0, .18, .3, 2.2, .04, .9, paint(0xe4f0f4, .3)) }
    s.spot('ventil', 0, 0, .6, 'Vrid', 1.9, { clue: true, n: v.id })
  })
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
function slide(s) {
  const c = slideCurve(), o = {}, n = Math.ceil(c.l / 1.6), y0 = lift(T.x, T.z)
  s.chunk('slide')
  const ring = i => { c.at(i / n * c.l, o); return [o.x, o.y + y0 * max(0, 1 - i / n * 6) - lift(o.x, o.z), o.z] }
  s.pipe(Array.from({ length: n + 1 }, (_, i) => ring(i)), PIPE_R, GREASE, { seg: 14 })
  // (greased: one slips off it, so nobody walks up it to the tower)
  for (let i = 5; i < n; i++) { const [ax, ay, az] = ring(i), [bx, by, bz] = ring(i + 1); s.line(ax, az, bx, bz, min(ay, by) - PIPE_R, max(ay, by) + PIPE_R, PIPE_R, 8, true) }
  // held up by posts wherever there is room under it
  s.chunk('slideposts')
  for (let d = 78, k = 0; d < c.l - 8; d += 15, k++) { c.at(d, o); const g = ground(o.x, o.z), h = o.y - lift(o.x, o.z); if (h - g < 1.2) continue; s.bar(o.x, g - .3, o.z, o.x, h - PIPE_R + .1, o.z, .3, C.steel); s.post(o.x, o.z, .2, g, min(h - .8, g + 12)); s.box(o.x, h - PIPE_R - .1, o.z, 1.1, .16, 1.1, C.steel) }
  for (const [a, h] of [[PI * .36 - 1.4, 0], [PI * .36 - 3.2, 0], [PI * .36 - 4.9, 0]]) { let best = 0, bd = 9; for (let d = 6; d < 100; d++) { c.at(d, o); const e = abs(atan2(sin(atan2(o.z - T.z, o.x - T.x) - a), cos(atan2(o.z - T.z, o.x - T.x) - a))); if (e < bd) { bd = e; best = d } } c.at(best, o); s.bar(T.x + cos(a) * 4.6, o.y - y0 - PIPE_R + h, T.z + sin(a) * 4.6, o.x, o.y - lift(o.x, o.z) - PIPE_R, o.z, .22, C.steel) }
  // the valves on it, painted so they are seen
  s.chunk('slidebumps', { near: 220 })
  for (const b of BUMPS) { c.at(b.s, o); const h = hypot(o.tx, o.tz), rx = -o.tz / h, rz = o.tx / h, q = [o.x + rx * sin(b.a) * PIPE_R, o.y - lift(o.x, o.z) + cos(b.a) * PIPE_R, o.z + rz * sin(b.a) * PIPE_R], e = [rx * sin(b.a), cos(b.a), rz * sin(b.a)]; s.bar(...q, q[0] + e[0] * .34, q[1] + e[1] * .34, q[2] + e[2] * .34, .1, C.steel); s.lathe(q[0] + e[0] * .34, q[1] + .34 * e[1], q[2] + e[2] * .34, [[0, -.03], [.21, -.03], [.21, .04], [0, .04]], C.red, { seg: 14 }) }
  s.chunk('heap'); const y = ground(HEAP.x, HEAP.z)
  s.lathe(HEAP.x, y - .1, HEAP.z, [[HEAP.r, 0], [HEAP.r * .82, .5], [HEAP.r * .5, 1.5], [HEAP.r * .2, 2.1], [0, HEAP.h]], SULFUR, { seg: 28 }); s.post(HEAP.x, HEAP.z, HEAP.r, y - 1, y + HEAP.h - .1, { fall: [[0, 0], [HEAP.r * .2, .2], [HEAP.r * .5, .8], [HEAP.r * .82, 1.8], [HEAP.r, 2.3]] }); s.lamp(HEAP.x + 5, y + 4.5, HEAP.z + 4, 'sodium', 2.4); s.bar(HEAP.x + 5, y, HEAP.z + 4, HEAP.x + 5, y + 4.5, HEAP.z + 4, .1, C.steel)
  s.sign('SVAVEL\nLANDA MJUKT', HEAP.x + 5, y + 2, HEAP.z + 4.1, 1.5, .6, 0, { ...YELLOW, double: true })
  s.sign('GENVÄG NER\nNYSMORD\n/Nattskiftet', T.x + 1.7, 59.1, T.z + 1.9, .9, .55, PI * .25, { ...NOTE, double: true }); s.spot('rutsch', T.x + .5, 57, T.z + 2, 'Åk rör', 1.3, { clue: true })
}
function bowling(s) {
  const { x, z, l, half: w, high: h, stand } = LANE, y = ground(x, z)
  s.chunk('bowling', { near: 220 })
  s.box(x + l / 2 - .5, y - .3, z, l + 1, .32, w * 2, paint(0xb58a56, .6)); s.floor(x - 1, z - w, x + l, z + w, y + .02, { draw: false })
  for (let k = 0; k < 7; k++) s.box(x + 6, y + .02, z - w + .35 + k * .5, .5, .01, .08, C.dark, { fine: true })
  for (const e of [-1, 1]) { s.box(x + l / 2 - .5, y - .1, z + e * (w + .42), l + 1, .14, .8, C.dark); s.box(x + l / 2 - .5, y, z + e * (w + .92), l + 1, .34, .2, C.yellow, { solid: true }) }
  // the ramp: a deck to stand on, a slope down to the lane, steps up behind it
  s.floor(x - 5.4, z - w, x - 1.7, z + w, y + h, { see: false, p: WOOD, rail: { n: true, s: true } }); s.box(x - 3.55, y, z, 3.7, h - .1, w * 2, DARKWOOD); s.stairs(x - 7.8, z, x - 5.4, z, y, y + h, 1.6)
  s.bar(x - 1.7, y + h - .06, z, x + .4, y - .02, z, w * 2, C.steel, { h: .1 }); s.wall(x - 1.6, z, .1, w * 2, y, y + h + 1.05)
  // the barrels that wait, and the wall at the end with the scores
  for (let k = 0; k < 6; k++) s.lathe(x - 5 + (k % 3) * .7, y + h + (k > 2 ? .62 : 0) + .3, z - w + .5, [[0, -.44], [.3, -.44], [.3, .44], [0, .44]], [C.red, C.blue, C.green2][k % 3], { seg: 12, axis: 'z' })
  s.box(x + l + 1.2, y, z, .4, 5, 9, paint(0x54605a, .2), { solid: true }); s.box(x + l + .4, y, z, .5, .9, w * 2, C.black); for (const e of [-3.6, 3.6]) s.lamp(x + l, y + 5.2, z + e, 'cold', 2); for (const e of [6, 14, 22]) { s.bar(x + e, y, z - 3.4, x + e, y + 4, z - 3.4, .08, C.steel); s.bar(x + e, y + 4, z - 3.4, x + e, y + 4, z - 1, .06, C.steel); s.lamp(x + e, y + 3.9, z - 1, 'sodium', 1.8) }
  s.sign('NATTSKIFTETS BOWLING', x - 3.6, y + h + 2.6, z - w - .1, 3.4, .5, 0, { ...GREEN, double: true }); for (const e of [-5.3, -1.9]) s.bar(x + e, y + h, z - w - .1, x + e, y + h + 2.9, z - w - .1, .07, C.steel)
  s.spot('bowla', x + stand - .2, y + h, z, 'Rulla ett fat', 1.6)
}
function drums(s) {
  s.chunk('drumsigns', { near: 200 })
  DRUMS_AT.forEach((t, i) => { const y = .05; s.sign(['DO', 'RE', 'MI', 'FA', 'SO', 'LA'][i], t.x, y + 3.2, t.z + t.r + .06, 1.5, .8, 0, YELLOW); s.spot('cistern', t.x, 0, t.z, 'Slå', t.r + 1.9, { clue: true, n: i }) })
  const { x, z } = SPEAKER, y = ground(x, z); s.lathe(x, y, z, [[.1, 0], [.07, 5]], C.steel, { seg: 8 }); s.post(x, z, .14, y, y + 5); for (const a of [0, 1, 2, 3]) s.at(x, y + 4.6, z, a, () => s.lathe(.3, 0, 0, [[.05, -.2], [.12, 0], [.34, .3]], C.alu, { seg: 14, axis: 'x' })); s.lamp(x, y + 3.6, z + .3, 'warm', .8); s.sign('HÖGTALARE 4\nTRYCK FÖR MUSIK', x, y + 1.5, z + .13, .8, .4, 0, GREEN); s.spot('hogtalare', x, y, z + .5, 'Lyssna', 1.7, { clue: true })
}
function cat(s) {
  s.chunk('cat', { near: 160 })
  // what she lies on: a warm pipe box, a stack of pallets, a transformer that hums
  HIDES.forEach((h, i) => { const y = ground(h.x, h.z); s.box(h.x, y, h.z, 1.5, h.y, 1, i === 1 ? WOOD : i ? C.green2 : C.alu2, { solid: true }); if (i === 1) for (let k = 1; k < 6; k++) s.box(h.x, y + k * .21, h.z, 1.54, .04, 1.04, DARKWOOD); s.lamp(h.x + .4, y + 2.6, h.z + .8, 'warm', .8); s.bar(h.x + .9, y, h.z + .8, h.x + .9, y + 2.6, h.z + .8, .05, C.steel); s.spot('katt', h.x, y, h.z, 'Locka på Bensa', 2.2, { clue: true, n: i }) })
  const { x, z } = CAT_BED, y = ground(x, z); s.lathe(x, y + .02, z, [[0, .06], [.3, .06], [.36, .2], [.44, .2], [.46, 0]], WOOD, { seg: 18 }); s.lathe(x, y + .02, z, [[.36, .2], [.34, .04], [0, .04]], WOOD, { seg: 18 }); s.lathe(x, y + .06, z, [[0, .05], [.28, .05], [.32, 0]], C.red, { seg: 16 }); s.sign('BENSA', x, y + .5, z - .5, .6, .2, 0, NOTE); s.bar(x, y, z - .52, x, y + .5, z - .52, .04, WOOD); s.lamp(x, y + 2, z, 'warm', .6, { body: false }); s.spot('korg', x, y, z, 'Lägg ner Bensa', 2, {})
  for (const p of POSTERS) { const g = ground(p.x, p.z); s.bar(p.x, g, p.z, p.x, g + 1.9, p.z, .07, DARKWOOD); s.spot('affisch', p.x + sin(p.a) * .5, g, p.z + cos(p.a) * .5, 'Läs', 1.8, { clue: true }) }
}
// the tank with the sauna in it, in place of the plain one
function sauna(s) {
  const { x, z, r, h, room, door } = SAUNA, y = .05, N = 28, at = k => { const a = door + (k - .5) / N * TAU; return [x + cos(a) * r, z + sin(a) * r] }
  s.chunk('sauna').rust(true)
  for (let k = 0; k < N; k++) {
    const [ax, az] = at(k), [bx, bz] = at(k + 1), gap = k === 0, y0 = gap ? 2.15 : 0
    s.bar(ax, y + (y0 + h) / 2, az, bx, y + (y0 + h) / 2, bz, .12, C.white, { h: h - y0 }); if (!gap) s.line(ax, az, bx, bz, -1, h, .1)
  }
  s.lathe(x, y + h, z, [[r + .1, 0], [r * .5, .8], [0, 1.1]], C.white, { seg: 28 }); s.rust(false); s.post(x, z, r + .1, y + h - .1, y + h + 1.1, { fall: [[0, 0], [r * .5, .3], [r + .1, 1.1]] })
  s.chunk('saunaroom', { near: 45 })
  // panelled inside: a low ceiling, floor boards, two rows of benches round the back, and the stove
  s.box(x, 0, z, r * 1.9, .06, r * 1.4, WOOD); s.box(x, 0, z, r * 1.3, .06, r * 1.9, WOOD); s.lathe(x, room, z, [[r - .08, 0], [0, 0]], WOOD, { seg: 24 }); s.lathe(x, room + .02, z, [[0, 0], [r - .08, 0]], WOOD, { seg: 24 })
  for (let k = 1; k < N; k++) { const [ax, az] = at(k), [bx, bz] = at(k + 1), f = (r - .22) / r, i = v => [x + (v[0] - x) * f, z + (v[1] - z) * f], A = i([ax, az]), B = i([bx, bz]); s.bar(A[0], room / 2, A[1], B[0], room / 2, B[1], .05, k % 2 ? WOOD : paint(0xa87f52, .15), { h: room }) }
  for (const [d, b] of [[2.3, .45], [1.25, .9]]) { s.floor(x - 4.2, z - r + d - .6, x + 4.2, z - r + d + .5, b, { see: false, p: WOOD, rail: null }); s.box(x, 0, z - r + d + .45, 8.4, b - .1, .06, DARKWOOD) }
  s.box(x + 3.4, .06, z + 1.6, 1.1, 1, 1.1, C.black, { solid: true }); for (let k = 0; k < 16; k++) s.lathe(x + 3 + (k % 4) * .27, 1.02 + (k * 7 % 5) * .03, z + 1.2 + (k >> 2) * .27, [[0, 0], [.13, .06], [.1, .18], [0, .22]], paint(0x55524e, .1), { seg: 6 }); s.box(x + 3.4, .3, z + 2.16, .5, .3, .04, C.hot); s.lamp(x + 3.4, .7, z + 2.5, 'ember', 2.2, { body: false }); s.lamp(x - 3, 2.5, z - 1, 'warm', 1.5); s.lamp(x + 1.5, 2.6, z - 3.4, 'warm', 1.2)
  s.lathe(x + 2.3, .06, z + 1.7, [[.18, 0], [.22, .34], [.2, .34], [.17, .03], [0, .03]], WOOD, { seg: 14 }); s.steam(x + 3.4, 1.4, z + 1.6, .25, { rise: .5, size: .5 })
  s.sign('BADA LUGNT', x, 2.2, z - r + .4, 2.2, .36, 0, NOTE)
  s.box(x + .95, 1.9, z + r + .16, .1, .1, .3, C.steel); s.lamp(x, 2.9, z + r + .6, 'ember', 1.6); s.sign('CISTERN 35\nTOM. VERKLIGEN.', x + 2.2, 1.7, z + r - .1, 1.5, .5, .32, RED); s.line(x - 1, z + r + .12, x + 1, z + r + .12, 40, 41)
  s.spot('bastu', x, 0, z + r + .7, 'Knacka', 1.7, { clue: true }); s.spot('loyly', x + 2.6, .06, z + 1.9, 'Basta', 1.6, { clue: true })
}
export function saunaThing(s, id) {
  if (id === 'handduk') { s.box(0, .9, 0, .5, .05, .06, WOOD); s.box(0, .35, .03, .42, .58, .03, TOWEL); for (const y of [.45, .52]) s.box(0, y, .047, .42, .03, .004, C.naste); for (const e of [-.24, .24]) s.bar(e, 0, 0, e, .95, 0, .03, WOOD) }
  if (id === 'skopa') { s.lathe(0, .02, 0, [[0, .01], [.09, .01], [.12, .12], [.1, .12], [.08, .03], [0, .03]], C.alu2, { seg: 14 }); s.bar(.1, .1, 0, .52, .2, 0, .025, WOOD) }
  if (id === 'vihta') { s.bar(0, .05, 0, .34, .12, 0, .05, DARKWOOD); for (let k = 0; k < 40; k++) { const a = k * 2.4, r = .04 + (k % 7) * .02; s.leaf(-.05 - (k % 9) * .045, .12 + sin(a) * r, cos(a) * r, a, sin(a) * .8, .13, .07, BIRCH) } }
}
function safety(s) {
  s.chunk('safety', { near: 200 })
  { const { x, z } = VEST, y = ground(x, z); s.bar(x, y, z, x, y + 1.9, z, .08, DARKWOOD); s.sign('SKYDDSINSPEKTÖR SÖKES', x, y + 2.05, z + .06, 1.5, .28, 0, YELLOW); s.lamp(x, y + 2.5, z + .5, 'warm', .8, { body: false }); s.spot('vast', x, y, z + .4, 'Ta på västen', 1.7, { clue: true }) }
  { const { x, z } = REPORT, y = ground(x, z); s.box(x, y + .9, z, .5, .6, .4, C.red); s.bar(x, y, z, x, y + .9, z, .1, C.dark); s.post(x, z, .25, y, y + 1.5); s.sign('AVVIKELSER', x, y + 1.35, z + .21, .46, .12, 0, NOTE); s.box(x, y + 1.2, z + .205, .3, .03, .01, C.black); s.lamp(x, y + 2.3, z + .5, 'warm', .8, { body: false }); s.spot('rapport', x, y, z + .4, 'Lämna in rapporten', 1.7, { clue: true }) }
  const F = {
    // a fire extinguisher as a doorstop's work: holding up a door by itself
    slackare() { s.box(0, 0, 0, 1, 2.1, .06, C.green); s.bar(-.55, 0, 0, -.55, 2.2, 0, .08, C.dark); s.lathe(.55, 0, .28, [[.09, 0], [.09, .5], [.03, .56], [.03, .62], [0, .62]], C.red, { seg: 12 }); s.wall(0, 0, 1.1, .16, 0, 2.1); s.sign('BRANDDÖRR\nHÅLLS STÄNGD', 0, 1.5, .045, .7, .3, 0, RED) },
    // an emergency exit painted on a wall that goes nowhere
    nodutgang() { s.box(0, 0, 0, 3, 2.8, .3, C.brick, { solid: true }); s.sign('NÖDUTGÅNG', 0, 2.4, .17, 1.5, .34, 0, { ...GREEN, glow: 1 }); s.sign(' ', 0, 1.05, .17, .95, 2, 0, { bg: '#d9d4c2', fg: '#000', glow: .2 }); s.sign('◦', .3, 1.05, .18, .15, .15, 0, NOTE) },
    grill() { s.lathe(0, 0, 0, [[.05, .4], [.28, .62], [.3, .8], [0, .8]], C.black, { seg: 14 }); for (const a of [0, 2.1, 4.2]) s.bar(cos(a) * .3, 0, sin(a) * .3, 0, .5, 0, .03, C.dark); s.lathe(0, .8, 0, [[0, .01], [.26, .02]], C.ember, { seg: 12 }); for (const e of [-.1, 0, .1]) s.bar(-.1, .86, e, .1, .86, e, .035, C.red); s.lamp(0, 1.1, 0, 'ember', 1); s.lathe(.9, 0, .1, [[.2, 0], [.2, .55], [.06, .62], [.06, .7], [0, .7]], C.white, { seg: 12 }); s.sign('GASOL', .9, .35, .31, .3, .12, 0, RED); s.sign('ÖPPEN ELD\nFÖRBJUDEN', -.9, 1.5, 0, .8, .45, 0, { ...RED, double: true }); s.bar(-.9, 0, -.02, -.9, 1.3, -.02, .05, C.dark) },
    studsmatta() { s.lathe(0, .7, 0, [[1.5, 0], [0, 0]], C.black, { seg: 24 }); s.ring(0, .7, 0, 1.55, .12, C.blue, { seg: 24 }); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; s.bar(cos(a) * 1.5, 0, sin(a) * 1.5, cos(a) * 1.5, .7, sin(a) * 1.5, .05, C.alu2) } s.post(0, 0, 1.6, 0, .8); s.sign('FALLSKYDD', 0, 1.7, -1.8, 1.3, .35, 0, { ...YELLOW, double: true }); s.bar(0, 0, -1.8, 0, 1.6, -1.8, .06, C.dark) },
    // a ladder on a chair on a cart
    stege() { s.box(0, .25, 0, 1.3, .08, .8, WOOD); for (const [a, b] of [[-.5, -.4], [.5, -.4], [-.5, .4], [.5, .4]]) s.lathe(a, .13, b, [[0, -.04], [.13, -.04], [.13, .04], [0, .04]], C.black, { seg: 10, axis: 'z' }); s.box(0, .7, 0, .5, .05, .5, WOOD); for (const [a, b] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) s.bar(a, .3, b, a, .72, b, .05, WOOD); s.box(0, .75, -.22, .5, .5, .04, WOOD); for (const e of [-.18, .18]) s.bar(e, .75, .1, e + .15, 4.4, -.2, .05, C.alu); for (let k = 0; k < 11; k++) s.bar(-.18 + k * .0137, 1 + k * .32, .1 - k * .027, .18 + k * .0137, 1 + k * .32, .1 - k * .027, .035, C.alu); s.wall(0, 0, 1.3, .8, 0, .33); s.wall(0, 0, .5, .5, 0, .75) },
    badring() { s.lathe(0, .02, 0, [[0, 0], [1.6, 0]], paint(0x0d0f12, 1), { seg: 22 }); s.ring(.2, .12, .1, .36, .2, C.orange, { seg: 18 }); s.lathe(.75, .2, -.4, [[0, 0], [.12, .05], [.12, .15], [0, .22]], C.yellow, { seg: 10 }); s.box(.9, .33, -.4, .1, .04, .06, C.orange); s.sign('BAD PÅ EGEN RISK', 0, 1.3, -1.7, 1.4, .35, 0, { bg: '#2f69a3', fg: '#ffffff', glow: .5, double: true }); s.bar(0, 0, -1.7, 0, 1.2, -1.7, .06, C.dark) },
    // a toaster on a gas pipe, its lead in a puddle
    brodrost() { s.pipe([[-1.2, 0, 0], [-1.2, .8, 0], [1.2, .8, 0], [1.2, 0, 0]], .13, C.yellow); s.rbox(0, .93, 0, .36, .22, .2, .05, C.alu); for (const e of [-.05, .05]) s.box(0, 1.12, e, .22, .1, .02, WOOD); s.bar(.18, .98, 0, .5, .02, .5, .02, C.black); s.lathe(.6, .02, .7, [[0, 0], [.6, 0]], paint(0x26343c, 1), { seg: 16 }); s.box(.6, .03, .7, .3, .05, .12, PLASTIC); s.sign('GAS', -.7, .8, .15, .4, .16, 0, RED); s.wall(0, 0, 2.6, .3, 0, 1) },
    hangmatta() { for (const e of [-1.7, 1.7]) { s.lathe(e, 0, 0, [[.12, 0], [.12, 2]], C.red, { seg: 10 }); s.post(e, 0, .14, 0, 2); s.valve(e, 1.8, 0, .12, C.dark, 'y') } for (let k = 0; k < 12; k++) { const f = t => [-1.6 + 3.2 * t, 1.5 - sin(t * PI) * .7, 0]; s.bar(...f(k / 12), ...f((k + 1) / 12), k > 1 && k < 10 ? .75 : .1, k % 2 ? C.naste : C.white, { h: .04 }) } s.sign('SJÄLVSTÄNGANDE VENTIL', 0, 2, 0, 1.6, .24, 0, { ...NOTE, double: true }) },
    dagar() { for (const e of [-1.2, 1.2]) s.bar(e, 0, 0, e, 2.6, 0, .1, C.steel); s.box(0, 1, 0, 2.6, 1.6, .08, C.naste, { solid: true }); s.sign('DAGAR UTAN OLYCKA', 0, 2.3, .05, 2.3, .3, 0, GREEN); s.sign('0', 0, 1.65, .05, 1, .9, 0, { ...NOTE, glow: .8 }); s.sign('REKORD: 1', 0, 1.14, .05, 1, .2, 0, GREEN); s.bar(.6, 0, .5, 1.1, 2, .1, .06, WOOD) },
    // drums stood on end like dominoes, and a chair on top
    domino() { for (let k = 0; k < 5; k++) for (let y = 0; y < (k === 2 ? 3 : 1 + (k % 2)); y++) s.lathe((k - 2) * .72 + y * .07 * (k % 2 ? 1 : -1), y * .9, y * .05, [[.29, 0], [.29, .88], [0, .85]], [C.red, C.blue, C.iron][(k + y) % 3], { seg: 12 }); s.box(-.05, 2.7 + .42, .1, .42, .04, .42, WOOD); for (const [a, b] of [[-.2, -.1], [.12, -.1], [-.2, .28], [.12, .28]]) s.bar(a, 2.68, b, a, 3.12, b, .04, WOOD); s.box(-.05, 3.14, -.1, .42, .45, .04, WOOD); s.wall(0, 0, 3.6, .7, 0, 2); s.sign('RASTPLATS', 0, .5, .62, .9, .25, 0, NOTE) },
  }
  for (const f of FAULTS) s.at(f.x, ground(f.x, f.z), f.z, Math.round(f.a / (PI / 2)), () => { F[f.id](); s.lamp(1.4, 3.2, 1.6, 'warm', .9, { body: false }) })
}
function perches(s) {
  s.chunk('perches', { near: 300 })
  for (const b of BIRDS) for (const [x, z, h] of b.at) {
    const g = ground(x, z)
    if (h < 20) { s.lathe(x, g - .3, z, [[.13, 0], [.09, h + .3]], DARKWOOD, { seg: 8 }); s.post(x, z, .16, g, g + h); s.bar(x - .5, g + h - .06, z, x + .5, g + h - .06, z, .09, DARKWOOD); s.box(x, g + h - 1.1, z + .2, .4, .5, .3, WOOD); s.lathe(x, g + h - .84, z + .36, [[0, 0], [.08, 0]], C.black, { seg: 10, axis: 'z' }) }
    if (b.id === 'havsorn') { for (let k = 0; k < 34; k++) { const a = k * 2.4, r = .75 + (k % 5) * .1; s.bar(x + cos(a) * r, g + h - .55 + (k % 7) * .08, z + sin(a) * r, x + cos(a + 1.1) * r, g + h - .5 + (k % 6) * .09, z + sin(a + 1.1) * r, .06, k % 3 ? DARKWOOD : WOOD) } for (const e of [-.16, .14]) s.lathe(x + e, g + h - .2, z + e * .6, [[0, 0], [.09, .06], [.08, .16], [0, .2]], PAPER, { seg: 8 }) }
  }
}
// the gap in the railings where the lift stops, and where the pipe starts (before anything is built)
export function sideOpenings(s) { s.open(LIFT.x, T.z + 2.5, LIFT.top, 1.4); s.open(T.x, T.z + 2.5, 57, 1.4) }
export function sideSite(s) {
  // (where nothing may grow: the bowling lane, before the board, the sauna's door and round the cat's hiding places)
  const L = LANE, B = RACE_BOARD, T = SAUNA; s.bare = [[L.x - 9, L.x + L.l + 3, L.z - 5, L.z + 5], [B.x - 4, B.x + 4, B.z - 2, B.z + 7], [T.x - T.r - 4, T.x + T.r + 4, T.z - T.r - 4, T.z + T.r + 8], ...BIRDS.slice(1, 3).flatMap(b => b.at.map(([x, z]) => [x - 5, x + 5, z - 4, z + 13])), ...[...HIDES, CAT_BED].map(h => [h.x - 3, h.x + 3, h.z - 3, h.z + 3])]
  archive(s); tower(s); coffee(s); valves(s); race(s); slide(s); bowling(s); drums(s); cat(s); sauna(s); safety(s); perches(s)
}
export { CONE, GOLD, GREASE }
