#!/usr/bin/env bun
// Place the main map's houses and their small roads again (scripts/worldmap/settle.js): public/map/main/houses.json and
// lanes.json, from the built board's own files and the committed map tiles, so it needs neither the elevation model nor
// the OpenStreetMap cache. The map build (scripts/worldmap.js) ends with it. Pass --styles to keep the plots and lanes.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { join } from 'node:path'
import { decodeTile } from '../src/map/tilefmt.js'
import { MAPS, fromOld } from '../src/world/scale.js'
import { setBoard, clipToBoard, sampleCurve } from '../src/world/geo.js'
import { makeGrid, unpackHeights, smoothShoreHeights } from '../src/world/ground.js'
import { TYPES, cloneNet } from '../src/world/roadgraph.js'
import { layAll, tuckRingArms, onLots, lotPoints, nearLots } from '../src/world/lots.js'
import { useGamePlaces, gameFootprints } from '../src/world/game.js'
import { placeHamari } from '../src/world/hamari.js'
import { planRefinery, levelRefinery } from '../src/world/refinery.js'
import { onPlot, levelPlot } from '../src/world/airport.js'
import { CATHEDRAL_HILL, OLD_PORVOO_ZONE, cathedralClearances, onMarket, localToWorld } from '../src/world/props.js'
import { levelPads, padsOf } from '../src/world/level.js'
import { siteGround, SITES, SNOW_TIPS, SNOW_PILES, GRAVEL_PITS, TIPS, HAULS } from '../src/world/land.js'
import { RAIL } from '../src/world/data.js'
import { pointGrid } from '../src/world/rail.js'
import { KINDS, laneList } from '../src/world/lanes.js'
import { SIGHTS } from '../src/world/sights.js'
import { KIND_ALPHA } from '../src/world/paint.js'
import { ALPHA } from '../src/map/style.js'
import { decodePNG } from './worldmap/png.js'
import { dressAll } from './worldmap/districts.js'
import { realHomes } from './worldmap/realhomes.js'
import { houseList } from '../src/world/board.js'
import { settle } from './worldmap/settle.js'
import { resample } from './worldmap/geom.js'

const ROOT = join(import.meta.dir, '..')
const MAIN = join(ROOT, 'public', 'map', 'main')

const r2 = v => Math.round(v * 100) / 100

// the ground picture's kind's name at (x, z)
export function groundOf(dir) {
  const G = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8')).ground, pic = decodePNG(readFileSync(join(dir, G.file)))
  return (x, z) => {
    const i = Math.floor(x - G.x0), j = Math.floor(z - G.z0)
    return i >= 0 && j >= 0 && i < pic.w && j < pic.h ? G.kinds[pic.px[(j * pic.w + i) * 4]] : 'sea'
  }
}

// what the real homes are like (scripts/homefacts.js)
export const homeFacts = () => realHomes(JSON.parse(readFileSync(join(import.meta.dir, 'worldmap', 'homefacts.json'), 'utf8')))

// Dress the plots by district, street and the real homes there (districts.js) and write them. lanes: as in lanes.json
function writeHomes(dir, plots, lanes, ground = groundOf(dir)) {
  const net = JSON.parse(readFileSync(join(dir, 'roads.json'), 'utf8'))
  const roads = Object.values(net.segs).map(s => ({ pts: s.pts.map(p => [p[0], p[1]]), half: TYPES[s.type].w / 2 }))
  // (the sizes as the file has them, so that dressing the written board again gives the same)
  const houses = dressAll(plots.map(h => ({ ...h, w: r2(h.w), d: r2(h.d) })), { lanes: laneList(lanes), roads, ground, facts: homeFacts() })
  writeFileSync(join(dir, 'houses.json'), JSON.stringify(houses.map(h => [h.kind, h.x, h.z, h.w, h.d, r2(h.h), h.a, h.wall, h.roof ?? -1, h.rh ?? -1, ...(h.style ? [h.style] : [])])))
  return houses
}

