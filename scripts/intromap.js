// Bakes the intro film's own small map (cinematics/game-intro/map/) from the main one: the strip from Hindhår to the farm at
// Storkärr that cinematics/game-intro/film/route.js drives through, with room round it for what its cameras see, as the game builds it
// (its ground levelled, its junctions tuned, its houses moved), in the format of the other boards (src/world/board.js
// loadBoard) and extras.json for what the game works out itself: the garages, the signs, the fields, the boulders, and
// where no tree stands. cinematics/game-intro/film/world.js builds the film's world from it.
//
//   bun scripts/intromap.js
//
// Run it again when the main map, its places, src/world/homestead.js or the route change. It writes nothing when the route
// can no longer be driven on the main map.
import './lib/canvas-stub.js'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { deflateSync, inflateSync, crc32 } from 'node:zlib'
import { mainMap, mainTown, mainSea, pictureKinds, restoreMap, DIR, ROOT, S } from './lib/mainmap.js'
import { filmRoute } from '../cinematics/game-intro/film/route.js'
import { INTRO_RECT as RECT } from '../cinematics/game-intro/film/rect.js'
import { packHeights } from '../src/world/ground.js'
import { KINDS } from '../src/world/paint.js'
import { waterOf } from '../src/world/board.js'
import { visitPlot } from '../src/world/airport.js'
import { paintHomestead } from '../src/world/homestead.js'
import { planRefinery, clipLanes } from '../src/world/refinery.js'
import { laneList, laneIndex } from '../src/world/lanes.js'
import { oldTownLanes } from '../src/world/oldstreets.js'
import { CATHEDRAL_HILL, placeSigns, planRocks } from '../src/world/props.js'
import { fieldsOf } from '../src/world/game.js'
import { oldAt } from '../src/world/land.js'
import { lotPoints } from '../src/world/lots.js'
import { SIGNS, MAP_SIGNS } from '../src/world/data.js'

const OUT = ROOT + 'cinematics/game-intro/map/'
const inside = (x, z, m = 0) => x > RECT.x0 - m && x < RECT.x1 + m && z > RECT.z0 - m && z < RECT.z1 + m
const json = (name, v) => writeFileSync(OUT + name, JSON.stringify(v))
mkdirSync(OUT, { recursive: true })

const M = mainMap()
// (the map check has since made the farm's drive a small gravel road: the film keeps the map it was rendered from until
// its last leg is given another way in)
if (!filmRoute(M.N)) { console.log('The film\'s route (cinematics/game-intro/film/route.js LEGS) is not on the main map any more: its own map is left as it is.'); process.exit(0) }
const { meta, N, natural, places, L } = M, KIND = Object.fromEntries(KINDS.map((k, i) => [k, i]))
const { idx, G } = pictureKinds(meta)
visitPlot(G, 0, k => { idx[k] = KIND.meadow })
paintHomestead(idx, G, KIND.quarry)

// ---------- the roads: the streets that come into the strip, whole, and their nodes ----------
const segs = Object.fromEntries(Object.entries(N.segs).filter(([, s]) => s.pts.some(p => inside(p[0], p[1]))))
const ends = new Set(Object.values(segs).flatMap(s => [s.a, s.b]))
const near = p => p && inside(p[0], p[1], 40)
const marks = Array.isArray(N.marks) ? N.marks.filter(m => near(m.from) && near(m.to)) : N.marks
json('roads.json', { ...N, segs, nodes: Object.fromEntries(Object.entries(N.nodes).filter(([id]) => ends.has(id))), marks, pads: [], whole: {} })

