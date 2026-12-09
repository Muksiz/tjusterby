// The realistic-scale map's buildings as shapes (issue #89): a tile's footprints become walls and roofs, plain arrays
// of triangles. What a building looks like comes from its kind, its size and the land it stands on, and from a number
// made of its place, so it is the same every time. No DOM, no three.js.
import { ringArea, centroid, inRings } from './poly.js'

// what a building is built as: [name, floor height]
export const LOOKS = ['shed', 'house', 'block', 'hall', 'shop', 'tank', 'church', 'public']
const HALL = new Set(['industrial', 'warehouse', 'farm_auxiliary', 'barn', 'stable', 'riding_hall', 'greenhouse', 'service', 'construction', 'sports_centre'])
const SHOP = new Set(['commercial', 'retail', 'office', 'hotel', 'supermarket'])
const SMALL = new Set(['shed', 'garage', 'carport', 'hut', 'outbuilding', 'canopy', 'roof'])
const HOUSE = new Set(['house', 'detached', 'semidetached_house', 'terrace', 'residential'])
const PUBLIC = new Set(['school', 'kindergarten', 'hospital', 'civic', 'public', 'fire_station', 'train_station'])
const TANK = new Set(['storage_tank', 'silo', 'water_tower', 'chimney', 'tower'])
const CHURCH = new Set(['church', 'chapel', 'cathedral'])

// a steady number 0…1 from a place (and a salt): the same building always looks the same
export function hash(x, z, salt = 0) {
  let h = (Math.round(x * 10) * 73856093) ^ (Math.round(z * 10) * 19349663) ^ (salt * 83492791)
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16
  return (h >>> 0) / 4294967296
}

// the land a point stands on: the first of `kinds` whose area in the tile holds it
export function landAt(tile, x, z, kinds = ['ind', 'com', 'res', 'yard', 'farm']) {
  for (const k of kinds) for (const poly of tile.areas[k] || []) if (inRings(poly, x, z)) return k
  return ''
}

// what a building is built as, and how tall: { look, h (walls), roof: 'gable' | 'flat' | 'steep' }
export function lookOf(b, land = '') {
  const A = ringArea(b.pts), [cx, cz] = centroid(b.pts), r = hash(cx, cz, 1), k = b.kind
  let look
  if (TANK.has(k)) look = 'tank'
  else if (CHURCH.has(k)) look = 'church'
  else if (SMALL.has(k) || A < 32) look = 'shed'
  else if (PUBLIC.has(k)) look = 'public'
  else if (SHOP.has(k)) look = 'shop'
  else if (HALL.has(k)) look = 'hall'
  else if (k === 'apartments' || k === 'dormitory') look = 'block'
  else if (HOUSE.has(k) && A < 420) look = 'house'
  else if (land === 'ind') look = 'hall'
  else if (land === 'com') look = A > 300 ? 'shop' : 'house'
  else if (A < 300) look = 'house'
  else if (land === 'res') look = A > 420 ? 'block' : 'house'
  else if (land === 'farm' || land === 'yard' || land === '') look = A > 500 ? 'hall' : 'house'
  else look = 'block'
  let floors = b.levels
  if (!floors) floors = look === 'house' ? (r < .45 ? 1 : 2) : look === 'block' ? 3 + Math.floor(r * 3) : look === 'public' ? 2 : 1
  let h = b.height
  if (!h) {
    if (look === 'shed') h = 2.4 + r * .6
    else if (look === 'house') h = floors * 2.9 + .4
    else if (look === 'block' || look === 'public') h = floors * 3.1 + .6
    else if (look === 'shop') h = Math.max(floors * 3.6, 5.5) + r
    else if (look === 'hall') h = b.levels ? floors * 4 : Math.min(12, 5 + Math.sqrt(A) * .08 + r * 2)
    else if (look === 'tank') h = k === 'chimney' ? 60 : k === 'water_tower' || k === 'tower' ? 28 : k === 'silo' ? 16 : Math.max(6, Math.min(22, Math.sqrt(A) * .55))
    else if (look === 'church') h = k === 'chapel' ? 6 : 11
  }
  const roof = look === 'church' ? 'steep' : look === 'house' || look === 'shed' || (look === 'hall' && A < 900) ? 'gable' : 'flat'
  return { look, h, roof, floors, area: A, r }
}