// Where the game ends up laying its dirt on this map (fleet.js placeDirt, which looks for ground the houses leave open):
// [the street's end, the site's end, the room round it]. Kept open, so laying out the houses again doesn't move the
// sites and with them the trucks' ways (tests/districts.test.js checks that they are still there)
export const DIRT_SITES = [
  // tips
  [[1400.3, 675.2], [1421, 678.6], 18], [[954.7, 600.1], [977.7, 600.8], 18], [[692.6, 1380.1], [695.5, 1356.3], 18], [[260.9, 314.8], [259.4, 292.9], 18],
  // haul tracks
  [[534.4, 147.4], [539.8, 34.1], 12], [[417.4, 64.5], [539.8, -23.9], 12], [[534.4, 147.4], [597.8, -29.9], 12], [[1041.4, 394.4], [1046.8, 308.3], 16],
  [[678.7, 727], [699.7, 751.9], 16], [[846.7, 587.5], [767.6, 671.3], 16], [[864.3, 603.8], [845.1, 667.6], 16],
  // the snow tip, the snow pile and the gravel pits
  [[1852.7, 620.1], [1838.4, 610.8], 18], [[1281.5, 377.6], [1283.5, 413.5], 18], [[1182.2, 644.2], [1194.7, 684.3], 22], [[1525.4, 108.8], [1509.7, 141.2], 18],
]