// ---------- the ground, its picture and its water ----------
const step = meta.height.step, w = Math.round((RECT.x1 - RECT.x0) / step) + 1, d = Math.round((RECT.z1 - RECT.z0) / step) + 1
const h = new Float32Array(w * d)
for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) h[j * w + i] = natural(RECT.x0 + i * step, RECT.z0 + j * step)
writeFileSync(OUT + 'height.bin', deflateSync(Buffer.from(packHeights(h, w, d).buffer), { level: 9 }))
// (the picture and the water levels, a pixel a unit: the rectangle keeps to their pixels, rect.js)
const pw = Math.round(RECT.x1 - RECT.x0), ph = Math.round(RECT.z1 - RECT.z0)
const cut = (src, F, Out) => {
  const i0 = Math.round(RECT.x0 - F.x0), j0 = Math.round(RECT.z0 - F.z0), out = new Out(pw * ph)
  for (let j = 0; j < ph; j++) out.set(src.subarray((j0 + j) * F.w + i0, (j0 + j) * F.w + i0 + pw), j * pw)
  return out
}
const lev = inflateSync(readFileSync(DIR + meta.water.file)), wlev = new Int16Array(lev.buffer.slice(lev.byteOffset, lev.byteOffset + lev.byteLength))
visitPlot(meta.water, .5, k => { wlev[k] = -32768 })
writeFileSync(OUT + 'water.bin', deflateSync(Buffer.from(cut(wlev, meta.water, Int16Array).buffer), { level: 9 }))
writeFileSync(OUT + 'ground.png', greyPng(cut(idx, G, Uint8Array), pw, ph))
const frame = { x0: RECT.x0, z0: RECT.z0, w: pw, h: ph }
json('meta.json', {
  ...meta, board: 'intro', rect: RECT, height: { file: 'height.bin', x0: RECT.x0, z0: RECT.z0, step, w, d, deflated: true },
  water: { file: 'water.bin', ...frame, deflated: true }, ground: { ...meta.ground, ...frame },
})

// an 8-bit grey PNG
function greyPng(px, W, H) {
  const chunk = (type, data) => {
    const b = Buffer.alloc(12 + data.length)
    b.writeUInt32BE(data.length, 0); b.write(type, 4, 'latin1'); data.copy(b, 8)
    b.writeUInt32BE(crc32(b.subarray(4, 8 + data.length)) >>> 0, 8 + data.length)
    return b
  }
  const head = Buffer.alloc(13); head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head[8] = 8
  const rows = Buffer.alloc((W + 1) * H)
  for (let j = 0; j < H; j++) rows.set(px.subarray(j * W, (j + 1) * W), j * (W + 1) + 1)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))])
}

// ---------- the small roads, the houses and what else stands there ----------
const allLanes = laneList(JSON.parse(readFileSync(DIR + meta.lanes, 'utf8')))
const lanes = clipLanes(oldTownLanes(allLanes.filter(l => !M.stranded.includes(l)), CATHEDRAL_HILL), planRefinery()).filter(l => l.pts.some(p => inside(p[0], p[1])))
const town = mainTown(M), here = o => inside(o.x, o.z)
const { water } = waterOf(idx, G), farm = (x, z) => { const i = Math.floor(x - G.x0), j = Math.floor(z - G.z0); return i >= 0 && j >= 0 && i < G.w && j < G.h && KINDS[idx[j * G.w + i]]?.startsWith('farm') }
const signs = [...placeSigns(SIGNS, L.roads, { at: oldAt, roadD: L.roadD, railD: L.railD, houses: town.allHouses }), ...MAP_SIGNS.map(([text, x, z, a, kind]) => ({ text, x, z, a, kind }))]
const extra = [...L.railLine.filter((p, i) => i % 3 === 0).map(p => ({ x: p[0], z: p[1], w: 16, d: 16 })), ...signs.map(s => ({ x: s.x, z: s.z, w: s.kind === 'small' ? 4 : 12, d: s.kind === 'small' ? 4 : 12 }))]
const hg = town.freeOf(extra), laneD = laneIndex(lanes).dist
mainSea(M)
const slim = o => ({ x: o.x, z: o.z, w: o.w, d: o.d })
json('houses.json', [])
json('places.json', { game: places.game, sites: {}, labels: [] })
json('lanes.json', [])
json('extras.json', {
  lanes, houses: town.houses.filter(here), garages: town.garages.filter(here), signs: signs.filter(here),
  // (over the whole map, as the game picks them: the hay bales lie on the ones nearest Tjusterby)
  fields: fieldsOf(S, { farm, ok: (x, z) => !water(x, z) && L.roadD(x, z) > 2 && L.laneD(x, z) > 1 && hg.free(x, z, 2) }).filter(here),
  rocks: planRocks(S, { sdf: L.sdf, roadD: L.roadD, railD: L.railD, field: farm, free: (x, z) => hg.free(x, z, 3) && laneD(x, z) > 2 }).filter(here),
  // (where no tree stands, besides the houses)
  clear: [...lotPoints(), ...town.siteList, ...extra].filter(o => inside(o.x, o.z, 30)).map(slim),
})
restoreMap()
console.log(`${OUT}: ${pw} × ${ph} units, ${Object.keys(segs).length} streets, ${town.houses.filter(here).length} houses`)
