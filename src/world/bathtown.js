// Borgå round the simhall (issue #427), as its windows show it: the main map's own town laid out in the hall's metres, the
// hall standing where the map has its small building. Where everything is; assets/bath/town.js draws it. The map comes from
// index.js (surroundings); without it there is only the hall's own lawn. No DOM, no three.js.
import { HALL_TURN } from './bathentry.js'
import { ROOMS, ROOM_IDS, UP } from './bathplan.js'
import { rng } from './geo.js'
import { KINDS } from './paint.js'
import { CHUNK } from './lod.js'
import { SIGHTS } from './sights.js'

const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
// metres a map unit: the houses a little over life size, the hall over no more than some fifteen of them, and Borgå torg
// right outside its long windows. AT: how far south of the map's building its front stands; H0: the map's height at y 0
export const PER = 1.8, AT = 20, H0 = 3.95, FRONT = 28, REACH = 1500
// (where the map's places.json has the hall: a constant, as the story shows it without loading the map)
export const SWIM = [1818.22, 400.07]
const C = Math.cos(HALL_TURN), S = Math.sin(HALL_TURN)
export const toHere = (mx, mz) => { const dx = mx - SWIM[0], dz = mz - SWIM[1]; return [(dx * C - dz * S) * PER, (dx * S + dz * C - AT) * PER + FRONT] }
export const toMap = (x, z) => { const u = x / PER, v = (z - FRONT) / PER + AT; return [SWIM[0] + u * C + v * S, SWIM[1] - u * S + v * C] }
export const yOf = h => (h - H0) * PER, hOf = y => y / PER + H0
export const RIVER = yOf(0)
// the middle of the hall, which the town is sorted round, and how far out its houses have all their detail
export const MID = [-5, -33]
export const DETAIL = { high: 520, low: 270 }, TRIM = 270

// ---------- the hall's own ground ----------
const LOW = -.3, BOXES = [...ROOM_IDS.filter(id => ROOMS[id].y < UP + .5).map(id => ROOMS[id].box), [-52, 46, 28, 54]]
export const ROOM_BOXES = ROOM_IDS.map(id => ROOMS[id].box)
// how far outside the hall and its forecourt
export function lotD(x, z) {
  let d = Infinity
  for (const [a, b, c, e] of BOXES) { const dx = Math.max(a - x, 0, x - b), dz = Math.max(c - z, 0, z - e), l = dx * dx + dz * dz; if (l < d) d = l }
  return Math.sqrt(d)
}
// level at the pools' side, up to the street south of the aula
export const lotY = (x, z) => LOW + (UP - .08 - LOW) * ease(28, 30.5, z) * ease(52, 45, x) * ease(-58, -50.5, x)

// the rooms the town is seen from: those with a window, a glass roof's gable or a glass wall in them
export const LOOKS_OUT = new Set(ROOM_IDS.filter(id => ROOMS[id].windows.length || ROOMS[id].custom === 'glasshouse'))

