// Where a wide dirt road ends and a small road carries on (or lies across its end): the wide one narrows to it over its
// last stretch (roadgraph.js widthAlong) and fades out over it, the small road running on a little under it
// (roadmesh.js, onasphalt.js), so one goes over into the other without a step. No DOM, no three.js.
import { segsAt, nearestOn, pointAt } from './roadgraph.js'

const NEAR = 3.5, OVER = 4, ACROSS = 1.4
// Marks the dead ends of network N's dirt roads that a small road (lanes) meets with its width (node.thin) and how far
// it runs on under it (node.over: OVER, or just to the middle of one that lies across the end), and unmarks the others. Returns the ids of the roads whose end changed.
export function thinEnds(N, lanes) {
  const changed = []
  const boxes = lanes.map(l => { const b = [Infinity, Infinity, -Infinity, -Infinity]; for (const [x, z] of l.pts) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], z); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], z) } return b })
  for (const nd of Object.values(N.nodes)) {
    const own = nd.kind === 'plain' || nd.kind === 'end' ? segsAt(N, nd.id) : []
    let thin, over
    if (own.length === 1 && own[0].type === 'grus') {
      let d = NEAR
      lanes.forEach((l, i) => {
        const b = boxes[i]
        if (nd.x < b[0] - NEAR || nd.x > b[2] + NEAR || nd.z < b[1] - NEAR || nd.z > b[3] + NEAR) return
        const o = nearestOn(l.pts, [nd.x, nd.z])
        if (o.d < d) { d = o.d; thin = Math.round((l.w - .3) * 100) / 100 }
        if (o.d < NEAR && endAt(l.pts, nd) != null) over = OVER
      })
    }
    if (thin) over ??= ACROSS
    if (nd.thin === thin && nd.over === over) continue
    if (thin) Object.assign(nd, { thin, over }); else { delete nd.thin; delete nd.over }
    changed.push(...own.map(s => s.id))
  }
  return changed
}
// which end of a small road's line is at node nd: 0, 1, or null
const endAt = (P, nd) => { const d = [P[0], P[P.length - 1]].map(p => Math.hypot(p[0] - nd.x, p[1] - nd.z)), e = d[0] <= d[1] ? 0 : 1; return d[e] < NEAR ? e : null }
// small road l as it is drawn: run on in under each narrowed end it starts from
export function runUnder(N, l) {
  let pts = l.pts
  for (const nd of Object.values(N.nodes)) {
    if (!nd.over || nd.over < OVER) continue
    const e = endAt(l.pts, nd)
    if (e == null) continue
    const seg = segsAt(N, nd.id)[0], R = seg.a === nd.id ? seg.pts : [...seg.pts].reverse()
    // (from its middle out, the road's own way)
    const in_ = [OVER + 2, OVER, 2, .5].map(s => { const p = pointAt(R, s); return [p[0], p[1]] })
    const mine = e ? [...pts].reverse() : pts, from = nearestOn(mine, [nd.x, nd.z]).s + 1.5
    let at = 0
    // (what of it lies past the end, on the wide road, left out: it doubled back there)
    const own = mine.filter((p, i, A) => { if (i) at += Math.hypot(p[0] - A[i - 1][0], p[1] - A[i - 1][1]); return i === A.length - 1 || at > from })
    pts = [...in_, ...own]
    if (e) pts.reverse()
  }
  return pts === l.pts ? l : { ...l, pts }
}
