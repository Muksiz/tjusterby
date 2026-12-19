// Where the main map's houses stand, and the small roads to them (lanes.json, src/world/lanes.js). No IO: rehouse.js
// reads the built board and writes the result.
//
// Borgå (the town: where the real buildings stand close, joined to the torg) is laid out as a town: a game-scale pick
// of its real streets, far enough apart for the game's big houses, and the houses in rows along them and the main
// roads, facing them. Apartment blocks in the centre, further out mostly one-family houses with row and pair houses
// among them (and blocks where the real place has them). A house only where the real place has homes nearby.
//
// In the country under half the homes, further apart, each near where the real one stands, with a small road to it:
// along the real small roads and tracks (shared, so neighbours are joined as they really are) to the nearest road of
// the game's, and a driveway from there to the door. By the fields some are farmsteads: a farmhouse, a barn and a
// cottage round a yard.
//
// The plots' sizes come from the designs of the district or landscape (districts.js), one or two a street; which
// design stands on each is settled afterwards (districts.js dressAll).
import { rng } from '../../src/world/geo.js'
import { K } from '../../src/world/scale.js'
import { KIND, KINDS } from '../../src/world/lanes.js'
import { footprint, draw, styled, plainHouse, BIG, FARM, SKIP, MIN_AREA } from './houses.js'
import { dist, lenOf, pointAt, dirAt, resample, simplify, chaikin, unit, lineGrid } from './geom.js'
import { districtAt, landscapeAt, leadsOf, draws, STREET } from './districts.js'

// in the country: the share of the real homes left out at once, and the room between two houses
export const COUNTRY_LEFT_OUT = .68, COUNTRY_GAP = 24
// in a village (VILLAGE real homes within VILLAGE_R) fewer are left out, and they stand closer
export const VILLAGE = 30, VILLAGE_R = 40, VILLAGE_LEFT_OUT = .35, VILLAGE_GAP = 9
// Borgå's centre: this near (CENTRE_R) it, apartment blocks
export const CENTRE = [1770, 360], CENTRE_R = 125
// the town: cells of TOWN_CELL units with at least TOWN_DENSE real buildings in them and those round them
export const TOWN_CELL = 20, TOWN_DENSE = 30
// between two streets running the same way, in the centre and further out
const SPACING = [17.5, 18]
const HOMES = new Set(['house', 'detached', 'residential', 'apartments', 'terrace', 'semidetached_house', 'yes', 'farm', 'cabin', 'bungalow', 'allotment_house', 'dormitory'])

// Town mixes (homeStyles.js, and the plain 'house', 'red' and 'block')
export const TOWN_MIX = {
  centre: { lamell: 4, walkup: 3, block: 3, terrass: 1.2, punkt: .8, jugend: .3, empire: .3 },
  flats: { lamell: 3, walkup: 2.5, block: 1.5, terrass: 1, punkt: 1 },
  rows: { radhus: 3, parhus: 2, house: .7 },
  single: { frontman: 3, house: 2, red: 1.5, funkis: 1.5, nordic: 1, bungalow: 1.2, lhouse: 1, gambrel: 1.5, mansard: .8, jugend: .8, pulpet: 1, parhus: 1.2, radhus: .5 },
  // (the game makes Old Porvoo's 'block's its burgher mansions: props.js planOldPorvoo)
  old: { block: 1.8, jugend: 1.5, empire: 1.5, mansard: 2, red: 2.5, gambrel: 1.5, house: 1 },
}
// each zone's setback from the street's edge and gap to the next house
// ground no home of a zone stands on: works and, outside the centre, shops
const WORKS = new Set(['ind', 'parking']), SHOPS = new Set(['ind', 'com', 'parking'])
const NOT_HOMES = { centre: WORKS, old: WORKS, flats: SHOPS, rows: SHOPS, single: SHOPS }
const LOT = { centre: [1, 1.2], old: [.8, .9], flats: [1.8, 2.4], rows: [1.6, 1.8], single: [1.8, 2.2] }

// ---------- footprints ----------
// local x is (cos a, -sin a), local z (the front) is (sin a, cos a): as the game draws a house
export const toWorld = (h, u, v) => { const c = Math.cos(h.a), s = Math.sin(h.a); return [h.x + u * c + v * s, h.z - u * s + v * c] }
// do two footprints come within gap of each other? (separating axes, both grown by half the gap)
export function overlaps(p, q, gap = 0) {
  const axes = h => [[Math.cos(h.a), -Math.sin(h.a)], [Math.sin(h.a), Math.cos(h.a)]]
  const A = axes(p), B = axes(q), dx = q.x - p.x, dz = q.z - p.z
  const reach = (h, H, [ax, az]) => Math.abs(H[0][0] * ax + H[0][1] * az) * (h.w + gap) / 2 + Math.abs(H[1][0] * ax + H[1][1] * az) * (h.d + gap) / 2
  for (const n of [...A, ...B]) if (Math.abs(dx * n[0] + dz * n[1]) > reach(p, A, n) + reach(q, B, n)) return false
  return true
}
// points over a footprint, at most 1.2 apart, its edges included
function samples(h) {
  const out = [], nu = Math.ceil(h.w / 1.2), nv = Math.ceil(h.d / 1.2)
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) out.push(toWorld(h, (i / nu - .5) * h.w, (j / nv - .5) * h.d))
  return out
}
function houseCells(C = 24) {
  const cells = new Map(), key = (i, j) => i * 100003 + j, all = []
  const round = (x, z, r, f) => {
    for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++) for (let j = Math.floor((z - r) / C); j <= Math.floor((z + r) / C); j++) for (const o of cells.get(key(i, j)) ?? []) if (f(o)) return true
    return false
  }
  return {
    all,
    add(h) { const k = key(Math.floor(h.x / C), Math.floor(h.z / C)); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(h); all.push(h) },
    hits: (h, gap) => round(h.x, h.z, 24 + gap, o => overlaps(h, o, gap)),
    // is (x, z) within pad of a footprint?
    covers: (x, z, pad = 0) => round(x, z, 24, o => overlaps(o, { x, z, a: 0, w: pad * 2, d: pad * 2 })),
  }
}

