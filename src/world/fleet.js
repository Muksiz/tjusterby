// The player's trucks on the map (issue #142): Kullo åkeri's tankers and Box Schakt's dump trucks, on routes
// found along the streets (ways.js) instead of the old board's hand-written ones (world/infra.js), and built with its
// route builder (routeKit), so world/vehicles.js drives them as it does there. Also where the dump trucks tip and the
// haul tracks to the building sites (world/land.js TIPS, HAULS), worked out afresh for this map.
import { lerp, smooth, sampleCurve, BOARD, Path } from './geo.js'
import {
  SITES, DC_SPOTS, oldAt, BUS_ST, BAY, DEPOT_LOT, depotAt, SCHAKT_YARD, schaktAt, SNIGEL_TANK, snigelTankWays, snigelGateWays, snigelAt, snigelFrame, TIPS, TIP_SPEC, SNOW_TIPS, SNOW_TIP_SPEC, WINTER_SPEC, SNOW_PILES, GRAVEL_PITS, PILE_NAMES, PIT_NAMES, HAULS,
  tipEnd, TIP_R, snowEnd, haulEnd, HAUL_SHORT, HAUL_ROOM, ROAD_UP,
} from './land.js'
import { AIR } from './data.js'
import { CITY, OUTLINE, inPoly, inSouth } from './citydraft.js'
import { yardTips } from './industry.js'
import { GATE, BAYS, BAY_X, TERMINAL } from './refineryplan.js'
import { hopPieces } from './motorway.js'
import { planner, spurNear, shoreSpur, pointOn, nearJunction } from './ways.js'
import { finish } from './slices.js'

// Kullo åkeri's depot and Box Schakt's yard turned so their gates (each on its +z side) face the street nearest them,
// as on the board, where a road runs past each gate. P: the planner (ways.js)
export function faceStreets(P) {
  for (const [k, gate] of [['depot', [18, 34]], ['schakt', [SCHAKT_YARD.gate, 34]]]) {
    const [x, z] = SITES[k], q = P.snap(x, z)
    if (!q) continue
    // (the angle that turns the gate's own direction onto the street's)
    SITES[k + 'A'] = Math.atan2(q.p[0] - x, q.p[1] - z) - Math.atan2(gate[0], gate[1])
  }
  // Borgå busstation: its frame's x along the street, z = BUS_ST.road on the street's middle (the buses turn in and out
  // of it there), so turned square to the street and set back from it
  {
    const [x, z] = SITES.busSt, q = P.snap(x, z)
    if (q && q.d > 1 && !globalThis.__busFixed) {
      const u = [(q.p[0] - x) / q.d, (q.p[1] - z) / q.d]
      SITES.busStA = Math.atan2(u[0], u[1])
      SITES.busSt = [q.p[0] - u[0] * BUS_ST.road, q.p[1] - u[1] * BUS_ST.road]
    }
  }
}

// the tracks from those gates to their street (the depot's way out and in, the yard's gate), for the trees to keep off
export function gateTracks(P) {
  const D = DEPOT_LOT
  return [depotAt(D.out, D.slab[3] + 7), depotAt(D.rear, D.slab[3] + 7), schaktAt(SCHAKT_YARD.gate, 28)].map(g => {
    const q = P.snap(...g)
    return q ? [g, q.p] : [g, g]
  })
}

// A gravel pit's or snow pile's layout at its patch (sites.js stopSite): sp its spur [a, b] from the street, e where the
// truck stands; roadD(x, z): how far a point is from the nearest road's or lane's edge (the houses' lanes and
// driveways too: lanes.js), wet(x, z): water. The loader beside where
// the truck stands, its heap further out, and (a pit) two more heaps, all on the side away
// from the street (along the spur, past where the truck stands): on the side where everything is on dry ground clear of
// the roads, slid further out along the spur until it is (as far as it goes). { u, n, c: the loader, heap, parts: [{ x,
// z, r, kind: 'heap' | 'loader' }], clear }
export function pitLayout([a, b], e, roadD, wet = () => false, pit = true) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
  const at = (p, du, dn, n) => [p[0] + u[0] * du + n[0] * dn, p[1] + u[1] * du + n[1] * dn]
  const lay = (side, slide) => {
    const n = [-u[1] * side, u[0] * side], c = at(e, slide - 4, 5.5, n), heap = at(c, -1, 6.5, n)
    const parts = [{ x: c[0], z: c[1], r: 2.6, kind: 'loader' }, { x: heap[0], z: heap[1], r: pit ? 4.6 : 5, kind: 'heap' }]
    // (the other heaps further along, away from the street)
    if (pit) for (const [du, dn, r] of [[6.5, 0, 3.4], [3, 5.5, 3]]) { const p = at(heap, du, dn, n); parts.push({ x: p[0], z: p[1], r, kind: 'heap' }) }
    else { const p = at(heap, 3.4, 0, n); parts.push({ x: p[0], z: p[1], r: 3, kind: 'heap' }) }
    const clear = parts.every(q => !wet(q.x, q.z) && roadD(q.x, q.z) > q.r + 1.5)
    return { u, n, c, heap, parts, clear, slide }
  }
  let first = null
  for (let slide = 0; slide <= 20; slide += 2) for (const side of [1, -1]) { const L = lay(side, slide); first ??= L; if (L.clear) return L }
  return first
}

// A pit's or pile's patch (pitLayout's arguments): the round of bare earth that holds where the truck stands and all
// of its layout's parts, { x, z, R } (dirtLevel levels it, infra.js dirtWorks lays the earth on it)
export function pitPatch(sp, roadD, wet, pit) {
  const e = tipEnd(sp), { parts } = pitLayout(sp, e, roadD, wet, pit), pts = [{ x: e[0], z: e[1], r: 3 }, ...parts]
  const x = pts.reduce((t, q) => t + q.x, 0) / pts.length, z = pts.reduce((t, q) => t + q.z, 0) / pts.length
  return { x, z, R: Math.max(...pts.map(q => Math.hypot(q.x - x, q.z - z) + q.r + 1.5)) }
}

