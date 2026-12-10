// Heights for the roads of the map import: every road point gets a height, so the game only has to draw them. No IO.
//
// A road lies ROAD_UP over the ground. A bridge is a level deck between its ends: over another road or a railway it
// stands CLEAR above the ground, over open water at least OVER_WATER above the sea. The roads that lead up to a
// lifted bridge climb to it on embankments no steeper than GRADE, however many junctions away that takes.
import { FLAG } from '../../src/map/tilefmt.js'

export const ROAD_UP = .2, CLEAR = 5.6, OVER_WATER = 2.4, GRADE = .05, DRY = .6

const len2 = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1])
// do the stretches a-b and c-d cross, away from their ends
function crosses(a, b, c, d) {
  const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0]
  if (Math.abs(den) < 1e-9) return false
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den
  return t > 1e-6 && t < 1 - 1e-6 && u > 1e-6 && u < 1 - 1e-6
}

// parts: [{ a, b (node keys), pts: [[x, z], …], flags, layer }]; rails: [[[x, z], …], …] (lines a bridge may cross);
// ground(x, z): the ground's height (negative under the sea). Sets each part's pts to [x, z, y].
export function roadHeights(parts, rails, ground) {
  // every stretch of every road and railway, in a grid of cells, to find what a bridge goes over
  const CELLS = 80, grid = new Map()
  const put = (p, q, part) => {
    const x0 = Math.floor(Math.min(p[0], q[0]) / CELLS), x1 = Math.floor(Math.max(p[0], q[0]) / CELLS), z0 = Math.floor(Math.min(p[1], q[1]) / CELLS), z1 = Math.floor(Math.max(p[1], q[1]) / CELLS)
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = i + ',' + j; let l = grid.get(k); if (!l) grid.set(k, l = []); l.push([p, q, part]) }
  }
  for (const part of parts) for (let i = 1; i < part.pts.length; i++) put(part.pts[i - 1], part.pts[i], part)
  for (const line of rails) for (let i = 1; i < line.length; i++) put(line[i - 1], line[i], null)
  const isBridge = p => !!(p.flags & FLAG.bridge)
  // how many levels of road or rail lie under a bridge (0: none, it spans water or a dip)
  const under = part => {
    let most = 0
    for (let i = 1; i < part.pts.length; i++) {
      const p = part.pts[i - 1], q = part.pts[i]
      const x0 = Math.floor(Math.min(p[0], q[0]) / CELLS), x1 = Math.floor(Math.max(p[0], q[0]) / CELLS), z0 = Math.floor(Math.min(p[1], q[1]) / CELLS), z1 = Math.floor(Math.max(p[1], q[1]) / CELLS)
      for (let a = x0; a <= x1; a++) for (let b = z0; b <= z1; b++) for (const [c, d, other] of grid.get(a + ',' + b) || []) {
        if (other === part || (other && (other.flags & FLAG.tunnel))) continue
        const lower = other ? (other.layer | 0) : 0
        if ((part.layer || 1) > lower && crosses(p, q, c, d)) most = Math.max(most, (part.layer || 1) - Math.max(0, lower))
      }
    }
    return most
  }

  // the nodes: where they are, the ground there, and how far over it the road is lifted
  const nodes = new Map()
  const node = (k, p) => { let n = nodes.get(k); if (!n) { const g = ground(p[0], p[1]); nodes.set(k, n = { g, base: Math.max(g, DRY), lift: 0, parts: [] }) } return n }
  for (const part of parts) {
    part.len = 0
    for (let i = 1; i < part.pts.length; i++) part.len += len2(part.pts[i - 1], part.pts[i])
    part.A = node(part.a, part.pts[0]); part.B = node(part.b, part.pts[part.pts.length - 1])
    part.A.parts.push(part); part.B.parts.push(part)
  }
  // a bridge's deck: level with its higher end, and over what it crosses
  for (const part of parts) {
    if (!isBridge(part)) continue
    const levels = under(part)
    let wet = false
    for (const p of part.pts) if (ground(p[0], p[1]) < 0) { wet = true; break }
    const top = Math.max(part.A.base, part.B.base) + (levels ? CLEAR + (levels - 1) * 5 : 0)
    part.deck = Math.max(top, wet ? OVER_WATER : 0)
    for (const n of [part.A, part.B]) n.lift = Math.max(n.lift, part.deck - n.base)
  }
  // the lift runs out along the roads at GRADE, highest first
  const todo = [...nodes.values()].filter(n => n.lift > 0).sort((a, b) => a.lift - b.lift)
  while (todo.length) {
    const n = todo.pop()
    for (const part of n.parts) {
      const m = part.A === n ? part.B : part.A, want = n.base + n.lift - GRADE * part.len - m.base
      if (want > m.lift + 1e-6) {
        m.lift = want
        // (keep the list sorted: put m back where it belongs)
        let i = todo.indexOf(m); if (i >= 0) todo.splice(i, 1)
        i = todo.findIndex(o => o.lift > m.lift); todo.splice(i < 0 ? todo.length : i, 0, m)
      }
    }
  }
  // every point's height
  for (const part of parts) {
    const ya = part.A.base + part.A.lift, yb = part.B.base + part.B.lift, bridge = isBridge(part)
    let s = 0
    part.pts = part.pts.map((p, i) => {
      if (i) s += len2(part.pts[i - 1], p)
      let y
      if (bridge) y = part.len ? ya + (yb - ya) * s / part.len : ya
      else {
        // the ground here, and what is left of the lift coming down from either end
        const lift = Math.max(part.A.lift - GRADE * s, part.B.lift - GRADE * (part.len - s), 0)
        y = Math.max(ground(p[0], p[1]), DRY) + lift
        // the ends are the nodes' own heights, whatever the ground does between
        if (i === 0) y = ya; else if (i === part.pts.length - 1) y = yb
      }
      return [p[0], p[1], y + ROAD_UP]
    })
    delete part.A; delete part.B
  }
  return parts
}
