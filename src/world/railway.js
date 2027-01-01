// Östbanan's line on the main map, in its own units: where it goes, its tunnels and stations, and its height, with no
// three.js or DOM. It runs on the ground through woods and fields and never over a bridge: a road, the river or a built-up part it
// goes under in a tunnel. Each tunnel's mouth stands at the end of a cutting between two walls (world/infra.js railSteps).
import { sampleCurve, clamp } from './geo.js'
import { pointGrid } from './rail.js'

// the line from Helsingfors in the west to Kotka in the east (sampleCurve's points), cut off at the map's edges as the roads are
export const LINE = [
  [-300, 694], [-227, 694], [-150, 700], [-60, 709], [40, 706], [180, 706], [300, 690], [410, 658], [490, 643], [570, 638], [640, 652], [700, 676], [755, 691], [790, 696], [821.5, 692.8], [838, 689.9], [855, 687], [872, 684.1], [888.5, 681.2], [918, 670],
  [950, 648], [1000, 602], [1045, 535], [1080, 460], [1112, 385], [1155, 325], [1215, 287], [1290, 270], [1360, 253], [1403.8, 234.9], [1418, 225.4], [1432, 216], [1446, 206.6], [1460.2, 197.1], [1484, 180],
  [1560, 122], [1660, 42], [1755, -28], [1820, -60], [1880, -70], [1950, -62], [2050, -48], [2150, -42], [2240, -30], [2310, 0], [2370, 45], [2440, 82], [2520, 100], [2610, 112],
  [2700, 106], [2780, 96], [2846, 91.4], [2863, 90.7], [2880, 90], [2897, 89.3], [2914, 88.6], [2965, 80], [3010, 56], [3046, 18], [3074, -24], [3108, -62], [3146, -80], [3182, -85], [3250, -85],
]
// the stations: at (the middle of the platforms), y the height their ground is levelled to, and on which side of the line the house stands
// (1: to the right going east), with a car park beside it (STATION_LOT; lot: how far along the platforms its middle is, going
// away from the house's left; on: how much further than the platforms the line stays level past it, where it would climb).
// area: ground levelled with its car park besides, a polygon on the map
export const STATIONS = {
  station: { at: [855, 687], y: 3, side: -1, lot: 26, on: 36, area: [[821, 646], [809, 640], [797, 642], [785, 652], [777, 665], [779, 676], [787, 683], [814, 680], [814, 662]] }, borgaSt: { at: [1432, 216], y: 2.4, side: 1, lot: -26 }, krepSt: { at: [2880, 90], y: 1.2, side: -1, lot: 26 },
}
// the car park in the station's frame (x along the platforms, z out from the line): its asphalt, two rows of bays, the bays' x and width, half its way in
export const STATION_LOT = { slab: [-14.9, 14.9, 9, 25.4], rows: [[9.4, 14], [20.4, 25]], x: [-13.2, 13.2], w: 2.4, gate: 3.6 }
// where a station's road comes in to its car park, in the station's frame: at its end away from the house
export const stationGate = ({ lot }) => { const { slab: [x0, x1], rows } = STATION_LOT; return [lot + (lot > 0 ? x1 : x0), (rows[0][1] + rows[1][0]) / 2] }
// the tunnels: roughly where each goes in and comes out
export const TUNNELS = [
  [[100, 706], [440, 651]], [[928, 661], [1118, 374]], [[1262, 276], [1369, 249]], [[1489, 177], [1820, -60]],
  [[1928, -65], [2504, 98]], [[2650, 111], [2806, 93]], [[2952, 83], [3096, -50]],
]
// the ponds in the old quarry just inside the tunnel in the forest east of Borgå, dry now ([x0, z0, x1, z1]): each cell of a grid
// there ({ x0, z0, w }, its cells' middles or corners at offset) is visited
const DRAINED = [1930, -94, 1968, -44]
export function visitDrained({ x0, z0, w }, offset, visit) {
  const [a, b, c, d] = DRAINED
  for (let z = b; z <= d; z++) for (let x = a; x <= c; x++) visit(Math.round(z - z0 - offset) * w + Math.round(x - x0 - offset))
}
export const UNDERPASS = 18 // where the way down to a station's underpass begins, along its platforms, in its frame
export const PLATFORM = 30 // half of what stays level at a station
const GRADE = .115, COVER = 5.2 // the steepest it climbs; how much of ground a tunnel has over the track
const STEP = 1.5

