// The game's own places on the map (issue #139): every spot the old board's world uses (src/world/land.js
// SITES, DC_SPOTS, TJ; src/world/data.js AIR, KREPPELBY) moved to the new map and fitted to its ground and roads. No IO.
//
// The old board is a plain projection of the real map (44 units a km round LAT0, LON0,
// shifted by OX, OZ), so an old point turns back into latitude and longitude exactly (oldToLatLon) and onto the new
// frame from there. What OpenStreetMap knows by name (the station, the swimming hall, the petrol station, Biltema) goes
// to its real spot instead; the rest are where the old board's maker put them, moved to the nearest ground that suits
// them (fitSite): on land, clear of the roads, the water and each other, and within reach of a road to drive in by.
import { SITES, DC_SPOTS, TJ } from '../../src/world/land.js'
import { AIR, KREPPELBY } from '../../src/world/data.js'
import { oldToLatLon } from '../../src/world/scale.js'


// How each place is fitted. r: the room it needs round it (units: the models keep their old size, so an old site's
// footprint is as big in units on the new map); road: 'reach' (a road within REACH of its edge, to drive in by),
// 'by' (beside a road, a bus stop or a sign), 'none' (anywhere); shore: by the water's edge; water: on the water (a dam
// across the river); real: its name in OpenStreetMap, to stand where it really is; with: the other SITES keys that move
// with it, as a group (a bar and its screen); by: [a fixed place, dx, dz], to be fitted from that point off it instead.
const SPEC = {
  station: { r: 26 }, depot: { r: 34 }, schakt: { r: 32 }, strom: { r: 16, shore: true }, rink: { r: 14 }, party: { r: 8 },
  swim: { r: 16, real: 'Borgå simhall' }, busA: { r: 3, road: 'by' }, busB: { r: 3, road: 'by' }, townhall: { r: 10 },
  cathedral: { r: 16, fixed: true }, manor: { r: 12 }, borgaSt: { r: 24, real: 'Borgå järnvägsstation' }, refSign: { r: 5, road: 'by' },
  bar: { r: 12, with: ['barFace', 'barScreen'] }, kungsporten: { r: 34, fixed: true },
  snigel: { r: 24, real: 'St1 Porvoo Kuninkaanportti' }, haxGarage: { r: 12 },
  // (not at the real Biltema: Kungsporten's stores stand there on this map, and Biltema is a store of its own beside them,
  // by: fitted from a point off a fixed place, here west of the stores between them and the brook, north of the E18;
  // world/lots.js then fits it to its own road in)
  biltema: { r: 26, by: ['kungsporten', -66, 26] },
  benkku: { r: 6 }, busSt: { r: 22 }, tele: { r: 8, road: 'none', with: ['gupiHut'] }, laxfest: { r: 10, shore: true },
  damm: { r: 0, road: 'none', water: true }, krepSt: { r: 26 }, football: { r: 22, list: true, fixed: true, with: ['footballMid'] },
}
export const REACH = 14
// (points that only move with another place)
const WITH = new Set(Object.values(SPEC).flatMap(s => s.with ?? []))

// The places to fit, from the old world's own tables (so a place added there comes along): [{ key, x, z (old board),
// ...SPEC }], the big ones first while there is room. Keys: the SITES keys, 'tj', 'dc0'…, 'air', 'kreppelby'.
export function gamePlaces() {
  const out = []
  for (const [key, v] of Object.entries(SITES)) {
    if (!Array.isArray(v) || WITH.has(key)) continue
    const sp = SPEC[key] ?? { r: 10 }
    // (a list of spots, Tolkis's two pitches: fitted by their middle)
    const [x, z] = sp.list ? SITES[key + 'Mid'] ?? v[0] : v
    out.push({ key, x, z, ...sp })
  }
  out.push({ key: 'tj', x: TJ[0], z: TJ[1], r: 0, road: 'none' })
  // The outer substation corner reaches hypot(23.5, 11.5) from the centre.
  DC_SPOTS.forEach(([x, z], i) => out.push({ key: 'dc' + i, x, z, r: 22, roadClearance: 27 }))
  // (places.json has the runway moved 60 north of where this puts it since then: along the plot's north edge, airport.js PLOT)
  out.push({ key: 'air', x: AIR.x, z: AIR.y, r: 0, road: 'none' })
  out.push({ key: 'kreppelby', x: KREPPELBY[0], z: KREPPELBY[1], r: 40 })
  return out.sort((a, b) => (b.r || 0) - (a.r || 0))
}

