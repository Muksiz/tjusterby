// A house's own way out: which small roads are its driveway, that go with it when the map editor takes the house away.
// No DOM or three.js.
import { KIND } from './lanes.js'
import { nearestOn } from './roadgraph.js'

// how near a house's walls its driveway ends (the garage beside it, garages.js, reckoned in), and how near a small road
// another one's end is when it leads out of it
const AT = 4.5, JOINS = 1.6
const OWN = new Set([KIND.grus, KIND.infart, KIND.uppfart])

// how far (x, z) is from house h's walls, 0 inside
export function offWalls(h, x, z) {
  const c = Math.cos(h.a), s = Math.sin(h.a), dx = x - h.x, dz = z - h.z
  return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - h.w / 2), Math.max(0, Math.abs(dx * s + dz * c) - h.d / 2))
}

// the lanes (lanes.js) that lead only to house h: one end by it and by no other house nearer, the other end by none,
// and no other small road leading out of them on the way
export function drivesOf(h, houses, lanes) {
  const near = houses.filter(o => o !== h && Math.hypot(o.x - h.x, o.z - h.z) < 160)
  const at = p => { const d = offWalls(h, p[0], p[1]); return d < AT && near.every(o => offWalls(o, p[0], p[1]) >= d) }
  const other = p => near.some(o => offWalls(o, p[0], p[1]) < AT)
  return lanes.filter(l => {
    if (!OWN.has(l.kind)) return false
    const a = l.pts[0], b = l.pts.at(-1), out = at(a) ? b : at(b) ? a : null
    if (!out || other(out)) return false
    const door = out === a ? b : a
    return lanes.every(o => o === l || [o.pts[0], o.pts.at(-1)].every(p =>
      nearestOn(l.pts, p).d > JOINS || Math.hypot(p[0] - out[0], p[1] - out[1]) < JOINS || Math.hypot(p[0] - door[0], p[1] - door[1]) < JOINS))
  })
}
