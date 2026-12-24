// The land of the map (issue #136) as the game's road code asks for it (roadmesh.js: L.height, L.net,
// L.roads, L.roadD, L.isWater, …): the ground as drawn (the natural ground cut and filled to the roads) and the road
// network read into streets. No DOM, no three.js.
import { streetNet, TYPES } from './roadgraph.js'
import { shapesOf } from './roadgeom.js'
import { roadBedSteps, REACH } from './ground.js'
import { FLARE_REACH } from './ringflare.js'
import { finish } from './slices.js'
import { isJunction, platformOf } from './junctiongrade.js'

// N: the network; list: its streets (roadgraph.js streets); natural(x, z): the ground's height before any road; water(x, z);
// wet(x, z): how wet the ground is there, 0 on land to 1 in water, smooth across the shore (ground.js wetness)
export function roadLand(N, list, opts) { return finish(roadLandSteps(N, list, opts)) }
// (the same a part at a time: slices.js)
export function* roadLandSteps(N, list, { natural, water, wet = () => 0 }) {
  // (the roundabouts' rings too: the ground graded to each ring's height, so it lies flush with it, not on a slope)
  // (and every other junction's platform, junctiongrade.js, so its corners lie on level ground too, not on the land as
  // it was between its roads)
  const { beds, height, roadD } = yield* groundSteps(list, { natural, wet, rings: ringsOf(N), pads: [...(N.pads ?? []), ...platformsOf(N, natural)] })
  yield
  const net = streetNet(N, list)
  yield
  Object.assign(net, { N, shapes: shapesOf(N) })
  // the motorway's line (the bridges' code asks how far a ramp is from it)
  const e18 = list.filter(s => TYPES[N.segs[s.segs[0]]?.type]?.kind === 'e18').sort((a, b) => b.line.length - a.line.length)[0]?.line ?? [[1e9, 1e9], [1e9 + 1, 1e9]]
  return {
    map: { id: N.board, roadOver: [], railEndPiers: [] },
    net, roads: list, e18Line: e18, beds,
    height, groundY: height, natural,
    // how far (x, z) is from the nearest road's edge (within 12 units; further is 99)
    roadD,
    isWater: water,
    riverD: () => 99,
    railD: () => 99,
  }
}

// the network's roundabouts (N: roadgraph.js), for groundOf's rings
export const ringsOf = N => Object.values(N?.nodes ?? {}).filter(nd => nd?.kind === 'ring' && nd.ring && nd.y != null)

// the network's junctions that are not roundabouts (junctiongrade.js isJunction), each a level disc at its height as far
// out as its platform reaches (platformOf), as groundOf's pads take them; not one on a bridge or by the motorway
const ON_DECK = 1.5
// (no further out than its roads stay near its height: where one slopes on through it, its own bed lies there, or the
// bank under it was cut down to the junction's height and the road's edge hung in the air)
const OFF_LEVEL = .35, LEAST = 5
function levelOut(nd, segs, r) {
  for (const sg of segs) {
    const P = sg.a === nd.id ? sg.pts : [...sg.pts].reverse()
    let s = 0
    for (let i = 1; i < P.length && s < r; i++) {
      s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])
      if (Math.abs(P[i][2] - nd.y) > OFF_LEVEL) r = Math.max(LEAST, Math.min(r, s))
    }
  }
  return r
}
export function platformsOf(N, natural) {
  if (!N?.nodes) return []
  // (read with an index of each node's roads, as junctiongrade.js levelJunctions does, unless it has one)
  const own = !N.at
  if (own) {
    N.at = new Map()
    for (const sg of Object.values(N.segs)) for (const nid of new Set([sg.a, sg.b])) { if (!N.at.has(nid)) N.at.set(nid, []); N.at.get(nid).push(sg) }
  }
  try {
    const out = []
    for (const nd of Object.values(N.nodes)) {
      if (nd?.kind !== 'plain' || nd.y == null || !isJunction(N, nd)) continue
      if (natural && nd.y - natural(nd.x, nd.z) > ON_DECK) continue
      if (N.at.get(nd.id).some(sg => TYPES[sg.type]?.kind === 'e18')) continue
      const w = levelOut(nd, N.at.get(nd.id), platformOf(N, nd)) * 2, a = Object.assign([nd.x, nd.z], { y: nd.y, w }), b = Object.assign([nd.x + .01, nd.z], { y: nd.y, w })
      out.push({ line: [a, b], w, disc: true })
    }
    return out
  } finally { if (own) delete N.at }
}

// The ground by the roads (list: streets, as above): height(x, z) as drawn, roadD(x, z) how far off a road's edge (12 or
// more: 99), beds (ground.js roadBeds, decks left out).
export function groundOf(list, opts) { return finish(groundSteps(list, opts)) }
function* groundSteps(list, { natural, wet = () => 0, rings = [], pads = [] }) {
  // (the ground is shaped to the roads on it, not to bridges' decks; how far a road is counts every road, decks too.
  // A roundabout (rings: network nodes with ring.ro and y) is a disc: a street a point long, as wide as the ring. pads:
  // more such level beds, a site's flat lot (land.js sitePads))
  const discs = rings.map(nd => {
    // (out past its edge as far as its flared mouths reach, ringflare.js, so they lie on level ground too)
    const w = (nd.ring.ro + FLARE_REACH) * 2, a = Object.assign([nd.x, nd.z], { y: nd.y, w }), b = Object.assign([nd.x + .01, nd.z], { y: nd.y, w })
    return { line: [a, b], w, disc: true }
  })
  const ringRoad = rings.map(nd => {
    const w = nd.ring.ro * 2, a = Object.assign([nd.x, nd.z], { y: nd.y, w }), b = Object.assign([nd.x + .01, nd.z], { y: nd.y, w })
    return { line: [a, b], w, disc: true }
  })
  const beds = yield* roadBedSteps([...list, ...discs, ...pads], REACH, natural)
  yield
  const all = yield* roadBedSteps([...list, ...ringRoad], 12)
  // (in a lake or river the ground is not raised: under a bridge the water runs on, beside a road its bank stays; eased
  // over the shore)
  const height = (x, z) => { const nat = natural(x, z), h = beds.heightAt(nat, x, z); return h > nat ? h - (h - nat) * Math.min(1, wet(x, z) * 2.5) : h }
  const roadD = (x, z) => all.distAt(x, z)
  return { beds, height, roadD }
}
