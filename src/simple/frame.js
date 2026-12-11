// The simplified map's frame (issue #136): the real map drawn small, so that the roads, houses, trees and cars on it look
// six times as big as they would at true scale. No DOM, no three.js: shared by the import (scripts/simplemap.js) and
// the game.
//
// The game's own models and road types are kept at the sizes they have on the old board (a lane about 2.6 units wide,
// a car about 3.5 units long: about 1.35 m of the real thing to a unit). The map under them is K metres to a unit,
// about six times that, so the land is compressed six-fold against what stands on it. Heights are drawn VZ times as
// high as that scale would make them, so the hills still read.
import { BOARDS, project as projectM, unproject as unprojectM } from '../map/frame.js'

export const K = 8 // metres of the real map to a unit
export const VZ = 2 // heights: metres * VZ / K units
export const OBJ = 1.35 // metres of a model to a unit (the old board's models, kept as they are)
export const RATIO = K / OBJ // how many times bigger than at true scale the models stand on the map (about 6)

// a board: the old board's area (the realistic-scale map's frame, src/map/frame.js), in units
const of = B => ({ id: B.id, B, x0: B.x0 / K, z0: B.z0 / K, x1: B.x1 / K, z1: B.z1 / K })
export const SIMPLE = { main: of(BOARDS.main), lovisa: of(BOARDS.lovisa) }

// latitude and longitude to a board's units, and back
export const project = (S, lat, lon) => { const [x, z] = projectM(S.B, lat, lon); return [x / K, z / K] }
export const unproject = (S, x, z) => unprojectM(S.B, x * K, z * K)
// a height in metres (above the sea) in units, and back
export const hUnits = m => m * VZ / K
export const hMetres = u => u * K / VZ

// The old board (src/world/, src/data.js) is a plain projection of the real map (scripts/osm-import.py `P`: 44 units a
// km round LAT0, LON0, shifted by OX, OZ into its frame), so a point on it turns back into latitude and longitude
// exactly, and onto this map from there (issue #139).
export const OLD = { LAT0: 60.432, LON0: 25.40, OX: 20, OZ: 70, K: 44, KLAT: 111.2, KLON: 111.32 * Math.cos(60.36 * Math.PI / 180) }
export const oldToLatLon = (x, z, M = OLD) => [M.LAT0 - (z + M.OZ) / (M.KLAT * M.K), M.LON0 + (x + M.OX) / (M.KLON * M.K)]
export const latLonToOld = (lat, lon, M = OLD) => [(lon - M.LON0) * M.KLON * M.K - M.OX, (M.LAT0 - lat) * M.KLAT * M.K - M.OZ]
// Lovisa's old board (src/data-lovisa.js) is the same projection round its own corner
export const OLD_LOVISA = { ...OLD, LAT0: 60.52, LON0: 25.952, OX: 80, OZ: 80 }
export const OLD_OF = { main: OLD, lovisa: OLD_LOVISA }
// an old board point on board S (its own old board's: main's, or Lovisa's)
export const fromOld = (S, x, z) => project(S, ...oldToLatLon(x, z, OLD_OF[S.id] ?? OLD))
