// The land of the simplified map (issue #136) as the game's road code asks for it (roadmesh.js: L.height, L.net,
// L.roads, L.roadD, L.isWater, …): the ground as drawn (the natural ground cut and filled to the roads) and the road
// network read into streets. No DOM, no three.js.
import { streetNet, TYPES } from '../world/roadgraph.js'
import { shapesOf } from '../world/roadgeom.js'
import { roadBeds, groundY } from './ground.js'

// N: the network; list: its streets (roadgraph.js streets); natural(x, z): the ground's height before any road; water(x, z)
export function roadLand(N, list, { natural, water }) {
  const beds = roadBeds(list, 12, natural)
  const height = (x, z) => groundY(natural(x, z), beds.near(x, z))
  const net = Object.assign(streetNet(N, list), { N, shapes: shapesOf(N) })
  // the motorway's line (the bridges' code asks how far a ramp is from it)
  const e18 = list.filter(s => TYPES[N.segs[s.segs[0]]?.type]?.kind === 'e18').sort((a, b) => b.line.length - a.line.length)[0]?.line ?? [[1e9, 1e9], [1e9 + 1, 1e9]]
  return {
    map: { id: N.board, roadOver: [], railEndPiers: [] },
    net, roads: list, e18Line: e18, beds,
    height, groundY: height, natural,
    // how far (x, z) is from the nearest road's edge (within 12 units; further is 99)
    roadD: (x, z) => { const b = beds.near(x, z); return b ? Math.max(0, b.d - b.w / 2) : 99 },
    isWater: water,
    riverD: () => 99,
    railD: () => 99,
  }
}
