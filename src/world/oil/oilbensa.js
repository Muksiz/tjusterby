// Sköldvik refinery from the inside, only for the story's first mission: where Bensa the cat goes with the player's camera
// (story/bensa.js the rules, story/bensaworld.js what moves). From the bridge off warehouse 5's roof down the stairs of the
// distillation unit, on the ground to a row of barrels and on to some crates far from the main gate, where her owner sits; and the
// sandwich in the canteen's kitchen that wins her. All of her way is walked by the player too. Built by oilplan.js
// buildSteps({ story: true }) only. No DOM, no three.js (tests/bensa.test.js).
import { GUARD, NASTE_CSS } from '../refineryplan.js'
import { wayDown } from './oilcrude.js'
import { GATE_AT, HOUSES, X, hill, lift, storyIs } from './oilground.js'
import { PAINT as C, paint } from './oilkit.js'
import { at0 } from './oilrooms.js'
import { THEFT } from './oilstory.js'

const { sin, cos, PI, hypot, max, round } = Math
const WOOD = paint(0x9a7248, .15), DARKWOOD = paint(0x6b4a2e, .15), BREAD = paint(0x6b4226, .1), HERRING = paint(0xaebcc4, .7), PLATE = paint(0xf0efe8, .5, { room: 1 })
const NASTE = { bg: NASTE_CSS, fg: '#ffffff', glow: .7 }, NOTE = { bg: '#f4f0e2', fg: '#2a2620', glow: .35 }
export const floorAt = (x, z) => lift(x, z) + hill(x, z)

// ---------- the posters ----------
// the posters that tell who she is, on the player's way: a: which way each is turned
export const POSTERS = [{ x: -176.6, z: 374.4, a: 0 }, { x: -168.6, z: 160.6, a: PI / 2 }, { x: 226.5, z: 16, a: -PI / 2 }, { x: 112, z: 75.6, a: 0 }]

// ---------- the barrels ----------
export const BARREL = { r: .32, h: .92 }
export const BARRELS = Array.from({ length: 7 }, (_, i) => ({ x: 229.2 + i * 1.5, z: -140 + (i % 2) * .5 }))

// ---------- a tank by the shore ----------
// T-109, with its winding stairs: only the film Bensas dag has it (cinematics/bensas-day/refinery.js)
export const TANK = { x: 224.4, z: -358.8, r: 13.85, y: 20.26, stairs: { r: 15.08, a0: 1.7, turn: 1.504, y0: 3.45 }, sits: 1 }

