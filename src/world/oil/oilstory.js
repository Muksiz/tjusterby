// Sköldvik refinery from the inside: what only the story's first mission has there (docs/story-mode.md, src/story/naste.js):
// the hole in the fence by the abandoned corner with a rack of bicycles inside it, the sheets of steel that hide Eagle S from
// whoever stands on the ground, and warehouse 5, full of arsenic, with a ladder to its roof and a bridge from there to the
// pipe rack by the quay. When the mission is over (empty: by day) the arsenic is gone, from there and from the ship's deck.
// And what a picture of the ship shows, from where it is taken. Built by oilplan.js buildSteps({ story: true }) only: the
// refinery one walks into from the map has none of it. No DOM, no three.js (tests/story.test.js).
import { fenceRuns, NASTE_CSS } from '../refineryplan.js'
import { dSeg } from '../geo.js'
import { PAINT as C, paint } from './oilkit.js'
import { mug } from './oilfurniture.js'
import { catwalk, WALK } from './oilunits.js'
import { COLUMN, CRUDE, crudeUnit } from './oilcrude.js'
import { FLARES } from '../refineryplan.js'
import { RACK_PATHS, SEA, X, Z, hill, inside, lift, mapX, mapZ } from './oilground.js'
import { SHIP } from './oilship.js'
import { SHIP_AT, fromHarbour } from './oilplan.js'

const { hypot, sin, cos, atan2, abs, max, min, round, PI } = Math
const metres = runs => runs.map(([a, b]) => [[X(a[0]), Z(a[1])], [X(b[0]), Z(b[1])]])

// ---------- the hole in the fence ----------
const onFence = x => { for (const [a, b] of metres(fenceRuns())) if (min(a[1], b[1]) > 400 && (a[0] - x) * (b[0] - x) < 0) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); return 440 }
export const HOLE = { x: 4, z: onFence(4), w: 3.2 }
// the same on the map (fenceRuns, story/drive.js)
export const HOLE_ON_MAP = { x: mapX(HOLE.x), z: mapZ(HOLE.z), w: 1.5 }
export const HOLE_SPAWN = { x: HOLE.x, z: HOLE.z - 2.6, yaw: .1, pitch: 0 }
// from it to the forest's trail: kept clear of trees
export const HOLE_PATH = [[HOLE.x, HOLE.z], [3.4, 428], [.4, 412], [-2.4, 400], [-2.5, 388]]
export const STORY_RACK = { x: 11.2, z: 431, h: 0, n: 5, at: 'Hålet' }

// ---------- the warehouse ----------
// its floor plan, how high it is, and its door in the west wall, where the avenue ends
export const STORE = { x0: 238, z0: -9, x1: 286, z1: 36, h: 24, door: { z: -1.5, w: 8, h: 7 } }
export const LADDER = { x: 282.8, z: 31.5 }, HATCH = [LADDER.x - .85, LADDER.z - .85, LADDER.x + .75, LADDER.z + .85]
// inside its walls, and with y under its roof
export const inStore = (x, z, y = null) => x > STORE.x0 && x < STORE.x1 && z > STORE.z0 && z < STORE.z1 && (y === null || y < STORE.h - 1)
// the bridge from the roof: along x, over the pipe rack to the top gallery of the distillation unit's column (oilcrude.js), whose
// stairs lead down to the ground; from the gallery level with the rack another one goes on to its walkway
export const BRIDGE = { x: CRUDE.x, from: STORE.z0, to: CRUDE.z + COLUMN.ring - .05 }
// where Bensa sits (story/bensa.js) until both pictures are taken: at its beginning, just off the roof. And what she lets nobody
// past, as a barred way (barred, below; l: how long): in on it is -z
export const THEFT = { x: BRIDGE.x, z: STORE.z0 - 1.5, y: STORE.h }
export const GUARDED = { x: BRIDGE.x, z: STORE.z0 - .35, ux: 0, uz: -1, l: 3, half: .85 }
const RACK_Z = RACK_PATHS[2].path[1][1]
// across it, and down by the rack
export const isAcross = (x, z, y) => abs(x - BRIDGE.x) < 3 && z < BRIDGE.to + .6 && z > BRIDGE.to - 9 && y > WALK - 2

// the flare's tower by the warehouse: a catwalk to it from the rack's walkway, over the avenue, stairs up from that to its
// second ring, and its own ladders from there. The one from the ground is gone, so there is no other way up
export const FLARE_TOWER = { x: X(FLARES[1][0]), z: Z(FLARES[1][1]), ring: 19 }
const RISE = { z: 20, run: 6.2, rest: 1.5 }
export const inTower = (x, z, y) => hypot(x - FLARE_TOWER.x, z - FLARE_TOWER.z) < 5 && y > FLARE_TOWER.ring - 1

const RUST = paint(0x6f4a35, .15), DRUM = [paint(0x35506b, .35), paint(0x566a4a, .3), paint(0x6d6f70, .3), RUST], BAND = paint(0xd8b32a, .3)
const CLAD = paint(0x7f8c8b, .35), CLAD2 = paint(0x6c7978, .35), IN = paint(0x5d6462, .1), IN2 = paint(0x69716e, .2), FLOOR = paint(0x50555a, .4), JOINT = paint(0x34342f, .1), SCREEN = paint(0x8f9a96, .4), NASTE = { bg: NASTE_CSS, fg: '#ffffff', glow: .7 }
// (how high the wires over the roof's railing reach: higher than any jump)
export const WIRES = 2.3
const UP = 1.03 // (a pallet and its drums)