// Kullo åkeri's lot (land.js DEPOT_LOT) levelled at the depot's own ground: level.js levels a circle round the depot, which
// the lot's far corners reach out of. Flat LOT_EDGE out past the asphalt (the terrain is drawn as triangles between
// points some way apart), then eased back as a patch is. Once faceStreets has turned the depot
export const LOT_EDGE = 4
function lotLevel(height, roadD) {
  const [x0, x1, z0, z1] = DEPOT_LOT.slab, [px, pz] = SITES.depot, c = Math.cos(SITES.depotA), s = Math.sin(SITES.depotA)
  const y = height(px, pz), E = LOT_EDGE
  let dev = 0
  for (let u = x0 - E; u <= x1 + E; u += 2) for (let v = z0 - E; v <= z1 + E; v += 2) dev = Math.max(dev, Math.abs(height(...depotAt(u, v)) - y))
  const W = dev * 2 + 4, [mx, mz] = depotAt((x0 + x1) / 2, (z0 + z1) / 2), far = Math.hypot(x1 - x0, z1 - z0) / 2 + E + W
  return (x, z) => {
    const h = height(x, z)
    if (Math.abs(x - mx) > far || Math.abs(z - mz) > far) return h
    const dx = x - px, dz = z - pz, u = dx * c - dz * s, v = dx * s + dz * c
    const d = Math.hypot(Math.max(0, x0 - u, u - x1), Math.max(0, z0 - v, v - z1)) - E
    return d >= W ? h : lerp(h, y, (1 - smooth(0, W, d)) * smooth(1, 5, roadD(x, z)))
  }
}

// The dirt patches levelled, and Kullo åkeri's lot (lotLevel) (the tips', the snow piles' and the gravel pits'): height(x, z) the ground as it is, roadD
// how far from a road's or a lane's edge (lanes.js: the lanes are drawn on the ground as it was, so it stays under them). Each patch flat at the mean of the ground under it (R round where the trucks stand, the
// tips' less), eased back to the ground round it over as far as it had to move, and never near a road (the roads keep
// their beds). A height function like the one given; cheap away from the patches (a box test each)
export const DIRT_R = { tip: 8, pile: 16, pit: 16 }
export function dirtLevel(ground, roadD, wet = () => false) {
  const height = lotLevel(ground, roadD)
  const spots = [
    // (a tip's between its spur's end and the pile beyond it, away from the street: its bus stop, in Tjusterby, keeps its ground)
    ...Object.values(TIPS).map(sp => { const [, b] = sp, e = tipEnd(sp); return { x: (e[0] + b[0]) / 2, z: (e[1] + b[1]) / 2, R: DIRT_R.tip, a: sp[0] } }),
    // (a pile's or pit's round its layout: pitPatch, at least DIRT_R)
    ...[...Object.values(SNOW_PILES).map(sp => [sp, DIRT_R.pile, false]), ...Object.values(GRAVEL_PITS).map(sp => [sp, DIRT_R.pit, true])].map(([sp, R, pit]) => { const q = pitPatch(sp, roadD, wet, pit); return { x: q.x, z: q.z, R: Math.max(R, q.R), a: sp[0] } }),
  ].map(s => {
    let sum = 0, n = 0, dev = 0
    for (let dz = -s.R; dz <= s.R; dz += 2) for (let dx = -s.R; dx <= s.R; dx += 2) if (dx * dx + dz * dz <= s.R * s.R) { sum += height(s.x + dx, s.z + dz); n++ }
    const y = sum / n
    for (let dz = -s.R; dz <= s.R; dz += 2) for (let dx = -s.R; dx <= s.R; dx += 2) if (dx * dx + dz * dz <= s.R * s.R) dev = Math.max(dev, Math.abs(height(s.x + dx, s.z + dz) - y))
    const W = dev * 2 + 4
    return { ...s, y, W, out: s.R + W }
  })
  if (!spots.length) return height
  return (x, z) => {
    const h = height(x, z)
    for (const s of spots) {
      const dx = x - s.x, dz = z - s.z
      if (Math.abs(dx) > s.out || Math.abs(dz) > s.out) continue
      const d = Math.hypot(dx, dz)
      if (d >= s.out) continue
      // (flat inside, eased out; the roads' edges kept as they are)
      const k = (d <= s.R ? 1 : 1 - smooth(s.R, s.out, d)) * smooth(1, 5, roadD(x, z))
      return k > 0 ? lerp(h, s.y, k) : h
    }
    return h
  }
}

// The ground at a bus stop (L.stops) level with its road, straight out to either side under the bays and the shelters
// behind them, eased back to the ground round about over STOP_EASE. st.yAt(u): the road's height along the stop
const STOP_EASE = 9
export function stopLevel(ground, st) {
  if (!st) return ground
  const flat = st.hw + BAY.W + 4.4, long = BAY.L + BAY.T, reach = long + flat + STOP_EASE + 4
  return (x, z) => {
    const h = ground(x, z)
    if (Math.abs(x - st.Q[0]) > reach || Math.abs(z - st.Q[1]) > reach) return h
    const [u, v] = st.frame(x, z), k = (1 - smooth(flat, flat + STOP_EASE, Math.abs(v))) * (1 - smooth(long, long + STOP_EASE, Math.abs(u)))
    return k > 0 ? lerp(h, st.yAt(u) - ROAD_UP, k) : h
  }
}

// spurNear searches only the street nearest its point, which the houses may fill: with no room there, the streets round
// about, from points on wider and wider rings (the first that fits; sizes: spurNear's options, the preferred first)
const RINGS = [0, 60, 120, 180, 240]
// (the one ending nearest [x, z], no further than far from it, of those spurNear finds from every ring's points; null if none)
function spurClosest(P, [x, z], far, ...sizes) {
  let best = null, bestD = far
  for (const d of RINGS) for (let k = 0; k < (d ? 8 : 1); k++) for (const o of sizes) {
    const sp = spurNear(P, x + Math.cos(k * Math.PI / 4) * d, z + Math.sin(k * Math.PI / 4) * d, { reach: 120, ...o })
    const e = sp && Math.hypot(sp[1][0] - x, sp[1][1] - z)
    if (sp && e < bestD) { best = sp; bestD = e }
  }
  return best
}
function spurAround(P, [x, z], ...sizes) {
  for (const d of RINGS) for (let k = 0; k < (d ? 8 : 1); k++) for (const o of sizes) {
    const sp = spurNear(P, x + Math.cos(k * Math.PI / 4) * d, z + Math.sin(k * Math.PI / 4) * d, o)
    if (sp) return sp
  }
  return null
}

