// OpenStreetMap elements (Overpass `out body geom`) -> the map's tiles (src/map/tilefmt.js). No IO: the script
// scripts/osm-import.js fetches the elements and writes what this returns.
import { project, tileOf, tileKey, TILE } from '../../src/map/frame.js'
import { ROAD_CLASSES, FLAG } from '../../src/map/tilefmt.js'
import { shoreOf, groundY } from '../../src/map/ground.js'
import { roadHeights } from './roadheight.js'
import { simplify, clipRing, clipLine, splitAtGrid, seaRings, multipolygon, ringArea, centroid, bounds } from './geom.js'

const ROADS = new Set(ROAD_CLASSES)
const UNPAVED = new Set(['unpaved', 'gravel', 'dirt', 'ground', 'compacted', 'fine_gravel', 'sand', 'earth', 'grass', 'mud', 'pebblestone'])
const COBBLE = new Set(['sett', 'cobblestone', 'unhewn_cobblestone'])
const yes = v => v === 'yes' || v === 'true' || v === '1'
// the Swedish name where there is one: everything the player sees is Swedish
export const nameOf = t => t['name:sv'] || t.name || ''

// a highway's class, flags and lanes, or null if the game does not draw it
export function classify(t) {
  let h = t.highway, flags = 0
  if (!h || t.area === 'yes') return null
  if (h.endsWith('_link')) { h = h.slice(0, -5); flags |= FLAG.link }
  if (!ROADS.has(h)) return null
  if (t.access === 'no' && h !== 'service' && h !== 'track') return null
  const round = t.junction === 'roundabout' || t.junction === 'circular'
  let rev = false
  if (t.oneway === '-1' || t.oneway === 'reverse') { flags |= FLAG.oneway; rev = true }
  else if (yes(t.oneway) || round || (h === 'motorway' && t.oneway !== 'no')) flags |= FLAG.oneway
  if (round) flags |= FLAG.roundabout
  if (t.bridge && t.bridge !== 'no') flags |= FLAG.bridge
  if (t.tunnel && t.tunnel !== 'no') flags |= FLAG.tunnel
  if (UNPAVED.has(t.surface) || (h === 'track' && !t.surface)) flags |= FLAG.unpaved
  if (COBBLE.has(t.surface)) flags |= FLAG.cobble
  if (h === 'service' && t.service === 'driveway') flags |= FLAG.driveway
  if (h === 'service' && t.service === 'parking_aisle') flags |= FLAG.aisle
  return { cls: h, flags, rev, lanes: parseInt(t.lanes) || 0, layer: parseInt(t.layer) || 0, name: nameOf(t), ref: t.ref || '' }
}

// what kind of ground an area's tags make it, or null
export function areaKind(t) {
  const n = t.natural, l = t.landuse, s = t.leisure
  if (n === 'water' || t.waterway === 'riverbank' || l === 'reservoir' || l === 'basin') return 'lake'
  if (l === 'forest' || n === 'wood') return 'forest'
  if (l === 'farmland' || l === 'orchard') return 'farm'
  if (l === 'meadow' || l === 'grass' || n === 'grassland') return 'meadow'
  if (l === 'residential') return 'res'
  if (l === 'industrial' || l === 'port' || l === 'railway') return 'ind'
  if (l === 'commercial' || l === 'retail') return 'com'
  if (l === 'farmyard') return 'yard'
  if (l === 'cemetery') return 'cemetery'
  if (l === 'quarry') return 'quarry'
  if (l === 'allotments') return 'allot'
  if (s === 'park' || s === 'garden' || s === 'playground') return 'park'
  if (s === 'pitch' || s === 'track') return 'pitch'
  if (s === 'golf_course') return 'golf'
  if (s === 'marina') return 'marina'
  if (n === 'bare_rock') return 'rock'
  if (n === 'wetland') return 'wetland'
  if (n === 'beach' || n === 'sand') return 'sand'
  if (n === 'scrub' || n === 'heath') return 'scrub'
  if (t.amenity === 'parking' && t.parking !== 'underground' && t.parking !== 'multi-storey') return 'parking'
  if (t.man_made === 'pier' || t.man_made === 'breakwater') return 'pier'
  return null
}
const TOL = { lake: 1, forest: 2.5, pier: .3, parking: .5, pitch: .5 }, MIN_AREA = { forest: 60, farm: 60, lake: 12 }
const SEA_LEVEL = 1.5 // inland water lower than this is the sea's
const TANKS = new Set(['storage_tank', 'silo', 'chimney', 'water_tower', 'tower', 'gasometer'])

