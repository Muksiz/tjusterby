// What lies round the player's house in Tjusterby: the real map's river valley in the house's own metres (homeplan.js), from
// the garden's fence to the horizon: its fields, farms and roads, the woods on its hills, and what of all that can be seen
// from there. No DOM, no three.js (tests/homevista.test.js); drawn by assets/home/surroundings.js.
// map: index.js's surroundings, or the story's (story/view.js homeView), whose far is the rest of the board, coarser.
import { rng, smooth, slicePolyline, lump } from '../geo.js'
import { joinWays } from '../drivepast.js'
import { HOME_LAYOUT } from './homeplan.js'
import { VIEW_RADIUS, homeTerrain } from './homeview.js'
import { HOME_SCALE as PER } from './homelayout.js'
import { KINDS } from '../paint.js'
import { PLAYER_HOME, homeLocalToWorld, homeWorldToLocal } from '../playerhome.js'
import { CHUNK } from '../treechunks.js'

const clamp = (v, a, b) => v < a ? a : v > b ? b : v
const home = PLAYER_HOME.house, FENCE = HOME_LAYOUT.fence

export { PER }
export const toHere = (mx, mz) => { const [u, v] = homeWorldToLocal(mx, mz); return [u * PER, v * PER] }
export const toMap = (x, z) => homeLocalToWorld(x / PER, z / PER)
// how far the land goes, and within what the map round the house is as fine as it gets (metres)
export const REACH = 2400, FINE = VIEW_RADIUS * PER
// the woods: the map's own trees out to NEAR, whole ones out to WHOLE, cones out to where they are a sheet of treetops
export const NEAR = { high: 125, low: 80 }, WHOLE = { high: 225, low: 115 }, TOPS = [250, 350]
// how far (x, z) is outside the fence (negative inside), the drive before the garage counted in
export const outOf = (x, z) => Math.max(FENCE.x0 - x, x - FENCE.x1, FENCE.z0 - z, z - FENCE.z1 - 2.7)

const WOODED = /forest|wood|scrub/
export function createHomeVista(map) {
  const far = map.far ?? map, near = homeTerrain(map.height), h0 = map.height(home.x, home.z), sea = -h0 * PER
  const { G } = far, x0 = G.x0 + 3, x1 = G.x0 + G.w - 6, z0 = G.z0 + 3, z1 = G.z0 + G.h - 6
  // how far outside the map (its units)
  const beyond = (a, b) => Math.hypot(Math.max(x0 - a, 0, a - x1), Math.max(z0 - b, 0, b - z1))
  const at = (m, a, b) => { const i = Math.floor(a - m.G.x0), j = Math.floor(b - m.G.z0); return i < 0 || j < 0 || i >= m.G.w || j >= m.G.h ? null : KINDS[m.idx[j * m.G.w + i]] ?? null }
  const kindAt = (x, z) => { const [a, b] = toMap(x, z); return (Math.hypot(x, z) < FINE - 4 ? at(map, a, b) : null) ?? (beyond(a, b) > 0 ? null : at(far, a, b) ?? 'meadow') }
  function farY(x, z, d) {
    const [a, b] = toMap(x, z), h = far.height(clamp(a, x0, x1), clamp(b, z0, z1)), out = beyond(a, b) * PER
    // (Nyland is flat, and the map at 1:6 flatter: hills a way off are drawn as the eye remembers them, and where the map
    // ends they go on)
    const k = 1 + 1.5 * smooth(220, 1100, d), ridge = out > 0 ? smooth(0, 420, out) * (17 + 15 * Math.sin(x * .0043 + z * .0021) + 9 * Math.sin(z * .0067 - x * .0038 + 1)) : 0
    const rough = (Math.sin(x * .11 + z * .05) * Math.sin(z * .083 - x * .031) + Math.sin(x * .047 - z * .071 + 1.3) * .8) * .7 * smooth(.3, 2, h)
    return sea + (h <= 0 ? Math.max(h * PER * 2, -12) : h * PER * k + rough) + Math.max(0, ridge)
  }
  function y(x, z) {
    const d = Math.hypot(x, z), t = smooth(FINE - 40, FINE - 6, d)
    let v = 0
    if (t < 1) { const [a, b] = toMap(x, z); v = (near(a, b) - h0) * PER * (1 - t) }
    return t > 0 ? v + farY(x, z, d) * t : v
  }
  // is it wooded there? (past the map's edge all of it is, but for a clearing here and there)
  const wooded = (x, z) => { if (outOf(x, z) < 4) return false; const k = kindAt(x, z); return k === null ? lump(x * .011, z * .011) > -.45 : WOODED.test(k) }
  // (by the garden the brook has shrunk to a grown-over ditch: assets/home/surroundings.js)
  const wet = (x, z) => Math.hypot(x, z) > 21 && kindAt(x, z) === 'water'
  return { map, far, y, kindAt, wooded, wet, sea }
}

