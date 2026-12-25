// The old board's smaller props on the map (issue #183): where the boulders lie, the red storehouses
// (strandbodar) on Borgå å's bank below the cathedral, Old Porvoo's historic quarter and hilltop cathedral
// placement, and the road signs. No DOM, no three.js: places.js and scenery.js draw them.
import { overlaps, toWorld } from './footprint.js'
import { OLD_STREETS } from './oldstreets.js'
import { laneIndex } from './lanes.js'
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
  const k = globalThis.__church ?? 1
  const [bx, bz] = localToWorld(site, BELL_TOWER_OFFSET[0] * k, BELL_TOWER_OFFSET[1] * k)
  const [fx, fz] = localToWorld(site, -26 * k, 2 * k)
  return [
    { x: site[0], z: site[1], r: 26 * k },
    { x: fx, z: fz, r: 12 * k },
    { x: bx, z: bz, r: 10 * k },
  ]
}

const OLD_WALLS = [0xdca644, 0x9a2e23, 0xe7cc74, 0xc45c3c, 0xede3cb, 0x8c9e82, 0xd49284, 0xd8c39b]
const OLD_ROOFS = [0x303439, 0x6b352a, 0x3f454b, 0x2c2a29, 0x485e55]

// The baked zone still governs the district styles in rehouse.js. On the main
// board extend the wooden quarter uphill around Rådhustorget and east to the
// next through street. Näse, across the river, keeps its own houses.
export function planOldPorvoo({
  site, houses = [], stores = [], townhall,
  water = () => false, roadD = () => 99, railD = () => 99,
  laneD = laneIndex(OLD_STREETS).dist, ok = () => true,
  zone = OLD_PORVOO_ZONE, seed = 17,
}) {
  const r = rng(seed), clears = cathedralClearances(site), gone = new Set()
  const oldHouses = [], placed = [...stores], plots = []
  const hitsChurch = (x, z, rad) => clears.some(c => Math.hypot(c.x - x, c.z - z) < c.r + rad)
  const inTown = globalThis.__core ?? ((x, z) => (x >= 1696 || z < 272) && (Math.hypot(x - zone.x, z - zone.z) <= zone.r ||
    (x >= 1675 && x <= 1831 && z >= 163 && z <= 282) || (x >= 1730 && x < 1760 && z > 330 && z < 372)))

  houses.forEach((h, i) => {
    if (globalThis.__southOfOld?.(h.x, h.z)) placed.push(h)
    else if (hitsChurch(h.x, h.z, Math.hypot(h.w, h.d) / 2 + 1.5) || inTown(h.x, h.z)) {
      gone.add(i)
      plots.push(h)
    } else if (Math.abs(h.x - zone.x) < 140 && Math.abs(h.z - zone.z) < 140) placed.push(h)
  })

  function fit(b, gap = 1) {
    const { x, z, w, d } = b, rad = Math.hypot(w, d) / 2
    if (hitsChurch(x, z, gap < 1 ? rad * .7 : rad) || roadD(x, z) < 2.5 || railD(x, z) < 8 + rad || water(x, z)) return false
    if (b.style !== 'hall' && !ok(x, z, gap < 1 ? .5 : rad)) return false
    for (const p of placed) {
      if (Math.abs(p.x - x) < 24 && Math.abs(p.z - z) < 24 && overlaps(p, b, gap)) return false
    }
    // Sample both eaves and the middle. A street can bend under a corner
    // even when the centre is well clear.
    for (const u of [-.5, -.25, 0, .25, .5]) for (const v of [-.5, 0, .5]) {
      const [px, pz] = toWorld(b, u * w, v * d)
      if (water(px, pz) || roadD(px, pz) < .7 || laneD(px, pz) < (gap < 1 ? .15 : .45)) return false
    }
    oldHouses.push(b)
    if (b.style === 'chapel') {
      const [cx, cz] = toWorld(b, -1.3, 0)
      placed.push({ ...b, x: cx, z: cz, w: w + 2.6 })
    } else placed.push(b)
    return true
  }

  if (globalThis.__townhall) fit({ style: 'hall', wall: 0xd9896c, roof: 0x39393b, ...globalThis.__townhall }, .3)
  else if (townhall) fit({ style: 'hall', x: townhall[0], z: townhall[1], w: 14.8, d: 7.6, h: 6.6, a: 0, wall: 0xd9896c, roof: 0x39393b })
  if (site && !globalThis.__core) {
    const [x, z] = localToWorld(site, -18, -32)
    fit({ style: 'chapel', x, z, w: 11.5, d: 6.8, h: 4.8, a: site[2], wall: 0x9b2c22, roof: 0x2d3035 })
  }
  // Keep the larger merchant plots where the new streets leave room.
  for (const b of plots) if (b.kind === 'block') {
    fit({ style: 'mansion', x: b.x, z: b.z, a: b.a, w: Math.min(Math.max(9, b.w), 14), d: Math.min(Math.max(6, b.d), 8),
      h: 5.8, wall: r.pick(OLD_WALLS), roof: r.pick(OLD_ROOFS) })
  }

  if (globalThis.__core) {
    // DRAFT: the wooden town house by house along its lanes, wall to wall, and small outbuildings in the yards behind
    const lens = OLD_STREETS.filter(s => !s.square).map(s => ({ ...s, L: s.pts.reduce((a, p, i) => i ? a + Math.hypot(p[0] - s.pts[i - 1][0], p[1] - s.pts[i - 1][1]) : 0, 0) }))
    const on = (P, s) => { let i = 1; for (; i < P.length - 1; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (s <= l) break; s -= l } const [ax, az] = P[i - 1], [bx, bz] = P[i], l = Math.hypot(bx - ax, bz - az), t = s / l; return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, dx: (bx - ax) / l, dz: (bz - az) / l } }
    for (const { pts, w: width, L } of lens) for (const side of [-1, 1]) for (let t = 1; t < L - 3;) {
      const grand = width >= 2 && r() < .07, w = grand ? r.range(6.6, 7.8) : r.range(3.7, 5.2), d = grand ? 4.4 : r.range(3.1, 3.7)
      // (many stand with a gable to the lane, deep into the yard)
      const deep = !grand && r() < .55, W = deep ? r.range(4.6, 5.9) : w, D = deep ? r.range(3.2, 3.8) : d, along = deep ? D : W, into = deep ? W : D
      const p = on(pts, Math.min(L, t + along / 2)), off = side * (width / 2 + into / 2 + r.range(.3, .5)), a = Math.atan2(-p.dz, p.dx) + (side < 0 ? Math.PI : 0)
      const b = { style: grand ? 'mansion' : 'townhouse', w: W, d: D, a: deep ? a + (r() < .5 ? 1 : -1) * Math.PI / 2 : a, x: p.x - p.dz * off, z: p.z + p.dx * off,
        h: grand ? r.range(4.4, 4.9) : r.range(2.6, 3.3), wall: r.pick(OLD_WALLS), roof: r.pick(OLD_ROOFS), street: true }
      t += globalThis.__core(b.x, b.z) && fit(b, .3) ? along + r.range(.25, .45) : .4
    }
    const [cx, cz] = [1745, 275]
    for (let i = 0, n = 0; i < 20000 && n < 130; i++) {
      const x = cx + r.range(-70, 70), z = cz + r.range(-80, 65), w = r.range(2.8, 4), d = r.range(2.5, 3.1)
      if (!globalThis.__core(x, z) || (laneD(x, z) > 6 && r() < .9)) continue
      if (fit({ style: 'townhouse', x, z, w, d, a: site[2] + Math.floor(r() * 4) * Math.PI / 2, h: r.range(2, 2.4), wall: r.pick([0x9a2e23, 0xa33326, 0x8c2a20, 0xc45c3c]), roof: r.pick(OLD_ROOFS) }, .4)) n++
    }
    return { oldHouses, gone, clears }
  }
  // Pack each side from the same corner. The +z facade and its steps face
  // the lane, with the smaller single-storey houses up the side alleys.
  for (const { pts, w: width, square } of OLD_STREETS) {
    if (square) continue
    for (let i = 1; i < pts.length; i++) {
      const [x, z] = pts[i - 1], dx = pts[i][0] - x, dz = pts[i][1] - z
      const len = Math.hypot(dx, dz)
      for (const side of [-1, 1]) {
        const a = Math.atan2(-dz, dx) + (side < 0 ? Math.PI : 0)
        for (let t = 0; t + 6 < len;) {
          const large = width >= 3 && len - t > 11 && r() < .32
          const w = Math.min(len - t, large ? r.range(10.4, 12.6) : r.range(6.4, 9.2))
          const d = large ? 6.5 : r.range(4.4, 5.2)
          const setback = side * ((width + d) / 2 + r.range(.86, 1.16))
          const along = t + w / 2
          const b = { style: large ? 'mansion' : 'townhouse', w, d, a,
            x: x + (dx * along + dz * setback) / len, z: z + (dz * along - dx * setback) / len,
            h: large ? r.range(5.5, 6.2) : r.range(3.35, 4.1),
            wall: r.pick(OLD_WALLS), roof: r.pick(OLD_ROOFS), street: true }
          t += fit(b) ? w + r.range(1.05, 1.6) : 1.5
        }
      }
    }
  }
  // The perimeter also fronts the existing roads beyond the cobbles.
  for (const b of plots) if (b.kind !== 'block') {
    fit({ style: 'townhouse', x: b.x, z: b.z, a: b.a, w: Math.min(b.w, 10), d: Math.min(b.d, 6),
      h: r.range(3.35, 4.1), wall: r.pick(OLD_WALLS), roof: r.pick(OLD_ROOFS) })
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
export const STORE = { w: 6.4, d: 8.6 }
const ROOFS = [0x4a4645, 0x5a3a32, 0x3f4446]

// The loading ends follow the bank. The quay can cantilever over the last
// pixel of water, keeping the buildings in line even at the sharp bend.
// [x, z, turn, depth into bank, width along bank] at game scale.
export const STRANDBODAR = [
  [1680, 266, 1.36, 6, 7.5], [1688, 269.1, 1.56, 6.4, 6.4],
  [1696.5, 270.6, 1.06, 6, 6.8], [1703.8, 277, .61, 5.4, 7.5],
  [1708.8, 284, .61, 5.4, 8.5], [1714, 291.4, .61, 5.2, 8],
  [1720.5, 298, .49, 5.2, 7.1], [1722, 307.6, .05, 6.4, 7.3],
  [1719, 318, .48, 6.4, 8.4],
  // Downstream of Mannerheimgatan
  [1735, 343.2, .53, 6.4, 7.3], [1739.4, 350.6, .53, 7, 8.8],
  [1745, 358.3, .53, 6.4, 7.6], [1748.5, 366, .53, 6, 8.2],
]

// Give the wooden warehouses priority over ordinary houses on the bank.
// On an unsurveyed bank follow the eastern edge of the water from x0.
export function shoreStores({ water, ok, x0, z0, z1, houses = [], reach = 24, step = STORE.d + .4, seed = 5, quay }) {
  const r = rng(seed), stores = [], gone = new Set()
  const plots = quay ?? []
  if (!quay) {
    let xc = x0
    for (let z = z0; z <= z1; z += step) {
      let east = null
      for (let x = xc - reach; x <= xc + reach; x += .5) if (water(x, z)) east = x
      if (east == null) continue
      xc = east
      let x = east + STORE.w / 2 + .5
      const dry = () => [-1, 0, 1].every(v => !water(x - STORE.w / 2, z + v * STORE.d / 2))
      while (x < east + 14 && !dry()) x += .5
      if (dry()) plots.push([x, z, 0, STORE.w, STORE.d])
    }
  }
  for (const [x, z, a, w, d] of plots) {
    const b = { x, z, a, w, d }
    if (!ok(x, z, Math.hypot(w, d) / 2) || water(x, z)) continue
    if (quay && !water(...toWorld(b, -w / 2 - 2, 0))) continue
    const hit = []
    for (let i = 0; i < houses.length; i++) {
      const o = houses[i]
      if (Math.abs(o.x - x) < 24 && Math.abs(o.z - z) < 24 && overlaps(b, o, .65)) hit.push(i)
    }
    if (!quay && hit.some(i => houses[i].kind === 'block')) continue
    for (const i of hit) gone.add(i)
    stores.push({ ...b, kind: 'red', style: 'storehouse', h: r.range(4.5, 5.6),
      wall: r.pick([0xa33326, 0xb93e2e, 0x912d21]), roof: r.pick(ROOFS), rh: d * r.range(.30, .41) })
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

// Local terrain elevation relative to marketFloor(height) for terrain-draped market geometry: the highest ground within
// reach of each point, so neither the paving's own cells nor the terrain's coarser ones (2 units apart at the distances
// the square is seen from: lod.js chunkLod) bulge up through it where the ground bends (issue #403)
const REACH = [[0, 0], ...Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)])]
export function marketGround(height, reach = 3) {
  const base = marketFloor(height)
  return (lx, lz) => {
    let top = -Infinity
    for (const k of [1, .5]) for (const [dx, dz] of REACH) {
      const h = height(...localToWorld(MARKET.site, lx + dx * reach * k, lz + dz * reach * k))
      if (h > top) top = h
    }
    return top - base
  }
}
