// A debug tool for the roads' shapes (roadgeom.js), and the junction editor's picture without the game
// (src/world/junctionplot.js): draws the main map's roads round a place top-down as an SVG (asphalt, shoulders,
// junction fills, kerb corners, the gaps in the edge lines, segment and node ids), or lists every junction's kerb
// corners that are too tight (under roadgeom.js TIGHT even after it widened them), kinked or crossing another's.
//   bun scripts/junctionplot.js K196 [radius] [out.svg]   (a debug name, debuglog.js nameNodes)
//   bun scripts/junctionplot.js n242 [radius] [out.svg]   (a node id) or 1640,385 (a place)
//   bun scripts/junctionplot.js --tight [radius limit]    (every junction, worst first, as a markdown table)
import { writeFileSync } from 'fs'
import { mainMap } from './lib/mainmap.js'
import { nameNodes } from '../src/devtools/debuglog.js'
import { plotSvg, tightCorners } from '../src/world/junctionplot.js'

const { L } = mainMap(), N = L.net.N, shapes = L.net.shapes
const named = nameNodes(L.net.graph.nodes)
const kOf = (x, z) => named.reduce((b, n) => { const d = Math.hypot(n.x - x, n.z - z); return d < b.d ? { d, id: n.id } : b }, { d: 6, id: '' }).id
const arg = process.argv[2]
if (arg === '--tight') {
  const rows = tightCorners(N, shapes, process.argv[3] ? +process.argv[3] : undefined)
  console.log('| K | node | corner | at | problem |\n|---|---|---|---|---|')
  for (const { nid, i, c, what } of rows) {
    const nd = N.nodes[nid]
    console.log(`| ${kOf(nd.x, nd.z)} | ${nid} | ${i}: ${c.from}->${c.to} | ${nd.x.toFixed(0)},${nd.z.toFixed(0)} | ${what} |`)
  }
  console.log(`\n${rows.length} corner(s)`)
  process.exit(0)
}
let C
if (/^K\d+$/.test(arg ?? '')) { const n = named.find(n => n.id === arg); if (n) C = [n.x, n.z] }
else if (/^n\d+$/.test(arg ?? '')) { const n = N.nodes[arg]; if (n) C = [n.x, n.z] }
else if (/^-?[\d.]+,-?[\d.]+$/.test(arg ?? '')) C = arg.split(',').map(Number)
if (!C) { console.error('usage: bun scripts/junctionplot.js <K12 | n34 | x,z | --tight> [radius] [out.svg]'); process.exit(1) }
const R = +(process.argv[3] ?? 30), file = process.argv[4] ?? `junction-${arg.replace(/[^\w.-]/g, '_')}.svg`
writeFileSync(file, plotSvg(N, shapes, C, R, { label: nid => kOf(N.nodes[nid].x, N.nodes[nid].z) }) + '\n')
console.log(`wrote ${file} (${C.map(v => v.toFixed(0)).join(',')}, ±${R}; magenta corners are too tight or kinked)`)
