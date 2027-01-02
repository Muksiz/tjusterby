// The cabin on Emsalö: how one walks, jumps and climbs there. What stands in the way (walls, furniture, the yard's things)
// is read from the plan (cabinplan.js), and so are the floors; here is how high each thing is, and so what is jumped up on
// and over. It goes as in the player's house (home/homeplan.js): a jump takes one up on a table, a crouch in the air
// (legs.js HIGH_LEGS) up on what is chest high and over a railing, and one falls off an edge unhurt.
// No DOM, no three.js (tests/cabinjump.test.js, which also measures the models against the heights here).
import { HIGH_LEGS as LEGS, createLegs, legsFloor, legsPace, legsStep } from '../legs.js'
import { solidGrid } from '../walk.js'
import { carSlices } from '../home/homeplan.js'
import { CARS, HOME_LAYOUT } from '../home/homelayout.js'
import { BENCH, CUPBOARD, HIVE_SIGN, LAMPS } from './cabinclues.js'
import { BOUNDS, DECK, HEARTH, HOUSE, JETTY, LEAVES, OPENINGS, PORCH, ROOMS, SAUNA, STAIR, THINGS, UP, WATER, YARD, boxOf, ceilingAt, floorAt, groundAt, onStair, opening } from './cabinplan.js'

const clamp = (v, a, b) => v < a ? a : v > b ? b : v
const L = HOUSE.loft
export const WALKER = { eye: 1.64, r: .22, speed: 2.7, run: 4.8, step: .42 }
// How high a jump's feet may miss a top by, how far outside its edge one still stands on it, how far down one falls rather
// than steps, how far the eyes stay under a ceiling and under a lintel, how deep the rafters under the roof's slopes are,
// and the room over a top it takes to stand there crouched
const STEP_UP = .14, LEDGE = .2, FALL = .3, UNDER = .08, BROW = .12, RAFTER = .15, ROOM = WALKER.eye - LEGS.low + UNDER

// ---------- how high the things are ----------
// Over their room's floor, by THINGS' names: a height, or parts [x0, x1, z0, z1, height] (none: nobody gets up on it), or
// `seat`, the way an armchair faces. What isn't here is as high as the room: shelves, cupboards, stoves, what is too
// slight to stand on. Where there is no room under the ceiling nobody gets up either (put)
export const TOPS = {
  stuga: {
    soffa: [[-5.95, -3.7, -2.95, -2.25, .5], [-5.95, -3.7, -3.2, -2.95, .89], [-5.95, -5.76, -2.95, -2.25, .65], [-3.89, -3.7, -2.95, -2.25, .65]],
    soffbord: .43, bord: .75, bank1: .47, bank2: .47, pall: .53, skank: .8, piano: [[-.66, -.46, -1.78, -.36, .67], [-.46, -.06, -1.78, -.36, 1.22]],
    fatolj: { seat: 1.05 }, gungstol: .48, vedlar: .9, korg: .24, hylla: 2.21,
  },
  kok: { bank: .9, bord: .74, stol1: .49, stol2: .49, vedkorg: .24 },
  hall: { bank: .5 },
  gang: { byra: .84 },
  arbetsrum: { bord: .76, stol: .5, radio: [[2.62, 3.2, -3.6, -3.1, .97], [2.62, 3.2, -3.1, -2.9, .72], [2.62, 3.2, -2.9, -2.5, .87], [2.62, 3.2, -2.5, -2.2, .72]], fatolj: { seat: -Math.PI / 2 - .5 } },
  sovrum: { sang: .62, nd1: .6, nd2: .6, toalettbord: .74, pall: .47, kista: .49 },
  // (the bath: its rim, and in the middle one stands in the water)
  bad: { kar: [[3.66, 3.73, 2.75, 4.5, .6], [4.31, 4.38, 2.75, 4.5, .6], [3.73, 4.31, 2.75, 2.84, .6], [3.73, 4.31, 4.41, 4.5, .6], [3.73, 4.31, 2.84, 4.41, .2]], toa: [[2.7, 3.16, 4.02, 4.42, .43], [2.52, 2.7, 4.02, 4.42, .81]], handfat: .8, tvatt: [[3.8, 4.2, 1.26, 1.86, .84], [4.2, 4.4, 1.26, 1.86, 1.46]] },
  barn: { bord: [[6.42, 6.82, 1.12, 2.5, .56], [6.82, 7, 1.12, 2.5, .96]], hast: .59 },
  veranda: { soffa: [[-5.95, -5.45, -7.45, -5.75, .5], [-6.18, -5.95, -7.45, -5.75, .86]], bord: .7, stol1: .44, stol2: .44 },
  loft: { sang: .56, sybord: .75, stol: .5, fatolj: { seat: .4 }, vavstol: [[3.1, 4.6, -2.75, -2, .91], [3.1, 4.6, -3.5, -2.75]], halN: [[1.46, 1.54, 1.35, 2.7, .89], [1.46, 1.54, 2.7, 4.8]], racke: .89 },
  vind: { kistor: [[-6.9, -5.98, 2.9, 4.8], [-5.98, -5.4, 3.55, 4.8], [-5.98, -5.52, 3, 3.55, .43]], gammalt: [[-6.55, -5.85, 1.16, 1.62, .78]] },
}
// What else stands there to be jumped up on, that the plan's THINGS leave out
const MORE = {
  kok: [{ x: -2.35, z: 3.75, r: .15, top: .5 }],
  arbetsrum: [{ x: 2, z: -1.86, r: .17, top: .45 }],
  barn: [{ x: 6.24, z: 1.44, r: .13, top: .33 }, { x: 6.24, z: 2.16, r: .13, top: .33 }],
  loft: [{ x: 3.85, z: -1.82, w: 1.1, d: .26, top: .54 }],
}
// (the lamp over the table in the big room: one goes round it up there)
const LAMP = { x: -1.4, z: -3.2, r: .2 }

