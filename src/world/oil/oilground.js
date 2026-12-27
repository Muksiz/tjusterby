// Sköldvik refinery from the inside: the ground it stands on. The map's coordinates made into metres, what is paved, the
// green hills, and the lie of the land: every unit, tank yard and building has a level pad of its own (PADS), some higher
// than others, and the ground slopes between them. What oilkit.js builds is raised by lift(x, z) where it stands, so racks,
// bridges and fences follow the slopes while a pad's own things stay level. No DOM, no three.js.
import { GATE, ROADS, TERMINAL, BUNDS, SPHERES, UNITS, OLD, COOLERS, STACKS, FLARES, BUILDINGS, VAPOUR, PUMPS, inFence } from '../refineryplan.js'
import { hillAt, paveAt, noise, within as inR } from '../refinerygreen.js'
import { clamp, smooth } from '../geo.js'

export const S = 2.4, MID = [855, 1556]
export const X = x => (x - MID[0]) * S, Z = z => (z - MID[1]) * S
export const mapX = x => x / S + MID[0], mapZ = z => z / S + MID[1]
export const R = ([x0, z0, x1, z1]) => [X(x0), Z(z0), X(x1), Z(z1)]
export { inR }
// the plot of a thing with its middle, w and d in the map's plan
export const plotOf = ({ x, z, w, d }) => R([x - w / 2, z - d / 2, x + w / 2, z + d / 2])
// (the map's sea, under a site that lies assets/oil/land.js PAD over it)
export const SEA = -12.24
export const BOX = { x0: X(764), x1: X(977), z0: Z(1371), z1: Z(1742) }
// the truck park, east of the loading terminal, bigger than the map's
export const PARK = [32, 24, 100, 139]
export const LOTS = [36, 94].flatMap(z => Array.from({ length: 11 }, (_, i) => ({ x: 38 + i * 5.6, z0: z, z1: z + 24 })))
export const GATE_AT = { x: X(GATE.x), z: Z(GATE.z), z0: Z(GATE.z0), z1: Z(GATE.z1), lane: GATE.lane * S }
export const CONTROL = { x: X(BUILDINGS[0].x), z: Z(BUILDINGS[0].z) }

// ---------- what is bigger or other here than on the map ----------
// the houses one can go into, in place of the map's office, canteen, store and laboratory: their middles, w along x by d
export const HOUSES = {
  office: { x: -189.6, z: 110.4, w: 33.6, d: 27, i: 1 }, canteen: { x: -189.6, z: 154, w: 33.6, d: 22, i: 2 },
  hall: { x: -189.6, z: 206.4, w: 36, d: 27, i: 3 }, lab: { x: -187.2, z: 348, w: 34, d: 23, i: 6 },
}
export const houseRect = (h, m = 0) => [h.x - h.w / 2 - m, h.z - h.d / 2 - m, h.x + h.w / 2 + m, h.z + h.d / 2 + m]
// the reactor pair and the regenerators, in the gap between the north line's eastern units
export const TWINS = { x: -31, z: -272, w: 62, d: 46 }
// the abandoned corner: the map's, and on through the woods round it to the fence
export const OLD_AT = R(OLD)
export const OLD_RECTS = [[OLD_AT[0] - 4, OLD_AT[1], OLD_AT[2] + 4, 442], [-214, 377, -140, 442]]
const FLARE1 = [X(FLARES[0][0]), Z(FLARES[0][1])]
// how far inside it (metres; under 0: outside), its edge uneven
export function wildness(x, z) {
  let d = -99
  for (const [x0, z0, x1, z1] of OLD_RECTS) d = Math.max(d, Math.min(x - x0, x1 - x, z - z0, z1 - z))
  return Math.min(d + (noise(x, z, 14, 41) - .5) * 5, Math.hypot(x - FLARE1[0], z - FLARE1[1]) - 15)
}
export const inWild = (x, z, m = 0) => wildness(x, z) > m

