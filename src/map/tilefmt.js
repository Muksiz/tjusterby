// The map tiles' file format (issue #89): what scripts/osm-import.js writes under public/map/<board>/ and the game
// reads. No DOM, no three.js. A tile is JSON; its coordinates are whole decimetres from the tile's north-west corner,
// flat [x0, z0, x1, z1, …] (a road's with heights: x0, z0, y0, …), and its texts (names, kinds) sit once in a string table.
import { TILE, DM } from './frame.js'

export const VERSION = 1
// road classes, biggest first (OpenStreetMap's highway values; a `link` flag marks a ramp)
export const ROAD_CLASSES = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'pedestrian', 'service', 'track']
export const FLAG = { oneway: 1, bridge: 2, tunnel: 4, roundabout: 8, unpaved: 16, link: 32, driveway: 64, aisle: 128, cobble: 256 }

const flat = (pts, ox, oz) => { const o = []; for (const [x, z] of pts) o.push(Math.round((x - ox) * DM), Math.round((z - oz) * DM)); return o }
// a road's points carry their height too: [x, z, y] as x0, z0, y0, x1, …
const flat3 = (pts, ox, oz) => { const o = []; for (const [x, z, y] of pts) o.push(Math.round((x - ox) * DM), Math.round((z - oz) * DM), Math.round((y || 0) * DM)); return o }
const unflat3 = (f, ox, oz) => { const o = []; for (let i = 0; i < f.length; i += 3) o.push([ox + f[i] / DM, oz + f[i + 1] / DM, f[i + 2] / DM]); return o }
const unflat = (f, ox, oz) => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([ox + f[i] / DM, oz + f[i + 1] / DM]); return o }

// a tile as the game uses it -> the JSON object written to disk
export function encodeTile(t) {
  const ox = t.ix * TILE, oz = t.iz * TILE, s = [''], idx = new Map([['', 0]])
  const str = v => { v = v || ''; let i = idx.get(v); if (i === undefined) { i = s.length; s.push(v); idx.set(v, i) } return i }
  const out = { v: VERSION, ix: t.ix, iz: t.iz, s }
  if (t.roads?.length) out.r = t.roads.map(r => [r.a, r.b, ROAD_CLASSES.indexOf(r.cls), str(r.name), r.flags | 0, r.lanes | 0, r.layer | 0, str(r.ref), flat3(r.pts, ox, oz)])
  if (t.buildings?.length) out.b = t.buildings.map(b => [str(b.kind), b.levels | 0, str(b.name), Math.round((b.height || 0) * DM), flat(b.pts, ox, oz)])
  const a = {}
  for (const [k, polys] of Object.entries(t.areas || {})) if (polys.length) a[k] = polys.map(rings => rings.map(R => flat(R, ox, oz)))
  if (Object.keys(a).length) out.a = a
  const l = {}
  for (const [k, lines] of Object.entries(t.lines || {})) if (lines.length) l[k] = lines.map(n => [n.flags | 0, str(n.name), Math.round((n.width || 0) * DM), flat(n.pts, ox, oz)])
  if (Object.keys(l).length) out.l = l
  return out
}

// the JSON object -> a tile in board metres
export function decodeTile(j) {
  if (j.v !== VERSION) throw new Error(`map tile version ${j.v}, expected ${VERSION}`)
  const ox = j.ix * TILE, oz = j.iz * TILE, s = j.s
  const t = { ix: j.ix, iz: j.iz, roads: [], buildings: [], areas: {}, lines: {} }
  for (const [a, b, c, n, flags, lanes, layer, ref, p] of j.r || []) t.roads.push({ a, b, cls: ROAD_CLASSES[c], name: s[n], flags, lanes, layer, ref: s[ref], pts: unflat3(p, ox, oz) })
  for (const [k, levels, n, h, p] of j.b || []) t.buildings.push({ kind: s[k], levels, name: s[n], height: h / DM, pts: unflat(p, ox, oz) })
  for (const [k, polys] of Object.entries(j.a || {})) t.areas[k] = polys.map(rings => rings.map(R => unflat(R, ox, oz)))
  for (const [k, lines] of Object.entries(j.l || {})) t.lines[k] = lines.map(([flags, n, w, p]) => ({ flags, name: s[n], width: w / DM, pts: unflat(p, ox, oz) }))
  return t
}
