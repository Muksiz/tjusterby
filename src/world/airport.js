// The airport's plot on the map (issue #145): where the game builds Helsingfors-Tjusterby flygplats
// (world/sites.js, at data.js AIR, which useGamePlaces moves onto this map). On the old board the plot is a level
// clearing in the forest round Hindhår from the start; here it is laid over the real ground the same way, before
// the roads and the ground are shaped: the ground levelled to the plot's mean height and eased into the land round
// it, its streets taken off it (as the board's own roads through it are cut once the earthworks start), and kept
// clear of houses. No DOM, no three.js.
import { runwayLocal, fromRunway } from './land.js'
import { nearestOn, segsAt, splitSeg } from './roadgraph.js'
import { cutOut } from './cuts.js'
import { AIR } from './data.js'
import { lerp, smooth } from './geo.js'

// the plot in runway coordinates (u along the runway, v across it; as world/land.js levels it on the board)
// (the runway along its north edge; the terminal and its car park south of it, airportsite.js)
export const PLOT = { du: 14, v0: -26, v1: 104, blend: 40 }
// where the road to the airport ends: in the car park's south edge. It is Fallasvägen, which ran on across the plot before
export const ROAD = { u: -28, v: 101, street: 'Fallasvägen' }

// how far (x, z) is outside the plot (0 inside)
export function plotD(x, z) {
  const [u, v] = runwayLocal(x, z)
  const du = Math.max(0, Math.abs(u) - AIR.len / 2 - PLOT.du), dv = Math.max(0, v - PLOT.v1, PLOT.v0 - v)
  return Math.hypot(du, dv)
}
export const onPlot = (x, z, margin = 0) => plotD(x, z) <= margin

// natural(x, z): the ground's height. Returns { height(x, z): the ground with the plot level, airH: its height }:
// level on the plot, easing back to the ground over PLOT.blend round it.
export function levelPlot(natural) {
  let sum = 0, n = 0
  for (let u = -AIR.len / 2; u <= AIR.len / 2; u += 10) for (let v = PLOT.v0 + 6; v <= PLOT.v1; v += 10) { sum += natural(...fromRunway(u, v)); n++ }
  // (never under the sea: a plot by the shore stands a little over it)
  const airH = Math.max(.6, sum / n)
  const height = (x, z) => {
    const h = natural(x, z), d = plotD(x, z)
    return d >= PLOT.blend ? h : lerp(h, airH, 1 - smooth(0, PLOT.blend, d))
  }
  return { height, airH }
}

// Once the earthworks start (p_air1) the plot is flat all over, whatever stood on it before: the beds of the streets
// cut across it, the banks and hollows the levelling eased over. height(x, z): the ground as it is; airH: the plot's
// height; roadD(x, z): how far from a road's edge (a road off the plot keeps its bed). Returns the ground with the plot
// at airH out to FLAT.out past its edge (under all of the airport's dirt and lawn), easing back to the ground over
// FLAT.blend beyond
export const FLAT = { out: 8, blend: 12 }
export function flatPlot(height, airH, roadD = () => 99) {
  return (x, z) => {
    const d = plotD(x, z)
    if (d >= FLAT.out + FLAT.blend) return height(x, z)
    const k = (1 - smooth(FLAT.out, FLAT.out + FLAT.blend, d)) * (d <= FLAT.out ? 1 : smooth(1, 5, roadD(x, z)))
    return lerp(height(x, z), airH, k)
  }
}

// The road to the airport split off from the rest of its street, which goes as the plot is built on: N.segs' ids (none if it isn't
// there), and the node it ends at. top(x, z): how high a road lies on the ground there with the
// plot levelled, which its last stretch is eased onto
export function airRoad(N, top = null) {
  const at = fromRunway(ROAD.u, ROAD.v)
  let best = null
  for (const s of Object.values(N.segs)) if (s.street === ROAD.street) { const n = nearestOn(s.pts, at); if (!best || n.d < best.d) best = { id: s.id, d: n.d } }
  if (!best || best.d > 8) return { ids: [], node: null }
  // (the piece whose other end is off the plot)
  const node = splitSeg(N, best.id, at), end = s => { const p = s.a === node.id ? s.pts.at(-1) : s.pts[0]; return plotD(p[0], p[1]) }
  const seg = segsAt(N, node.id).reduce((a, b) => end(b) > end(a) ? b : a)
// (and the piece that goes, as it leaves the node: a road's bed lies as low as it does)
  if (top) for (const q of segsAt(N, node.id)) for (const p of q.pts) { const d = Math.hypot(p[0] - node.x, p[1] - node.z); if (p[2] != null) p[2] = lerp(top(p[0], p[1]), p[2], smooth(10, 45, d)) }
  if (node.y != null && top) node.y = top(node.x, node.z)
  return { ids: [seg.id], node }
}

// The streets that go as the plot is built on: all that run across it (cuts.js cutOut), but for the road to the airport. Returns
// { way: airRoad's, cut: cutOut's }
export function cutPlot(N, top = null) {
  const way = airRoad(N, top)
  return { way, cut: cutOut(N, s => !way.ids.includes(s.id) && s.pts.some(p => onPlot(p[0], p[1], 3)), 'flygplatsen') }
}

// the outline of plot ({ u0, u1, v0, v1 } in runway coordinates; the whole plot if none), for world/nature.js
// buildAirForest: the trees it plants on the plot (and fells for p_air0)
export const plotPoly = (p = { u0: -AIR.len / 2 - PLOT.du, u1: AIR.len / 2 + PLOT.du, v0: PLOT.v0, v1: PLOT.v1 }) =>
  [[p.u0, p.v0], [p.u1, p.v0], [p.u1, p.v1], [p.u0, p.v1]].map(([u, v]) => fromRunway(u, v))

// Visit only the grid cells inside the expanded plot. Water samples cell centres, ground samples corners.
export function visitPlot({ x0, z0, w, h }, offset, visit) {
  const margin = PLOT.blend / 2
  const corners = plotPoly()
  function bounds(axis, origin, size) {
    const values = corners.map(p => p[axis] - origin - offset)
    return [Math.max(0, Math.floor(Math.min(...values) - margin)), Math.min(size - 1, Math.ceil(Math.max(...values) + margin))]
  }
  const [a, b] = bounds(0, x0, w), [c, d] = bounds(1, z0, h)
  for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) {
    if (onPlot(x0 + i + offset, z0 + j + offset, margin)) visit(j * w + i)
  }
}