// colours [r, g, b] 0…1: walls by look (picked by the building's own number), roofs
const C = (...hex) => hex.map(h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255])
export const WALLS = {
  shed: C(0x8a3a2e, 0x7a4a36, 0x9c9488, 0x6e5a48, 0xb8b0a0),
  house: C(0x9a3b2c, 0xe2cf8e, 0xeae6dc, 0xb9cbd6, 0xc9b79a, 0x8fa48a, 0xd8d2c4, 0xa85a3c, 0xdcc9a2),
  block: C(0xd9d0bf, 0xc9b9a0, 0xb8a99a, 0xcfc8c0, 0xb46a4e, 0xe0d6c2, 0xa9b0b4),
  hall: C(0xb8bcc0, 0xa9b4be, 0xc8c4b8, 0x8f9aa2, 0xd0d2d0, 0x9a3b2c),
  shop: C(0xd4d0c8, 0xc0c4c8, 0xe0dcd0, 0xb0b6ba),
  public: C(0xd8c8a8, 0xc9b9a0, 0xb46a4e, 0xe4dccc),
  tank: C(0xe6e6e2, 0xdcdcd6, 0xcfd2d2),
  church: C(0xe6e0d2, 0xd8d0c0),
}
export const ROOFS = { gable: C(0x3a3a3e, 0x4a4648, 0x7a3a30, 0x5a4a44, 0x2e3438), flat: C(0x5a5c60, 0x66686a, 0x4e5054), steep: C(0x3a3d40, 0x54604e) }
const pick = (list, r) => list[Math.floor(r * list.length) % list.length]

// the smallest rectangle round a ring that lies along one of its sides: { c: [x, z], u: [x, z] (its long way), a, b (half its length and width), fill }
export function boxOf(R) {
  let best = null
  for (let i = 0; i < R.length; i++) {
    const p = R[i], q = R[(i + 1) % R.length], L = Math.hypot(q[0] - p[0], q[1] - p[1])
    if (L < .5) continue
    const ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity
    for (const [x, z] of R) { const s = x * ux + z * uz, t = -x * uz + z * ux; a0 = Math.min(a0, s); a1 = Math.max(a1, s); b0 = Math.min(b0, t); b1 = Math.max(b1, t) }
    const area = (a1 - a0) * (b1 - b0)
    if (!best || area < best.area) best = { area, ux, uz, a0, a1, b0, b1 }
  }
  if (!best) return null
  let { ux, uz, a0, a1, b0, b1 } = best
  const s = (a0 + a1) / 2, t = (b0 + b1) / 2, c = [s * ux - t * uz, s * uz + t * ux]
  let a = (a1 - a0) / 2, b = (b1 - b0) / 2
  if (b > a) { [a, b] = [b, a]; [ux, uz] = [-uz, ux] }
  return { c, u: [ux, uz], a, b, fill: ringArea(R) / best.area }
}

// a simple ring cut into triangles (ear clipping): [[i, j, k], …] indices into R
export function triangulate(R) {
  const n = R.length, out = []
  if (n < 3) return out
  let s = 0
  for (let i = 0; i < n; i++) { const p = R[i], q = R[(i + 1) % n]; s += p[0] * q[1] - q[0] * p[1] }
  const V = [...R.keys()]
  if (s < 0) V.reverse()
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
  let guard = n * n
  while (V.length > 3 && guard-- > 0) {
    let cut = false
    for (let i = 0; i < V.length; i++) {
      const ia = V[(i + V.length - 1) % V.length], ib = V[i], ic = V[(i + 1) % V.length], a = R[ia], b = R[ib], c = R[ic]
      if (cross(a, b, c) <= 1e-9) continue
      let ear = true
      for (const j of V) {
        if (j === ia || j === ib || j === ic) continue
        const p = R[j]
        if (cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0) { ear = false; break }
      }
      if (!ear) continue
      out.push([ia, ib, ic]); V.splice(i, 1); cut = true
      break
    }
    if (!cut) V.splice(0, 1) // (a ring that folds over itself: drop a point and go on)
  }
  if (V.length === 3) out.push([V[0], V[1], V[2]])
  return out
}

