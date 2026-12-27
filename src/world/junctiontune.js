// Junctions tuned by hand in the junction editor (src/devtools/junctionedit.js, developer mode): junctiontune.json, by board,
// each junction by where it stood in the map's import ("x,z", rounded), with
//   round: how far all its kerb corners reach round, times (roadgeom.js reachOf: 1 as the road types say)
//   corners: { i: times } its i-th corner's (the order of its shape's corners) on top of that
//   move: [dx, dz] the junction moved: the roads into it bent along with it, the bend eased out over EASE units of each
//     (no further than half of a segment), the rest of the road where it was
// tuneNet applies them to the network as the import gives it, before anything else reads it (index.js, scripts/lib/mainmap.js),
// so the traffic, the ground and the forest follow a moved junction as they do the map's own roads. A junction no longer
// found (the map imported again and changed there) is left out, and listed by unmatched.
// No DOM, no three.js.
import TUNES from './junctiontune.json'
import { nameNodes } from '../devtools/debuglog.js'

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
// road points P cut at [x, z] if that lies on them (within CUT_ON of their line, past the end at atStart's side and
// short of the other): the points from that end up to there dropped and the end put there, its other coordinates
// (height) taken along. Whether it was.
const CUT_ON = 1
function cutAt(P, atStart, x, z) {
  const n = P.length
  let best = null
  for (let k = 1; k < n; k++) {
    const i = atStart ? k : n - 1 - k, j = atStart ? k - 1 : n - k, a = P[j], b = P[i]
    const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz
    const t = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)) : 0
    const d = Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z)
    if (d < CUT_ON && d < (best?.d ?? Infinity)) best = { d, k, t, a, b }
  }
  if (!best || (best.k === 1 && best.t === 0) || (best.k === n - 1 && best.t === 1)) return false
  const { k, t, a, b } = best, end = a.map((v, c) => c === 0 ? x : c === 1 ? z : v + (b[c] - v) * t)
  // (on a point: that point is the new end)
  const m = k + (Math.hypot(b[0] - x, b[1] - z) < .05 && k < n - 1 ? 1 : 0)
  if (atStart) P.splice(0, m, end)
  else P.splice(n - m, m, end)
  return true
}

export function moveNode(N, nd, dx, dz, ease0 = EASE) {
  if (!dx && !dz) return
  // (where it stood in the import: junctions.js UNLIT names junctions by it)
  nd.from ??= [nd.x, nd.z]
  nd.x += dx; nd.z += dz
  for (const seg of Object.values(N.segs)) {
    for (const atStart of [true, false]) {
      if ((atStart ? seg.a : seg.b) !== nd.id) continue
      // (moved onto the road itself: it is cut there, the stretch passed dropped and nothing eased)
      // (and where no other road ends there, the node down on it, or up)
      if (cutAt(seg.pts, atStart, nd.x, nd.z)) {
        const y = seg.pts.at(atStart ? 0 : -1)[2]
        if (y != null && Object.values(N.segs).every(o => o === seg || (o.a !== nd.id && o.b !== nd.id))) nd.y = y
        continue
      }
      const P = seg.pts, n = P.length, s = new Float64Array(n)
      // (how far along from this end each point is)
      for (let k = 1; k < n; k++) { const i = atStart ? k : n - 1 - k, j = atStart ? k - 1 : n - k; s[i] = s[j] + Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]) }
      // (eased over at least 1.6 times the move: over less, a long move pushes points past the ones beyond them)
      const total = atStart ? s[n - 1] : s[0], ease = Math.min(Math.max(ease0, 1.6 * Math.hypot(dx, dz)), total / 2)
      for (let i = 0; i < n; i++) {
        const f = ease > 0 ? Math.max(0, 1 - s[i] / ease) : (i === (atStart ? 0 : n - 1) ? 1 : 0), w = f * f * (3 - 2 * f)
        if (w) { P[i][0] += dx * w; P[i][1] += dz * w }
      }
      // (moved along the road itself: where the points it passed would now be behind one nearer the end, the road
      // folds back on itself; those dropped, over the stretch it eased and as far again as it moved)
      const end = P[atStart ? 0 : n - 1], keep = P.map(() => true)
      let far = 0
      // (never its other end)
      for (let k = 1; k < n - 1; k++) {
        const i = atStart ? k : n - 1 - k
        if (s[i] > ease + Math.hypot(dx, dz)) break
        const d = Math.hypot(P[i][0] - end[0], P[i][1] - end[1])
        if (d <= far + .2) keep[i] = false; else far = d
      }
      for (let i = n - 1; i >= 0; i--) if (!keep[i]) P.splice(i, 1)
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
// junction editor's list and its Föregående/Nästa (src/devtools/junctionedit.js)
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

// Every plain junction as high as the roads that meet in it, and they as high as each other: an edit of a road's end or of
// its height can leave the node behind (drawn as a dip or a step across the road). Where all the ends agree the node goes
// to them; an end that is off is eased to the others over EVEN units of its road.
const EVEN = 16
export function evenNodes(N) {
  const ends = new Map()
  for (const s of Object.values(N.segs)) for (const [id, first] of [[s.a, true], [s.b, false]]) { if (!ends.has(id)) ends.set(id, []); ends.get(id).push({ s, first, y: s.pts.at(first ? 0 : -1)[2] }) }
  for (const [id, E] of ends) {
    const nd = N.nodes[id]
    if (nd?.kind !== 'plain' || nd.y == null || E.some(e => e.y == null || e.s.type === 'motorvag' || e.s.type === 'ramp')) continue
    const ys = E.map(e => e.y).sort((a, b) => a - b), y = ys[ys.length >> 1]
    nd.y = y
    for (const e of E) {
      const d = y - e.y, P = e.s.pts
      if (Math.abs(d) < .02 || Math.abs(d) > 1) continue
      let far = 0
      for (let k = 0, i = e.first ? 0 : P.length - 1, was = P[i]; k < P.length && far < EVEN; k++, i += e.first ? 1 : -1) { far += Math.hypot(P[i][0] - was[0], P[i][1] - was[1]); was = P[i]; const t = Math.max(0, 1 - far / EVEN); P[i][2] += d * t * t * (3 - 2 * t) }
    }
  }
}
