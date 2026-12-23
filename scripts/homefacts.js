#!/usr/bin/env bun
// What the real homes round the main map's plots are like, for dressing the plots after them (scripts/worldmap/
// realhomes.js, districts.js): scripts/worldmap/homefacts.json, a row a home: [x, z (units), year built, storeys, wall
// material (0 not known, 1 wood, 2 brick, 3 concrete, stone or plaster), flats (0 or 1), roof colour (-1 not known)].
// The year, the storeys and the material come from the Finnish Environment Institute's open building register (Ryhti),
// the roof's colour from the National Land Survey's aerial photos, on the footprints of the committed OpenStreetMap
// tiles. Nothing that names a home or who lives there is kept. Downloads go to scripts/.facts-cache/ (git-ignored).
// Needs FFmpeg to read the photos. Run it when the plots have moved to where no homes were looked up, then
// `bun scripts/rehouse.js --styles`.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { decodeTile } from '../src/map/tilefmt.js'
import { BOARDS, TILE, bbox, project, unproject } from '../src/map/frame.js'
import { K } from '../src/world/scale.js'
import { MATERIAL, roofColour } from './worldmap/realhomes.js'

const ROOT = join(import.meta.dir, '..'), CACHE = join(import.meta.dir, '.facts-cache'), B = BOARDS.main
const REGISTER = 'https://paikkatiedot.ymparisto.fi/geoserver/ryhti_building/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=ryhti_building:open_building&outputFormat=application/json&srsName=EPSG:4326&sortBy=building_key'
const PHOTOS = 'https://tiles.kartat.kapsi.fi/ortokuva?service=WMS&version=1.1.1&request=GetMap&layers=ortokuva&styles=&srs=EPSG:4326&format=image/jpeg'
// how near a plot a home is to count (units), the photos' pixels a tile's side (a metre each), downloads at a time
const REACH = 45, PX = TILE, AT_ONCE = 4

mkdirSync(CACHE, { recursive: true })
async function get(name, url) {
  const file = join(CACHE, name)
  if (!existsSync(file)) {
    const r = await fetch(url, { headers: { 'User-Agent': 'map-import/1.0' }, signal: AbortSignal.timeout(90000) })
    if (!r.ok || /xml|html/.test(r.headers.get('content-type') ?? '')) throw new Error(`${name}: ${r.status} ${(await r.text()).slice(0, 200)}`)
    writeFileSync(file, Buffer.from(await r.arrayBuffer()))
  }
  return readFileSync(file)
}
async function each(list, f) {
  const todo = list.entries()
  await Promise.all(Array.from({ length: AT_ONCE }, async () => { for (const [i, v] of todo) await f(v, i) }))
}

const plots = JSON.parse(readFileSync(join(ROOT, 'public/map/main/houses.json'), 'utf8')).map(h => [h[1] * K, h[2] * K])
const cells = new Map(), C = REACH * K, cell = (x, z) => Math.floor(x / C) + ',' + Math.floor(z / C)
for (const p of plots) { const k = cell(...p); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(p) }
const nearPlot = (x, z) => {
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of cells.get(cell(x + i * C, z + j * C)) ?? []) if (Math.hypot(p[0] - x, p[1] - z) < C) return true
  return false
}

// ---------- the register ----------
const homes = []
{
  const [s, w, n, e] = bbox(B), PAGE = 5000, seen = new Set()
  for (let at = 0, all = Infinity; at < all; at += PAGE) {
    const page = JSON.parse(await get(`register-${at}.json`, `${REGISTER}&count=${PAGE}&startIndex=${at}&bbox=${[s, w, n, e].join(',')},urn:ogc:def:crs:EPSG::4326`))
    all = page.numberMatched
    for (const { geometry, properties: p } of page.features) {
      const use = p.main_purpose?.slice(-2)
      // (holiday homes, one-family houses and flats still standing)
      if (!geometry || p.demolition_date || seen.has(p.building_key) || !['01', '05', '06'].includes(use)) continue
      seen.add(p.building_key)
      const [x, z] = project(B, geometry.coordinates[1], geometry.coordinates[0])
      if (!nearPlot(x, z)) continue
      // (a year the register gives to whole quarters it knows nothing of is no year)
      const year = +(p.completion_date?.slice(0, 4) ?? 0)
      const walls = MATERIAL[p.facade_material?.slice(-2)] || (p.material_of_load_bearing_structures?.slice(-2) === '04' ? 1 : 0)
      homes.push({ x, z, year: year > 1600 ? year : 0, storeys: p.number_of_storeys || 0, walls, flats: +(use === '06'), roof: -1 })
    }
  }
}
console.log(`register: ${homes.length} homes near the plots`)