export function rehouse(dir = MAIN) {
  const S = MAPS.main
  setBoard(S)
  const json = f => JSON.parse(readFileSync(join(dir, f), 'utf8'))
  const meta = json('meta.json'), places = json(meta.places)
  const H = meta.height, raw = readFileSync(join(dir, H.file)), hb = H.deflated ? inflateSync(raw) : raw
  const W = meta.water, wb = inflateSync(readFileSync(join(dir, W.file)))
  const wlev = new Int16Array(wb.buffer, wb.byteOffset, wb.byteLength / 2)
  const heights = unpackHeights(new Int16Array(hb.buffer, hb.byteOffset, hb.byteLength / 2), H.w, H.d, false)
  const ground0 = makeGrid(H, smoothShoreHeights(heights, H, { data: wlev, ...W }), .01).at
  // (as the game grades it before the roads: the airport's plot and the refinery's ground level, index.js)
  const ref = planRefinery(), natural = levelRefinery(levelPlot(ground0).height, ref).height
  const G = meta.ground, ground = groundOf(dir)
  const water = (x, z) => KIND_ALPHA[G.kinds.indexOf(ground(x, z))] === ALPHA.water

  // the places as the game has them (index.js): the cathedral up on its hill, the car parks' roads laid
  if (places.sites?.cathedral) places.sites.cathedral = [...CATHEDRAL_HILL]
  if (places.game?.cathedral) places.game.cathedral = [CATHEDRAL_HILL[0], CATHEDRAL_HILL[1]]
  if (places.rooms) places.rooms.cathedral = 25
  placeHamari(places.game)
  const biltema = places.game?.biltema && [...places.game.biltema]
  useGamePlaces(S, structuredClone(places.game ?? {}))
  if (places.sites?.kungsporten) SITES.kungsA = places.sites.kungsporten[2]
  const N = cloneNet(json(meta.roads))
  tuckRingArms(N)
  const fitted = layAll(cloneNet(N), { rect: S, natural, water, game: places.game })
  const graded = siteGround(levelPads(natural, padsOf(places.game, places.rooms), { water }).height)
  const laid = layAll(N, { rect: S, natural: graded, water, game: places.game, again: fitted })
  const roads = Object.values(N.segs).map(s => ({ pts: s.pts.map(p => [p[0], p[1]]), half: TYPES[s.type].w / 2, type: s.type }))
  const rings = Object.values(N.nodes).filter(n => n.kind === 'ring').map(n => [n.x, n.z])

  // where nothing is built: what the game keeps houses off (index.js), so that no road leads to a house it takes away
  const foot = gameFootprints(places.game, places.rooms)
  const chapel = localToWorld(CATHEDRAL_HILL, -18, -32)
  const circles = [
    ...foot,
    ...cathedralClearances(places.sites?.cathedral),
    ...[['kungsporten', 34], ['refinery', 30]].filter(([k]) => places.sites?.[k]).map(([k, r]) => ({ x: places.sites[k][0], z: places.sites[k][1], r })),
    ...(places.tanks ?? []).map(t => ({ x: t.x, z: t.z, r: t.r + 2 })),
    // (round Biltema's site: it and its road are turned to fit the streets, and not the same way on the tests' map,
    // scripts/lib/mainmap.js, which grades the ground less than the game)
    ...(biltema ? [{ x: biltema[0], z: biltema[1], r: 65 }] : []),
    // (Old Porvoo's chapel, Lilla kyrkan, goes here: props.js planOldPorvoo)
    { x: chapel[0], z: chapel[1], r: 10 },
    // (Borgå's sights: sights.js)
    ...SIGHTS.map(s => ({ x: s.x, z: s.z, r: Math.hypot(s.w, s.d) / 2 })),
    // (the refinery's sign is 18 wide)
    ...(places.game?.refSign ? [{ x: places.game.refSign[0], z: places.game.refSign[1], r: 11 }] : []),
    ...(places.beaches ?? []).map(b => ({ x: b.x, z: b.z, r: (b.half ?? 8) + 4 })),
    // (the dirt the game lays out of town: tips, haul tracks, snow piles and gravel pits)
    ...[...Object.values(TIPS), ...Object.values(HAULS)].flat().map(p => ({ x: p[0], z: p[1], r: 9 })),
    ...[...Object.values(SNOW_TIPS), ...Object.values(SNOW_PILES), ...Object.values(GRAVEL_PITS)].flat().map(p => ({ x: p[0], z: p[1], r: 22 })),
    ...DIRT_SITES.flatMap(([a, b, r]) => resample([a, b], 4).map(p => ({ x: p[0], z: p[1], r: Math.hypot(p[0] - b[0], p[1] - b[1]) < r ? r : 6, houses: true }))),
  ]
  const lots = lotPoints().map(p => ({ x: p.x, z: p.z, r: Math.hypot(p.w, p.d) / 2 }))
  const rail = clipToBoard(sampleCurve(RAIL.map(([x, z]) => fromOld(S, x, z)), 1.5), 0), nearRail = pointGrid(rail, 20)
  const all = [...circles, ...lots], cells = new Map(), C = 64, key = (i, j) => i * 100003 + j
  for (const c of all) for (let i = Math.floor((c.x - c.r) / C); i <= Math.floor((c.x + c.r) / C); i++) for (let j = Math.floor((c.z - c.r) / C); j <= Math.floor((c.z + c.r) / C); j++) {
    if (!cells.has(key(i, j))) cells.set(key(i, j), [])
    cells.get(key(i, j)).push(c)
  }
  const onRail = (x, z, d) => { let on = false; nearRail(x, z, d, k => { if (Math.hypot(rail[k][0] - x, rail[k][1] - z) < d) on = true }); return on }
  const blocked = (x, z, r) => {
    for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++) for (let j = Math.floor((z - r) / C); j <= Math.floor((z + r) / C); j++)
      // (the dirt only keeps the houses off, not the small roads, which are asked about by their narrow width)
      for (const c of cells.get(key(i, j)) ?? []) if (!(c.houses && r < 2.6) && Math.hypot(c.x - x, c.z - z) < c.r + r) return true
    return onPlot(x, z, 6 + r) || nearLots(laid, x, z, 4 + r) || onLots(x, z, 2 + r) || ref.onRefinery(x, z, 4 + r) || onMarket(x, z, r * .85) || onRail(x, z, r > 1.5 ? 9 + r : r)
  }

  const tiles = join(ROOT, 'scripts', 'osm-tiles', 'main')
  const T = readdirSync(tiles).filter(f => /^t_.*\.json$/.test(f)).sort().map(f => decodeTile(JSON.parse(readFileSync(join(tiles, f), 'utf8'))))
  const inBoard = (x, z) => x > S.x0 + 4 && z > S.z0 + 4 && x < S.x1 - 4 && z < S.z1 - 4
  const { houses: plots, lanes } = settle({ buildings: T.flatMap(t => t.buildings), ways: T.flatMap(t => t.roads), roads, rings, water, ground, blocked, inBoard, old: OLD_PORVOO_ZONE })

  const file = lanes.map(l => [l.kind, l.pts.flatMap(p => [r2(p[0]), r2(p[1])])])
  const houses = writeHomes(dir, plots, file, ground)
  writeFileSync(join(dir, 'lanes.json'), JSON.stringify(file))
  writeFileSync(join(dir, 'meta.json'), JSON.stringify({ ...meta, houses: 'houses.json', lanes: 'lanes.json' }))
  const town = houses.filter(h => h.town).length, len = {}
  for (const l of lanes) { const n = KINDS[l.kind].name; for (let i = 1; i < l.pts.length; i++) len[n] = (len[n] ?? 0) + Math.hypot(l.pts[i][0] - l.pts[i - 1][0], l.pts[i][1] - l.pts[i - 1][1]) }
  console.log(`houses: ${houses.length} (${town} in town, ${houses.length - town} outside); small roads, units: ${Object.entries(len).map(([k, v]) => `${k} ${Math.round(v)}`).join(', ')}`)
  return { houses, lanes }
}

if (import.meta.main) {
  const t0 = performance.now()
  if (process.argv.includes('--styles')) {
    const read = f => JSON.parse(readFileSync(join(MAIN, f), 'utf8'))
    writeHomes(MAIN, houseList(read('houses.json')), read('lanes.json'))
  }
  else rehouse()
  console.log(`${((performance.now() - t0) / 1000).toFixed(1)} s`)
}