// A tile's buildings as triangles: { pos, col, idx, list: [{ b, look, h, base, top, c: [x, z] }] }.
// groundAt(x, z): the ground as drawn.
export function tileBuildings(tile, groundAt = () => 0) {
  const pos = [], col = [], idx = [], list = []
  const tri = (a, b, c, k) => { const i = pos.length / 3; pos.push(...a, ...b, ...c); for (let j = 0; j < 3; j++) col.push(k[0], k[1], k[2]); idx.push(i, i + 1, i + 2) }
  const quad = (a, b, c, d, k) => { tri(a, b, c, k); tri(a, c, d, k) }
  const shade = (k, f) => [k[0] * f, k[1] * f, k[2] * f]
  for (const b of tile.buildings) {
    const [cx, cz] = centroid(b.pts), L = lookOf(b, landAt(tile, cx, cz))
    let R = b.pts, box = null
    if (L.roof !== 'flat') {
      box = boxOf(R)
      // a pitched roof needs a footprint near enough a rectangle, and not too deep
      if (!box || box.fill < .72 || box.b > 9 || box.b < .8) { L.roof = 'flat'; box = null }
      else { const { c, u, a, b: w } = box, n = [-u[1], u[0]]; R = [[-a, -w], [a, -w], [a, w], [-a, w]].map(([s, t]) => [c[0] + u[0] * s + n[0] * t, c[1] + u[1] * s + n[1] * t]) }
    }
    let g0 = Infinity, g1 = -Infinity
    for (const [x, z] of R) { const g = groundAt(x, z); g0 = Math.min(g0, g); g1 = Math.max(g1, g) }
    const base = g0 - .4, top = Math.max(g1, g0 + .1) + L.h
    const wall = pick(WALLS[L.look], L.r), roof = pick(ROOFS[L.roof], hash(cx, cz, 2))
    // walls (the ring anticlockwise seen from above, so the faces look out; either way they are drawn two-sided)
    for (let i = 0; i < R.length; i++) {
      const p = R[i], q = R[(i + 1) % R.length]
      // (each wall a little lighter or darker by the way it faces, so the corners show without the sun)
      const f = .9 + .1 * Math.abs((q[0] - p[0]) / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1))
      quad([p[0], base, p[1]], [q[0], base, q[1]], [q[0], top, q[1]], [p[0], top, p[1]], shade(wall, f))
    }
    if (box) {
      // a ridge along the long way, a third of the width high (a church's steeper), the eaves a little out
      const { c, u, a, b: w } = box, n = [-u[1], u[0]], rise = w * (L.roof === 'steep' ? 1.3 : .62), e = Math.min(.45, w * .2)
      const P = (s, t, y) => [c[0] + u[0] * s + n[0] * t, y, c[1] + u[1] * s + n[1] * t]
      const drop = e * rise / w
      quad(P(-a - e, -w - e, top - drop), P(a + e, -w - e, top - drop), P(a + e, 0, top + rise), P(-a - e, 0, top + rise), roof)
      quad(P(a + e, w + e, top - drop), P(-a - e, w + e, top - drop), P(-a - e, 0, top + rise), P(a + e, 0, top + rise), shade(roof, .88))
      tri(P(-a, -w, top), P(-a, w, top), P(-a, 0, top + rise), wall); tri(P(a, w, top), P(a, -w, top), P(a, 0, top + rise), wall)
      list.push({ b, ...L, base, top: top + rise, c: [cx, cz] })
    } else {
      for (const [i, j, k] of triangulate(R)) tri([R[i][0], top, R[i][1]], [R[k][0], top, R[k][1]], [R[j][0], top, R[j][1]], L.look === 'tank' ? shade(wall, .92) : roof)
      list.push({ b, ...L, base, top, c: [cx, cz] })
    }
  }
  return { pos, col, idx, list }
}