// ---------- paved, green ----------
const ROAD_AT = ROADS.map(({ pts: [a, b], w }) => [Math.min(a[0], b[0]) - w / 2, Math.min(a[1], b[1]) - w / 2, Math.max(a[0], b[0]) + w / 2, Math.max(a[1], b[1]) + w / 2]).map(R)
export const ROAD_RECTS = ROAD_AT
export const onRoad = (x, z, m = 0) => ROAD_AT.some(r => inR(r, x, z, m))
const TWIN_RECT = [TWINS.x - TWINS.w / 2, TWINS.z - TWINS.d / 2, TWINS.x + TWINS.w / 2, TWINS.z + TWINS.d / 2]
// where the ground is kept level and paved besides what the map has
const FLAT = [PARK, [272, -44, 300, -4], TWIN_RECT, ...Object.values(HOUSES).map(h => houseRect(h, 1.5)), [-172, 336, -160, 362]]
// the story's own (oilstory.js): its warehouse in the east with the distillation unit north of it (oilcrude.js), levelled down
// to y = 0, level ground by the hole in the fence, and under the changing room (oilsafety.js)
// and the old office (oilkeys.js).
// Only while the refinery is built for the story: storyGround(true) before anything asks how high the ground is
export const STORE_YARD = [234, -54, 290, 40], HOLE_YARD = [2, 426, 16, 437], ROOM_YARD = [-189.5, 362.7, -176.5, 373.8], KEYS_YARD = [-64, 420.5, -52, 432]
let story = false
export const storyIs = () => story
export function storyGround(on) { if (on !== story) { story = on; lifts = hills = null } }
const rectOut = ([x0, z0, x1, z1], x, z) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1))
// the clearings in the old corner where something was left standing: level, but not paved
const GLADES = [[-92, 415, -72, 429], [-137, 425, -88, 436], [-17, 425, -5, 436], [-45, 415, -23, 432], [-212, 416, -166, 424]]
const flatK = (x, z) => { let d = 99, g = 99; for (const r of FLAT) d = Math.min(d, rectOut(r, x, z)); for (const r of GLADES) g = Math.min(g, rectOut(r, x, z)); if (story) { d = Math.min(d, rectOut(STORE_YARD, x, z), rectOut(ROOM_YARD, x, z)); g = Math.min(g, rectOut(HOLE_YARD, x, z), rectOut(KEYS_YARD, x, z)) } return smooth(2, 20, d) * smooth(.5, 15, g) }
// how high the green hills rise over the lie of the land
const rawHill = (x, z) => hillAt(mapX(x), mapZ(z)) * 1.7 * flatK(x, z)
// how far from the asphalt's edge (under 0: on it)
export const pave = (x, z) => { let d = paveAt(mapX(x), mapZ(z)) * S; for (const r of FLAT) d = Math.min(d, rectOut(r, x, z) - 1); if (story) d = Math.min(d, rectOut(STORE_YARD, x, z) - 1, rectOut(ROOM_YARD, x, z) - 1); return d }
export const inside = (x, z) => inFence(mapX(x), mapZ(z))
export const wooded = (x, z) => !inWild(x, z) && hillAt(mapX(x), mapZ(z)) > .5 && noise(mapX(x), mapZ(z), 17, 12) > .3 && flatK(x, z) > .6

// ---------- the lie of the land ----------
// level pads: [x0, z0, x1, z1, height]. The gate, the avenue's west end, the terminal and the truck park are the level
// the rest is counted from; the north climbs unit by unit, the tank farm steps down to the shore, the south rises to the
// old corner and falls to the crude tanks
const HIGH = { unit: [9, 7.6, 3.4, 2, 9.2, 5.4, 3.6, 2, 1.5, .8, 0, 4.5, 3.8, 2.8], bund: [5.4, 5, 3.4, 4.8, 3.4, 2.8, 2.8, 2.8, 2.8, -1.2, 4.4, 4.4, 0] }
const pad = (x0, z0, x1, z1, y, m = 4.2) => [x0 - m, z0 - m, x1 + m, z1 + m, y]
const round = (x, z, r, y) => pad(x - r, z - r, x + r, z + r, y)
const [T0, , , T3] = R(TERMINAL.rect)
export const PADS = [
  [-320, -30, 112, 78, 0], [T0 - 8, 70, 112, T3 + 4, 0], [262, -80, 900, 60, 0], [-320, 70, -160, 126, 0],
  [...PARK.slice(0, 3), PARK[3] + 2, 0],
  ...UNITS.map((u, i) => pad(X(u.x - u.w / 2), Z(u.z - u.d / 2), X(u.x + u.w / 2), Z(u.z + u.d / 2), HIGH.unit[i])),
  ...BUNDS.map((b, i) => pad(...R(b.rect), HIGH.bund[i])),
  pad(...plotOf(VAPOUR), 2.6, 1.5), pad(...plotOf(PUMPS), .6, 1.5),
  pad(...TWIN_RECT, 7.6), pad(X(SPHERES[0].x) - 18, Z(1630) - 5, X(SPHERES.at(-1).x) + 9, Z(1635) + 6, .6), pad(X(820) - 18, Z(1630) - 5, X(820) + 18, Z(1635) + 5, .6),
  ...COOLERS.map(c => pad(X(c.x - c.w / 2) - 6, Z(c.z - c.d / 2), X(c.x + c.w / 2), Z(c.z + c.d / 2), 4)),
  ...STACKS.map(([x, z], i) => round(X(x), Z(z), 2.5, [9.2, 7.6, 7.6, 3.6, 2][i])),
  ...FLARES.map(([x, z], i) => round(X(x), Z(z), 9, i ? .6 : 6)),
  ...[[2, .8], [3, 1.8], [4, 2.8], [5, 3.8], [6, 5]].map(([i, y]) => { const b = BUILDINGS[i], h = Object.values(HOUSES).find(q => q.i === i); return h ? pad(...houseRect(h), y) : pad(...R([b.x - b.w / 2, b.z - b.d / 2, b.x + b.w / 2, b.z + b.d / 2]), y) }),
  ...BUILDINGS.slice(7).map(b => pad(...R([b.x - b.w / 2, b.z - b.d / 2, b.x + b.w / 2, b.z + b.d / 2]), 0)),
]
const padOut = ([x0, z0, x1, z1], x, z) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1))
function lie(x, z) {
  let s = 0, w = 0
  for (const p of PADS) { const d = padOut(p, x, z); if (d < .01) return p[4]; const k = 1 / (d * d * (1 + d * .02)); s += p[4] * k; w += k }
  return s / w
}
// worked out once on a grid CELL metres apart; the ground's sheet (assets/oil/land.js) has its corners at the same
// places, and both are cut into triangles the same way, so what is raised by it stands on what is drawn
export const CELL = 4, M = 24
const GX = Math.round((BOX.x1 - BOX.x0 + 2 * M) / CELL) + 1, GZ = Math.round((BOX.z1 - BOX.z0 + 2 * M) / CELL) + 1
export const gridX = i => BOX.x0 - M + i * CELL, gridZ = j => BOX.z0 - M + j * CELL
export const GRID_N = [GX, GZ]
let lifts = null, hills = null
function grids() {
  lifts = new Float32Array(GX * GZ); hills = new Float32Array(GX * GZ)
  for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) { lifts[j * GX + i] = lie(gridX(i), gridZ(j)) * (story ? smooth(CELL, 18, rectOut(STORE_YARD, gridX(i), gridZ(j))) : 1); hills[j * GX + i] = rawHill(gridX(i), gridZ(j)) }
}
function sample(a, x, z) {
  const u = clamp((x - BOX.x0 + M) / CELL, 0, GX - 1.001), v = clamp((z - BOX.z0 + M) / CELL, 0, GZ - 1.001), i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, o = j * GX + i, A = a[o], B = a[o + 1], C = a[o + GX], D = a[o + GX + 1]
  return p + q < 1 ? A + (B - A) * p + (C - A) * q : D + (C - D) * (1 - p) + (B - D) * (1 - q)
}
export function lift(x, z) { if (!lifts) grids(); return sample(lifts, x, z) }
export function hill(x, z) { if (!hills) grids(); return sample(hills, x, z) }
const APRON = [GATE_AT.x - 44, GATE_AT.z0 - 2, GATE_AT.x + 1, GATE_AT.z1 + 2]
export function ground(x, z) { return inside(x, z) ? hill(x, z) + lift(x, z) : inR(APRON, x, z) ? 0 : -30 }

