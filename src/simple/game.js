// The game's places on the simplified map (issue #139), for the old board's world modules to build on: no DOM, no
// three.js. The import fits every place to the new map (scripts/simplemap/gamesites.js, places.json `game`);
// useGamePlaces lays them over the old board's own tables (land.js SITES, DC_SPOTS, TJ; data.js AIR, KREPPELBY), which
// sites.js and the rest read, and points OLD_AT at this map, for the spots those modules give as numbers.
import { SITES, DC_SPOTS, TJ, OLD_AT } from '../world/land.js'
import { AIR, KREPPELBY } from '../data.js'
import { rng } from '../world/geo.js'
import { fromOld } from './frame.js'

// S: the board (frame.js SIMPLE.main); game: places.json's `game` ({ key: [x, z] or a list of them })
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
export function fieldsOf(rect, { farm, ok, max = 600, seed = 11 }) {
  const r = rng(seed), fields = []
  const overlaps = (x, z, rad) => fields.some(f => Math.hypot(f.x - x, f.z - z) < (rad + Math.hypot(f.w, f.d) / 2) * .62)
  for (let i = 0; i < max * 150 && fields.length < max; i++) {
    const x = r.range(rect.x0, rect.x1), z = r.range(rect.z0, rect.z1), w = r.range(20, 50), d = r.range(15, 32), a = r.range(-.5, .5)
    if (!farm(x, z) || overlaps(x, z, Math.hypot(w, d) / 2)) continue
    const c = Math.cos(a), s = Math.sin(a)
    const corners = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [0, 0], [0, -d / 2], [0, d / 2], [-w / 2, 0], [w / 2, 0]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c])
    // (mostly on the farmland, and never on anything else)
    if (!corners.every(p => ok(...p)) || corners.filter(p => farm(...p)).length < 6) continue
    fields.push({ x, z, w, d, a, crop: r.pick(['hay', 'hay', 'wheat', 'barley', 'rape', 'stubble', 'oats']), rows: r() < .7 })
  }
  return fields
}

// The ground every game place takes on this map, for the houses and the trees to keep off: [{ x, z, r }]. A place the
// import fitted a room round (places.json `rooms`) takes that room; the parts that stand apart from it (the bar's terrace
// and screen, Radio Gupi's hut) and each spot of a list (Tolkis's two pitches) take their own, PART_R. The landmarks
// already on the map (the cathedral, Kungsporten) and the points with no room (the airport's middle, Tjusterby's) are
// left out. game, rooms: places.json's
export const PART_R = { barFace: 5, barScreen: 8, gupiHut: 7, football: 24 }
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
