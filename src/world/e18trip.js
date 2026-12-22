// The E18 between the main map and Lovisa (issue #375): LEN units of motorway through a corridor of fields, forest and
// cuttings, only there in first person. All of it worked out here, in the main map's coordinates: its line, its hills,
// what stands beside it, the flyovers, the land's height, and where the world changes from one board to the other.
// s runs along it from the main map's edge (0) to Lovisa's (LEN), u across it, to the right of the way to Lovisa.
// No DOM, no three.js (trip.js draws it).
import { clamp, lerp, rng, smooth } from './geo.js'
import { roadLandSteps } from './roadland.js'
import { finish } from './slices.js'
import { streets } from './roadgraph.js'
import { ALPHA } from '../map/style.js'
import { KIND, KIND_ALPHA, kindOfArea } from './paint.js'
import { houseGrid } from './forest.js'
import { LOVISA_EDGE } from './tripedge.js'

export const LEN = 20000
// how far the land reaches to each side, and how far it carries on past the boards' edges, which cut it
export const HALF = 170, PAST = 260
// where the E18 leaves the main map (by its north edge) and comes into Lovisa (by its west edge), each with its points
// just inside (TAIL: the road carries on over them a hair under the board's own, so the slanting joint is not seen).
// tests/e18trip.test.js holds them against the maps
export const EXIT = { x: 2778.933, z: -227.273, y: 7.952, h: Math.atan2(-1.464, 2.13) }
export const ENTRY = { x: -227.273, z: 166.41, y: 3.397, h: Math.atan2(.433, 4.479) }
const EXIT_TAIL = [[2767.639, -220.685, 7.912], [2776.803, -225.809, 8.024]], ENTRY_TAIL = [[-222.794, 166.843, 3.418], [-212.344, 167.848, 3.733]]
const TAIL_UNDER = .03
// the boards' common rectangle, each in its own coordinates (scale.js)
const RECT = { x0: -227.273, z0: -227.273, x1: 3181.818, z1: 2500 }

// value noise, 0 to 1, smooth, the same every time
const hash = (i, j, k) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
function noise(x, z, k) {
  const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
  return lerp(lerp(hash(i, j, k), hash(i + 1, j, k), a), lerp(hash(i, j + 1, k), hash(i + 1, j + 1, k), a), b)
}

// ---------- the line ----------
const DS = 2, N = LEN / DS
const line = (() => {
  // long, easy bends: the heading swings a few degrees to each side of east, eased to the boards' own at the ends
  const swing = s => .1 * Math.sin(s / 3300 * 2 * Math.PI + .4) + .05 * Math.sin(s / 1700 * 2 * Math.PI + 2)
  const EASE = 1300, X = new Float64Array(N + 1), Z = new Float64Array(N + 1), H = new Float64Array(N + 1)
  const heading = s => lerp(EXIT.h, lerp(swing(s), ENTRY.h, smooth(LEN - EASE, LEN, s)), smooth(0, EASE, s))
  X[0] = EXIT.x; Z[0] = EXIT.z; H[0] = EXIT.h
  for (let i = 1; i <= N; i++) {
    const h = heading((i - .5) * DS)
    X[i] = X[i - 1] + Math.cos(h) * DS; Z[i] = Z[i - 1] + Math.sin(h) * DS; H[i] = heading(i * DS)
  }
  return { X, Z, H }
})()
// Lovisa's coordinates + OFFSET = the corridor's
export const OFFSET = [line.X[N] - ENTRY.x, line.Z[N] - ENTRY.z]