// the rows of pallets, along x: [z of the row's middle, x from, x to]. Aisles between them, the way in from the door and the
// ladder's corner left open
const ROWS = [[-5.2, 251, 283], [3.6, 246, 283], [9.6, 246, 283], [15.6, 246, 283], [21.6, 246, 283], [27.4, 241, 277], [33.6, 241, 277]]
// the aisles between them, z of each one's middle and x from and to: lamps, pipes and cable trays hang along them (aisles())
export const AISLES = [[-.8, 251, 283], [6.6, 246, 283], [12.6, 246, 283], [18.6, 246, 283], [24.5, 246, 277], [30.5, 241, 277]]
// how high at x in row r
const stacked = (r, x) => 3 + (abs(sin(x * 12.9898 + r * 78.233) * 43758.5453) % 1 > .3 ? 1 : 0) + (abs(sin(x * 3.17 + r * 9.1) * 4378.5) % 1 > .82 ? 1 : 0)
export const DRUMS = ROWS.reduce((n, [, a, b], r) => { for (let x = a + .65; x < b; x += 1.3) n += stacked(r, x) * 8; return n }, 0)

// The pedestrian lane runs down the loading aisle and round the ends of the stacks.
// Stop short of the ladder supports so there is room to walk round to the rungs.
function storeLane(s) {
  const start = STORE.x0 + .6, turn = STORE.x1 - 1.55, aisle = STORE.door.z, end = LADDER.z - 2
  for (const side of [-.7, .7]) {
    const x = turn - side, z = aisle + side, length = x + .06 - start
    s.box(start + length / 2, .05, z, length, .008, .12, C.yellow)
    s.box(x, .05, (z + .06 + end) / 2, .12, .008, end - z - .06, C.yellow)
  }
  s.sign('TAKSTEGE  →', STORE.x1 - .22, 2.4, aisle, 3.2, .68, -PI / 2, NASTE)
}