// The logs to sit on round the fire: [the way round it, length]
const LOGS = [[.4, 1.5], [2.3, 1.3], [4.3, 1.6]]

// list.push for boxes and circles; a frame at (x, z) turned ry; tops over y0, left out where one can't stand under the ceiling
function put(list, y0 = 0) {
  const add = o => { const top = o.top === undefined ? Infinity : y0 + o.top; list.push({ ...o, top: ceilingAt(o.x, o.z, y0) - top < ROOM ? Infinity : top }) }
  const box = (x0, x1, z0, z1, top) => { if (x1 - x0 > .01 && z1 - z0 > .01) add({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, a: 0, top }) }
  const at = (x, z, ry = 0) => {
    const c = Math.cos(ry), s = Math.sin(ry), to = (u, v) => ({ x: x + c * u + s * v, z: z - s * u + c * v })
    return { box: (u0, u1, v0, v1, top) => add({ ...to((u0 + u1) / 2, (v0 + v1) / 2), w: u1 - u0, d: v1 - v0, a: ry, top }), post: (u, v, r, top) => add({ ...to(u, v), r, top }) }
  }
  return { add, box, at }
}
function furnish(list, room) {
  const { add, box, at } = put(list, ROOMS[room].y), tops = TOPS[room] ?? {}
  for (const [id, t] of Object.entries(THINGS[room])) {
    const top = tops[id], b = boxOf(room, id)
    if (Array.isArray(top)) for (const p of top) box(...p)
    else if (top?.seat !== undefined) { const c = at(t.x, t.z, top.seat); c.box(-.38, .38, -.18, .38, .48); c.box(-.38, .38, -.42, -.18, 1); for (const s of [-1, 1]) c.box(s * .31 - .07, s * .31 + .07, -.18, .32, .64) } else if (b.r) add({ x: b.x, z: b.z, r: b.r, top }); else box(b.x0, b.x1, b.z0, b.z1, top)
  }
  for (const o of MORE[room] ?? []) add(o)
}