// how high the woods' tops stand over the ground far off, where they are only a sheet of them
export function canopy(vista, x, z) {
  const d = Math.hypot(x, z)
  if (d < TOPS[0] || !vista.wooded(x, z)) return 0
  return smooth(TOPS[0], TOPS[1], d) * (8.5 + 1.6 * Math.sin(x * .083) * Math.sin(z * .067) + 1.1 * Math.sin(x * .19 + z * .13))
}

// What hides what, seen from the garden and the loft's windows: how steep up the sight must go to clear all that stands
// before it, for each way and distance. clears(x, z, top): is something whose top is at height top seen over it?
export const EYE = 4.8
export function skylineOf(vista, { ways = 540, reach = REACH } = {}) {
  const step = 14, n = Math.ceil(reach / step), up = new Float32Array(ways * n)
  for (let w = 0; w < ways; w++) {
    const c = Math.cos(w / ways * 6.283185), s = Math.sin(w / ways * 6.283185)
    for (let k = 0, most = -9; k < n; k++) {
      up[w * n + k] = most
      const d = (k + .5) * step, x = c * d, z = s * d
      if (d > 30) most = Math.max(most, (vista.y(x, z) + (d > 60 && vista.wooded(x, z) ? 8 : 0) - EYE) / d)
    }
  }
  return (x, z, top) => { const d = Math.hypot(x, z), w = Math.floor((Math.atan2(z, x) / 6.283185 + 1) * ways) % ways; return (top - EYE) / d > up[w * n + clamp(Math.floor(d / step), 0, n - 1)] - .0015 }
}

