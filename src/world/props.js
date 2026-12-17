// The old board's smaller props on the map (issue #183): where the boulders lie, the red storehouses
// (strandbodar) on Borgå å's bank below the cathedral, Old Porvoo's historic quarter and hilltop cathedral
// placement, and the road signs. No DOM, no three.js: places.js and scenery.js draw them.
import { rng } from './geo.js'

// Enlarged Borgå Cathedral placement up on the open Kirkkokallio hilltop in Old Porvoo, overlooking the river,
// with its ornate red-brick west gable facing WSW and its detached bell tower to the SW.
export const CATHEDRAL_HILL = [1762, 244, .35]
export const BELL_TOWER_OFFSET = [-31, 19]
export const OLD_PORVOO_ZONE = { x: 1754, z: 265, r: 76 }

// World [x, z] of a local (lx, lz) offset on a landmark placed at [cx, cz, a]
export function localToWorld([cx, cz, a], lx, lz) {
  const c = Math.cos(a), s = Math.sin(a)
  return [cx + lx * c + lz * s, cz - lx * s + lz * c]
}

// Clearance circles [{ x, z, r }] covering the enlarged cathedral nave/annexes, west portal forecourt, and separate bell tower
export function cathedralClearances(site) {
  if (!site) return []
  const [bx, bz] = localToWorld(site, BELL_TOWER_OFFSET[0], BELL_TOWER_OFFSET[1])
  const [fx, fz] = localToWorld(site, -26, 2)
  return [
    { x: site[0], z: site[1], r: 26 },
    { x: fx, z: fz, r: 12 },
    { x: bx, z: bz, r: 10 },
  ]
}

const OLD_WALLS = [0xdca644, 0x9a2e23, 0xe7cc74, 0xc45c3c, 0xede3cb, 0x8c9e82, 0xd49284, 0xd8c39b]
const OLD_ROOFS = [0x303439, 0x6b352a, 0x3f454b, 0x2c2a29, 0x485e55]