// car: which of the player's stands in the yard (homelayout.js CARS)
// an open door's leaf, its handles too
const hang = (list, { x, y, z, ry, w }) => put(list, y).at(x, z, ry).box(0, w, -.04, .04)
export function groundSolids(car = CARS[0]) {
  const list = [], { box: rect } = put(list)
  // a wall with gaps where one walks through
  const wall = (at, c, t, a, b) => {
    const gaps = OPENINGS.filter(o => o.at === at && Math.abs(o.c - c) < .08 && o.y0 < .1 && o.kind !== 'window').sort((p, q) => p.a - q.a), o = opening('balkong')
    // (under the balcony the wall is as high as the loft's floor: over it one comes down in the big room)
    const part = (p, q, top) => at === 'z' ? rect(p, q, c - t / 2, c + t / 2, top) : rect(c - t / 2, c + t / 2, p, q, top), run = (p, q) => { if (at === 'x' && c === o.c) { part(p, Math.min(q, o.a)); part(Math.max(p, o.a), Math.min(q, o.b), L); part(Math.max(p, o.b), q) } else part(p, q) }
    let from = a
    for (const g of [...gaps, { a: b, b }]) { if (g.a < a - .01 || g.a > b + .01) continue; run(from, g.a); from = g.b }
  }
  wall('z', -4.9, .2, -7.2, 7.2); wall('z', 4.9, .2, -7.2, 7.2); wall('x', -7.1, .2, -5, 5); wall('x', 7.1, .2, -5, 5)
  wall('x', 0, .12, -4.8, 4.8); wall('z', 1.1, .12, -7, 0); wall('x', -1.72, .12, 1.16, 3.11); wall('z', 3.08, .06, -1.78, 0)
  wall('z', -.36, .12, 0, 7); wall('x', 3.26, .12, -4.8, -.4); wall('x', 2.46, .12, 1.16, 4.8); wall('z', 1.19, .06, 2.4, 4.4); wall('x', 4.46, .12, -.3, 4.8)
  // the masonry, and the shelf over the fire
  rect(HEARTH.x0, HEARTH.x1, HEARTH.z0, HEARTH.z1); rect(HEARTH.x0 + .1, HEARTH.x1 - .1, HEARTH.z0 - .32, HEARTH.z0, 1.62)
  for (const room of Object.keys(THINGS)) if (room !== 'loft' && room !== 'vind') furnish(list, room)
  list.push(LAMP)
  for (const l of LEAVES) if (l.y < L) hang(list, l)
  // the veranda's glass walls (its door at the terrace's end)
  const V = ROOMS.veranda.box
  rect(V[0] - .1, V[0], V[2] - .1, -5); rect(V[0] - .1, V[1] + .1, V[2] - .1, V[2]); rect(V[1], V[1] + .1, V[2] - .1, -6.95); rect(V[1], V[1] + .1, -6, -5)
  // the porch: the benches along its sides, their backs, and the roof's posts
  { const p = put(list, PORCH.y), { x0, x1, z1 } = PORCH; p.box(x0, x0 + .1, 5, 6.43, .94); p.box(x1 - .1, x1, 5, 6.43, .94); p.box(x0 + .1, .39, 5.12, 6.38, .46); p.box(1.79, x1 - .1, 5.12, 6.38, .45); for (const x of [x0 + .08, x1 - .08]) p.add({ x, z: z1 - .1, r: .07 }) }
  // the terrace: its rail, two chairs and a table
  {
    const p = put(list, DECK.y), { x0, x1, z0, z1 } = DECK
    p.box(x1 - .09, x1 + .01, z0, z1, .98); p.box(x0, .4, z0 - .01, z0 + .09, .98); p.box(2.6, x1, z0 - .01, z0 + .09, .98); p.add({ x: 2.45, z: -6.8, r: .22, top: .43 })
    for (const [x, ry] of [[1.9, Math.PI + .2], [2.95, Math.PI - .15]]) { const c = p.at(x, -6.6, ry); c.box(-.28, .28, -.22, .4, .32); c.box(-.32, .32, -.6, -.22, .74); for (const s of [-1, 1]) c.box(s * .34 - .06, s * .34 + .06, -.4, .4, .55) }
  }
  // the sauna: its walls, benches and stove, its porch, the wood behind it and the barrel at its corner
  {
    const S = SAUNA, p = put(list, S.y), x = S.x0 - S.porch + .1
    rect(S.x0, S.x0 + .2, S.z0, S.door[0]); rect(S.x0, S.x0 + .2, S.door[1], S.z1); rect(S.x1 - .2, S.x1, S.z0, S.z1); rect(S.x0, S.x1, S.z0, S.z0 + .2); rect(S.x0, S.x1, S.z1 - .2, S.z1)
    rect(S.wall - .05, S.wall + .05, S.z0, S.inner[0]); rect(S.wall - .05, S.wall + .05, S.inner[1], S.z1); rect(13.2, 14.3, -17.95, -16.9)
    p.box(12.1, 14.3, -20.3, -19.6, 1); p.box(12.1, 14.3, -19.6, -19.18, .55); p.box(9.7, 11.8, -20.3, -19.85, .47)
    p.box(S.x0 - .41, S.x0 - .07, -17.95, -16.95, .46); for (const [a, b] of [[S.z0 + .1, S.z0 + 1], [S.z1 - 1, S.z1 - .1]]) p.box(x - .04, x + .04, a, b, .88)
    for (const z of [S.z0 + .1, S.z1 - .1]) p.box(x, S.x0, z - .04, z + .04, .88)
    p.box(10.36, 13.64, S.z1 + .1, S.z1 + .54, .92); p.add({ x: 9.2, z: -16.2, r: .32, top: .4 })
  }
  // the jetty's bench
  { const p = put(list, JETTY.y), z = JETTY.head.z0 + .6; p.box(1.3, 2.8, z - .19, z + .19, .45); p.box(1.3, 2.8, z + .19, z + .32, .8) }

  // ---------- out in the yard: each thing over the ground it stands on ----------
  const Y = YARD, on = (x, z) => put(list, groundAt(x, z)), box = (p, w = p.w, d = p.d) => on(p.x, p.z).at(p.x, p.z, p.ry).box(-w / 2, w / 2, -d / 2, d / 2), post = (x, z, r, top) => on(x, z).add({ x, z, r, top })
  box(Y.dass); box(Y.vaxthus); box(Y.vedbod); box(Y.bathus)
  // the player's own car, its nose towards the house
  { const p = on(Y.bil.x, Y.bil.z).at(Y.bil.x, Y.bil.z, Y.bil.ry), long = HOME_LAYOUT[car].d; for (const { at, d, w, top } of carSlices(car)) p.box(-w / 2, w / 2, at - long / 2 - d / 2, at - long / 2 + d / 2, top) }
  // the rowing boat ashore: its thwarts
  { const p = on(Y.roddbat.x, Y.roddbat.z).at(Y.roddbat.x, Y.roddbat.z, Y.roddbat.ry); p.box(-.62, .62, -1.1, 1.9, .46); p.box(-.4, .4, -1.9, -1.1, .5) }
  // the table under the trees and its benches, the swings in their frame
  { const p = on(Y.bord.x, Y.bord.z).at(Y.bord.x, Y.bord.z, Y.bord.ry); p.box(-.93, .93, -.4, .4, .76); for (const s of [-1, 1]) p.box(-.93, .93, s * .71 - .15, s * .71 + .15, .47) }
  { const p = on(Y.gunga.x, Y.gunga.z).at(Y.gunga.x, Y.gunga.z, Y.gunga.ry); for (const s of [-1, 1]) for (const e of [-1, 1]) p.post(s * 1.1, e * .6, .1); p.box(-.7, -.2, -.15, .15, .49); p.box(.2, .7, .15, .45, .49) }
  // the logs round the fire, the wheelbarrow, the boathouse's fish boxes, the gate, shut
  for (const [a, l] of LOGS) on(Y.eldstad.x, Y.eldstad.z).at(Y.eldstad.x + Math.cos(a) * 1.7, Y.eldstad.z + Math.sin(a) * 1.7, Math.PI / 2 - a).box(-l / 2, l / 2, -.16, .16, .34)
  on(13.6, 6.4).at(13.6, 6.4, .4).box(-.3, .3, -.4, .4, .66)
  on(Y.bathus.x, Y.bathus.z).at(Y.bathus.x + 2.35, Y.bathus.z + 1.2).box(-.25, .25, -.35, .35, .87)
  rect(4.2, 7.6, 23.3, 23.7)
  // the puzzles' cupboard, bench, sign and the lamps on their posts (cabinclues.js)
  on(CUPBOARD.x, CUPBOARD.z).box(CUPBOARD.x - CUPBOARD.d / 2, CUPBOARD.x + CUPBOARD.d / 2, CUPBOARD.z - CUPBOARD.w / 2, CUPBOARD.z + CUPBOARD.w / 2)
  on(BENCH.x, BENCH.z).box(BENCH.x - BENCH.d / 2, BENCH.x + BENCH.d / 2, BENCH.z - BENCH.w / 2, BENCH.z + BENCH.w / 2)
  post(HIVE_SIGN.x, HIVE_SIGN.z, .12); for (const p of LAMPS) post(p.x, p.z, .08)
  for (const [x, z] of Y.trad) post(x, z, .22); for (const p of Y.hangmatta) post(p[0], p[1], .2); for (const p of Y.tork) post(p[0], p[1], .08); for (const p of Y.bikupor) post(p[0], p[1], .3, .97)
  for (const [x, z] of Y.land) on(x, z).box(x - 1.1, x + 1.1, z - .6, z + .6, .2)
  post(Y.flagga.x, Y.flagga.z, .3, .27); post(Y.flagga.x, Y.flagga.z, .08)
  for (const [p, r, top] of [[Y.eldstad, .7], [Y.brunn, .75], [Y.hugg, .3, .46], [Y.tunna, .36, .8]]) post(p.x, p.z, r, top)
  // (over the fence nobody comes)
  rect(-24, 4.2, 23.3, 23.7); rect(7.6, 24, 23.3, 23.7)
  return list
}
export function upperSolids() {
  const list = [], { box: rect } = put(list, L), door = opening('vindsdorr'), b = opening('balkong')
  rect(-.06, .06, -4.8, b.a); rect(-.06, .06, b.b, door.a); rect(-.06, .06, door.b, 4.8); rect(-7, 0, 1.04, 1.16); rect(-7.2, -7, -5, 5); rect(7, 7.2, -5, 5); rect(-.06, 7.2, -5, -3.95); rect(-7.2, 7.2, 3.95, 5)
  // the stairs' hole: a rail across its foot, where the roof is too low to get over it, and its open side
  rect(STAIR.x0, STAIR.x1 + .06, STAIR.foot, STAIR.foot + .08); rect(STAIR.x1, STAIR.x1 + .06, STAIR.head, STAIR.foot)
  for (const room of ['loft', 'vind']) furnish(list, room)
  for (const l of LEAVES) if (l.y > L) hang(list, l)
  return list
}

