// The game's places on the map (issue #139), for the world's modules (written for the old board) to build on: no DOM, no
// three.js. The import fits every place to the new map (scripts/worldmap/gamesites.js, places.json `game`);
// useGamePlaces lays them over the old board's own tables (land.js SITES, DC_SPOTS, TJ; data.js AIR, KREPPELBY), which
// sites.js and the rest read, and points OLD_AT at this map, for the spots those modules give as numbers.
import { finish } from './slices.js'
import { SITES, DC_SPOTS, TJ, OLD_AT } from './land.js'
import { AIR, KREPPELBY } from '../data.js'
import { rng } from './geo.js'
import { fromOld } from './scale.js'

// S: the board (scale.js MAPS.main); game: places.json's `game` ({ key: [x, z] or a list of them })
export function useGamePlaces(S, game) {
  OLD_AT.f = (x, z) => fromOld(S, x, z)
  for (const [k, p] of Object.entries(game)) {
    if (k in SITES) SITES[k] = p
    const dc = /^dc(\d+)$/.exec(k)
    // (a data centre keeps the way it faces)
    if (dc && DC_SPOTS[+dc[1]]) DC_SPOTS[+dc[1]] = [p[0], p[1], DC_SPOTS[+dc[1]][2]]
  }
  if (game.tj) { TJ[0] = game.tj[0]; TJ[1] = game.tj[1] }
  if (game.air) { AIR.x = game.air[0]; AIR.y = game.air[1] }
  if (game.kreppelby) { KREPPELBY[0] = game.kreppelby[0]; KREPPELBY[1] = game.kreppelby[1] }
}

// The farm fields (as land.js gives them on the old board: { x, z, w, d, a, crop, rows }): rectangles on the farmland,
// where the tractors work and a golden bale may lie. rect: the board; farm(x, z): farmland there; ok(x, z): free for a
// field (no water, road, house or place on it).
export function fieldsOf(rect, opts) { return finish(fieldSteps(rect, opts)) }
// (the same some tries at a time: slices.js)
export function* fieldSteps(rect, { farm, ok, max = 600, seed = 11 }) {
  const r = rng(seed), fields = []
  const overlaps = (x, z, rad) => fields.some(f => Math.hypot(f.x - x, f.z - z) < (rad + Math.hypot(f.w, f.d) / 2) * .62)
  for (let i = 0; i < max * 150 && fields.length < max; i++) {
    if (i % 250 === 249) yield
    const x = r.range(rect.x0, rect.x1), z = r.range(rect.z0, rect.z1), w = r.range(20, 50), d = r.range(15, 32), a = r.range(-.5, .5)
    if (!farm(x, z) || overlaps(x, z, Math.hypot(w, d) / 2)) continue
    const c = Math.cos(a), s = Math.sin(a)
    const corners = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [0, 0], [0, -d / 2], [0, d / 2], [-w / 2, 0], [w / 2, 0]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c])
    // (mostly on the farmland, and never on anything else)
    if (!corners.every(p => ok(...p)) || corners.filter(p => farm(...p)).length < 6) continue
    // (and nothing else anywhere on it: a narrow brook or a lane slips between the corners, so a grid 2 units apart)
    let clear = true
    for (let u = -w / 2; u <= w / 2 + 1e-6 && clear; u += 2) for (let v = -d / 2; v <= d / 2 + 1e-6 && clear; v += 2) clear = ok(x + u * c - v * s, z + u * s + v * c)
    if (!clear) continue
    fields.push({ x, z, w, d, a, crop: r.pick(['hay', 'hay', 'wheat', 'barley', 'rape', 'stubble', 'oats']), rows: r() < .7 })
  }
  return fields
}

