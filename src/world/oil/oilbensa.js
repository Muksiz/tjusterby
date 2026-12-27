// Sköldvik refinery from the inside, only for the story's first mission: where Bensa the cat goes with the player's film roll
// (story/bensa.js the rules, story/bensaworld.js what moves). From the foot of the stairs after the warehouse's bridge along a
// warm pipe, to a row of barrels, over the oil tanks up on one by the shore, and to the night shift's break spot far from the
// main gate, where her owner sits. Her way is walked by the player too, on the ground beside or behind her. Built by oilplan.js
// buildSteps({ story: true }) only. No DOM, no three.js (tests/bensa.test.js).
import { GUARD, NASTE_CSS } from '../refineryplan.js'
import { CRUDE_STAIRS } from './oilcrude.js'
import { GATE_AT, X, hill, lift, onRoad, storyIs } from './oilground.js'
import { PAINT as C, paint } from './oilkit.js'

const { sin, cos, PI, hypot, max, round } = Math
const WOOD = paint(0x9a7248, .15), DARKWOOD = paint(0x6b4a2e, .15), WOOL = paint(0xd9c27a, .1), LAGGED = paint(0xb9c0c2, .6), BREAD = paint(0x6b4226, .1), HERRING = paint(0xaebcc4, .7), PLATE = paint(0xf0efe8, .5), COFFEE = paint(0x24140c, .9)
const NASTE = { bg: NASTE_CSS, fg: '#ffffff', glow: .7 }, NOTE = { bg: '#f4f0e2', fg: '#2a2620', glow: .35 }
export const floorAt = (x, z) => lift(x, z) + hill(x, z)

// ---------- where she is met ----------
// at the foot of the stairs, washing her paw
export const THEFT = { x: CRUDE_STAIRS.x - 2.6, z: CRUDE_STAIRS.z + 3.1 }
// the posters that tell who she is, on the player's way: a: which way each is turned
export const POSTERS = [{ x: -176.6, z: 374.4, a: 0 }, { x: -168.6, z: 160.6, a: PI / 2 }, { x: 226.5, z: 16, a: -PI / 2 }, { x: 112, z: 75.6, a: 0 }]

// ---------- the pipe ----------
// a warm one on brackets outside the rack, above what crosses there: [x, z, how high its middle is over the ground]
export const PIPE_R = .24
export const PIPE = [[246.5, -30, .1], [237, -30, 6.35], [199.4, -30, 6.35], [199.4, -92, 6.35], [199.4, -101.5, .1]]

// ---------- the barrels ----------
export const BARREL = { r: .32, h: .92 }
export const BARRELS = Array.from({ length: 7 }, (_, i) => ({ x: 229.2 + i * 1.5, z: -140 + (i % 2) * .5 }))

// ---------- the tank by the shore ----------
// T-109: its middle, the gallery round its rim (r, y) and the winding stairs up to it (a0, turn: angles; y0, y1); she sits at
// angle `sits` of the rim and jumps from there into the heap
export const TANK = { x: 224.4, z: -358.8, r: 13.85, y: 20.26, stairs: { r: 15.08, a0: 1.7, turn: 1.504, y0: 3.45 }, sits: 1 }
const round_ = (a, r) => ({ x: TANK.x + cos(a) * r, z: TANK.z + sin(a) * r })
export const RIM = { ...round_(TANK.sits, TANK.r + .45), y: TANK.y }
export const HEAP = { ...round_(TANK.sits, 20.2), r: 1.9, h: 1.1 }

// ---------- the break spot ----------
// the table (coffee and sandwich on it), where the sandwich is put down, and the crates she sits on out of reach
export const TABLE = { x: 155, z: -201.1, top: .74 }
export const PLATE_AT = { x: 158.6, z: -202 }
export const CRATES = { x: 164.6, z: -201.4, h: 1.75 }

// ---------- home ----------
// the guards' house on the island between the main gate's lanes (oilsheds.js guards): its middle and its floor. In there her owner on his
// chair, facing its door, which is to the west; her basket under the desk beside him; and where one stands before him
export const GATE_HOUSE = { x: X(GUARD.x), y: .2, z: GATE_AT.z }
export const OWNER = { x: GATE_HOUSE.x + 2.3, z: GATE_HOUSE.z, y: GATE_HOUSE.y, a: -PI / 2, r: .4 }
export const BED = { x: GATE_HOUSE.x + .9, z: GATE_HOUSE.z - .95, y: GATE_HOUSE.y }
export const BY_OWNER = { x: OWNER.x - 1.5, z: OWNER.z, y: null, r: .6 }
// how one drives home from (x, z): the next corner to make for (roads 3 and 2 and the avenue)
export function homeward(x, z) {
  if (z > -30 || x < 20) return x > 20 || z > -30 ? OWNER : { x: -40, z: -6 }
  return x > 52 && z < -60 ? { x: 35, z: -210 } : { x: 35, z: -6 }
}