// A spot for a place of room r as near as can be to (x, z), searched in rings out to `far` units. ok(x, z, r): the
// ground there is free for it (on land, off roads, clear of the others); road(x, z): how far the nearest road's edge is.
// Null if none.
export function fitSite(x, z, r, { ok, road = () => 0, mode = 'reach', far = 160, step = 2 }) {
  const fits = (px, pz) => {
    if (!ok(px, pz, r)) return false
    const e = road(px, pz)
    if (mode === 'reach') return e <= r + REACH
    if (mode === 'by') return e <= r + 2.5
    return true
  }
  for (let d = 0; d <= far; d += step) {
    const n = d ? Math.ceil(d * 2 * Math.PI / step) : 1
    for (let k = 0; k < n; k++) {
      const a = k / n * 2 * Math.PI, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d
      if (fits(px, pz)) return [px, pz]
    }
  }
  return null
}

// Every place on the new map. toNew(lat, lon): the new frame; named(name): a real place's [x, z] from OpenStreetMap
// or null; fixed: the landmarks the import has already placed ({ cathedral: [x, z, a], kungsporten }); land(x, z, r):
// no water within r; shoreAt(x, z, r): water within r + 3 but not within r; onWater(x, z); road(x, z): the nearest
// road's edge distance (negative on it). -> { places: { key: [x, z] (and a list for a list) }, lost: [keys left at
// their moved point] }
export function placeGame({ toNew, named = () => null, fixed = {}, land, shoreAt = () => true, onWater = () => false, road }) {
  const taken = [], out = {}, lost = []
  const clear = (x, z, r) => taken.every(t => Math.hypot(t[0] - x, t[1] - z) > t[2] + r)
  for (const p of gamePlaces()) {
    const moved = p.by && fixed[p.by[0]] ? [fixed[p.by[0]][0] + p.by[1], fixed[p.by[0]][1] + p.by[2]] : toNew(...oldToLatLon(p.x, p.z))
    const ok = (x, z, r) => land(x, z, r) && road(x, z) > (p.roadClearance ?? r * .6) && clear(x, z, r) && (!p.shore || shoreAt(x, z, r))
    let at = moved
    const realAt = p.real ? named(p.real) : null
    if (p.fixed && fixed[p.key]) at = fixed[p.key].slice(0, 2)
    else if (realAt && !onWater(realAt[0], realAt[1])) at = realAt
    else if (realAt && p.r > 0) at = fitSite(...realAt, p.r, { ok, road, mode: p.road ?? 'reach' }) ?? (lost.push(p.key), realAt)
    else if (p.water) at = fitSite(...moved, 0, { ok: (x, z) => onWater(x, z), mode: 'none', far: 80, step: 1 }) ?? (lost.push(p.key), moved)
    else if (p.r > 0) at = fitSite(...moved, p.r, { ok, road, mode: p.road ?? 'reach' }) ?? (lost.push(p.key), moved)
    if (p.r > 0) taken.push([at[0], at[1], p.r])
    const r2 = v => +v.toFixed(2)
    // (a list's spots, and the points that go with a place, kept where they stand from it on the old board: they are
    // parts of one thing, drawn at the models' size, which this map keeps (frame.js OBJ); moved over the map's own scale
    // instead, about 2.8 times the old board's, the bar's screen would stand forty units off it and Tolkis's two
    // pitches far apart)
    const shift = ([x, z]) => [r2(at[0] + x - p.x), r2(at[1] + z - p.z)]
    out[p.key] = p.list ? SITES[p.key].map(shift) : [r2(at[0]), r2(at[1])]
    for (const w of p.with ?? []) out[w] = Array.isArray(SITES[w]?.[0]) ? SITES[w].map(shift) : shift(SITES[w])
  }
  return { places: out, lost }
}
