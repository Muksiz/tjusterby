// The man in the forest round Hindhår on the map (world/watcher.js, sighting.js): the forest's outline
// moved over from the old board, and its trees as this map plants them (forest.js plantChunk), for him to sit in a gap
// between. No DOM, no three.js.
import { HINDHAR_FOREST } from './data.js'
import { inPoly } from './geo.js'
import { CHUNK } from './lod.js'
import { fromOld } from './scale.js'
import { finish } from './slices.js'

// the forest's outline on this map
export const hindharForest = S => HINDHAR_FOREST.map(P => P.map(([x, z]) => fromOld(S, x, z)))

// every tree plant(ci, cj) puts inside the outline (as sighting.js asks for them: order 9, standing)
export function treesIn(...of) { return finish(treesInSteps(...of)) }
// (the same a piece at a time: slices.js)
export function* treesInSteps(polys, plant) {
  const xs = polys.flat().map(p => p[0]), zs = polys.flat().map(p => p[1]), out = []
  for (let ci = Math.floor(Math.min(...xs) / CHUNK); ci <= Math.floor(Math.max(...xs) / CHUNK); ci++)
    for (let cj = Math.floor(Math.min(...zs) / CHUNK); cj <= Math.floor(Math.max(...zs) / CHUNK); cj++) {
      for (const t of plant(ci, cj)) if (polys.some(P => inPoly(t.x, t.z, P))) out.push({ ...t, order: 9 })
      yield
    }
  return out
}