// What hangs over the aisles, as in the film in which night falls: a row of lamps, and on hangers from the roof two green
// pipes and a cable tray along each side. All of it over anybody's head on the floor, and solid for whoever stands on the drums
function aisles(s) {
  AISLES.forEach(([z, a, b], i) => {
    s.chunk(`storeaisle${i}`, { near: 60 })
    const l = b - a, m = (a + b) / 2, roof = STORE.h - .35
    // (the widest has the pedestrians' lane)
    if (i) for (const e of [-1.34, 1.34]) s.box(m, .05, z + e, l, .008, .12, C.yellow)
    for (let x = a + 2; x < b; x += 6) {
      s.lamp(x, 5.5, z, 'warm', .75, { body: false }); s.bar(x, 5.65, z, x, roof, z, .025, C.dark, { fine: true })
      s.box(x, 5.61, z, 1.25, .085, .32, C.dark); s.box(x, 5.58, z, 1.19, .035, .28, C.warm); s.wall(x, z, 1.25, .32, 5.58, 5.7)
    }
    for (let x = a + 1; x < b; x += 4) {
      s.bar(x, 6.18, z - 1.9, x, 6.18, z + 1.9, .12, C.steel, { cap: true }); s.wall(x, z, .12, 3.8, 6.12, 6.24)
      for (const e of [-1.44, 1.44]) s.bar(x, 6.21, z + e, x, roof, z + e, .045, C.alu2, { fine: true })
      for (const e of [-.8, .8]) s.flange(x + 2 < b ? x + 2 : x + .3, 6.5, z + e, .19, C.alu)
    }
    for (const e of [-1, 1]) {
      s.box(m, 6.25, z + e * 1.44, l, .05, .45, C.dark); for (const k of [-.21, .21]) s.box(m, 6.3, z + e * 1.44 + k, l, .07, .03, C.dark)
      for (const [k, p] of [[-.11, C.black], [-.04, C.orange], [.05, C.black], [.12, C.blue]]) s.box(m, 6.3, z + e * 1.44 + k, l, .035, .045, p, { fine: true })
      s.wall(m, z + e * 1.44, l, .45, 6.25, 6.37); s.pipe([[a - .4, 6.5, z + e * .8], [b + .4, 6.5, z + e * .8]], .19, C.green, { seg: 12, solid: true })
      for (const x of [a - .4, b + .4]) s.lathe(x, 6.5, z + e * .8, x < m ? [[0, -.03], [.19, -.03], [.19, 0]] : [[.19, 0], [.19, .03], [0, .03]], C.green, { axis: 'x', seg: 12 })
    }
  })
}
// the walls from inside: the sheets' ribs, the rails they hang on, a ventilation duct along each side, and by the door the
// fuse box with its conduit and two fire extinguishers
function within(s) {
  const { x0, z0, x1, z1, h, door } = STORE, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, d0 = door.z - door.w / 2, d1 = door.z + door.w / 2
  s.chunk('storewalls')
  for (let x = x0 + 1.1; x < x1 - .4; x += 1.2) for (const [z, e] of [[z0, 1], [z1, -1]]) s.box(x, .05, z + e * .15, .4, h - .1, .06, IN2)
  for (let z = z0 + 1.1; z < z1 - .4; z += 1.2) { s.box(x1 - .15, .05, z, .06, h - .1, .4, IN2); const over = z > d0 - .4 && z < d1 + .4; s.box(x0 + .15, over ? door.h + .4 : .05, z, .06, h - .1 - (over ? door.h + .4 : 0), .4, IN2) }
  for (const y of [8.2, 12.4, 16.6]) {
    for (const [z, e] of [[z0, 1], [z1, -1]]) s.box(cx, y, z + e * .24, x1 - x0 - .4, .16, .16, C.steel)
    s.box(x1 - .24, y, cz, .16, .16, z1 - z0 - .4, C.steel); s.box(x0 + .24, y, cz, .16, .16, z1 - z0 - .4, C.steel)
  }
  for (const [z, e] of [[z0 + 1.15, 1], [z1 - 1.15, -1]]) {
    s.lathe(x0 + 1.4, 18.6, z, [[0, 0], [.48, 0], [.48, x1 - x0 - 2.8], [0, x1 - x0 - 2.8]], C.alu2, { axis: 'x', seg: 16 })
    for (let x = x0 + 3; x < x1 - 2; x += 4) { s.lathe(x, 18.6, z, [[.48, -.05], [.52, -.05], [.52, .05], [.48, .05]], C.alu, { axis: 'x', seg: 16, sharp: true }); s.bar(x, 19.05, z, x, h - .35, z, .04, C.steel, { fine: true }); s.box(x + 2, 18.02, z + e * .1, .9, .14, .5, C.dark) }
  }
  // the floor's joints (those along it under the pallets' edges, not down the middle of an aisle)
  for (let x = x0 + 6; x < x1 - 1; x += 6) s.box(x, .05, cz, .025, .003, z1 - z0 - .4, JOINT, { fine: true })
  for (const z of [2, 10.9, 20.2, 28.9]) s.box(cx, .05, z, x1 - x0 - .4, .003, .025, JOINT, { fine: true })
  // (past the net and the sign against pictures, oilsafety.js)
  s.chunk('storefuses', { near: 60 })
  const fz = d1 + 9.2
  s.box(x0 + .34, .85, fz, .34, 1.5, 1.3, C.cream); s.box(x0 + .515, .9, fz, .012, 1.4, .02, C.dark, { fine: true }); for (const e of [-.08, .08]) s.box(x0 + .525, 1.55, fz + e, .03, .2, .03, C.dark, { fine: true }); s.wall(x0 + .34, fz, .34, 1.3, .85, 2.35)
  for (const e of [-.35, 0, .35]) s.pipe([[x0 + .3, 2.35, fz + e], [x0 + .3, 8.15, fz + e]], .035, C.steel)
  for (const z of [fz + 1.5, fz + 2]) { s.lathe(x0 + .36, .75, z, [[0, 0], [.085, .01], [.085, .46], [.03, .54], [.03, .6], [0, .6]], C.red, { seg: 12 }); s.box(x0 + .24, .95, z, .1, .12, .12, C.dark); s.pipe([[x0 + .4, 1.32, z], [x0 + .5, 1.2, z + .03], [x0 + .48, .9, z + .05]], .014, C.black, { fine: true }); s.wall(x0 + .36, z, .2, .2, .7, 1.35) }
}