// ---------- the town ----------
export function createTown(map = null) {
  const G = map?.G, bx = v => clamp(v, G.x0 + 2, G.x0 + G.w - 3), bz = v => clamp(v, G.z0 + 2, G.z0 + G.h - 3)
  // (the hills past the town are drawn higher than the flat map has them, and go on where it ends)
  const mapY = (x, z) => {
    if (!map) return LOW
    const [mx, mz] = toMap(x, z), h = map.height(bx(mx), bz(mz)), d = Math.hypot(x - MID[0], z - MID[1])
    if (h <= 0 || d < 520) return yOf(h)
    const out = beyond(mx, mz)
    return yOf(h) + 1.3 * PER * ease(520, 1300, d) * Math.max(0, h - 3) + (out > 0 ? ease(0, 420, out) * ease(0, 9, h) * Math.max(0, 18 + 15 * Math.sin(x * .0043 + z * .0021) + 9 * Math.sin(z * .0067 - x * .0038 + 1)) : 0)
  }
  // how far outside the map, in metres
  const beyond = (mx, mz) => Math.hypot(mx - bx(mx), mz - bz(mz)) * PER
  // (the lot goes over into the town within some thirty metres)
  const y = (x, z) => { const d = lotD(x, z); if (d < 3) return lotY(x, z); if (d > 34) return mapY(x, z); const k = ease(3, 34, d); return lotY(x, z) * (1 - k) + mapY(x, z) * k }
  const kindAt = (x, z) => { if (!G) return ''; const [mx, mz] = toMap(x, z), i = Math.floor(mx - G.x0), j = Math.floor(mz - G.z0); return i < 0 || j < 0 || i >= G.w || j >= G.h ? '' : KINDS[map.idx[j * G.w + i]] ?? '' }
  // (past the map's edge it is all woods, but for a clearing here and there)
  const wooded = (x, z) => { const k = kindAt(x, z); return (k ? /forest|wood/.test(k) : !!G && beyond(...toMap(x, z)) > 0 && Math.sin(x * .008 + z * .005) + Math.sin(x * .0037 - z * .0096 + 2) > -.9) && y(x, z) > RIVER + .8 }
  return { map, y, kindAt, wooded }
}

// how high the woods' tops stand over the ground far off, where they are only a sheet of them
export function treetops(town, x, z) {
  const d = Math.hypot(x - MID[0], z - MID[1])
  return d < 560 || !town.wooded(x, z) ? 0 : ease(560, 700, d) * (8.5 + 1.6 * Math.sin(x * .083) * Math.sin(z * .067) + 1.1 * Math.sin(x * .19 + z * .13))
}

// What stands where: { near: the map's houses drawn with their own models, far: the rest, old: Gamla Borgå's, garages,
// sights, church: [x, z, a] or null, torg }, all as the map has them, and h.at: [x, z] in the hall's metres
export function townHouses(town, { low = false } = {}) {
  const out = { near: [], far: [], old: [], garages: [], sights: [], church: null }, { map } = town
  if (!map) return out
  const R = low ? DETAIL.low : DETAIL.high
  // (its corners, not its middle alone: a long house would reach into the lot)
  const clear = (o, at) => { const c = Math.cos(o.a - HALL_TURN), s = Math.sin(o.a - HALL_TURN), w = (o.w ?? 4) * PER / 2, d = (o.d ?? 5) * PER / 2; return [[0, 0], [w, d], [w, -d], [-w, d], [-w, -d]].every(([u, v]) => lotD(at[0] + u * c + v * s, at[1] - u * s + v * c) > 5) }
  const place = (o, list, far = null, reach = R) => { const at = toHere(o.x, o.z), d = Math.hypot(at[0] - MID[0], at[1] - MID[1]); if (d < REACH && clear(o, at) && town.y(...at) > RIVER - 1) (d < reach || !far ? list : far).push({ ...o, at, away: d }) }
  for (const h of map.houses) place(h, out.near, out.far)
  for (const h of map.oldTown ?? []) place(h, out.old)
  for (const h of map.garages ?? []) if (!h.hall) place(h, out.garages, out.far, low ? 150 : 320)
  for (const s of SIGHTS) place(s, out.sights)
  out.church = map.church ?? null
  return out
}

// A line in the hall's metres cut where it runs over the lot: the pieces left, each [[x, z, m], …]
export function pieces(line, ok) {
  const out = []
  let run = []
  for (const p of line) { if (ok(p)) run.push(p); else { if (run.length > 2) out.push(run); run = [] } }
  if (run.length > 2) out.push(run)
  return out
}
// the streets round the hall: [{ line: [[x, z]], w, big, name }]
export function streets(town, reach = 560) {
  if (!town.map) return []
  return town.map.roads.flatMap(r => pieces(r.line.map(p => toHere(p[0], p[1])), p => lotD(...p) > 11 && Math.hypot(p[0] - MID[0], p[1] - MID[1]) < reach).map(line => ({ line, w: r.w * PER, name: r.name })))
}

