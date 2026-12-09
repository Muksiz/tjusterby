// Reads the realistic-scale map's files (public/map/<board>/, written by scripts/osm-import.js): the meta, the
// height grid, and the tiles one by one as the game asks for them. No three.js. `fetchFile(name)` resolves to a
// Response-like object ({ ok, json(), arrayBuffer() }), so the tests can read from disk.
import { tileKey, tileRange } from './frame.js'
import { decodeTile } from './tilefmt.js'
import { makeHeights } from './ground.js'

export async function openMap(fetchFile) {
  const meta = await (await fetchFile('meta.json')).json()
  const heights = makeHeights(meta.height, new Int16Array(await (await fetchFile(meta.height.file)).arrayBuffer()))
  const have = new Set(meta.tiles), sea = new Set(meta.sea), range = tileRange(meta.rect)
  const ready = new Map(), loading = new Map()
  const onBoard = (ix, iz) => ix >= range.ix0 && ix <= range.ix1 && iz >= range.iz0 && iz <= range.iz1
  const empty = (ix, iz) => ({ ix, iz, roads: [], buildings: [], areas: {}, lines: {} })
  const map = {
    meta, heights, range, onBoard,
    // is there anything to draw at this tile (it is on the board)
    exists: key => { const [ix, iz] = key.split('_').map(Number); return onBoard(ix, iz) },
    allSea: (ix, iz) => sea.has(tileKey(ix, iz)),
    // the tile if it has been loaded, else null
    get: (ix, iz) => ready.get(tileKey(ix, iz)) || null,
    // load one tile (a tile the import wrote nothing for is bare land, or open sea)
    load(ix, iz) {
      const k = tileKey(ix, iz)
      if (ready.has(k)) return Promise.resolve(ready.get(k))
      if (loading.has(k)) return loading.get(k)
      const p = (async () => {
        let t = null
        if (have.has(k)) t = decodeTile(await (await fetchFile(`t_${k}.json`)).json())
        else if (onBoard(ix, iz) && !sea.has(k)) t = empty(ix, iz)
        else if (sea.has(k)) { t = empty(ix, iz); const X = ix * meta.tile, Z = iz * meta.tile, T = meta.tile; t.areas.sea = [[[[X, Z], [X + T, Z], [X + T, Z + T], [X, Z + T]]]] }
        if (t) ready.set(k, t)
        loading.delete(k)
        return t
      })()
      loading.set(k, p)
      return p
    },
    // a tile and the eight round it (what a tile's ground needs to agree with its neighbours along the edges)
    async loadAround(ix, iz) {
      const jobs = []
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) jobs.push(map.load(ix + dx, iz + dz))
      await Promise.all(jobs)
      return map.get(ix, iz)
    },
    forget(key) { ready.delete(key) },
  }
  return map
}
