#!/usr/bin/env bun
// Build the realistic-scale map's tiles (issue #89) from OpenStreetMap and Copernicus GLO-30:
//
//   bun scripts/osm-import.js [main|lovisa] [--refetch]
//
// Fetches the board's area from Overpass in chunks (cached in scripts/.osm-cache/<board>/, git-ignored) and the
// terrain heights from Copernicus' open bucket, and writes public/map/<board>/: meta.json, one t_<ix>_<iz>.json per
// 1 km tile (src/map/tilefmt.js), height.bin and overview.png (the whole board as one picture, for the far view). The build copies public/ as it is, so the game itself never
// makes a request outside its own files.
// Map data © OpenStreetMap contributors, ODbL. Heights: Copernicus DEM GLO-30 © DLR e.V. 2010-2014 and © Airbus
// Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA.
import { mkdirSync, existsSync, readFileSync, writeFileSync, rmSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { BOARDS, bbox, unproject, tileKey, TILE } from '../src/map/frame.js'
import { encodeTile, VERSION } from '../src/map/tilefmt.js'
import { buildTiles } from './mapimport/build.js'
import { smoothHeights, bilinear, packHeights } from './mapimport/height.js'
import { makeCanvas, paintTiles, encodePNG } from './mapimport/overview.js'
import { AREA_STYLE } from '../src/map/style.js'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const args = process.argv.slice(2), id = args.find(a => !a.startsWith('-')) || 'main'
const B = BOARDS[id]
if (!B) { console.error(`unknown board ${id}: one of ${Object.keys(BOARDS).join(', ')}`); process.exit(1) }
const CACHE = join(ROOT, 'scripts', '.osm-cache', id), OUT = join(ROOT, 'public', 'map', id)
mkdirSync(CACHE, { recursive: true })

// ---------- OpenStreetMap ----------
const SERVERS = ['https://overpass.kumi.systems/api/interpreter', 'https://overpass-api.de/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter']
const query = ([s, w, n, e]) => {
  const bb = `(${s},${w},${n},${e})`
  return `[out:json][timeout:240];
(
  way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|pedestrian|service|track)(_link)?$"]${bb};
  way["building"]${bb}; relation["building"]${bb};
  way["natural"]${bb}; relation["natural"~"^(water|wood|wetland|bare_rock|scrub)$"]${bb};
  way["landuse"]${bb}; relation["landuse"]${bb};
  way["leisure"]${bb};
  way["man_made"]${bb};
  way["amenity"="parking"]${bb};
  way["waterway"]${bb};
  way["railway"="rail"]${bb};
  way["aeroway"]${bb};
  node["place"]${bb};
);
out body geom;`
}
const sleep = ms => new Promise(r => setTimeout(r, ms))
async function overpass(q, tries = 4) {
  let wait = 5000
  for (let attempt = 0; attempt < tries; attempt++) {
    for (const url of SERVERS) {
      try {
        const res = await fetch(url, { method: 'POST', body: new URLSearchParams({ data: q }), headers: { 'User-Agent': 'tjusterby-map-import/2.0' }, signal: AbortSignal.timeout(300000) })
        const text = await res.text()
        if (text[0] === '{') { const j = JSON.parse(text); if (!j.remark) return j; console.error('overpass:', j.remark) }
        else console.error('overpass:', new URL(url).host, res.status, text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(-120))
      } catch (e) { console.error('overpass:', new URL(url).host, e.message.slice(0, 80)) }
    }
    await sleep(wait); wait *= 2
  }
  return null
}
// one box's elements; a box the servers will not answer for is asked for again as four smaller ones
async function fetchBox([s, w, n, e], depth = 0) {
  const data = await overpass(query([s, w, n, e].map(v => +v.toFixed(6))), depth < 2 ? 3 : 6)
  if (data) return data.elements
  if (depth >= 2) throw new Error('Overpass did not answer')
  console.log('  … splitting the box in four')
  const ms = (s + n) / 2, mw = (w + e) / 2, out = []
  for (const box of [[s, w, ms, mw], [s, mw, ms, e], [ms, w, n, mw], [ms, mw, n, e]]) { out.push(...await fetchBox(box, depth + 1)); await sleep(2000) }
  return out
}
async function osm() {
  // chunks of about 6 x 6 km, the board's box a little wider so that what crosses the edge is whole
  const [s, w, n, e] = bbox(B, 400), NY = Math.ceil((n - s) / .055), NX = Math.ceil((e - w) / .11)
  const seen = new Set(), all = []
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const file = join(CACHE, `c_${i}_${j}.json`)
    if (args.includes('--refetch') || !existsSync(file)) {
      process.stdout.write(`fetching chunk ${j * NX + i + 1}/${NX * NY} … `)
      const elements = await fetchBox([s + (n - s) * j / NY, w + (e - w) * i / NX, s + (n - s) * (j + 1) / NY, w + (e - w) * (i + 1) / NX])
      writeFileSync(file, JSON.stringify({ elements }))
      console.log(`${elements.length} elements`)
      await sleep(2000)
    }
    for (const el of JSON.parse(readFileSync(file, 'utf8')).elements) {
      const k = el.type[0] + el.id
      if (!seen.has(k)) { seen.add(k); all.push(el) }
    }
  }
  return all
}