export function railway({ ground, wetAt = () => false }) {
  const P = straightened(sampleCurve(LINE, STEP)), n = P.length, s = new Float64Array(n)
  for (let i = 1; i < n; i++) s[i] = s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])
  const near = pointGrid(P), nearest = (x, z, r) => { let b = -1, bd = r * r; near(x, z, r, k => { const d = (P[k][0] - x) ** 2 + (P[k][1] - z) ** 2; if (d < bd) { bd = d; b = k } }); return b }
  const side = i => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] }
  // the ground along it: in the middle, and the lowest a little to either side (a river's: its bed)
  const g = new Float64Array(n), low = new Float64Array(n)
  for (let i = 0; i < n; i++) { const [rx, rz] = side(i), [x, z] = P[i]; g[i] = ground(x, z); low[i] = Math.min(...[-5, -2.5, 0, 2.5, 5].map(o => ground(x + rx * o, z + rz * o))) }
  const tunnels = TUNNELS.map(([a, b]) => ({ i1: nearest(...a, 60), i2: nearest(...b, 60) }))
  const inTunnel = i => tunnels.some(t => i > t.i1 && i < t.i2)
  const ease = (A, r) => { const o = new Float64Array(n); let sum = 0, a = 0, b = 0; for (let i = 0; i < n; i++) { while (b < n && s[b] <= s[i] + r) sum += A[b++]; while (s[a] < s[i] - r) sum -= A[a++]; o[i] = sum / (b - a) } return o }
  const want = ease(ease(g, 28), 28), stations = Object.entries(STATIONS).map(([id, o]) => { const i = nearest(...o.at, 60); return { id, ...o, i, y: o.y ?? want[i] } })
  const flat = i => stations.find(q => { const d = (s[i] - s[q.i]) * q.side * Math.sign(q.lot); return d > -PLATFORM && d < PLATFORM + (q.on ?? 0) })
  // its height: near the ground where it is open, under it in the tunnels (a mouth may stand a little out of the ground: MOUTH, a mound over it), level at the
  // stations, no steeper than GRADE and bending gently. Least squares, what is broken weighed more each time round
  const MOUTH = 3.6
  const top = Float64Array.from({ length: n }, (_, i) => {
    const t = tunnels.find(t => i >= t.i1 && i <= t.i2); if (!t) return Infinity
    const in_ = Math.min(s[i] - s[t.i1], s[t.i2] - s[i])
    return low[i] - (in_ < 26 && !wetAt(...P[i]) ? MOUTH + (COVER - MOUTH) * in_ / 26 : COVER)
  })
  const y = Float64Array.from(want)
  const BEND = 500, wT = new Float64Array(n), wG = new Float64Array(n)
  for (let round = 0; round < 120; round++) {
    const D = new Float64Array(n), E = new Float64Array(n), F = new Float64Array(n), R = new Float64Array(n)
    for (let i = 0; i < n; i++) {
      const f = flat(i), w = f ? 1e5 : inTunnel(i) ? 1e-4 : .02
      D[i] += w; R[i] += w * (f ? f.y : want[i])
      if (y[i] > top[i] - .02) wT[i] = Math.min(2e4, (wT[i] || 1) * 1.7); else wT[i] *= .8
      if (wT[i] > 1e-3 && top[i] < 1e9) { D[i] += wT[i]; R[i] += wT[i] * (top[i] - .05) }
      if (i) {
        const d = s[i] - s[i - 1], v = (y[i] - y[i - 1]) / d
        if (Math.abs(v) > GRADE) wG[i] = Math.min(1e4, (wG[i] || 1) * 1.6); else wG[i] *= .85
        if (wG[i] > 1e-3) { const q = Math.sign(v) * GRADE * d, k = wG[i]; D[i] += k; D[i - 1] += k; E[i - 1] -= k; R[i] += k * q; R[i - 1] -= k * q }
      }
      if (i > 0 && i < n - 1) { const k = BEND / STEP; D[i - 1] += k; D[i] += 4 * k; D[i + 1] += k; E[i - 1] -= 2 * k; E[i] -= 2 * k; F[i - 1] += k }
    }
    // (a banded solve: D the diagonal, E and F the two over it)
    const l1 = new Float64Array(n), l2 = new Float64Array(n), d = new Float64Array(n)
    for (let i = 0; i < n; i++) {
      const a = i > 1 ? F[i - 2] / d[i - 2] : 0, b = i > 0 ? (E[i - 1] - (i > 1 ? l1[i - 1] * a * d[i - 2] : 0)) / d[i - 1] : 0
      l2[i] = a; l1[i] = b; d[i] = D[i] - (i > 1 ? a * a * d[i - 2] : 0) - (i > 0 ? b * b * d[i - 1] : 0)
    }
    const u = new Float64Array(n)
    for (let i = 0; i < n; i++) u[i] = R[i] - (i > 0 ? l1[i] * u[i - 1] : 0) - (i > 1 ? l2[i] * u[i - 2] : 0)
    for (let i = n - 1; i >= 0; i--) y[i] = u[i] / d[i] - (i < n - 1 ? l1[i + 1] * y[i + 1] : 0) - (i < n - 2 ? l2[i + 2] * y[i + 2] : 0)
  }
  // the nearest mouth of each point near one: where it is (s), which way is out of it (1: on along the line) and the track's height there; and
  // the short walls that hold the ground at its sides, as far out as the slope down from over it (FRONT) reaches,
  // and a little more: the ground as drawn is straight between its points, and stood up through the track at the slope's foot
  const wall = new Uint8Array(n), mouth = Array.from({ length: n }, () => null)
  for (const { i1, i2 } of tunnels) for (const [m, out] of [[i1, -1], [i2, 1]]) {
    const q = { s: s[m], out, y: y[m] }
    for (let i = 0; i < n; i++) {
      const f = (s[i] - q.s) * out
      if (f > -60 && f < 30 && (!mouth[i] || Math.abs(f) < Math.abs(s[i] - mouth[i].s))) mouth[i] = q
      if (f >= 0 && q.y + TOP - f * FRONT > y[i] - UNDER - 2.2) wall[i] = 1
    }
  }
  // how far its level ground reaches to its right and left: BED, and out past the platforms and the house at a station
  const half = [1, -1].map(sg => Float64Array.from({ length: n }, (_, i) => {
    let w = BED
    for (const q of stations) { const off = Math.abs(s[i] - s[q.i]) - PLATFORM; if (off < 18) w = Math.max(w, BED + ((sg === q.side ? 21 : 10) - BED) * (1 - Math.max(0, off) / 18)) }
    return w
  }))
  // (which squares of the map lie near it at all)
  const C = 32, some = new Set(), key = (x, z) => Math.floor(x / C) * 100003 + Math.floor(z / C)
  for (const [x, z] of P) for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) some.add(key(x + u * C, z + v * C))
  const frame = (x, z, r) => {
    if (!some.has(key(x, z))) return null
    const i = nearest(x, z, r); if (i < 0) return null
    const [rx, rz] = side(i), dx = x - P[i][0], dz = z - P[i][1]
    return { i, o: dx * rx + dz * rz, a: dx * rz - dz * rx }
  }
  // the ground with the line's bed in it, over the ground h0 before it
  const lots = stations.map(q => { const [rx, rz] = side(q.i), [x, z] = P[q.i]; return { x, z, rx: rx * q.side, rz: rz * q.side, u: q.lot, b: q.y - UNDER, area: q.area } })
  // (a point of a station's frame on the map, and how high its road's end is at the car park)
  for (const [k, q] of lots.entries()) { stations[k].frame = (x, z) => [q.x + q.rx * z + q.rz * x, q.z + q.rz * z - q.rx * x]; stations[k].ground = q.b }
  for (const [k, q] of lots.entries()) { const [, , z0, z1] = STATION_LOT.slab, m = (z0 + z1) / 2; stations[k].lotAt = [q.x + q.rx * m + q.rz * q.u, q.z + q.rz * m - q.rx * q.u] }
  // (a car park's ground: level a little past its edges, h beside it cut or filled down to it)
  const lotGround = (x, z, h) => {
    const [x0, x1, z0, z1] = STATION_LOT.slab
    for (const q of lots) {
      const dx = x - q.x, dz = z - q.z; if (Math.abs(dx) > 120 || Math.abs(dz) > 120) continue
      const v = dx * q.rx + dz * q.rz, u = dx * q.rz - dz * q.rx - q.u, e = Math.hypot(Math.max(0, x0 - 1 - u, u - x1 - 1), Math.max(0, z0 - 1 - v, v - z1 - 1))
      const a = q.area ? outside(q.area, x, z) : Infinity
      // (the lot itself level whatever the line does beside it)
      if (e <= 0 || a <= 0) return { h: q.b, lot: true }
      const d = Math.min(e, a)
      if (d < 30) h = clamp(h, q.b - d * FILL, q.b + d * CUT)
    }
    return { h, lot: false }
  }
  const height = h0 => (x, z) => {
    let h = h0(x, z)
    if (!some.has(key(x, z)) || wetAt(x, z)) return h
    const g = lotGround(x, z, h)
    if (g.lot) return g.h
    h = g.h
    const f = frame(x, z, 44)
    if (!f) return h
    const { i, o } = f, d = Math.abs(o), q = mouth[i], w = Math.max(0, d - half[o > 0 ? 0 : 1][i])
    // (how far out of the mouth: less than 0 inside)
    const e = q ? (s[i] - q.s + f.a) * q.out : inTunnel(i) ? -99 : 99
    let out = h
    // cut down to its bed with sloping banks, or to the slope over a mouth, which goes on up behind it
    const front = q ? q.y + TOP - e * FRONT : -Infinity, bed = (e < 0 && q ? q.y : y[i]) - UNDER
    if (e > -30) out = Math.min(h, Math.max(bed + w * CUT, front))
    if (e >= 0) out = Math.max(out, bed - w * FILL)
    // and filled up over a mouth where the ground is too low to cover it
    if (q) out = Math.max(out, Math.min(front, y[i] + TOP) - Math.max(0, d - 5.6) * .55)
    return out
  }
  const at = (x, z) => { const i = nearest(x, z, 20); return i < 0 ? null : { s: s[i], d: Math.hypot(P[i][0] - x, P[i][1] - z), i } }
  const iOf = v => { let a = 0, b = n - 1; while (a < b) { const m = (a + b) >> 1; if (s[m] < v) a = m + 1; else b = m } return a }
  return {
    line: P, s, y, g, low, want, tunnels, stations, wall, height,
    railY(x, z) { const i = nearest(x, z, 60); return i < 0 ? ground(x, z) : y[i] },
    // how far the line is, 99 over a tunnel: houses and trees stand on it
    railD(x, z) { const f = frame(x, z, 44); return !f || inTunnel(f.i - 3) && inTunnel(f.i + 3) ? 99 : Math.hypot(P[f.i][0] - x, P[f.i][1] - z) },
    // the lookups its cuttings and mouths are drawn from (infra.js): the nearest point on the line, in a tunnel or not, how deep
    tunnel: { at, inside: v => inTunnel(iOf(v)), drop: v => { const i = iOf(v); return inTunnel(i) || wall[i] ? Math.max(.03, g[i] - y[i]) : 0 } },
  }
}
// the bed's half width and how far it lies under the track, its banks' slopes; the ground over a mouth, over the track, and its slope down in front (35 degrees)
const BED = 5.8, UNDER = .55, CUT = .6, FILL = .5, TOP = COVER + 1, FRONT = .7