// the road's height: from one board's to the other's, over slight hills
export const roadY = s => {
  const c = clamp(s, 0, LEN), hills = 5 + 3.4 * Math.sin(c / 1700 * 2 * Math.PI) + 1.5 * Math.sin(c / 820 * 2 * Math.PI + 1)
  return lerp(EXIT.y, ENTRY.y, c / LEN) + hills * smooth(0, 900, c) * smooth(0, 900, LEN - c)
}
// the road's middle at s, its heading with it (straight on past the ends): into out { x, z, dx, dz }
export function along(s, out = {}) {
  const c = clamp(s, 0, LEN), k = Math.min(N - 1, Math.floor(c / DS)), f = c / DS - k, h = lerp(line.H[k], line.H[k + 1], f)
  out.dx = Math.cos(h); out.dz = Math.sin(h)
  out.x = lerp(line.X[k], line.X[k + 1], f) + out.dx * (s - c); out.z = lerp(line.Z[k], line.Z[k + 1], f) + out.dz * (s - c)
  return out
}
// (s, u) of a point, into out: the road never turns back, so x gives nearly where, and a few steps along it the rest
const _a = {}
export function project(x, z, out = {}) {
  let lo = 0, hi = N
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (line.X[m] <= x) lo = m; else hi = m }
  let s = lo * DS + (x - line.X[lo])
  for (let i = 0; i < 8; i++) {
    along(s, _a)
    const ds = (x - _a.x) * _a.dx + (z - _a.z) * _a.dz
    s += ds
    if (Math.abs(ds) < 1e-3) break
  }
  along(s, _a)
  out.s = s; out.u = (z - _a.z) * _a.dx - (x - _a.x) * _a.dz
  return out
}
// a point u across from the road's middle at s
export const across = (s, u, out = {}) => { along(s, out); out.x -= out.dz * u; out.z += out.dx * u; return out }

// ---------- what stands beside it ----------
// Each side on its own: forest, fields and cuttings through rock by turns, never two of a kind running, forest at both ends
const LENGTHS = { forest: [350, 900], field: [300, 700], cliff: [130, 320] }, SHARE = { forest: .4, field: .36, cliff: .24 }
const ENDS = 260, BLEND = 26
// the country roads over it
export const BRIDGES = [1730, 4120, 6260, 8480, 10900, 13350, 15800, 18300]
const DECK = 6.2, CLEAR_BRIDGE = 130
export const sections = [-1, 1].map(side => {
  const r = rng(side < 0 ? 1801 : 1802), out = [{ from: -PAST, to: ENDS, kind: 'forest' }]
  for (let s = ENDS; s < LEN - ENDS;) {
    const last = out.at(-1).kind, kinds = Object.keys(SHARE).filter(k => k !== last)
    let t = r() * kinds.reduce((a, k) => a + SHARE[k], 0), kind = kinds.at(-1)
    for (const k of kinds) { if (t < SHARE[k]) { kind = k; break } t -= SHARE[k] }
    let to = Math.min(LEN - ENDS, s + r.range(...LENGTHS[kind]))
    // (no cutting under a flyover: its banks need the room)
    if (kind === 'cliff' && BRIDGES.some(b => s < b + CLEAR_BRIDGE && to > b - CLEAR_BRIDGE)) kind = last === 'field' ? 'forest' : 'field'
    if (LEN - ENDS - to < 130) to = LEN - ENDS
    out.push({ from: s, to, kind, high: r.range(7, 15), crop: kindOfArea('farm', Math.floor(r() * 7)) })
    s = to
  }
  out.push({ from: LEN - ENDS, to: LEN + PAST, kind: 'forest' })
  return out
})
export function sectionAt(s, side) {
  const list = sections[side < 0 ? 0 : 1]
  let lo = 0, hi = list.length - 1
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (list[m].from <= s) lo = m; else hi = m - 1 }
  return list[lo]
}
// how much of a section there is at s: 1 in it, eased in and out at its ends
const presence = (c, s) => smooth(c.from, c.from + BLEND, s) * smooth(c.from, c.from + BLEND, c.to + c.from - s)
// the rock's height over the road at s, on a side (0: none), and where its foot and its top are across
export const CLIFF_FOOT = 13, CLIFF_TOP = 16.5
export const cliffAt = (s, side) => { const c = sectionAt(s, side); return c.kind === 'cliff' ? c.high * presence(c, s) * (.82 + .18 * noise(s * .03, side, 5)) : 0 }
// how far out a field reaches, the forest's edge behind it
const fieldTo = (s, side) => 96 + 34 * noise(s * .012, side, 6)

