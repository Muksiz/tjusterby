// The ground under the houses and the small roads (lanes.js), as the bigger roads have theirs (roadland.js): each house
// stands on a level plot, each small road on ground smoothed along it and level across it, and both ease back to the
// ground around. Laid over the ground as the roads have shaped it, and let go by a road's edge, whose bed stays its own.
// No DOM, no three.js.
import { smooth } from './geo.js'
import { spansOf, flyoversOf } from './lanespans.js'

const C = 8, key = (i, j) => i * 65536 + j
// a house's plot runs this far out from its walls, a small road's bed this far out from its sides, and each eases out
// over EASE more; MOST: the most either cuts or fills
const PLOT = 1, BED = .4, EASE = 5, MOST = 3
// a small road's heights: a point every STEP, evened out over EVEN either way
const STEP = 2.5, EVEN = 6
// (whole from ROAD[1] out from a road's edge, nothing within ROAD[0]; a small road's own bed almost up to the edge)
const ROAD = [1, 4], LANE_ROAD = [0, .8]
// (and the last MOUTH of a small road before a bigger one runs on from that one's edge: level for LEVEL, as far as the
// drawn ground is kept down by the bigger road, roadfloor.js, then an even slope, whatever the bank does there)
const MOUTH = 10, LEVEL = 2.5