// `heightAt(x, z)`: the ground's height, if known: inland water lying at sea level (a river mouth, a bay mapped as a
// lake) is then the kind `tide`, which the game floods with the sea
export function buildTiles(elements, B, log = () => {}, heightAt = null) {
  const P = g => g.map(p => project(B, p.lat, p.lon))
  const tiles = new Map()
  const tile = (x, z) => {
    const [ix, iz] = tileOf(x, z), k = tileKey(ix, iz)
    let t = tiles.get(k)
    if (!t) tiles.set(k, t = { ix, iz, roads: [], buildings: [], areas: {}, lines: {} })
    return t
  }
  const inBoard = (x, z) => x >= B.x0 && x < B.x1 && z >= B.z0 && z < B.z1
  const stats = { roads: 0, roadKm: 0, buildings: 0, areas: 0, lines: 0, nodes: 0 }
  const tags = e => e.tags || {}
  const closed = g => g.length > 3 && g[0].lat === g[g.length - 1].lat && g[0].lon === g[g.length - 1].lon

  // ---------- buildings ----------
  const named = []
  const building = (ring, t) => {
    if (ring.length < 3 || ringArea(ring) < 4) return
    const [cx, cz] = centroid(ring)
    if (!inBoard(cx, cz)) return
    const kind = t.building && t.building !== 'yes' ? t.building : TANKS.has(t.man_made) ? t.man_made : t.amenity === 'place_of_worship' ? 'church' : 'yes'
    const b = { kind, levels: Math.round(parseFloat(t['building:levels'])) || 0, height: parseFloat(t.height) || 0, name: nameOf(t), pts: ring }
    tile(cx, cz).buildings.push(b)
    stats.buildings++
    if (b.name) named.push({ name: b.name, kind, x: Math.round(cx), z: Math.round(cz) })
  }
  const isBuilding = t => (t.building && t.building !== 'no') || (TANKS.has(t.man_made) && !t.building)
  for (const e of elements) {
    const t = tags(e)
    if (!isBuilding(t)) continue
    if (e.type === 'way' && e.geometry && closed(e.geometry)) building(P(e.geometry).slice(0, -1), t)
    else if (e.type === 'relation') for (const [outer] of polygonsOf(e, P)) building(outer, t)
  }
  log(`buildings: ${stats.buildings}`)

  // ---------- areas ----------
  const spread = (kind, rings) => {
    // an area's rings into every tile it touches: cut to a column of tiles first, then to each tile in it
    const b = bounds(rings.flat())
    for (let ix = Math.floor(b.x0 / TILE); ix * TILE < b.x1; ix++) {
      const col = rings.map(R => clipRing(R, { x0: ix * TILE, x1: (ix + 1) * TILE, z0: -Infinity, z1: Infinity })).filter(R => R.length)
      if (!col.length) continue
      const cb = bounds(col.flat())
      for (let iz = Math.floor(cb.z0 / TILE); iz * TILE < cb.z1; iz++) {
        const cell = col.map(R => clipRing(R, { x0: ix * TILE, x1: (ix + 1) * TILE, z0: iz * TILE, z1: (iz + 1) * TILE })).filter(R => R.length && ringArea(R) > .5)
        if (!cell.length) continue
        const t = tile((ix + .5) * TILE, (iz + .5) * TILE);
        (t.areas[kind] ||= []).push(cell)
      }
    }
  }
  const area = (kind, poly) => {
    if (kind === 'lake' && heightAt) {
      const R = poly[0], hs = []
      for (let i = 0; i < 12; i++) { const p = R[Math.floor(i * R.length / 12)]; hs.push(heightAt(p[0], p[1])) }
      if (hs.sort((a, b) => a - b)[6] < SEA_LEVEL) kind = 'tide'
    }
    const tol = TOL[kind] ?? 2
    const rings = poly.map(R => clipRing(simplify(R, tol, true), B)).filter(R => R.length)
    if (!rings.length || ringArea(rings[0]) < (MIN_AREA[kind] ?? 8)) return
    spread(kind, rings); stats.areas++
  }
  for (const e of elements) {
    const t = tags(e), kind = areaKind(t)
    if (!kind || isBuilding(t)) continue
    if (e.type === 'way' && e.geometry && closed(e.geometry)) area(kind, [P(e.geometry).slice(0, -1)])
    else if (e.type === 'relation') for (const poly of polygonsOf(e, P)) area(kind, poly)
  }
  // the sea, from the coastlines
  const coast = elements.filter(e => e.type === 'way' && e.geometry && tags(e).natural === 'coastline').map(e => P(e.geometry))
  if (coast.length) {
    const sea = seaRings(coast, B).map(R => simplify(R, 1.5, true)).filter(R => R.length > 2)
    if (sea.length) spread('sea', sea)
  }
  log(`areas: ${stats.areas}`)

  // ---------- roads: split at the nodes they share, given heights, cut at the board's edge and the tile borders ----------
  const roads = () => {
    const ways = elements.filter(e => e.type === 'way' && e.geometry && e.nodes && classify(tags(e)))
    const uses = new Map()
    for (const w of ways) w.nodes.forEach((n, i) => uses.set(n, (uses.get(n) || 0) + (i === 0 || i === w.nodes.length - 1 ? 2 : 1)))
    // the stretches between junctions (or ends)
    const parts = []
    for (const w of ways) {
      const c = classify(tags(w))
      let pts = P(w.geometry), nodes = w.nodes
      if (c.rev) { pts = [...pts].reverse(); nodes = [...nodes].reverse() }
      for (let i = 0, from = 0; i < nodes.length; i++) {
        if (i === from || (i < nodes.length - 1 && uses.get(nodes[i]) < 2)) continue
        parts.push({ ...c, a: nodes[from], b: nodes[i], pts: simplify(pts.slice(from, i + 1), .3) })
        from = i
      }
    }
    // the ground under them: the height grid, cut down to the sea bed where a tile has sea (as the game draws it)
    const shores = new Map()
    const ground = (x, z) => {
      if (!heightAt) return 1
      const [ix, iz] = tileOf(x, z), k = tileKey(ix, iz)
      let s = shores.get(k)
      if (!s) shores.set(k, s = shoreOf(ix, iz, (i, j) => tiles.get(tileKey(i, j)) || null, () => false, B))
      return groundY(heightAt(x, z), s.at(x, z))
    }
    const rails = elements.filter(e => e.type === 'way' && e.geometry && tags(e).railway === 'rail' && !tags(e).tunnel).map(e => P(e.geometry))
    roadHeights(parts, rails, ground)
    const ids = new Map()
    let seq = 0
    const idOf = n => { let i = ids.get(n); if (i === undefined) ids.set(n, i = seq++); return i }
    for (const part of parts) {
      const A = part.pts[0], Z = part.pts[part.pts.length - 1]
      for (const piece of clipLine(part.pts, B)) {
        const cells = splitAtGrid(piece, TILE)
        let a = piece[0] === A ? idOf(part.a) : seq++
        cells.forEach((p, k) => {
          const last = k === cells.length - 1, b = last ? (piece[piece.length - 1] === Z ? idOf(part.b) : seq++) : seq++
          const t = tile((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2)
          t.roads.push({ a, b, cls: part.cls, name: part.name, ref: part.ref, flags: part.flags, lanes: part.lanes, layer: part.layer, pts: p })
          stats.roads++
          for (let j = 1; j < p.length; j++) stats.roadKm += Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]) / 1000
          a = b
        })
      }
    }
    stats.nodes = seq
    log(`roads: ${stats.roads} segments, ${stats.roadKm.toFixed(0)} km`)
  }

  roads()

  // ---------- lines ----------
  const line = (kind, pts, o) => {
    for (const piece of clipLine(simplify(pts, .5), B)) for (const p of splitAtGrid(piece, TILE)) {
      const t = tile((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2);
      (t.lines[kind] ||= []).push({ ...o, pts: p }); stats.lines++
    }
  }
  for (const e of elements) {
    if (e.type !== 'way' || !e.geometry) continue
    const t = tags(e), fl = (t.bridge && t.bridge !== 'no' ? FLAG.bridge : 0) | (t.tunnel && t.tunnel !== 'no' ? FLAG.tunnel : 0)
    if (t.railway === 'rail') line('rail', P(e.geometry), { flags: fl, name: t.service || '' })
    else if (t.waterway === 'river' || t.waterway === 'stream') line('river', P(e.geometry), { flags: fl, name: nameOf(t), width: parseFloat(t.width) || (t.waterway === 'river' ? 12 : 2) })
    else if (t.man_made === 'pier' && !closed(e.geometry)) line('pier', P(e.geometry), { flags: 0, name: nameOf(t), width: parseFloat(t.width) || 2.5 })
    else if (t.aeroway === 'runway' || t.aeroway === 'taxiway') line(t.aeroway, P(e.geometry), { flags: 0, name: t.ref || '', width: parseFloat(t.width) || (t.aeroway === 'runway' ? 30 : 12) })
  }

  // ---------- places ----------
  const places = []
  for (const e of elements) {
    const t = tags(e)
    if (e.type !== 'node' || !t.place || !nameOf(t)) continue
    const [x, z] = project(B, e.lat, e.lon)
    if (inBoard(x, z)) places.push({ name: nameOf(t), fi: t['name:fi'] || t.name || '', kind: t.place, x: Math.round(x), z: Math.round(z) })
  }

  // tiles that are nothing but open sea are not written: the meta lists them
  const allSea = []
  for (const [k, t] of tiles) {
    const kinds = Object.keys(t.areas)
    if (t.roads.length || t.buildings.length || Object.keys(t.lines).length || kinds.length !== 1 || kinds[0] !== 'sea') continue
    const s = t.areas.sea
    if (s.length === 1 && s[0].length === 1 && Math.abs(ringArea(s[0][0]) - TILE * TILE) < 1) { allSea.push(k); tiles.delete(k) }
  }
  return { tiles, places, named, allSea, stats }
}

// the polygons of a multipolygon relation, each [outer, hole, …], projected
function polygonsOf(e, P) {
  const mem = r => (e.members || []).filter(m => m.type === 'way' && (m.role || 'outer') === r && m.geometry?.length > 1).map(m => P(m.geometry.filter(Boolean)))
  return multipolygon(mem('outer'), mem('inner'))
}
