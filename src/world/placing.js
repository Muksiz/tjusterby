// Where what the player buys can stand (src/tycoon/placed.js keeps where it does): room on the ground for a building, a
// field for a tractor, and a road for what drives on it. Each answer is
// { at: { x, z, a }, bad }, where it would stand with the pointer at (x, z), and why it can't (null: it can).
// placetool.js shows it and index.js gives the map's side of it. No DOM, no three.js.
import { KINDS } from '../tycoon/placed.js'
import { shapeD } from './stands.js'
import { inside, roomOn } from './cropplan.js'
import { villageAt } from '../tycoon/villages.js'

// between the points asked about under a building, and how far off it keeps from a road's edge, a small road's, the
// railway's middle and everything else
const STEP = 3, ROAD = 1.5, LANE = 1, RAIL = 8, GAP = 1.2
// how much ground may be cut away or filled under it (settle.js MOST: more would leave it hanging)
export const STEEP = 2.8
// how near the pointer must be to a road, and how many places are tried for a building put down at random
const SNAP = 60, TRIES = 500
export const WHY = {
  edge: 'Utanför kartan', dark: 'Inte öppet än', water: 'Vatten', road: 'Väg i vägen', rail: 'Järnväg i vägen', taken: 'Upptaget',
  steep: 'För brant', field: 'Bara på en åker', worked: 'Åkern är full', way: 'Bara på vägen', village: 'Ingen by i närheten',
}

// the ground a thing of kind takes at (x, z) turned a, as a shape (stands.js); null for what takes none
export const groundOf = (kind, x, z, a = 0) => KINDS[kind]?.w ? { x, z, a, w: KINDS[kind].w, d: KINDS[kind].d } : null

// map: { rect, height(x, z), water(x, z), roadD, laneD, railD, dark(x, z), free(x, z, pad): nothing of the map's own, nor a tilled field, within pad,
//   fields: () the fields a tractor can work ([{ f }], cropplan.js), ways: kind → [Path] }
// things(): what stands now (placed.js)
export function createPlacing({ map, things }) {
  function room(kind, x, z, a) {
    // (a party is held for the village it is by)
    if (KINDS[kind].village && !villageAt(x, z)) return WHY.village
    const { w, d } = KINDS[kind], c = Math.cos(a), s = Math.sin(a), R = map.rect, nu = Math.max(1, Math.ceil(w / STEP)), nv = Math.max(1, Math.ceil(d / STEP)), reach = Math.hypot(w, d) / 2
    const by = []
    for (const t of things()) { const g = groundOf(t.kind, t.x, t.z, t.a); if (g && Math.hypot(t.x - x, t.z - z) < reach + Math.hypot(g.w, g.d) / 2 + GAP) by.push(g) }
    let y0 = Infinity, y1 = -Infinity
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = (i / nu - .5) * w, v = (j / nv - .5) * d, px = x + u * c + v * s, pz = z - u * s + v * c
      if (px < R.x0 + 6 || pz < R.z0 + 6 || px > R.x1 - 6 || pz > R.z1 - 6) return WHY.edge
      if (map.dark(px, pz)) return WHY.dark
      if (map.water(px, pz)) return WHY.water
      if (map.roadD(px, pz) < ROAD || map.laneD(px, pz) < LANE) return WHY.road
      if (map.railD(px, pz) < RAIL) return WHY.rail
      if (!map.free(px, pz, GAP)) return WHY.taken
      for (const g of by) if (shapeD(g, px, pz) < GAP) return WHY.taken
      const y = map.height(px, pz)
      y0 = Math.min(y0, y); y1 = Math.max(y1, y)
    }
    return y1 - y0 > STEEP * 2 ? WHY.steep : null
  }
  const fieldAt = (x, z) => map.fields().find(q => inside(q.f, x, z)) ?? null
  const worked = q => things().filter(t => KINDS[t.kind]?.on === 'field' && !t.auto && inside(q.f, t.x, t.z)).length >= roomOn(q.f)
  // what the pointer is on: the field there, if there is room for one more tractor on it
  function field(x, z) {
    const q = fieldAt(x, z), at = { x, z, a: 0 }
    if (!q) return { at, bad: WHY.field }
    if (map.dark(x, z)) return { at, bad: WHY.dark, field: q }
    return { at, field: q, bad: worked(q) ? WHY.worked : null }
  }
  // the fields a tractor can be put on now
  const openFields = kind => KINDS[kind].on === 'field' ? map.fields().filter(q => !map.dark(q.f.x, q.f.z) && !worked(q)) : []
  // the nearest point of its kind's ways, turned as it drives (three.js: local +x ahead)
  const points = {}
  function pointsOf(kind) {
    return points[kind] ??= (map.ways[kind]?.() ?? []).flatMap(P => { const out = []; for (let s = 2; s < P.len; s += 5) { const p = P.at(s), d = P.dir(s); out.push([p[0], p[2], Math.atan2(-d[1], d[0]), P, s]) } return out })
  }
  function way(kind, x, z) {
    let best = null, bd = SNAP
    for (const p of pointsOf(kind)) { const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd && !map.dark(p[0], p[1])) { bd = d; best = p } }
    return best ? { at: { x: best[0], z: best[1], a: best[2] }, bad: null, way: best[3], s: best[4] } : { at: { x, z, a: 0 }, bad: WHY.way }
  }
  // the turn that faces a building (local +z) to the road beside it, or null where there is none near
  function facing(kind, x, z) {
    const r = Math.min(KINDS[kind].w, KINDS[kind].d) / 2 + 4
    let best = null, bd = 11
    for (let k = 0; k < 24; k++) {
      const t = k / 24 * Math.PI * 2, px = x + Math.sin(t) * r, pz = z + Math.cos(t) * r, d = Math.min(map.roadD(px, pz), map.laneD(px, pz))
      if (d < bd) { bd = d; best = t }
    }
    return best
  }
  // somewhere it can stand, at random: { x, z, a }, or null where none was found
  function somewhere(kind, rnd = Math.random) {
    const K = KINDS[kind], any = l => l[Math.floor(rnd() * l.length)]
    if (K.on === 'field') { const q = any(openFields(kind)); return q ? { x: q.f.x, z: q.f.z, a: 0 } : null }
    if (K.on === 'road' || K.on === 'rail') { const p = any(pointsOf(kind).filter(p => !map.dark(p[0], p[1]))); return p ? { x: p[0], z: p[1], a: p[2] } : null }
    if (K.on !== 'ground') return null
    const { x0, z0, x1, z1 } = map.rect
    for (let i = 0; i < TRIES; i++) {
      const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0), a = facing(kind, x, z) ?? rnd() * Math.PI * 2
      if (!room(kind, x, z, a)) return { x, z, a }
    }
    return null
  }
  return {
    room, fieldAt, openFields, pointsOf, somewhere,
    turns: kind => KINDS[kind].on === 'ground',
    facing: (kind, x, z) => KINDS[kind].w ? facing(kind, x, z) : null,
    // a: a building's turn as the player has it
    at(kind, x, z, { a = 0 } = {}) {
      const K = KINDS[kind]
      if (K.on === 'field') return field(x, z)
      if (K.on === 'road') return way(kind, x, z)
      return { at: { x, z, a }, bad: room(kind, x, z, a) }
    },
  }
}