// The tips and the haul tracks on this map, laid over land.js TIPS and HAULS (before the forest is planted, so it keeps
// off them, and before the dirt roads are drawn). P: the planner; clear(x, z): open ground. Each tip near where the old
// board has it (oldAt), off the street nearest it, on the side towards its old far end if that is clear.
// rail: { line: Östbanan's line here, railD(x, z), station: Tjusterby C's site, onPlot(x, z): on the airport's plot or by
// its edge (open: its houses go, and the trees there are its own) }, for the railway's building sites:
// on the old board they lie where its maker drew them, which on this map is on the line's embankment itself (a dig on
// the tracks by the platforms' end, its haul track along the line); here each is a dig of its own beside the line
// (RAIL_DIGS), its track in from a street that doesn't cross it. Every haul track starts at the nearest street point
// with open ground all the way to its site (haulTrack): not over a house, the water, the railway or another street.
// (TIP_AT: where a tip is looked for on this map instead, so that it stays there whatever ground the houses leave open)
// (Tjusterby's south of the bus stop, as near the next junction as its queue allows)
export const TIP_AT = { hindhar: [260.9, 314.8], tjusterby: [978, 700], ...(CITY === 'b' && { borga: [1430, 520] }) }
// Each patch of earth (a tip's round its spur's end, TIP_R; a pile's or pit's, pitPatch) keeps DIRT_GAP from every
// road's edge where it can (clear.roadD, dirtClear's): the spur made longer for it; the old length if nothing else fits.
export const DIRT_GAP = 8
// (a pile's or pit's patch is wider, its heaps and loader on the side away from the street: a little less)
const PIT_GAP = 6
// (how far from where each is wanted it may end up for that: the nearest that fits)
const NEAR = 150, NEAR_OUT = 320
const ringFar = (roadD, x, z, R, gap = DIRT_GAP) => { for (let k = 0; k < 32; k++) { const a = k / 32 * Math.PI * 2; if (roadD(x + Math.cos(a) * R, z + Math.sin(a) * R) <= gap) return false } return true }
// (all of a patch, R round, open ground: no house, water, road or small road under it)
const discOpen = (ok, x, z, R) => ok(x, z) && [1 / 3, 2 / 3, 1].every(f => { for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; if (!ok(x + Math.cos(a) * R * f, z + Math.sin(a) * R * f)) return false } return true })
// (the Borgå draft: no earth is tipped in town, nor on Borgbacken)
const inTown = (x, z) => CITY === 'b' && (inPoly(x, z, OUTLINE) || inSouth(x, z))
export function placeDirt(...of) { return finish(placeDirtSteps(...of)) }
// (the same a piece at a time: slices.js)
export function* placeDirtSteps(P, clear, rail = null, wet = null) {
  const roadD = clear.roadD, railD = rail?.railD ?? (() => 99)
  // (the ground a patch may lie on: open, and off the railway's embankment)
  const ground = (x, z) => clear(x, z) && railD(x, z) > RAIL_CLEAR && !inTown(x, z)
  // (the patch drawn a little wobbly round its R: infra.js dirtWorks, up to 12 % out)
  const tipFar = roadD ? sp => ringFar(roadD, sp[1][0], sp[1][1], TIP_R * 1.12) && discOpen(ground, ...tipEnd(sp), TIP_R * 1.12) : null
  for (const [k, [, at, to, len]] of Object.entries(TIP_SPEC)) {
    yield
    const o = { to: oldAt(...to), clear, room: TIP_R + 1 }
    const sp = (tipFar && spurClosest(P, TIP_AT[k] ?? oldAt(...at), NEAR, ...[len + 10, len + 14, len + 6].map(l => ({ ...o, len: l, ok: tipFar })))) ||
      spurAround(P, TIP_AT[k] ?? oldAt(...at), { to: oldAt(...to), len, clear })
    if (sp) TIPS[k] = sp
    else if (CITY) delete TIPS[k]
  }
  // (and the ones in the industry's yards: industry.js)
  if (CITY === 'b' && roadD) Object.assign(TIPS, yardTips(roadD))
  // the snow tip down to the river (wet(x, z): water; none without it)
  for (const k of Object.keys(SNOW_TIPS)) delete SNOW_TIPS[k]
  if (wet) for (const [k, [at, to]] of Object.entries(SNOW_TIP_SPEC)) {
    const sp = shoreSpur(P, at[0], at[1], { to, clear, wet })
    if (sp) SNOW_TIPS[k] = sp
  }
  // the snow piles and gravel pits (WINTER_SPEC): spurs to a patch with room beside it for a heap and its loader
  for (const [T, spec] of [[SNOW_PILES, WINTER_SPEC.piles], [GRAVEL_PITS, WINTER_SPEC.pits]]) {
    for (const k of Object.keys(T)) delete T[k]
    // (clear of the tips' and of each other's patches; a smaller one where there's no room for the bigger)
    const taken = () => [...Object.values(TIPS), ...Object.values(SNOW_PILES), ...Object.values(GRAVEL_PITS)].map(t => t[1])
    const apart = (x, z) => clear(x, z) && taken().every(t => Math.hypot(t[0] - x, t[1] - z) > 40)
    for (const [k, at] of Object.entries(spec)) {
      yield
      // (the layout as it is drawn: sites.js stopSite and index.js ask with the small roads too)
      const far = gap => sp => { const q = pitPatch(sp, clear.dirtD ?? roadD, wet ?? (() => false), T === GRAVEL_PITS); return ringFar(roadD, q.x, q.z, Math.max(q.R, T === GRAVEL_PITS ? DIRT_R.pit : DIRT_R.pile) * 1.12, gap) && discOpen(ground, q.x, q.z, q.R * 1.12) }
      // (near where it is wanted, with the gap or a smaller one, before going further afield as it did)
      const sp = (roadD && (spurClosest(P, at, NEAR, ...[30, 36, 42, 26].map(len => ({ len, clear: apart, room: 16, ok: far(PIT_GAP) }))) ||
        spurClosest(P, at, NEAR, ...[30, 36, 26].map(len => ({ len, clear: apart, room: 12, ok: far(3) }))) ||
        // (none near, in a town with no room: the nearest outside it, round about)
        spurClosest(P, at, NEAR_OUT, ...[30, 36, 42].map(len => ({ len, clear: apart, room: 16, ok: far(PIT_GAP) }))))) ||
        spurAround(P, at, { len: 20, clear: apart, room: 16 }, { len: 16, clear: apart, room: 12 })
      if (sp) T[k] = sp
    }
  }
  // (the ground a haul track crosses: open, and off the railway's embankment)
  yield
  const track = clear.track ?? clear, open = (x, z) => track(x, z) && railD(x, z) > RAIL_CLEAR
  const RAIL = oldAt(282, 246)
  const site = { p_air1: [AIR.x, AIR.y], p_air2: [AIR.x, AIR.y], p_air3: [AIR.x, AIR.y + 63], p_air4: [AIR.x + 68, AIR.y + 60], p_kylning: DC_SPOTS[0].slice(0, 2), p_ostbanan: RAIL, p_station: RAIL, p_dubbel: RAIL }
  // the railway's digs: beside the line, clear of it, each its own (the dig's patch round its pad, HAUL_SHORT short of
  // the track's end)
  // (on the station's side of the line if a street reaches it there without crossing the line, else on the other)
  const pads = {}, tracks = {}
  if (rail?.line?.length > 1 && rail.station) {
    for (const [id, along] of Object.entries(RAIL_DIGS)) for (const off of [RAIL_OFF, -RAIL_OFF]) {
      const want = besideLine(rail.line, rail.station, along, off)
      const taken = Object.values(pads)
      const pad = want && fitPad(want, (x, z) => ground(x, z) && taken.every(t => Math.hypot(t[0] - x, t[1] - z) > PAD * 2.4) && railD(x, z) > PAD + RAIL_CLEAR)
      const way = pad && haulTrack(P, pad, open, { pad: PAD })
      if (way) { pads[id] = pad; tracks[id] = way; break }
    }
  }
  // (the airport's stages share one track off the road: the plot itself is open, its houses gone)
  yield
  const airOpen = (x, z) => rail?.onPlot?.(x, z) || open(x, z)
  const air = haulTrack(P, [AIR.x, AIR.y], airOpen)
  // (the cooling water's dig, bought once Googol's data centre stands: in front of the building, not under it)
  {
    const to = site.p_kylning, q = haulTrack(P, to, airOpen, { pad: SITE_PAD })?.[0] ?? P.snap(...to)?.p
    if (q) {
      const d = Math.hypot(q[0] - to[0], q[1] - to[1]) || 1, taken = Object.values(pads)
      const pad = fitPad([to[0] + (q[0] - to[0]) / d * SITE_PAD, to[1] + (q[1] - to[1]) / d * SITE_PAD], (x, z) => ground(x, z) && taken.every(t => Math.hypot(t[0] - x, t[1] - z) > PAD * 2.4))
      // (off a junction if it can be, as every track)
      const way = pad && (haulTrack(P, pad, open, { pad: PAD, reach: 120 }) ?? haulTrack(P, pad, open, { pad: PAD, gap: 0, verge: 10 }))
      if (way) { pads.p_kylning = pad; tracks.p_kylning = way }
    }
  }
  for (const [id, to] of Object.entries(site)) {
    let q, end
    // (from the street to the pad, and on HAUL_SHORT past it, where land.js haulEnd puts the pad back; with no open way
    // to it, as the old board has it)
    const t = tracks[id]
    if (t) {
      q = t[0]
      const d = Math.hypot(pads[id][0] - q[0], pads[id][1] - q[1]) || 1
      end = [pads[id][0] + (pads[id][0] - q[0]) / d * HAUL_SHORT, pads[id][1] + (pads[id][1] - q[1]) / d * HAUL_SHORT]
    } else {
      q = id.startsWith('p_air') ? air?.[0] : haulTrack(P, to, airOpen, { pad: SITE_PAD })?.[0]
      q ??= P.snap(...to)?.p
      if (!q) continue
      // (a site close by the road: the track still runs a little way in, so the trucks leave the road to be loaded)
      const d = Math.hypot(to[0] - q[0], to[1] - q[1]), k = Math.max(d, HAUL_SHORT + 10) / (d || 1)
      end = [q[0] + (to[0] - q[0]) * k, q[1] + (to[1] - q[1]) * k]
    }
    HAULS[id] = [q, end]
  }
}

