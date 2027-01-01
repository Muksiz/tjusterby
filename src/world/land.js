// The game's places in the old board's units (the map moves them with oldAt, OLD_AT, scale.js fromOld): the sites,
// the car parks, the depot, the tips and digs, the bus stops and Östbanan's tunnel. No three.js here.
import { ROADS, AIR, KREPPELBY } from './data.js'
import { clamp, lerp, smooth, sampleCurve } from './geo.js'
import { TYPES } from './roadgraph.js'

// ---------- sites (map units) ----------
export const PITCH = [34, 22]
export const DC_SPOTS = [[385, 95, .3], [350, 50, -.2], [372, 2, .5], [105, 375, .1], [120, 585, -.4], [40, 520, .2], [758, 116, -.1], [930, 250, .4], [780, 420, -.3]]
// TJ: the middle of Tjusterby (bales, tractors, press beacons)
export const TJ = [296, 204]
// Where a point given as numbers for this board stands on the board being built: here, where it is. The map
// (src/world/game.js) sets f to its own projection of the old board, so the few spots the world's modules write as
// numbers (sites.js: the E18 blockade, Neste's staff car park) land at their real place there too; the places in
// SITES and the tables below it it sets outright.
export const OLD_AT = { f: (x, z) => [x, z] }
export const oldAt = (x, z) => OLD_AT.f(x, z)
export const SITES = {
  station: [282, 246], depot: [212, 455],
  // Box Schakt: the excavators' yard and gravel pit in Box, by the E18 towards Helsingfors
  schakt: [-44, 470],
  // Strömsbergs kraftverk in Saxby, on the east bank of Borgå å: the fish ladder (p_strom)
  strom: [512, -16], rink: [172, 100], party: [268, 214], swim: [684, 128],
  busA: [322, 182], busB: [614, 110], townhall: [600, 66], cathedral: [626, 80], manor: [288, 158],
  // Borgå station on Östbanan; its building faces the town to the north
  borgaSt: [700, 150],
  // the big SKÖLDVIK OLJERAFFINADERI sign at the end of the Sköldvik road: east of the turning circle, south of Neste's
  // staff car park (clear of it: refineryplan.js STAFF_LOT), turned refSignA
  refSign: [249, 526], refSignA: -.5,
  // the bar at the end of the road into Hammars, facing barFace (where the road ends), and its big screen on the shore,
  // facing the bar (sites.js; both go under with Hammars, see flood.js)
  bar: [551.5, 287.3], barFace: [557.2, 281.4], barScreen: [564, 277],
  // Kungsporten (Kuninkaanportti): the shopping area where the E18 meets Kungsvägen, west of Borgå
  // (kungsA: its angle, the stores at the back and the car park towards the E18)
  kungsporten: [443.6, 153.6], kungsA: .697,
  // the Snigel petrol station between Mäntsälävägen and the E18, north-east of the big Kungsporten roundabout, its
  // forecourt facing Mäntsälävägen (snigelFace: its angle), its road (r23) in off the roundabout
  snigel: [494.92, 93.62], snigelFace: -2.157,
  // Hax Bil & Plåt, the car workshop at the end of the Hax road (r12), facing back along it (haxGarageA): no use but for
  // the road cars that drive in to have their cars seen to (HAX_GARAGE)
  haxGarage: [352.2, 27.65], haxGarageA: -.197,
  // Biltema (p_biltema), just west of Kungsporten and turned as it is (biltemaA), its car park towards the E18: the
  // dump truck drivers' coffee break
  biltema: [407.9, 173.5], biltemaA: .697,
  // the Benkku statue (p_benkku) in Vårberga
  benkku: [716, 130],
  // Borgå busstation, where the buses turn round: a lot beside Lovisavägen (r4) just out of town (BUS_ST)
  busSt: [671.6, 54.1],
  // Teleberget, Hammars' highest point: Radio Gupi's mast on top (p_gupi). It stands
  // above the new shore when Hammars sinks (flood.js)
  tele: [537, 251],
  // Radio Gupi's hut, down on the flat at Teleberget's north foot by the Gammelbacka road (a cable up to the mast),
  // its front towards the junction (gupiHutA)
  gupiHut: [531, 228], gupiHutA: -2.84,
  // the Laxfest in Saxby, by Borgå å below Strömsberg; and Googol's dam across the river there (p_damm)
  laxfest: [531, -6], damm: [489, -16],
  // Kreppelby station on Östbanan, south of the line (Jackarbyvägen runs close by on the north side)
  krepSt: [1025, 28],
  // Tolkis bollplan: two football pitches sharing a sideline west of Tolkisvägen, north of the reedy ponds (as in real
  // life), their goal ends towards and away from the road (footballA). Always there; people play on them on summer days
  football: [[425, 321.5], [414, 340.5]], footballMid: [419.5, 331], footballA: 1.05 + Math.PI / 2,
  // how Kullo åkeri's depot, Box Schakt's yard and Borgå busstation are turned (depotAt, schaktAt, busStAt; the
  // map turns them to face their street: src/world/fleet.js faceStreets)
  depotA: -.4, schaktA: .5, busStA: .976,
}
// Kullo åkeri's lot, east of the depot: sites.js draws it, infra.js parks each tanker in a bay of its own. In the
// depot's frame (SITES.depotA, as the building is turned; depotAt gives the world point): `bays` drive-through bays side
// by side down z, `w` apart from z0, nose east (x from x[0] to x[1]). A tanker comes in from the Sköldvik road up the
// rear aisle (x = rear), pulls forward into its bay, and leaves by the front aisle (front), back along the south one
// (z = south) and out at x = out. slab: the asphalt [x0, x1, z0, z1]
export const DEPOT_LOT = { bays: 14, w: 3.6, z0: 18.1, x: [19.5, 31.5], rear: 15.5, front: 35.5, south: 23.5, out: 20.5, slab: [12, 39.5, -31.5, 26.5] }
export const depotAt = (lx, lz) => {
  const [x, z] = SITES.depot, c = Math.cos(SITES.depotA), s = Math.sin(SITES.depotA)
  return [x + lx * c + lz * s, z - lx * s + lz * c]
}
// the Snigel petrol station (sites.js snigel(), turned snigelFace; snigelAt gives the world point), in its own frame: the
// shop at the back (-z), the canopy in the middle, r23 coming in at the front (+z). The tankers that deliver there
// (infra.js routes.lastbil) come in off r23 along the front (lane `inZ`) and down beside the forecourt to park at `park`,
// facing -z, beside the tank lids (`lids`); after unloading they drive on forward round a wide loop on the lot to the west
// (`round`: its middle and radius, away from the lids; the trailer follows the tractor round it), back along the far
// side of the front (lane `outZ`, well apart from `inZ`, the near lane they came in by) and out. `road`: Snigels infart's
// dead end and a point further out along it (lots.js); its lanes 1.3 either side. In: off its near lane at `leave` (x
// along it) in one long S down to `inZ`, reached at x `inEnd`; out: from `outFrom` on `outZ` in one long S onto its far
// lane at `join`. Both turn off the road and onto it just past the lot's east edge, so that up to there a tanker keeps
// to the road's width: the asphalt between the road and the lot is the road's own width, rounded into the lot's edge
// over `fillet` either side (sites.js snigelApron), on the `apron` [x0, x1, z0, z1] (levelled with the lot, siteGround;
// trees and houses keep off it), so the ways in and out never cross and a tanker never turns tighter than about 8 (the
// curves: snigelTankWays). One at a time: the next drives in and waits just inside the mouth on the near lane at x
// `wait`, clear of the way out, the ones after it queued behind it, until the one before has unloaded and come back past
// `clear`. lot: the one lot round the forecourt, west of it and along its front (short of the off-ramp from Borgå, ramp7,
// along its -z side) [x0, x1, z0, z1]; vents: where the tanks' vent pipes stand. The raggare's meetups (SNIGEL_MEET)
// park along the lot's west edge
export const SNIGEL_TANK = {
  park: [-17, 0], lids: [[-13.6, 1], [-13.6, 2.3]], vents: [-14.7, -4], round: { c: [-27.5, .4], r: 10.5 }, inZ: 12.4, outZ: 18.2, wait: -5, clear: -7,
  road: [[9.29, 2.24], [15.14, .78]], leave: 15, inEnd: -3, outFrom: -5, join: 17, fillet: 3,
  lot: [-50, 14, -11.5, 20], apron: [14, 22, -11.5, 12],
}
// The tankers' ways between Snigels infart and the lot (SNIGEL_TANK), in its frame, a point about every unit: inn from
// the near lane at `leave` to `inEnd` on `inZ`; out from `outFrom` on `outZ` to the far lane at `join`. Each a cubic
// from the one heading to the other (radius 8 or more all along; tests/snigelyard.test.js)
export function snigelTankWays() {
  const T = SNIGEL_TANK, [e, o] = T.road, l = Math.hypot(o[0] - e[0], o[1] - e[1]), u = [(o[0] - e[0]) / l, (o[1] - e[1]) / l]
  // (a point on the road at x, side lanes over: -1 the near lane in, towards -z; 1 the far one out)
  const off = TYPES.vag.lane
  const lane = (x, side) => { const t = (x - e[0]) / u[0]; return [e[0] + u[0] * t - u[1] * off * side, e[1] + u[1] * t + u[0] * off * side] }
  const cubic = (a, da, b, db, k0, k1) => {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])), B = [a[0] + da[0] * k0, a[1] + da[1] * k0], C = [b[0] - db[0] * k1, b[1] - db[1] * k1]
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n, v = 1 - t, w = [v * v * v, 3 * v * v * t, 3 * v * t * t, t * t * t]
      return [w[0] * a[0] + w[1] * B[0] + w[2] * C[0] + w[3] * b[0], w[0] * a[1] + w[1] * B[1] + w[2] * C[1] + w[3] * b[1]]
    })
  }
  const out = cubic([T.outFrom, T.outZ], [1, 0], lane(T.join, 1), u, 14, 10)
  return {
    inn: cubic(lane(T.leave, -1), [-u[0], -u[1]], [T.inEnd, T.inZ], [-1, 0], 9, 11),
    out,
    // (where on the road's middle the street's part of each ends and starts)
    leave: lane(T.leave, 0), join: lane(T.join, 0),
    // (the way out mirrored about the road's middle: the apron's edge on the near side, so its mouth flares the same
    // either side of the road, sites.js snigel)
    flare: out.map(([x, z]) => { const d = (x - e[0]) * -u[1] + (z - e[1]) * u[0]; return [x + 2 * d * u[1], z - 2 * d * u[0]] }),
  }
}
// The bus stop in Tjusterby on Kungsvägen: the road a little wider for a stretch on either side ([road, a point by
// it]), a bay for each way with a shelter behind it. The buses pull into the bay, stand there off the road while the
// cars go by, and pull out again. buses.js placeStop puts it on the map (L.stops), sites.js lays its asphalt and shelters
export const BUS_STOP = { busA: ['r1', [336, 205]] }
// Borgå busstation (SITES.busSt, turned SITES.busStA; busStAt gives the world point), in its own frame: x along Lovisavägen
// (r4) to the north-east, z out towards it (its middle at z = road). The buses (infra.js routes.buss) turn left off r4
// into the lot (`inn`), stop at the platform (`stop`, facing +x, the platform on their right), then drive on past it and
// round to the right, out by the lot's far end (`outt`) and right onto r4. slab: the asphalt [x0, x1, z0, z1]; platform: [x0, x1, z0, z1]
export const BUS_ST = {
  road: 14, slab: [-28, 22, -10.2, 11.5], platform: [-6, 10, 1.9, 4.6],
  // kept clear of every bus turning in or out (tests/busstation.test.js):
  // terminal plinth [x0, x1, z0, z1], bicycle shelter, staff/drop-off parking bays, entrance pylon
  terminal: [-10.5, 11.5, -9.8, -3.2],
  bikeRack: [-13.2, -10.8, -8.0, -4.8],
  parking: { x: [-20.4, -17.8, -15.2], z: -6.0 },
  pylon: [-6.4, 1.4, 9.8, 10.6],
  // in: off Industrivägen where it bends away from the lot (it runs 14 out along the lot from x = -7 on, then off
  // diagonally), from its own lane across the far one and down over the apron into the lot. apron: the asphalt from the road to the slab
  // along the way in, this far either side of it, from where it leaves the road (inn[APRON] on)
  inn: [[-21.9, 28.2], [-19.2, 25], [-16.8, 21], [-14.6, 16.4], [-12.7, 12], [-11, 7.6], [-9.2, 3.8], [-7.2, 1.2], [-4.5, .1], [5, 0]],
  apron: 4.5, APRON: 3,
  // inE: the same, for a line that comes along the street the other way (-x): off its own lane, the near one, past the
  // pylon and round over the slab, not on past the way in and back in a U-turn
  inE: [[14, 12.7], [7, 12.7], [1, 12.6], [-4.5, 12.4], [-7.6, 11.6], [-9.9, 9.3], [-10.7, 6.2], [-9.9, 3.1], [-7.6, 0.8], [-4.5, 0], [0, 0], [5, 0]],
  // out: on from the stop past the platform's end and round to the right, out by the lot's far end onto Lovisavägen
  stop: [5, 0],
  outt: [[5, 0], [9, 0], [12.5, .1], [15.6, 1], [17.9, 3], [19, 5.6], [19, 8.2], [17.9, 10.6], [15.6, 12.2], [12.5, 12.8], [9, 12.9]],
  // outE: the same, for a line that leaves the other way along the street (+x): straight on out by the far end, and left
  // across the near lane into its own (z = road + 1.3), not round to the right and back in a U-turn
  outE: [[5, 0], [9, 0], [12.5, .1], [15.6, 1], [17.9, 3], [19, 5.6], [19.6, 8.4], [20.6, 11.2], [22.6, 13.7], [25.6, 15.1], [29, 15.3]],
}
export const busStAt = (lx, lz) => {
  const [x, z] = SITES.busSt, c = Math.cos(SITES.busStA), s = Math.sin(SITES.busStA)
  return [x + lx * c + lz * s, z - lx * s + lz * c]
}
// the bay: BAY_W wider than the road for BAY_L either side of the stop, tapering back to the road's edge over BAY_T
// more; the buses keep BAY_LANE out from the road's middle in it, and stop BAY_AT past the stop's middle
export const BAY = { W: 3.6, L: 9, T: 9, LANE: 4.4, AT: 2 }
// (snigelK: the whole place that many times its size, the Borgå draft's a little smaller)
export const snigelAt = (u, v) => {
  const [x, z] = SITES.snigel, c = Math.cos(SITES.snigelFace), s = Math.sin(SITES.snigelFace), k = SITES.snigelK ?? 1, lx = u * k, lz = v * k
  return [x + lx * c + lz * s, z - lx * s + lz * c]
}
// a point on the map in Snigel's frame (snigelAt the other way round)
export const snigelFrame = (px, pz) => {
  const [x, z] = SITES.snigel, c = Math.cos(SITES.snigelFace), s = Math.sin(SITES.snigelFace), k = SITES.snigelK ?? 1, dx = px - x, dz = pz - z
  return [(dx * c - dz * s) / k, (dx * s + dz * c) / k]
}
// The tankers' ways where Snigel lies along a street with a way in at each end of its front (SITES.snigelGates: [in, out],
// their middles along x) instead of at the end of a road of its own: in off the street's near lane by the first, out by
// the second across it onto the far one. line: the street's middle in Snigel's frame. As snigelTankWays's, each a point
// about every unit; out from the loop's west side
export function snigelGateWays(line, [gin, gout] = SITES.snigelGates) {
  const T = SNIGEL_TANK, off = TYPES.vag.lane / (SITES.snigelK ?? 1), west = T.round.c[0] - T.round.r
  // (the street's middle at x, and its way there towards -x)
  const mid = x => {
    let i = 1, best = Infinity
    for (let k = 1; k < line.length; k++) { const d = Math.abs((line[k - 1][0] + line[k][0]) / 2 - x) + Math.abs((line[k - 1][1] + line[k][1]) / 2 - T.outZ) * .5; if (d < best) { best = d; i = k } }
    const [a, b] = line[i - 1][0] > line[i][0] ? [line[i - 1], line[i]] : [line[i], line[i - 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = (x - a[0]) / (b[0] - a[0] || 1)
    return { p: [x, a[1] + (b[1] - a[1]) * t], u: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }
  }
  // (side 1: the near lane, towards the lot; -1 the far one)
  const lane = ({ p, u }, side) => [p[0] - u[1] * off * side * (u[0] < 0 ? -1 : 1), p[1] - Math.abs(u[0]) * off * side]
  const cubic = (a, da, b, db, k0, k1) => {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])), B = [a[0] + da[0] * k0, a[1] + da[1] * k0], C = [b[0] - db[0] * k1, b[1] - db[1] * k1]
    return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, v = 1 - t, w = [v * v * v, 3 * v * v * t, 3 * v * t * t, t * t * t]; return [0, 1].map(q => w[0] * a[q] + w[1] * B[q] + w[2] * C[q] + w[3] * b[q]) })
  }
  const from = mid(gin + 13), to = mid(gout + 17)
  return {
    inn: cubic(lane(from, 1), from.u, [gin - 12, T.inZ], [-1, 0], 11, 11),
    out: cubic([west, 12], [0, 1], lane(to, -1), [-to.u[0], -to.u[1]], 15, 11),
    leave: from.p, join: to.p,
  }
}
// The natural ground with Snigel's lot (SNIGEL_TANK.lot) and the tankers' apron beside it (apron) levelled, eased back to
// the ground round them: what its road (Snigels infart, lots.js) is laid on, so road, lot, apron and ground agree. At
// `level` (the roundabout's own ground, so the infart runs level from the ring to the lot: snigelLevel), or else at the
// highest ground under the lot. Call once the lots have put Snigel where it stands (SITES.snigel)
const lotTop = natural => {
  const [x0, x1, z0, z1] = SNIGEL_TANK.lot
  let top = -Infinity
  for (let x = x0; x <= x1; x += 2) for (let z = z0; z <= z1; z += 2) top = Math.max(top, natural(...snigelAt(x, z)))
  return top
}
// the ground the lot is levelled at: its roundabout's (its node's height, the road's surface, less ROAD_UP), so the
// infart meets the ring level; laid: lots.js layAll's (Snigels infart's ring), N: the network
export const snigelLevel = (laid, N) => { const l = laid?.find(q => q?.name === 'Snigels infart'), y = l?.ring != null ? N.nodes[l.ring]?.y : null; return y == null ? null : y - ROAD_UP }
export function siteGround(natural, level = null) {
  const [x0, x1, z0, z1] = SNIGEL_TANK.lot, [sx, sz] = SITES.snigel, c = Math.cos(SITES.snigelFace), s = Math.sin(SITES.snigelFace)
  const [a0, a1, b0, b1] = SNIGEL_TANK.apron
  const top = level ?? lotTop(natural)
  return (x, z) => {
    const nat = natural(x, z), dx = x - sx, dz = z - sz, K = SITES.snigelK ?? 1, lx = (dx * c - dz * s) / K, lz = (dx * s + dz * c) / K
    const e = K * Math.min(Math.hypot(Math.max(0, x0 - lx, lx - x1), Math.max(0, z0 - lz, lz - z1)),
      Math.hypot(Math.max(0, a0 - lx, lx - a1), Math.max(0, b0 - lz, lz - b1)))
    if (e <= 0) return top
    const w = Math.abs(top - nat) * 2 + 4
    return e >= w ? nat : lerp(top, nat, smooth(0, w, e))
  }
}
// The ground levelled under a site's flat lot (roadland.js groundOf's pads: beds the ground lies flush with), so the lot
// neither sinks into a slope nor stands on one: Snigel's (SNIGEL_TANK.lot) at the highest natural ground under it.
// Rows of narrow strips, so the level patch is the lot's rectangle (a strip's round ends stick out only its half width)
export function sitePads(natural, level = null) {
  // (at its roundabout's ground (siteGround's level), or the highest ground under it; the ground cut or filled to it)
  const W = 3, out = []
  const y = (level ?? lotTop(natural)) + ROAD_UP
  // (the lot, and the tankers' apron beside it at the same height)
  for (const [u0, u1, v0, v1] of [SNIGEL_TANK.lot, SNIGEL_TANK.apron]) for (let z = v0 + W / 2; z <= v1 - W / 2 + 1e-6; z += (v1 - v0 - W) / Math.ceil((v1 - v0 - W) / 2)) {
    // (plain objects, not arrays with extras, so they outlast the network's copies: roadgraph.js cloneNet)
    const pt = ([px, pz]) => ({ 0: px, 1: pz, y, w: W }), a = pt(snigelAt(u0 + W / 2, z)), b = pt(snigelAt(u1 - W / 2, z))
    out.push({ line: [a, b], w: W, disc: true })
  }
  return out
}
// Box Schakt's yard (sites.js schakt(), turned SITES.schaktA; schaktAt gives the world point), in its own frame: r0 runs along
// z = 34. slab: the gravel [x0, x1, z0, z1]. The dump trucks' home is the loading spot (home), where the loader (at
// `loader`, digging from the heap at `heap`) fills each one; they come in and out by the gate (x = gate) and queue
// inside it. When the drivers have had enough (dumpState 'tired') each parks in a bay of its own on the east side: from
// home along z = cross to the aisle (x = aisle), down it and nose east into the bay (to x = bayX), `bays` of them `w`
// apart down z from z0
// Biltema's car park in its own frame (sites.js biltema)
export const BILTEMA_LOT = [-15, 18.2, -12, 20]
// (road: how far out its drive runs, on to the road before its gate)
export const SCHAKT_YARD = { slab: [-17, 29.5, -13, 22.5], home: [2, 6], gate: 2, road: 46, loader: [-3.5, 4], heap: [-10, 4.5], cross: 10.5, aisle: 14.5, bayX: 22.5, bays: 10, w: 3.3, z0: 19, dock: [[9.5, 14.5], 20] }
// What stands in the yard: its heaps (a cone each: r round, h high; the loader's own at SCHAKT_YARD.heap; kross: the
// crusher's, there once it is), the crusher's box [x0, x1, z0, z1], and the machines after the loader [x, z, the way it
// faces, its pose (excavator.js excavatorStatic)]: the heaps inside the fence and clear of the crusher's box, and no
// machine's tracks on a heap (tests/piles.test.js)
export const SCHAKT_HEAPS = [
  { x: -11.2, z: -7.4, r: 4.8, h: 4.3, n: 9, color: 0xa08960 }, { x: -4.7, z: -9.2, r: 2.7, h: 1.7, n: 8, color: 0x8f8a7a },
  { x: SCHAKT_YARD.heap[0], z: SCHAKT_YARD.heap[1], r: 4.4, h: 4, n: 9, color: 0xa08960 },
  { x: -12, z: -1, r: 4, h: 3.6, n: 9, color: 0x9a9a92, kross: true },
]
// Kreppelby's ground, in a frame turned with its towers round KREPPELBY (krepAt: from there out on the map): plaza, the concrete the
// towers and the headquarters stand on, [x0, x1, z0, z1] each; lot, the car park's slab beside it, with two rows of bays along x ([z0, z1]
// each), w wide a bay, from x[0] to x[1]; gate: where its drive leaves its +x side [z, half as wide], to: where by the road that ends
// (cityaprons.js), and path, over the grass to the plaza
export const KREP = { a: .35, plaza: [[-22, 21, -22, 9.4], [-4, 14.5, 9.4, 19]],
  lot: { slab: [-31, -7, 11.2, 28.4], rows: [[11.6, 16.2], [23.4, 28]], x: [-29.8, -10.6], w: 2.4, gate: [22, 2.6], to: [22, 29], path: [-16.6, -14.4, 9, 11.4] } }
