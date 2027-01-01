// The trial stretch of the simhall's parkour with real momentum (story/surfrun.js): three of the rooms, laid out
// for bunnyhopping and surfing. Same coordinates as courses.js: metres at the runner's feet, the rooms at SCALE.
// assets/bath/pontoons.js draws the tiles and assets/bath/surfkit.js the ramps. No DOM, no three.js.
import { ROOMS } from './bathplan.js'
import { PASSAGE, SCALE } from './courses.js'

// Tiles are [u, v, y, kind, w, d]: u metres in from the west wall, v south of the way in, y over the deck.
// '.' gives way under whoever stays, '*' too, and is a small one on a shortcut, '^' throws one up, '+' is green:
// safe, saves the place, has to be touched, and sends one off at `push` m/s at least.
// hold, size and push of a room: how long a tile carries (s), how big it is, and the push of the long green tile in the passage to the next room.
// ramps: the line of the ridge, [u, v, y]; both faces fall away from it and either can be surfed.
const ROOMS_ON = [
  { room: 'gron', entry: null, start: -54, exit: -54, hold: .55, push: 7.2, size: [3.2, 3.6], tiles: [
    [5, 0, 1, 'start', 4, 5, 7.4], [10.4, .4, 1], [15, 2.4, 1.1], [19, 5, 1.25], [22.4, 1.4, 1, '*'], [23.6, 6.8, 1.4], [28.4, 6.4, 1.4], [30.2, .8, 1, '*'],
    [32.8, 4.2, 1.3], [36.8, 1.4, 1.5], [41.6, -.6, 1.7], [47, -1, 1.9], [52.6, -.4, 1.8]] },
  { room: 'kanal', entry: -87, exit: -87, hold: .42, push: 9, size: [2.8, 3], tiles: [
    [3.6, .8, 1.5], [9.2, -.8, 1.5], [15.2, 1, 1.5], [21.6, -1, 1.5], [24.8, 1.6, 1.5, '*'], [28.4, 1, 1.5], [34.6, -1.6, 1.5, '*'], [35.6, 1.4, 1.5], [43.6, 0, 1.5], [53, 0, 1.5, '+', 4, 5, 9],
    [60.6, -1, 1.6], [68.4, 1.1, 1.6], [72.4, -1.4, 1.6, '*'], [76.6, 1.2, 1.6], [84.4, -1.5, 1.6, '*'], [85.2, 1.2, 1.6], [94, -1, 1.6], [96.6, 1.6, 1.6, '*'], [102.8, .8, 1.6], [111, 0, 1.6]] },
  { room: 'hall', entry: -45, exit: null, hold: .35, size: [2.8, 3], tiles: [
    [5.5, 0, 1.5], [13, 0, 1.5, '^', 4, 4], [188, 7, 3, 'finish', 14, 17]],
  ramps: [
    [[23, -1.6, 13.6], [36, -1.9, 11.2], [50, -.6, 9.2], [64, 3.4, 9], [75, 8.6, 11.3]],
    [[84, 16.4, 9.2], [96, 19.6, 7.8], [109, 20.4, 7.2], [121, 18, 7.7], [131, 13, 9.4]],
    [[137, 5.8, 8.2], [149, 1.4, 7.2], [161, .7, 6.8], [173, 3.2, 8.2]],
  ] },
]
export const SPRING = 22.4
// a ramp's half width, and how steep its faces are (1.35: 53 degrees, too steep to stand on)
export const RAMP = { half: 4, slope: 1.35, thick: 1.5 }
const WAY = 1 // metres between a ridge's points