// Plan the historic Old Porvoo (Gamla Borgå) buildings around Cathedral Hill:
// - Removes any map houses colliding with the moved, enlarged cathedral or its bell tower
// - Converts map houses (including modern flat-roofed concrete blocks) inside OLD_PORVOO_ZONE into authentic
//   18th/19th-century Old Porvoo wooden townhouses and burgher mansions (leaving riverfront strandbodar alone)
// - Places Lilla kyrkan (Pikkukirkko, the 1740 red wooden chapel) beside the cathedral and fills cozy wooden
//   Old Porvoo houses along the slopes around Cathedral Hill where roads, water and footprints allow.
export function planOldPorvoo({
  site,
  houses = [],
  stores = [],
  water = () => false,
  roadD = () => 99,
  railD = () => 99,
  ok = () => true,
  zone = OLD_PORVOO_ZONE,
  seed = 17,
}) {
  const r = rng(seed)
  const clears = cathedralClearances(site)
  const gone = new Set()
  const oldHouses = []
  const storeSet = new Set(stores)

  const hitsCathedral = (x, z, rad) => clears.some(c => Math.hypot(c.x - x, c.z - z) < c.r + rad)
  const inZone = (x, z) => Math.hypot(x - zone.x, z - zone.z) <= zone.r

  // 1. Remove houses colliding with the cathedral/bell tower, and convert houses inside Old Porvoo
  houses.forEach((h, i) => {
    const rad = Math.hypot(h.w, h.d) / 2
    if (hitsCathedral(h.x, h.z, rad + 1.5)) {
      gone.add(i)
      return
    }
    if (storeSet.has(h) || !inZone(h.x, h.z)) return
    // Keep houses on the west side of the river untouched (Old Porvoo is on the east bank)
    if (h.x < 1696 && h.z > 272) return
    gone.add(i)
    if (h.kind === 'block') {
      oldHouses.push({
        style: 'mansion',
        x: h.x, z: h.z,
        w: Math.min(15.5, Math.max(10.5, h.w)),
        d: Math.min(10.0, Math.max(6.8, h.d)),
        h: Math.min(6.2, Math.max(4.9, h.h * .82)),
        a: h.a,
        wall: r.pick(OLD_WALLS),
        roof: r.pick(OLD_ROOFS),
      })
    } else {
      oldHouses.push({
        style: 'townhouse',
        x: h.x, z: h.z,
        w: Math.max(6.2, h.w * 1.05),
        d: Math.max(4.6, h.d * 1.04),
        h: Math.max(3.3, Math.min(4.1, h.h * 1.08)),
        a: h.a,
        wall: h.kind === 'red' ? 0x9a2e23 : r.pick(OLD_WALLS),
        roof: r.pick(OLD_ROOFS),
        rh: h.d * r.range(.56, .66),
      })
    }
  })

  // If wider streets reduced the number of apartment blocks inside Old Porvoo, promote the largest converted
  // townhouses (with room to spare from roads) into burgher mansions so the historic quarter keeps at least 4.
  const mansions = oldHouses.filter(h => h.style === 'mansion').length
  if (mansions < 4) {
    const cands = oldHouses.filter(h => h.style === 'townhouse' && roadD(h.x, h.z) > 6.5)
      .sort((a, b) => b.w * b.d - a.w * a.d)
    for (const m of cands.slice(0, 4 - mansions)) {
      m.style = 'mansion'
      m.w = Math.min(13.5, Math.max(9.5, m.w))
      m.d = Math.min(8.5, Math.max(6.2, m.d))
      m.h = Math.min(5.8, Math.max(4.9, m.h * 1.25))
      delete m.rh
    }
  }

  // Track occupied footprints (remaining map houses + converted Old Porvoo houses + riverfront stores)
  const placed = []
  houses.forEach((h, i) => {
    if (!gone.has(i)) placed.push({ x: h.x, z: h.z, r: Math.hypot(h.w, h.d) / 2 })
  })
  for (const h of oldHouses) placed.push({ x: h.x, z: h.z, r: Math.hypot(h.w, h.d) / 2 })
  for (const s of stores) placed.push({ x: s.x, z: s.z, r: Math.hypot(s.w, s.d) / 2 })

  const canPlace = (x, z, w, d, a, gap = 2.6) => {
    const rad = Math.hypot(w, d) / 2
    if (hitsCathedral(x, z, rad + 1.5)) return false
    if (!ok(x, z, rad)) return false
    if (railD(x, z) < 10 + rad) return false
    if (roadD(x, z) < 3.6 + rad * .75) return false
    const c = Math.cos(a), s = Math.sin(a)
    for (const [u, v] of [[0, 0], [-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) {
      const px = x + u * w * c + v * d * s, pz = z - u * w * s + v * d * c
      if (water(px, pz) || roadD(px, pz) < 2.8) return false
    }
    for (const p of placed) if (Math.hypot(p.x - x, p.z - z) < p.r + rad + gap) return false
    return true
  }

  // 2. Place Lilla kyrkan (Pikkukirkko, 1740 red wooden chapel) beside the cathedral courtyard
  if (site) {
    const chapelCandidates = [
      [-18, -32], [-28, -26], [-34, -14], [12, 34], [28, 24],
    ]
    for (const [lx, lz] of chapelCandidates) {
      const [cx, cz] = localToWorld(site, lx, lz)
      const cw = 11.5, cd = 6.8, ca = site[2]
      if (canPlace(cx, cz, cw, cd, ca, 2.2)) {
        oldHouses.push({ style: 'chapel', x: +cx.toFixed(2), z: +cz.toFixed(2), w: cw, d: cd, h: 4.8, a: ca, wall: 0x9b2c22, roof: 0x2d3035 })
        placed.push({ x: cx, z: cz, r: Math.hypot(cw, cd) / 2 })
        break
      }
    }
  }

  // 3. Fill cozy Old Porvoo wooden townhouses along the slopes around Cathedral Hill & lower Old Porvoo lanes
  const baseA = site ? site[2] : .35
  const rings = [
    // Hillside ring framing Cathedral Hill, Lilla kyrkan & the bell tower
    { r0: 34, r1: 52, n: 26, cx: site?.[0] ?? zone.x, cz: site?.[1] ?? zone.z },
    // Outer historic Old Porvoo slopes toward the riverfront & surrounding streets
    { r0: 48, r1: 72, n: 32, cx: site?.[0] ?? zone.x, cz: site?.[1] ?? zone.z },
    // Lower Old Porvoo bank below the bell tower (where the old small church model stood)
    { r0: 8, r1: 30, n: 16, cx: 1732, cz: 292 },
  ]
  for (const ring of rings) {
    for (let i = 0; i < ring.n; i++) {
      const ang = (i / ring.n) * Math.PI * 2 + r.range(-.18, .18)
      const dist = r.range(ring.r0, ring.r1)
      const x = ring.cx + Math.cos(ang) * dist
      const z = ring.cz + Math.sin(ang) * dist
      if (!inZone(x, z) || x < 1702) continue
      const isLarger = r() < .24
      const w = isLarger ? r.range(8.2, 10.0) : r.range(6.2, 7.8)
      const d = isLarger ? r.range(5.4, 6.2) : r.range(4.5, 5.4)
      const h = isLarger ? r.range(3.8, 4.5) : r.range(3.2, 3.8)
      const a = baseA + (r() < .5 ? 0 : Math.PI / 2) + r.range(-.14, .14)
      if (!canPlace(x, z, w, d, a, 2.5)) continue
      oldHouses.push({
        style: 'townhouse',
        x: +x.toFixed(2), z: +z.toFixed(2),
        w: +w.toFixed(2), d: +d.toFixed(2), h: +h.toFixed(2),
        a: +a.toFixed(3),
        wall: r.pick(OLD_WALLS),
        roof: r.pick(OLD_ROOFS),
        rh: +(d * r.range(.56, .66)).toFixed(2),
      })
      placed.push({ x, z, r: Math.hypot(w, d) / 2 })
    }
  }

  return { oldHouses, gone, clears }
}

// Boulders along the shore and in the woods, as the board scatters them (world/nature.js): rect, the board; sdf(x, z),
// how far from the water (negative in it); roadD, railD; free(x, z), nothing built or placed there (houses, the game's
// places, the airport plot, the car parks); field(x, z), a farm field. n: at most so many. Returns [{ x, z, s, a, sq, c }]
// (s: size, a: turn, sq: how squashed, c: which grey, rock.js ROCK).
export function planRocks(rect, { sdf, roadD, railD, free, field }, { n = 1500, seed = 31 } = {}) {
  const r = rng(seed), rocks = []
  for (let i = 0; i < n * 10 && rocks.length < n; i++) {
    const x = r.range(rect.x0 + 4, rect.x1 - 4), z = r.range(rect.z0 + 4, rect.z1 - 4), sd = sdf(x, z)
    const shore = sd > -3 && sd < 5, woods = sd > 8 && r() < .1
    if (!(shore || woods) || roadD(x, z) < 3 || railD(x, z) < 8 || !free(x, z) || field(x, z)) continue
    rocks.push({ x, z, s: r.range(.6, shore ? 2.2 : 1.4), a: r() * 6, sq: r.range(.5, .8), c: Math.floor(r() * 4) })
  }
  return rocks
}

// A storehouse's footprint and look (the board's, world/towns.js: kind 'red', its long side along the river)
export const STORE = { w: 6.4, d: 8.6, h: 5.4, rh: 4.2 }
const ROOFS = [0x4a4645, 0x5a3a32, 0x3f4446]

// The red storehouses on the river's east bank, in a row from z0 to z1 (every STORE.d, a little gap between): at each,
// the river looked for within `reach` of where the last was found (x0 to start), and the storehouse set on the first
// dry ground east of it. water(x, z); ok(x, z, r): room for a building of radius r there (no road, rail, place).
// houses: the map's ([{ kind, x, z, w, d }]): a small house on the bank where a storehouse goes gives way to it (they
// are the storehouses there, as the map has them, but drawn as any house); a block of flats keeps its place.
// Returns { stores: [{ kind: 'red', style: 'storehouse', x, z, w, d, h, a, wall, roof, rh }],
// gone: the indices of the houses they replace }.
export function shoreStores({ water, ok, x0, z0, z1, houses = [], reach = 24, step = STORE.d + .4, seed = 5 }) {
  const r = rng(seed), stores = [], gone = new Set(), R = Math.hypot(STORE.w, STORE.d) / 2
  const dry = (x, z) => [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].every(([u, v]) => !water(x + u * STORE.w / 2, z + v * STORE.d / 2))
  const under = (x, z) => houses.map((o, i) => [o, i]).filter(([o]) => Math.hypot(o.x - x, o.z - z) < R + Math.max(o.w, o.d) / 2 + 1)
  let xc = x0
  for (let z = z0; z <= z1; z += step) {
    // the river's east bank: the east-most water near the last one found, on a run of water from there
    let east = null
    for (let x = xc - reach; x <= xc + reach; x += .5) if (water(x, z)) east = x
    if (east == null) continue
    xc = east
    // the first spot clear of the water east of it, right on the bank
    let x = east + STORE.w / 2 + .5
    while (x < east + 14 && !dry(x, z)) x += .5
    if (!dry(x, z) || !ok(x, z, R)) continue
    const hit = under(x, z)
    if (hit.some(([o]) => o.kind === 'block')) continue
    for (const [, i] of hit) gone.add(i)
    // Keep the projecting eaves within each store's half of the .4-unit gap.
    stores.push({ kind: 'red', style: 'storehouse', x, z, w: STORE.w, d: STORE.d, h: STORE.h, a: r.range(-.008, .008), wall: 0xa33326, roof: r.pick(ROOFS), rh: STORE.rh })
  }
  return { stores, gone }
}

// The road signs (data.js SIGNS: [text, x, z, a, kind], on the old board; kind 'e18' the green motorway shield): each
// beside the nearest road of its kind to where the board has it (at: the old board's point on this map), turned to face
// along that road, nudged off the carriageway and the railway. roads: [{ kind, line, w }]; roadD, railD. Returns
// [{ text, x, z, a, kind }] (a: rotation.y of a sign whose face looks along +z).
export function placeSigns(signs, roads, { at, roadD, railD, reach = 120, houses = [] }) {
  const out = []
  for (const [text, ox, oz, , kind] of signs) {
    const [px, pz] = at(ox, oz)
    let best = null
    for (const rd of roads) {
      if (kind === 'e18' ? rd.kind !== 'e18' : rd.kind === 'e18') continue
      const P = rd.line
      for (let i = 1; i < P.length; i++) {
        const [ax, az] = P[i - 1], [bx, bz] = P[i], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz
        if (!l2) continue
        const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)), qx = ax + dx * t, qz = az + dz * t, d = Math.hypot(px - qx, pz - qz)
        if (d < reach && (!best || d < best.d)) best = { d, qx, qz, dx, dz, line: P, hw: (rd.w ?? 6) / 2 }
      }
    }
    if (!best) continue
    const l = Math.hypot(best.dx, best.dz), tx = best.dx / l, tz = best.dz / l
    // (on the side of the road the board has it, or the right-hand side)
    let nx = -tz, nz = tx
    if ((px - best.qx) * nx + (pz - best.qz) * nz < 0) { nx = -nx; nz = -nz }
    let x = best.qx + nx * (best.hw + 4), z = best.qz + nz * (best.hw + 4)
    for (let k = 0; k < 40 && (roadD(x, z) < 2.5 || railD(x, z) < 9); k++) { x += nx; z += nz }
    // Keep the entire panel clear of roofs and porches. If blocked, follow the
    // same road to the nearest free verge, facing along its local tangent.
    const half = kind === 'e18' ? 3 : 4
    const blocked = (x, z) => houses.some(h => Math.hypot(x - h.x, z - h.z) < half + Math.hypot(h.w, h.d) / 2 + 1)
    let a = Math.atan2(tx, tz)
    if (blocked(x, z)) {
      let cost = Infinity
      for (let i = 1; i < best.line.length; i++) {
        const [u, v] = best.line[i], [u0, v0] = best.line[i - 1]
        const d = Math.hypot(u - best.qx, v - best.qz)
        if (d > 40 || d >= cost) continue
        const angle = Math.atan2(u - u0, v - v0), c = Math.cos(angle), s = Math.sin(angle)
        const side = c * nx - s * nz > 0 ? 1 : -1
        for (const sign of [side, -side]) {
          const score = d + (sign === side ? 0 : 10), off = sign * (best.hw + half + 1)
          const bx = u + off * c, bz = v - off * s
          if (score >= cost || roadD(bx, bz) < half || railD(bx, bz) < 9 || blocked(bx, bz)) continue
          cost = score; x = bx; z = bz; a = angle
        }
      }
      if (!Number.isFinite(cost)) continue
    }
    out.push({ text, x, z, a, kind })
  }
  return out
}

