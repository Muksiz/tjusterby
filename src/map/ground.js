// The realistic-scale map's ground (issue #89): heights from the import's height grid, cut down to the sea bed where
// the map has water at sea level. No DOM, no three.js.
import { TILE, tileKey } from './frame.js'
import { SEA_KINDS } from './style.js'
import { scanRings, shoreField } from './raster.js'

// the height grid (meta.height and the Int16 samples of height.bin): at(x, z) in metres, straight between samples
export function makeHeights(h, data) {
  const { x0, z0, step, w, d, unit } = h
  return {
    ...h,
    at(x, z) {
      const fx = Math.max(0, Math.min(w - 1.0001, (x - x0) / step)), fz = Math.max(0, Math.min(d - 1.0001, (z - z0) / step))
      const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * w + i
      return ((data[k] * (1 - u) + data[k + 1] * u) * (1 - v) + (data[k + w] * (1 - u) + data[k + w + 1] * u) * v) * unit
    },
  }
}

export const CELL = 4 // metres to a cell of the shore field
export const REACH = 60 // how far from the shore (metres) the ground still cares about it
const MARGIN = 64 // the field is worked out this far past the tile's edge, so two tiles agree along the edge they share

// Signed distance to the shore over a tile and MARGIN round it, in metres: positive on land, negative in the water.
// `tileAt` gives the decoded tile at (ix, iz), or null: the tile itself and its eight neighbours are read. `allSea`
// says whether a tile with no data is open sea.
// Past the board's edge (`rect`) there is no map: the field carries on as it is at the edge.
export function shoreOf(ix, iz, tileAt, allSea = () => false, rect = null) {
  const n = (TILE + 2 * MARGIN) / CELL, x0 = ix * TILE - MARGIN, z0 = iz * TILE - MARGIN, water = new Uint8Array(n * n)
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const t = tileAt(ix + dx, iz + dz)
    if (!t) {
      if (allSea(ix + dx, iz + dz)) { const X = (ix + dx) * TILE, Z = (iz + dz) * TILE; scanRings([[[X, Z], [X + TILE, Z], [X + TILE, Z + TILE], [X, Z + TILE]]], x0, z0, CELL, n, n, (j, a, b) => { for (let i = a; i <= b; i++) water[j * n + i] = 1 }) }
      continue
    }
    for (const kind of SEA_KINDS) for (const rings of t.areas[kind] || []) {
      // a polygon's rings fill by the even-odd rule (the sea with its islands); polygons add up
      const one = new Uint8Array(n * n)
      scanRings(rings, x0, z0, CELL, n, n, (j, a, b) => { for (let i = a; i <= b; i++) one[j * n + i] ^= 1 })
      for (let i = 0; i < n * n; i++) if (one[i]) water[i] = 1
    }
  }
  if (rect) {
    const cell = (v, lo, hi, o) => Math.max(0, Math.min(n - 1, Math.floor((Math.max(lo + CELL / 2, Math.min(hi - CELL / 2, v)) - o) / CELL)))
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = x0 + (i + .5) * CELL, z = z0 + (j + .5) * CELL
      if (x < rect.x0 || x > rect.x1 || z < rect.z0 || z > rect.z1) water[j * n + i] = water[cell(z, rect.z0, rect.z1, z0) * n + cell(x, rect.x0, rect.x1, x0)]
    }
  }
  const f = shoreField(water, n, n)
  for (let i = 0; i < f.length; i++) f[i] = Math.max(-REACH, Math.min(REACH, f[i] * CELL))
  return {
    n, x0, z0, f,
    // the field at a point of the tile, straight between cells' middles
    at(x, z) {
      const fx = Math.max(0, Math.min(n - 1.0001, (x - x0) / CELL - .5)), fz = Math.max(0, Math.min(n - 1.0001, (z - z0) / CELL - .5))
      const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * n + i
      return (f[k] * (1 - u) + f[k + 1] * u) * (1 - v) + (f[k + n] * (1 - u) + f[k + n + 1] * u) * v
    },
  }
}

// the ground's height from the height grid's `h` and the distance `d` to the shore (positive on land): the land
// climbs out of the water in a low beach and never lies under it, the sea bed slopes away to a few metres' depth
export function groundY(h, d) {
  if (d >= 0) return Math.max(h, .15 + Math.min(d, 15) * .07)
  return -(.25 + Math.min(-d, REACH) * .09)
}

// a tile's ground as a grid of (q + 1) * (q + 1) heights, row by row from the north-west
export function tileGround(ix, iz, heights, shore, q = 64) {
  const out = new Float32Array((q + 1) * (q + 1)), s = TILE / q
  for (let j = 0; j <= q; j++) for (let i = 0; i <= q; i++) {
    const x = ix * TILE + i * s, z = iz * TILE + j * s
    out[j * (q + 1) + i] = groundY(heights.at(x, z), shore.at(x, z))
  }
  return out
}

// the tiles a view needs: every tile on the board within `r` metres of (x, z), nearest first
export function tilesNear(x, z, r, has) {
  const out = []
  for (let iz = Math.floor((z - r) / TILE); iz <= Math.floor((z + r) / TILE); iz++) for (let ix = Math.floor((x - r) / TILE); ix <= Math.floor((x + r) / TILE); ix++) {
    const cx = Math.max(ix * TILE, Math.min(x, (ix + 1) * TILE)), cz = Math.max(iz * TILE, Math.min(z, (iz + 1) * TILE)), d = Math.hypot(cx - x, cz - z)
    if (d <= r && has(tileKey(ix, iz))) out.push({ ix, iz, key: tileKey(ix, iz), d })
  }
  return out.sort((a, b) => a.d - b.d)
}
