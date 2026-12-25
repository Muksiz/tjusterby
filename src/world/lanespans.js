// Where a small road crosses a stream on a small bridge, or goes over the motorway on a slim one (lanebridges.js draws
// them, settle.js leaves their ground be). No three.js.
import { smooth } from './geo.js'
import { TYPES } from './roadgraph.js'

// a stretch of water this long at most is bridged; how far from the water's edge a bridge's ends are looked for (at the
// highest ground there)
const LONGEST = 34 /* draft: Gamla bron */, BANK = 4
// over the motorway: the deck this far over its asphalt, level this far out from its edges, and how steeply it comes down
// to the ground from there (gentler where there is room, up to the road's own end)
export const CLEAR = 5, SHELF = 1.2, SLOPE = .2, STEEPEST = .5
// (a motorway further over the ground than this is on a bridge itself: the small road runs on under it)
const RAISED = 3

// The bridges along a lane's samples P [[x, z]], S (how far along it each is): [[first, last]] samples of each. base: the
// ground's height; water(x, z): whether there is water
export function spansOf(P, S, base, water) {
  const out = []
  for (let i = 0; i < P.length; i++) {
    if (!water(P[i][0], P[i][1])) continue
    let j = i
    for (let k = i; k < P.length && S[k] - S[j] < 3; k++) if (water(P[k][0], P[k][1])) j = k
    const bank = (from, dir) => {
      let best = from
      for (let k = from; k >= 0 && k < P.length && Math.abs(S[k] - S[from]) <= BANK; k += dir) if (base(...P[k]) > base(...P[best]) + .05) best = k
      return best
    }
    const a = bank(i, -1), b = bank(j, 1)
    // (not one a lane ends in the water of: it would lead nowhere)
    if (a < i && b > j && S[j] - S[i] <= LONGEST) out.push([a, b])
    i = Math.max(j, b)
  }
  return out
}

// Its bridges over the motorway: [{ a, b, ys }], samples a to b with the deck's height at each. fast(x, z): the
// motorway's height there, null off it; stop(x, z): whether it has come to another road, whose edge it comes down to
export function flyoversOf(P, S, base, fast, stop = () => false) {
  const out = [], over = P.map(p => fast(p[0], p[1])), n = P.length
  for (let i = 0; i < n; i++) {
    if (over[i] == null) continue
    let j = i
    while (j + 1 < n && over[j + 1] != null) j++
    const y = Math.max(...over.slice(i, j + 1)), last = out.at(-1)
    // (one that ends on it, a way in, goes over nothing)
    if (i > 0 && j < n - 1 && y - base(...P[i - 1]) < RAISED && y - base(...P[j + 1]) < RAISED) {
      const top = y + CLEAR
      const down = (from, dir) => {
        const ys = []
        let k = from, foot = from
        // how far out the deck, coming down at SLOPE, meets the ground; the lane's own end where it is nearer
        for (; k >= 0 && k < n; k += dir) { foot = k; if (top - SLOPE * Math.max(0, Math.abs(S[k] - S[from]) - SHELF) <= base(...P[k]) || (over[k] == null && stop(...P[k]))) break }
        const run = Math.max(1, Math.abs(S[foot] - S[from]) - SHELF), end = base(...P[foot])
        // (an even fall, rounded off over its first and last fifth)
        for (k = from + dir; dir > 0 ? k <= foot : k >= foot; k += dir) {
          const t = Math.max(0, Math.abs(S[k] - S[from]) - SHELF) / run
          ys.push(top + (end - top) * (.45 * smooth(0, 1, t) + .55 * t))
        }
        return [foot, ys, (top - end) / run]
      }
      const [a, left, fall] = down(i, -1), [b, right, drop] = down(j, 1)
      // (no room to come down before the next road: none)
      if (Math.max(fall, drop) > STEEPEST) { i = j; continue }
      // (two carriageways close together: one bridge)
      if (last && a <= last.b) {
        const at = new Map(last.ys.map((v, k) => [last.a + k, v]))
        const ys = [...left.reverse(), ...Array(j - i + 1).fill(top), ...right]
        ys.forEach((v, k) => at.set(a + k, Math.max(v, at.get(a + k) ?? -Infinity)))
        last.a = Math.min(last.a, a); last.b = Math.max(last.b, b)
        last.ys = Array.from({ length: last.b - last.a + 1 }, (_, k) => at.get(last.a + k))
      } else out.push({ a, b, ys: [...left.reverse(), ...Array(j - i + 1).fill(top), ...right] })
    }
    i = j
  }
  return out
}

// (x, z) -> the motorway's height there (N: the network), or null off it
export function motorwayY(N) {
  const C = 16, cells = new Map(), key = (i, j) => i * 100003 + j
  for (const g of Object.values(N.segs)) {
    if (g.type !== 'motorvag') continue
    const half = TYPES[g.type].w / 2
    for (let k = 1; k < g.pts.length; k++) {
      const p = g.pts[k - 1], q = g.pts[k]
      for (let i = Math.floor((Math.min(p[0], q[0]) - half) / C); i <= Math.floor((Math.max(p[0], q[0]) + half) / C); i++) for (let j = Math.floor((Math.min(p[1], q[1]) - half) / C); j <= Math.floor((Math.max(p[1], q[1]) + half) / C); j++) {
        const c = cells.get(key(i, j)), s = [p, q, half]
        if (c) c.push(s); else cells.set(key(i, j), [s])
      }
    }
  }
  return (x, z) => {
    let best = null
    for (const [p, q, half] of cells.get(key(Math.floor(x / C), Math.floor(z / C))) ?? []) {
      const dx = q[0] - p[0], dz = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1)))
      if (Math.hypot(x - p[0] - dx * t, z - p[1] - dz * t) <= half) best = Math.max(best ?? -Infinity, p[2] + (q[2] - p[2]) * t)
    }
    return best
  }
}