// ---------- the houses, the roads ----------
// { near: drawn with the map's own models, far: as boxes with windows (only those seen), garages }, h.at: [x, z] here
export function homeHouses(vista, clears, { low = false } = {}) {
  const { map, far } = vista, R = low ? 120 : FINE - 1, out = { near: [], far: [], garages: [] }
  const put = (h, list, a, b) => { const at = toHere(h.x, h.z), d = Math.hypot(...at); if (d >= a && d < b && outOf(...at) > 4) list.push({ ...h, at, away: d }) }
  const seen = h => vista.y(...h.at) > vista.sea + .5 && clears(...h.at, vista.y(...h.at) + ((h.h ?? 3) + Math.max(0, h.rh ?? 1)) * PER)
  for (const h of map.houses) if (!h.playerHome) { put(h, out.near, 0, R); put(h, out.far, R, FINE - 1) }
  for (const h of map.garages) { put(h, out.garages, 0, R); put(h, out.far, R, FINE - 1) }
  for (const h of [...far.houses, ...far.garages]) if (!h.playerHome) put(h, out.far, FINE - 1, 1500)
  out.far = out.far.filter(seen)
  return out
}
// the roads out to `reach`, in the pieces the map has them: [{ line: [[x, z]], w }]
export function homeRoads(vista, reach = 420) {
  return vista.far.roads.flatMap(r => {
    const out = []; let run = []
    for (const p of r.line) { const q = toHere(p[0], p[1]); if (Math.hypot(...q) < reach) run.push(q); else { if (run.length > 1) out.push(run); run = [] } }
    if (run.length > 1) out.push(run)
    return out.map(line => ({ line, w: r.w * PER, name: r.name }))
  })
}
// What drives past the house, as createDriving's routes: now and then a car on Tjusterbyvägen, which turns out on Kungsvägen
// and goes on along it, north or south, and those that keep to Kungsvägen. They come and go where neither the garden nor the
// loft sees them. (No other road is seen from there: nothing drives on them.)
export const SELDOM = [240, 380]
export function homeRoutes(vista, { low = false } = {}) {
  const roads = homeRoads(vista), by = roads.find(q => q.name === 'Tjusterbyvägen'), on = roads.find(q => q.name === 'Kungsvägen')
  if (!by || !on) return []
  const near = p => Math.min(...on.line.map(q => Math.hypot(q[0] - p[0], q[1] - p[1]))), [from, out] = near(by.line[0]) > near(by.line.at(-1)) ? [by.line[0], by.line.at(-1)] : [by.line.at(-1), by.line[0]]
  const past = [on.line.at(-1), on.line[0]].map((end, i) => ({ ...joinWays([{ line: slicePolyline(by.line, from, out), w: by.w }, { line: slicePolyline(on.line, out, end), w: on.w }]), cars: 1, rest: SELDOM, first: i ? .85 : .15 }))
  return [...past, { ...on, cars: low ? 1 : 2, rest: [5, 40] }]
}
// how far (x, z) is from the nearest road's or lane's edge
export function roadway(vista) {
  const cell = 16, cells = new Map(), key = (i, j) => i * 4096 + j
  const add = (line, w) => { for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], pad = w / 2 + 9; for (let u = Math.floor((Math.min(a[0], b[0]) - pad) / cell); u <= Math.floor((Math.max(a[0], b[0]) + pad) / cell); u++) for (let v = Math.floor((Math.min(a[1], b[1]) - pad) / cell); v <= Math.floor((Math.max(a[1], b[1]) + pad) / cell); v++) { const k = key(u, v); if (!cells.has(k)) cells.set(k, []); cells.get(k).push([a[0], a[1], b[0] - a[0], b[1] - a[1], w / 2]) } } }
  for (const r of homeRoads(vista)) add(r.line, r.w)
  for (const l of vista.map.lanes) { const line = l.pts.map(p => toHere(p[0], p[1])); if (line.some(p => Math.hypot(...p) < FINE)) add(line, l.w * PER) }
  return (x, z) => { let d = 9; for (const [a, b, u, v, w] of cells.get(key(Math.floor(x / cell), Math.floor(z / cell))) ?? []) { const l = u * u + v * v || 1, t = clamp(((x - a) * u + (z - b) * v) / l, 0, 1); d = Math.min(d, Math.hypot(x - a - u * t, z - b - v * t) - w) } return d }
}
// The poles along Tjusterbyvägen that carry its wires: runs of { x, y, z, a }, some 42 m apart
export function poles(vista) {
  const out = []
  for (const r of homeRoads(vista)) {
    if (r.name !== 'Tjusterbyvägen') continue
    const run = []
    for (let i = 1, l = 0, next = 12; i < r.line.length; i++) {
      const [p, q] = [r.line[i - 1], r.line[i]], e = Math.hypot(q[0] - p[0], q[1] - p[1])
      l += e
      if (l < next || !e) continue
      next = l + 42
      // (over the road from the house)
      const o = r.w / 2 + 3.4, nx = (q[1] - p[1]) / e, nz = -(q[0] - p[0]) / e, side = Math.sign(nx * q[0] + nz * q[1]) || 1, x = q[0] + nx * o * side, z = q[1] + nz * o * side
      run.push({ x, y: vista.y(x, z), z, a: Math.atan2(-nz, nx) })
    }
    if (run.length > 1) out.push(run)
  }
  return out
}