// A river under the motorway. The dam stands across the narrow neck upstream. Both bends
// disappear into wooded banks before the edge of the strip. Lowering the bed leaves the
// road on a deck, with the same piers and abutments as the bridges on the boards.
export const RIVER = 9800, DAM = 54, TAILWATER = roadY(RIVER) - 5.6, HEAD = 4.8
const riverLevel = u => u < DAM ? TAILWATER : TAILWATER + HEAD
function valley(s, u, land) {
  const turn = 32 * smooth(20, 130, -u) - 24 * smooth(72, 150, u)
  const width = 43 - 21 * smooth(23, DAM, u) + 10 * smooth(68, 105, u) - 13 * smooth(36, 112, -u)
  const bank = Math.abs(s - RIVER - turn) - width + 1.8 * Math.sin(.16 * u)
  // Build up the banks alongside the dam a little before the bed rises under it.
  const y = TAILWATER + HEAD * smooth(DAM - 11, DAM, u)
  // Low meadows beside the tailrace keep the turbine hall in view on both approaches.
  const shore = y - 2.4 + 3.8 * smooth(-9, 6, bank) + 5 * smooth(119, 152, Math.abs(u))
  return lerp(shore, land, smooth(6, 20 + 60 * smooth(9, 34, u), bank))
}

// The other landmarks sit across open fields. Their footprints keep trees and walkers clear.
function landmarks(ground) {
  return [
    ['wind', 3150, -117, 6, 6],
    ['silos', 6715, -81, 24, 10],
    ['hydro', RIVER, DAM, 65, 15],
    ['church', 13750, -94, 24, 12],
    ['tower', 17230, 109, 8, 8],
  ].map(([kind, s, u, w, d]) => {
    const { x, z, dx, dz } = across(s, u)
    return { kind, s, x, z, w, d, a: -Math.atan2(dz, dx), y: kind === 'hydro' ? TAILWATER : ground(x, z) }
  })
}

// the land before the roads are laid on it, at (s, u)
function open(s, u) {
  const side = u < 0 ? -1 : 1, d = Math.abs(u), c = sectionAt(s, side), y = roadY(s) - .12
  // (a ditch beside the road, then the land)
  let h = -.75 * smooth(8.5, 11.5, d) * (1 - smooth(13, 19, d))
  const roll = (noise(s * .011, u * .011, 1) - .42) * 9 + (noise(s * .04, u * .04, 2) - .5) * 1.6
  const field = c.kind === 'field' ? presence(c, s) * (1 - smooth(fieldTo(s, side) - 12, fieldTo(s, side) + 18, d)) : 0
  h += roll * smooth(14, 60, d) * (1 - .85 * field)
  const rock = cliffAt(s, side)
  if (rock > 0) h += rock * smooth(CLIFF_FOOT, CLIFF_TOP, d) * (1 + .12 * smooth(20, 70, d))
  // (rising towards the corridor's edges, so nothing is seen past them; lower where a country road goes out over it)
  let gap = 1
  for (const b of BRIDGES) gap = Math.min(gap, .25 + .75 * smooth(25, 80, Math.abs(s - b)))
  h += (11 + 5 * noise(s * .01, side, 7)) * smooth(95, HALF, d) * gap
  return y + h
}
// the flyover's road at u: level over the motorway, then down to the land
export const bridgeY = (b, u) => Math.max(open(b, u) + .12, roadY(b) + DECK - .07 * Math.max(0, Math.abs(u) - 15))
function natural(s, u) {
  let h = open(s, u)
  if (Math.abs(s - RIVER) < 150) return valley(s, u, h)
  const d = Math.abs(u)
  // (the banks a flyover's road climbs on, one in two, short of the motorway)
  if (d > 13) for (const b of BRIDGES) {
    const off = Math.abs(s - b)
    if (off > 26) continue
    const y = bridgeY(b, u) - .12, out = Math.max(0, off - 4.6) / 2
    h = Math.min(Math.max(h, lerp(h, y - out, smooth(13, 15.5, d))), y + out)
  }
  return h
}

