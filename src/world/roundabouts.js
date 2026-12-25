// The roundabouts' islands: which design each one has (by the streets that meet there), how high the island is underfoot
// and what on it is solid. No DOM, no three.js. The models are src/assets/buildings/roundabouts.js, drawn by roadmesh.js
// drawRing; walk.js createSurface has the islands' height for the walker, and firstperson.js keeps the car off them whole.
import { segsAt } from './roadgraph.js'

// the island's foot is this much inside the ring's inner radius (ri), its kerb this high and wide
export const KERB = { in: .1, h: .32, w: .34 }

// Each design: the streets it belongs to (any one of them), how much its bed rises over the kerb to its middle (dome),
// and its solid parts ({ x, z, r } from the middle; what is low enough to step over is left out)
export const DESIGNS = {
  // the king's crown on its pedestal, tulips round it
  krona: { streets: ['Kungsvägen', 'Mannerheimleden'], dome: .16, solids: [{ x: 0, z: 0, r: 1.75 }] },
  // the road to the refinery: a ball tank with its pipes, a small flare and drums planted with flowers
  raffinaderi: { streets: ['Nestevägen', 'Sköldviksvägen'], dome: .1, solids: [{ x: -.5, z: .1, r: 1.35 }, { x: 1.75, z: -1.5, r: .4 }, { x: 1.75, z: .9, r: .45 }, { x: 1.2, z: 1.9, r: .38 }, { x: 2.1, z: 1.9, r: .38 }] },
  // Hornhattula: a boulder in a horned helmet, in a meadow with stones and junipers
  hornhatt: { streets: ['Hornhattulavägen', 'Gamla Tavastehusvägen'], dome: .4, solids: [{ x: 0, z: 0, r: 1.5 }, { x: 2.2, z: 1.2, r: .6 }, { x: -2.3, z: 1, r: .5 }, { x: -1.5, z: -2.2, r: .45 }, { x: 1.7, z: -2, r: .4 }] },
  // Industrivägen: rusty steel gears on a slab
  kugghjul: { streets: ['Industrivägen'], dome: .06, solids: [{ x: -1.2, z: 0, r: .8 }, { x: 0, z: 0, r: .8 }, { x: 1.2, z: 0, r: .8 }] },
  // Lovisa: an old ship's anchor and two sea marks on a bed of waves
  ankare: { streets: ['Lovisavägen', 'Helsingforsvägen'], dome: .14, solids: [{ x: 0, z: 0, r: .75 }, { x: -1, z: 0, r: .5 }, { x: 1, z: 0, r: .5 }, { x: -2.2, z: -1.5, r: .5 }, { x: 2.1, z: 1.6, r: .5 }] },
  // any other: shrubs, set out by where it lies
  buskar: { streets: [], dome: .22, solids: [{ x: 0, z: 0, r: 1.1 }] },
}

// the design of ring node nd in network N
export function designOf(N, nd) {
  const names = segsAt(N, nd.id).map(s => s.street ?? '')
  return Object.keys(DESIGNS).find(k => DESIGNS[k].streets.some(s => names.some(n => n.includes(s)))) ?? 'buskar'
}

// the bed's height over the ring's asphalt, d from the middle, on an island r in radius
export function bedHeight(design, r, d) {
  const R = r - KERB.w, k = Math.min(1, d / R)
  return KERB.h + DESIGNS[design].dome * (1 - k * k)
}

// the islands of a network's ring nodes (roadland.js ringsOf): { x, z, y (the asphalt's height), r, ro, design }
export const islandsOf = (N, rings) => rings.map(nd => ({ x: nd.x, z: nd.z, y: nd.y, r: nd.ring.ri - KERB.in, ro: nd.ring.ro, design: designOf(N, nd) }))
// the height of island o at (x, z), or -Infinity beside it
export function islandAt(o, x, z) {
  const dx = x - o.x, dz = z - o.z, d2 = dx * dx + dz * dz
  return d2 >= o.r * o.r ? -Infinity : o.y + bedHeight(o.design, o.r, Math.sqrt(d2))
}
// what stands on them, for the walker and the camera (walk.js solidGrid)
export const islandSolids = islands => islands.flatMap(o => DESIGNS[o.design].solids.map(s => ({ x: o.x + s.x, z: o.z + s.z, r: s.r })))

// A car that stands on an island (one saved there before they were solid) moved out on the ring beside it, along the way
// round (against the clock seen from above). C: the car's two circles (walk.js CAR: r, axle). Whether it was moved
export function offIsland(car, islands, C) {
  for (const o of islands) {
    const near = [-1, 1].some(k => Math.hypot(car.x + k * Math.cos(car.h) * C.axle - o.x, car.z - k * Math.sin(car.h) * C.axle - o.z) < o.r + C.r * .5)
    if (!near) continue
    const a = Math.atan2(car.z - o.z, car.x - o.x), d = (o.r + o.ro) / 2
    car.x = o.x + Math.cos(a) * d; car.z = o.z + Math.sin(a) * d
    // (heading h points (cos h, -sin h); the way round at angle a is (sin a, -cos a))
    car.h = Math.PI / 2 - a
    return true
  }
  return false
}

// A car of the traffic struck by the player (vehicles.js: at x, z on its way, thrown hitOx, hitOz from there at hitVx,
// hitVz) stays r from the middle C of a roundabout: moved out where it would be nearer, with no speed left inwards
export function keepOff(c, x, z, C, r) {
  const dx = x + (c.hitOx || 0) - C[0], dz = z + (c.hitOz || 0) - C[1], d = Math.hypot(dx, dz)
  if (d >= r) return
  const nx = d > .01 ? dx / d : 1, nz = d > .01 ? dz / d : 0, inn = Math.min(0, (c.hitVx || 0) * nx + (c.hitVz || 0) * nz)
  c.hitOx = (c.hitOx || 0) + nx * (r - d); c.hitOz = (c.hitOz || 0) + nz * (r - d)
  c.hitVx = (c.hitVx || 0) - nx * inn; c.hitVz = (c.hitVz || 0) - nz * inn
}
