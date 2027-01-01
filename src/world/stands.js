// What stands or lies on the ground that the houses' lookup (forest.js houseGrid) misses or only covers roughly, by its
// real outline: the haulage lots, the stations, boulders, hay bales. For what grows (trees, grass, hedges) to keep off.
// No DOM, no three.js.
import { gameFootprints } from './game.js'
import { KREPPELBY } from './data.js'
import { STATIONS, STATION_LOT } from './railway.js'
import { SITES, DC_SPOTS, DEPOT_LOT, KREP, RINK, RINK_A, depotAt, SCHAKT_YARD, TIPS, HAULS, TIP_R, tipEnd, haulEnd } from './land.js'

// how far (x, z) is from shape s: a circle { x, z, r }, or a rectangle { x, z, w, d, a } turned as a house is
// (footprint.js toWorld); 0 inside
export function shapeD(s, x, z) {
  const dx = x - s.x, dz = z - s.z
  if (s.r !== undefined) return Math.max(0, Math.hypot(dx, dz) - s.r)
  const c = Math.cos(s.a ?? 0), n = Math.sin(s.a ?? 0)
  return Math.hypot(Math.max(0, Math.abs(dx * c - dz * n) - s.w / 2), Math.max(0, Math.abs(dx * n + dz * c) - s.d / 2))
}
// the rectangle [x0, x1, z0, z1] in the frame of a thing at (x, z) turned a, as a shape
export const rectAt = (x, z, a, [x0, x1, z0, z1]) => {
  const c = Math.cos(a), s = Math.sin(a), u = (x0 + x1) / 2, v = (z0 + z1) / 2
  return { x: x + u * c + v * s, z: z - u * s + v * c, w: x1 - x0, d: z1 - z0, a }
}

// a lookup of shapes: add(...shapes); free(x, z, pad): none within pad of (x, z), pad at most REACH
const CELL = 16, REACH = 4
export function standsGrid(shapes = []) {
  const cells = new Map(), key = (i, j) => i * 100003 + j
  const grid = {
    add(...list) {
      for (const s of list) {
        const R = (s.r ?? Math.hypot(s.w, s.d) / 2) + REACH
        for (let i = Math.floor((s.x - R) / CELL); i <= Math.floor((s.x + R) / CELL); i++) for (let j = Math.floor((s.z - R) / CELL); j <= Math.floor((s.z + R) / CELL); j++) {
          const k = key(i, j), c = cells.get(k)
          if (c) c.push(s); else cells.set(k, [s])
        }
      }
      return grid
    },
    free(x, z, pad = 0) {
      const c = cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)))
      if (c) for (let i = 0; i < c.length; i++) { const d = shapeD(c[i], x, z); if (d < pad || d === 0) return false }
      return true
    },
  }
  return grid.add(...shapes)
}

// The game's places whose ground reaches further than the room the import left round them (game.js gameFootprints), or
// that stand elsewhere: Kullo åkeri's lot and Box Schakt's yard with its way in, the data centres, Googol's dam, the
// hockey rink, the patches of bare earth at the ends of the dirt roads (infra.js dirtRoad), and the stations, which go to the nearest point of the railway line (sites.js station). Read after they have their places
const DC = [-24, 24, -18, 14], DAM = [26.4, 4.4], PLATFORMS = [-28, 28, -8.3, 15.5]
// (the jetty at Sköldvik, refinerysite.js jettyModel, on the pier sea.js harbour finds: its trestle starts on land)
export const JETTY = [-32, 30, -7, 4.2]
export function siteShapes(railLine) {
  const [dx, dz] = SITES.depot, [sx, sz] = SITES.schakt, Y = SCHAKT_YARD
  const station = id => {
    const [x, z] = SITES[id], { lot } = STATIONS[id]
    let k = 0, best = Infinity
    railLine.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - z); if (d < best) { best = d; k = i } })
    const p = railLine[k], a = railLine[Math.max(0, k - 1)], b = railLine[Math.min(railLine.length - 1, k + 1)]
    // (its front, local +z, to the side of the line the place is on)
    let t = -Math.atan2(b[1] - a[1], b[0] - a[0])
    if ((x - p[0]) * Math.sin(t) + (z - p[1]) * Math.cos(t) < 0) t += Math.PI
    const [x0, x1, z0, z1] = STATION_LOT.slab
    return [rectAt(p[0], p[1], t, PLATFORMS), rectAt(p[0], p[1], t, [x0 + lot, x1 + lot, z0, z1])]
  }
  return [
    rectAt(dx, dz, SITES.depotA, DEPOT_LOT.slab),
    rectAt(sx, sz, SITES.schaktA, Y.slab), rectAt(sx, sz, SITES.schaktA, [Y.gate - 4.5, Y.gate + 4.5, Y.slab[3], Y.road]),
    ...DC_SPOTS.map(([x, z, a]) => rectAt(x, z, a, DC)),
    { x: SITES.damm[0], z: SITES.damm[1], w: DAM[0], d: DAM[1], a: 0 },
    rectAt(...SITES.rink, RINK_A, RINK),
    ...[...KREP.plaza, KREP.lot.slab].map(q => rectAt(...KREPPELBY, KREP.a, q)),
    ...[...Object.values(TIPS).map(tipEnd), ...Object.values(HAULS).map(haulEnd)].map(([x, z]) => ({ x, z, r: TIP_R * 1.12 })),
    ...(railLine.length > 1 ? Object.keys(STATIONS).flatMap(station) : []),
  ]
}

// every one of the game's places as circles { x, z, r } (game, rooms: places.json's), Kullo åkeri's lot and the landmarks
// too, for the morning mist to keep off (weather.js mistBanks). Once the places have been fitted and turned
export function placeCircles(game, rooms) {
  const [x0, x1, z0, z1] = DEPOT_LOT.slab, [x, z] = depotAt((x0 + x1) / 2, (z0 + z1) / 2)
  return [...gameFootprints(game, rooms, []), { x, z, r: Math.hypot(x1 - x0, z1 - z0) / 2 }]
}

// boulders (props.js planRocks) and hay bales (towns.js buildBales) as shapes
export const rockShapes = rocks => rocks.map(k => ({ x: k.x, z: k.z, r: k.s * 1.05 }))
export const baleShapes = spots => spots.map(p => ({ x: p.x, z: p.z, w: 3, d: 2.2, a: p.a }))