// empty: with the arsenic taken away
function store(s, load, empty) {
  const { x0, z0, x1, z1, h, door } = STORE, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, t = .3, d0 = door.z - door.w / 2, d1 = door.z + door.w / 2
  s.chunk('store')
  // the walls: sheet steel outside and in on a frame, and what one bumps into
  const slab = (ax, az, bx, bz, y0, y1) => {
    const lx = abs(bx - ax) > abs(bz - az), l = lx ? bx - ax : bz - az, mx = (ax + bx) / 2, mz = (az + bz) / 2, sx = lx ? 0 : mx < cx ? -1 : 1, sz = lx ? mz < cz ? -1 : 1 : 0
    s.box(mx + sx * .09, y0, mz + sz * .09, lx ? l : .12, y1 - y0, lx ? .12 : l, CLAD); s.box(mx - sx * .09, y0, mz - sz * .09, lx ? l : .1, y1 - y0, lx ? .1 : l, IN)
    for (let u = .6; u < l; u += 1.2) s.box(lx ? ax + u : ax + sx * .19, y0 + .05, lx ? az + sz * .19 : az + u, lx ? .34 : .1, y1 - y0 - .1, lx ? .1 : .34, CLAD2, { fine: true })
    s.wall(mx, mz, lx ? l : t, lx ? t : l, y0 - (y0 < .1 ? 1 : 0), y1)
  }
  slab(x0, z0, x1, z0, 0, h); slab(x0, z1, x1, z1, 0, h); slab(x1, z0, x1, z1, 0, h); slab(x0, z0, x0, d0, 0, h); slab(x0, d1, x0, z1, 0, h); slab(x0, d0, x0, d1, door.h, h)
  s.box(cx, 0, cz, w, .05, d, FLOOR); s.floor(x0, z0, x1, z1, .05, { draw: false })
  for (const z of [d0, d1]) s.box(x0 - .1, 0, z, .5, door.h + .3, .3, C.dark); s.box(x0 - .1, door.h, door.z, .5, .35, door.w + .3, C.dark); s.bar(x0 - 1.1, door.h + 1, door.z, x0 - .2, door.h + 1, door.z, door.w + 1, C.dark, { h: .1 })
  s.lamp(x0 - 1, door.h + .8, door.z, 'sodium', 3.4)
  // (the signs hang clear of the ribs, which reach .24 out)
  s.sign('LAGER 5', x0 - .3, h - 5, cz + 4, 18, 4, -PI / 2, NASTE); s.box(x0 - .26, 3.12, d1 + 6.4, .04, .56, 3.66, C.dark); s.sign('TILLTRÄDE FÖRBJUDET', x0 - .3, 3.4, d1 + 6.4, 3.6, .5, -PI / 2, { bg: '#b8291f', fg: '#ffffff', glow: .5 })
  s.sign('LAGER 5', x1 + .3, h - 5, cz, 18, 4, PI / 2, NASTE)
  // the frame: columns along the walls, trusses under the roof, and the lamps hanging far down from them
  s.chunk('storeframe')
  for (let x = x0 + .5; x < x1; x += (w - 1) / 6) {
    for (const z of [z0 + .45, z1 - .45]) s.bar(x, 0, z, x, h - .6, z, .3, C.steel)
    s.bar(x, h - .5, z0 + .3, x, h - .5, z1 - .3, .22, C.steel, { h: .3 }); s.bar(x, h - 2.3, z0 + .3, x, h - 2.3, z1 - .3, .18, C.steel)
    for (let k = 0; k < 12; k++) { const a = z0 + .4 + (d - .8) * k / 12, b = z0 + .4 + (d - .8) * (k + 1) / 12; s.bar(x, h - (k % 2 ? .6 : 2.3), a, x, h - (k % 2 ? 2.3 : .6), b, .1, C.steel) }
  }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = x0 + w * (i + .5) / 4, z = z0 + d * (j + .5) / 4, y = 13.5; s.bar(x, h - 2.3, z, x, y + .7, z, .03, C.black, { fine: true }); s.lathe(x, y, z, [[.55, 0], [.5, .18], [.16, .6], [0, .7]], C.dark, { seg: 14 }); s.lamp(x, y - .15, z, 'warm', 1.1, { body: false }); s.cyl(x, y - .02, z, .45, .03, C.warm, { seg: 12 }) }
  s.chunk('storethings', { near: 60 })
  storeLane(s); aisles(s); within(s)
  if (!empty) arsenic(s, load)
  // the ladder up to the hatch
  s.chunk('storeladder'); s.ladder(LADDER.x, LADDER.z, 1, 0, .03, h); for (const e of [-.5, .5]) s.bar(LADDER.x + .72, 0, LADDER.z + e, LADDER.x + .72, h - .3, LADDER.z + e, .16, C.steel)
  for (let y = 4; y < h - 1; y += 4) s.bar(LADDER.x + .72, y, LADDER.z, x1 - .2, y, LADDER.z, .12, C.steel)
  s.wall(LADDER.x + .72, LADDER.z, .16, 1.2, 0, h - 1); s.lamp(LADDER.x + .72, 3, LADDER.z + .75, 'warm', 2.2)
  // On the outside of the cage's first hoop, clear of the rungs.
  s.sign('TAK', LADDER.x - .45, 2.46, LADDER.z, .75, .32, -PI / 2, NASTE)
  // the roof, open at the hatch and where the bridge leaves it
  s.chunk('storeroof')
  const [a0, c0, a1, c1] = HATCH, plate = (u0, v0, u1, v1, rail) => s.floor(u0, v0, u1, v1, h, { see: false, p: C.conc2, thick: .3, rail, edge: false, name: 'store' })
  plate(x0 - .3, z0 - .3, a0, z1 + .3, { n: [[BRIDGE.x - .8, BRIDGE.x + .8]], s: true, w: true }); plate(a1, z0 - .3, x1 + .3, z1 + .3, { n: true, s: true, e: true }); plate(a0, z0 - .3, a1, c0, { n: true }); plate(a0, c1, a1, z1 + .3, { s: true })
  // (and wires over the railing all the way round: nobody jumps off, down to where the doors are shut)
  for (const [ax, az, bx, bz] of [[x0 - .25, z0 - .25, BRIDGE.x - .85, z0 - .25], [BRIDGE.x + .85, z0 - .25, x1 + .25, z0 - .25], [x1 + .25, z0 - .25, x1 + .25, z1 + .25], [x1 + .25, z1 + .25, x0 - .25, z1 + .25], [x0 - .25, z1 + .25, x0 - .25, z0 - .25]]) {
    const n = Math.ceil(hypot(bx - ax, bz - az) / 5); s.bars(ax, az, bx, bz, h, h, WIRES)
    for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, z = az + (bz - az) * k / n; s.bar(x, h, z, x, h + WIRES, z, .05, C.rail) }
    for (const y of [1.36, 1.9, WIRES - .02]) s.bar(ax, h + y, az, bx, h + y, bz, .018, C.steel)
  }
  s.rail(a0, c0, a0, c1, h); s.rail(a0, c0, a1, c0, h); s.rail(a0, c1, a1, c1, h)
  // On the middle rail, below the view of Eagle S as one steps off the ladder.
  s.sign('FOTOGRAFERING FÖRBJUDEN', x1 + .21, h + .56, LADDER.z, 1.9, .28, -PI / 2, { bg: '#b8291f', glow: .5 })
  for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { s.bar(x, h, z, x, h + 2.6, z, .08, C.steel); s.lamp(x, h + 2.7, z, 'red', 1.2) }
}
// what is kept in it until the mission is over: the arsenic, and the board that says where it is going
function arsenic(s, load) {
  let n = 0
  // (drawn by assets/oil/drums.js, or by the film's `load`)
  s.drums = []
  ROWS.forEach(([z, a, b], r) => {
    for (let x = a + .65, k = 0; x < b; x += 1.3, k++) {
      if (k % 9 === 0) s.chunk(`drums${r}.${k / 9}`, { near: 60 })
      const high = stacked(r, x)
      s.wall(x, z, 1.3, 2.56, -1, .03 + high * UP)
      for (const e of [-.66, .66]) for (let y = 0; y < high; y++) {
        const type = n++ * 7 % 11 % 4, base = .03 + y * UP
        if (load) load(x, base, z + e, type, false)
        else s.drums.push({ x, y: base + s.lift(x, z + e), z: z + e, type, side: Math.sign(e), end: !k || x + 1.3 >= b || y >= stacked(r, x - 1.3) || y >= stacked(r, x + 1.3) })
      }
      if (k % 6 === 2) for (const e of [-1, 1]) { s.sign('ARSENIK', x, .03 + UP + .77, z + e * 1.34, 1.1, .3, e > 0 ? 0 : PI, { art: 'poison', glow: .35 }); s.box(x, .03 + UP + .61, z + e * 1.318, 1.12, .32, .03, C.dark) }
    }
  })
  // the ones that came back in 1975, by themselves; and what is to be loaded, on a board inside the door
  s.chunk('returned', { near: 60 })
  for (const [z, a, b] of ROWS) s.soft((a + b) / 2, .05, z, b - a + 1, 3.25, { k: .65, r: .48 })
  s.soft(241.1, .05, 14.7, 2.8, 2.8, { k: .6, r: .5 })
  for (let k = 0; k < 9; k++) s.lathe(240.4 + (k % 3) * .7, .03, 14 + (k / 3 | 0) * .7, [[.285, 0], [.295, .01], [.295, .03], [.284, .04], [.284, .28], [.296, .3], [.284, .32], [.284, .57], [.296, .59], [.284, .61], [.284, .84], [.295, .85], [.295, .88], [.275, .88], [.27, .85], [0, .85]], C.iron, { seg: 18 })
  s.wall(241.1, 14.7, 2, 2, -1, .91); s.sign('M/T ENSKERI 1975\nRETUR', 241.1, 1.7, 15.5, 1.9, .6, PI, { bg: '#efe6cc', fg: '#4a2a18', glow: .3, double: true }); s.bar(241.1, .9, 15.52, 241.1, 1.46, 15.52, .05, C.dark)
  // The night shift has found a use for the returned drums.
  s.sign('INGA KAFFEMUGGAR PÅ FATEN', 241.1, .76, 15.705, 1.7, .22, 0, { bg: '#b8291f', glow: .35 })
  mug(s, 241.8, .89, 15.4, 2); mug(s, 240.4, .89, 15.4)
  s.lathe(241.8, .89, 15.2, [[.075, 0], [.075, .23], [.045, .27], [.045, .3], [0, .3]], C.naste, { seg: 12, fine: true })
  s.cyl(241.8, 1.16, 15.2, .052, .05, C.silver, { seg: 12, fine: true })
  s.box(245.2, 1.1, 5.7, .1, 1.6, 4.2, C.dark); for (const e of [-1.9, 1.9]) s.bar(245.2, 0, 5.7 + e, 245.2, 1.2, 5.7 + e, .1, C.dark)
  s.sign(`EAGLE S\n${String(DRUMS).replace(/(\d)(\d{3})$/, '$1 $2')} FAT ARSENIK`, 245.13, 1.9, 5.7, 4, 1.4, -PI / 2, { bg: '#f4f0e2', fg: '#16221d', glow: .6 })
}
// the bridge over the avenue and the rack: from the roof to the column, which holds its far end together with a trestle; and the
// short one from the column in to the rack's walkway
function bridge(s) {
  const { x, from, to } = BRIDGE, h = STORE.h, n = 10, l = (from - .3 - to) / n, legs = -29.3
  s.chunk('storebridge').trim(C.beam)
  catwalk(s, x, from - .3, x, to, h, { w: 1.5, p: C.beam, lamp: 'sodium' })
  for (const e of [-.75, .75]) { s.bar(x + e, h - 2, from - .3, x + e, h - 2, to, .14, C.beam); for (let k = 0; k < n; k++) { const a = from - .3 - l * k; s.bar(x + e, k % 2 ? h - .2 : h - 2, a, x + e, k % 2 ? h - 2 : h - .2, a - l, .1, C.beam) } }
  for (const e of [-1.05, 1.05]) { s.bar(x + e, 0, legs, x + e, h - 1.9, legs, .24, C.beam); s.post(x + e, legs, .16, 0, h - 2); s.box(x + e, 0, legs, .7, .3, .7, C.conc) } s.bar(x - 1.2, h - 2.1, legs, x + 1.2, h - 2.1, legs, .24, C.beam)
  for (const y of [1, 5.5, 15.4, 18.6]) { s.bar(x - 1.05, y, legs, x + 1.05, y + 3, legs, .1, C.beam); s.bar(x + 1.05, y, legs, x - 1.05, y + 3, legs, .1, C.beam) }
  catwalk(s, x, RACK_Z - .75, x, to, WALK, { w: 1.4, p: C.beam })
  s.trim()
  s.at(CRUDE.x, 0, CRUDE.z, 0, () => crudeUnit(s))
}
// what already stands on Eagle S's deck, in her own frame (oilship.js): seen from high up only
export function shipLoad(s, load) {
  s.chunk('shipload')
  let n = 0
  for (const z of [-13.6, -12.2, -7.2, 7.6, 12.2, 13.6]) for (let x = -52; x < 74; x += 1.4) {
    if (abs(x) < 16 || abs(x * 7.3 + z * 3.1) % 9 < 1.6) continue
    const type = (n * 7 + (z > 0 ? 1 : 0)) % 4, p = DRUM[type], h = n++ % 5 < 3 ? 2 : 1
    if (load) {
      for (let y = 0; y < h; y++) load(x, SHIP.D + .02 + y * UP, z, type, true)
      continue
    }
    for (const [a, b] of [[-.31, -.31], [.31, -.31], [-.31, .31], [.31, .31]]) { s.lathe(x + a, SHIP.D + .1, z + b, [[.29, 0], [.29, h * .95], [0, h * .95]], p, { seg: 6 }); s.lathe(x + a, SHIP.D + h * .95 - .33, z + b, [[.295, 0], [.295, .16]], BAND, { seg: 6 }) }
  }
}
// from the rack to the flare's tower
function towerway(s) {
  const { x, z, ring } = FLARE_TOWER, { z: z0, run, rest } = RISE, mid = (WALK + ring) / 2, z1 = z0 + run, z2 = z1 + rest, z3 = z2 + run, end = z - 2.45
  s.chunk('towerway').trim(C.beam)
  catwalk(s, x, RACK_Z + .75, x, z0, WALK, { w: 1.5, p: C.beam, lamp: 'sodium' })
  s.stairs(x, z0, x, z1, WALK, mid, 1.3); s.floor(x - .75, z1, x + .75, z2, mid, { rail: { e: true, w: true } }); s.stairs(x, z2, x, z3, mid, ring, 1.3)
  catwalk(s, x, z3, x, end, ring, { w: 1.5, p: C.beam })
  for (const [q, h] of [[11, WALK], [z0, WALK], [z1 + rest / 2, mid], [z3, ring]]) for (const e of [-.85, .85]) { s.bar(x + e, 0, q, x + e, h - .1, q, .2, C.steel); s.post(x + e, q, .14, 0, h - .5); if (e > 0) for (let y = 3; y < h - 2; y += 4) s.bar(x - e, y, q, x + e, y + 2, q, .08, C.steel) }
  s.sign('FACKLAN · 62 M\nTILLTRÄDE FÖRBJUDET', x, ring + 2.5, z3 + .6, 1.7, .5, PI, { bg: '#b8291f', fg: '#ffffff', glow: .6, double: true })
  // (on a frame over the catwalk, a foot on either side of it)
  for (const e of [-1, 1]) s.bar(x + e * .85, ring - .1, z3 + .6, x + e * .85, ring + 2.8, z3 + .6, .08, C.steel); s.bar(x - .85, ring + 2.8, z3 + .6, x + .85, ring + 2.8, z3 + .6, .08, C.steel)
  s.sign('STEGEN BORTTAGEN\nEFTER FÖRRA GÅNGEN', x + 3.6, 1.7, z, 1.9, .6, PI / 2, { bg: '#e2b526', fg: '#16221d', glow: .3, double: true }); s.bar(x + 3.55, 0, z, x + 3.55, 1.5, z, .07, C.dark)
  s.trim()
}
// where they come together: gaps in the railings (before anything is built)
export function storyOpenings(s) { s.open(BRIDGE.x, RACK_Z - .7, WALK, 1.4); s.open(FLARE_TOWER.x, RACK_Z + .7, WALK, 1.4); s.open(FLARE_TOWER.x, FLARE_TOWER.z - 2.45, FLARE_TOWER.ring, 1.4) }