export const krepAt = (x, z) => { const c = Math.cos(KREP.a), s = Math.sin(KREP.a); return [KREPPELBY[0] + x * c + z * s, KREPPELBY[1] - x * s + z * c] }
// (all of it levelled as one with the towers: level.js levelPads)
export const krepPads = () => [...KREP.plaza, KREP.lot.slab].flatMap(([a, b, c, d]) => {
  const r = 6, n = Math.ceil((b - a - r) / 9), m = Math.ceil((d - c - r) / 9), out = []
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const [x, z] = krepAt(a + r / 2 + (b - a - r) * i / n, c + r / 2 + (d - c - r) * j / m); out.push({ x, z, r, key: 'kreppelby' }) }
  return out
})
// The hockey rink's boards, its lamps and the stand beside it, in its own frame (turned RINK_A): its ground levelled under all of it
export const RINK_A = .1, RINK = [-15.2, 15.2, -8.2, 11.8]
export const rinkPads = () => {
  const [a, b, c, d] = RINK, C = Math.cos(RINK_A), S = Math.sin(RINK_A), [X, Z] = SITES.rink, out = []
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const x = a + 3 + (b - a - 6) * i / 4, z = c + 3 + (d - c - 6) * j / 3; out.push({ x: X + x * C + z * S, z: Z - x * S + z * C, r: 5, key: 'rink' }) }
  return out
}
export const SCHAKT_CRUSHER = [-1.4, 5.9, -10.5, -7.6]
export const SCHAKT_MACHINES = [[11.5, 6, 2.15, [0, 0, 0, 0]], [6.5, -3.5, .15, [.4, .9, 1.4, .6]], [-12, 12.5, .3, [0, 0, 0, 0]], [-5, -2.6, 2.5, [-.2, 1.5, .8, -.3]], [12.2, -7.2, 2.6, [.2, .5, .3, 0]]]
export const schaktAt = (lx, lz) => {
  const [x, z] = SITES.schakt, c = Math.cos(SITES.schaktA), s = Math.sin(SITES.schaktA)
  return [x + lx * c + lz * s, z - lx * s + lz * c]
}
// The dump trucks' haul tracks off the road to the big building sites (infra.js routes.jobs): from where they leave the
// road to HAUL_SHORT short of the site, for each project with one. A dirt road is laid along each once its project is
// bought (infra.haulRoads); the forest keeps clear of them from the start (L.haulD)
export const HAUL_SHORT = 14
// (Östbanan: off the old Helsinki road up to the railway works where Tjusterby C will stand; Tjusterby C: to the
// station's east end, beside the building (STATION_AT: not on it, where the trucks turned round in the waiting room);
// the double track, bought once the station stands: further east along the line, past the platforms' end)
const AIR_OFF = [176, 87], DC_OFF = [368, 139], RAIL_OFF = [300, 282], RAIL_AT = [282, 246], STATION_AT = [303, 251], DUBBEL_AT = [340, 250]
export const HAULS = {
  p_air1: [AIR_OFF, [AIR.x, AIR.y]], p_air2: [AIR_OFF, [AIR.x, AIR.y]], p_air3: [AIR_OFF, [AIR.x, AIR.y + 63]], p_air4: [AIR_OFF, [AIR.x + 68, AIR.y + 60]],
  p_kylning: [DC_OFF, DC_SPOTS[0]],
  p_ostbanan: [RAIL_OFF, RAIL_AT], p_station: [RAIL_OFF, STATION_AT], p_dubbel: [RAIL_OFF, DUBBEL_AT],
}
// how many dump trucks a building site has room for at once, where not two (one being loaded, one waiting its turn on
// the track: infra.js jobWay); the rest drive their usual trips meanwhile
export const HAUL_ROOM = { p_kylning: 1 }
// Where the dump trucks tip when they drive out without a building site to go to (infra.js routes.dumpers): from a point
// on the road along a dirt spur to its end, where they turn round and tip onto the pile TIP_PILE further on (sites.js
// tipPiles: brown earth, grey gravel while a väglag's order is being driven)
export const TIP_PILE = 6.5
// the round of earth at a tip's spur's end (infra.js dirtWorks draws it, fleet.js placeDirt keeps it off the roads)
export const TIP_R = 11
// TIP_SPEC: [road, a point by it, a point on the side the spur goes off to, the spur's length with the pile]. The spur
// leaves the road at a right angle from its edge: TIPS[k] = [where it leaves the road, the far end], from the road as
// drawn in data.js (the map fits them to its own streets: fleet.js placeDirt).
// Borgå's off the Emsalö road (r7), south of town
// (not by r0's lights in Borgå, where a dump truck turning in or queueing for it stood in a junction), Tjusterby's off Kungsvägen past the bus stop, Sköldvik's off the Sköldvik road, Hindhår's off
// Hindhårsvägen (r10) west of the village, into the wood north of it
export const TIP_SPEC = {
  borga: ['r7', [504, 252], [516, 258], 15], tjusterby: ['r1', [331, 181], [348, 183], 17],
  skoldvik: ['r2', [224, 499], [205, 498], 18], hindhar: ['r10', [143, 105], [143, 90], 16],
}
const spurOn = (line, w, [, at, to, len]) => {
  let best = null
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], c = line[i + 1], dx = c[0] - a[0], dz = c[1] - a[1], l2 = dx * dx + dz * dz || 1
    const t = clamp(((at[0] - a[0]) * dx + (at[1] - a[1]) * dz) / l2, 0, 1), q = [a[0] + dx * t, a[1] + dz * t], d = Math.hypot(at[0] - q[0], at[1] - q[1])
    if (!best || d < best.d) best = { d, q, t: [dx / Math.sqrt(l2), dz / Math.sqrt(l2)] }
  }
  const { q, t } = best, side = Math.sign((to[0] - q[0]) * -t[1] + (to[1] - q[1]) * t[0]) || 1, n = [-t[1] * side, t[0] * side]
  const A = [q[0] + n[0] * w / 2, q[1] + n[1] * w / 2]
  return [A, [A[0] + n[0] * len, A[1] + n[1] * len]]
}
export const TIPS = Object.fromEntries(Object.entries(TIP_SPEC).map(([k, sp]) => [k, spurOn(ROADS[sp[0]], 5, sp)]))
// The snow tip (SNOW_TIPS, fleet.js placeDirt): in winter the dump trucks take the snow from Box Schakt's yard to the
// river at Svinö and tip it off the bank into the water, and a loader there fills them with gravel for the way back.
// SNOW_TIP_SPEC: a point by Svinövägen and one on the river's side of it, on this map (world units, not the old
// board's: the old board has no Svinö). The spur runs at a right angle from the road's edge to the bank
export const SNOW_TIP_SPEC = { svino: [[1849, 541], [1830, 545]] }
export const SNOW_TIPS = {}
// The winter round (vehicles.js roam's chain): gravel from the yard or a gravel pit to a truck's väglag tip, then snow
// from a snow pile (where the towns' ploughed snow is heaped) to the snow tip, then gravel again from the nearer of
// the yard and the pits. WINTER_SPEC: near which points (world units, this map) each is put, off the street nearest
// with open ground (fleet.js placeDirt, as the tips; the E18 pit on Småindustrivägen, clear of the junctions with the
// ramps); SNOW_PILES and GRAVEL_PITS: their spurs [a, b], as TIPS
export const WINTER_SPEC = {
  // (Tjusterby's snow pile left out: its patch, by the väglag tip's, read as a second dump there)
  piles: { kungsporten: [1291, 378] },
  pits: { e18: [1272, 692], borga: [1681, 207] },
}
export const SNOW_PILES = {}, GRAVEL_PITS = {}
export const PILE_NAMES = { kungsporten: 'Snöupplag vid Kungsporten' }
export const PIT_NAMES = { e18: 'Grustag vid E18', borga: 'Grustag i Borgå' }
// where a truck stops at the snow tip: on the bank, SNOW_BACK short of the spur's end (its tail out over the water)
export const SNOW_BACK = 2
export const snowEnd = ([a, b]) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [lerp(b[0], a[0], SNOW_BACK / d), lerp(b[1], a[1], SNOW_BACK / d)] }
export const tipEnd = ([a, b]) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [lerp(b[0], a[0], TIP_PILE / d), lerp(b[1], a[1], TIP_PILE / d)] }
export const haulEnd = ([a, b]) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [lerp(b[0], a[0], HAUL_SHORT / d), lerp(b[1], a[1], HAUL_SHORT / d)] }
const AR = -AIR.a * Math.PI / 180
export const runwayLocal = (x, z) => {
  const c = Math.cos(AR), s = Math.sin(AR), dx = x - AIR.x, dz = z - AIR.y
  return [dx * c - dz * s, dx * s + dz * c]
}
export const fromRunway = (u, v) => {
  const c = Math.cos(-AR), s = Math.sin(-AR)
  return [AIR.x + u * c - v * s, AIR.y + u * s + v * c]
}

