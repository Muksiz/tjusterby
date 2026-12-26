// The refinery site's asphalt as plain arrays (no DOM; assets/buildings/refinerysite.js sitePaving makes the mesh): old
// and dark, only where refinerygreen.js has it paved, its tint varied by place (weathering, damp and oil, paler and
// mossy along its edges), with patches of repair, oil stains, the site's roads and the worn painted markings on top, and
// a fringe where it crumbles away into the grass. The colours are tints over the roads' worn asphalt texture
// (asphalt.js), so paint is a tint over 1 and the texture's cracks and flecks show through it.
import * as THREE from 'three/webgpu'
import { rng, smooth } from './geo.js'
import { TERMINAL, BAYS, BAY_X, CANOPY, PARKING, GATE, UNITS, FENCE, COURT, FLARE_IN, STAFF_LOT, STAFF_WAY, STAFF_BAYS, BAY_W, BAY_D, YARD } from './refineryplan.js'
import { roadRect, within, noise, siteGrid, paveAt, inOld, GRID } from './refinerygreen.js'

export const UV = .3              // one texture tile covers 1 / UV units
const STEP = 3                    // the roads' and the apron's steps
const GREY = .214                 // the texture's mean (linear), which the tints make up for
export const FRINGE = 2.4         // how far out over the grass the asphalt fades away
// how high over the site's level each layer lies
export const LIFT = { ground: .06, patch: .08, apron: .09, road: .12, paint: .15 }

const _c = new THREE.Color()
const tint = hex => { _c.set(hex); return [_c.r / GREY, _c.g / GREY, _c.b / GREY] }
const OLD = tint(0x5d5b56), DAMP = tint(0x45454a), PALE = tint(0x6e6b63), MOSS = tint(0x565a41)
const ROAD = tint(0x444649), APRON = tint(0x55554f), OIL = tint(0x2a2a2c), PATCH = tint(0x3d3e41), JOINT = tint(0x2f3032)
export const WHITE = tint(0xc9c8bd), YELLOW = tint(0xc2982f)
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

// the weather's work at a place: base's tint there, darker and paler in soft patches
const weathered = (base, x, z, k = 1) => {
  const n = noise(x, z, 34, 1) * .6 + noise(x, z, 11, 2) * .4
  return mix(mix(base, DAMP, smooth(.5, .85, n) * .75 * k), PALE, smooth(.5, .15, n) * .6 * k).map(v => v * (.92 + .16 * noise(x, z, 4.5, 3)))
}
// the asphalt's tint at a place: mossy towards its edge, and all over in the abandoned corner
export function groundTint(x, z) {
  const c = weathered(OLD, x, z), d = -paveAt(x, z), n = noise(x, z, 7, 4)
  return mix(c, MOSS, Math.max((1 - smooth(0, 3.5, d)) * (.3 + .5 * n), inOld(x, z) ? .35 + .5 * n : 0))
}

// ---------- triangles ----------
const surface = () => ({ pos: [], col: [], uv: [], idx: [] })
function vertex(S, x, y, z, c) {
  S.pos.push(x, y, z); for (const v of c) S.col.push(v); S.uv.push(x * UV, z * UV)
  return S.pos.length / 3 - 1
}
// a flat convex outline ([[x, z]...]) at y, facing up whichever way it goes round; col a tint or (x, z) => tint
function fan(S, pts, y, col) {
  let area = 0
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1] }
  const P = area > 0 ? [...pts].reverse() : pts
  const v = P.map(([x, z]) => vertex(S, x, y, z, typeof col === 'function' ? col(x, z) : col))
  for (let i = 1; i < v.length - 1; i++) S.idx.push(v[0], v[i], v[i + 1])
}
const rectPts = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
// a strip from a to b, w wide
function stripPts(a, b, w) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * w / 2, nz = (b[0] - a[0]) / l * w / 2
  return [[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]]
}
// the part of a triangle ([x, z, v] each) where v lies between lo and hi, as an outline
function band(T, lo, hi) {
  const cut = (P, at, sg) => P.flatMap((a, i) => {
    const b = P[(i + 1) % P.length], da = (a[2] - at) * sg, db = (b[2] - at) * sg, out = da >= 0 ? [a] : []
    if (da * db < 0) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, at]) }
    return out
  })
  return cut(cut(T, lo, 1), hi, -1)
}
// the paved ground's triangles between two values of paveAt: each(outline) for every piece of its grid
function paved(lo, hi, each) {
  const { x0, z0, w, d, pave } = siteGrid(), at = (i, j) => [x0 + i * GRID, z0 + j * GRID, pave[j * w + i]]
  for (let j = 0; j < d - 1; j++) for (let i = 0; i < w - 1; i++) {
    const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), e = at(i, j + 1)
    if (Math.min(a[2], b[2], c[2], e[2]) > hi || Math.max(a[2], b[2], c[2], e[2]) < lo) continue
    for (const T of [[a, b, c], [a, c, e]]) { const P = band(T, lo, hi); if (P.length > 2) each(P) }
  }
}
// (the vertices shared between pieces, by place: make(x, z, v) adds one)
const shared = make => { const seen = new Map(); return p => { const k = Math.round(p[0] * 1000) + ',' + Math.round(p[1] * 1000); if (!seen.has(k)) seen.set(k, make(...p)); return seen.get(k) } }
// (the grid's pieces go round with z down the map: turned to face up)
const fill = (S, at) => P => { const v = P.map(at); for (let i = 1; i < v.length - 1; i++) S.idx.push(v[0], v[i + 1], v[i]) }
// a rectangle in steps, so its tint can vary over it
function tiled(S, [x0, z0, x1, z1], y, col) {
  const n = Math.max(1, Math.round((x1 - x0) / STEP)), m = Math.max(1, Math.round((z1 - z0) / STEP)), v = []
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * j / m; v.push(vertex(S, x, y, z, col(x, z))) }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1; S.idx.push(v[a], v[c], v[c + 1], v[a], v[c + 1], v[b]) }
}

