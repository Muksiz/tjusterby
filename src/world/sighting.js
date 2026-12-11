// A rare sighting at night (the man on a stool in the Hindhår forest, world/watcher.js): no DOM or three.js.
import { HINDHAR_FOREST } from '../data.js'
import { inPoly } from './geo.js'

// Each nightfall (night rising past NIGHT_ON) rolls once: with `chance` he is there that night, at one of `spots`
// spots, until the night lifts (night falling below NIGHT_OFF); otherwise not until the next nightfall.
export const SIGHTING_CHANCE = 1 / 50
export const NIGHT_ON = .6, NIGHT_OFF = .4

// spots: how many places he may sit; rnd: a random source (0..1)
export function sighting({ spots = 1, chance = SIGHTING_CHANCE, rnd = Math.random } = {}) {
  let dark = false, at = -1
  return {
    // night: 0 (day) .. 1 (night); returns the spot he sits at tonight, or -1
    update(night) {
      if (!dark && night >= NIGHT_ON) {
        dark = true
        at = spots > 0 && rnd() < chance ? Math.floor(rnd() * spots) : -1
      } else if (dark && night < NIGHT_OFF) { dark = false; at = -1 }
      return at
    },
    get at() { return at },
  }
}

// Where he may sit: gaps in the forest round Hindhår, off the airport plot, each facing the nearest road.
// L: the land; trees: buildAirForest's (order 9: off the plot, never felled); rnd: e.g. geo.js rng(seed); polys: the
// forest's outline (the board's own; the simplified map gives it moved to its own units)
// within NEAR of a road, but no closer than OFF: in the trees, with the road in sight (roadD stops at 40)
export const GAP = 4, WOODS = 9, OFF = 8, NEAR = 30
export function watcherSpots(L, trees, rnd, n = 12, polys = HINDHAR_FOREST) {
  const keep = trees.filter(t => t.order >= 9), spots = []
  const xs = polys.flat().map(p => p[0]), zs = polys.flat().map(p => p[1])
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs)
  for (let k = 0; k < 40000 && spots.length < n; k++) {
    const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0)
    if (!polys.some(P => inPoly(x, z, P)) || L.isWater(x, z) || L.roadD(x, z) < OFF || L.roadD(x, z) > NEAR || L.railD(x, z) < 10) continue
    // out in the woods: not in a field, a village, or on a site's yard (Hax Bil & Plåt sits in this forest)
    if (L.inField(x, z) || L.builtUp(x, z) || L.nearSite(x, z) || L.keepOut(x, z, 8)) continue
    // a gap in the woods: no trunk within GAP, but at least three standing trees within WOODS
    let near = 0, clear = true
    for (const t of keep) { const d = Math.hypot(t.x - x, t.z - z); if (d < GAP) { clear = false; break } if (d < WOODS) near++ }
    if (!clear || near < 3) continue
    // facing the nearest road: the way roadD falls fastest (a: the turn about y that brings +z round to it)
    const gx = L.roadD(x + 1, z) - L.roadD(x - 1, z), gz = L.roadD(x, z + 1) - L.roadD(x, z - 1)
    spots.push({ x, z, y: L.height(x, z), a: Math.atan2(-gx, -gz) })
  }
  return spots
}