// Borgå torg, filling the city block bounded by Fredsgatan, Mannerheimgatan,
// Sibeliusbulevarden and Alexandersgatan.
export const MARKET = { site: [1806.7, 324.4, .441], w: 72, d: 42 }

// Whether world point (x, z) lies inside the Borgå torg lot (expanded by pad)
export function onMarket(x, z, pad = 0) {
  const [cx, cz, a] = MARKET.site
  const c = Math.cos(a), s = Math.sin(a)
  const dx = x - cx, dz = z - cz
  const lx = dx * c - dz * s, lz = dx * s + dz * c
  return Math.abs(lx) <= MARKET.w / 2 + pad && Math.abs(lz) <= MARKET.d / 2 + pad
}

// Tiled keep-out cells covering the Borgå torg lot for houseGrid (trees, rocks, site proximity)
export function marketCells(step = 8) {
  const out = [], hw = MARKET.w / 2, hd = MARKET.d / 2
  for (let u = -hw + step / 2; u <= hw - step / 2 + .01; u += step) {
    for (let v = -hd + step / 2; v <= hd - step / 2 + .01; v += step) {
      const [x, z] = localToWorld(MARKET.site, u, v)
      out.push({ x, z, w: step * 1.15, d: step * 1.15 })
    }
  }
  return out
}

export function marketFloor(height) {
  return height(MARKET.site[0], MARKET.site[1])
}

// Local terrain elevation relative to marketFloor(height) for terrain-draped market geometry
export function marketGround(height) {
  const base = marketFloor(height)
  return (lx, lz) => height(...localToWorld(MARKET.site, lx, lz)) - base
}