// ---------- what grows ----------
// The near woods, whole ({ kind, x, y, z, s, a, sun }, assets/oil/plants.js), and what stands at their feet; the verges and
// the meadows. The trees are the map's own.
export function homeGreenery(vista, houses, roadD, { low = false } = {}) {
  const r = rng(423), out = [], { map, y, wooded, kindAt } = vista, R = low ? NEAR.low : NEAR.high, [cx, cz] = [home.x, home.z], M = R / PER
  const put = (kind, x, z, s, sunk = .05, sun = 1) => out.push({ kind, x, y: y(x, z) - sunk, z, s, a: r() * 6.283, sun })
  const built = (x, z, e = 2) => houses.near.some(h => Math.abs(x - h.at[0]) + Math.abs(z - h.at[1]) < (h.w + h.d) * PER * .6 + e) || houses.garages.some(h => Math.abs(x - h.at[0]) + Math.abs(z - h.at[1]) < 7 + e)
  const kinds = { 0: 'spruce', 1: 'scots', 2: 'birch' }, trees = []
  for (let i = Math.floor((cx - M) / CHUNK); i <= Math.floor((cx + M) / CHUNK); i++) for (let j = Math.floor((cz - M) / CHUNK); j <= Math.floor((cz + M) / CHUNK); j++) for (const t of map.plant(i, j)) {
    const [x, z] = toHere(t.x, t.z)
    if (Math.hypot(x, z) > R || outOf(x, z) < 4 || roadD(x, z) < 1.2 || built(x, z, 0)) continue
    trees.push({ x, z }); put(kinds[t.kind] ?? 'spruce', x, z, clamp(t.s * .82, .5, 1.12) * (.88 + r() * .24), .12)
  }
  // at the wood's edge and in under it: saplings, bushes, bracken, blueberry, stones. (where the wood is seen from the garden)
  for (const t of trees) {
    const d = Math.hypot(t.x, t.z)
    if (d > (low ? 48 : 85)) continue
    for (let k = 0; k < (low ? 2 : 4); k++) {
      const a = r() * 6.283, e = r.range(.8, 3.4), x = t.x + Math.cos(a) * e, z = t.z + Math.sin(a) * e, b = r()
      if (outOf(x, z) < 1.2 || roadD(x, z) < .8 || built(x, z)) continue
      const sun = wooded(x * .93, z * .93) ? .55 : 1
      if (b < .2) put('bush', x, z, r.range(.5, 1.1), .05, sun); else if (b < .3) put('spruce', x, z, r.range(.12, .3), .04, sun); else if (b < .52) put('fern', x, z, r.range(.7, 1.2), .02, sun); else if (b < .72) put('berry', x, z, r.range(.8, 1.4), .02, sun); else if (b < .8) put('rock', x, z, r.range(.2, .7), .08, sun); else put('grass', x, z, r.range(.7, 1.2), .02, sun)
    }
  }
  // (a farm's own trees and hedges)
  for (const h of houses.near) {
    if (h.away > 150) continue
    for (let k = 0; k < 9; k++) { const a = k * .7 + r(), e = Math.hypot(h.w, h.d) * PER / 2 + r.range(1.4, 4), x = h.at[0] + Math.cos(a) * e, z = h.at[1] + Math.sin(a) * e; if (outOf(x, z) > 2 && roadD(x, z) > 1) put(k % 8 ? 'bush' : r() < .5 ? 'birch' : 'linden', x, z, k % 8 ? r.range(.6, 1.2) : r.range(.6, .85)) }
  }
  // the meadow's tufts, taller along the road and the fence, and fireweed in the ditches
  const W = low ? 34 : 62, step = low ? 2.1 : 1.15
  for (let x = -W; x < W; x += step) for (let z = -W; z < W; z += step) {
    const px = x + r() * step, pz = z + r() * step, d = Math.hypot(px, pz), a = r(), b = r(), o = outOf(px, pz)
    if (d > W || o < .5 || r() < smooth(W * .55, W, d)) continue
    const road = roadD(px, pz), k = kindAt(px, pz)
    if (road < .35 || built(px, pz, .5)) continue
    const verge = road < 3.4 || o < 1.6
    if (!verge && (k === null || k.startsWith('farm') || WOODED.test(k) || k === 'quarry' || k === 'water')) continue
    if (a > (verge ? .95 : .72) + lump(px * .4, pz * .4) * .2) continue
    if (b < (verge ? .06 : .02)) put('fireweed', px, pz, r.range(.5, .85)); else put('grass', px, pz, r.range(.55, .95) * (verge ? 1.15 : 1), .03)
  }
  // and reeds along the brook and the river
  const B = low ? 90 : 150
  for (let k = 0; k < (low ? 9000 : 30000); k++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * B, x = Math.cos(a) * d, z = Math.sin(a) * d
    if (outOf(x, z) < 6 || kindAt(x, z) === 'water' || roadD(x, z) < 1 || !(kindAt(x + 2.2, z) === 'water' || kindAt(x - 2.2, z) === 'water' || kindAt(x, z + 2.2) === 'water' || kindAt(x, z - 2.2) === 'water')) continue
    put(r() < .8 ? 'reed' : r() < .7 ? 'grass' : 'bush', x, z, r.range(.6, 1), .06)
  }
  return out
}

