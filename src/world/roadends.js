// Where a big road (the network's) ends and a small one (lanes.js) carries on, and where two small ones meet end to end.
// - A dirt road narrows to a small road that carries on from its end (or lies across it) over its last stretch
//   (roadgraph.js widthAlong) and fades out over it, the small road running on a little under it (roadmesh.js,
//   onasphalt.js), so one goes over into the other without a step.
// - A paved country road narrows too (roadgeom.js segShape), to the small road's own mouth (lanes.js FLARE_W), and the
//   small road is drawn from its end on: the import leaves off a road's half width from it, which left grass between them.
// - Two small roads that meet end to end each run on over the other's end, so they fade into each other (lanes.js
//   TIP_FADE) and not both into the ground.
// No DOM, no three.js.
import { segsAt, nearestOn, pointAt, lenOf, fromNode, unit, TYPES } from './roadgraph.js'
import { FLARE_W, TIP_FADE, KINDS } from './lanes.js'

const NEAR = 3.5, OVER = 4, ACROSS = 1.4
// how near a paved road's end a small road's must be; how far along it the bend to it reaches
const NEAR_TAR = 4.6, BEND = 4.5
// how near each other two small roads' ends are when they meet
const MEET = 2.2

// Marks the dead ends of network N's dirt roads that a small road (lanes) meets with its width (node.thin) and how far
// it runs on under it (node.over: OVER, or just to the middle of one that lies across the end), and those of its paved
// country roads that one carries on from (node.thin, node.tar), and unmarks the others. Returns the ids of the roads whose end changed.
export function thinEnds(N, lanes) {
  const changed = []
  const boxes = lanes.map(l => { const b = [Infinity, Infinity, -Infinity, -Infinity]; for (const [x, z] of l.pts) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], z); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], z) } return b })
  for (const nd of Object.values(N.nodes)) {
    const own = nd.kind === 'plain' || nd.kind === 'end' ? segsAt(N, nd.id) : []
    let thin, over, tar
    const by = (i, r) => { const b = boxes[i]; return nd.x > b[0] - r && nd.x < b[2] + r && nd.z > b[1] - r && nd.z < b[3] + r }
    if (own.length === 1 && own[0].type === 'grus') {
      let d = NEAR
      lanes.forEach((l, i) => {
        if (!by(i, NEAR)) return
        const o = nearestOn(l.pts, [nd.x, nd.z])
        if (o.d < d) { d = o.d; thin = Math.round((l.w - .3) * 100) / 100 }
        if (o.d < NEAR && endAt(l.pts, nd) != null) over = OVER
      })
      if (thin) over ??= ACROSS
    } else if (own.length === 1 && own[0].type === 'vag') {
      lanes.forEach((l, i) => {
        if (!by(i, NEAR_TAR) || onFrom(own[0], nd, l.pts) == null) return
        // (as wide as the small road is at its mouth)
        tar = true; thin = Math.max(thin ?? 0, Math.min(TYPES.vag.w, Math.round(l.w * (1 + 2 * FLARE_W / 2.2) * 100) / 100))
      })
    }
    if (nd.thin === thin && nd.over === over && nd.tar === tar) continue
    for (const [k, v] of Object.entries({ thin, over, tar })) if (v) nd[k] = v; else delete nd[k]
    changed.push(...own.map(s => s.id))
  }
  return changed
}
// which end of a small road's line is at node nd: 0, 1, or null
const endAt = (P, nd, near = NEAR) => { const d = [P[0], P[P.length - 1]].map(p => Math.hypot(p[0] - nd.x, p[1] - nd.z)), e = d[0] <= d[1] ? 0 : 1; return d[e] < near ? e : null }
// ... and carries on from paved road seg's end there: not one that comes to the road's side from behind its end
function onFrom(seg, nd, P) {
  const e = endAt(P, nd, NEAR_TAR)
  if (e == null) return null
  const d = outOf(seg, nd), q = pointAt(e ? [...P].reverse() : P, 3)
  return (q[0] - nd.x) * d[0] + (q[1] - nd.z) * d[1] > .3 ? e : null
}
// the way on past road seg's end at node nd
const outOf = (seg, nd) => { const p = pointAt(fromNode(seg, nd.id), 3); return unit(nd.x - p[0], nd.z - p[1]) }