// Over the doors there is wall, from the lintel's underside and up (to `top`): one walks in under it, but nobody whose head is
// higher gets in, jumping or up on something
function lintels() {
  const one = o => {
    const b = o.at === 'z' ? { x: (o.a + o.b) / 2, z: o.c, w: o.b - o.a, d: o.t } : { x: o.c, z: (o.a + o.b) / 2, w: o.t, d: o.b - o.a }
    return { under: o.y1, top: o.top ?? Infinity, up: o.y0 >= L, x0: b.x - b.w / 2, x1: b.x + b.w / 2, z0: b.z - b.d / 2, z1: b.z + b.d / 2, wall: solidGrid([b], 4) }
  }
  const S = SAUNA, doors = OPENINGS.filter(o => o.kind !== 'window' && o.id !== 'balkong')
  return [
    ...doors.map(o => one(o.id === 'gangvalv' ? { ...o, top: L } : o)), one({ at: 'x', c: ROOMS.veranda.box[1] + .05, t: .1, a: -6.95, b: -6, y0: 0, y1: 2.16 }),
    one({ at: 'x', c: S.x0 + .1, t: .2, a: S.door[0], b: S.door[1], y0: S.y, y1: S.y + 1.92 }), one({ at: 'x', c: S.wall, t: .1, a: S.inner[0], b: S.inner[1], y0: S.y, y1: S.y + 1.85 }),
  ]
}