// ---------- the boards' edges ----------
// how far (x, z) is outside the rectangle (negative inside), and the point of its edge nearest to it
const outside = (x, z, ox = 0, oz = 0) => {
  const dx = Math.max(RECT.x0 + ox - x, x - RECT.x1 - ox), dz = Math.max(RECT.z0 + oz - z, z - RECT.z1 - oz)
  return dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz)
}
export const onMain = (x, z) => outside(x, z) < 0
export const onLovisa = (x, z) => outside(x, z, ...OFFSET) < 0
// a point of the land's mesh that falls inside a board is drawn in to the board's edge, a little under it: p { x, z } moved
// there, and true, or left alone
const LAP = .6
export function toEdge(p) {
  if (outside(p.x, p.z) < -LAP) { p.z = RECT.z0 + LAP; return true }
  if (outside(p.x, p.z, ...OFFSET) < -LAP) { p.x = RECT.x0 + OFFSET[0] + LAP; return true }
  return false
}
// Lovisa's height on its west edge by the road, baked (scripts/tripedge.js): z in its own coordinates
function lovisaEdge(z) {
  const { z0, step, y } = LOVISA_EDGE, f = clamp((z - z0) / step, 0, y.length - 1.001), i = Math.floor(f)
  return lerp(y[i], y[i + 1], f - i) / 100
}
const EDGE_EASE = 90

// the points of the land's mesh across the road: close where the ditch and the rock are, wide apart beyond
const OUT = [4, 7.6, 8.6, 10, 11.6, 13, 14.2, 15.4, 16.6, 19, 24, 32, 42, 54, 68, 84, 100, 118, 136, 153, HALF]
export const COLS = [...OUT.map(u => -u).reverse(), 0, ...OUT]
export const ROW = 4
// The ground's picture comes in lengths of PICTURE, one sharp enough being wider than a GPU has to take. Each reaches PAST
// beyond its ends, so nothing shows where one takes over from the next
export const PICTURE = 10000, PICTURES = LEN / PICTURE
export const pictureOf = s => clamp(Math.floor(s / PICTURE), 0, PICTURES - 1)
// The land from s0 to s1 as arrays for a mesh: { pos, nor, uv, idx }. ground: buildTrip's. uv: along its picture (pictureOf(s0)), and across
export function landPiece(s0, s1, ground) {
  const rows = Math.round((s1 - s0) / ROW) + 1, C = COLS.length, n = rows * C, p = {}, from = pictureOf(s0) * PICTURE - PAST
  // (a row more at each end, for the normals there: no seam against the next piece)
  const H = new Float32Array((rows + 2) * C), X = new Float32Array((rows + 2) * C), Z = new Float32Array((rows + 2) * C), cut = new Uint8Array((rows + 2) * C)
  for (let i = 0; i < rows + 2; i++) for (let j = 0; j < C; j++) {
    const k = i * C + j
    across(s0 + (i - 1) * ROW, COLS[j], p)
    cut[k] = toEdge(p) ? 1 : 0
    X[k] = p.x; Z[k] = p.z; H[k] = ground(p.x, p.z) - (cut[k] ? .06 : 0)
  }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = []
  for (let i = 0; i < rows; i++) for (let j = 0; j < C; j++) {
    const k = (i + 1) * C + j, o = i * C + j, a = k - C, b = k + C, l = j ? k - 1 : k, r = j < C - 1 ? k + 1 : k
    pos[o * 3] = X[k]; pos[o * 3 + 1] = H[k]; pos[o * 3 + 2] = Z[k]
    const ax = X[b] - X[a], ay = H[b] - H[a], az = Z[b] - Z[a], bx = X[r] - X[l], by = H[r] - H[l], bz = Z[r] - Z[l]
    // (across x along: up)
    let nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax
    const m = Math.hypot(nx, ny, nz)
    if (m < 1e-6) { nx = 0; ny = 1; nz = 0 } else { nx /= m; ny /= m; nz /= m }
    nor[o * 3] = nx; nor[o * 3 + 1] = ny; nor[o * 3 + 2] = nz
    uv[o * 2] = (s0 + i * ROW - from) / (PICTURE + 2 * PAST); uv[o * 2 + 1] = (COLS[j] + HALF) / (2 * HALF)
    if (i < rows - 1 && j < C - 1 && !(cut[k] && cut[k + 1] && cut[b] && cut[b + 1])) idx.push(o, o + 1, o + C, o + 1, o + C + 1, o + C)
  }
  return { pos, nor, uv, idx }
}
// A rock wall's face on a side from s0 to s1, a little in front of the land's own steep bank: { pos, col } of loose
// triangles (facets), or null where there is none. Granite, pinkish and grey, stepped in ledges
const ROCK = [[.56, .53, .5], [.64, .52, .47], [.36, .35, .35]]
export function rockFace(s0, s1, side) {
  const STEP = 3, UP = 8, p = {}, at = [], pos = [], col = []
  for (let s = s0; s <= s1; s += STEP) {
    const h = cliffAt(s, side), row = h > 1 ? [] : null
    if (row) for (let k = 0; k <= UP; k++) {
      const f = k / UP, bell = Math.sin(Math.PI * f), step = clamp(f + .06 * Math.sin(f * 19 + s * .06) * bell, 0, 1)
      // (how far out the bank is at that height: smooth() the other way round)
      const out = CLIFF_FOOT + (CLIFF_TOP - CLIFF_FOOT) * (.5 - Math.sin(Math.asin(1 - 2 * step) / 3)) - .35 - 1.3 * bell * noise(s * .16, f * 3, 11 + side) - (k ? 0 : .3)
      across(s, side * (k === UP ? CLIFF_TOP + .6 : out), p)
      row.push([p.x, roadY(s) - (k ? .12 : 1.1) + h * step, p.z])
    }
    at.push(row)
  }
  const tri = (a, b, c) => {
    const x = (a[0] + b[0] + c[0]) / 3, y = (a[1] + b[1] + c[1]) / 3, z = (a[2] + b[2] + c[2]) / 3
    const pink = noise(x * .05, z * .05, 12), dark = Math.max(0, noise(x * .4 + z * .4, y * .7, 13) - .45) * 1.5, k = .88 + .22 * noise(x * .9, y * 1.3 + z * .9, 14)
    for (const v of [a, b, c]) { pos.push(v[0], v[1], v[2]); for (let i = 0; i < 3; i++) col.push(lerp(lerp(ROCK[0][i], ROCK[1][i], pink), ROCK[2][i], dark) * k) }
  }
  for (let i = 1; i < at.length; i++) {
    const A = at[i - 1], B = at[i]
    if (A && B) for (let k = 0; k < UP; k++) if (side > 0) { tri(A[k], A[k + 1], B[k]); tri(A[k + 1], B[k + 1], B[k]) } else { tri(A[k], B[k], A[k + 1]); tri(A[k + 1], B[k], B[k + 1]) }
  }
  return pos.length ? { pos, col } : null
}