// the car park before the hall: its asphalt, and its bays, 2.8 m each
export const PARK = { x0: -46, x1: 1.6, z0: 44, z1: 53.4, bay: 2.8 }

// Where something stands or runs already, a metre and a half a cell, within 360 m: taken(x, z)
export function occupied(town, houses, ways) {
  const cell = 1.5, n = 480, a = new Uint8Array(n * n), x0 = MID[0] - n * cell / 2, z0 = MID[1] - n * cell / 2
  const dab = (x, z, r) => { const i0 = Math.max(0, Math.floor((x - r - x0) / cell)), i1 = Math.min(n - 1, Math.floor((x + r - x0) / cell)), j0 = Math.max(0, Math.floor((z - r - z0) / cell)), j1 = Math.min(n - 1, Math.floor((z + r - z0) / cell)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) a[j * n + i] = 1 }
  const along = (line, r) => { for (let i = 1; i < line.length; i++) { const [p, q] = [line[i - 1], line[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.ceil(l / 2) || 1; for (let j = 0; j <= k; j++) dab(p[0] + (q[0] - p[0]) * j / k, p[1] + (q[1] - p[1]) * j / k, r) } }
  for (const s of ways) along(s.line, s.w / 2 + .6)
  for (const l of town.map?.lanes ?? []) along(l.pts.map(p => toHere(p[0], p[1])), l.w * PER / 2 + .5)
  for (const h of [...houses.near, ...houses.old, ...houses.garages, ...houses.sights]) dab(...h.at, Math.hypot(h.w ?? 4, h.d ?? 5) * PER * .42 + .8)
  if (houses.church) dab(...toHere(houses.church[0], houses.church[1]), 46)
  if (town.map) { const [mx, mz, ma] = TORG.site, c = Math.cos(ma), s = Math.sin(ma); for (let u = -TORG.w / 2; u <= TORG.w / 2; u++) for (let v = -TORG.d / 2; v <= TORG.d / 2; v++) dab(...toHere(mx + u * c + v * s, mz - u * s + v * c), 1.6) }
  return (x, z) => { const i = Math.floor((x - x0) / cell), j = Math.floor((z - z0) / cell); return i >= 0 && j >= 0 && i < n && j < n && a[j * n + i] === 1 }
}
// (props.js MARKET, which brings three.js: tests/bathtown.test.js holds them together)
export const TORG = { site: [1806.7, 324.4, .441], w: 72, d: 42 }

// What grows: { near: assets/oil/plants.js plants, far: land.js farWoods trees }. The map's own trees, lindens along the
// streets, bushes and fruit trees in the gardens, and a park round the hall
export function greenery(town, houses, ways, taken, { low = false } = {}) {
  const r = rng(1346), near = [], far = [], { map, y, wooded } = town, R = low ? 120 : 210, away = (x, z) => Math.hypot(x - MID[0], z - MID[1])
  const dry = (x, z) => y(x, z) > RIVER + .7
  const put = (kind, x, z, s, sunk = .1) => near.push({ kind, x, y: y(x, z) - sunk, z, s, a: r() * 6.283, sun: 1 })
  // round the hall: where the lot ends, clear of the glass, the forecourt and what the town has there
  for (let k = 0, n = low ? 26 : 46; k < n * 12 && n; k++) {
    const x = r.range(-160, 150), z = r.range(-132, 92), d = lotD(x, z), b = r()
    if (d < 6.5 || d > 38 || z < -88 && x > -60 && x < 100 || z > 26 && x > 2 && x < 32 || taken(x, z) || !dry(x, z)) continue
    if (near.some(q => Math.hypot(q.x - x, q.z - z) < 8)) continue
    n--; put(b < .5 ? 'birch' : b < .8 ? 'linden' : 'scots', x, z, r.range(.55, .85))
  }
  // before the doors: a row of lindens along the forecourt and bushes under them
  for (const x of [-47, -38, -29, -20, -11, -2, 37, 45]) { put('linden', x, 40.5, r.range(.72, .9)); for (const o of [-3, -1.5, 1.5, 3]) put('bush', x + o, 40.2 + r.range(-.4, .4), r.range(.4, .62), .05) }
  if (!map) return { near, far }
  // an avenue on the streets close by
  for (const s of ways) {
    let next = 6
    for (let i = 1, l = 0; i < s.line.length; i++) {
      const [p, q] = [s.line[i - 1], s.line[i]], e = Math.hypot(q[0] - p[0], q[1] - p[1])
      l += e
      if (l < next || !e) continue
      next = l + 15
      for (const side of [-1, 1]) { const o = side * (s.w / 2 + 2.6), x = q[0] - (q[1] - p[1]) / e * o, z = q[1] + (q[0] - p[0]) / e * o; if (away(x, z) < R && lotD(x, z) > 6 && !taken(x, z) && dry(x, z)) put('linden', x, z, r.range(.62, .82)) }
    }
  }
  // gardens
  for (const h of [...houses.near, ...houses.old]) {
    if (h.away > (low ? 130 : 240) || h.kind === 'block' && r() < .5) continue
    for (let k = 0; k < 4; k++) {
      const t = r() * 6.283, e = Math.hypot(h.w, h.d) * PER / 2 + r.range(1, 5), x = h.at[0] + Math.cos(t) * e, z = h.at[1] + Math.sin(t) * e
      if (taken(x, z) || lotD(x, z) < 5 || !dry(x, z)) continue
      if (k < 3) put('bush', x, z, r.range(.5, 1)); else put(r() < .6 ? 'linden' : 'birch', x, z, r.range(.4, .62))
    }
  }
  // the map's trees, whole near by and as cones farther off
  const [cx, cz] = toMap(...MID), M = (low ? 620 : 1050) / PER
  for (let i = Math.floor((cx - M) / CHUNK); i <= Math.floor((cx + M) / CHUNK); i++) for (let j = Math.floor((cz - M) / CHUNK); j <= Math.floor((cz + M) / CHUNK); j++) for (const t of map.plant(i, j)) {
    const [x, z] = toHere(t.x, t.z), d = away(x, z)
    if (d > M * PER || lotD(x, z) < 8 || taken(x, z)) continue
    if (d < R) put(t.kind === 2 ? 'birch' : t.kind === 1 ? 'scots' : 'spruce', x, z, clamp(t.s * .8, .5, 1.15)); else far.push({ x, z, kind: t.kind, s: t.s, a: t.a, d })
  }
  // (the story's map has no trees here, only where the woods are: src/story/view.js)
  if (!far.length) for (let d = 45, apart; d < M * PER; d += apart) {
    apart = Math.min(low ? 14 : 10, 6 + d * .007)
    for (let k = 0, n = Math.floor(6.2832 * d / apart); k < n; k++) {
      const t = (k + r()) / n * 6.2832, e = d + r() * apart, x = MID[0] + Math.cos(t) * e, z = MID[1] + Math.sin(t) * e, b = r()
      if (!wooded(x, z) || lotD(x, z) < 8 || taken(x, z)) continue
      if (e < R) put(b < .3 ? 'birch' : b < .62 ? 'scots' : 'spruce', x, z, r.range(.6, 1.1)); else far.push({ x, z, kind: b < .24 ? 2 : b < .6 ? 0 : 1, s: r.range(.75, 1.25), a: r() * 6.28, d: e })
    }
  }
  far.sort((a, b) => a.d - b.d); far.length = Math.min(far.length, low ? 4500 : 13000)
  // and beyond them one here and there, broader
  for (let d = M * PER; d < REACH && !low; d += 15) for (let k = 0, n = Math.floor(d * .3); k < n; k++) { const t = (k + r()) / n * 6.283, x = MID[0] + Math.cos(t) * (d + r() * 15), z = MID[1] + Math.sin(t) * (d + r() * 15); if (wooded(x, z)) far.push({ x, z, kind: r() < .3 ? 2 : 0, s: r.range(.9, 1.35), a: r() * 6.28, d }) }
  return { near, far }
}

// The lawn's grass by the walls, where one sees it from close by: [{ x, y, z, a, s, c }] (assets/vista/tufts.js)
const PAVED = [[7.4, 26.6, 28, 52.5], [-48.6, 44.6, 28, 34], [-4.6, 49.6, -67, -61.8]]
export function lawnGrass(town, taken, { low = false } = {}) {
  const r = rng(1602), out = [], step = low ? .7 : .36, reach = low ? 5 : 8.5
  for (const [a, b, c, d] of [[-150, 130, -115, 28], [-46, 46, 33.6, 40]]) for (let x = a; x < b; x += step) for (let z = c; z < d; z += step) {
    const px = x + r() * step, pz = z + r() * step, l = lotD(px, pz), k = r(), u = r()
    if (z < 28 && (l < .5 || l > reach || k < l / reach * .75) || PAVED.some(q => px > q[0] && px < q[1] && pz > q[2] && pz < q[3]) || taken(px, pz)) continue
    if (z >= 28 && k < .3) continue
    const t = .7 + u * .5
    out.push({ x: px, y: town.y(px, pz) - .012, z: pz, a: u * 40, s: .75 + k * .6, c: [.42 * t + (u > .86 ? .12 : 0), .62 * t, .13 * t] })
  }
  return out
}

// The street lamps: [{ x, y (its foot), z, near }], one every 27 m, on either side in turn
export function streetLamps(town, ways) {
  const out = []
  for (const s of ways) for (let i = 1, l = 0, next = 9, side = 1; i < s.line.length; i++) {
    const [p, q] = [s.line[i - 1], s.line[i]], e = Math.hypot(q[0] - p[0], q[1] - p[1])
    l += e
    if (l < next || !e) continue
    next = l + 27; side = -side
    const o = side * (s.w / 2 + .9), x = q[0] - (q[1] - p[1]) / e * o, z = q[1] + (q[0] - p[0]) / e * o, y = town.y(x, z)
    if (y > RIVER + .8 && lotD(x, z) > 4) out.push({ x, y, z, ux: -Math.sign(o) * -(q[1] - p[1]) / e, uz: -Math.sign(o) * (q[0] - p[0]) / e, near: Math.hypot(x - MID[0], z - MID[1]) < 330 })
  }
  return out
}

// how near under its bank the river lies, seen from the hall: 1 at the foot of the far one, 0 some 45 m out
export function bankShade(town) {
  return (x, z) => { const dx = x - MID[0], dz = z - MID[1], d = Math.hypot(dx, dz); if (d > 900) return 0; for (let e = 5; e < 46; e += 8) { const t = 1 + e / d; if (town.y(MID[0] + dx * t, MID[1] + dz * t) > RIVER + 1.2) return (1 - e / 46) * .8 } return 0 }
}
// the ground's grid: lines along the rooms' walls and six metres apart, wider and wider past the houses with detail
export function townGrid(town, { low = false } = {}) {
  const step = low ? 9 : 6, lines = (k, mid) => {
    const s = ROOM_BOXES.flatMap(b => [b[k], b[k + 1]]), fine = low ? 200 : 340
    for (let v = mid - fine; v <= mid + fine; v += step) s.push(v)
    for (let v = fine, w = step; v < REACH * 1.6;) { w *= 1.09; v += w; s.push(mid - v, mid + v) }
    return s.sort((p, q) => p - q).filter((v, i, o) => !i || v - o[i - 1] > .02)
  }
  const xs = lines(0, MID[0]), zs = lines(2, MID[1]), nx = xs.length, nz = zs.length, ys = new Float32Array(nx * nz)
  for (let j = 0, i = 0; j < nz; j++) for (let k = 0; k < nx; k++, i++) ys[i] = town.y(xs[k], zs[j])
  return { xs, zs, ys, nx, nz }
}