// ---------- her way ----------
// The four stretches she runs, each named by where it leads: points { x, y, z }, with stop: she waits there till the player has almost
// caught up; leap: she jumps to it from the one before, so many metres up in between; pipe: she balances there
const at = (x, z, more = {}) => ({ x, z, y: floorAt(x, z), ...more }), on = ([x, z, h], more = {}) => ({ x, z, y: lift(x, z) + h + PIPE_R, pipe: true, ...more })
// (as seldom a point as the ground allows: over a slope it follows it)
function along(pts) {
  const out = [pts[0]]
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = hypot(b.x - a.x, b.z - a.z), n = b.leap || b.y !== undefined && b.up ? 1 : max(1, round(l / 3))
    for (let k = 1; k < n; k++) { const x = a.x + (b.x - a.x) * k / n, z = a.z + (b.z - a.z) * k / n; out.push(b.pipe && a.pipe ? { x, z, y: a.y - lift(a.x, a.z) + (b.y - lift(b.x, b.z) - a.y + lift(a.x, a.z)) * k / n + lift(x, z), pipe: true } : { x, z, y: floorAt(x, z) }) }
    out.push(b)
  }
  return out
}
// (kept: the ground is another in the story)
const made = new Map()
export function legs() {
  if (made.has(storyIs())) return made.get(storyIs())
  const { stairs: S } = TANK, N = 14, up = Array.from({ length: N + 1 }, (_, k) => ({ ...round_(S.a0 + S.turn * k / N, S.r), y: S.y0 + (TANK.y - S.y0) * k / N, up: true }))
  const top = S.a0 + S.turn, M = 12, rim = Array.from({ length: M + 1 }, (_, k) => ({ ...round_(top + (TANK.sits - top) * k / M, TANK.r), y: TANK.y, up: true }))
  const [p0, p1, p2, p3, p4] = PIPE
  const all = {
    ror: along([at(THEFT.x, THEFT.z), at(250, -30.6), on(p0), on(p1), on([222, -30, p1[2]], { stop: true }), on(p2, { stop: true }), on([199.4, -58, p2[2]], { stop: true }), on(p3, { stop: true })]),
    fat: along([on(p3), on(p4), at(199.6, -105), at(204.6, -110.9), at(226, -131), at(233, -136.4)]),
    tank: along([at(234, -142), at(233.6, -156.4), at(233.6, -163, { leap: 1.9 }), at(240, -163.2), at(246.8, -166.2), at(251.4, -172), at(252.6, -179), at(251.6, -186), at(247, -194), at(240, -196.4), at(239.6, -202, { leap: 1.9 }), at(239.6, -246.9, { stop: true }), at(246.6, -253), at(247.6, -273.9), at(247.6, -337), at(248.4, -340.9), at(242, -340.4, { leap: 1.9 }), at(238, -338), at(230, -338.4), ...up, ...rim, { ...RIM, up: true }]),
    macka: along([{ ...RIM }, at(HEAP.x, HEAP.z, { y: floorAt(HEAP.x, HEAP.z) + HEAP.h * .6, leap: 2.2 }), at(231, -337.6, { leap: .5 }), at(210, -336), at(200.4, -336, { leap: 1.9 }), at(202.4, -312), at(201.4, -275), at(201.4, -266), at(202.4, -252), at(187.6, -228.4, { stop: true }), at(172, -209), at(CRATES.x + 1.6, CRATES.z - 1.4), at(CRATES.x, CRATES.z, { y: floorAt(CRATES.x, CRATES.z) + CRATES.h, leap: .5 })]),
  }
  made.set(storyIs(), all)
  return all
}

