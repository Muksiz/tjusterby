// The simhall's parkour course (story/parkour.js): one eastbound run through all the rooms, laid out for bunnyhopping and surfing.
// Metres at the runner's feet, the rooms of bathplan.js at SCALE. assets/bath/pontoons.js draws the tiles and assets/bath/surfkit.js
// the ramps. tests/parkour.test.js plays it. No DOM, no three.js.
import { ROOMS } from './bathplan.js'

// the passages between the rooms, in the rooms' own metres: how long, how wide to each side, how high
export const SCALE = 2, PASSAGE = 6, HALF_WIDTH = .95, HEAD = 2.65
// what a '^' throws one up at, unless it says something else (m/s)
export const SPRING = 22.4
// a ramp's half width, and how steep its faces are (1.35: 53 degrees, too steep to stand on)
export const RAMP = { half: 4, slope: 1.35, thick: 1.5 }

// Each room, in the order they are run: [room, z of the way in, z of the way out (null: none), how it is laid].
// Places in a room are [u, v]: u metres in from its west wall, v metres south of its north wall.
// way: the line from the passage before to the one after, and gap: metres between the tiles along it, the first and the last of them.
//   A tile y over the deck where a point says [u, v, y].
// gate: which of those tiles are green ones too, counted from 0. gold: small ones on a shortcut, [u, v, after which tile, y].
// tiles: or each tile by itself, [u, v, y, kind, w, d, push].
// ramps: the line of each ridge, [u, v, y]; both faces fall away from it and either can be surfed.
// Kinds: '.' gives way under whoever stays, '*' too, and is a small one on a shortcut, '^' throws one up (push: how fast), '+' is
// green: safe, saves the place, has to be touched, and sends one off at `push` m/s at least.
// hold and size: how long a tile carries (s), how big the tiles are.
// push: how fast the green tile before the room sends one off, and then those in it. Where there are no numbers it is what the next
//   jump asks for. They are set so that a strafe gets across and W alone doesn't, with the gaps growing as the strafe gains.
// link: the passage after the room has two tiles that give way, and no green one. For rooms too small to ask for a strafe by themselves.
const ROOMS_ON = [
  ['gron', null, -54, { start: -54, hold: .55, size: [3.2, 3.6], tiles: [
    [5, 16, 1, 'start', 4, 5, 7.4], [10.6, 16.4, 1], [16.2, 18.4, 1.1], [21.4, 21, 1.25], [23.8, 16.6, 1, '*'], [27, 22.8, 1.4], [33, 21.6, 1.4],
    [39.2, 18.8, 1.5], [45.4, 16, 1.5], [52, 15, 1.5]] }],
  ['kanal', -87, -87, { push: [7.2, 9.2], hold: .46, tiles: [
    [3.6, 8.8, 1.5], [9.2, 7.2, 1.5], [15.2, 9, 1.5], [21.6, 7, 1.5], [24.8, 9.6, 1.5, '*'], [28.4, 9, 1.5], [34.6, 6.4, 1.5, '*'], [35.6, 9.4, 1.5], [43.6, 8, 1.5], [52.4, 8, 1.5, '+', 4, 5],
    [60.6, 7, 1.6], [68.4, 9.1, 1.6], [72.4, 6.6, 1.6, '*'], [76.6, 9.2, 1.6], [84.4, 6.5, 1.6, '*'], [85.2, 9.2, 1.6], [94, 7, 1.6], [96.6, 9.6, 1.6, '*'], [102.8, 8.8, 1.6], [111, 8, 1.6]] }],
  ['vinter', -79, -80, { hold: .46, tiles: [[5, 26, 1.5], [11.6, 26, 1.5, '^', 4, 4, 18], [64, 33, 1.5, '+', 13, 10], [73.6, 26.6, 1.5], [79.6, 24.6, 1.5]],
    ramps: [[[20, 24.4, 9.4], [31, 23.6, 7.6], [43, 25, 6.5], [54, 28, 7]]] }],
  ['aula', 11, 5, { push: [8.7, 8.4], hold: .46, gap: [6.8, 8], gate: [6], way: [[20, 27], [45, 24], [56, 25], [71, 24], [83, 15], [90, 9.6]] }],
  ['gang', 25.6, 25.6, { push: [8.9], hold: .42, gap: [7, 8.4], way: [[20, 3.6], [43, 5], [66, 3.8], [80, 4.2]] }],
  ['fot', -23, 4, { push: [7.5], hold: .46, gap: [5.8, 6.6], way: [[5.5, 9], [6.6, 17], [5.4, 33], [5.4, 48], [7.6, 57.8]] }],
  ['neon', 3, 5, { push: [8.2], hold: .46, gap: [6.4, 7.8], way: [[7, 7], [8, 17], [13.6, 24], [19.6, 18], [22, 9.4]], gold: [[9, 3.6, -1], [18.4, 5.6, -1]] }],
  ['rosa', 25.8, 25.8, { link: true, push: [8.9], hold: .5, gap: [7, 7], way: [] }],
  ['vita', 4, 17, { hold: .46, gap: [6.5, 7.3], way: [[8, 8], [14, 17], [18, 27], [23, 31.6]] }],
  ['blakalla', 7, 17, { push: [9], hold: .46, gap: [6.8, 8.4], way: [[10, 10], [20, 15], [21, 26], [30, 33]] }],
  ['grotta', 9, 12, { push: [8.1], hold: .46, gap: [6.1, 7.1], size: [3.1, 3.3], way: [[9, 13.2], [20, 12], [30, 17]] }],
  ['dOmk', 21.9, 21.9, { push: [7.3], hold: .5, gap: [5.6, 7], size: [2.6, 2.6], way: [[9, 20.2], [14, 20], [18.6, 15], [23.5, 13], [27, 16], [30.5, 20]] }],
  ['dDusch', 2.4, 9.6, { push: [7.9], hold: .5, gap: [6, 7.4], size: [2.6, 2.6], way: [[9, 3.8], [13.6, 9], [17, 15], [23, 18]] }],
  ['dBastu', 8.4, 8.4, { link: true, push: [8.1], hold: .5, tiles: [[3.2, 3.9, 1.5], [8.7, 3.4, 1.5]], size: [2.8, 2.9] }],
  ['dAnga', 2, 3, { hold: .5, gap: [7, 7], size: [2.4, 2.6], way: [] }],
  ['dom', -45, -45, { push: [8.8, 8.2], hold: .42, gap: [7.2, 8.6], gate: [4], way: [[14, 33], [24, 28.6], [34, 32], [44, 37.4], [56, 34.4]] }],
  ['spiral', -29, -29, { push: [9.2], hold: .42, gap: [7, 8.6], way: [[8, 17], [15, 10], [27, 9], [36, 18]] }],
  ['lykta', -25, -36, { push: [8.6], hold: .42, gap: [6.4, 7.2], way: [[8, 28.6], [18, 31], [28, 26], [31, 14], [35, 5.4]] }],
  ['trapp', -67, -67, { hold: .42, tiles: [[4, 50, 1.5], [11, 50.6, 1.5, '^', 4, 4], [59, 48.5, 1.5, '+', 9, 8, 9]],
    ramps: [[[20, 49.4, 12.8], [30, 48.8, 10.4], [39, 49.4, 8.9], [46, 51, 8.8]]] }],
  ['lutande', 7, 9, { hold: .42, tiles: [[4, 12, 1.5], [11, 11.6, 1.5, '^', 4, 4, 19], [59.5, 12, 1.5, '+', 9, 9, 9]],
    ramps: [[[20, 13.4, 9.8], [30, 14.2, 7.9], [40, 13, 6.9], [47, 10.6, 7.3]]] }],
  ['kolonnad', -7, -15, { push: [8, 7.8], hold: .4, gap: [6.8, 8.2], gate: [5], way: [[9, 35], [18, 25], [31, 21], [46, 24.6], [60, 22]] }],
  ['labyrint', -47.5, -47.5, { push: [7.2, 7.2], hold: .46, gap: [6.2, 7], gate: [5], size: [2.6, 2.8], way: [[18, 29], [26.5, 30], [29, 35], [34, 40], [42, 41], [49, 39.5], [52, 34.5], [56, 29.4]] }],
  ['hOmk', 21.9, 21.9, { push: [7.3], hold: .46, gap: [5.6, 7], size: [2.6, 2.6], way: [[8, 20], [12.6, 16.6], [17, 13], [22, 14], [24.6, 18.2], [29.4, 20.3]] }],
  ['hDusch', 9.6, 2.4, { push: [8], hold: .46, gap: [6, 7.4], size: [2.6, 2.6], way: [[7.6, 17.4], [13, 12.6], [20.5, 5.6]] }],
  ['hBastu', 8.4, 8.4, { link: true, push: [7.8], hold: .46, tiles: [[3, 8, 1.5], [8.4, 8.7, 1.5]], size: [2.8, 2.9] }],
  ['hAnga', 3, 2, { hold: .46, gap: [7, 7], size: [2.4, 2.6], way: [] }],
  ['is', 7, 6, { push: [8.9], hold: .4, gap: [7, 8.6], way: [[9, 15], [19, 23], [29, 20], [34, 12]], gold: [[9, 11.4, -1], [19.6, 10.6, -1], [30.4, 10.2, -1]] }],
  ['skymning', -29, -27, { push: [9.2, 8.7], hold: .38, gap: [7.4, 8.8], gate: [4], way: [[14, 22.6], [30, 27], [46, 25], [62, 23.4]] }],
  ['djungel', -88.4, -87.6, { hold: .38, tiles: [[5, 11, 1.5], [11.4, 14, 1.5, '^', 4, 4, 21.4], [57, 21, 1.5, '+', 12, 9], [66, 13.6, 1.5]],
    ramps: [[[20, 14.2, 11.8], [30, 14, 9.5], [39, 14.8, 8.2], [46, 17, 8.4]]] }],
  ['manet', -8, 1, { hold: .38, tiles: [[4, 16, 1.5], [11, 16.4, 1.5, '^', 4, 4], [62.6, 26, 1.5, '+', 9, 9], [70.6, 33, 1.5]],
    ramps: [[[20, 14.6, 13.2], [31, 13.8, 10.4], [42, 16.6, 8.8], [51, 22.4, 9.2]]] }],
  ['strom', -51, -46, { push: [9.5, 9.5], hold: .36, gap: [7.4, 8.8], gate: [4], way: [[12, 18.6], [27, 12], [41, 17], [53, 29]] }],
  ['aero', -75, -78, { hold: .36, tiles: [[4, 38, 1.5], [11, 38, 1.5, '^', 4, 4], [62.6, 31.4, 1.5, '+', 13, 10]],
    ramps: [[[20, 39.8, 13], [31, 40.6, 10.3], [42, 39.4, 8.8], [50, 36.6, 9]]] }],
  ['hall', -45, null, { hold: .35, over: true, tiles: [[5.5, 34, 1.5], [13, 34, 1.5, '^', 4, 4], [188, 41, 3, 'finish', 14, 17]],
    ramps: [
      [[23, 32.4, 13.6], [36, 32.1, 11.2], [50, 33.4, 9.2], [64, 37.4, 9], [75, 42.6, 11.3]],
      [[84, 50.4, 9.2], [96, 53.6, 7.8], [109, 54.4, 7.2], [121, 52, 7.7], [131, 47, 9.4]],
      [[137, 39.8, 8.2], [149, 35.4, 7.2], [161, 34.7, 6.8], [173, 37.2, 8.2]],
    ] }],
]
const LINK = [3.5, 10.5] // metres into a linked passage, its two tiles
const WAY = 1 // metres between a ridge's points
const SIZE = [2.9, 3.1], TOP = 1.5, EDGE = 1.5 // the passage's green tile begins and ends this far in from the rooms