// the stations' places among the game's (places.json game), before its places are used
export function placeStations(game) {
  for (const [k, { at, side }] of Object.entries(STATIONS)) {
    let b = 0, bd = Infinity; LINE.forEach((p, i) => { const d = Math.hypot(p[0] - at[0], p[1] - at[1]); if (d < bd) { bd = d; b = i } })
    const p = LINE[Math.max(0, b - 1)], q = LINE[Math.min(LINE.length - 1, b + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1])
    game[k] = [at[0] - (q[1] - p[1]) / l * side * 10, at[1] + (q[0] - p[0]) / l * side * 10]
  }
}
export const isStation = key => key in STATIONS
// the line dead straight along each station's platforms, which are, and back on its curve EASE further on
const EASE = 34
function straightened(P) {
  const Q = P.map(p => [p[0], p[1]])
  for (const { at: [x, z] } of Object.values(STATIONS)) {
    const i = P.reduce((b, p, k) => Math.hypot(p[0] - x, p[1] - z) < Math.hypot(P[b][0] - x, P[b][1] - z) ? k : b, 0), a = P[i - 8], b = P[i + 8], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l
    P.forEach((p, k) => {
      const dx = p[0] - P[i][0], dz = p[1] - P[i][1], off = dz * ux - dx * uz, t = clamp((Math.hypot(dx, dz) - PLATFORM) / EASE, 0, 1), w = 1 - t * t * (3 - 2 * t)
      if (w > 0) Q[k] = [p[0] + uz * off * w, p[1] - ux * off * w]
    })
  }
  return Q
}
// how far outside polygon P ([x, z] each) a point is, 0 or less in it
function outside(P, x, z) {
  let d = Infinity, in_ = false
  P.forEach((b, i) => {
    const a = P.at(i - 1), dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1)
    d = Math.min(d, Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z))
    if ((a[1] > z) !== (b[1] > z) && x < a[0] + (z - a[1]) / dz * dx) in_ = !in_
  })
  return in_ ? 0 : d
}
