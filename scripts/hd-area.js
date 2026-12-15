// Exports one small area of the real main map as a snapshot for the high-detail asset set (src/assets-hd/): the houses,
// the roads, the trees and the ground as the game has them there, so the old and the new assets can be drawn on the same
// spot and compared. Writes src/assets-hd/area/<name>.json. Usage: bun scripts/hd-area.js [name cx cz size showSize]
// (size: the square of ground, roads and trees; showSize: the smaller square whose houses are kept)
import { writeFileSync, mkdirSync } from 'node:fs'
import { mainMap, mainTown, pictureKinds } from '../tests/mainmap.js'
import { waterOf } from '../src/world/board.js'
import { plantChunk, houseGrid } from '../src/world/forest.js'
import { CHUNK } from '../src/world/lod.js'
import { TYPES } from '../src/world/roadgraph.js'

const [name = 'suburb', cx = 1226, cz = 1010, size = 64, showSize = 44] = process.argv.slice(2)
const C = [+cx, +cz], R = +size / 2, M = mainMap(), { L, N } = M
const box = [C[0] - R, C[1] - R, C[0] + R, C[1] + R]
const inside = (x, z, m = 0) => x >= box[0] - m && x <= box[2] + m && z >= box[1] - m && z <= box[3] + m
const r2 = v => Math.round(v * 100) / 100

const town = mainTown(M)
const houses = town.allHouses.filter(h => Math.abs(h.x - C[0]) <= +showSize / 2 && Math.abs(h.z - C[1]) <= +showSize / 2).map(h => ({ kind: h.kind ?? 'garage', x: r2(h.x), z: r2(h.z), y: r2(L.height(h.x, h.z)), w: r2(h.w), d: r2(h.d), h: r2(h.h), a: r2(h.a), wall: h.wall, roof: h.roof, rh: r2(h.rh ?? -1), style: h.style ?? null, ...(h.kind ? {} : { open: !!h.open, car: h.car }) }))

// the streets through the box: points with their own heights, as the game draws them
const roads = []
for (const r of L.roads) {
  const seg = N.segs[r.segs?.[0]], type = seg?.type ?? 'vag', w = r.w ?? TYPES[type]?.w ?? 5
  const pts = r.line.filter(p => inside(p[0], p[1], 14)).map(p => [r2(p[0]), r2(p[1]), r2(p.y ?? L.height(p[0], p[1]))])
  if (pts.length > 1) roads.push({ id: r.id, name: r.name ?? '', type, w, pts })
}

// the trees, exactly as plantChunk plants them (the same dice per chunk)
const { idx, G } = pictureKinds(M.meta), { kindAt, water } = waterOf(idx, G)
const hg = houseGrid(town.allHouses), treeRoadD = (x, z) => Math.min(L.roadD(x, z), L.laneD(x, z) + 1.8)
const trees = []
for (let ci = Math.floor(box[0] / CHUNK); ci <= Math.floor(box[2] / CHUNK); ci++) for (let cj = Math.floor(box[1] / CHUNK); cj <= Math.floor(box[3] / CHUNK); cj++)
  for (const t of plantChunk(ci, cj, { kindAt, roadD: treeRoadD, water, houses: hg, rect: M.S })) if (inside(t.x, t.z)) trees.push({ x: r2(t.x), z: r2(t.z), y: r2(L.height(t.x, t.z)), kind: t.kind, s: r2(t.s), a: r2(t.a) })

// the ground: a grid, one point a unit
const n = Math.ceil(R * 2) + 1, ground = []
for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) ground.push(r2(L.height(box[0] + i, box[1] + j)))

mkdirSync('src/assets-hd/area', { recursive: true })
const out = { name, box, grid: { x0: box[0], z0: box[1], n }, houses, roads, trees, ground }
writeFileSync(`src/assets-hd/area/${name}.json`, JSON.stringify(out))
console.log(name, { houses: houses.length, roads: roads.map(r => r.type + ':' + r.pts.length), trees: trees.length, ground: [Math.min(...ground), Math.max(...ground)] })
