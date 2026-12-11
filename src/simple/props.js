// The old board's smaller props on the simplified map (issue #183): where the boulders lie, the red storehouses
// (strandbodar) on Borgå å's bank below the cathedral, and the road signs. No DOM, no three.js: places.js and
// nature.js draw them.
import { rng } from '../world/geo.js'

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
// Returns { stores: [{ kind: 'red', x, z, w, d, h, a, wall, roof, rh }] as the houses are listed (board.js houseList),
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
    stores.push({ kind: 'red', x, z, w: STORE.w, d: STORE.d, h: STORE.h, a: r.range(-.06, .06), wall: 0xffffff, roof: r.pick(ROOFS), rh: STORE.rh })
  }
  return { stores, gone }
}

// The road signs (data.js SIGNS: [text, x, z, a, kind], on the old board; kind 'e18' the green motorway shield): each
// beside the nearest road of its kind to where the board has it (at: the old board's point on this map), turned to face
// along that road, nudged off the carriageway and the railway. roads: [{ kind, line, w }]; roadD, railD. Returns
// [{ text, x, z, a, kind }] (a: rotation.y of a sign whose face looks along +z).
export function placeSigns(signs, roads, { at, roadD, railD, reach = 120 }) {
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
        if (d < reach && (!best || d < best.d)) best = { d, qx, qz, dx, dz, hw: (rd.w ?? 6) / 2 }
      }
    }
    if (!best) continue
    const l = Math.hypot(best.dx, best.dz), tx = best.dx / l, tz = best.dz / l
    // (on the side of the road the board has it, or the right-hand side)
    let nx = -tz, nz = tx
    if ((px - best.qx) * nx + (pz - best.qz) * nz < 0) { nx = -nx; nz = -nz }
    let x = best.qx + nx * (best.hw + 4), z = best.qz + nz * (best.hw + 4)
    for (let k = 0; k < 40 && (roadD(x, z) < 2.5 || railD(x, z) < 9); k++) { x += nx; z += nz }
    out.push({ text, x, z, a: Math.atan2(tx, tz), kind })
  }
  return out
}