// ---------- the crates, and the kitchen ----------
// the crates she sits on, hungry; and the sandwich on its plate in the canteen's kitchen (oilhalls.js), on the counter in the middle: y: the counter's top, floor: what one stands on, both with the lie of the land in them
export const CRATES = { x: 164.6, z: -201.4, h: 1.75 }
const COUNTER = .93
export const SANDWICH = { x: HOUSES.canteen.x - 4.15, z: HOUSES.canteen.z + 3.88, get floor() { return lift(this.x, this.z) + at0(0) }, get y() { return this.floor + COUNTER } }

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
// The two stretches she runs, each named by the state she is in meanwhile or after (story/bensa.js): points { x, y, z }, with stop: she
// waits there till the player has almost caught up; foot: the first of them on the ground; up: on the bridge or the stairs, not on the
// ground; leap: she jumps to it from the one before, so many metres up in between
const at = (x, z, more = {}) => ({ x, z, y: floorAt(x, z), ...more })
// (as seldom a point as the ground allows: over a slope it follows it)
function along(pts) {
  const out = [pts[0]]
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = hypot(b.x - a.x, b.z - a.z), n = b.leap || b.up ? 1 : max(1, round(l / 3))
    for (let k = 1; k < n; k++) out.push(at(a.x + (b.x - a.x) * k / n, a.z + (b.z - a.z) * k / n))
    out.push(b)
  }
  return out
}
// (kept: the ground is another in the story)
const made = new Map()
export function legs() {
  if (made.has(storyIs())) return made.get(storyIs())
  const down = wayDown().map(({ rest, ...p }, i, all) => ({ ...p, up: true, ...(rest ? { stop: true } : {}), ...(i === all.length - 1 ? { foot: true } : {}) }))
  const all = {
    flykt: along([{ ...THEFT, up: true }, ...down, at(248.1, -52.9), at(242.8, -54.4, { stop: true }), at(243.1, -79.4), at(241.1, -87.4, { stop: true }), at(237.2, -111.5, { stop: true }), at(233.1, -136.4)]),
    macka: along([at(234, -142), at(215.1, -158.4, { stop: true }), at(213.6, -177.4), at(212.6, -199.8, { stop: true }), at(188.1, -199.7, { stop: true }), at(175.6, -201.9), at(CRATES.x + 2, CRATES.z - 1.5), at(CRATES.x, CRATES.z, { y: floorAt(CRATES.x, CRATES.z) + CRATES.h, leap: .5 })]),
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
  s.chunk('bensa-fat', { near: 160 })
  { const x = (BARRELS[0].x + BARRELS[6].x) / 2, z = BARRELS[0].z; s.box(x, -.3, z + .25, 11.4, .32, 2.2, C.conc); for (const e of [-5.9, 5.9]) { s.bar(x + e, 0, z - 1.7, x + e, 3.3, z - 1.7, .08, C.steel); s.post(x + e, z - 1.7, .08, 0, 3.3); s.bar(x + e, 3.3, z - 1.7, x + e, 3.3, z - .7, .06, C.steel); s.lamp(x + e, 3.2, z - .7, 'warm', 1.5) } s.sign('TOMFAT', x, 1.9, z - 1.7, 1.6, .4, 0, { ...NASTE, double: true }); for (const e of [-.7, .7]) s.bar(x + e, 0, z - 1.7, x + e, 2.1, z - 1.7, .05, C.steel) }
  BARRELS.forEach((b, i) => s.spot('fat', b.x, 0, b.z, 'Titta i fatet', 1.35, { clue: true, n: i }))

  s.chunk('bensa-kok', { near: 30 })
  s.lathe(SANDWICH.x, at0(0) + COUNTER, SANDWICH.z, [[0, .004], [.09, .004], [.115, .016], [.112, .02], [.085, .009], [0, .009]], PLATE, { seg: 20 }); s.spot('macka', SANDWICH.x, at0(0), SANDWICH.z, 'Ta sillmackan', 1.9, { clue: true })

  s.chunk('bensa-lador', { near: 160 })
  { const { x, z, h } = CRATES; for (const [dx, y, w, d, p] of [[-.35, 0, 1.1, 1, WOOD], [.75, 0, .9, .9, DARKWOOD], [0, .875, 1.1, 1, WOOD]]) { const k = h / 2; s.box(x + dx, y, z, w, k, d, p, { solid: true }); for (const t of [.12, .5, .88]) s.box(x + dx, y + k * t - .05, z, w + .04, .08, d + .04, p === WOOD ? DARKWOOD : WOOD, { fine: true }) } s.spot('gemacka', x, 0, z, 'Ge Bensa sillmackan', 2.7, { clue: true }) }

  s.chunk('bensa-hem', { near: 60 })
  { const { x, z, y } = OWNER, b = BED; for (const [dx, dz] of [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]]) s.bar(x + dx, y, z + dz, x + dx, y + .45, z + dz, .04, DARKWOOD); s.box(x, y + .42, z, .48, .05, .48, WOOD); s.box(x + .24, y + .5, z, .04, .55, .48, WOOD)
    basket(s, b.x, b.y, b.z); s.sign('BENSA', b.x - .1, b.y + .1, b.z + .475, .3, .1, 0, NOTE)
    s.spot('husse', x, y, z, 'Ge tillbaka Bensa', 2.2) }

  s.chunk('bensa-affisch', { near: 160 })
  for (const p of POSTERS) { const g = hill(p.x, p.z); s.bar(p.x, g, p.z, p.x, g + 1.9, p.z, .07, DARKWOOD); s.post(p.x, p.z, .07, g, g + 1.9); s.spot('affisch', p.x + sin(p.a) * .5, g, p.z + cos(p.a) * .5, 'Läs', 1.8, { clue: true }) }
  // (where nothing may grow)
  const bare = (x, z, r) => [x - r, x + r, z - r, z + r]
  s.bare = [...s.bare ?? [], [BARRELS[0].x - 3, BARRELS[6].x + 3, BARRELS[0].z - 5, BARRELS[0].z + 5], bare(CRATES.x, CRATES.z, 3), ...POSTERS.map(p => bare(p.x, p.z, 2))]
}