// the railway's building sites, by how far along the line from Tjusterby C each dig is (east, the way the old board's
// double track went, is +): Östbanan's works west of where the station comes, the station's beside the building past
// the platforms' end (sites.js station: 28 either side of its middle), the double track's further east
export const RAIL_DIGS = { p_ostbanan: -75, p_station: 42, p_dubbel: 115 }
// how far from the line's middle a dig is wanted, the open ground a haul track keeps off it (the embankment), and the
// radius of a dig's patch (infra.js dirtWorks draws it 11 round, a little ragged)
export const RAIL_OFF = 26, RAIL_CLEAR = 10, PAD = 12
// (a site the import fitted a room round, a data centre: the last of its track, inside that room, is the site's own)
const SITE_PAD = 26

// the point `along` units along a line (a list of [x, z]) from its point nearest `from`, `off` out to the side `from`
// is on (east: along the way the line's x grows). Null past the line's ends
export function besideLine(line, from, along, off) {
  const s = [0]
  for (let i = 1; i < line.length; i++) s.push(s[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
  let bi = 0, bd = Infinity
  line.forEach((p, i) => { const d = Math.hypot(p[0] - from[0], p[1] - from[1]); if (d < bd) { bd = d; bi = i } })
  const east = line.at(-1)[0] >= line[0][0] ? 1 : -1, want = s[bi] + along * east
  if (want < 0 || want > s.at(-1)) return null
  let i = 1
  while (i < line.length - 1 && s[i] < want) i++
  const a = line[i - 1], b = line[i], l = (s[i] - s[i - 1]) || 1, u = (want - s[i - 1]) / l
  const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], p = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]
  // (the side the station is on)
  const sb = line[bi], tb = line[Math.min(line.length - 1, bi + 1)], ta = line[Math.max(0, bi - 1)]
  const side = Math.sign((from[0] - sb[0]) * -(tb[1] - ta[1]) + (from[1] - sb[1]) * (tb[0] - ta[0])) || 1
  return [p[0] - t[1] * off * side, p[1] + t[0] * off * side]
}

// the nearest point to `want` where a dig's patch, PAD round, is all open ground (ok), searched in rings out to far
export function fitPad(want, ok, { far = 60, step = 2 } = {}) {
  const fits = (x, z) => ok(x, z) && [PAD / 2, PAD].every(r => Array.from({ length: 12 }, (_, k) => k * Math.PI / 6).every(a => ok(x + Math.cos(a) * r, z + Math.sin(a) * r)))
  for (let d = 0; d <= far; d += step) {
    const n = d ? Math.ceil(d * 2 * Math.PI / step) : 1
    for (let k = 0; k < n; k++) { const x = want[0] + Math.cos(k / n * 2 * Math.PI) * d, z = want[1] + Math.sin(k / n * 2 * Math.PI) * d; if (fits(x, z)) return [x, z] }
  }
  return null
}

