// Kinks in a road eased: where its middle turns tighter than about half its width, the side line on the inside runs back
// across itself and the asphalt pinches (Emsalövägen's bridge, Kulloviksvägen). The imported roads have some dozens. Each
// such stretch, and no more of the road than it takes, is smoothed until the inner side runs forwards all the way.
// Once at load, after the map's edits (index.js, scripts/lib/mainmap.js). No DOM, no three.js.
import { TYPES, nearestOn } from './roadgraph.js'

const ROOM = .8                  // the inside of a bend keeps at least about this radius
const REACH = [6, 9, 13, 18, 24] // how far to each side of a kink the road is smoothed, tried in turn
const ROUNDS = 240               // passes of smoothing before a longer stretch is tried
const END = 4                    // units kept as they are at a road's end in a junction: the junction's own
const SHARP = Math.cos(.5)       // a corner from one step to the next this sharp is one too, however short
const EASED = new Set(['vag', 'grus', 'gata', 'sten'])

// the points where the inside of the bend, `half` from the middle, runs backwards, or the middle itself turns a sharp
// corner; from a to b
export function kinks(pts, half, a = 1, b = pts.length - 1) {
  const out = [], side = i => {
    const p = pts[Math.max(0, i - 1)], q = pts[Math.min(pts.length - 1, i + 1)], x = q[0] - p[0], z = q[1] - p[1], l = Math.hypot(x, z) || 1
    return [-z / l * half, x / l * half]
  }
  let m = side(a - 1)
  for (let i = a; i < b; i++) {
    const n = side(i), dx = pts[i][0] - pts[i - 1][0], dz = pts[i][1] - pts[i - 1][1], l = dx * dx + dz * dz
    const ex = pts[Math.min(pts.length - 1, i + 1)][0] - pts[i][0], ez = pts[Math.min(pts.length - 1, i + 1)][1] - pts[i][1]
    if (l < Math.abs((n[0] - m[0]) * dx + (n[1] - m[1]) * dz) || dx * ex + dz * ez < SHARP * Math.sqrt(l * (ex * ex + ez * ez))) out.push(i)
    m = n
  }
  return out
}

// one road's middle line eased: the new points, or null where there is nothing to ease (or no room to).
// keep: how much of each end stays as it is
export function easeLine(pts, half, keep = [END, END]) {
  const at = P => { let s = 0; return P.map((p, i) => i ? s += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0) }
  let P = pts, moved = false
  const S = at(pts), L = S[S.length - 1], first = S.findIndex(s => s >= keep[0]), last = S.findLastIndex(s => s <= L - keep[1])
  if (first < 0 || last - first < 4) return null
  const left = kinks(P, half + ROOM, Math.max(1, first), last)
  while (left.length) {
    // (those close together as one)
    const from = left.shift()
    let to = from
    while (left.length && S[left[0]] - S[to] < REACH[0]) to = left.shift()
    for (const reach of REACH) {
      let a = from, b = to
      while (a > first && S[from] - S[a] < reach) a--
      while (b < last && S[b] - S[to] < reach) b++
      const Q = P.map(p => [...p])
      let n = 0
      for (; n < ROUNDS && kinks(Q, half + ROOM, Math.max(1, a), b + 1).length; n++) {
        let was = Q[a]
        for (let i = a + 1; i < b; i++) {
          const now = [...Q[i]]
          for (const c of [0, 1]) Q[i][c] = was[c] * .25 + now[c] * .5 + Q[i + 1][c] * .25
          was = now
        }
      }
      if (n === ROUNDS) continue
      P = Q; moved = true
      break
    }
  }
  return moved ? P : null
}

// every road of the network N eased: [{ pts, was, half }], their middles now and before. A merge lane's rows (a point's
// fourth) are its own: left alone
export function easeKinks(N) {
  const out = []
  for (const s of Object.values(N.segs)) {
    if (!EASED.has(s.type) || s.pts.some(p => p[3])) continue
    const half = TYPES[s.type].w / 2, pts = easeLine(s.pts, half, [s.a, s.b].map(id => N.nodes[id].kind === 'end' ? 0 : END))
    if (!pts) continue
    out.push({ pts, was: s.pts, half })
    s.pts = pts; s.pushed = true
  }
  return out
}

// the small roads (lanes.js laneList) that ended at a road eased away from them led on to its middle, in place (they are
// drawn as far as its asphalt: lanemesh.js)
const MET = 1.5
export function followRoads(lanes, eased) {
  const box = eased.map(({ was, half }) => [0, 1].flatMap(c => { const v = was.map(p => p[c]); return [Math.min(...v) - half - MET, Math.max(...v) + half + MET] }))
  let n = 0
  for (const l of lanes) for (const last of [false, true]) {
    const p = l.pts[last ? l.pts.length - 1 : 0]
    for (let i = 0; i < eased.length; i++) {
      const [x0, x1, z0, z1] = box[i], { pts, was, half } = eased[i]
      if (p[0] < x0 || p[0] > x1 || p[1] < z0 || p[1] > z1) continue
      const old = nearestOn(was, p).d, to = nearestOn(pts, p)
      if (old > half + MET || to.d <= old || to.d < half - 1) continue
      if (last) l.pts.push(to.q); else l.pts.unshift(to.q)
      n++
      break
    }
  }
  return n
}
