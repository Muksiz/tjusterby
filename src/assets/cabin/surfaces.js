// What the cabin's things are made of: the home's surfaces (home/surfaces.js) and the cabin's own, painted into the same
// kind of texture array, so everything solid in the house is one material. pieces.js piece() takes these specs as they are.
import { uniform, renderGroup } from 'three/tsl'
import * as THREE from 'three/webgpu'
import { CABIN_GRID, CABIN_SIZE } from '../../world/cabin/cabinlight.js'
import { PAINT, SURF, at, cellsAt, cloud, createSurfaces, fr, noise, paintSurfaces, step } from '../home/surfaces.js'

const n = Object.keys(SURF).length
export const CSURF = {
  ...SURF,
  log: { i: n, size: [2.4, .5], depth: .004, rough: .62, grain: true, vary: .1 },
  plank: { i: n + 1, size: [3.2, .96], depth: .0032, rough: .42, grain: true },
  bead: { i: n + 2, size: [.8, 2.4], depth: .005, rough: .55 },
  knit: { i: n + 3, size: [.12, .12], depth: .004, rough: .96 },
  rag: { i: n + 4, size: [.16, .12], depth: .004, rough: .96 },
  fur: { i: n + 5, size: [.3, .3], depth: .02, rough: 1 },
  granite: { i: n + 6, size: [1.6, 1.6], depth: .012, rough: .86 },
  shingle: { i: n + 7, size: [1.6, 1.2], depth: .012, rough: .92 },
  duff: { i: n + 8, size: [1.4, 1.4], depth: .02, rough: 1 },
  gravel: { i: n + 9, size: [.7, .7], depth: .016, rough: .95 },
  birch: { i: n + 10, size: [.7, .5], depth: .004, rough: .72 },
  leather: { i: n + 11, size: [.22, .22], depth: .0014, rough: .46 },
  whitewash: { i: n + 12, size: [1.1, 1.1], depth: .009, rough: .92 },
  hex: { i: n + 13, size: [.4, .4], depth: .0014, rough: .24 },
  // (other names for the home's own: card and paper, a woollen pile)
  paper: { ...SURF.plain, size: [.4, .4], rough: .84 }, pile: { ...SURF.wool, size: [.26, .26] },
}
const cell = { d: 0, edge: 0, id: 0 }
const OWN = [
  // a hewn log: u along it: long checks, knots with the grain bent round them, the axe's faint facets
  (u, v, o) => {
    cellsAt(u, v, 4, 201, cell)
    const knot = cell.id > .7 ? 1 - step(.02, .13, cell.d) : 0, bend = cell.id > .7 ? (1 - step(.05, .4, cell.d)) * .05 : 0
    const g = noise(u, v + bend, 5, 60, 202), fine = noise(u, v + bend, 14, 160, 203), axe = noise(u, v, 18, 3, 204)
    const check = step(.77, .9, noise(u, v, 4, 30, 205)) * step(.35, .55, noise(u, v, 6, 4, 206))
    o.h = .55 + g * .16 + axe * .22 - check * .6 - knot * .08
    o.t = 1.03 + (g - .5) * .2 + (fine - .5) * .1 + (cloud(u, v, 3, 207) - .5) * .22 - check * .5 - knot * .42; o.w = knot * .6 + g * .16; o.r = check * .2 - axe * .05
  },
  // a floor of planks 16 cm wide, their seams and butted ends, worn along the middle
  (u, v, o) => {
    const row = Math.floor(v * 6), y = fr(v * 6), cut = at(row, 3, 211), x = fr(u * 1 + cut), id = at(row, 0, 212)
    const seam = 1 - step(.012, .035, Math.min(y, 1 - y)), end = 1 - step(.0006, .002, Math.min(x, 1 - x))
    const dv = v + id * .37, grain = noise(u, dv, 5, 120, 213), ring = fr((dv + (noise(u, dv, 3, 4, 214) - .5) * .06) * 26), line = step(0, .7, ring) * (1 - step(.8, 1, ring))
    cellsAt(u, dv, 5, 215, cell)
    const knot = cell.id > .74 ? 1 - step(.03, .12, cell.d) : 0, gap = Math.max(seam, end)
    o.h = .7 + grain * .16 + line * .06 - gap * .7; o.t = 1.02 + (id - .5) * .16 - line * .1 + (grain - .5) * .12 - knot * .34 - gap * .55; o.w = line * .35 + knot * .5; o.r = (grain - .5) * .2 + gap * .3 + (cloud(u, v, 4, 216) - .5) * .18
  },
  // matchboard: boards 10 cm wide standing, a bead along each joint
  (u, v, o) => {
    const x = fr(u * 8), e = Math.min(x, 1 - x), groove = 1 - step(.012, .04, e), bead = step(.05, .08, x) * (1 - step(.12, .15, x)), id = at(Math.floor(u * 8), 1, 221)
    const g = noise(u, v, 90, 5, 222)
    o.h = .62 + bead * .22 - groove * .62 + g * .08; o.t = 1.01 + (id - .5) * .05 + (g - .5) * .05 - groove * .42; o.r = groove * .2
  },
  // stocking stitch: columns of small vees
  (u, v, o) => {
    const x = fr(u * 12), y = fr(v * 14 + Math.abs(x - .5) * 1.1), side = Math.abs(x - .5) * 2, yarn = 1 - Math.pow(Math.abs(y - .5) * 2, 2), edge = 1 - (1 - step(0, .14, side)) * .5
    o.h = yarn * .75 * edge * (1 - step(.82, 1, side) * .7) + .1; o.t = .72 + yarn * .26 * edge + noise(u, v, 60, 60, 231) * .08 - step(.85, 1, side) * .14
  },
  // a rag rug: thick wefts beaten together, the warp's dots between
  (u, v, o) => {
    const r = Math.floor(v * 8), y = fr(v * 8), x = fr(u * 6 + (r % 2) * .5), hump = Math.sin(y * Math.PI), pinch = 1 - (1 - step(.0, .14, Math.min(x, 1 - x))) * .55
    o.h = hump * pinch * .8 + noise(u, v, 40, 60, 241) * .2; o.t = .74 + hump * .24 * pinch + (noise(u, v, 24, 16, 242) - .5) * .22
  },
  // sheepskin
  (u, v, o) => {
    const w = (noise(u, v, 7, 7, 251) - .5) * .22, a = noise(u + w, v + w, 60, 16, 252), b = noise(u - w, v + w, 18, 70, 253)
    cellsAt(u + w, v, 9, 254, cell)
    o.h = a * .35 + b * .25 + (1 - cell.d) * .4; o.t = .74 + a * .16 + b * .1 + (1 - Math.min(1, cell.d)) * .18; o.w = .1 - a * .1
  },
  // granite with lichen on it
  (u, v, o) => {
    const speck = noise(u, v, 150, 150, 261), dark = step(.66, .8, noise(u, v, 110, 110, 262)), big = cloud(u, v, 4, 263), lich = step(.62, .74, cloud(u, v, 9, 264)) * step(.4, .6, noise(u, v, 4, 4, 265))
    cellsAt(u, v, 3, 266, cell)
    const crack = 1 - step(0, .018, cell.edge)
    o.h = big * .6 + speck * .16 + lich * .08 - crack * .3; o.t = .84 + speck * .22 - dark * .28 + (big - .5) * .24 + lich * .22 - crack * .3; o.w = -lich * .5 + speck * .2
  },
  // felt shingles in offset rows, moss in the joints
  (u, v, o) => {
    const row = Math.floor(v * 8), y = fr(v * 8), x = fr(u * 6 + (row % 2) * .5), id = at(Math.floor(u * 6 + (row % 2) * .5) % 6, row, 271), gap = 1 - step(.01, .04, Math.min(x, 1 - x)), lip = 1 - step(0, .1, y)
    const grit = noise(u, v, 180, 140, 272), moss = step(.6, .75, cloud(u, v, 6, 273) + lip * .12)
    o.h = (1 - y) * .5 + grit * .16 - gap * .4 + moss * .25; o.t = .82 + id * .2 + grit * .22 - gap * .3 - lip * .34 + moss * .1; o.w = -moss * .9
  },
  // the ground of a pine wood: needles, crumbs, bits of moss
  (u, v, o) => {
    cellsAt(u, v, 22, 281, cell)
    const a = step(.72, .8, noise(u, v, 90, 12, 282)), b = step(.72, .8, noise(u, v, 14, 80, 283)), c = cloud(u, v, 5, 284)
    o.h = (1 - cell.d) * .4 + (a + b) * .22 + c * .3; o.t = .72 + (cell.id - .5) * .3 + (a + b) * .14 + c * .24; o.w = (a + b) * .4 - step(.5, .7, c) * .5
  },
  (u, v, o) => {
    cellsAt(u, v, 16, 291, cell)
    const s = 1 - step(.2, .62, cell.d)
    o.h = s * (.5 + cell.id * .5); o.t = .56 + s * (.34 + cell.id * .3) + noise(u, v, 90, 90, 292) * .1; o.w = (cell.id - .5) * .6
  },
  // birch bark: white, peeling, with dark dashes across (u round the stem)
  (u, v, o) => {
    const dash = step(.7, .8, noise(u, v, 7, 60, 301)) * step(.45, .6, noise(u, v, 12, 14, 302)), scar = step(.72, .84, cloud(u, v, 5, 303)), f = noise(u, v, 20, 120, 304)
    o.h = .6 + f * .15 - dash * .4 + scar * .3; o.t = 1.02 + (f - .5) * .1 - dash * .68 - scar * .6; o.w = dash * .2 + (noise(u, v, 4, 4, 305) - .5) * .3
  },
  (u, v, o) => { cellsAt(u, v, 14, 311, cell); const c = step(0, .16, cell.edge); o.h = c * .7 + noise(u, v, 60, 60, 312) * .3; o.t = .86 + c * .12 + (cloud(u, v, 4, 313) - .5) * .2; o.r = (1 - c) * .25 },
  // limewash over brick and rubble: brushed, lumpy, the joints just showing
  (u, v, o) => {
    const row = Math.floor(v * 13), x = fr(u * 4 + (row % 2) * .5), y = fr(v * 13), e = Math.min(Math.min(x, 1 - x) * 3, Math.min(y, 1 - y)), brick = step(.03, .2, e), big = cloud(u, v, 5, 321), brush = noise(u, v, 10, 120, 322) * .5 + noise(u, v, 100, 12, 323) * .5
    o.h = brick * .42 + big * .36 + brush * .22; o.t = .96 + (big - .5) * .1 + (brush - .5) * .06 - (1 - brick) * .06; o.w = (big - .4) * .2
  },
  // small six-sided floor tiles
  (u, v, o) => {
    const s = 8, x = u * s, y = v * s * 1, gx = Math.round(x), gy = Math.round(y), dx = x - gx, dy = y - gy, odd = (((gx + gy) % 2) + 2) % 2
    const e = .5 - Math.max(Math.abs(dx), Math.abs(dy)), face = step(.02, .07, e - Math.max(0, Math.abs(dx) + Math.abs(dy) - .72))
    o.h = face; o.t = face ? (odd ? .98 : .9) + (at(gx & 7, gy & 7, 331) - .5) * .08 : .62; o.r = (1 - face) * .6
  },
]
export const CPAINT = [...PAINT, ...OWN]

// The cabin's surfaces (home/surfaces.js createSurfaces). room: what is mirrored indoors, moved to the room one is in
export function createCabinSurfaces(opts = {}) {
  const at = uniform(new THREE.Vector3(-3.5, 1.7, -2)).setGroup(renderGroup), size = uniform(new THREE.Vector3(7, 5, 6)).setGroup(renderGroup)
  const S = createSurfaces({ ...opts, painted: opts.painted ?? paintAll(opts.size ?? 16), grid: CABIN_GRID, gridSize: CABIN_SIZE, box: { at, size }, warmed: () => 1, packed: true })
  S.room = { at: at.value, size: size.value }
  return S
}
function paintAll(size) { const g = paintSteps(size); let s; do s = g.next(); while (!s.done); return s.value }
export const paintSteps = size => paintSurfaces(size, CSURF, CPAINT)