// ---------- walking ----------
// up on the loft or in the attic, rather than in the rooms, high up over the big room, or outdoors
const aloft = (x, z, feet) => feet > UP - .1 && Math.abs(x) < 7.2 && Math.abs(z) < 5 && (x > -.06 || z > 1.1)
const overStuga = (x, z, feet) => feet > UP - .1 && x > -7.2 && x <= -.06 && z > -5 && z <= 1.1

// What the walker meets: the ground's solids and the upper floor's, and the doors' lintels. trunks: the trees one bumps into
// (cabinvista.js trunks). floorAt(x, z, feet): what one stands on there, the floor or the highest top within reach of the feet
export function createEnv(trunks = [], car) {
  const env = {
    ground: solidGrid([...groundSolids(car), ...trunks], 4), upper: solidGrid(upperSolids(), 4), lintels: lintels(),
    floorAt(x, z, feet = 0) {
      let y = floorAt(x, z, feet)
      const up = aloft(x, z, feet)
      if (!up) y = Math.max(y, env.ground.over(x, z, LEDGE, feet + STEP_UP))
      if (up || overStuga(x, z, feet)) y = Math.max(y, env.upper.over(x, z, LEDGE, feet + STEP_UP))
      return y
    },
  }
  return env
}
const _p = { x: 0, z: 0 }
// the walker (x, z, feet and eyes high) out of whatever stands in the way: into _p
function clearOf(env, x, z, feet, eyes) {
  const r = WALKER.r, up = aloft(x, z, feet), high = feet + STEP_UP
  _p.x = x; _p.z = z
  if (!up) env.ground.push(_p.x, _p.z, r, _p, high)
  if (up || overStuga(x, z, feet)) env.upper.push(_p.x, _p.z, r, _p, high)
  let n = 0
  for (const l of env.lintels) if (l.up === up && eyes > l.under - BROW + 1e-6 && feet < l.top - STEP_UP) n += l.wall.push(_p.x, _p.z, r, _p)
  if (n) (up ? env.upper : env.ground).push(_p.x, _p.z, r, _p, high)
}
// the log across the big room: its middle along z, and its underside
const BEAM = { z: -3.1, y: 3.3 }
// how high the eyes can be under the lintels within reach at (x, z), and under the big room's beam on the way up (rising):
// down past them, from the loft, one falls freely
function browAt(env, x, z, feet, rising) {
  const up = aloft(x, z, feet)
  let y = rising && !up && x < 0 && z < 1 && Math.abs(x) < 7 && feet < UP && Math.abs(z - BEAM.z) < .25 ? BEAM.y - BROW : Infinity
  for (const l of env.lintels) if (l.up === up && feet < l.top - STEP_UP && Math.hypot(x - clamp(x, l.x0, l.x1), z - clamp(z, l.z0, l.z1)) < WALKER.r - 1e-6) y = Math.min(y, l.under - BROW)
  return y
}
// where one may stand: not up a ledge, nor out in deep water
const free = (env, x, z, feet) => { const y = env.floorAt(x, z, feet); return y - feet < WALKER.step && y > WATER - .35 }

