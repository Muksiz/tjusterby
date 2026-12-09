// Where the realistic-scale map's trees stand (issue #89): a tile's forests, parks and gardens become a steady list of
// trees, kept off the roads, the buildings and the water. No DOM, no three.js.
import { TILE } from './frame.js'
import { scanRings, scanLine } from './raster.js'
import { SEA_KINDS } from './style.js'
import { specOf } from './roadshape.js'
import { hash } from './buildshape.js'

const M = 4, N = TILE / M // the mask's cells
// how trees stand on each kind of land: [metres between them, the share of spots that get one]
export const TREE_LAND = { forest: [10, .92], scrub: [14, .5], park: [22, .5], cemetery: [20, .45], res: [26, .42], allot: [30, .3], wetland: [24, .25], meadow: [60, .12], golf: [40, .2] }
// the kinds of tree: 0 spruce, 1 pine, 2 birch (and other leaf trees)
export const TREE_KINDS = 3

// A tile's trees: { n, data: Float32Array of [x, z, height, kind] × n }, in an order that can be cut short anywhere
// and still be spread evenly (the far view draws only the first part).
export function tileTrees(tile) {
  const x0 = tile.ix * TILE, z0 = tile.iz * TILE
  // where no tree may stand: water, roads (with a verge), buildings (with a little room), railways, pitches, parking
  const no = new Uint8Array(N * N)
  const block = rings => scanRings(rings, x0, z0, M, N, N, (j, i0, i1) => { for (let i = i0; i <= i1; i++) no[j * N + i] = 1 })
  for (const k of [...SEA_KINDS, 'lake', 'parking', 'pitch', 'pier', 'quarry']) for (const poly of tile.areas[k] || []) block(poly)
  for (const r of tile.roads) scanLine(r.pts, specOf(r).w + 7, x0, z0, M, N, N, (i, j) => { no[j * N + i] = 1 })
  for (const k of ['rail', 'runway', 'taxiway', 'river']) for (const l of tile.lines[k] || []) scanLine(l.pts, (l.width || 6) + 8, x0, z0, M, N, N, (i, j) => { no[j * N + i] = 1 })
  for (const b of tile.buildings) { block([b.pts]); scanLine([...b.pts, b.pts[0]], 7, x0, z0, M, N, N, (i, j) => { if (i >= 0 && j >= 0 && i < N && j < N) no[j * N + i] = 1 }) }
  const out = []
  const land = new Uint8Array(N * N)
  for (const [kind, [step, share]] of Object.entries(TREE_LAND)) {
    const polys = tile.areas[kind]
    if (!polys?.length) continue
    land.fill(0)
    for (const poly of polys) scanRings(poly, x0, z0, M, N, N, (j, i0, i1) => { for (let i = i0; i <= i1; i++) land[j * N + i] = 1 })
    const leafy = kind === 'park' || kind === 'res' || kind === 'cemetery' || kind === 'allot' || kind === 'golf'
    for (let gz = 0; gz * step < TILE; gz++) for (let gx = 0; gx * step < TILE; gx++) {
      // a spot in every square of the grid, moved about inside it
      const bx = x0 + gx * step, bz = z0 + gz * step
      if (hash(bx, bz, 11) > share) continue
      const x = bx + hash(bx, bz, 12) * step, z = bz + hash(bx, bz, 13) * step
      const i = Math.min(N - 1, Math.floor((x - x0) / M)), j = Math.min(N - 1, Math.floor((z - z0) / M)), c = j * N + i
      if (!land[c] || no[c]) continue
      // spruce and pine in the woods with some birch among them (stands of one kind, by a slow-changing number); leaf
      // trees in town
      const stand = hash(Math.floor(x / 180), Math.floor(z / 180), 14), r = hash(bx, bz, 15)
      const kind3 = leafy ? (r < .75 ? 2 : 1) : r < .14 ? 2 : (r - .14) / .86 < .25 + stand * .5 ? 0 : 1
      const h = (kind3 === 0 ? 13 : kind3 === 1 ? 14 : 10) * (.65 + hash(bx, bz, 16) * .6) * (kind === 'scrub' || kind === 'wetland' ? .5 : 1)
      out.push([x, z, h, kind3, hash(bx, bz, 17)])
    }
  }
  // an order that thins evenly: by each tree's own steady number
  out.sort((a, b) => a[4] - b[4])
  const data = new Float32Array(out.length * 4)
  out.forEach((t, i) => data.set([t[0], t[1], t[2], t[3]], i * 4))
  return { n: out.length, data }
}

// how many of a tile's n trees to draw when its middle is d metres from where the camera looks
export function treeShare(d, low = false) {
  const f = d < 700 ? 1 : d < 1600 ? .55 : d < 2600 ? .3 : .18
  return low ? f * .5 : f
}
