// The airport's plot on the map (issue #145): where the game builds Helsingfors-Tjusterby flygplats
// (world/sites.js, at data.js AIR, which useGamePlaces moves onto this map). On the old board the plot is a level
// clearing in the forest round Hindhår from the start; here it is laid over the real ground the same way, before
// the roads and the ground are shaped: the ground levelled to the plot's mean height and eased into the land round
// it, its streets taken off it (as the board's own roads through it are cut once the earthworks start), and kept
// clear of houses. No DOM, no three.js.
import { runwayLocal, fromRunway } from './land.js'
import { AIR } from '../data.js'
import { lerp, smooth } from './geo.js'

// the plot in runway coordinates (u along the runway, v across it; as world/land.js levels it on the board)
export const PLOT = { du: 14, v0: -86, v1: 26, blend: 40 }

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

// N: the road network; takes off it every segment that runs onto the plot (margin out from it), and any node left
// with none. Returns the ids taken.
export function clearPlot(N, margin = 6) {
  const gone = []
  for (const [id, s] of Object.entries(N.segs)) if (s.pts.some(p => onPlot(p[0], p[1], margin))) { delete N.segs[id]; gone.push(id) }
  if (gone.length && N.nodes) {
    const used = new Set(Object.values(N.segs).flatMap(s => [s.a, s.b]))
    for (const nid of Object.keys(N.nodes)) if (!used.has(nid) && !used.has(+nid)) delete N.nodes[nid]
  }
  return gone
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