// The corridor: mainEdge(x, z): the main map's ground as drawn, on its edge. Returns { N (its road network), land
// (roadland.js, of that network), ground(x, z): as drawn, kindAt(x, z): the ground picture's alpha, for the trees,
// picture(s, u): the kind it is painted as, houses, sights, solids, free(x, z, r), signs }
export function buildTrip(opts) { return finish(tripSteps(opts)) }
// (the same a part at a time: slices.js)
export function* tripSteps({ mainEdge }) {
  const _p = {}
  // the land before its roads, in the world, eased to each board's own at its edge
  const raw = (x, z) => {
    project(x, z, _p)
    let h = natural(_p.s, _p.u)
    if (_p.s < 600) {
      const d = outside(x, z)
      if (d < EDGE_EASE) h = lerp(mainEdge(clamp(x, RECT.x0, RECT.x1), Math.max(z, RECT.z0)), h, smooth(0, EDGE_EASE, d))
    } else if (_p.s > LEN - 600) {
      const d = outside(x, z, ...OFFSET)
      if (d < EDGE_EASE) h = lerp(lovisaEdge(z - OFFSET[1]), h, smooth(0, EDGE_EASE, d))
    } else return h
    // (never over the road, whatever the board's edge is like beside it)
    return Math.min(h, roadY(_p.s) - .12 + Math.max(0, Math.abs(_p.u) - 8.5) / 2)
  }
  const net = yield* network()
  const list = streets(net)
  yield
  // (the land is shaped to the roads already, rock walls and all: drawn as it is, with no banks laid over it)
  const river = along(RIVER)
  const submerged = (s, u) => Math.abs(s - RIVER) < 70 && Math.abs(u) < 152 && natural(s, u) < riverLevel(u)
  const water = (x, z) => {
    if (Math.abs(x - river.x) > 85) return false
    const { s, u } = project(x, z, _p)
    return submerged(s, u)
  }
  const land = Object.assign(yield* roadLandSteps(net, list, { natural: raw, water }), { height: raw, groundY: raw })
  yield
  const houses = yield* farms(raw), sights = landmarks(raw), solids = houses.concat(sights)
  const grid = houseGrid(solids.map(h => ({ ...h, w: h.w + 6, d: h.d + 6 })))
  yield
  const signs = roadSigns()
  // what is painted at (s, u)
  const picture = (s, u) => {
    const side = u < 0 ? -1 : 1, d = Math.abs(u), c = sectionAt(s, side)
    if (Math.abs(s - RIVER) < 120) {
      if (d < 80) return KIND.meadow
      return KIND.forest
    }
    if (d < 12.5) return KIND.meadow
    if (cliffAt(s, side) > 1.5 && d < CLIFF_TOP + 3) return KIND.rock
    if (c.kind === 'field' && presence(c, s) > .35 && d < fieldTo(s, side)) return d < 17 ? KIND.meadow : c.crop
    return d < 17 ? KIND.scrub : KIND.forest
  }
  const _k = {}
  return {
    N: net, land, houses, sights, solids, ground: land.height,
    picture,
    kindAt: (x, z) => {
      project(x, z, _k)
      if (Math.abs(_k.u) > HALF - 3 || onMain(x, z) || onLovisa(x, z)) return ALPHA.hard
      if (Math.abs(_k.s - RIVER) < 120 && (Math.abs(_k.u) < 55 || submerged(_k.s, _k.u))) return ALPHA.hard
      if (BRIDGES.some(b => Math.abs(_k.s - b) < 9)) return ALPHA.hard
      return KIND_ALPHA[picture(_k.s, _k.u)]
    },
    free: grid.free,
    signs,
  }
}