// small road l as it is drawn: run on in under each narrowed end it starts from
const narrowed = N => Object.values(N.nodes).filter(nd => nd.tar || nd.over)
export function runUnder(N, l, ends = narrowed(N)) {
  let pts = l.pts
  for (const nd of ends) {
    if (nd.tar) { pts = runTo(N, nd, l, pts); continue }
    if (!nd.over || nd.over < OVER) continue
    const e = endAt(l.pts, nd)
    if (e == null) continue
    const seg = segsAt(N, nd.id)[0], R = seg.a === nd.id ? seg.pts : [...seg.pts].reverse()
    // (from its middle out, the road's own way)
    const in_ = [OVER + 2, OVER, 2, .5].map(s => { const p = pointAt(R, s); return [p[0], p[1]] })
    const mine = e ? [...pts].reverse() : pts, from = nearestOn(mine, [nd.x, nd.z]).s + 1.5
    // (what of it lies past the end, on the wide road, left out: it doubled back there)
    pts = [...in_, ...after(mine, from)]
    if (e) pts.reverse()
  }
  return pts === l.pts ? l : { ...l, pts }
}
// the points of line P past `from` along it, its last always
function after(P, from) {
  let at = 0
  return P.filter((p, i, A) => { if (i) at += Math.hypot(p[0] - A[i - 1][0], p[1] - A[i - 1][1]); return i === A.length - 1 || at > from })
}
// ... and from the end of a paved road (node nd): a curve out of the road's own way there into its own
function runTo(N, nd, l, pts) {
  if (endAt(l.pts, nd, NEAR_TAR) == null) return pts
  const seg = segsAt(N, nd.id)[0], e = onFrom(seg, nd, l.pts)
  if (e == null) return pts
  const mine = e ? [...pts].reverse() : pts, s = Math.min(BEND, lenOf(mine) * .6), b = pointAt(mine, s), c = pointAt(mine, s + .5)
  const d = outOf(seg, nd), t = unit(c[0] - b[0], c[1] - b[1]), k = Math.hypot(b[0] - nd.x, b[1] - nd.z)
  const in_ = [2, 1].map(v => [nd.x - d[0] * v, nd.z - d[1] * v]), n = Math.max(4, Math.ceil(k / .8)), curve = []
  for (let i = 0; i <= n; i++) {
    const u = i / n, h1 = 2 * u ** 3 - 3 * u * u + 1, h2 = (u ** 3 - 2 * u * u + u) * k, h3 = 3 * u * u - 2 * u ** 3, h4 = (u ** 3 - u * u) * k
    curve.push([h1 * nd.x + h2 * d[0] + h3 * b[0] + h4 * t[0], h1 * nd.z + h2 * d[1] + h3 * b[1] + h4 * t[1]])
  }
  const out = [...in_, ...curve, ...after(mine, s + .3)]
  return e ? out.reverse() : out
}

// Every small road as it is drawn (the list in the same order, those drawn as they are the same objects): run on under
// the big roads' ends, and over the ends of the small ones it meets end to end
export function drawnLanes(N, lanes) {
  const ends = narrowed(N), out = lanes.map(l => runUnder(N, l, ends)), cells = new Map(), key = (x, z) => Math.floor(x / MEET) + ',' + Math.floor(z / MEET)
  const line = (l, e) => e ? [...l.pts].reverse() : l.pts
  out.forEach((l, i) => { for (const e of [0, 1]) { const p = line(l, e)[0], k = key(p[0], p[1]); if (!cells.has(k)) cells.set(k, []); cells.get(k).push([i, e, p]) } })
  return out.map((l, i) => {
    // (cobbles have no fading end: they end where they end)
    if (KINDS[l.kind].tex === 2) return l
    let pts = l.pts
    for (const e of [0, 1]) {
      const A = line(l, e), [x, z] = A[0], a = unit(x - A[1][0], z - A[1][1])
      let best = null, bd = MEET
      for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const [j, f, q] of cells.get(key(x + u * MEET, z + v * MEET)) ?? []) {
        const d = Math.hypot(q[0] - x, q[1] - z)
        if (j === i || d >= bd) continue
        // (on past it, not back alongside)
        const B = line(out[j], f), b = unit(B[1][0] - q[0], B[1][1] - q[1])
        if (a[0] * b[0] + a[1] * b[1] < -.2 || (d > .3 && a[0] * (q[0] - x) + a[1] * (q[1] - z) < -.2 * d)) continue
        bd = d; best = B
      }
      if (!best) continue
      const on = pointAt(best, Math.min(TIP_FADE, lenOf(best))), add = [[on[0], on[1]], ...(bd > .05 ? [[best[0][0], best[0][1]]] : [])]
      pts = e ? [...pts, ...add.reverse()] : [...add, ...pts]
    }
    return pts === l.pts ? l : { ...l, pts }
  })
}
