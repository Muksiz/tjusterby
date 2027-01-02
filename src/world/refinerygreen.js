// What is paved and what is green on the refinery's site (no DOM, no three.js). Asphalt lies only round what stands and
// drives there, its edge uneven; everything between is the map's own ground: meadow, and wooded hills where there is
// room (refinery.js levelRefinery raises them, forest.js plants them from the ground picture). The abandoned corner
// (refineryplan.js OLD) has broken asphalt, with trees and bushes growing up through it.
import { rng, inPoly, dSeg, smooth } from './geo.js'
import { KIND } from './paint.js'
import {
  FENCE, ROADS, TERMINAL, PARKING, OLD, UNITS, BUNDS, TANKS, FLARES, GATE, RACKS, RACK_W, BUILDINGS, footprints, rackRuns, unitHut, onYard,
} from './refineryplan.js'

// a road's piece from a to b as a rectangle, on past its ends by half its width (so the corners are square). The site's
// roads all run along x or z
export const roadRect = ([a, b], w) => [Math.min(a[0], b[0]) - w / 2, Math.min(a[1], b[1]) - w / 2, Math.max(a[0], b[0]) + w / 2, Math.max(a[1], b[1]) + w / 2]
export const within = ([x0, z0, x1, z1], x, z, m = 0) => x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m
const rectDist = ([x0, z0, x1, z1], x, z) => {
  const dx = Math.max(x0 - x, x - x1), dz = Math.max(z0 - z, z - z1)
  return dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz)
}
const edgeDist = (x, z) => FENCE.reduce((d, p, i) => Math.min(d, dSeg(x, z, p, FENCE[(i + 1) % FENCE.length])), Infinity)

// smooth noise over the map, 0..1, its cells `size` units
const hash = (i, j, s) => { const v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v) }
const ease = t => t * t * (3 - 2 * t)
export function noise(x, z, size, s) {
  const u = x / size, v = z / size, i = Math.floor(u), j = Math.floor(v), a = ease(u - i), b = ease(v - j)
  const top = hash(i, j, s) + (hash(i + 1, j, s) - hash(i, j, s)) * a, low = hash(i, j + 1, s) + (hash(i + 1, j + 1, s) - hash(i, j + 1, s)) * a
  return top + (low - top) * b
}

// ---------- what is paved ----------
// how far the asphalt reaches out round each thing (a footprint's kind)
const MARGIN = { unit: 2, bund: 1.7, building: 2.2, control: 2.2, hut: 1.4, cooler: 2.2, sphere: 2.2, bullet: 1.6, stack: 1.4, flare: 2.6, mast: 1.3, guard: 1 }
// and the yards between them: before the western buildings' doors, the equipment hall's, the terminal's way in and out, the truck parking, the way on to
// the jetty, and the paths out to the flares and the cooling tower
const YARDS = [
  ...BUILDINGS.filter(b => b.x < 785).map(b => [b.x - b.w / 2, b.z + b.d / 2, 787, b.z + b.d / 2 + 3.5]),
  [872, 1532, 911, 1539], [794, 1557, 866, 1567], [866, 1558, 898, 1588], [962, 1547.5, 975, 1559.5],
  [775, FLARES[0][1] - 1.2, 790, FLARES[0][1] + 1.2], [FLARES[1][0] - 1.3, 1558, FLARES[1][0] + 1.3, FLARES[1][1]], [889, 1704, 892, 1726],
]
const ROAD_RECTS = ROADS.map(r => roadRect(r.pts, r.w))
const HARD = [
  ...ROAD_RECTS.map(rect => ({ rect, m: 1 })), { rect: TERMINAL.rect, m: 1.2 }, ...PARKING.map(rect => ({ rect, m: 1.6 })), ...YARDS.map(rect => ({ rect, m: 1 })),
  ...footprints().map(f => ({ ...f, m: MARGIN[f.kind] ?? 1.5 })),
]
const hardDist = (x, z) => HARD.reduce((d, f) => Math.min(d, (f.rect ? rectDist(f.rect, x, z) : Math.hypot(x - f.x, z - f.z) - f.r) - f.m), Infinity)
export const inOld = (x, z, m = 0) => within(OLD, x, z, m)
const RUNS = RACKS.flatMap(r => rackRuns(r.path))
const rackDist = (x, z) => RUNS.reduce((d, r) => Math.min(d, dSeg(x, z, r.from, r.to)), Infinity) - RACK_W / 2