// ---------- the markings ----------
// where the zebra crossings are ([x, z] on a road), and the boxes to keep clear (the fire station's and the stores' doors)
export const ZEBRAS = [[790, 1602], [790, 1645], [822, 1553.5]]
export const KEEP_CLEAR = [[770, 1688, 782, 1695.5], [891, 1533, 909, 1538]]
// the digits' strokes in a 1 by 2 box, [x0, y0, x1, y1]
const SEG = { a: [0, 2, 1, 2], b: [1, 2, 1, 1], c: [1, 1, 1, 0], d: [0, 0, 1, 0], e: [0, 1, 0, 0], f: [0, 2, 0, 1], g: [0, 1, 1, 1] }
const DIGIT = ['', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc']

// every painted strip: { a, b, w, c: its tint, road: the index of the road it is painted along (edge and middle lines) }
export function siteMarkings(roads) {
  const out = [], r = rng(77)
  const line = (a, b, w, c, road = null) => out.push({ a, b, w, c, road })
  const outline = ([x0, z0, x1, z1], w, c) => { const P = rectPts(x0, z0, x1, z1); P.forEach((p, i) => line(p, P[(i + 1) % 4], w, c)) }
  // an arrow at (x, z) pointing along (ux, uz)
  const arrow = (x, z, ux, uz, c = WHITE) => {
    const at = (s, o) => [x + ux * s - uz * o, z + uz * s + ux * o]
    line(at(-1.6, 0), at(1.4, 0), .22, c); line(at(1.6, 0), at(.6, .7), .22, c); line(at(1.6, 0), at(.6, -.7), .22, c)
  }
  const rects = roads.map(R => roadRect(R.pts, R.w))
  roads.forEach((R, i) => {
    const [a, b] = R.pts, l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l
    const at = (s, o) => [a[0] + ux * s - uz * o, a[1] + uz * s + ux * o]
    // (none where another road, a crossing or the gate's island is)
    const free = ([x, z]) => !rects.some((q, j) => j !== i && within(q, x, z, .3)) && !ZEBRAS.some(([zx, zz]) => Math.hypot(x - zx, z - zz) < 5.4) && !(x < 782 && Math.abs(z - GATE.z) < 6)
    // (the terminal's way in and out: no edge line across it)
    const open = ([x, z]) => z > GATE.z && z < TERMINAL.rect[1] && (Math.abs(x - TERMINAL.in) < 4 || Math.abs(x - TERMINAL.out) < 4)
    const run = (o, s0, s1, w, c) => { const p = at(s0, o), q = at(s1, o); if (free(p) && free(q) && free(at((s0 + s1) / 2, o)) && !open(p) && !open(q)) line(p, q, w, c, i) }
    // the edge lines in short pieces, some worn away
    for (const o of [-1, 1]) for (let s = 0; s + 2 <= l; s += 2) if (r() > .07) run(o * (R.w / 2 - .4), s, s + 2, .15, WHITE)
    for (let s = 2; s < l - 3; s += 6) run(0, s, s + 3, .15, WHITE)
    // the stop line in the right-hand lane where it meets another road
    for (const [s0, d] of [[0, 1], [l, -1]]) {
      const j = rects.findIndex((q, k) => k !== i && roads[k].w >= R.w && within(q, ...at(s0, 0)))
      if (j < 0) continue
      const s = s0 + d * (roads[j].w / 2 + .9)
      // (towards the end it drives along -d: its right hand there)
      line(at(s, -d * .3), at(s, -d * (R.w / 2 - .5)), .4, WHITE)
    }
  })
  for (const [x, z] of ZEBRAS) {
    const R = roads.find(q => within(roadRect(q.pts, q.w), x, z)), alongX = R.pts[0][1] === R.pts[1][1]
    for (let o = -R.w / 2 + .7; o <= R.w / 2 - .6; o += 1) line(alongX ? [x - 1.5, z + o] : [x + o, z - 1.5], alongX ? [x + 1.5, z + o] : [x + o, z + 1.5], .5, WHITE)
  }
  // the boxes to keep clear: yellow, hatched
  for (const q of KEEP_CLEAR) {
    const [x0, z0, x1, z1] = q, d = z1 - z0
    outline(q, .2, YELLOW)
    for (let x = x0 - d + 2; x < x1; x += 2) { const t0 = Math.max(0, x0 - x), t1 = Math.min(d, x1 - x); if (t1 - t0 > .4) line([x + t0, z0 + t0], [x + t1, z0 + t1], .14, YELLOW) }
  }
  // a yellow line round each process unit's pad
  for (const u of UNITS) outline([u.x - u.w / 2 - .6, u.z - u.d / 2 - .6, u.x + u.w / 2 + .6, u.z + u.d / 2 + .6], .16, YELLOW)
  // the terminal: the bay lanes' edges, arrow, number and stop line; the ways in and out
  BAYS.forEach((z, i) => {
    for (const s of [-1.6, 1.6]) line([CANOPY[0] - 6, z + s], [CANOPY[2] + 6, z + s], .14, YELLOW)
    line([BAY_X + 1.5, z - 1.5], [BAY_X + 1.5, z + 1.5], .35, WHITE)
    arrow(CANOPY[0] - 3, z, 1, 0); arrow(CANOPY[2] + 3, z, 1, 0)
    // (read by a driver coming in eastwards)
    for (const k of DIGIT[i + 1]) { const [p, q, s, t] = SEG[k], at = (u, v) => [CANOPY[0] - 8.6 + v, z - .5 + u]; line(at(p, q), at(s, t), .2, WHITE) }
  })
  arrow(TERMINAL.in, 1571, 0, 1); arrow(TERMINAL.in, 1590, 0, 1); arrow(TERMINAL.out, 1600, 0, -1); arrow(TERMINAL.out, 1571, 0, -1)
  // the parking bays: their sides and their far end
  for (const [x0, z0, x1, z1] of PARKING) { for (const x of [x0 - .5, x1 + .5]) line([x, z0], [x, z1], .16, WHITE); line([x0 - .5, z1], [x1 + .5, z1], .16, WHITE) }
  // the gate's stop lines at the barriers
  for (const [x, z] of [[GATE.bar.in, GATE.z + GATE.lane], [GATE.bar.out, GATE.z - GATE.lane]]) line([x, z - 1.8], [x, z + 1.8], .35, WHITE)
  // (nothing painted on the grass, and little left in the abandoned corner)
  return out.filter(({ a, b }) => {
    const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2
    return paveAt(x, z) < .4 && !(inOld(x, z, 1) && r() < .65)
  })
}

// ---------- all of it ----------
// the site's surface at level y: { pos, col (rgb), uv, idx }
export function pavingSurface(roads, y) {
  const S = surface(), r = rng(41), rects = roads.map(R => roadRect(R.pts, R.w)), T = TERMINAL.rect
  const xs = FENCE.map(p => p[0]), zs = FENCE.map(p => p[1]), box = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]
  paved(-Infinity, 0, fill(S, shared((x, z) => vertex(S, x, y + LIFT.ground, z, groundTint(x, z)))))
  // patches of repair, and oil stains fading out into the ground round them; each on the asphalt, clear of the roads
  const clear = (x, z, w, d) => [[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]].every(([a, b]) => paveAt(x + a * w, z + b * d) < -.3) && ![...rects, T].some(q => within(q, x, z, Math.max(w, d)))
  for (let k = 0; k < 300; k++) {
    const x = r.range(box[0], box[2]), z = r.range(box[1], box[3]), w = r.range(1.2, 5), d = r.range(1, 3), h = y + LIFT.patch + k * .00005
    if (!clear(x, z, w / 2, d / 2)) continue
    const k1 = r.range(.45, .9)
    fan(S, rectPts(x - w / 2, z - d / 2, x + w / 2, z + d / 2), h, (px, pz) => mix(groundTint(px, pz), PATCH, k1))
  }
  const stain = (x, z, R, y1, base) => {
    const n = 12, k = r.range(.5, .9), c = vertex(S, x, y1, z, mix(base(x, z), OIL, k)), rim = []
    for (let i = 0; i < n; i++) { const a = -i / n * Math.PI * 2, q = R * r.range(.65, 1.1), px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q; rim.push(vertex(S, px, y1, pz, base(px, pz))) }
    for (let i = 0; i < n; i++) S.idx.push(c, rim[i], rim[(i + 1) % n])
  }
  for (let k = 0; k < 220; k++) {
    const x = r.range(box[0], box[2]), z = r.range(box[1], box[3]), R = r.range(.8, 2.4)
    if (clear(x, z, R, R)) stain(x, z, R, y + LIFT.patch + .016 + k * .00005, groundTint)
  }
  // the terminal's apron, in slabs with tarred joints, stained where the trucks stand
  const apron = (x, z) => weathered(APRON, x, z, .7)
  tiled(S, T, y + LIFT.apron, apron)
  for (let x = T[0]; x <= T[2]; x += 8) fan(S, stripPts([x, T[1]], [x, T[3]], .12), y + LIFT.apron + .01, JOINT)
  for (let z = T[1]; z <= T[3]; z += 10) fan(S, stripPts([T[0], z], [T[2], z], .12), y + LIFT.apron + .01, JOINT)
  for (const z of BAYS) for (const x of [BAY_X - 1, BAY_X - 8]) stain(x, z, 1.5, y + LIFT.apron + .02, apron)
  // the roads (their tint by place only, so they match where they cross)
  // (mossy where it runs through the abandoned corner)
  for (const q of rects) tiled(S, q, y + LIFT.road, (x, z) => mix(weathered(ROAD, x, z, .5), MOSS, inOld(x, z) ? .25 + .6 * noise(x, z, 6, 8) : 0))
  // the paint, each strip worn its own much
  for (const { a, b, w, c } of siteMarkings(roads)) { const k = r.range(.55, 1); fan(S, stripPts(a, b, w), y + LIFT.paint, c.map(v => v * k)) }
  return S
}

