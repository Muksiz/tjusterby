// Lovisa's ground along its west edge where the E18 comes in, as drawn, baked into src/world/tripedge.js: the corridor
// from the main map (src/world/e18trip.js) meets it before Lovisa is loaded. Run again when Lovisa's map is built anew.
//   bun scripts/tripedge.js
import { readFileSync, writeFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { boardHeights } from '../src/world/boarddata.js'
import { makeGrid } from '../src/world/ground.js'
import { roadLand } from '../src/world/roadland.js'
import { streets } from '../src/world/roadgraph.js'

const root = new URL('..', import.meta.url).pathname
const ints = f => { const b = inflateSync(readFileSync(root + 'public/map/lovisa/' + f)); return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)) }
export function lovisaEdge() {
  const read = f => JSON.parse(readFileSync(root + 'public/map/lovisa/' + f)), meta = read('meta.json'), N = read(meta.roads)
  const nat = makeGrid(meta.height, boardHeights(meta, ints(meta.height.file), ints(meta.water.file)), .01).at
  const L = roadLand(N, streets(N), { natural: nat, water: (x, z) => nat(x, z) <= 0 })
  const z0 = -120, step = 3, y = []
  for (let z = z0; z <= 460; z += step) y.push(Math.round(Math.max(0, L.height(-227.27, z)) * 100))
  return { z0, step, y }
}
if (import.meta.main) {
  const e = lovisaEdge()
  writeFileSync(root + 'src/world/tripedge.js', `// Written by scripts/tripedge.js: Lovisa's ground along its west edge, hundredths of a unit, from z0 every step units.\nexport const LOVISA_EDGE = { z0: ${e.z0}, step: ${e.step}, y: [${e.y.join(', ')}] }\n`)
  console.log(`${e.y.length} heights, ${Math.min(...e.y) / 100} to ${Math.max(...e.y) / 100}`)
}