// Both worked out once, the first time they are asked for, on a grid over the site GRID apart: pave (0 at the asphalt's
// edge, under 0 on it) and hill (how high the green ground rises over the site's level)
export const GRID = 2
let site = null
export function siteGrid() {
  if (site) return site
  const xs = FENCE.map(p => p[0]), zs = FENCE.map(p => p[1]), x0 = Math.min(...xs) - 8, z0 = Math.min(...zs) - 8
  const w = Math.ceil((Math.max(...xs) + 8 - x0) / GRID) + 1, d = Math.ceil((Math.max(...zs) + 8 - z0) / GRID) + 1
  const pave = new Float32Array(w * d), hill = new Float32Array(w * d)
  for (let j = 0, k = 0; j < d; j++) for (let i = 0; i < w; i++, k++) {
    const x = x0 + i * GRID, z = z0 + j * GRID, inside = inPoly(x, z, FENCE), e = edgeDist(x, z), h = hardDist(x, z)
    let p = h + (noise(x, z, 5, 5) - .5) * 1.8
    // (the abandoned corner: the grass has broken through in patches)
    if (inOld(x, z)) p = Math.max(p, (noise(x, z, 6, 8) - .52) * 14)
    pave[k] = inside ? Math.max(p, -e) : Math.max(p, e)
    // (level by everything paved, under the racks and along the fence, whose posts stand at the site's level)
    const room = inside ? Math.min(h, rackDist(x, z) - 1, e - 2) : 0
    hill[k] = smooth(1.5, 11, room) * (3 + 5 * noise(x, z, 24, 9))
  }
  return site = { x0, z0, w, d, pave, hill }
}
const sample = (data, x, z, out) => {
  const { x0, z0, w, d } = siteGrid(), u = (x - x0) / GRID, v = (z - z0) / GRID, i = Math.floor(u), j = Math.floor(v)
  if (i < 0 || j < 0 || i >= w - 1 || j >= d - 1) return out
  const k = j * w + i, a = u - i, b = v - j
  return (data[k] * (1 - a) + data[k + 1] * a) * (1 - b) + (data[k + w] * (1 - a) + data[k + w + 1] * a) * b
}
export const paveAt = (x, z) => sample(siteGrid().pave, x, z, 99)
export const hillAt = (x, z) => sample(siteGrid().hill, x, z, 0)