// the fringe: from the asphalt's edge, its own colour there, to nothing FRINGE out on the grass: { pos, col (rgba), uv,
// idx }. heightAt(x, z): the ground
export function pavingFringe(heightAt) {
  const S = surface()
  paved(0, FRINGE, fill(S, shared((x, z, v) => vertex(S, x, heightAt(x, z) + LIFT.ground, z, [...groundTint(x, z), Math.max(0, 1 - v / FRINGE) ** 1.4]))))
  return S
}

// ---------- before the gate ----------
// the forecourt between the end of Hamnvägen and the gate and the staff car park beside it (refineryplan.js), YARD_UP over
// the site's level y: newer asphalt than the site's, the road's lines led on to the gate's two lanes, and the bays marked
export const YARD_UP = LIFT.road
export function yardMarkings() {
  const out = [], line = (a, b, w, c) => out.push({ a, b, w, c }), x0 = GATE.end[0], x1 = COURT[2]
  // from the road's middle line to the guard house's island, and the way in's arrow and the way out's
  line([x0 + .3, 1555.1], [x1 - 1, GATE.z], .16, YELLOW)
  for (const s of [-1, 1]) {
    const z = GATE.z + s * GATE.lane, x = x1 - 5.4, d = s
    line([x - 1.2 * d, z], [x + 1.1 * d, z], .2, WHITE)
    for (const k of [-1, 1]) line([x + 1.3 * d, z], [x + .4 * d, z + .6 * k], .2, WHITE)
  }
  // the bays: a line on either side of each
  for (const n of [true, false]) {
    const row = STAFF_BAYS.filter(b => b.n === n), z0 = row[0].z - BAY_D / 2, z1 = row[0].z + BAY_D / 2, l = row[0].x - BAY_W / 2
    for (let i = 0; i <= row.length; i++) line([l + i * BAY_W, z0], [l + i * BAY_W, z1], .11, WHITE)
  }
  return out
}
// { pos, col, uv, idx }, as pavingSurface's
export function yardSurface(y) {
  const S = surface(), r = rng(19), tar = (x, z) => weathered(ROAD, x, z, .6), h = y + YARD_UP
  for (const q of YARD) tiled(S, q, h, tar)
  fan(S, FLARE_IN, h, tar)
  for (const { a, b, w, c } of yardMarkings()) { const k = r.range(.75, 1); fan(S, stripPts(a, b, w), h + .02, c.map(v => v * k)) }
  return S
}
// the kerb round it, open where the road and the gate are: lines of [x, z]
export function yardKerbs() {
  const [cx0, cz0, cx1, cz1] = COURT, [lx0, lz0, lx1, lz1] = STAFF_LOT, [a, b, c, d] = FLARE_IN
  return [
    [a, b, [cx0, cz0], [STAFF_WAY[0], lz1], [lx0, lz1], [lx0, lz0], [lx1, lz0], [lx1, lz1], [STAFF_WAY[2], cz0], [cx1 - .5, cz0]],
    [d, c, [cx0, cz1], [cx1 - .5, cz1]],
  ]
}