// ---------- the town ----------
// → inTown(x, z): the real buildings (pts in units) stand close there, in one piece with the torg
export function townArea(buildings, start = CENTRE, { cell = TOWN_CELL, dense = TOWN_DENSE } = {}) {
  const n = new Map(), key = (i, j) => i * 100003 + j
  for (const b of buildings) { const k = key(Math.floor(b.x / cell), Math.floor(b.z / cell)); n.set(k, (n.get(k) ?? 0) + 1) }
  const sum = (i, j) => { let s = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) s += n.get(key(i + a, j + b)) ?? 0; return s }
  const first = [Math.floor(start[0] / cell), Math.floor(start[1] / cell)], seen = new Set([key(...first)]), todo = [first]
  while (todo.length) {
    const [i, j] = todo.pop()
    for (const [u, v] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) if (!seen.has(key(u, v)) && sum(u, v) >= dense) { seen.add(key(u, v)); todo.push([u, v]) }
  }
  return (x, z) => seen.has(key(Math.floor(x / cell), Math.floor(z / cell)))
}

// the real ways' pieces of one name joined end to end (ways: [{ name, pts }])
function chains(ways) {
  const key = p => Math.round(p[0] * 4) + ',' + Math.round(p[1] * 4), byName = new Map()
  for (const w of ways) { const n = w.name || ''; if (!byName.has(n)) byName.set(n, []); byName.get(n).push(w.pts) }
  const out = []
  for (const pieces of byName.values()) {
    const at = new Map()
    for (const p of pieces) for (const e of [p[0], p.at(-1)]) { const k = key(e); if (!at.has(k)) at.set(k, []); at.get(k).push(p) }
    const used = new Set()
    for (const p of pieces) {
      if (used.has(p)) continue
      used.add(p)
      let line = p.slice()
      for (const back of [false, true]) {
        for (;;) {
          const end = back ? line[0] : line.at(-1), next = at.get(key(end))?.filter(q => !used.has(q))
          if (!next?.length) break
          const q = next[0]
          used.add(q)
          const tail = key(q[0]) === key(end) ? q.slice(1) : q.slice(0, -1).reverse()
          line = back ? [...tail.reverse(), ...line] : [...line, ...tail]
        }
      }
      out.push(line)
    }
  }
  return out
}
// a line's corners softened, its ends kept
const soften = P => P.length > 2 ? chaikin(simplify(P, .6), 2) : P

