// A roundabout's flared mouths: where each road meets the ring its kerbs don't stop square at the ring's edge but curve
// out round a kerb arc (FLARE_R) into it, tangent to the road's edge and to the ring, so the way in and out opens
// wider than the road, as a real one does. No three.js: roadmesh.js drawRing lays the asphalt, its edge line and its
// lip from these, roadland.js groundOf levels the ground under them (FLARE_REACH), tests/ringflare.test.js.
import { TYPES, segsAt } from './roadgraph.js'

// the kerb arc's radius; how far past the ring's edge (ro) the flares reach at most, for the ground and the snow
export const FLARE_R = 6
export const FLARE_REACH = 4.5

// where line P (from the ring outwards) gets r from C: a point, or P's nearest end
function crossing(P, C, r) {
  const d = p => Math.hypot(p[0] - C[0], p[1] - C[1]), k = P.findIndex(p => d(p) >= r)
  if (k < 1) return P[k < 0 ? P.length - 1 : 0]
  const A = P[k - 1], B = P[k], w = (r - d(A)) / (d(B) - d(A))
  return [A[0] + (B[0] - A[0]) * w, A[1] + (B[1] - A[1]) * w]
}

// the mouths of ring node nd in network N: for each road that meets it, where it crosses the ring's edge (a, radians
// round the middle; u, the way it runs there, a unit vector), its half width (hw), and each side's flare (side -1 / 1):
// how far across from the middle the road's edge is (hs), fillet (the kerb arc's middle, f), t1 (where it leaves that edge, t along u), the arc's points from the road's edge round to the ring (arc), and the angle round
// the ring where it meets it (aRing), and poly: the asphalt between road, arc and ring, a little into each
export function ringMouths(N, nd, { R: R0 = FLARE_R, step = .5 } = {}) {
  const { ro } = nd.ring, C = [nd.x, nd.z]
  return segsAt(N, nd.id).map(sg => {
    const P = sg.a === nd.id ? sg.pts : sg.pts.slice().reverse()
    // (the way the road leaves the ring: from where it crosses the ring's edge to where it is clear of the flares. Few
    // roads point straight at the middle: off is how far to the side of it, along side 1, this one's middle line passes)
    const O = crossing(P, C, ro), q = crossing(P, C, ro + FLARE_REACH), a = Math.atan2(O[1] - C[1], O[0] - C[0]), hw = TYPES[sg.type].w / 2
    const l = Math.hypot(q[0] - O[0], q[1] - O[1]), u = l > .5 ? [(q[0] - O[0]) / l, (q[1] - O[1]) / l] : [Math.cos(a), Math.sin(a)]
    const off = (O[1] - C[1]) * u[0] - (O[0] - C[0]) * u[1]
    // (the road's height t along u from the middle: along its line, between the points either side of there)
    const yAt = t => {
      let prev = null
      for (const p of P) {
        if (p[2] == null) continue
        const along = (p[0] - C[0]) * u[0] + (p[1] - C[1]) * u[1]
        if (along >= t) {
          if (!prev || along - prev[0] < 1e-6) return p[2]
          return prev[1] + (p[2] - prev[1]) * (t - prev[0]) / (along - prev[0])
        }
        prev = [along, p[2]]
      }
      return prev ? prev[1] : nd.y
    }
    // (a mouth's kerb arc tighter where the next road round the ring is so near that the two arcs would run into each other)
    const way = o => { const O = o.a === nd.id ? o.pts : o.pts.slice().reverse(), p = O.find(p => Math.hypot(p[0] - C[0], p[1] - C[1]) > ro + 6) ?? O[O.length - 1]; return Math.atan2(p[1] - C[1], p[0] - C[0]) }
    const gapTo = side => Math.min(...segsAt(N, nd.id).filter(o => o !== sg).map(o => { let d = (way(o) - a) * side; while (d <= 1e-6) d += Math.PI * 2; while (d > Math.PI * 2) d -= Math.PI * 2; return d }), Math.PI)
    const sides = [-1, 1].map(side => {
      // (hs: how far out from the ring's middle, across the road, its edge on this side runs)
      const hs = hw + off * side
      const sn = Math.sin(Math.min(Math.PI, gapTo(side)) / 2 - .02), R = Math.max(1, Math.min(R0, sn < .98 ? (ro * sn - hs) / (1 - sn) : R0))
      const n = [-u[1] * side, u[0] * side], t1 = Math.sqrt(Math.max(0, (ro + R) ** 2 - (hs + R) ** 2)), tk = Math.sqrt(Math.max(0, ro * ro - hs * hs))
      const f = [C[0] + u[0] * t1 + n[0] * (hs + R), C[1] + u[1] * t1 + n[1] * (hs + R)]
      // (the arc from the road's edge, facing back across it, round to facing the ring's middle)
      const a0 = Math.atan2(-n[1], -n[0]), a1 = Math.atan2(C[1] - f[1], C[0] - f[0])
      let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI
      const k = Math.max(4, Math.ceil(Math.abs(da) * R / step)), y1 = yAt(t1)
      const arc = Array.from({ length: k + 1 }, (_, i) => {
        const b = a0 + da * i / k, x = f[0] + Math.cos(b) * R, z = f[1] + Math.sin(b) * R
        // (its height: the ring's at the ring, the road's where it leaves the road, eased between)
        const along = (x - C[0]) * u[0] + (z - C[1]) * u[1], w = Math.min(1, Math.max(0, (along - tk) / (t1 - tk || 1)))
        return [x, z, nd.y + (y1 - nd.y) * w * w * (3 - 2 * w)]
      })
      const aRing = Math.atan2(f[1] - C[1], f[0] - C[0])
      // (the asphalt: from a little inside the road's edge at t1, round the arc to the ring, a little inside the ring,
      // back along it to the road's edge, and out along the edge again)
      // (it meets the road's edge where the circle a little inside the ring crosses the line a little inside the edge)
      const IN = .3, ri = ro - IN, te = Math.sqrt(Math.max(0, ri * ri - (hs - IN) ** 2))
      const ak = Math.atan2(u[1] * te + n[1] * (hs - IN), u[0] * te + n[0] * (hs - IN))
      let dr = ak - aRing; while (dr > Math.PI) dr -= 2 * Math.PI; while (dr < -Math.PI) dr += 2 * Math.PI
      const m = Math.max(2, Math.ceil(Math.abs(dr) * ri / step))
      const ring = Array.from({ length: m + 1 }, (_, i) => { const b = aRing + dr * i / m; return [C[0] + Math.cos(b) * ri, C[1] + Math.sin(b) * ri, nd.y] })
      const edge = (t, y) => [C[0] + u[0] * t + n[0] * (hs - IN), C[1] + u[1] * t + n[1] * (hs - IN), y]
      const poly = [edge(t1, y1), ...arc, ...ring]
      return { side, n, hs, f, t1, arc, aRing, poly }
    })
    return { id: sg.id, a, u, hw, sides }
  })
}