// A haul track to a building site at `to`: from the street point (P.roads, every `step` along each) nearest it whose
// straight way there is open ground (ok), from `verge` off the road's middle to `pad` short of the site (the dig
// itself is checked on its own), and none within gap of a junction. -> [the street point, to], or null when there is none within reach
export function haulTrack(P, to, ok, { reach = 240, step = 3, pad = 0, gap = 30, verge = 6 } = {}) {
  const cands = []
  // (not off a junction: a truck slowing to turn in would stand in it)
  for (const r of P.roads) for (let s = 0; s <= r.len; s += step) {
    if (nearJunction(P, r.id, s, gap)) continue
    const q = pointOn(r, s), d = Math.hypot(to[0] - q[0], to[1] - q[1])
    if (d <= reach && d > pad + 6) cands.push([d, q])
  }
  cands.sort((a, b) => a[0] - b[0])
  for (const [d, q] of cands) {
    const u = [(to[0] - q[0]) / d, (to[1] - q[1]) / d]
    let fine = true
    for (let k = verge; k <= d - pad && fine; k += 1.5) fine = ok(q[0] + u[0] * k, q[1] + u[1] * k)
    if (fine) return [q, to]
  }
  return null
}

// The pieces (for infra.js route) of a way along the streets: streets(a, b) from point a to point b, each snapped to the
// street nearest, round the roundabouts on it (a street's piece ends where it meets a ring, not at the ring's middle);
// { pieces, from, to: the street points }, or null when there is none. offRoad(a, b): a track on the ground between two
// points off the road, if they are apart.
export function streetWays(L, kit, P) {
  const { ringWay, toRing } = kit, roadOf = id => L.net.street?.(id) ?? L.net.graph.roads[id]
  const ringOf = n => ({ at: n.ring.at, ro: n.ring.ro, ri: n.ring.ri, y: n.ring.y })
  function streets(a, b, e18 = true) {
    // (the motorway's end at the map's edge, or the street nearest)
    const end = p => P.ends?.find(e => Math.hypot(e.p[0] - p[0], e.p[1] - p[1]) < .5) ?? P.snap(...p), A = end(a), B = end(b)
    if (!A || !B) return null
    const legs = P.way(A, B, e18)
    if (!legs) return null
    const out = []
    legs.forEach((l, i) => {
      if (l.hop) { out.push(...hopPieces(l.hop)); return }
      const prev = legs[i - 1], next = legs[i + 1]
      // (where leg g meets ring n: on the side of it that the leg's other end, at s, lies)
      const meets = (n, g, s) => toRing(ringOf(n), g.id, pointOn(roadOf(g.id), s)).at(-1)
      if (l.ring) { out.push(ringWay(ringOf(l.ring))(meets(l.ring, prev, prev.s0), meets(l.ring, next, next.s1))); return }
      const p0 = prev?.ring ? meets(prev.ring, l, l.s1) : pointOn(roadOf(l.id), l.s0)
      const p1 = next?.ring ? meets(next.ring, l, l.s0) : pointOn(roadOf(l.id), l.s1)
      out.push([l.id, p0, p1, 1.3])
    })
    return { pieces: out, from: A.p, to: B.p, len: legs.reduce((t, l) => t + (l.ring ? 0 : l.hop ? l.hop.len : Math.abs(l.s1 - l.s0)), 0), e18: legs.some(l => l.hop) }
  }
  // (the same without the motorway: for the trips driven out and back along one path, which its one-way ramps can't be)
  const plain = (a, b) => streets(a, b, false)
  const offRoad = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]) > 1.5 ? [['field', a, b, 0]] : []
  return { streets, plain, offRoad }
}

// a path turned end for end (infra.js route's: its lane stays on the side it was on, driven against its s as poseOnPath
// does with dir -1)
export function turned(P) {
  const n = P.n, Q = new Path(Array.from({ length: n }, (_, i) => [P.x[n - 1 - i], P.z[n - 1 - i]]), null)
  for (let i = 0; i < n; i++) Q.y[i] = P.y[n - 1 - i]
  Q.ids = [...P.ids].reverse(); Q.lane = [...P.lane].reverse(); Q.laneAt = s => P.laneAt(P.len - s); Q.e18 = P.e18
  return Q
}

// Debug mode's summoned vehicles (vehicles.js debugSummon): ways through junction node (a graph node, not a
// roundabout's) from each of its arms to each other, as the fleets' routes are made (kit.route over streetWays'
// streets). Each starts reach units out along one arm and ends as far out along another, a little further out for each
// way from (and to) the same arm, so two summoned at the same end do not stand on each other. Returns the paths.
export function junctionRoutes(L, kit, node, { reach = 60, P = planner(L.net.graph) } = {}) {
  if (!node || node.ring) return []
  const { streets } = streetWays(L, kit, P), R = L.net.graph.roads
  const arms = []
  for (const m of node.m) {
    const r = R[m.id]
    if (!r) continue
    for (const dir of m.end == null ? [1, -1] : [m.end === 0 ? 1 : -1]) arms.push({ r, s: m.s, dir })
  }
  const at = (A, k) => pointOn(A.r, Math.max(2, Math.min(A.r.len - 2, A.s + A.dir * (reach + 9 * k))))
  const out = []
  arms.forEach((A, i) => arms.forEach((B, j) => {
    if (i === j) return
    const w = streets(at(A, j), at(B, i))
    if (w?.pieces.length) out.push(kit.route(w.pieces))
  }))
  return out
}