// The town's streets: the real ways picked longest first, each kept where no road or street already runs beside it
// (within SPACING), its ends carried on to the road they meet; those not joined to the roads in the end are dropped.
export function townStreets(ways, roads, { inTown, water, blocked, inBoard }) {
  const grid = lineGrid()
  for (const r of roads) grid.add(r.pts, r.half, r)
  const picked = []
  const lines = chains(ways).map(pts => ({ pts, L: lenOf(pts) })).sort((a, b) => b.L - a.L)
  const clear = p => inBoard(p[0], p[1]) && !water(p[0], p[1]) && !blocked(p[0], p[1], 2.5)
  for (const { pts, L } of lines) {
    if (L < 8) continue
    const P = resample(pts, 1.5), n = P.length
    const free = P.map((p, i) => {
      if (!clear(p) || !inTown(p[0], p[1])) return false
      const a = P[Math.max(0, i - 2)], b = P[Math.min(n - 1, i + 2)], [tx, tz] = unit(b[0] - a[0], b[1] - a[1])
      const S = SPACING[dist(p, CENTRE) < CENTRE_R ? 0 : 1]
      // (a road or street going much the same way close by; crossing ones don't count)
      return !grid.near(p[0], p[1], S, (s, dx, dz) => Math.abs(dx * tx + dz * tz) > .8 * Math.hypot(dx, dz))
    })
    for (let i = 0; i < n; i++) {
      if (!free[i]) continue
      let j = i
      while (j + 1 < n && free[j + 1]) j++
      let a = i, b = j
      // carried on along the real way to the road or street it meets
      for (const [step, set] of [[-1, k => { a = k }], [1, k => { b = k }]]) {
        for (let k = (step < 0 ? i : j) + step, run = 0; k >= 0 && k < n && run < 24 && clear(P[k]); k += step, run += 1.5) {
          if (grid.near(P[k][0], P[k][1], 0)) { set(k); break }
        }
      }
      const run = P.slice(a, b + 1)
      i = j
      if (lenOf(run) < 14) continue
      // (or straight on to one just ahead of where the way ends)
      for (const head of [false, true]) {
        const end = head ? run[0] : run.at(-1), before = head ? run[Math.min(3, run.length - 1)] : run[Math.max(0, run.length - 4)]
        if (grid.near(end[0], end[1], 0)) continue
        const [tx, tz] = unit(end[0] - before[0], end[1] - before[1])
        for (let s = 1; s <= 11; s++) {
          const q = [end[0] + tx * s, end[1] + tz * s]
          if (!clear(q)) break
          if (grid.near(q[0], q[1], -.3)) { if (head) run.unshift(q); else run.push(q); break }
        }
      }
      const line = soften(run)
      picked.push(line)
      grid.add(line, KINDS[KIND.gata].w / 2)
    }
  }
  // only those joined to the roads, straight or through other streets
  const joined = lineGrid()
  for (const r of roads) joined.add(r.pts, r.half)
  const left = new Set(picked), out = []
  for (let more = true; more;) {
    more = false
    for (const line of left) {
      if (!resample(line, 1.5).some(p => joined.near(p[0], p[1], .6))) continue
      left.delete(line); out.push(line); joined.add(line, KINDS[KIND.gata].w / 2); more = true
    }
  }
  return out
}

// what the real buildings round (x, z) are: { n (homes), flats, rows (their shares of the homes' floor) }
function around(cells, x, z, r = 14) {
  let n = 0, all = 0, flats = 0, rows = 0
  for (let i = Math.floor((x - r) / 16); i <= Math.floor((x + r) / 16); i++) for (let j = Math.floor((z - r) / 16); j <= Math.floor((z + r) / 16); j++) for (const b of cells.get(i * 100003 + j) ?? []) {
    if (Math.hypot(b.x - x, b.z - z) > r) continue
    const floor = b.area * Math.max(1, b.levels || (b.kind === 'apartments' ? 3 : 1))
    n++; all += floor
    if (b.kind === 'apartments' || b.levels >= 3) flats += floor
    else if (b.kind === 'terrace' || b.kind === 'semidetached_house') rows += floor
  }
  return { n, flats: all ? flats / all : 0, rows: all ? rows / all : 0 }
}
export function zoneAt(x, z, mix, old) {
  if (old && Math.hypot(x - old.x, z - old.z) < old.r) return 'old'
  if (Math.hypot(x - CENTRE[0], z - CENTRE[1]) < CENTRE_R) return 'centre'
  return mix.flats > .55 ? 'flats' : mix.rows > .3 ? 'rows' : 'single'
}

// how far back from the street the houses of an era stand: [least, most], one distance a street
export const SETBACK = { centre: [.9, 1.2], wood: [.8, 1.5], postwar: [1.8, 2.8], brick: [2.4, 3.4], modern: [1.4, 2.6], coast: [1.8, 3.2], shore: [1.8, 3.2], fields: [1.8, 3], woods: [1.8, 3], country: [1.8, 3] }
// the share of an era's streets whose houses stand with a gable to the street
export const GABLE_ON = { wood: .25, postwar: .5, modern: .35 }
// the share of the homes' floor in flats, or in rows, where a group of them is built
const GROUPED = { flats: .35, rows: .15 }
// in the country: how far apart farmsteads are, and the share of the homes by the fields that become one
export const FARM_GAP = 90, FARM_SHARE = .4

// One street's plan (a stretch of a road or street and one side of it): { era, setback, gable (0, or the way its
// houses are turned), small, wide (its plots' designs, main and second) }
export function streetPlan(x, z, side, district = districtAt) {
  const r = draws(x, z), { era } = district(x, z)
  const [a, b] = SETBACK[era]
  const setback = r.range(a, b), gable = r() < (GABLE_ON[era] ?? 0) ? (r() < .5 ? -1 : 1) * side : 0
  return { era, setback, gable, leads: leadsOf(era, r, 'single') }
}

// a plot for a design of districts.js leadsOf ('red' is the plain cottage, house.js)
const sized = (name, r, vary) => name === 'red' ? { ...plainHouse('red', {}, r), w: 7.2 * r.range(1 - vary, 1 + vary), d: 4.9 } : styled(name, r, vary)

// A house of one of a mix's styles
function homeOf(mix, levels, r) {
  const style = draw(mix, r)
  return style === 'house' || style === 'red' || style === 'block' ? plainHouse(style, { levels }, r) : styled(style, r)
}