// One frame. input: { f, s, run, jump, crouch }. me.lift: how far the eyes are off their standing height over me.y
export function stepWalk(me, input, dt, env) {
  const legs = me.legs ??= createLegs(), y0 = me.y, feet = me.y + legs.h, f = input.f || 0, s = input.s || 0, len = Math.hypot(f, s)
  if (len > 1e-4) {
    const v = (input.run ? WALKER.run : WALKER.speed) * legsPace(legs, LEGS) * (onStair(me.x, me.z) ? .45 : 1) * dt / len, sin = Math.sin(me.yaw), cos = Math.cos(me.yaw), r = WALKER.r
    const nx = clamp(me.x + (-sin * f + cos * s) * v, BOUNDS.x0 + r, BOUNDS.x1 - r), nz = clamp(me.z + (-cos * f - sin * s) * v, BOUNDS.z0 + r, BOUNDS.z1 - r)
    clearOf(env, nx, nz, feet, me.y + WALKER.eye + (me.lift ?? 0))
    let { x, z } = _p
    // (beside the stairs' upper half there is no floor to step off onto, or up from)
    if (onStair(me.x, me.z) && me.y > .5) x = clamp(x, STAIR.x0 + r, STAIR.x1 - r)
    if (free(env, x, z, feet)) { me.x = x; me.z = z } else if (free(env, x, me.z, feet)) me.x = x; else if (free(env, me.x, z, feet)) me.z = z
  }
  const to = env.floorAt(me.x, me.z, feet)
  if (legs.up) {
    me.y = to; legsFloor(legs, me.y - y0)
    // (just short of a top one landed on: the rest of the way up is eased, as over a step)
    if (!legs.up) me.y = Math.min(to, feet)
  } else if (me.y - to > FALL && !onStair(me.x, me.z)) {
    // (off an edge)
    legs.h = legs.arc = me.y - to; legs.v = 0; legs.up = true
    legs.tuck = legs.duck0 = legs.duck; legs.airPace = 1 - legs.duck * (1 - LEGS.slow)
    me.y = to
  } else me.y += (to - me.y) * Math.min(1, dt * 14)
  const lift = legsStep(legs, input, dt, LEGS), ceiling = ceilingAt(me.x, me.z, me.y + legs.h) - UNDER, slope = aloft(me.x, me.z, me.y) ? RAFTER : 0
  // (no higher than the head goes, knees bent)
  const over = legs.h - Math.max(0, ceiling - me.y - WALKER.eye + LEGS.low)
  if (legs.up && over > 0) { legs.h -= over; legs.arc -= over; legs.v = Math.min(0, legs.v) }
  // (under a lintel the jump ends there, however the knees are bent)
  const room = browAt(env, me.x, me.z, me.y + legs.h, legs.up && legs.v > 0) - me.y - WALKER.eye, bump = legs.up ? lift - room : 0
  if (bump > 0) { legs.h -= bump; legs.arc -= bump; legs.v = Math.min(0, legs.v) }
  me.lift = Math.min(lift, ceiling - slope - me.y - WALKER.eye, room)
}