// The woods beyond the map's own trees: { x, z, kind (0 spruce, 1 pine, 2 birch), s, a, d }, closest together near by. From
// where they are a sheet of treetops only those that are seen: the edge of a wood and the line of a hill
export function farTrees(vista, clears, roadD, houses, { low = false } = {}) {
  const r = rng(404), out = [], { y, wooded } = vista, end = low ? 1100 : 1900, spots = houses.far.filter(h => h.away < 500)
  for (let d = low ? NEAR.low : NEAR.high; d < end;) {
    const apart = Math.min(low ? 12 : 9.5, 3.7 + d * .0075), n = Math.floor(6.2832 * d / apart)
    for (let k = 0; k < n; k++) {
      const a = (k + r()) / n * 6.2832, e = d + r() * apart, x = Math.cos(a) * e, z = Math.sin(a) * e, b = r(), s = r.range(.72, 1.28), t = r() * 6.28
      if (!wooded(x, z) || y(x, z) < vista.sea || d < 430 && roadD(x, z) < 2.5 || !clears(x, z, y(x, z) + (b < .24 ? 11 : 14.5) * s) || spots.some(h => Math.abs(h.at[0] - x) + Math.abs(h.at[1] - z) < 9)) continue
      out.push({ x, z, kind: b < .24 ? 2 : b < .66 ? 0 : 1, s, a: t, d: e })
    }
    d += apart
  }
  // (a tree or two alone in the fields)
  for (let k = 0; k < (low ? 60 : 160); k++) { const a = r() * 6.2832, e = r.range(130, 800), x = Math.cos(a) * e, z = Math.sin(a) * e; if (/meadow|farm/.test(vista.kindAt(x, z) ?? '') && roadD(x, z) > 2 && lump(x * .02, z * .02) > .1) out.push({ x, z, kind: r() < .75 ? 2 : 0, s: r.range(.6, 1), a: 0, d: e }) }
  const cap = low ? 5000 : 15000
  return out.length > cap ? out.sort((a, b) => a.d - b.d).slice(0, cap) : out
}

// The grain on the fields round the garden: { x, y, z, a, s, crop, fine }, close and fine where one can walk up to it, coarser
// and thinner farther off
export function grain(vista, houses, roadD, { low = false } = {}) {
  const r = rng(424), out = [], W = low ? 44 : 80, E = low ? 0 : 17
  const sow = (step, fine) => {
    for (let x = -W; x < W; x += step) for (let z = -W; z < W; z += step) {
      const px = x + r() * step, pz = z + r() * step, d = Math.hypot(px, pz), o = outOf(px, pz)
      if (d > W || o < .5 || fine !== o < E || r() < (fine ? .55 * smooth(5, E, o) : .75 * smooth(W * .35, W, d))) continue
      const f = vista.kindAt(px, pz)
      if (!f?.startsWith('farm') || roadD(px, pz) < 1.6 || houses.near.some(h => Math.hypot(px - h.at[0], pz - h.at[1]) < (h.w + h.d) * PER * .45 + 2)) continue
      out.push({ x: px, y: vista.y(px, pz) - .04, z: pz, a: r() * 6.283, s: r.range(.8, 1.2), crop: +f.slice(4), fine })
    }
  }
  if (E) sow(.56, true)
  sow(low ? 1.4 : 1.05, false)
  return out
}

// Round bales left on the fields: { x, y, z, a }
export function bales(vista, roadD) {
  const r = rng(812), out = []
  for (let k = 0; k < 900 && out.length < 46; k++) {
    const a = r() * 6.283, d = r.range(38, 330), x = Math.cos(a) * d, z = Math.sin(a) * d, f = vista.kindAt(x, z)
    if (!f?.startsWith('farm') || +f.slice(4) % 3 !== 1 || roadD(x, z) < 5 || out.some(b => Math.hypot(b.x - x, b.z - z) < 11)) continue
    out.push({ x, y: vista.y(x, z), z, a: r() * 6.283 })
  }
  return out
}