// ---------- everything ----------
// buildings: the tiles' (metres: { kind, levels, pts }); ways: the tiles' roads (metres: { cls, name, flags, pts });
// roads: the game's [{ pts: [[x, z]], half, type }] and rings [[x, z]]; water(x, z); ground(x, z): the ground
// picture's kind's name; blocked(x, z, r): nothing may be built there (landmarks, the game's places, the railway);
// inBoard(x, z); old: Old Porvoo { x, z, r }.
// → { houses: [{ kind, style?, x, z, w, d, h, a, wall, roof?, rh?, town }], lanes: [{ kind, w, pts }] (as lanes.js laneList), inTown }
export function settle({ buildings, ways, roads, rings = [], water = () => false, ground = () => 'meadow', blocked = () => false, inBoard = () => true, old = null, town = null, seed = 11 }) {
  const r = rng(seed)
  const real = []
  for (const b of buildings) {
    const fp = !SKIP.has(b.kind) && footprint(b.pts)
    if (fp && inBoard(fp.x, fp.z)) real.push({ ...fp, kind: b.kind, levels: b.levels || 0 })
  }
  const inTown = town ?? townArea(real)
  const homes = new Map()
  for (const b of real) if (HOMES.has(b.kind) && b.area >= MIN_AREA) { const k = Math.floor(b.x / 16) * 100003 + Math.floor(b.z / 16); if (!homes.has(k)) homes.set(k, []); homes.get(k).push(b) }

  const lines = ways.map(w => ({ ...w, pts: w.pts.map(p => [p[0] / K, p[1] / K]) }))
  const roadGrid = lineGrid()
  for (const q of roads) roadGrid.add(q.pts, q.half, q)
  const ringAt = (x, z, m) => rings.some(n => Math.hypot(n[0] - x, n[1] - z) < 12 + m)

  // ---------- the town's streets ----------
  const streetWays = lines.filter(w => ['residential', 'living_street', 'pedestrian', 'unclassified'].includes(w.cls) && !(w.flags & (2 | 4 | 128)))
  const streets = townStreets(streetWays, roads, { inTown, water, blocked, inBoard })
  const lanes = [], laneGrid = lineGrid()
  const lay = (kind, pts) => { lanes.push({ kind, w: KINDS[kind].w, pts }); laneGrid.add(pts, KINDS[kind].w / 2, kind) }
  for (const pts of streets) {
    const mid = pointAt(pts, lenOf(pts) / 2)
    lay(old && Math.hypot(mid[0] - old.x, mid[1] - old.z) < old.r ? KIND.kullersten : KIND.gata, pts)
  }

  // ---------- room for a house ----------
  const taken = houseCells()
  const NO_BUILD = new Set(['water', 'sea', 'shore', 'beach', 'pier', 'cemetery', 'park', 'golf', 'pitch', 'quarry'])
  const room = (h, { gap = 1, road = .7, lane = .4, not = null } = {}) => {
    const rad = Math.hypot(h.w, h.d) / 2
    if (blocked(h.x, h.z, rad) || ringAt(h.x, h.z, rad) || taken.hits(h, gap)) return false
    for (const [x, z] of samples(h)) {
      if (!inBoard(x, z) || water(x, z) || NO_BUILD.has(ground(x, z)) || not?.has(ground(x, z)) || roadGrid.near(x, z, road) || laneGrid.near(x, z, lane)) return false
    }
    return true
  }
  const keep = (h, town) => taken.add({ ...h, x: +h.x.toFixed(2), z: +h.z.toFixed(2), a: +h.a.toFixed(3), town })
  // facing (and along) a line at q from (x, z)
  const facing = (x, z, q) => Math.atan2(q[0] - x, q[1] - z)

  // ---------- the town: the big buildings first, where they are ----------
  const bigs = real.filter(b => (BIG.has(b.kind) || SHOPS.has(ground(b.x, b.z))) && b.area > 600 && inTown(b.x, b.z)).sort((p, q) => q.area - p.area)
  for (const b of bigs) {
    const w = Math.min(22, Math.max(12, Math.sqrt(b.area) / K * 2.6))
    const h = { kind: 'block', w, d: w * r.range(.55, .75), h: r.range(4.5, 6.5), wall: r.pick([0xd9d2c4, 0xcfd6da, 0xbfc7c9, 0xe0d8c8, 0xa9b4bb]), x: b.x, z: b.z, a: b.a }
    const near = laneGrid.near(b.x, b.z, 26) ?? roadGrid.near(b.x, b.z, 26)
    if (near) h.a = facing(b.x, b.z, near.q)
    if (near && Math.abs(near.dir[0] * Math.sin(h.a) + near.dir[1] * Math.cos(h.a)) > .3) h.a = Math.atan2(near.dir[1], -near.dir[0])
    if (room(h, { gap: 1.5 })) keep(h, true)
  }

  // ---------- the town: rows of houses along the streets ----------
  const front = [
    ...roads.filter(q => q.type !== 'motorvag' && q.type !== 'ramp').map(q => ({ pts: q.pts, half: q.half })),
    ...lanes.map(l => ({ pts: l.pts, half: KINDS[l.kind].w / 2 })),
  ]
  // a house drawn for a zone on a street: the one-family homes the size of the street's own designs
  const drawn = (zone, plan) => {
    if (zone !== 'single') return homeOf(TOWN_MIX[zone], zone === 'centre' || zone === 'flats' ? 3 + Math.floor(r() * 3) : 0, r)
    const u = r(), { main, second, several } = plan.leads
    return sized(u < .8 ? main : u < .92 ? second : several, r, .04)
  }
  // Rows and flats away from the centre: three to five of the same, their gables to the street, with a yard and a
  // paved way in between each two, or in a line along it where the block is too shallow. Returns where along the street they end, or 0 where they don't fit
  const cluster = (pts, half, side, s, zone, plan) => {
    const one = styled(zone === 'rows' ? 'radhus' : r.pick(['lamell', 'lamell', 'walkup', 'terrass']), r, .06)
    return group(pts, half, side, s, zone, plan, one, plan.gable || side) || group(pts, half, side, s, zone, plan, one, 0)
  }
  const group = (pts, half, side, s, zone, plan, one, turn) => {
    const L = lenOf(pts), along = turn ? one.d : one.w, deep = turn ? one.w : one.d
    const yard = turn ? zone === 'rows' ? 4.6 : 6 : 3, step = along + yard
    for (let n = Math.min(5, Math.floor((L - s + yard) / step)); n >= 3; n--) {
      const set = []
      for (let i = 0; i < n; i++) {
        const at = s + along / 2 + i * step, q = pointAt(pts, at), t = dirAt(pts, at, along / 2), nx = -t[1] * side, nz = t[0] * side
        const off = half + plan.setback + deep / 2
        const h = { ...one, x: q[0] + nx * off, z: q[1] + nz * off, a: Math.atan2(-nx, -nz) + turn * Math.PI / 2 }
        if (!inTown(h.x, h.z) || !room(h, { gap: 1.2, road: .7, lane: .45, not: NOT_HOMES[zone] }) || set.some(o => overlaps(o.h, h, 2))) break
        set.push({ h, at, t })
      }
      if (set.length < 3) return 0
      if (set.length < n) { n = set.length + 1; continue }
      const ways = !turn ? [] : set.slice(1).map(({ at }) => {
        const mid = at - step / 2, q = pointAt(pts, mid), t = dirAt(pts, mid), nx = -t[1] * side, nz = t[0] * side
        return [half - .4, half + plan.setback + one.w * .8].map(v => [q[0] + nx * v, q[1] + nz * v])
      })
      for (const { h } of set) keep(h, true)
      for (const w of ways) if (resample(w, 1).slice(1).every(([x, z]) => !water(x, z) && !blocked(x, z, .8) && !taken.covers(x, z, .9))) lay(KIND.uppfart, w)
      return set.at(-1).at + along / 2
    }
    return 0
  }
  const sides = front.flatMap(({ pts, half }) => {
    const L = lenOf(pts), parts = Math.max(1, Math.round(L / STREET))
    return [1, -1].map(side => {
      const plans = Array.from({ length: parts }, (_, i) => { const [x, z] = pointAt(pts, L * (i + .5) / parts); return streetPlan(x, z, side) })
      // what is to stand at arc length s: { mix, zone, plan }, or null where no homes really stand (a park, a works, woods)
      const here = s => {
        const p = pointAt(pts, s), d0 = dirAt(pts, s), bx = p[0] - d0[1] * side * (half + 5), bz = p[1] + d0[0] * side * (half + 5)
        const mix = inTown(p[0], p[1]) && around(homes, bx, bz)
        return mix && mix.n >= 2 ? { mix, zone: zoneAt(bx, bz, mix, old), plan: plans[Math.min(parts - 1, Math.floor(s / L * parts))] } : null
      }
      return { pts, half, side, L, here }
    })
  })
  // (the groups first, while there is room for them)
  for (const { pts, half, side, L, here } of sides) for (let s = 1; s < L - 12;) {
    const at = here(s), zone = !at || at.zone === 'centre' || at.zone === 'old' ? null : at.mix.flats > GROUPED.flats ? 'flats' : at.mix.rows > GROUPED.rows ? 'rows' : null
    const end = zone && cluster(pts, half, side, s, zone, at.plan)
    s = end ? end + 12 : s + 4
  }
  for (const { pts, half, side, L, here } of sides) {
    let s = 1, next = null
    while (s < L - 1) {
      const place = here(s)
      if (!place) { s += 3; continue }
      const { zone, plan } = place, gap = LOT[zone][1], own = zone !== 'centre' && zone !== 'old'
      // (the house stays drawn until it fits, so a tight spot doesn't pick the smallest of many)
      next ??= { zone, house: drawn(zone, plan), miss: 0 }
      const h = { ...next.house }, gable = own && h.w < 9 ? plan.gable : 0, along = gable ? h.d : h.w, deep = gable ? h.w : h.d
      const at = s + along / 2
      if (at + along / 2 > L + 1) { s += 1; if (++next.miss > 6) next = null; continue }
      const q = pointAt(pts, at), t = dirAt(pts, at, along / 2), nx = -t[1] * side, nz = t[0] * side
      const off = half + (own ? plan.setback : LOT[zone][0]) + deep / 2
      h.x = q[0] + nx * off; h.z = q[1] + nz * off
      h.a = Math.atan2(-nx, -nz) + gable * Math.PI / 2
      if (inTown(h.x, h.z) && room(h, { gap: Math.min(gap, 1.2), road: .7, lane: .45, not: NOT_HOMES[zone] })) { keep(h, true); s += along + gap; next = null }
      else { s += 1.2; if (++next.miss > 5) next = null }
    }
  }

  // ---------- the country ----------
  const country = []
  for (const b of real) {
    if (b.area < MIN_AREA || inTown(b.x, b.z)) continue
    country.push({ b, key: Math.log(b.area) + r() * 2.2 })
  }
  country.sort((p, q) => q.key - p.key)
  const chosen = [], near = houseCells(), farms = []
  const byField = (x, z) => [[0, 0], [12, 0], [-12, 0], [0, 12], [0, -12]].some(([u, v]) => ground(x + u, z + v).startsWith('farm'))
  for (const { b } of country) {
    // (every other home is left out, so the country is as open as it looks in real life)
    const home = !BIG.has(b.kind) && !FARM.has(b.kind)
    const village = around(homes, b.x, b.z, VILLAGE_R).n >= VILLAGE
    if (home && b.kind !== 'apartments' && r() < (village ? VILLAGE_LEFT_OUT : COUNTRY_LEFT_OUT)) continue
    const A = b.area, levels = b.levels
    let h, farm = false
    if (BIG.has(b.kind) || (A > 1400 && b.kind !== 'apartments')) {
      const w = Math.min(28, Math.max(12, Math.sqrt(A) / K * 2.6))
      h = { kind: 'block', w, d: w * r.range(.55, .75), h: r.range(4.5, 6.5), wall: r.pick([0xd9d2c4, 0xcfd6da, 0xbfc7c9, 0xe0d8c8, 0xa9b4bb]) }
    } else if (FARM.has(b.kind)) h = A > 120 ? { kind: 'barn', w: r.range(9.5, 11.5), d: r.range(5.8, 6.6), h: r.range(3.8, 4.6), wall: 0xffffff, roof: r.pick([0x3f4446, 0x5d6468, 0x7c7f80]), rh: 3.8 } : styled('stuga', r)
    else {
      // (the designs of the place, the same ones round about: districts.js)
      const place = districtAt(b.x, b.z), { era } = place.era === 'country' ? landscapeAt(b.x, b.z, ground) : place
      const size = b.kind === 'apartments' || levels >= 3 ? 'flats' : b.kind === 'terrace' ? 'rows' : A > 210 ? 'wide' : A < 95 ? 'small' : 'country'
      const { main, second } = leadsOf(era, draws(Math.floor(b.x / 90), Math.floor(b.z / 90), size.length), size)
      farm = home && size !== 'flats' && size !== 'rows' && byField(b.x, b.z) && r() < FARM_SHARE && farms.every(f => Math.hypot(f.x - b.x, f.z - b.z) > FARM_GAP)
      h = farm ? styled('allmoge', r, .06) : sized(r() < .8 ? main : second, r, .05)
    }
    // (spread out: a clear gap between the footprints' circles)
    const rad = Math.hypot(h.w, h.d) / 2
    const c = { ...h, x: b.x, z: b.z, a: b.a }
    if (near.hits({ x: b.x, z: b.z, a: 0, w: rad * 2, d: rad * 2 }, village ? VILLAGE_GAP : COUNTRY_GAP) || blocked(b.x, b.z, rad) || water(b.x, b.z)) continue
    near.add({ x: b.x, z: b.z, a: 0, w: rad * 2, d: rad * 2 })
    if (farm) farms.push(c)
    chosen.push(c)
  }

  // the real small roads as a graph, and the shortest way along them from the game's roads and the town's streets
  const net = wayGraph(lines, water)
  const joinsRoad = (x, z, reach) => {
    const q = roadGrid.near(x, z, reach, s => s.tag.type !== 'motorvag' && s.tag.type !== 'ramp')
    const l = laneGrid.near(x, z, reach)
    return l && (!q || l.e < q.e) ? l : q
  }
  const sinks = []
  for (const v of net.verts) {
    const j = joinsRoad(v.x, v.z, 1.5)
    if (j) sinks.push([v, j])
  }
  net.spread(sinks, (a, b) => !blocked((a.x + b.x) / 2, (a.z + b.z) / 2, 1) && !taken.covers((a.x + b.x) / 2, (a.z + b.z) / 2, 1.2))

  // each house's way: along the small roads where the road is far, else straight to it
  const vertGrid = new Map()
  for (const v of net.verts) if (v.cost < Infinity) { const k = Math.floor(v.x / 16) * 100003 + Math.floor(v.z / 16); if (!vertGrid.has(k)) vertGrid.set(k, []); vertGrid.get(k).push(v) }
  const nearVert = (x, z, reach = 30) => {
    let best = null, bd = reach
    for (let i = Math.floor((x - reach) / 16); i <= Math.floor((x + reach) / 16); i++) for (let j = Math.floor((z - reach) / 16); j <= Math.floor((z + reach) / 16); j++) for (const v of vertGrid.get(i * 100003 + j) ?? []) {
      const d = Math.hypot(v.x - x, v.z - z)
      if (d < bd) { bd = d; best = v }
    }
    return best && { v: best, d: bd }
  }
  const reached = []
  for (const h of chosen) {
    const straight = joinsRoad(h.x, h.z, 45), at = nearVert(h.x, h.z)
    if (at && !(straight && (straight.e < 12 || straight.e < at.d + 4))) reached.push({ h, from: at.v })
    else if (straight) reached.push({ h, from: null })
    // (else no road goes near: an island, or deep in the woods)
  }

  // the small roads those ways take, joined into lines
  const trunkGrid = lineGrid()
  const trunks = net.lines(reached.map(w => w.from))
  for (const t of trunks) trunkGrid.add(t.pts, KINDS[t.kind].w / 2, t.kind)

  // each house beside its road, facing it
  const placed = []
  for (const w of reached) {
    const { h } = w
    const q = [trunkGrid.near(h.x, h.z, 40), joinsRoad(h.x, h.z, 45)].filter(Boolean).sort((a, b) => a.e - b.e)[0]
    if (!q) continue
    let ux = h.x - q.q[0], uz = h.z - q.q[1]
    if (Math.hypot(ux, uz) < .5) { ux = -q.dir[1]; uz = q.dir[0] }
    ;[ux, uz] = unit(ux, uz)
    const want = q.half + 2.6 + h.d / 2
    // (a farmhouse back from the road, for the yard)
    const back = farms.includes(h) ? [[1, q.half + 17 + h.d / 2], [-1, q.half + 17 + h.d / 2]] : []
    for (const [sign, off] of [...back, [1, Math.max(want, Math.min(q.d, q.half + 14))], [1, want], [1, want + 4], [-1, want], [-1, want + 4]]) {
      const x = q.q[0] + ux * off * sign, z = q.q[1] + uz * off * sign
      const c = { ...h, x, z, a: facing(x, z, q.q) }
      if (inTown(x, z) || !room(c, { gap: 2.5, road: 1.6, lane: .5 }) || samples(c).some(([u, v]) => trunkGrid.near(u, v, .6))) continue
      // the driveway, from the door to the road
      const door = toWorld(c, 0, c.d / 2 + .3)
      const to = [trunkGrid.near(door[0], door[1], 40), joinsRoad(door[0], door[1], 45)].filter(Boolean).sort((a, b) => a.e - b.e)[0]
      if (!to) continue
      // (onto the road's edge, a little in under it)
      const end = to.d > .2 ? [to.q[0] + (door[0] - to.q[0]) / to.d * Math.max(0, to.half - .4), to.q[1] + (door[1] - to.q[1]) / to.d * Math.max(0, to.half - .4)] : to.q
      const drive = resample([door, end], 1.5)
      if (drive.some(([u, v]) => water(u, v) || blocked(u, v, .8) || taken.covers(u, v, .7) || overlaps(c, { x: u, z: v, a: 0, w: .1, d: .1 }))) continue
      keep(c, false)
      placed.push({ ...w, door, end, to, at: c })
      break
    }
  }

  // the farmsteads: a barn along one side of the yard and a cottage on the other, else beside the farmhouse, each with
  // its own way to the farm's
  const driveGrid = lineGrid(), yards = []
  for (const w of placed) driveGrid.add([w.door, w.end], .75)
  for (const w of placed) {
    if (!farms.includes(w.h)) continue
    const { at } = w, side = r() < .5 ? 1 : -1, drive = [w.door, w.end], len = dist(w.door, w.end)
    const barn = { kind: 'barn', w: r.range(8.5, 10), d: r.range(5.6, 6.2), h: r.range(3.6, 4.2), wall: 0xffffff, roof: r.pick([0x3f4446, 0x5d6468, 0x7c7f80]), rh: 3.6 }
    const cottage = styled('stuga', r, .06)
    const put = (o, sd) => {
      for (const [u, v, turn] of [[4.2 + o.d / 2, at.d / 2 + 1.6 + o.w / 2, 1], [6 + o.d / 2, at.d / 2 + 3 + o.w / 2, 1], [at.w / 2 + 2.2 + o.w / 2, .5, 0], [at.w / 2 + 2.2 + o.w / 2, -2.5, 0]]) {
        const [x, z] = toWorld(at, u * sd, v), c = { ...o, x, z, a: at.a - turn * sd * Math.PI / 2 }
        if (inTown(x, z) || !room(c, { gap: 1.4, road: 1.2, lane: .5 }) || samples(c).some(([p, q]) => trunkGrid.near(p, q, .6) || driveGrid.near(p, q, .5))) continue
        // (its way: across the yard to the drive, or to the road)
        const door = toWorld(c, 0, c.d / 2 + .3)
        let end = null, bd = Infinity
        for (let k = 1; k <= 12; k++) { const p = pointAt(drive, len * k / 12), d = dist(p, door); if (d < bd) { bd = d; end = p } }
        const way = resample([door, end], 1)
        if (bd > 22 || way.some(([p, q]) => water(p, q) || blocked(p, q, .8) || taken.covers(p, q, .6) || overlaps(c, { x: p, z: q, a: 0, w: .1, d: .1 }))) continue
        keep(c, false)
        yards.push([door, end])
        driveGrid.add([door, end], .75)
        return true
      }
      return false
    }
    if (len >= 3 && put(barn, side)) put(cottage, -side)
  }

  // only the small roads still used, and the driveways
  for (const t of net.lines(placed.map(w => w.from))) lay(t.kind, t.pts)
  for (const w of placed) {
    if (dist(w.door, w.end) < .6) continue
    const dirt = w.to.tag === KIND.grus || (w.to.tag?.type === 'grus') || r() < .55
    lay(dirt ? KIND.infart : KIND.uppfart, [w.door, w.end])
  }
  for (const y of yards) if (dist(...y) >= .6) lay(KIND.infart, y)
  return { houses: taken.all, lanes, inTown }
}

