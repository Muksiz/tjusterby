// The railway through Lovisa (issue #144), and what the two maps' share (the main map's: railway.js), with no three.js, for the tests. The ground
// is the elevation model as it is, and the line rides over it: its height eased along it, never under the ground, up on a viaduct over
// the big roads it crosses and over the water, ramping up to it and down again no steeper than a railway climbs, and level with the
// small streets, which cross it on the level.

// A lookup of points by where they are: near(x, z, r) calls f(i) for each point index within about r (cell C)
export function pointGrid(pts, C = 8) {
  const cells = new Map(), key = (i, j) => i * 100003 + j
  pts.forEach((p, k) => {
    const c = key(Math.floor(p[0] / C), Math.floor(p[1] / C))
    if (!cells.has(c)) cells.set(c, [])
    cells.get(c).push(k)
  })
  return (x, z, r, f) => {
    const i0 = Math.floor((x - r) / C), i1 = Math.floor((x + r) / C), j0 = Math.floor((z - r) / C), j1 = Math.floor((z + r) / C)
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const k of cells.get(key(i, j)) ?? []) f(k)
  }
}

// the line P with a point at least every step along it
export const spaced = (P, step) => P.flatMap((p, i) => {
  if (!i) return [p]
  const a = P[i - 1], n = Math.max(1, Math.ceil(Math.hypot(p[0] - a[0], p[1] - a[1]) / step))
  return Array.from({ length: n }, (_, k) => k === n - 1 ? p : [a[0] + (p[0] - a[0]) * (k + 1) / n, a[1] + (p[1] - a[1]) * (k + 1) / n])
})

// line: the railway's points ([x, z], evenly spaced); ground(x, z): the ground's height (under the water its bed);
// roadAt(x, z): the road there, { y: its surface's height, big: whether the line bridges it }, or null off the roads;
// water(x, z): whether it is water.
// Returns the height at each point (y), its length along (s), and railY(x, z) and railD(x, z) for the land (L).
export const RAIL_CLEAR = 6.5 // over a road's surface, as a road bridge over the board's E18
export const RAIL_GRADE = .05 // the steepest it climbs to a viaduct
export const RAIL_BANK = 7 // the highest an embankment stands over the ground: higher, a viaduct
// The track's heights over its base (the line's y): the rails' tops, and the contact wire over them at the height the
// trains' pantographs reach, 51 mm in Tinkercad over the rails at the models' scale (0.0994 units a mm); the masts'
// arms a little over it
// (all of it drawn at RAIL_K of these, the track, the masts and the trains: infra.js, vehicles.js, sites.js station)
export const RAIL_K = .7, TRACK = 2.4 * RAIL_K // (TRACK: how far each track's middle is from the line's)
export const RAIL_TOP = .5, WIRE = RAIL_TOP + 51 * .09940694393520395, WIRE_ARM = WIRE + 1.25
export function railProfile(line, { ground, roadAt = () => null, water = () => false, smoothR = 30, sea = 0 }) {
  const n = line.length, s = new Float64Array(n), g = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    if (i) s[i] = s[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])
    // (over the water: its surface, the sea level or the ground's if higher, a lake's)
    g[i] = water(...line[i]) ? Math.max(sea, ground(...line[i])) : ground(...line[i])
  }
  // the ground eased along the line: the mean over smoothR either side
  const base = new Float64Array(n)
  for (let i = 0, a = 0, b = 0, sum = 0; i < n; i++) {
    while (b < n && s[b] <= s[i] + smoothR) sum += g[b++]
    while (s[a] < s[i] - smoothR) sum -= g[a++]
    base[i] = sum / (b - a)
  }
  // what it must clear: the ground (a little over it), a big road's surface (RAIL_CLEAR over it), the water (a bridge
  // over it); and at a small street's crossing, its surface (level, a little over it: cap)
  const need = new Float64Array(n), cap = new Float64Array(n).fill(Infinity), small = []
  for (let i = 0; i < n; i++) {
    const r = roadAt(...line[i])
    need[i] = Math.max(g[i] + .55, r?.big ? r.y + RAIL_CLEAR : -Infinity, r && !r.big ? r.y + .3 : -Infinity, water(...line[i]) ? g[i] + 3.5 : -Infinity)
    if (r && !r.big) { cap[i] = r.y + .3; small.push([i, r.y]) }
  }
  // up to a viaduct and down again no steeper than RAIL_GRADE, both ways along the line; then eased a little, so the
  // climbs round off (never below what it must clear; at a level crossing kept level unless a ramp has lifted it over)
  const solve = () => {
    const y = new Float64Array(n)
    for (let i = 0; i < n; i++) y[i] = Math.max(Math.min(base[i], cap[i]), need[i])
    for (let i = 1; i < n; i++) y[i] = Math.max(y[i], y[i - 1] - RAIL_GRADE * (s[i] - s[i - 1]))
    for (let i = n - 2; i >= 0; i--) y[i] = Math.max(y[i], y[i + 1] - RAIL_GRADE * (s[i + 1] - s[i]))
    const ys = Float64Array.from(y)
    for (let i = 0; i < n; i++) {
      let t = 0, c = 0
      for (let k = Math.max(0, i - 4); k <= Math.min(n - 1, i + 4); k++) { t += y[k]; c++ }
      ys[i] = Math.max(y[i] <= cap[i] ? Math.min(t / c, cap[i]) : t / c, need[i])
    }
    return ys
  }
  let ys = solve()
  // a small street the line cannot come down to (the ground round it too steep for a railway): bridged as a big road,
  // not crossed a little over it, where its embankment would bury it
  const lifted = small.filter(([i, ry]) => ys[i] > ry + 1.2)
  if (lifted.length) {
    for (const [i, ry] of lifted) { cap[i] = Infinity; need[i] = Math.max(need[i], ry + RAIL_CLEAR) }
    ys = solve()
  }
  // the land's lookups: the height at the nearest point of the line, and how far from it
  const near = pointGrid(line)
  const nearest = (x, z, r) => {
    let bi = -1, bd = r * r
    near(x, z, r, k => { const d = (line[k][0] - x) ** 2 + (line[k][1] - z) ** 2; if (d < bd) { bd = d; bi = k } })
    return bi
  }
  // (the distance to the line between two points, not to the nearer point)
  const segD = (x, z, k) => {
    let d = Infinity
    for (const j of [k - 1, k]) {
      if (j < 0 || j + 1 >= n) continue
      const a = line[j], b = line[j + 1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1
      const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2))
      d = Math.min(d, Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u))
    }
    return d === Infinity ? Math.hypot(x - line[k][0], z - line[k][1]) : d
  }
  // where it runs on a viaduct (over a big road or the water, and up to it while it is well above the ground: deck), the
  // rest on an embankment
  const deck = new Uint8Array(n)
  for (let i = 0; i < n; i++) deck[i] = need[i] > g[i] + 1 || ys[i] - g[i] > RAIL_BANK ? 1 : 0
  return {
    y: ys, s, deck,
    railY(x, z) { const k = nearest(x, z, 60); return k < 0 ? ground(x, z) : ys[k] },
    railD(x, z) { const k = nearest(x, z, 40); return k < 0 ? 99 : segD(x, z, k) },
    // the top of the embankment under the track at (x, z), within half of the line (null on a viaduct or off it)
    bankAt(x, z, half = 6.5) { const k = nearest(x, z, 20); return k < 0 || deck[k] || segD(x, z, k) > half ? null : ys[k] - .6 },
  }
}