export const sections = [], track = [], ramps = []
let east = 0, centre = 0
for (const r of ROOMS_ON) {
  const { box: [west, end], y, h } = ROOMS[r.room], door = r.entry ?? r.start
  const s = { room: r.room, index: sections.length, entry: r.entry, exit: r.exit, dx: east - west, dz: centre - door, y, height: h * SCALE, first: track.length, hold: r.hold }
  sections.push(s)
  const X = u => east * SCALE + u, Z = v => centre * SCALE + v
  for (const [u, v, y, kind = '.', w = kind === '*' ? 1.9 : r.size[0], d = kind === '*' ? 2.2 : r.size[1], push = 0] of r.tiles) track.push({ x: X(u), z: Z(v), y, kind, w, d, push, section: s })
  for (const line of r.ramps ?? []) ramps.push(ridge(line.map(([u, v, y]) => [X(u), Z(v), y]), s))
  if (r.exit !== null) {
    track.push({ x: (end + s.dx + PASSAGE / 2) * SCALE, z: (r.exit + s.dz) * SCALE, y: 1.5, kind: '+', w: 3.2, d: 9, push: r.push, section: s })
    east = end + s.dx + PASSAGE
    centre = r.exit + s.dz
  }
  s.end = track.length
}
// each tile lies along the way on to the next, past what is a shortcut
const main = track.filter(p => p.kind !== '*')
for (const [i, p] of main.entries()) { const q = main[i + 1]; p.yaw = q ? p.w === 3.2 ? -Math.PI / 2 : Math.atan2(p.x - q.x, p.z - q.z) : -Math.PI / 2 }
for (const [i, p] of track.entries()) if (p.kind === '*') { p.yaw = Math.atan2(track[i - 1].x - p.x, track[i - 1].z - p.z) }

// A ridge as points a metre apart, each with the way it runs (tx, tz) and how steeply it rises (g, per metre)
function ridge(line, section) {
  const pts = [], P = i => line[Math.max(0, Math.min(line.length - 1, i))]
  for (let i = 0; i + 1 < line.length; i++) {
    const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), n = Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / WAY)
    for (let j = 0; j < n + (i === line.length - 2); j++) {
      const t = j / n, [x, z, y] = [0, 1, 2].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))
      pts.push({ x, z, y })
    }
  }
  for (const [i, p] of pts.entries()) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z)
    p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; p.g = (b.y - a.y) / l
  }
  const xs = pts.map(p => p.x), zs = pts.map(p => p.z), m = RAMP.half + 1
  return { pts, section, x0: Math.min(...xs) - m, x1: Math.max(...xs) + m, z0: Math.min(...zs) - m, z1: Math.max(...zs) + m }
}

// The face under or over (x, z), into o: y its height there, side -1 or 1 (left or right of the ridge as it runs)
// and its normal (nx, ny, nz). false past its edges and its ends
export function face(ramp, x, z, o) {
  if (x < ramp.x0 || x > ramp.x1 || z < ramp.z0 || z > ramp.z1) return false
  const { pts } = ramp
  let k = 0, best = Infinity
  for (let i = 0; i < pts.length; i++) { const d = (pts[i].x - x) ** 2 + (pts[i].z - z) ** 2; if (d < best) { best = d; k = i } }
  if (k && (x - pts[k].x) * pts[k].tx + (z - pts[k].z) * pts[k].tz < 0) k--
  if (k === pts.length - 1) k--
  const p = pts[k], q = pts[k + 1], t = ((x - p.x) * p.tx + (z - p.z) * p.tz) / Math.hypot(q.x - p.x, q.z - p.z)
  if (k === 0 && t < 0 || t > 1.5 || k === pts.length - 2 && t > 1) return false
  const ux = p.tx + (q.tx - p.tx) * t, uz = p.tz + (q.tz - p.tz) * t, l = Math.hypot(ux, uz), tx = ux / l, tz = uz / l, g = p.g + (q.g - p.g) * t
  // (to the right of the way it runs: +z when it runs along +x)
  const a = -(x - p.x - (q.x - p.x) * t) * tz + (z - p.z - (q.z - p.z) * t) * tx
  if (Math.abs(a) > RAMP.half) return false
  const side = a < 0 ? -1 : 1, nx = -RAMP.slope * side * tz - g * tx, nz = RAMP.slope * side * tx - g * tz, n = Math.hypot(nx, 1, nz)
  o.y = p.y + (q.y - p.y) * t - RAMP.slope * Math.abs(a)
  o.side = side; o.nx = nx / n; o.ny = 1 / n; o.nz = nz / n
  return true
}
