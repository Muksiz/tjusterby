// Junctions tuned by hand in the junction editor (src/junctionedit.js, developer mode): junctiontune.json, by board,
// each junction by where it stood in the map's import ("x,z", rounded), with
//   round: how far all its kerb corners reach round, times (roadgeom.js reachOf: 1 as the road types say)
//   corners: { i: times } its i-th corner's (the order of its shape's corners) on top of that
//   move: [dx, dz] the junction moved: the roads into it bent along with it, the bend eased out over EASE units of each
//     (no further than half of a segment), the rest of the road where it was
// tuneNet applies them to the network as the import gives it, before anything else reads it (index.js, tests/mainmap.js),
// so the traffic, the ground and the forest follow a moved junction as they do the map's own roads. A junction no longer
// found (the map imported again and changed there) is left out, and listed by unmatched.
// No DOM, no three.js.
import TUNES from './junctiontune.json'
import { nameNodes } from '../debuglog.js'

export const EASE = 25
// how near a node must be to the place a tuning names to be the junction it is for
const NEAR = 3
export const keyOf = (x, z) => `${Math.round(x)},${Math.round(z)}`

// the tunings of a board: { key: tuning }
export const tunesOf = (board, table = TUNES) => table[board] ?? {}

// The node a tuning's key names: the nearest within NEAR of it (null if none)
export function nodeFor(N, key) {
  const [x, z] = key.split(',').map(Number)
  let best = null, bd = NEAR
  for (const nd of Object.values(N.nodes)) { const d = Math.hypot(nd.x - x, nd.z - z); if (d < bd) { bd = d; best = nd } }
  return best
}

// Moves node nd by (dx, dz): it and the ends of its segments there, each segment's points eased back to where they
// were over ease units of it (half of it at most, so a segment moved at both ends keeps its middle)
export function moveNode(N, nd, dx, dz, ease0 = EASE) {
  if (!dx && !dz) return
  // (where it stood in the import: junctions.js UNLIT names junctions by it)
  nd.from ??= [nd.x, nd.z]
  nd.x += dx; nd.z += dz
  for (const seg of Object.values(N.segs)) {
    for (const atStart of [true, false]) {
      if ((atStart ? seg.a : seg.b) !== nd.id) continue
      const P = seg.pts, n = P.length, s = new Float64Array(n)
      // (how far along from this end each point is)
      for (let k = 1; k < n; k++) { const i = atStart ? k : n - 1 - k, j = atStart ? k - 1 : n - k; s[i] = s[j] + Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]) }
      const total = atStart ? s[n - 1] : s[0], ease = Math.min(ease0, total / 2)
      for (let i = 0; i < n; i++) {
        const f = ease > 0 ? Math.max(0, 1 - s[i] / ease) : (i === (atStart ? 0 : n - 1) ? 1 : 0), w = f * f * (3 - 2 * f)
        if (w) { P[i][0] += dx * w; P[i][1] += dz * w }
      }
    }
  }
}

// where the roads moved off the import's places stand now, [[x, z]]: the junctions moved (by a tuning, or roadclear.js)
// and every few points of the segments roadclear.js pushed aside (.pushed)
export const movedPlaces = N => [
  ...Object.values(N.nodes).filter(nd => nd.from).map(nd => [nd.x, nd.z]),
  ...Object.values(N.segs).filter(s => s.pushed).flatMap(s => s.pts.filter((_, i) => i % 4 === 0).map(p => [p[0], p[1]]))]

// Applies a board's tunings to network N (the import's, before the lots or the player's roads are laid on it): each
// one's node gets .tune ({ round, corners }) and is moved. Returns the keys of those not found.
export function tuneNet(N, board, table = TUNES) {
  const unmatched = []
  for (const [key, t] of Object.entries(tunesOf(board, table))) {
    const nd = nodeFor(N, key)
    if (!nd) { unmatched.push(key); continue }
    nd.tune = { round: t.round ?? 1, corners: { ...t.corners } }
    nd.tuneKey = key
    if (t.move) { moveNode(N, nd, t.move[0], t.move[1]); nd.moved = [t.move[0], t.move[1]] }
  }
  return unmatched
}

// the network's node nearest p ([x, z]) within r: the one under a traffic graph node
export function nodeAt(N, p, r = 6) {
  let best = null, bd = r
  for (const nd of Object.values(N.nodes)) { const d = Math.hypot(nd.x - p[0], nd.z - p[1]); if (d < bd) { bd = d; best = nd } }
  return best
}
// every junction in K order (debuglog.js nameNodes over the traffic graph's nodes: roundabouts, lights and three arms
// or more, not two roads meeting end to end), each once with its network node: [{ nid, kid, name, kind }]. The
// junction editor's list and its Föregående/Nästa (src/junctionedit.js)
export function junctionList(graphNodes, N) {
  const seen = new Set(), out = []
  for (const n of nameNodes(graphNodes)) {
    if (n.kind === 'möte') continue
    const nd = nodeAt(N, n.node.p)
    if (!nd || seen.has(nd.id)) continue
    seen.add(nd.id)
    out.push({ nid: nd.id, kid: n.id, name: n.name, kind: n.kind })
  }
  return out.sort((a, b) => +a.kid.slice(1) - +b.kid.slice(1))
}