// The grid the land is drawn on: { xs, zs, ys (treetops not counted), nx, nz, vista }, fine by the fence, wider and wider to
// the horizon. A generator: a few rows a turn
export function* homeGrid(vista, low = false) {
  const lines = (a, b) => { const out = [], f = low ? 1.9 : 1.15, mid = low ? 5 : 3.1, grow = low ? 1.12 : 1.075; for (let v = a - 14; v < b + 14; v += f) out.push(v); for (const s of [-1, 1]) { let v = s < 0 ? a - 14 : out.at(-1), st = f; const run = []; while (Math.abs(v) < 175) { st = Math.min(mid, st * 1.12); run.push(v += s * st) } while (Math.abs(v) < REACH) { st *= grow; run.push(v += s * st) } if (s < 0) out.unshift(...run.reverse()); else out.push(...run) } return out }
  const xs = lines(FENCE.x0, FENCE.x1), zs = lines(FENCE.z0, FENCE.z1 + 2.7), nx = xs.length, nz = zs.length, ys = new Float32Array(nx * nz)
  for (let j = 0; j < nz; j++) { for (let k = 0; k < nx; k++) ys[j * nx + k] = vista.y(xs[k], zs[j]); if (j % 8 === 7) yield }
  return { xs, zs, ys, nx, nz, vista }
}
// The height of the land as it is drawn (homeGrid's, its squares each two triangles) at (x, z)
export function groundAt({ xs, zs, ys, nx }, x, z) {
  const cell = (at, v) => { let a = 0, b = at.length - 1; while (b - a > 1) { const m = a + b >> 1; if (at[m] <= v) a = m; else b = m } return a }
  const k = cell(xs, x), j = cell(zs, z), u = (x - xs[k]) / (xs[k + 1] - xs[k]), v = (z - zs[j]) / (zs[j + 1] - zs[j]), i = j * nx + k
  const a = ys[i], b = ys[i + nx], c = ys[i + nx + 1], d = ys[i + 1]
  return v > u ? a + v * (b - a) + u * (c - b) : a + u * (d - a) + v * (c - d)
}
// A car parked at (x, z), bearing a, with all four wheels on the ground: [x, y, z, a, sx, sz], as buildTraffic takes them. Where
// the ground is not flat under them, the wheels that would hang in the air touch it and the others sink in a little
const AXLE = 1.76, TRACK = 1.02
export function parkOn(land, x, z, a) {
  const c = Math.cos(a), s = Math.sin(a), at = (l, w) => groundAt(land, x + c * l * AXLE + s * w * TRACK, z - s * l * AXLE + c * w * TRACK)
  const fr = at(1, 1), fl = at(1, -1), br = at(-1, 1), bl = at(-1, -1), along = (fr + fl - br - bl) / 4 / AXLE, across = (fr + br - fl - bl) / 4 / TRACK
  return [x, (fr + fl + br + bl) / 4 - Math.abs(fr + bl - fl - br) / 4, z, a, along * c + across * s, across * c - along * s]
}
// Where a car stands by house h of `houses`, turned `turn` from along its wall: before it where the yard is level enough, else
// beside it, clear of the roads, the trees (`green`) and the other houses. As parkOn's, or null where nothing is level
const LEVEL = .16
export function parkBy(land, houses, h, turn, roadD, green = []) {
  const a = h.a - home.a, c = Math.cos(a), s = Math.sin(a), w = h.w * PER / 2, d = h.d * PER / 2, others = [...houses.near, ...houses.garages].filter(o => o !== h && Math.hypot(o.at[0] - h.at[0], o.at[1] - h.at[1]) < 40)
  let best = null, least = Infinity
  for (const side of [0, -1, 1]) for (const gap of [2.2, 3.5]) for (let k = -1; k <= 1; k += .25) {
    const l = side ? side * (w + gap) : k * w, m = side ? k * d : d + gap, x = h.at[0] + c * l + s * m, z = h.at[1] - s * l + c * m
    if (roadD(x, z) < (side ? 3.2 : 1.5) || others.some(o => Math.hypot(o.at[0] - x, o.at[1] - z) < Math.hypot(o.w, o.d) * PER / 2 + 2) || green.some(t => t.kind !== 'bush' && Math.hypot(t.x - x, t.z - z) < 2.6)) continue
    // (rather before the house than beside it, and there rather not before its door)
    const q = parkOn(land, x, z, a + (side ? Math.PI / 2 : 0) + turn), tilt = Math.hypot(q[4], q[5]), cost = tilt + (side ? .06 : Math.abs(k - .6) * .04)
    if (tilt < LEVEL && cost < least) { least = cost; best = q }
  }
  return best
}