// ---------- what hides the ship ----------
// where a point of the ship's own (along: -1 bow .. 1 stern, across in metres, y over the sea) is in the site's metres
export const onShip = (along, across, y) => { const [x, z] = fromHarbour(SHIP_AT.x + along * SHIP.L / 2, SHIP_AT.z + across); return [x, SEA + y, z] }
// sheets of steel inside the fence wherever it is so near the ship: [ax, az, bx, bz], 5 m high
export const SCREEN_H = 5
const HIDE = 185
let sheets = null
export function screens() {
  if (sheets) return sheets
  const [bx, , bz] = onShip(-1, 0, 0), [sx, , sz] = onShip(1, 0, 0), out = []
  for (const [a, b] of metres(fenceRuns())) {
    const l = hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, n = max(1, round(l / 6)), in1 = inside((a[0] + b[0]) / 2 + uz * 2, (a[1] + b[1]) / 2 - ux * 2) ? 1 : -1, ox = uz * in1 * .75, oz = -ux * in1 * .75
    for (let k = 0; k < n; k++) {
      const at = t => [a[0] + ux * l * t + ox, a[1] + uz * l * t + oz], [px, pz] = at(k / n), [qx, qz] = at((k + 1) / n)
      if (dSeg((px + qx) / 2, (pz + qz) / 2, [bx, bz], [sx, sz]) > HIDE) continue
      // (past the corners, so there is no slit to look through)
      const e0 = k ? 0 : 1, e1 = k === n - 1 ? 1 : 0
      out.push([px - ux * e0, pz - uz * e0, qx + ux * e1, qz + uz * e1])
    }
  }
  return sheets = out
}
function hide(s) {
  s.chunk('screens')
  screens().forEach(([ax, az, bx, bz], i) => {
    const l = hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, g = (x, z) => hill(x, z), y0 = min(g(ax, az), g(bx, bz)) - .6, n = round(l / .75)
    s.bar(ax, y0 + (SCREEN_H + .6) / 2, az, bx, y0 + (SCREEN_H + .6) / 2, bz, .06, SCREEN, { h: SCREEN_H + .6 })
    for (let k = 0; k < n; k++) { const t = (k + .5) / n * l; s.bar(ax + ux * t, y0, az + uz * t, ax + ux * t, y0 + SCREEN_H + .55, az + uz * t, .2, CLAD2, { fine: true }) }
    s.bar(ax, 0, az, ax, y0 + SCREEN_H + .7, az, .18, C.dark); s.line(ax, az, bx, bz, -2, 300, .12)
    if (i % 5 === 2) { const sg = inside((ax + bx) / 2 + uz * 2, (az + bz) / 2 - ux * 2) ? 1 : -1; s.sign(i % 2 ? 'HÄR FINNS INGET ATT SE' : 'VI BRYR OSS OM MILJÖN', (ax + bx) / 2 + uz * sg * .2, y0 + 3.1, (az + bz) / 2 - ux * sg * .2, 5.4, .8, atan2(uz * sg, -ux * sg), NASTE) }
  })
}