// ---------- the pond of oil ----------
// the old settling basin in the woods (oilforest.js): its middle, and out to the middle of its concrete rim, which is as wide
// as POND_RIM and level all round. The oil stands OIL under its top; under it the bed slopes from the rim, a step down, to the
// deep, waist high, so that one walks out again anywhere
export const POND = { x: -34, z: 424, w: 17, d: 13 }, POND_RIM = .5, OIL = .12
const SHALLOW = .22, DEEP = .95, SLOPE = 2.4
export function pondTop() {
  let top = -Infinity
  for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const x = POND.x + i * POND.w / 2, z = POND.z + j * POND.d / 2; top = Math.max(top, hill(x, z) + lift(x, z)) }
  return top + .12
}
// how far in from the rim, along the shorter way (under 0: not in it)
const pondIn = (x, z) => Math.min(POND.w / 2 - Math.abs(x - POND.x), POND.d / 2 - Math.abs(z - POND.z)) - POND_RIM / 2
// its bed at (x, z), or null outside it
export function pondBed(x, z) { const e = pondIn(x, z); return e < 0 ? null : pondTop() - SHALLOW - (DEEP - SHALLOW) * smooth(0, SLOPE, e) }
// how deep in the oil feet at y are (metres), 0 outside it or over it
export const oilDeep = (x, z, y) => pondIn(x, z) < 0 ? 0 : Math.max(0, pondTop() - OIL - y)

// ---------- the pipe racks' lines ----------
const SP = 818
export const RACK_PATHS = [
  { path: [[SP, 1410], [SP, 1534]], towers: [0, 1] },
  { path: [[SP, 1457.5], [870, 1457.5], [870, 1462.5], [960, 1462.5]], towers: [1], from: 'joined' },
  { path: [[936, 1515], [936, 1546], [972, 1546]], towers: [0] },
  { path: [[819, 1617], [798, 1617], [798, 1672], [889, 1672]], towers: [0] },
].map(r => ({ ...r, path: r.path.map(([x, z]) => [X(x), Z(z)]) }))
export const nearRack = (x, z, m = 5.4) => RACK_PATHS.some(({ path }) => path.some((p, i) => { const q = path[i + 1]; if (!q) return false; const lx = q[0] - p[0], lz = q[1] - p[1], t = clamp(((x - p[0]) * lx + (z - p[1]) * lz) / (lx * lx + lz * lz), 0, 1); return Math.hypot(x - p[0] - lx * t, z - p[1] - lz * t) < m }))
