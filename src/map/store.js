// Reads the realistic-scale map's files (public/map/<board>/, written by scripts/osm-import.js): the meta, the
// height grid, and the tiles one by one as the game asks for them. No three.js. `fetchFile(name)` resolves to a
// Response-like object ({ ok, json(), arrayBuffer() }), so the tests can read from disk.
import { tileKey, tileRange } from './frame.js'
import { decodeTile } from './tilefmt.js'
import { makeHeights } from './ground.js'

// the height grid's bytes: height.bin as it is, or (where a host serves no .bin files, such as the preview) a .json
// file holding them as base64, { b64 }
export async function heightBytes(fetchFile, file) {
  const res = await fetchFile(file)
  if (!file.endsWith('.json')) return res.arrayBuffer()
  const bin = atob((await res.json()).b64), out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out.buffer
}

// Where a host takes only so many files (the preview), the tiles can be packed: meta.packs, { pack file: [tile files] },
// each pack a JSON object of tile file -> the tile's JSON. A tile is then read from its pack, fetched the first time one of
// its tiles is asked for.
export function packed(fetchFile, packs) {
  const where = new Map(), got = new Map()
  for (const [file, names] of Object.entries(packs)) for (const n of names) where.set(n, file)
  return name => {
    const file = where.get(name)
    if (!file) return fetchFile(name)
    if (!got.has(file)) got.set(file, Promise.resolve(fetchFile(file)).then(r => r.json()))
    return got.get(file).then(p => ({ ok: true, json: async () => p[name] }))
  }
}

export async function openMap(fetchFile) {
  const meta = await (await fetchFile('meta.json')).json()
  if (meta.packs) fetchFile = packed(fetchFile, meta.packs)
  const heights = makeHeights(meta.height, new Int16Array(await heightBytes(fetchFile, meta.height.file)))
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