// ---------- the pipe rack's stairs ----------
// the only other way up on to that walkway: a gate at their foot, barred from the inside until somebody has come down that way.
// { x, z: the lowest step's middle; ux, uz: the way up; w }
export function rackStairs(s) {
  const [x, z] = RACK_PATHS[2].path[0]
  let best = null, bd = 16
  for (const r of s.ramps) { if (abs(r.y0 - lift(r.x0, r.z0)) > .3 || r.y1 - r.y0 < 1) continue; const d = hypot(r.x0 - x, r.z0 - z); if (d < bd) { bd = d; best = r } }
  const l = hypot(best.x1 - best.x0, best.z1 - best.z0)
  return { x: best.x0, z: best.z0, ux: (best.x1 - best.x0) / l, uz: (best.z1 - best.z0) / l, w: best.w }
}

// What such a gate hangs in, as is this other one's at the foot of the column (oilcrude.js CRUDE_STAIRS): two posts standing in the ground, a
// beam over them and bars along both sides of the first steps. Drawn in the gate's own metres: x: up the stairs, z: across; the leaf's hinges at z = -.65 (story/nasteworld.js)
export const GATE_W = 1.3, GATE_H = 2.5, GATE_L = 1.75
export function gateFrame(s) {
  const e = GATE_W / 2 + .06, top = GATE_H + .12
  for (const z of [-e, e]) {
    s.box(0, -.5, z, .34, .56, .34, C.conc); s.bar(0, -.4, z, 0, top, z, .12, C.rail)
    s.bar(GATE_L, -.4, z, GATE_L, GATE_H, z, .08, C.rail); for (const y of [.12, 1.3, GATE_H - .03]) s.bar(0, y, z, GATE_L, y, z, .06, C.rail)
    for (let k = 1; k < 13; k++) s.bar(k * GATE_L / 13, .12, z, k * GATE_L / 13, GATE_H - .03, z, .025, C.steel)
  }
  s.bar(0, top, -e - .06, 0, top, e + .06, .12, C.rail)
  for (const y of [.5, 2.1]) s.box(-.02, y, -e + .04, .12, .16, .1, C.dark)
}