// ---------- built ----------
const PAD = .02
export function openBarrel(s) {
  const { r, h } = BARREL
  s.lathe(0, 0, 0, [[0, .02], [r, .02], [r, h * .33], [r + .016, h * .35], [r, h * .37], [r, h * .64], [r + .016, h * .66], [r, h * .68], [r, h], [r - .025, h], [r - .025, .06], [0, .06]], paint(0x2f5f8f, .35), { seg: 20 })
  s.lathe(0, 0, 0, [[r + .004, h * .42], [r + .004, h * .58]], C.yellow, { seg: 20, fine: true })
}
export function sandwich(s) {
  s.rbox(0, 0, 0, .15, .02, .1, .008, BREAD, { n: 1 })
  for (const e of [-1, 0, 1]) s.rbox(e * .042, .018, 0, .032, .016, .085, .007, HERRING, { n: 1 })
  for (const e of [-.5, .5]) s.lathe(e * .05, .034, e * .03, [[.017, 0], [.013, .006], [.008, 0]], paint(0xe8dbe6, .4), { seg: 10 })
}
// Bensa's basket, for one or both of them
function basket(s, x, y, z) {
  s.lathe(x, y + PAD, z, [[0, .06], [.3, .06], [.36, .2], [.44, .2], [.46, 0]], WOOD, { seg: 18 }); s.lathe(x, y + PAD, z, [[.36, .2], [.34, .04], [0, .04]], WOOD, { seg: 18 }); s.lathe(x, y + .06, z, [[0, .05], [.28, .05], [.32, 0]], C.red, { seg: 16 })
}
export function bensaSite(s) {
  s.chunk('bensa-ror', { near: 260 })
  s.pipe(PIPE.map(([x, z, h]) => [x, h, z]), PIPE_R, LAGGED, { seg: 12 })
  for (let i = 1; i < PIPE.length; i++) {
    const [ax, az, ah] = PIPE[i - 1], [bx, bz, bh] = PIPE[i], l = hypot(bx - ax, bz - az), n = round(l / 8)
    // (its bands, and a post under it every eight metres, but never in a road)
    for (let k = 0; k <= round(l / 2.4); k++) { const t = k / round(l / 2.4), x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (ah === bh) s.lathe(x, ah, z, [[PIPE_R + .012, -.04], [PIPE_R + .012, .04]], C.alu2, { seg: 12, axis: ax === bx ? 'z' : 'x', fine: true }) }
    if (ah === bh) for (let k = 0; k < n; k++) { const t = (k + .5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (onRoad(x, z, .5)) continue; s.bar(x, 0, z, x, ah - PIPE_R, z, .16, C.steel); s.post(x, z, .1, 0, ah - PIPE_R) }
  }
  for (const [x, z] of [PIPE[0], PIPE[4]]) { s.box(x, -.3, z, 1, .55, 1, C.conc); s.wall(x, z, 1, 1, 0, .4) }

  s.chunk('bensa-fat', { near: 160 })
  { const x = (BARRELS[0].x + BARRELS[6].x) / 2, z = BARRELS[0].z; s.box(x, -.3, z + .25, 11.4, .32, 2.2, C.conc); for (const e of [-5.9, 5.9]) { s.bar(x + e, 0, z - 1.7, x + e, 3.3, z - 1.7, .08, C.steel); s.post(x + e, z - 1.7, .08, 0, 3.3); s.bar(x + e, 3.3, z - 1.7, x + e, 3.3, z - .7, .06, C.steel); s.lamp(x + e, 3.2, z - .7, 'warm', 1.5) } s.sign('TOMFAT', x, 1.9, z - 1.7, 1.6, .4, 0, { ...NASTE, double: true }); for (const e of [-.7, .7]) s.bar(x + e, 0, z - 1.7, x + e, 2.1, z - 1.7, .05, C.steel) }
  BARRELS.forEach((b, i) => s.spot('fat', b.x, 0, b.z, 'Titta i fatet', 1.35, { clue: true, n: i }))

  s.chunk('bensa-tank', { near: 200 })
  // (old wool lagging, thrown there)
  s.lathe(HEAP.x, 0, HEAP.z, [[HEAP.r, 0], [HEAP.r * .86, HEAP.h * .45], [HEAP.r * .5, HEAP.h * .86], [0, HEAP.h]], WOOL, { seg: 16 }); s.post(HEAP.x, HEAP.z, HEAP.r * .9, 0, HEAP.h, { fall: [[0, 0], [HEAP.r * .5, HEAP.h * .14], [HEAP.r * .86, HEAP.h * .55]] })
  for (let k = 0; k < 9; k++) { const a = k * 2.4, r = HEAP.r * (.55 + (k % 3) * .22); s.rbox(HEAP.x + cos(a) * r, HEAP.h * (.62 - (k % 3) * .25), HEAP.z + sin(a) * r, .8, .22, .5, .1, k % 2 ? WOOL : paint(0xc7ad62, .1), { turn: a }) }

  s.chunk('bensa-rast', { near: 160 })
  { const { x, z, top } = TABLE
    s.box(x, -.3, z, 5.4, .32, 2.8, C.conc)
    for (const e of [-2.4, 2.4]) for (const q of [-1.1, 1.1]) { s.bar(x + e, 0, z + q, x + e, 2.7 - q * .12, z + q, .1, DARKWOOD); s.post(x + e, z + q, .08, 0, 2.7) }
    s.bar(x, 2.86, z - 1.5, x, 2.56, z + 1.5, 5.4, C.iron, { h: .06 }); s.wall(x, z, 5.4, 3, 2.6, 2.8)
    s.box(x, top - .05, z, 1.7, .05, .75, WOOD); for (const e of [-.7, .7]) s.box(x + e, 0, z, .08, top - .05, .6, DARKWOOD); s.wall(x, z, 1.7, .75, 0, top)
    for (const q of [-.78, .78]) { s.box(x, .4, z + q, 1.7, .05, .3, WOOD); for (const e of [-.65, .65]) s.box(x + e, 0, z + q, .06, .4, .26, DARKWOOD); s.wall(x, z + q, 1.7, .3, 0, .45) }
    // the coffee, still hot, an evening paper and a helmet: whoever sat here is soon back
    s.lathe(x - .35, top, z - .1, [[0, .004], [.032, .004], [.04, .09], [.037, .09], [.03, .012], [0, .012]], C.white, { seg: 16 }); s.lathe(x - .35, top + .075, z - .1, [[.036, 0], [0, 0]], COFFEE, { seg: 14 }); s.steam(x - .35, top + .1, z - .1, .16, { rise: .35, size: .16 })
    s.lathe(x + .12, top, z + .05, [[0, .004], [.09, .004], [.115, .016], [.112, .02], [.085, .009], [0, .009]], PLATE, { seg: 20 })
    s.rbox(x - .42, top, z + .17, .3, .01, .22, .004, paint(0xe8e4d6, .1), { n: 1, turn: .3 }); s.lathe(x + .62, top, z - .14, [[.15, 0], [.13, .08], [.08, .13], [0, .145]], C.yellow, { seg: 16 })
    s.bar(x, 2.66, z, x, 2.45, z, .03, C.dark); s.lamp(x, 2.4, z, 'warm', 2.2); s.sign('RASTPLATS NORD', x, 2.5, z - 1.52, 2.2, .3, 0, { ...NASTE, double: true })
    s.spot('macka', x + .12, 0, z, 'Ta sillmackan', 1.9, { clue: true }) }
  { const { x, z } = PLATE_AT; s.spot('laggmacka', x, 0, z, 'Lägg ner mackan', 1.7) }
  { const { x, z, h } = CRATES; for (const [dx, y, w, d, p] of [[-.35, 0, 1.1, 1, WOOD], [.75, 0, .9, .9, DARKWOOD], [0, .875, 1.1, 1, WOOD]]) { const k = h / 2; s.box(x + dx, y, z, w, k, d, p, { solid: true }); for (const t of [.12, .5, .88]) s.box(x + dx, y + k * t - .05, z, w + .04, .08, d + .04, p === WOOD ? DARKWOOD : WOOD, { fine: true }) } }

  s.chunk('bensa-hem', { near: 60 })
  { const { x, z, y } = OWNER, b = BED; for (const [dx, dz] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) s.bar(x + dx, y, z + dz, x + dx, y + .45, z + dz, .04, DARKWOOD); s.box(x, y + .42, z, .48, .05, .48, WOOD); s.box(x + .24, y + .5, z, .04, .55, .48, WOOD)
    basket(s, b.x, b.y, b.z); s.sign('BENSA', b.x - .1, b.y + .1, b.z + .475, .3, .1, 0, NOTE)
    s.spot('husse', x, y, z, 'Ge tillbaka Bensa', 2.2) }

  s.chunk('bensa-affisch', { near: 160 })
  for (const p of POSTERS) { const g = hill(p.x, p.z); s.bar(p.x, g, p.z, p.x, g + 1.9, p.z, .07, DARKWOOD); s.post(p.x, p.z, .07, g, g + 1.9); s.spot('affisch', p.x + sin(p.a) * .5, g, p.z + cos(p.a) * .5, 'Läs', 1.8, { clue: true }) }
  // (where nothing may grow)
  const bare = (x, z, r) => [x - r, x + r, z - r, z + r]
  s.bare = [...s.bare ?? [], bare(THEFT.x, THEFT.z, 3), [BARRELS[0].x - 3, BARRELS[6].x + 3, BARRELS[0].z - 5, BARRELS[0].z + 5], [TABLE.x - 5, CRATES.x + 3, TABLE.z - 3, TABLE.z + 3], ...POSTERS.map(p => bare(p.x, p.z, 2))]
}