// How a tractor's round (fieldRows) is laid out on its field: n rows g apart, from -b to b across it, each `run` long
// between U-turns of radius r, `turn` long as driven (a: how far along the field the turns reach). Null if the field is
// too small for two rows
export function rowPlan(f, { edge = 3, gap = 6, step = 1 } = {}) {
  const a = f.w / 2 - edge, b = f.d / 2 - edge
  let n = Math.max(2, Math.floor(2 * b / gap) + 1); if (n % 2) n++
  const g = 2 * b / (n - 1), r = g / 2, k = Math.ceil(Math.PI * r / step)
  return a - r < 4 || r < 1.5 ? null : { a, b, n, g, r, run: 2 * (a - r), turn: 2 * k * r * Math.sin(Math.PI / 2 / k) }
}
// A tractor's round on a field (f: fieldsOf's), as a closed loop of points [x, z]: up and down the field in rows along
// its length (u), a U-turn on the headland at each end, an even number of rows so the last ends on the side the first
// began, and back along the headland at that end to the first row. edge: how far in from the field's edge the headland
// runs; gap: the most between two rows (they are spread evenly, the U-turns their half width round). Empty if the field
// is too small for two rows.
export function fieldRows(f, { edge = 3, gap = 6, step = 1 } = {}) {
  const R = rowPlan(f, { edge, gap, step })
  if (!R) return []
  const { a, b, n, g, r } = R
  const loc = []
  const line = (u0, u1, v) => { const k = Math.max(1, Math.ceil(Math.abs(u1 - u0) / step)); for (let i = 0; i <= k; i++) loc.push([u0 + (u1 - u0) * i / k, v]) }
  const arc = (uc, vc, side) => { const k = Math.ceil(Math.PI * r / step); for (let i = 1; i < k; i++) { const t = Math.PI * i / k; loc.push([uc + side * Math.sin(t) * r, vc - Math.cos(t) * r]) } }
  for (let k = 0; k < n; k++) {
    const v = -b + k * g, east = k % 2 === 0, u0 = east ? -a + r : a - r, u1 = -u0
    line(u0, u1, v)
    if (k < n - 1) arc(u1, v + r, east ? 1 : -1)
  }
  // (the last row ends on the start's side: a quarter turn onto the headland, back along it and a quarter turn into the
  // first row, Q round, never off the field)
  const Q = Math.max(1.5, Math.min(3, r + edge - 1)), cu = -a + r, kq = Math.ceil(Math.PI * Q / 2 / step)
  for (let i = 1; i <= kq; i++) { const t = Math.PI / 2 * i / kq; loc.push([cu - Math.sin(t) * Q, b - Q + Math.cos(t) * Q]) }
  const kl = Math.ceil((2 * b - 2 * Q) / step)
  for (let i = 1; i < kl; i++) loc.push([cu - Q, b - Q - (2 * b - 2 * Q) * i / kl])
  for (let i = 0; i < kq; i++) { const t = Math.PI / 2 * i / kq; loc.push([cu - Math.cos(t) * Q, -b + Q - Math.sin(t) * Q]) }
  const c = Math.cos(f.a), s = Math.sin(f.a)
  return loc.map(([u, v]) => [f.x + u * c - v * s, f.z + u * s + v * c])
}

// The ground every game place takes on this map, for the houses and the trees to keep off: [{ x, z, r }]. A place the
// import fitted a room round (places.json `rooms`) takes that room; the parts that stand apart from it (the bar's terrace
// and screen, Radio Gupi's hut) and each spot of a list (Tolkis's two pitches) take their own, PART_R. The landmarks
// already on the map (the cathedral, Kungsporten) and the points with no room (the airport's middle, Tjusterby's) are
// left out. game, rooms: places.json's
export const PART_R = { barFace: 6, barScreen: 8, gupiHut: 7, football: 24 }
export function gameFootprints(game = {}, rooms = {}, skip = ['cathedral', 'kungsporten']) {
  const out = []
  for (const [k, p] of Object.entries(game)) {
    if (skip.includes(k) || !Array.isArray(p)) continue
    const r = PART_R[k] ?? rooms[k] ?? 0
    if (!(r > 0)) continue
    for (const q of Array.isArray(p[0]) ? p : [p]) out.push({ x: q[0], z: q[1], r })
  }
  return out
}