// a body with radius r at (x, z) moved out of a barred way: a box from a to b along (ux, uz) from q, half wide to each side;
// from: which end it is pushed out at (-1: before it, 1: past it, 0: whichever is nearer). True if it was in it
export function barred(o, q, a, b, half, r, from = 0) {
  const dx = o.x - q.x, dz = o.z - q.z, u = dx * q.ux + dz * q.uz, v = -dx * q.uz + dz * q.ux
  if (u <= a - r || u >= b + r || abs(v) >= half + r) return false
  const side = abs(v) > half - .05 && half + r - abs(v) < min(u - a + r, b + r - u) && from === 0
  if (side) { const k = Math.sign(v) * (half + r) - v; o.x -= q.uz * k; o.z += q.ux * k; return true }
  const k = (from < 0 || from === 0 && u < (a + b) / 2 ? a - r : b + r) - u
  o.x += q.ux * k; o.z += q.uz * k
  return true
}
// the warehouse's door as such a way: in through it is +x
export const DOORWAY = { x: STORE.x0, z: STORE.door.z, ux: 1, uz: 0 }

// ---------- a picture of Eagle S ----------
// points along her deck and hull, both sides
const POINTS = [-.92, -.6, -.3, 0, .3, .6, .9].flatMap(a => [-1, 1].map(e => [a, e * SHIP.B * .42, SHIP.D - SHIP.draft + 7.6]))
export const FAR = 245, HIGH = 14, BEST = 45 // (further off she is only lights; lower down than HIGH over her deck, one sees her side; from BEST and up it is a good one from anywhere)
// up on the warehouse, or on the bridge from its roof
const onTop = (x, z, y) => x > STORE.x0 - 1 && x < STORE.x1 + 1 && z > BRIDGE.to - 9 && z < STORE.z1 + 1 && y > STORE.h
let aims = null
const aimAt = () => aims ??= POINTS.map(p => onShip(...p))
// does what stands there hide (bx, by, bz) from (ax, ay, az): a sheet of steel, or the warehouse
function hidden(ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dz = bz - az
  for (const [px, pz, qx, qz] of screens()) {
    const ex = qx - px, ez = qz - pz, det = dx * ez - dz * ex
    if (abs(det) < 1e-9) continue
    const t = ((px - ax) * ez - (pz - az) * ex) / det, u = ((px - ax) * dz - (pz - az) * dx) / det
    if (t > 0 && t < 1 && u >= 0 && u <= 1 && ay + (by - ay) * t < lift(px, pz) + hill(px, pz) + SCREEN_H - .6) return true
  }
  let t0 = 0, t1 = 1
  for (const [o, d, lo, hi] of [[ax, dx, STORE.x0, STORE.x1], [ay, by - ay, -5, STORE.h - .3], [az, dz, STORE.z0, STORE.z1]]) {
    if (abs(d) < 1e-9) { if (o < lo || o > hi) return false; continue }
    const a = (lo - o) / d, b = (hi - o) / d
    t0 = max(t0, min(a, b)); t1 = min(t1, max(a, b))
  }
  return t0 < t1
}
// what a picture taken from the eye at (x, y, z), looking yaw and pitch, shows of her: 'none' (she isn't in it), 'far',
// 'hidden', 'low' (from the side only), 'half' (somewhere else that is not high enough), or 'good' (from the warehouse's
// roof, near enough its edge to see her over it, or from higher still)
export function shipShot({ x, y, z, yaw, pitch = 0 }) {
  const [mx, my, mz] = onShip(0, 0, SHIP.D), dx = mx - x, dy = my - y, dz = mz - z, d = hypot(dx, dz)
  const off = (px, py, pz) => (-sin(yaw) * cos(pitch) * px + sin(pitch) * py - cos(yaw) * cos(pitch) * pz) / hypot(px, py, pz)
  // (so near, she is wider than the picture: it may be of her bow or her stern)
  if (off(dx, dy, dz) < .8 && !aimAt().some(p => off(p[0] - x, p[1] - y, p[2] - z) > .93)) return 'none'
  if (d > FAR) return 'far'
  const seen = aimAt().filter(p => !hidden(x, y, z, ...p)).length
  return seen < aimAt().length * .6 ? 'hidden' : y > BEST || onTop(x, z, y) ? 'good' : y > my + HIGH ? 'half' : 'low'
}