// base(x, z): the ground; roadD(x, z): how far off a road's edge (0 on one); wet(x, z): 0 on land to 1 in water (the
// water's bed stays as it is).
// fast(x, z): the motorway's height there, or null: a small road goes over it (lanespans.js).
// → { height(x, z), house(h), lane(l), drop(owner), rebase(base, roadD) }: a house ({ x, z, w, d, a }) or a small road
// ({ w, pts }) put in, or put in again as it is now, or taken out; the ground under them all changed
export function settleGround(base, { roadD = () => 99, wet = () => 0, water = null, fast = () => null } = {}) {
  const cells = new Map(), owners = new Map()
  const put = (owner, item, x0, z0, x1, z1) => {
    const at = owners.get(owner)
    for (let i = Math.floor(x0 / C); i <= Math.floor(x1 / C); i++) for (let j = Math.floor(z0 / C); j <= Math.floor(z1 / C); j++) {
      const k = key(i, j), l = cells.get(k)
      if (l) l.push(item); else cells.set(k, [item])
      at.cells.push([k, item])
    }
  }
  function drop(owner) {
    for (const [k, item] of owners.get(owner)?.cells ?? []) { const l = cells.get(k), i = l.indexOf(item); if (i >= 0) l.splice(i, 1) }
    owners.delete(owner)
  }
  function house(h) {
    drop(h)
    owners.set(h, { cells: [], again: () => house(h) })
    const c = Math.cos(h.a), s = Math.sin(h.a), hw = h.w / 2, hd = h.d / 2, ys = []
    // (as scenery.js turns a house)
    for (const u of [-1, 0, 1]) for (const v of [-1, 0, 1]) { const x = h.x + u * hw * c + v * hd * s, z = h.z - u * hw * s + v * hd * c; if (wet(x, z) < .1) ys.push(base(x, z)) }
    if (!ys.length) return
    const y = h.level ?? ys.reduce((a, b) => a + b) / ys.length, r = Math.hypot(hw, hd) + PLOT + EASE
    put(h, { house: true, x: h.x, z: h.z, c, s, hw: hw + PLOT, hd: hd + PLOT, y, laid: h.level != null }, h.x - r, h.z - r, h.x + r, h.z + r)
  }
  // (the height of a site laid level at one given, a restaurant's lot, there: a small road onto it comes to that)
  function laidAt(x, z) {
    for (const p of cells.get(key(Math.floor(x / C), Math.floor(z / C))) ?? []) {
      if (!p.laid) continue
      const dx = x - p.x, dz = z - p.z
      if (Math.abs(dx * p.c - dz * p.s) < p.hw && Math.abs(dx * p.s + dz * p.c) < p.hd) return p.y
    }
    return null
  }
  function lane(l) {
    drop(l)
    owners.set(l, { cells: [], again: () => lane(l) })
    const P = [], S = []
    let s = 0
    l.pts.forEach((p, i) => {
      const q = i ? l.pts[i - 1] : null, d = q ? Math.hypot(p[0] - q[0], p[1] - q[1]) : 0, n = Math.max(1, Math.ceil(d / STEP))
      if (!q) { P.push([p[0], p[1]]); S.push(0); return }
      if (d < 1e-3) return
      for (let k = 1; k <= n; k++) { P.push([q[0] + (p[0] - q[0]) * k / n, q[1] + (p[1] - q[1]) * k / n]); S.push(s + d * k / n) }
      s += d
    })
    const raw = P.map(p => laidAt(p[0], p[1]) ?? base(p[0], p[1]))
    // (over a stream on a small bridge, lanebridges.js: no bed there, the road's either side coming up to its ends)
    const spans = water ? spansOf(P, S, base, water) : [], over = new Uint8Array(P.length)
    for (const [a, b] of spans) for (let i = a; i <= b; i++) { raw[i] = raw[a] + (raw[b] - raw[a]) * (S[i] - S[a]) / (S[b] - S[a]); if (i > a) over[i] = 1 }
    const y = raw.map((_, i) => {
      let a = 0, w = 0
      for (let d = 1; d >= -1; d -= 2) for (let k = d > 0 ? i : i - 1; k >= 0 && k < P.length && Math.abs(S[k] - S[i]) < EVEN * 2; k += d) { const f = Math.exp(-((S[k] - S[i]) ** 2) / (2 * (EVEN / 1.6) ** 2)); a += raw[k] * f; w += f }
      return a / w
    })
    // (from a road's edge, MOUTH out along it: level, then an even slope)
    const out = P.map(p => roadD(p[0], p[1])), rise = y.slice()
    for (const d of [1, -1]) for (let i = 0; i < P.length; i++) {
      if (out[i] > .05 || !(out[i + d] > .05)) continue
      let k = i + d
      while (P[k + d] && out[k] > .05 && Math.abs(S[k] - S[i]) < MOUTH) k += d
      if (out[k] <= .05 || over[k]) continue
      const edge = S[i + d] - d * Math.min(out[i + d], Math.abs(S[i + d] - S[i])) + d * LEVEL, run = d * (S[k] - edge)
      for (let j = i + d; j !== k; j += d) if (!over[j]) y[j] = raw[i] + (rise[k] - raw[i]) * (run > 0 ? Math.max(0, d * (S[j] - edge)) / run : 0)
      y[i] = raw[i]
    }
    if (water) l.spans = spans.map(([a, b]) => ({ pts: P.slice(a, b + 1), y0: y[a], y1: y[b] }))
    // (and over the motorway on a slim bridge, lifted off the ground all the way: the ground there is left as it is)
    const flies = flyoversOf(P, S, base, fast, (x, z) => roadD(x, z) < .3)
    for (const { a, b } of flies) over.fill(1, a + 1, b + 1)
    if (flies.length) l.spans = [...l.spans ?? [], ...flies.map(({ a, b, ys }) => ({ pts: P.slice(a, b + 1), ys }))]
    const hw = l.w / 2 + BED, r = hw + EASE
    for (let i = 1; i < P.length; i++) {
      if (over[i]) continue
      const [ax, az] = P[i - 1], [bx, bz] = P[i], dx = bx - ax, dz = bz - az
      put(l, { ax, az, dx, dz, l2: dx * dx + dz * dz, ay: y[i - 1], by: y[i], hw }, Math.min(ax, bx) - r, Math.min(az, bz) - r, Math.max(ax, bx) + r, Math.max(az, bz) + r)
    }
  }
  function height(x, z) {
    const nat = base(x, z), list = cells.get(key(Math.floor(x / C), Math.floor(z / C)))
    if (!list?.length) return nat
    // (where several reach, each by the fourth power of its share: on a plot or a road that one, between them a blend)
    const off = roadD(x, z), dry = 1 - Math.min(1, wet(x, z) * 2.5), plot = smooth(ROAD[0], ROAD[1], off), bed = smooth(LANE_ROAD[0], LANE_ROAD[1], off)
    let most = 0, sum = 0, all = 0
    for (let i = 0; i < list.length; i++) {
      const p = list[i]
      let out, y
      if (p.house) {
        const dx = x - p.x, dz = z - p.z, u = Math.abs(dx * p.c - dz * p.s) - p.hw, v = Math.abs(dx * p.s + dz * p.c) - p.hd
        out = u > 0 && v > 0 ? Math.hypot(u, v) : Math.max(u, v); y = p.y
      } else {
        const px = x - p.ax, pz = z - p.az
        let t = (px * p.dx + pz * p.dz) / p.l2
        t = t < 0 ? 0 : t > 1 ? 1 : t
        const ex = px - p.dx * t, ez = pz - p.dz * t
        out = Math.sqrt(ex * ex + ez * ez) - p.hw; y = p.ay + (p.by - p.ay) * t
      }
      if (out >= EASE) continue
      // (on a site laid level it alone counts, more and more over the rim of its plot, so nothing steps at its edge)
      const w = (out <= 0 ? 1 : 1 - smooth(0, EASE, out)) * (p.house ? plot : bed), w4 = w * w * w * w * (p.laid && out < 0 ? 10 ** (3 * smooth(0, PLOT, -out)) : 1)
      if (w > most) most = w
      sum += w4 * y; all += w4
    }
    if (all < 1e-9) return nat
    return nat + Math.max(-MOST, Math.min(MOST, sum / all - nat)) * most * dry
  }
  return {
    height, house, lane, drop,
    rebase(b, d) { base = b; roadD = d; const all = Array.from(owners.values()); for (const o of all) o.again() },
  }
}
