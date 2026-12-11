// Lovisa's places on the simplified map (issue #148): the landmarks and the game's spots on Lovisa's old board
// (src/data-lovisa.js SITES) moved to the new map and fitted to its ground and roads, as gamesites.js does for the main
// map's. No IO.
//
// Lovisa's old board is a plain projection of the real map like the main one (src/simple/frame.js OLD_LOVISA), so an
// old point goes onto the new frame exactly. What OpenStreetMap knows by name (the church, the power station,
// Svartholm, Pernå's church) goes to its real spot, if that is near the old board's; the rest go to the nearest ground that suits them near where the old
// board's maker put them (gamesites.js fitSite).
import { SITES } from '../../src/data-lovisa.js'
import { oldToLatLon, OLD_LOVISA } from '../../src/simple/frame.js'
import { fitSite } from './gamesites.js'

// How each is fitted (gamesites.js SPEC): r, the room it needs (units, the models at their old size); road: 'reach'
// (a road within reach of its edge), 'none'; shore: by the water's edge; real: its name in OpenStreetMap; island: on
// land anywhere round its real spot (an islet: no road, and maybe less room than r); keep: where the old board has it,
// not fitted (the square: a point in the town the crowd gathers round; the station: on Östbanan's line, which the game
// lays from the old board's); clear: how far off a road, as a share of r (.6 unless given: the heaps all clear of one)
export const LOVISA_SPEC = {
  station: { r: 0, keep: true }, square: { r: 0, keep: true },
  church: { r: 9, real: 'Lovisa kyrka', road: 'none' }, townhall: { r: 8 },
  harbour: { r: 12, shore: true }, dump: { r: 16, clear: 1 },
  plant: { r: 14, real: 'Lovisa kärnkraftverk', road: 'none' }, dc: { r: 14 },
  fort: { r: 4, real: 'Svartholm', island: true }, pernaChurch: { r: 7, real: 'Pernå kyrka', road: 'none' },
}

// The places: toNew(lat, lon) the new frame; named(name): a real place's [x, z] or null; land(x, z, r): dry ground for
// r round; shoreAt(x, z, r): the water within r + 3; road(x, z): the nearest road's edge. The big ones first, each
// clear of those before it. -> { places: { key: [x, z] }, lost: [keys left at their moved point] }
// (how far from where the old board has it a real spot may be, units)
export const NEAR = 60
export function placeLovisa({ toNew, named = () => null, land, shoreAt = () => true, road }) {
  const taken = [], places = {}, lost = []
  const clear = (x, z, r) => taken.every(t => Math.hypot(t[0] - x, t[1] - z) > t[2] + r)
  const keys = Object.keys(LOVISA_SPEC).sort((a, b) => LOVISA_SPEC[b].r - LOVISA_SPEC[a].r)
  for (const key of keys) {
    const sp = LOVISA_SPEC[key], moved = toNew(...oldToLatLon(...SITES[key], OLD_LOVISA))
    // (a name OpenStreetMap has for something else far off, a bus stop called after the church: not it)
    const real = sp.real && named(sp.real), near = real && Math.hypot(real[0] - moved[0], real[1] - moved[1]) < NEAR ? real : null
    let at = near ?? moved
    if (sp.island) at = fitSite(...at, 1, { ok: (x, z) => land(x, z, 1), mode: 'none', far: 40, step: 1 }) ?? (lost.push(key), at)
    else if (!sp.keep && !near) {
      const ok = (x, z, r) => land(x, z, r) && road(x, z) > r * (sp.clear ?? .6) && clear(x, z, r) && (!sp.shore || shoreAt(x, z, r))
      at = fitSite(...moved, sp.r, { ok, road, mode: sp.road ?? 'reach' }) ?? (lost.push(key), moved)
    }
    if (sp.r > 0) taken.push([at[0], at[1], sp.r])
    places[key] = [+at[0].toFixed(2), +at[1].toFixed(2)]
  }
  return { places, lost }
}
