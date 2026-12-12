// Hand-made corrections to the map's road graph (roads.js), where OpenStreetMap's roads drawn at this scale come out
// wrong. Applied before the network is written out (scripts/worldmap.js). No IO.
import { dist, lenOf, pointAt, cutAt, unit } from './geom.js'

// at: where two roads meet end to end; back: how far along each of them, from there, the line is drawn again
export const NUDGES = {
  // Golfvägen meets Kullo gårds väg, which doubled back on to Riksväg 7
  main: [{ at: [630.2, 1135.9], back: [24, 55] }],
}

// the two edges' stretches round each node replaced by one smooth curve (leaving each as it ran there), the node moved
// on to it
export function straighten(G, nudges = []) {
  for (const { at, back } of nudges) {
    const node = [...G.nodes.values()].find(n => Math.hypot(n.x - at[0], n.z - at[1]) < 3)
    const edges = node && [...G.edges.values()].filter(e => e.a === node.id || e.b === node.id)
    if (edges?.length !== 2) throw new Error(`no two roads meeting at ${at}: the map has changed, see nudge.js`)
    // (each edge from the node outwards; the longer reach goes to the edge running on towards the second of back)
    const ways = edges.map(e => ({ e, P: e.a === node.id ? e.pts : e.pts.slice().reverse() }))
    // (which is which: the one heading east is back[1]'s)
    ways.sort((u, v) => pointAt(u.P, 20)[0] - pointAt(v.P, 20)[0])
    const cuts = ways.map((w, i) => {
      const s = Math.min(back[i], lenOf(w.P) * .9), p = pointAt(w.P, s), q = pointAt(w.P, s + 3)
      return { p, s, dir: unit(p[0] - q[0], p[1] - q[1]), rest: cutAt(w.P, s)[1] }
    })
    const [A, B] = cuts, h = dist(A.p, B.p) / 3
    const c = [A.p, [A.p[0] + A.dir[0] * h, A.p[1] + A.dir[1] * h], [B.p[0] + B.dir[0] * h, B.p[1] + B.dir[1] * h], B.p]
    const bez = t => [0, 1].map(k => (1 - t) ** 3 * c[0][k] + 3 * (1 - t) ** 2 * t * c[1][k] + 3 * (1 - t) * t ** 2 * c[2][k] + t ** 3 * c[3][k])
    const n = Math.ceil((A.s + B.s) / 1.5), curve = Array.from({ length: n + 1 }, (_, i) => bez(i / n))
    // (the node where the first edge's share of the old length falls)
    const m = Math.round(n * A.s / (A.s + B.s))
    ;[node.x, node.z] = curve[m]
    const halves = [curve.slice(0, m + 1).reverse(), curve.slice(m)]
    ways.forEach((w, i) => {
      const P = [...halves[i], ...cuts[i].rest.slice(1)]
      w.e.pts = w.e.a === node.id ? P : P.reverse()
    })
  }
  return G
}
