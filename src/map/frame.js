// The OpenStreetMap import's frame (issue #89): 1 unit = 1 metre, x east, z south. No DOM, no three.js: shared by the
// import script (scripts/osm-import.js) and the game.
// Each board has the same origin as the old 44-units-per-km board (scripts/osm-import.py), so an old map point times
// OLD (1000 / 44) is the same place here.
export const OLD = 1000 / 44
export const TILE = 1000 // a tile's side, metres
export const DM = 10 // tile coordinates are whole decimetres from the tile's north-west corner

const KLAT = 111200, KLON = 111320 * Math.cos(60.36 * Math.PI / 180) // metres per degree here
// the old boards' rectangle (BOARD in src/world/geo.js), in metres
const rect = { x0: -80 * OLD, z0: -80 * OLD, x1: 1120 * OLD, z1: 880 * OLD }

export const BOARDS = {
  main: {
    id: 'main', lat0: 60.432, lon0: 25.40, ox: 20 * OLD, oz: 70 * OLD, ...rect,
    // the first area built at true scale: Tjusterby, Kungsporten and central Borgå
    pilot: { x0: 5000, z0: 1000, x1: 15000, z1: 6000 },
  },
  lovisa: { id: 'lovisa', lat0: 60.52, lon0: 25.952, ox: 80 * OLD, oz: 80 * OLD, ...rect },
}

// latitude and longitude to a board's metres, and back
export const project = (B, lat, lon) => [(lon - B.lon0) * KLON - B.ox, (B.lat0 - lat) * KLAT - B.oz]
export const unproject = (B, x, z) => [B.lat0 - (z + B.oz) / KLAT, B.lon0 + (x + B.ox) / KLON]

// the board's bounding box as [south, west, north, east], `pad` metres wider all round
export function bbox(B, pad = 0, r = B) {
  const [n, w] = unproject(B, r.x0 - pad, r.z0 - pad), [s, e] = unproject(B, r.x1 + pad, r.z1 + pad)
  return [s, w, n, e]
}

// tiles: tile (ix, iz) covers x in [ix, ix + 1) * TILE and z in [iz, iz + 1) * TILE
export const tileOf = (x, z) => [Math.floor(x / TILE), Math.floor(z / TILE)]
export const tileKey = (ix, iz) => ix + '_' + iz
export function tileRange(r) {
  return { ix0: Math.floor(r.x0 / TILE), iz0: Math.floor(r.z0 / TILE), ix1: Math.ceil(r.x1 / TILE) - 1, iz1: Math.ceil(r.z1 / TILE) - 1 }
}
// a tile's own rectangle, cut to the board
export function tileRect(B, ix, iz) {
  return { x0: Math.max(B.x0, ix * TILE), z0: Math.max(B.z0, iz * TILE), x1: Math.min(B.x1, (ix + 1) * TILE), z1: Math.min(B.z1, (iz + 1) * TILE) }
}