// The real small roads (lines, in units) as a graph. spread(sinks, ok) walks out from the vertices that meet the game's
// roads (each with where it joins); lines(froms) are the ways from those vertices down to the roads, as lines
function wayGraph(lines, water) {
  const byKey = new Map(), verts = [], key = p => Math.round(p[0] * 4) + ',' + Math.round(p[1] * 4)
  const vert = p => {
    const k = key(p)
    let v = byKey.get(k)
    if (!v) { v = { id: verts.length, x: p[0], z: p[1], out: [], cost: Infinity, next: null, kind: null, join: null }; byKey.set(k, v); verts.push(v) }
    return v
  }
  for (const w of lines) {
    if (w.cls === 'motorway' || w.flags & (4 | 128)) continue
    const dirt = w.cls === 'track' || w.flags & 16 || (w.cls === 'service' && !w.name)
    // (tracks cost a little more, so a paved road is taken where it is about as short)
    const rate = dirt ? 1.15 : 1
    const P = lenOf(w.pts) > 0 ? resample(w.pts, 5) : []
    for (let i = 1; i < P.length; i++) {
      const a = vert(P[i - 1]), b = vert(P[i])
      if (a === b || water((a.x + b.x) / 2, (a.z + b.z) / 2) || water(b.x, b.z) || water(a.x, a.z)) continue
      const len = Math.hypot(b.x - a.x, b.z - a.z) * rate, kind = dirt ? KIND.grus : KIND.asfalt
      a.out.push({ to: b, len, kind }); b.out.push({ to: a, len, kind })
    }
  }
  return {
    verts,
    spread(sinks, ok) {
      const heap = []
      const push = (c, v) => {
        let i = heap.length
        heap.push([c, v])
        while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= c) break; heap[i] = heap[p]; heap[p] = [c, v]; i = p }
      }
      const pop = () => {
        const top = heap[0], last = heap.pop()
        if (heap.length) {
          let i = 0
          for (;;) {
            let m = 2 * i + 1
            if (m >= heap.length) break
            if (m + 1 < heap.length && heap[m + 1][0] < heap[m][0]) m++
            if (heap[m][0] >= last[0]) break
            heap[i] = heap[m]; i = m
          }
          heap[i] = last
        }
        return top
      }
      for (const [v, j] of sinks) { v.cost = Math.max(0, j.e); v.join = j; push(v.cost, v) }
      while (heap.length) {
        const [c, v] = pop()
        if (c > v.cost) continue
        for (const { to, len, kind } of v.out) {
          if (c + len >= to.cost || !ok(v, to)) continue
          to.cost = c + len; to.next = v; to.kind = kind; to.join = null
          push(to.cost, to)
        }
      }
    },
    lines(froms) {
      // every step of the ways taken, once
      const used = new Set()
      for (let v of froms) while (v && !used.has(v)) { used.add(v); v = v.next }
      // the ways coming into each vertex: their number and kind
      const into = new Map()
      for (const v of used) if (v.next) { const n = into.get(v.next); into.set(v.next, { n: (n?.n ?? 0) + 1, kind: v.kind }) }
      // a line starts where a way does, at a fork and where the surface changes, and runs to the next such place
      const starts = v => { const i = into.get(v); return !i || i.n > 1 || i.kind !== v.kind }
      const out = []
      for (const head of [...used].filter(v => v.next && starts(v)).sort((a, b) => a.id - b.id)) {
        let v = head
        const pts = [[v.x, v.z]]
        do { v = v.next; pts.push([v.x, v.z]) } while (v.next && !starts(v))
        // (at the road: in under its edge)
        if (!v.next && v.join) {
          const j = v.join, d = Math.hypot(v.x - j.q[0], v.z - j.q[1]), under = Math.max(0, j.half - .4)
          if (d > under) pts.push([j.q[0] + (v.x - j.q[0]) / d * under, j.q[1] + (v.z - j.q[1]) / d * under])
        }
        out.push({ kind: head.kind, pts: soften(pts) })
      }
      return out
    },
  }
}