// ---------- the roads ----------
export const PIECE = 500
const r3 = v => Math.round(v * 1000) / 1000
function* network() {
  const nodes = {}, segs = {}, p = {}
  const node = (id, [x, z, y]) => { nodes[id] = { id, x, z, y, kind: 'plain' } }
  const at = s => { along(s, p); return [r3(p.x), r3(p.z), r3(roadY(s))] }
  const under = (P, ox = 0, oz = 0) => P.map(([x, z, y]) => [r3(x + ox), r3(z + oz), r3(y - TAIL_UNDER)])
  const K = LEN / PIECE
  for (let k = 0; k < K; k++) {
    const pts = []
    for (let s = k * PIECE; s <= (k + 1) * PIECE; s += 4) pts.push(at(s))
    // (under the boards' own roads at the ends, and up to its height a little way out)
    if (!k) { pts[0][2] -= TAIL_UNDER; pts.unshift(...under(EXIT_TAIL)) }
    if (k === K - 1) { pts.at(-1)[2] -= TAIL_UNDER; pts.push(...under(ENTRY_TAIL, ...OFFSET)) }
    const a = 'tn' + k, b = 'tn' + (k + 1), id = 't' + k
    if (!k) node(a, pts[0])
    node(b, pts.at(-1))
    segs[id] = { id, type: 'motorvag', a, b, pts, street: 'E18 Lovisa', base: true }
    yield
  }
  BRIDGES.forEach((b, i) => {
    const pts = []
    for (let u = -HALF + 4; u <= HALF - 4; u += 3) { across(b, u, p); pts.push([r3(p.x), r3(p.z), r3(bridgeY(b, u))]) }
    const A = 'tb' + i + 'a', B = 'tb' + i + 'b', id = 'tb' + i
    node(A, pts[0]); node(B, pts.at(-1))
    segs[id] = { id, type: 'vag', a: A, b: B, pts, street: 'Bro ' + (i + 1), base: true }
  })
  return { board: 'trip', nodes, segs, seq: { n: 0, s: 0 }, marks: [] }
}