// a point in the frame of something at p turned by a (as three.js's rotation.y), lx across and lz forward
export const along = (p, a, lx, lz) => [p[0] + lx * Math.cos(a) + lz * Math.sin(a), p[1] - lx * Math.sin(a) + lz * Math.cos(a)]
// Car parks the road cars drive into (the map's `parks`; traffic.js): each at the dead end of `road`, in a frame of its own
// (at(lx, lz): the world point), its way in along -x from `edge`. `free`: the bays the road cars use, plan(bay): their
// way, as poses [lx, lz, hx, hz] (where, and which way the car's nose points): `inn` to where it stops, `back` (or null)
// where it backs out to, `out` on to where it drives off; T: [shortest, longest] stay; trim: how far short of the road's
// end the way leaves the road. rowPlan: a row of bays beside an aisle along x (in at aisle - 1.25, out at aisle + 1.45),
// a car noses into the bay at bx (facing -z if nose is 1), backs out to the west and drives back east
export const rowPlan = ({ edge, aisle, row, nose, bx, west = -Infinity }) => ({
  // (a bay near the way in turns straight in, one beside it straight off the road; one by the far end backs out short
  // of the lot's edge, west)
  inn: [...bx + 3 > edge - 2 ? [] : [[edge - 2, aisle - 1.25, -1, 0]], ...bx + 4.2 < edge - 4 ? [[bx + 4.2, aisle - 1.25, -1, 0]] : [], [bx, row - nose * .2, 0, -nose]],
  back: [[Math.max(bx - 3.6, west), aisle + 1.45, 1, 0]],
  out: [[edge - 2, aisle + 1.45, 1, 0]],
})
// Kungsporten's car park (towns.js draws it, in the site's frame: SITES.kungsporten turned kungsA): two rows of bays,
// [row centre, bays, which way a car nosed in faces], BAY wide and DEEP from x X0, the aisle between them (aisle: its
// middle) where the way in (r14) comes in. The `free` bays are left empty for the road cars that come in to park
// (traffic.js, each given the one with fewest bound for it as it sets off there): the back row's k, the front row's as
// 100 + k (driven like the meetups'), every bay but the meet bays and the staff's (`staff`: the far end of the back
// row, for the commuters who work at the stores, vehicles.js toWork) (the lamp posts stand along the front row's outer
// edge, out of the way). WEST: how far west a car backing out may go (the paving runs to X0 - 3); edge: where the lanes
// in and out start, a few units in from the lot's east end, so a car has room to swing over from r14's end into them
export const KUNGS_LOT = {
  // (its name, for debug mode)
  name: 'Kungsportens parkering',
  BAY: 2.7, DEEP: 5, X0: -20, rows: [[-.1, 13, 1], [11.4, 11, -1]], free: [5, 6, 7, 8, 9, 10, 11, 12, 100, 101, 104, 105, 108, 109], staff: [0, 1, 2, 3, 4], aisle: 5.65, edge: 14, WEST: -21.5, road: 'r14', T: [15, 40],
  at: (lx, lz) => along(SITES.kungsporten, SITES.kungsA, lx, lz),
  plan: k => k >= 100 ? KUNGS_MEET.plan(k - 100) : rowPlan({ edge: KUNGS_LOT.edge, aisle: 5.65, row: -.1, nose: 1, bx: -20 + (k + .5) * 2.7, west: -21.5 }),
  // the front row's bays kept for the raggare's meetups (KUNGS_MEET; their way in and out clears the lamp posts)
  meet: [2, 3, 6, 7, 10],
}
// The raggare's meetups (vehicles.js): they park side by side in the front row's `meet` bays, nosed in towards the road,
// in from the aisle's near lane, back out across it and away along its far lane (traffic.js toLot)
export const KUNGS_MEET = {
  road: 'r14', at: KUNGS_LOT.at, bays: KUNGS_LOT.meet,
  plan: k => {
    const bx = KUNGS_LOT.X0 + (k + .5) * KUNGS_LOT.BAY, a = KUNGS_LOT.aisle, row = KUNGS_LOT.rows[1][0]
    const e = KUNGS_LOT.edge - 2
    return { inn: [[e, a - 1.25, -1, 0], [bx + 4.2, a - 1.25, -1, 0], [bx, row + .2, 0, 1]], back: [[Math.max(bx - 3.6, KUNGS_LOT.WEST), a + 1.45, 1, 0]], out: [[e, a + 1.45, 1, 0]] }
  },
}
// Kungsporten's car park with its way in through the front (SITES.kungsGate: [its middle along x, half its width]) in
// place of the front row's last bay, not at the lot's east end: the row a bay shorter, its bays by the way in neither
// for the meetups nor the road cars (they would have to turn right round), and the cars' ways from there, in east of the
// way out: they drive on the right
export function kungsAtGate([gx, half] = SITES.kungsGate) {
  const K = KUNGS_LOT, a = K.aisle, back = K.rows[0][0], front = K.rows[1][0], out = [[gx - half - 3.6, a + 1.45, 1, 0]], bays = bx => K.X0 + (bx + .5) * K.BAY
  K.rows[1][1] = 10
  K.meet.splice(0, K.meet.length, 1, 2, 3, 6, 7)
  K.free.splice(0, K.free.length, 5, 6, 7, 8, 9, 10, 11, 12, 100, 104, 105)
  KUNGS_MEET.plan = k => {
    const bx = bays(k)
    return { inn: [[bx + 4.2, a - 1.25, -1, 0], [bx, front + .2, 0, 1]], back: [[Math.max(bx - 3.6, K.WEST), a + 1.45, 1, 0]], out }
  }
  // (the back row: those by the way in straight on from it, the others along the aisle)
  K.plan = k => {
    if (k >= 100) return KUNGS_MEET.plan(k - 100)
    const bx = bays(k), near = bx > gx - half - 2
    return { inn: [...near ? [] : [[bx + 4.2, a - 1.25, -1, 0]], [bx, back - .2, 0, -1]], back: [[Math.max(bx - 3.6, K.WEST), a + 1.45, 1, 0]], out: bx - 3.6 > gx - half - 3.6 ? [] : out }
  }
}
// The raggare's meetups at Snigel: side by side along the lot's west edge (SNIGEL_TANK.lot), nosed in to the west, in
// past the canopy and along behind it (lane z 10.5), down the aisle (x -43), and out backing towards the north, along the
// aisle and the front (the tankers' out lane) back to r23. bays: their middles along z
export const SNIGEL_MEET = {
  road: 'r23', trim: 6, at: (lx, lz) => snigelAt(lx, lz), bays: [0, 1, 2, 3, 4], Z: [-7.6, -4.8, -2, .8, 3.6],
  plan: k => {
    const bz = SNIGEL_MEET.Z[k]
    return {
      inn: [[7.6 + SNIGEL_PUMPS.X, 7.35, -1, 0], [-7.6 + SNIGEL_PUMPS.X, 7.35, -1, 0], [-14, 10.5, -1, 0], [-38, 10.5, -1, 0], [-43, bz + 4.6, 0, -1], [-47.2, bz, -1, 0]],
      back: [[-43, bz - 3.2, 0, 1]],
      out: [[-43, 10, 0, 1], [-38.5, SNIGEL_TANK.outZ, 1, 0], [4, SNIGEL_TANK.outZ, 1, 0]],
    }
  },
}
// Snigel's yard (sites.js snigel(), its frame): asphalt lanes with grass between them. shop: its middle and size [x, z],
// in the middle of the tankers' loop (SNIGEL_TANK.round: the trailer cuts in to about 7.5 from it), facing the forecourt
// (+x); grass: the islands [x0, x1, z0, z1], clear of every way across the lot
// (behind the canopy, where the shop stood; the lot's front west corner beside the raggare's way out; a strip between
// the tankers' ways in and out along the front)
export const SNIGEL_YARD = { shop: { c: [-27.5, .4], size: [5, 11] }, grass: [[6.6, 13, -11.5, -4.5], [-50, -45, 9, 20], [-25, -3, 14.4, 16.2]] }
// The grill built on to the shop where the station stands along a street (SITES.snigelK; assets/buildings/bigsheds.js
// snigelStation): on its front (+z) end, its long side to the street, its tables (TABLES, from its middle) by its east end.
// Its middle from the shop's and its size [x, z]. The tankers' loop runs round the shop's other three sides, so nothing may
// stand behind it (-x): a trailer cuts in to less than a unit from the shop's own corner there (tests/snigelyard.test.js)
export const SNIGEL_GRILL = { c: [-1.8, 7.6], size: [9, 4.2], TABLES: [[5.8, -1.25], [5.8, 1.25]] }
// Snigel's pumps (sites.js snigel(), its frame): two islands along x (at z ISLANDS), a pump at each end of each side, and
// three lanes past them (LANES), the canopy's middle at x X (west of the lot's middle, towards the raggare's bays);
// r23 comes in from +x level with them. A car leaves r23 short of its end, drives in on the
// back side (local -z) to its lane (one of the two at the back: `free`), stops at the pumps (x 0.6 + X), drives on, round in front
// of the canopy and back out onto r23. The front of the forecourt, left of the canopy, is the tankers' (SNIGEL_TANK)
export const SNIGEL_PUMPS = {
  // (its name, for debug mode)
  name: 'Snigels pumpar',
  ISLANDS: [.9, 5.1], LANES: [-1.35, 3, 7.35], X: -4, road: 'r23', free: [0, 1], trim: 6, T: [8, 18],
  at: (lx, lz) => snigelAt(lx, lz),
  plan: k => {
    // (in on the back side, straight on from r23's lane in, to the two lanes at the back: the front, to the left of
    // the canopy, is the tankers')
    const z = SNIGEL_PUMPS.LANES[k], X = SNIGEL_PUMPS.X
    return { inn: [[12, -1.35, -1, 0], [7.6 + X, z, -1, 0], [.6 + X, z, -1, 0]], back: null, out: [[-7.6 + X, z, -1, 0], [-6 + X, 9.4, 1, 0], [8.6, 9.4, 1, 0]] }
  },
}
// Snigel's shop (sites.js snigel(), its frame; its middle and size: SNIGEL_YARD.shop), from its middle: the doorway in the
// front (+x) wall [z0, z1], its height, the walls' thickness; what stands on its floor, [x0, x1, z0, z1] each: the
// shelves along the back wall, the ones in the middle, the chiller and the counter
export const SNIGEL_SHOP = { door: [3.1, 4.7], doorH: 2.35, wall: .2, inside: [[-2.25, -1.75, -5.2, 1.9], [0, .6, -4.7, .8], [-1.6, 1.4, -5.3, -4.45], [-1.8, .8, 3.05, 5.05]] }
// What of the station stops somebody on foot or in a car (firstperson.js meshFootprints), in its frame, as walk.js solidGrid
// takes them: the canopy's posts, the pumps on their islands, the vent pipes, the price sign's legs, and the shop's walls and
// what stands in it. All else is driven and walked on
export const SNIGEL_POSTS = [[-6.5, 0], [6.5, 0], [-6.5, 6], [6.5, 6]], SNIGEL_SIGN = [9.8, -8.4]
export function snigelSolids() {
  const { X, ISLANDS } = SNIGEL_PUMPS, { c: [sx, sz], size: [w, d] } = SNIGEL_YARD.shop, { door: [d0, d1], wall: t, inside } = SNIGEL_SHOP, [vx, vz] = SNIGEL_TANK.vents
  const box = ([x0, x1, z0, z1]) => ({ x: sx + (x0 + x1) / 2, z: sz + (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 })
  return [
    ...SNIGEL_POSTS.map(([x, z]) => ({ x: x + X, z, w: .5, d: .5 })),
    ...ISLANDS.map(z => ({ x: X, z, w: 6.4, d: 1.3 })),
    { x: vx, z: vz, w: .32, d: 1.32 },
    ...[-2.55, 2.55].map(k => ({ x: SNIGEL_SIGN[0] + k * Math.SQRT1_2, z: SNIGEL_SIGN[1] + k * Math.SQRT1_2, r: .28 })),
    ...[
      [-w / 2, -w / 2 + t, -d / 2, d / 2], [-w / 2, w / 2, -d / 2, -d / 2 + t], [-w / 2, w / 2, d / 2 - t, d / 2],
      [w / 2 - t, w / 2, -d / 2, d0], [w / 2 - t, w / 2, d1, d / 2],
      // (the door, open, out from the front)
      [w / 2, w / 2 + d1 - d0, d1, d1 + .08],
      ...inside,
    ].map(box),
    // (where it is drawn with a grill on the shop's end and a car wash behind the canopy: bigsheds.js snigelStation)
    ...SITES.snigelK ? [{ x: sx + SNIGEL_GRILL.c[0], z: sz + SNIGEL_GRILL.c[1], w: SNIGEL_GRILL.size[0], d: SNIGEL_GRILL.size[1] }, { x: -5.4, z: -8, w: 13, d: 5.4 }] : [],
  ]
}
// Snigel along a street, in and out by the first way in through its front (SITES.snigelGates, gateways.js) instead of a road
// at its east end: the cars' ways to the pumps and the raggare's bays from there, in east of the way out. The bays wider
// (space), as the whole station is drawn smaller there (SITES.snigelK) but not the cars, nor the tankers: the shop stands a
// little further from the back of their loop (SHOP_Z), and the way to the bays goes round in front of the grill (front)
const SHOP_Z = 1.2
export function snigelAtGate(gate = SITES.snigelGates[0], space = 3.2) {
  const M = SNIGEL_MEET, { X, LANES } = SNIGEL_PUMPS, aisle = -41.5, front = 12.7
  SNIGEL_YARD.shop.c[1] = SHOP_Z
  M.Z.splice(0, M.Z.length, ...M.bays.map(k => -8.4 + k * space))
  M.plan = k => {
    const bz = M.Z[k]
    return {
      inn: [[4.4 + X, 7.35, -1, 0], [-7.6 + X, 7.35, -1, 0], [-19, front, -1, 0], [-25, front, -1, 0], [-31, front, -1, 0], [-36, front - .6, -1, 0], [aisle, Math.min(bz + 5.2, 7.6), 0, -1], [-46.2, bz, -1, 0], [-47.4, bz, -1, 0]],
      back: [[-46.2, bz, -1, 0], [aisle, bz - 2.4, 0, 1]],
      out: [[aisle, 10, 0, 1], [-37, SNIGEL_TANK.outZ, 1, 0], [gate - 9, SNIGEL_TANK.outZ - .6, 1, 0]],
    }
  }
  SNIGEL_PUMPS.plan = k => {
    const z = LANES[k]
    return { inn: [[7.6 + X, z, -1, 0], [.6 + X, z, -1, 0]], back: null, out: [[-7.6 + X, z, -1, 0], [-6 + X, 9.4, 1, 0], [gate - 7, 9.6, 1, 0]] }
  }
}
// Hax Bil & Plåt (SITES.haxGarage, sites.js haxGarage()): the workshop along the back (z -9 to -3), three doors in it at
// DOORS, a car nosing in at each to be seen to; r12 comes in at x 12, z 0
export const HAX_GARAGE = {
  // (its name, for debug mode)
  name: 'Hax garage',
  DOORS: [-6.5, -1.5, 3.5], road: 'r12', free: [0, 1, 2], T: [25, 60],
  at: (lx, lz) => along(SITES.haxGarage, SITES.haxGarageA, lx, lz),
  plan: k => rowPlan({ edge: 12, aisle: 2, row: -3.4, nose: 1, bx: HAX_GARAGE.DOORS[k] }),
}

// how far a road's surface stands over the ground it is levelled from (what stands on a lot by it is lifted as much)
export const ROAD_UP = .14

// the bus stops (M.stops: { name: [road, point] }): the road's middle at the stop (Q) and its way there (t, along the
// road's own direction; r to the right of it), at(u): the road's middle u along it from Q, and a bay on each side
// (side 1: on the right of t, for the buses going that way; -1 the other). For each bay: shape(x, z), how far
// outside its asphalt a point is (less than 0 inside: the road's edge to the bay's, tapering at the ends), and the
// shelter behind it (shelter, shelterA its angle, facing the road)
export function busStopOn(id, road, P0) {
  const line = road.line, hw = road.w / 2, d2 = p => (p[0] - P0[0]) ** 2 + (p[1] - P0[1]) ** 2
  const i = line.reduce((b, p, j) => d2(p) < d2(line[b]) ? j : b, 0), Q = line[i]
  const a = line[Math.max(0, i - 3)], b = line[Math.min(line.length - 1, i + 3)], tl = Math.hypot(b[0] - a[0], b[1] - a[1])
  const t = [(b[0] - a[0]) / tl, (b[1] - a[1]) / tl], r = [-t[1], t[0]]
  // the road's middle near the stop, each point with how far along it is from Q (u) and its own way (dir)
  const span = BAY.L + BAY.T + 14, near = []
  for (const step of [-1, 1]) for (let j = i, u = 0; j >= 0 && j < line.length && Math.abs(u) <= span; j += step) {
    if (j !== i || step < 0) {
      const p = line[j], q = line[Math.min(line.length - 1, j + 1)], o = line[Math.max(0, j - 1)], l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1
      near.push({ p, u, dir: [(q[0] - o[0]) / l, (q[1] - o[1]) / l] })
    }
    const nx = line[j + step]; if (nx) u += step * Math.hypot(nx[0] - line[j][0], nx[1] - line[j][1])
  }
  near.sort((A, B) => A.u - B.u)
  const at = u => {
    const k = near.findIndex(n => n.u >= u)
    if (k <= 0) return near[k < 0 ? near.length - 1 : 0].p.slice(0, 2)
    const A = near[k - 1], B = near[k], f = (u - A.u) / ((B.u - A.u) || 1)
    return [lerp(A.p[0], B.p[0], f), lerp(A.p[1], B.p[1], f)]
  }
  // (the road's height there, where its line has them)
  const yAt = u => {
    const k = near.findIndex(n => n.u >= u), A = near[k <= 0 ? (k < 0 ? near.length - 1 : 0) : k - 1], B = near[k <= 0 ? (k < 0 ? near.length - 1 : 0) : k]
    return lerp(A.p.y ?? 0, B.p.y ?? 0, clamp((u - A.u) / ((B.u - A.u) || 1), 0, 1))
  }
  // (x, z) in the stop's frame: how far along the road (u) and out to the right of it (v), from its nearest point
  // (from the nearest point on the line between the road's points, not the nearest point itself: that one jumps from
  // point to point where the road bends, and the bays' edges with it, in steps)
  const frame = (x, z) => {
    let best = null
    for (let k = 0; k + 1 < near.length; k++) {
      const A = near[k], B = near[k + 1], ex = B.p[0] - A.p[0], ez = B.p[1] - A.p[1], l2 = ex * ex + ez * ez || 1
      const t = clamp(((x - A.p[0]) * ex + (z - A.p[1]) * ez) / l2, 0, 1), qx = A.p[0] + ex * t, qz = A.p[1] + ez * t, d = (x - qx) ** 2 + (z - qz) ** 2
      if (!best || d < best.d) { const l = Math.sqrt(l2); best = { d, u: lerp(A.u, B.u, t), dir: [ex / l, ez / l], qx, qz, t, ex, ez, l2 } }
    }
    if (!best) { const n = near[0]; return [n.u + (x - n.p[0]) * n.dir[0] + (z - n.p[1]) * n.dir[1], (x - n.p[0]) * -n.dir[1] + (z - n.p[1]) * n.dir[0]] }
    // (off either end of the line: on along it)
    const dx = x - best.qx, dz = z - best.qz, along = dx * best.dir[0] + dz * best.dir[1]
    return [best.u + along, dx * -best.dir[1] + dz * best.dir[0]]
  }
  const width = u => hw + BAY.W * (1 - smooth(BAY.L, BAY.L + BAY.T, Math.abs(u)))
  const bays = [1, -1].map(side => {
    const shape = (x, z) => { const [u, v0] = frame(x, z), v = v0 * side; return Math.max(v - width(u), hw - .6 - v, Math.abs(u) - BAY.L - BAY.T) }
    const S = at(0), rr = side * (hw + BAY.W + 2.6), shelter = [S[0] + r[0] * rr, S[1] + r[1] * rr]
    return { side, shape, shelter, shelterA: Math.atan2(-r[0] * side, -r[1] * side), mid: [S[0] + r[0] * side * (hw + BAY.W / 2), S[1] + r[1] * side * (hw + BAY.W / 2)] }
  })
  // what keeps houses and trees off: the bays and the shelters behind them
  const near_ = (x, z, pad = 0) => { if (Math.hypot(x - Q[0], z - Q[1]) > span + 12) return false; const [u, v] = frame(x, z); return Math.abs(u) < BAY.L + BAY.T + 2 + pad && Math.abs(v) < hw + BAY.W + 5 + pad }
  return { id, Q, t, r, hw, at, yAt, frame, bays, near: near_, C: Q }
}

// A turning loop off a road (land.js M.loops: the rubbish trucks' at Valkom in Lovisa). A truck (a bus, once) arrives
// along the road (t), turns into a short stub (left across the road, or right), round the loop (its middle on the
// left: one way), stops at the shelter, and back out of the stub onto the road the way it came. In the loop's frame (u
// from the road out to its middle, v to the right of that) the lines below are the middle of the way (the buses keep 1.3
// to its right): inn from the road to the stop, out from the stop back to the road; the road's end of both is before
// the stub, the way the buses come (c). drive: the lanes driven (for the asphalt). id: the road's street id; line: its
// line; C: the loop's middle; stopDeg: where round it the stop is; left: the loop on the left of the way in
export function turningLoop(id, line, C, stopDeg = 0, left = true) {
  const d2 = p => (p[0] - C[0]) ** 2 + (p[1] - C[1]) ** 2
  const i = line.reduce((b, p, j) => d2(p) < d2(line[b]) ? j : b, 0), Q = line[i]
  const a = line[Math.max(0, i - 2)], b = line[Math.min(line.length - 1, i + 2)], tl = Math.hypot(b[0] - a[0], b[1] - a[1])
  const Lc = Math.sqrt(d2(Q)), e = [(C[0] - Q[0]) / Lc, (C[1] - Q[1]) / Lc]
  let t = [(b[0] - a[0]) / tl, (b[1] - a[1]) / tl]
  if ((e[0] * t[1] - e[1] * t[0] < 0) === left) t = [-t[0], -t[1]] // (the loop on the left of t, or the right)
  const r = [-e[1], e[0]], c = left ? 1 : -1, W = (u, v) => [Q[0] + e[0] * u + r[0] * v, Q[1] + e[1] * u + r[1] * v]
  const R = 6.2, ring = th => W(Lc + R * Math.cos(th), R * Math.sin(th)), deg = Math.PI / 180
  // (round the ring from 120 to -120 degrees, split at the stop)
  const arc = [120, 90, 60, 30, 0, -30, -60, -90, -120], sd = clamp(stopDeg, -90, 90)
  const inn = sampleCurve([W(0, -6 * c), W(1.6, -2.4 * c), W(4, -.5 * c), W(6, .3), ...arc.filter(a => a > sd + 8).map(a => ring(a * deg)), ring(sd * deg)], 1)
  const out = sampleCurve([ring(sd * deg), ...arc.filter(a => a < sd - 8).map(a => ring(a * deg)), W(6, -.3), W(4, -.5 * c), W(1.6, -2.4 * c), W(0, -6 * c)], 1)
  // the lanes: 1.3 to the right of the way
  const lane = P => P.map((p, j) => { const q = P[Math.min(P.length - 1, j + 1)], o = P[Math.max(0, j - 1)], dx = q[0] - o[0], dz = q[1] - o[1], l = Math.hypot(dx, dz) || 1; return [p[0] - dz / l * 1.3, p[1] + dx / l * 1.3] })
  // the shelter beyond the stop, facing the loop's middle
  const th = sd * deg, rad = [e[0] * Math.cos(th) + r[0] * Math.sin(th), e[1] * Math.cos(th) + r[1] * Math.sin(th)]
  const shelter = [C[0] + rad[0] * (R + 5.4), C[1] + rad[1] * (R + 5.4)]
  return { id, C, Q, t, e, R, inn, out, drive: [lane(inn), lane(out)], road: W(0, -6 * c), left, shelter, shelterA: Math.atan2(-rad[0], -rad[1]) }
}