// ---------- what grows ----------
const OLD_UNITS = UNITS.filter(u => u.old), OLD_TANKS = TANKS.filter(t => BUNDS[t.bund].old)
const wild = (x, z) => noise(x, z, 8, 11)
// is there room in the abandoned corner for a trunk: between its tanks, round the edges of its units, through its asphalt
function roomInOld(x, z, r) {
  if (!inOld(x, z, -1) || rackDist(x, z) < 1 + r * .4) return false
  if (OLD_TANKS.some(t => Math.hypot(x - t.x, z - t.z) < t.r + .5 + r * .2)) return false
  for (const u of OLD_UNITS) {
    if (within([u.x - u.w / 2 + 3, u.z - u.d / 2 + 3, u.x + u.w / 2 - 3, u.z + u.d / 2 - 3], x, z, r * .2)) return false
    const h = unitHut(u)
    if (within([h.x - h.w / 2, h.z - h.d / 2, h.x + h.w / 2, h.z + h.d / 2], x, z, .6)) return false
  }
  return !ROAD_RECTS.some((q, i) => within(q, x, z, .5) && !ROADS[i].old)
}
// may something with a crown r wide grow at (x, z), on the site or beside it
export function growFree(x, z, r) {
  const inside = inPoly(x, z, FENCE), e = edgeDist(x, z)
  if (e < Math.min(r, 1.8)) return false
  // (outside: not in the gateway, nor on what is paved before it)
  if (!inside) return !within([GATE.end[0] - 4, GATE.z0 - 1, GATE.x, GATE.z1 + 1], x, z, r) && !onYard(x, z, r + .3)
  if (inOld(x, z)) return r > 1 ? roomInOld(x, z, r) : paveAt(x, z) > .3
  return paveAt(x, z) > .2 + r * .5 && rackDist(x, z) > (r > 1 ? r * .5 : -9)
}
// before the hole in the fence by the abandoned corner (oil/oilstory.js HOLE_ON_MAP) no trees stand, down to the gravel road that
// ends there, and wider towards it, so that it is seen from there. (Grass does)
const GLADE = { x: 858, z0: 1736, z1: 1759, w0: 4, w1: 8 }
export const inGlade = (x, z) => z > GLADE.z0 && z < GLADE.z1 && Math.abs(x - GLADE.x) < GLADE.w0 + (GLADE.w1 - GLADE.w0) * (z - GLADE.z0) / (GLADE.z1 - GLADE.z0)
// the ground picture's kinds (idx, its frame G) on the site and WILD round it: meadow, with forest on the hills and in
// patches, in place of the industrial ground the map has there
export const WILD = 45
export function greenSite(idx, G, keep = () => false) {
  const { x0, z0, w, d } = siteGrid(), m = WILD
  for (let j = Math.max(0, Math.floor(z0 - m - G.z0)); j < Math.min(G.h, z0 + d * GRID + m - G.z0); j++) for (let i = Math.max(0, Math.floor(x0 - m - G.x0)); i < Math.min(G.w, x0 + w * GRID + m - G.x0); i++) {
    const x = G.x0 + i + .5, z = G.z0 + j + .5, k = j * G.w + i, kind = idx[k]
    // (inside the fence a pool of the map's is filled in: refinery.js levelRefinery)
    const fenced = inPoly(x, z, FENCE)
    if (!fenced && (kind === KIND.water || kind === KIND.sea || kind === KIND.shore)) continue
    if (fenced) {
      const trees = inOld(x, z) ? wild(x, z) > .5 : hillAt(x, z) > .5 && noise(x, z, 17, 12) > .3
      idx[k] = trees ? KIND.forest : KIND.meadow
    } else if (kind === KIND.ind && !keep(x, z) && edgeDist(x, z) < m * (.6 + .4 * noise(x, z, 15, 14))) idx[k] = noise(x, z, 21, 13) > .48 ? KIND.forest : KIND.meadow
  }
}
// the bushes in the abandoned corner: { x, z, s (size), up (on what: 0 the ground, 1 a tank's roof), a }
export function oldBushes() {
  const r = rng(63), out = [], [x0, z0, x1, z1] = OLD
  for (const t of OLD_TANKS) {
    for (let k = 0; k < 4; k++) { const a = r() * 6.28; out.push({ x: t.x + Math.cos(a) * (t.r + .35), z: t.z + Math.sin(a) * (t.r + .35), s: r.range(.5, 1.1), up: 0, a }) }
    if (r() < .6) out.push({ x: t.x + r.range(-1, 1), z: t.z + r.range(-1, 1), s: r.range(.4, .8), up: t.h, a: r() * 6.28 })
  }
  for (let k = 0; k < 260 && out.length < 110; k++) {
    const x = r.range(x0, x1), z = r.range(z0, z1)
    if (roomInOld(x, z, .6)) out.push({ x, z, s: r.range(.4, 1.2), up: 0, a: r() * 6.28 })
  }
  return out
}