// ---------- the hole's edge ----------
const WIRE = paint(0x8c9498, .5)
function hole(s) {
  const { x, z, w } = HOLE, wire = (a, b, r = .018) => s.bar(...a, ...b, r * 2, WIRE)
  s.chunk('hole')
  // the mesh cut and folded back on both sides, and a strand left hanging over it
  for (const e of [-1, 1]) {
    const px = x + e * w / 2, y = hill(px, z)
    s.bar(px, y - .4, z, px + e * .06, y + 2.7, z, .08, C.iron)
    for (let k = 0; k < 9; k++) { const u = k / 8, h = y + .1 + u * 2.3, out = .75 * sin(u * PI * .8 + .4); wire([px, h, z], [px - e * .1 - e * .28 * (1 - u), h + .12, z - out]); if (k) { const v = (k - 1) / 8, o2 = .75 * sin(v * PI * .8 + .4); for (const m of [.33, .66, 1]) wire([px - e * (.1 + .28 * (1 - v)) * m, y + .1 + v * 2.3 + .12 * m, z - o2 * m], [px - e * (.1 + .28 * (1 - u)) * m, h + .12 * m, z - out * m], .012) } }
  }
  for (let k = 0; k < 10; k++) { const a = k / 10, b = (k + 1) / 10, f = t => [x - w / 2 + w * t, hill(x, z) + 2.75 - sin(t * PI) * .45, z]; wire(f(a), f(b), .02) }
}

// empty: with no arsenic in the warehouse
export function storySite(s, load, empty = false) { hole(s); hide(s); store(s, load, empty); bridge(s); towerway(s) }