// the line through the points, k points a stretch of it, each [u, v, y]
function curve(line, each) {
  const out = [], P = i => line[Math.max(0, Math.min(line.length - 1, i))]
  for (let i = 0; i + 1 < line.length; i++) {
    const a = P(i - 1), b = P(i), c = P(i + 1), d = P(i + 2), n = each(b, c)
    for (let j = 0; j < n + (i === line.length - 2); j++) {
      const t = j / n
      out.push([0, 1, 2].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)))
    }
  }
  return out
}
// the tiles along a room's way, from the edge of one green tile to the next
function lay({ way, gap: [a, b], gate = [], gold = [], link }, width, into, out) {
  const line = curve([[-EDGE, into, TOP], ...way.map(([u, v, y = TOP]) => [u, v, y]), [width + (link ? LINK[0] : EDGE), out, TOP]], () => 24), run = [0]
  for (let i = 1; i < line.length; i++) run.push(run[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
  // (half a tile more at the end: one lands on the near edge of the green one, and on the middle of the others)
  const all = run.at(-1) + (link ? 0 : 1.2), n = Math.max(2, Math.round(all / ((a + b) / 2))), tiles = []
  for (let i = 1, k = 0; i < n; i++) {
    const f = i / n, s = all * (f * 2 * a / (a + b) + f * f * (b - a) / (a + b))
    while (run[k + 1] < s) k++
    const t = (s - run[k]) / (run[k + 1] - run[k]), [u, v, y] = [0, 1, 2].map(j => line[k][j] + (line[k + 1][j] - line[k][j]) * t)
    tiles.push(gate.includes(i - 1) ? [u, v, y, '+', 4, 4.6] : [u, v, y])
  }
  return tiles.flatMap((t, i) => [...i ? [] : gold.filter(g => g[2] < 0).map(([u, v,, y = TOP]) => [u, v, y, '*']), t, ...gold.filter(g => g[2] === i).map(([u, v,, y = TOP]) => [u, v, y, '*'])])
}

export const sections = [], track = [], ramps = []
let east = 0, centre = 0
for (const [room, entry, exit, r] of ROOMS_ON) {
  const { box: [west, end, north], y, h } = ROOMS[room], door = entry ?? r.start, size = r.size ?? SIZE
  const s = { room, index: sections.length, entry, exit, dx: east - west, dz: centre - door, y, height: h * SCALE, top: Math.max(h, ROOMS[room].crown ?? 0) * SCALE, first: track.length, hold: r.hold, over: !!r.over }
  sections.push(s)
  const X = u => east * SCALE + u, Z = v => (north + s.dz) * SCALE + v, tiles = r.tiles ?? lay(r, (end - west) * SCALE, (entry - north) * SCALE, (exit - north) * SCALE)
  const spring = track.length + tiles.findIndex(t => t[3] === '^')
  for (const [u, v, y, kind = '.', w = kind === '*' ? 1.9 : size[0], d = kind === '*' ? 2.2 : size[1], push = 0] of tiles) track.push({ x: X(u), z: Z(v), y, kind, w, d, push, section: s })
  // (from: the tile that throws one up to it)
  for (const line of r.ramps ?? []) ramps.push(ridge(line.map(([u, v, y]) => [X(u), Z(v), y]), s, spring))
  if (exit !== null) {
    if (r.link) for (const d of LINK) track.push({ x: (end + s.dx) * SCALE + d, z: (exit + s.dz) * SCALE, y: TOP, kind: '.', w: 2.9, d: 2.9, push: 0, section: s })
    else track.push({ x: (end + s.dx + PASSAGE / 2) * SCALE, z: (exit + s.dz) * SCALE, y: TOP, kind: '+', w: 3.2, d: PASSAGE * SCALE - 2 * EDGE, push: 0, section: s, long: true })
    east = end + s.dx + PASSAGE
    centre = exit + s.dz
  }
  s.end = track.length
  const greens = [s.first - 1, ...track.slice(s.first, s.end - 1).flatMap((p, i) => p.kind === '+' ? [s.first + i] : [])]
  for (const [i, v] of (r.push ?? []).entries()) track[greens[i]].push = v
}
// each tile lies along the way on to the next, past what is a shortcut
const main = track.filter(p => p.kind !== '*')
for (const [i, p] of main.entries()) { const q = main[i + 1]; p.yaw = !q || p.long ? -Math.PI / 2 : Math.atan2(p.x - q.x, p.z - q.z) }
for (const [i, p] of track.entries()) if (p.kind === '*') { p.yaw = Math.atan2(track[i - 1].x - p.x, track[i - 1].z - p.z) }

// (from its front edge to the middle of the next, on the .75 s of a jump; and a little more, room by room)
for (const [i, p] of main.entries()) if (p.kind === '+' && !p.push) {
  const q = main[i + 1], need = (Math.hypot(q.x - p.x, q.z - p.z) - p.d / 2 + .2) / .75
  p.push = Math.max(7.2, Math.min(10.5, Math.max(need, Math.min(need + .5, 7.2 + p.section.index * .055))))
}

// A ridge as points a metre apart, each with the way it runs (tx, tz) and how steeply it rises (g, per metre)
function ridge(line, section, from) {
  const pts = curve(line, (b, c) => Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / WAY)).map(([x, z, y]) => ({ x, z, y }))
  for (const [i, p] of pts.entries()) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z)
    p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; p.g = (b.y - a.y) / l
  }
  const xs = pts.map(p => p.x), zs = pts.map(p => p.z), m = RAMP.half + 1
  return { pts, section, from, x0: Math.min(...xs) - m, x1: Math.max(...xs) + m, z0: Math.min(...zs) - m, z1: Math.max(...zs) + m }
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