// L: the land (L.net.graph, L.height); kit: infra.js routeKit(L, out). Returns the routes world/vehicles.js reads
// (infra.routes): lastbil and lastbilHem (a way out and home for each of the depot's bays), dumpers (a way to each tip),
// yard, loadAt, dock, jobs, coffee, hax.
export function fleetRoutes(...of) { return finish(fleetRoutesSteps(...of)) }
// (the same a piece at a time: slices.js)
export function* fleetRoutesSteps(L, kit, P = planner(L.net.graph)) {
  const { route, track } = kit
  const { streets, plain, offRoad } = streetWays(L, kit, P)
  const routes = {}

  // ----- Kullo åkeri's tankers -----
  // out of the depot's lot as on the board (a way in and a way out for each bay), then along the streets: every other
  // one (the first bought among them) to deliver at the Snigel petrol station, the rest off the board to the east,
  // towards Kotka, and back the same way
  {
    const D = DEPOT_LOT, lotY = L.height(...SITES.depot) + .2
    const lot = corners => ({ pts: corners.slice(1).flatMap((q, k) => track(depotAt(...corners[k]), depotAt(...q)).slice(k ? 1 : 0)).map(p => Object.assign(p, { y: lotY })) })
    const lotIn = depotAt(D.rear, D.slab[3] + 7), lotOut = depotAt(D.out, D.slab[3] + 7), bx = (D.x[0] + D.x[1]) / 2
    const bays = Array.from({ length: D.bays }, (_, i) => D.z0 - i * D.w)
    const fromBay = bz => ['lot', lot([[bx, bz], [D.front, bz], [D.front, D.south], [D.out, D.south], [D.out, D.slab[3] + 2]]), null, 0]
    const toBay = bz => ['lot', lot([[D.rear, D.slab[3] + 2], [D.rear, bz], [bx, bz]]), null, 0]
    // the Snigel station: in along the front's near lane, down beside the forecourt to the lids, out round the loop to the
    // west and back along the front's far lane (land.js SNIGEL_TANK); between the lot and Snigels infart each by a long S
    // of its own (snigelTankWays: in off the near lane, out across the apron onto the far one), so they never cross
    const T = SNIGEL_TANK, [sx, sz] = SITES.snigel, gates = SITES.snigelGates
    // (along a street, by its own two ways in: land.js snigelGateWays)
    const street = gates && L.net.graph.roads[P.snap(...snigelAt(gates[0], 30))?.id]?.line
    const W = street ? snigelGateWays(street.map(p => snigelFrame(p[0], p[1]))) : snigelTankWays(), y0 = L.height(sx, sz) + ROAD_UP
    // (kept as drawn and laid: each starts and ends in the street's lane, so its lane isn't blended into the street's)
    const yard = lps => ['lot', { pts: sampleCurve(lps, 1).map(p => Object.assign(p, { y: Math.max(y0, L.height(p[0], p[1]) + ROAD_UP) })), keep: true, laid: true }, null, 0]
    const { c: [cx, cz], r: rr } = T.round
    const arc = Array.from({ length: 17 }, (_, i) => [cx + Math.cos(-Math.PI * i / 16) * rr, cz + Math.sin(-Math.PI * i / 16) * rr])
    const sIn = streets(lotOut, snigelAt(...W.leave)), sBack = streets(snigelAt(...W.join), lotIn)
    // (the straights laid a point a unit, as the curves are: sampleCurve overshoots where long and short steps meet)
    const straight = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); return Array.from({ length: n }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]) }
    const inn = () => yard([...W.inn.slice(0, -1), ...straight(W.inn.at(-1), [-9, T.inZ]), [-12.8, T.inZ - .8], [-15.6, 8.8], [-16.8, 5], T.park].map(p => snigelAt(...p)))
    const outt = () => yard((street ? [T.park, ...arc.slice(1), ...straight([cx - rr, 1.4], W.out[0]), ...W.out] : [T.park, ...arc.slice(1), [cx - rr, 7.5], [cx - rr + .6, 12.5], [cx - rr + 3, 16.4], ...straight([cx - rr + 8, T.outZ], W.out[0]), ...W.out]).map(p => snigelAt(...p)))
    const nearS = (Q, q) => { let bi = 0, bd = 1e9; for (let i = 0; i < Q.n; i++) { const d = Math.hypot(Q.x[i] - q[0], Q.z[i] - q[1]); if (d < bd) { bd = d; bi = i } } return Q.s[bi] }
    const snigel = sIn && sBack && {
      // (the zone: one in the forecourt at a time; the next waits at T.wait, just inside the mouth on the near lane, clear of
      // the way out, and goes in once the one before is back past T.clear on the far lane)
      there: bz => { const Q = route([fromBay(bz), ...offRoad(lotOut, sIn.from), ...sIn.pieces, inn()]); Q.zone = nearS(Q, snigelAt(T.wait, T.inZ)); return Q },
      back: bz => { const Q = route([outt(), ...sBack.pieces, ...offRoad(sBack.to, lotIn), toBay(bz)]); Q.zoneEnd = nearS(Q, street ? snigelAt(...W.out.at(-1)) : snigelAt(T.clear, T.outZ)); Q.unload = 10; return Q },
    }
    // off the board: each tanker that is not for Snigel has a destination of its own (exits): first the street ends at
    // the E18's own ends at the board's edge (east towards Kotka, west towards Borgå; with no way onto it, the street end
    // nearest), then the other main roads' ends (L.roadWeight 1: not the small streets), the nearest
    // the depot first. Ends within EXIT_GAP of one another count as one
    const weight = L.roadWeight ?? (() => 1), G = L.net.graph.roads, EXIT_GAP = 80
    const ends = []
    for (const r of P.roads) for (const end of [0, 1]) if (r.ends?.[end] === 'edge' && weight(r.id) <= 1) ends.push({ p: end ? r.line.at(-1) : r.line[0], id: r.id })
    const e18 = Object.values(G).filter(r => r.kind === 'e18').flatMap(r => r.ends.flatMap((e, end) => e === 'edge' ? [end ? r.line.at(-1) : r.line[0]] : []))
    const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
    const exits = []
    const add = (e, label) => { if (e && !exits.some(x => d2(x.p, e.p) < EXIT_GAP)) exits.push({ ...e, label }) }
    for (const q of [...e18].sort((a, b) => b[0] - a[0])) {
      yield
      // (out on the motorway itself where they can, else by the street that leaves the map nearest it)
      const onIt = streets(lotOut, q) && streets(q, lotIn), near = onIt ? { p: q, id: 'e18' } : [...ends].sort((a, b) => d2(a.p, q) - d2(b.p, q))[0]
      add(near, q[0] > BOARD.x1 * .5 ? 'Mot Kotka via E18' : 'Mot Borgå via E18')
    }
    const depot = SITES.depot
    for (const e of [...ends].sort((a, b) => d2(a.p, depot) - d2(b.p, depot))) add(e, `Av kartan via ${e.id.replace(/\.\d+$/, '')}`)
    // (the ways out to each and back from it: the exits with none dropped)
    const ways = []
    for (const p of exits) { yield; const e = { ...p, out: streets(lotOut, p.p), inn: streets(p.p, lotIn) }; if (e.out && e.inn) ways.push(e) }
    const far = (bz, e) => Object.assign(route([fromBay(bz), ...offRoad(lotOut, e.out.from), ...e.out.pieces]), { edgeOut: true, dest: e.label })
    const farHem = (bz, e) => Object.assign(route([...e.inn.pieces, ...offRoad(e.inn.to, lotIn), toBay(bz)]), { edgeIn: true, dest: e.label })
    if (ways.length) {
      // (every other bay to Snigel, as before; the rest round the exits in turn)
      const exitOf = i => ways[(snigel ? i >> 1 : i) % ways.length]
      routes.lastbil = []; routes.lastbilHem = []
      for (const [i, bz] of bays.entries()) {
        yield
        routes.lastbil.push(snigel && i % 2 === 0 ? snigel.there(bz) : far(bz, exitOf(i)))
        yield
        routes.lastbilHem.push(snigel && i % 2 === 0 ? snigel.back(bz) : farHem(bz, exitOf(i)))
      }
    } else if (snigel) {
      routes.lastbil = bays.map(bz => snigel.there(bz)); routes.lastbilHem = bays.map(bz => snigel.back(bz))
    }

    // ----- Näste's own tankers, from the refinery -----
    // loaded at a bay of the truck terminal (refineryplan.js TERMINAL, BAYS: each truck its bay), on east along its lane,
    // north up the terminal's east side to the avenue, west along its north lane and out through the gate's out lane
    // (the barrier lifts for it: places.js buildRefinery), then along the streets to an exit of the board, as Kullo's;
    // back in by the gate's in lane, east along the avenue's south lane, south down the terminal's west side and east
    // into its bay. The lot's ground is the levelled site's
    const zOut = GATE.z - GATE.lane, zIn = GATE.z + GATE.lane, gx = GATE.x - 1.5
    const siteLot = corners => ({ pts: corners.slice(1).flatMap((q, k) => track(corners[k], q).slice(k ? 1 : 0)).map(p => Object.assign(p, { y: L.height(p[0], p[1]) + .17 })) })
    const gateWays = []
    for (const p of exits) { yield; const e = { ...p, out: streets(GATE.end, p.p), inn: streets(p.p, GATE.end) }; if (e.out && e.inn) gateWays.push(e) }
    yield
    if (gateWays.length) {
      const wayOf = i => gateWays[i % gateWays.length]
      routes.naste = []; routes.nasteHem = []
      for (const [i, bz] of BAYS.entries()) {
        yield
        const w = wayOf(i), lot = ['lot', siteLot([[BAY_X, bz], [TERMINAL.out, bz], [TERMINAL.out, zOut], [gx, zOut]]), null, 0]
        routes.naste.push(Object.assign(route([lot, ...offRoad([gx, zOut], w.out.from), ...w.out.pieces]), { edgeOut: true, dest: w.label }))
      }
      for (const [i, bz] of BAYS.entries()) {
        yield
        const w = wayOf(i), lot = ['lot', siteLot([[gx, zIn], [TERMINAL.in, zIn], [TERMINAL.in, bz], [BAY_X, bz]]), null, 0]
        routes.nasteHem.push(Object.assign(route([...w.inn.pieces, ...offRoad(w.inn.to, [gx, zIn]), lot]), { edgeIn: true, dest: w.label }))
      }
    }
  }

  // ----- Box Schakt's dump trucks -----
  // every trip starts at the loading spot in the yard (as on the board: on the gravel, 'field' pieces with points of
  // their own, a unit apart), out through the gate and on to the street nearest it
  const Y = SCHAKT_YARD
  const yardPts = corners => {
    const pts = []
    for (let k = 1; k < corners.length; k++) {
      const [a, b] = [corners[k - 1], corners[k]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))
      for (let i = k > 1 ? 1 : 0; i <= n; i++) pts.push(schaktAt(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)))
    }
    return pts
  }
  const yardZ = p => { const [ox, oz] = SITES.schakt, c = Math.cos(SITES.schaktA), s = Math.sin(SITES.schaktA); return (p[0] - ox) * s + (p[1] - oz) * c }
  const laneOut = p => 1.6 * smooth(Y.home[1], Y.home[1] + 6, yardZ(p))
  const gateL = schaktAt(Y.gate, 28)
  const yardOut = ['field', { pts: yardPts([Y.home, [Y.gate, 28]]) }, null, laneOut], yardIn = ['field', { pts: yardPts([Y.home, [Y.gate, 28]]).reverse() }, null, laneOut]
  // (from the gate to a point, and back from it to the gate. The track from the gate out to the street has two lanes as
  // the yard has, so one coming in passes one going out: on the middle of it they met nose to nose)
  const gateTrack = (a, b) => offRoad(a, b).map(pc => [pc[0], pc[1], pc[2], 1.6])
  const fromYard = to => { const w = plain(gateL, to); return w && [yardOut, ...gateTrack(gateL, w.from), ...w.pieces] }
  // A trip to a place off the streets and home again: tail, its pieces from the street point `to` to the place, and back,
  // those pieces the other way. Where a way there or home takes the motorway, with its one-way ramps, the way home is a
  // path of its own: P.hem, laid out as it is driven and turned round to run from home (vehicles.js roam)
  const trip = (to, tail, back) => {
    const w = streets(gateL, to), h = streets(to, gateL)
    if (!w || !h || (!w.e18 && !h.e18)) { const q = fromYard(to); return q && route([...q, tail]) }
    const P = route([yardOut, ...gateTrack(gateL, w.from), ...w.pieces, tail])
    P.hem = homeWay([back, ...h.pieces, ...gateTrack(h.to, gateL), yardIn])
    return P
  }
  const homeWay = pieces => Object.assign(turned(route(pieces)), { isHem: true })
  // the tips (TIPS): each truck to one, along the streets and the spur to its end
  const tipWay = k => ['field', TIPS[k][0], tipEnd(TIPS[k]), 0]
  routes.dumpers = {}
  for (const k of Object.keys(TIPS)) {
    yield
    const Q = trip(TIPS[k][0], tipWay(k), ['field', tipEnd(TIPS[k]), TIPS[k][0], 0])
    if (Q) routes.dumpers[k] = Q
  }
  // the snow tip (SNOW_TIPS), in winter: out along its spur to the bank as to a tip (snowTip: the snow goes into the river
  // there, and a loader fills the truck with gravel for the way home)
  routes.snowTips = {}
  for (const [k, sp] of Object.entries(SNOW_TIPS)) {
    yield
    // (only ever driven home: the trucks come to it from a snow pile)
    const h = streets(sp[0], gateL), w = h?.e18 ? null : fromYard(sp[0])
    const Q = h?.e18 ? homeWay([['field', snowEnd(sp), sp[0], 0], ...h.pieces, ...gateTrack(h.to, gateL), yardIn]) : w && route([...w, ['field', sp[0], snowEnd(sp), 0]])
    if (Q) routes.snowTips[k] = Object.assign(Q, { snowTip: k })
  }
  for (const [k, Q] of Object.entries(routes.dumpers)) Q.tipKey = k
  // the winter round's legs (vehicles.js roam's chain): from one stop's patch back out along its spur, by the streets
  // to the next and in along its spur to its patch. The stops (routes.stops): 'tip:<k>' (TIPS), 'pile:<k>'
  // (SNOW_PILES), 'snow:<k>' (SNOW_TIPS) and 'pit:<k>' (GRAVEL_PITS); the legs: tip to pile, pile to snow tip, snow tip
  // to pit, pit to tip, each way there is (routes.legs['<from>><to>'])
  const stops = routes.stops = {}
  for (const [k, sp] of Object.entries(TIPS)) stops['tip:' + k] = { sp, end: tipEnd(sp) }
  for (const [k, sp] of Object.entries(SNOW_PILES)) stops['pile:' + k] = { sp, end: tipEnd(sp) }
  for (const [k, sp] of Object.entries(SNOW_TIPS)) stops['snow:' + k] = { sp, end: snowEnd(sp) }
  for (const [k, sp] of Object.entries(GRAVEL_PITS)) stops['pit:' + k] = { sp, end: tipEnd(sp) }
  routes.legs = {}
  const ids = pre => Object.keys(stops).filter(id => id.startsWith(pre))
  for (const [fa, fb] of [['tip:', 'pile:'], ['pile:', 'snow:'], ['snow:', 'pit:'], ['pit:', 'tip:']]) {
    for (const A of ids(fa)) for (const B of ids(fb)) {
      yield
      const a = stops[A], b = stops[B], w = streets(a.sp[0], b.sp[0])
      if (w) routes.legs[A + '>' + B] = Object.assign(route([['field', a.end, a.sp[0], 0], ...w.pieces, ['field', b.sp[0], b.end, 0]]), { leg: true, from: A, to: B })
    }
  }
  // the drivers' rest without coffee: each parks in a bay of its own in the yard; the loading spot and the dock as on
  // the board
  routes.yard = Array.from({ length: Y.bays }, (_, i) => {
    const bz = Y.z0 - i * Y.w
    return Object.assign(route([['field', { pts: yardPts([Y.home, [Y.home[0], Y.cross], [Y.aisle, Y.cross], [Y.aisle, bz], [Y.bayX, bz]].filter((p, k, a) => !k || Math.hypot(p[0] - a[k - 1][0], p[1] - a[k - 1][1]) > .5)) }, null, 0]]), { rest: true, yard: true })
  })
  routes.loadAt = schaktAt(...Y.home)
  const d0 = schaktAt(0, 0), d1 = schaktAt(1, 0)
  routes.dock = { s: Y.dock[1] - Y.home[1], at: schaktAt(...Y.dock[0]), dir: [d1[0] - d0[0], d1[1] - d0[1]] }
  // the building sites (HAULS): along the streets to where its haul track leaves the road, and along it
  routes.jobs = {}
  for (const [id, h] of Object.entries(HAULS)) {
    yield
    const Q = trip(h[0], ['field', h[0], haulEnd(h), 0], ['field', haulEnd(h), h[0], 0])
    if (!Q) continue
    const room = HAUL_ROOM[id] ?? (Math.hypot(haulEnd(h)[0] - h[0][0], haulEnd(h)[1] - h[0][1]) >= 45 ? 2 : 1)
    routes.jobs[id] = Object.assign(Q, { job: true, room })
  }
  // coffee at Biltema: to the street nearest the car park, in along the lane in front of the bays and nose in to one
  // (as on the board: backOut, where it reverses out to)
  {
    const [ox, oz] = SITES.biltema, a = SITES.biltemaA, c = Math.cos(a), s = Math.sin(a)
    const bilAt = (lx, lz) => [ox + lx * c + lz * s, oz - lx * s + lz * c], bilY = L.height(ox, oz) + ROAD_UP
    const gate = bilAt(-1, 22), sw = plain(gateL, gate)
    if (sw) { routes.coffee = []; for (let i = 0; i < 10; i++) {
      yield
      const bx = -12.6 + i * 3.2, onLot = [...track(gate, bilAt(bx, 15)), ...track(bilAt(bx, 15), bilAt(bx, 7)).slice(1)].map(p => Object.assign(p, { y: bilY }))
      const Q = route([yardOut, ...gateTrack(gateL, sw.from), ...sw.pieces, ...offRoad(sw.to, gate), ['lot', { pts: onLot }, null, 0]])
      routes.coffee.push(Object.assign(Q, { coffee: true, rest: true, backOut: { via: bilAt(Math.max(bx - 2, -11), 17.2), s: Q.len - 12.5 } }))
    } }
  }
  // the gravel run to Hax: from the yard along the streets to Hax Bil & Plåt's (vehicles.hax drives it out and back)
  { const w = fromYard(SITES.haxGarage); if (w) routes.hax = route(w) }
  // (debug mode: what each route is for, as infra.js names them)
  const goal = (Q, g, back, id) => { if (!Q) return; Q.goal ??= g; if (back) Q.goalBack ??= back; if (id) Q.routeId ??= id }
  ;(routes.lastbil ?? []).forEach((Q, i) => goal(Q, Q.edgeOut ? Q.dest ?? 'Av kartan' : 'Snigel: lossar bränsle', 'Hem till Kullo åkeri', `TANK:${Q.edgeOut ? 'bort' : 'snigel'}-${i + 1}`))
  ;(routes.lastbilHem ?? []).forEach((Q, i) => goal(Q, 'Hem till Kullo åkeri', null, `TANK:hem-${i + 1}`))
  ;(routes.naste ?? []).forEach((Q, i) => goal(Q, Q.dest ?? 'Av kartan', 'Till Nästes lastning', `NASTE:bort-${i + 1}`))
  ;(routes.nasteHem ?? []).forEach((Q, i) => goal(Q, 'Till Nästes lastning', null, `NASTE:hem-${i + 1}`))
  const TIP_NAMES = { skoldvik: 'Sköldvik', tjusterby: 'Tjusterby', borga: 'Borgå', hindhar: 'Hindhår', svino: 'Svinö', asfalt: 'Kullo' }
  for (const [k, Q] of Object.entries(routes.dumpers)) goal(Q, `Tippar i ${TIP_NAMES[k] ?? k}`, 'Hem till Box Schakt, lastar', `DUMP:${k}`)
  const stopName = id => { const [t, k] = id.split(':'); return t === 'tip' ? `tippen i ${TIP_NAMES[k] ?? k}` : t === 'pile' ? PILE_NAMES[k] ?? k : t === 'pit' ? PIT_NAMES[k] ?? k : `snötippen vid ${TIP_NAMES[k] ?? k}` }
  for (const [id, Q] of Object.entries(routes.legs)) goal(Q, `Till ${stopName(Q.to)}`, null, `DUMP:${id}`)
  for (const [k, Q] of Object.entries(routes.snowTips)) goal(Q, `Tippar snö i älven vid ${TIP_NAMES[k] ?? k}`, 'Hem till Box Schakt med grus', `DUMP:snö-${k}`)
  routes.coffee?.forEach((Q, i) => goal(Q, 'Fika på Biltema', 'Från fikat', `DUMP:fika-${i + 1}`))
  routes.yard.forEach((Q, i) => goal(Q, 'Vilar på gården', 'Från gården', `DUMP:gård-${i + 1}`))
  return routes
}