// a farm on most of the longer fields: the house, its red barn and a shed round a yard, well back from the road
function* farms(ground) {
  const out = [], r = rng(1807), p = {}
  for (const [i, list] of sections.entries()) for (const c of list) {
    if (c.kind !== 'field' || c.to - c.from < 330 || r() > .8) continue
    const side = i ? 1 : -1, s = r.range(c.from + 110, c.to - 110), u = side * r.range(50, 74)
    if (BRIDGES.some(b => Math.abs(s - b) < 90)) continue
    for (const [ds, du, kind, w, d, h, wall, roof] of [
      [0, 0, 'house', 7.4, 5.2, 3.3, r.pick([0xf1e6c8, 0xe9dcc0, 0xdfe4d8]), 0x6b5a4c],
      [17, 4, 'red', 13, 7.2, 4.4, 0xffffff, 0x4a4641], [8, 17, 'red', 6.4, 4.4, 2.8, 0xffffff, 0x4a4641]]) {
      across(s + ds, u + side * du, p)
      out.push({ kind, x: r3(p.x), z: r3(p.z), w, d, h, a: -Math.atan2(p.dz, p.dx) + r.range(-.06, .06), wall, roof, rh: -1, y: ground(p.x, p.z) })
    }
    yield
  }
  return out
}

// the distances and the road's number, each beside the lane it speaks to, facing it. Distances in km, the board's own
// scale (1.35 m a unit: 27 km in all)
export const KM = 1.35 / 1000
function roadSigns() {
  const out = [], p = {}
  const put = (at, way, kind, text) => {
    // (on past a cutting, whose rock leaves no room for it)
    let s = at
    while ([-30, 0, 30].some(d => cliffAt(s + d, way) > 0)) s += 20 * way
    along(s, p)
    const u = way * 13.2
    if (!text) text = (way > 0 ? 'Lovisa ' : 'Borgå ') + Math.round((way > 0 ? LEN - s : s) * KM)
    out.push({ s, way, kind, text, x: p.x - p.dz * u, z: p.z + p.dx * u, y: roadY(s), dx: p.dx * way, dz: p.dz * way })
    return s
  }
  // If a cutting pushes the shield along, move the distance board with it.
  function pair(at, way) {
    const s = put(at, way, 'e18', 'E18')
    put(s + way * 70, way, 'far')
  }
  for (const s of [420, 3000, 5600, 7900, 10400, 12800, 15200, 17600]) pair(s, 1)
  put(LEN - 420, 1, 'far', 'Lovisa')
  for (const s of [LEN - 500, 17000, 14400, 12000, 9500, 7000, 4400, 2100]) pair(s, -1)
  put(400, -1, 'far', 'Borgå')
  return out
}

// ---------- the drive ----------
// may a body stand at (x, z)?
const _b = {}
export function inCorridor(x, z) {
  project(x, z, _b)
  return _b.s > -PAST && _b.s < LEN + PAST && Math.abs(_b.u) < HALF - 14
}
// how near the road's main end first person has to be for the corridor to be built
export const NEAR_EXIT = 1600, NEAR_ENTRY = 1600
// Lovisa is loaded from here on: once the main map has gone to rest behind (REST), so the two are not at work at once, and
// for no one who only looks out past the edge. At the cars' top speed over a minute is left to the middle, three to WAIT_AT
export const LOAD_AT = 5200
// and let go of again this near the other board (the same from both ends: only in the middle are both there)
export const UNLOAD_AT = LOAD_AT - 400
// how far off a board is when it goes to rest, just past where the fog is whole (index.js scene.fog.far), and when it wakes
export const REST = 4500, WAKE = 4400
// The board the corridor hangs on: the main map's up to the middle, Lovisa's past it, with room between so that turning
// round there does not flip it back and forth. where: the one now; ready: the other board is loaded. → 'main', 'lovisa', or 'wait'
// (so near the other's edge that there is no going on until it is ready)
export const MIDDLE = LEN / 2, TURN = 250, WAIT = 900, WAIT_AT = LEN - WAIT
export function boardFor(s, where, ready) {
  if (where === 'lovisa') return s >= MIDDLE - TURN ? 'lovisa' : ready ? 'main' : s < WAIT ? 'wait' : 'lovisa'
  if (s < MIDDLE + TURN) return 'main'
  return ready ? 'lovisa' : s > WAIT_AT ? 'wait' : 'main'
}
// how much snow the road keeps under the winter's: Lovisa's roads are drawn without (winter.js), so it thins out on the way
export const roadSnowShare = s => 1 - smooth(1500, 4000, s)
