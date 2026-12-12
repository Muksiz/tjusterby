#!/usr/bin/env bun
// Rebuild the motorway's ramps in a built board's roads.json (public/map/<board>/), without the whole map build
// (scripts/worldmap.js, which needs the elevation model): every ramp taken off and built again from where it leaves
// the motorway towards where it led, as the map build places them (worldmap/net.js placeRamps), on the board's own
// heights and water. Usage: bun scripts/reramp.js [main]
import { readFileSync, writeFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { join } from 'node:path'
import { MAPS } from '../src/world/scale.js'
import { setBoard } from '../src/world/geo.js'
import { makeGrid, unpackHeights } from '../src/world/ground.js'
import { bulldoze } from '../src/world/roadgraph.js'
import { placeRamps, gentleRamps, EXTRA_LINKS } from './worldmap/net.js'

const id = process.argv[2] ?? 'main', S = MAPS[id]
if (!S) { console.error(`unknown board ${id}`); process.exit(1) }
setBoard(S)
const DIR = join(import.meta.dir, '..', 'public', 'map', id)
const meta = JSON.parse(readFileSync(join(DIR, 'meta.json'), 'utf8'))
const inflate = (f, deflated) => { const raw = readFileSync(join(DIR, f)); return deflated ? inflateSync(raw) : raw }
const H = meta.height, hb = inflate(H.file, H.deflated)
const ground = makeGrid(H, unpackHeights(new Int16Array(hb.buffer, hb.byteOffset, hb.byteLength / 2), H.w, H.d, false), .01).at
// (the lakes' and rivers' levels, a unit a pixel: worldmap.js water.bin; the sea at 0)
const W = meta.water, wb = inflate(W.file, W.deflated), wl = new Int16Array(wb.buffer, wb.byteOffset, wb.byteLength / 2)
const level = (x, z) => {
  const i = Math.floor(x - W.x0), j = Math.floor(z - W.z0)
  const v = i >= 0 && j >= 0 && i < W.w && j < W.h ? wl[j * W.w + i] : -32768
  return v === -32768 ? null : v / 100
}
const water = (x, z) => ground(x, z) <= 0 || (level(x, z) != null && ground(x, z) <= level(x, z) + .05)
const env = { ground: (x, z) => water(x, z) ? Math.max(ground(x, z), level(x, z) ?? 0) : ground(x, z), water, waterY: (x, z) => level(x, z) ?? 0, culvert: 6 }

const N = JSON.parse(readFileSync(join(DIR, 'roads.json'), 'utf8'))
// each ramp as a link: from its merge node beside the motorway to its far end
const links = []
for (const s of Object.values(N.segs)) {
  if (s.type !== 'ramp') continue
  const [a, b] = [N.nodes[s.a], N.nodes[s.b]], [m, f] = a.kind === 'merge' ? [a, b] : [b, a]
  links.push({ pts: [[m.x, m.z], [f.x, f.z]] })
}
// (and the board's extra ramps, those not built yet: none ending where one of them does, leaving the motorway near it)
const near = (p, q, r) => Math.hypot(p[0] - q[0], p[1] - q[1]) < r
for (const x of EXTRA_LINKS[id] ?? []) if (!links.some(l => near(l.pts[1], x.pts[1], 25) && near(l.pts[0], x.pts[0], 50))) links.push(x)
for (const s of Object.values(N.segs).filter(s => s.type === 'ramp')) bulldoze(N, s.id)
const { ramps, refused } = placeRamps(N, links, env)
gentleRamps(N, env)
writeFileSync(join(DIR, 'roads.json'), JSON.stringify(N))
console.log(`${ramps} of ${links.length} ramps built${refused.length ? ` (refused: ${refused.join('; ')})` : ''}`)