// ---------- heights ----------
const STEP = 30 // metres between height samples
async function heights() {
  const { fromFile } = await import('geotiff')
  const dem = new Map()
  const tileAt = async (lat, lon) => {
    const k = `N${Math.floor(lat)}_00_E${String(Math.floor(lon)).padStart(3, '0')}_00`
    if (dem.has(k)) return dem.get(k)
    const name = `Copernicus_DSM_COG_10_${k}_DEM`, file = join(CACHE, '..', name + '.tif')
    if (!existsSync(file)) {
      console.log('fetching', name)
      const res = await fetch(`https://copernicus-dem-30m.s3.amazonaws.com/${name}/${name}.tif`)
      if (!res.ok) throw new Error(`${name}: ${res.status}`)
      writeFileSync(file, Buffer.from(await res.arrayBuffer()))
    }
    const img = await (await fromFile(file)).getImage(), [x0, y0, x1, y1] = img.getBoundingBox()
    const t = { w: img.getWidth(), d: img.getHeight(), x0, y1, dx: (x1 - x0) / img.getWidth(), dy: (y1 - y0) / img.getHeight(), g: (await img.readRasters({ samples: [0] }))[0] }
    dem.set(k, t)
    return t
  }
  const w = Math.ceil((B.x1 - B.x0) / STEP) + 1, d = Math.ceil((B.z1 - B.z0) / STEP) + 1, raw = new Float32Array(w * d)
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
    const [lat, lon] = unproject(B, B.x0 + i * STEP, B.z0 + j * STEP), t = await tileAt(lat, lon)
    raw[j * w + i] = Math.max(0, bilinear(t.g, t.w, t.d, (lon - t.x0) / t.dx - .5, (t.y1 - lat) / t.dy - .5))
  }
  const smooth = smoothHeights(raw, w, d)
  return { w, d, data: packHeights(smooth), at: (x, z) => bilinear(smooth, w, d, (x - B.x0) / STEP, (z - B.z0) / STEP) }
}

// ---------- write ----------
const elements = await osm()
console.log(`${elements.length} elements`)
const H = await heights()
const { tiles, places, named, allSea, stats } = buildTiles(elements, B, console.log, H.at)
if (existsSync(OUT)) for (const f of readdirSync(OUT)) if (/^t_.*\.json$/.test(f)) rmSync(join(OUT, f))
mkdirSync(OUT, { recursive: true })
let bytes = 0, biggest = 0
for (const [k, t] of tiles) {
  const s = JSON.stringify(encodeTile(t))
  writeFileSync(join(OUT, `t_${k}.json`), s)
  bytes += s.length; biggest = Math.max(biggest, s.length)
}
const meta = {
  v: VERSION, board: id, tile: TILE, rect: { x0: B.x0, z0: B.z0, x1: B.x1, z1: B.z1 }, pilot: B.pilot || null,
  tiles: [...tiles.keys()], sea: allSea, places, named, stats,
  attribution: 'Kartdata © OpenStreetMap-bidragsgivare (ODbL). Höjddata: Copernicus DEM GLO-30 (ESA, Europeiska unionen).',
}
// the whole board as one picture, OVERVIEW metres to a pixel
const OVERVIEW = 8
{
  const cv = makeCanvas(Math.ceil((B.x1 - B.x0) / OVERVIEW), Math.ceil((B.z1 - B.z0) / OVERVIEW), OVERVIEW, B.x0, B.z0)
  const sea = AREA_STYLE.find(([k]) => k === 'sea')[1]
  for (const k of allSea) { const [ix, iz] = k.split('_').map(Number); cv.fill([[[ix * TILE, iz * TILE], [(ix + 1) * TILE, iz * TILE], [(ix + 1) * TILE, (iz + 1) * TILE], [ix * TILE, (iz + 1) * TILE]]], sea) }
  paintTiles(cv, [...tiles.values()])
  const png = encodePNG(cv.px, cv.w, cv.h)
  writeFileSync(join(OUT, 'overview.png'), png)
  meta.overview = { file: 'overview.png', x0: B.x0, z0: B.z0, m: OVERVIEW, w: cv.w, h: cv.h }
  bytes += png.length
  console.log(`overview ${cv.w} x ${cv.h}, ${(png.length / 1e6).toFixed(1)} MB`)
}
writeFileSync(join(OUT, 'height.bin'), Buffer.from(H.data.buffer))
meta.height = { file: 'height.bin', x0: B.x0, z0: B.z0, step: STEP, w: H.w, d: H.d, unit: .1 }
bytes += H.data.byteLength
writeFileSync(join(OUT, 'meta.json'), JSON.stringify(meta))
console.log(stats)
console.log(`${tiles.size} tiles (+${allSea.length} open sea), ${(bytes / 1e6).toFixed(1)} MB, biggest tile ${(biggest / 1e3).toFixed(0)} kB`)