// ---------- the footprints ----------
const tiles = join(import.meta.dir, 'osm-tiles', 'main'), prints = new Map()
const inside = (P, x, z) => {
  let on = false
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) on = !on
  return on
}
for (const f of readdirSync(tiles).filter(f => /^t_.*\.json$/.test(f))) {
  for (const b of decodeTile(JSON.parse(readFileSync(join(tiles, f), 'utf8'))).buildings) {
    const x = b.pts.reduce((t, p) => t + p[0], 0) / b.pts.length, z = b.pts.reduce((t, p) => t + p[1], 0) / b.pts.length
    const k = Math.floor(x / 50) + ',' + Math.floor(z / 50)
    if (!prints.has(k)) prints.set(k, [])
    prints.get(k).push({ x, z, pts: b.pts })
  }
}
const byTile = new Map()
for (const h of homes) {
  let best = null, bd = 15
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of prints.get(Math.floor(h.x / 50 + i) + ',' + Math.floor(h.z / 50 + j)) ?? []) {
    const d = inside(b.pts, h.x, h.z) ? 0 : Math.hypot(b.x - h.x, b.z - h.z)
    if (d < bd) { bd = d; best = b }
  }
  if (!best) continue
  const k = Math.floor(best.x / TILE) + '_' + Math.floor(best.z / TILE)
  if (!byTile.has(k)) byTile.set(k, [])
  byTile.get(k).push({ h, pts: best.pts })
}

// ---------- the photos ----------
let done = 0
await each([...byTile], async ([k, list]) => {
  const [ix, iz] = k.split('_').map(Number)
  const [n, w] = unproject(B, ix * TILE, iz * TILE), [s, e] = unproject(B, (ix + 1) * TILE, (iz + 1) * TILE)
  try { await get(`photo-${k}.jpg`, `${PHOTOS}&bbox=${[w, s, e, n].join(',')}&width=${PX}&height=${PX}`) } catch (err) { console.warn(String(err)); return }
  const ff = Bun.spawn(['ffmpeg', '-v', 'error', '-i', join(CACHE, `photo-${k}.jpg`), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { stdout: 'pipe' })
  const px = new Uint8Array(await new Response(ff.stdout).arrayBuffer())
  if (px.length !== PX * PX * 3) { console.warn(`photo-${k}.jpg: not a whole picture`); return }
  for (const { h, pts } of list) {
    const on = [], xs = pts.map(p => p[0] - ix * TILE), zs = pts.map(p => p[1] - iz * TILE)
    for (let j = Math.max(0, Math.floor(Math.min(...zs))); j <= Math.min(PX - 1, Math.max(...zs)); j++) for (let i = Math.max(0, Math.floor(Math.min(...xs))); i <= Math.min(PX - 1, Math.max(...xs)); i++) {
      if (!inside(pts, ix * TILE + i + .5, iz * TILE + j + .5)) continue
      const o = (j * PX + i) * 3
      on.push([px[o], px[o + 1], px[o + 2]])
    }
    h.roof = roofColour(on)
  }
  if (++done % 50 === 0) console.log(`photos: ${done} of ${byTile.size}`)
})

homes.sort((a, b) => a.x - b.x || a.z - b.z)
const rows = homes.map(h => [+(h.x / K).toFixed(1), +(h.z / K).toFixed(1), h.year, h.storeys, h.walls, h.flats, h.roof])
writeFileSync(join(import.meta.dir, 'worldmap', 'homefacts.json'), '[\n' + rows.map(r => JSON.stringify(r)).join(',\n') + '\n]\n')
const share = f => Math.round(homes.filter(f).length / homes.length * 100) + ' %'
console.log(`homefacts.json: ${homes.length} homes; year ${share(h => h.year)}, storeys ${share(h => h.storeys)}, walls ${share(h => h.walls)}, roof ${share(h => h.roof >= 0)}`)
