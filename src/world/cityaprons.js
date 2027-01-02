// DRAFT: the ways in between Borgå's lots and the roads beside them, all alike: a throat of asphalt out from the lot's front
// edge, its corners rounded into the road's edge on both sides, laid on an even slope from the lot's top to the road's, a
// kerb along it and round the lot, and the road's edge line broken across its mouth. planAprons works them out (and
// levels the ground under the lots and them), aprons draws them.
import * as THREE from 'three/webgpu'
import { part, merge, box, mesh, asphaltLot } from './kit.js'
import { standardMat } from './material.js'
import { KINDS } from './lanes.js'
import { SIGHTS } from './sights.js'
import { SITES, SNIGEL_TANK, snigelAt, ROAD_UP, DEPOT_LOT, depotAt, KREP, krepAt } from './land.js'
import { KREPPELBY } from './data.js'
import { gateLots, yardGround, onYard, yardAt, yardBox, YARDS } from './industry.js'
import { CITY, ASSA, KGUPI, lotXZ, STATION, OUTLINE, inPoly, inSouth } from './citydraft.js'
import { finish } from './slices.js'

// (ON: a way in meets the road just under its surface and runs in under its edge, IN; COVER: over the road there, only a strip of asphalt
// over its edge line, from and to so far in from the edge; DASH: and the broken line over that)
const ON = -.02, COVER = .018, LINE = [.14, .78], DASH = .024, IN = .8, TOP = .2, KERB = 0xb9b6ad, ASPHALT = 0x6d6e70
const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }
// each lot's own gates: [across its front, half as wide as the throat]
const GATES = { depa: [[7, 3.6]] }
// the lots brought up (or down) all the way to their road, the ground between with them, however far that is
const FLAT = /^(depa|kp)/
// how steep a way in may be (a lot lies as near its own ground as that lets it, not up at its road), how far out a lot's
// ground is level round it, and how gently it falls from there: over RUN times the height it stands over the land, EASE at least
const STEEP = .13, SHOULDER = 1.2, RUN = 3.2, EASE0 = 5
// how far under its surface the ground is kept under a way in, and how far to the sides it slopes out again
// (level that far under it past its edge, OUT: the ground is drawn straight between points a few apart, and rose over the kerb)
const BELOW = .2, SIDE = 4.5, OUT = 1.5

// How a way in goes over into a small road that ends by the lot: a drive bent from the lot's front (its middle p, facing f)
// into the road's end, as wide as the lot's gate where it begins and as the road where it ends. Points { x, z, dx, dz, half,
// t (0..1) } along it, or null: no road ends there
const BEND = 14, REACH = 5
function bendTo(p, f, hit, half, lanes) {
  let best = null
  for (const l of lanes) for (const first of [true, false]) {
    const P = l.pts, E = P[first ? 0 : P.length - 1], d = Math.hypot(E[0] - hit[0], E[1] - hit[1])
    if (P.length > 1 && d < REACH && d < (best?.d ?? 1e9)) best = { l, first, E, d }
  }
  if (!best) return null
  const { l, first, E } = best, w = (l.w ?? KINDS[l.kind].w) / 2
  // (another small road goes by that end: it does not end there, it joins)
  if (lanes.some(o => o !== l && o.pts.some((q, i) => i && segDist(E, o.pts[i - 1], q) < 1.6))) return null
  const P = first ? l.pts : [...l.pts].reverse()
  let i = 1; while (i < P.length - 1 && Math.hypot(P[i][0] - E[0], P[i][1] - E[1]) < 2) i++
  const L = Math.hypot(P[i][0] - E[0], P[i][1] - E[1]) || 1, T = [(P[i][0] - E[0]) / L, (P[i][1] - E[1]) / L]
  if (T[0] * f[0] + T[1] * f[1] < -.6) return null
  const c = Math.hypot(E[0] - p[0], E[1] - p[1]) * .45, Q = [[p[0] - f[0] * .25, p[1] - f[1] * .25], [p[0] + f[0] * c, p[1] + f[1] * c], [E[0] - T[0] * c, E[1] - T[1] * c], [E[0] + T[0] * 1.5, E[1] + T[1] * 1.5]], out = []
  for (let k = 0; k <= BEND; k++) {
    const t = k / BEND, s = 1 - t, at = i => s * s * s * Q[0][i] + 3 * s * s * t * Q[1][i] + 3 * s * t * t * Q[2][i] + t * t * t * Q[3][i], d = i => s * s * (Q[1][i] - Q[0][i]) + 2 * s * t * (Q[2][i] - Q[1][i]) + t * t * (Q[3][i] - Q[2][i])
    const dx = d(0), dz = d(1), n = Math.hypot(dx, dz) || 1
    out.push({ x: at(0), z: at(1), dx: dx / n, dz: dz / n, t, half: w + (half - w) * (1 - smooth(t * 1.25)) })
  }
  out.gravel = KINDS[l.kind].tex === 1
  return out
}
// A gate's way in bent to the road's edge nearest `to`, which it meets squarely, its corners rounded there
const FLARE = 2.6
function bendRoad(p, f, E, T, half) {
  const c = Math.hypot(E[0] - p[0], E[1] - p[1]) * .42, Q = [[p[0] - f[0] * .25, p[1] - f[1] * .25], [p[0] + f[0] * c, p[1] + f[1] * c], [E[0] - T[0] * c, E[1] - T[1] * c], E], out = [], L = c / .42
  for (let k = 0; k <= 30; k++) {
    const t = 1 - (1 - k / 30) ** 1.6, s = 1 - t, at = i => s * s * s * Q[0][i] + 3 * s * s * t * Q[1][i] + 3 * s * t * t * Q[2][i] + t * t * t * Q[3][i], d = i => s * s * (Q[1][i] - Q[0][i]) + 2 * s * t * (Q[2][i] - Q[1][i]) + t * t * (Q[3][i] - Q[2][i])
    const dx = d(0), dz = d(1), n = Math.hypot(dx, dz) || 1, to = Math.max(0, FLARE - s * L)
    out.push({ x: at(0), z: at(1), dx: dx / n, dz: dz / n, t, half: half + FLARE - Math.sqrt(FLARE * FLARE - Math.min(to, FLARE) ** 2) })
  }
  // (and on a little under the road's edge line)
  const e = out.at(-1); out.push({ ...e, x: e.x + T[0] * IN, z: e.z + T[1] * IN })
  out.road = true
  return out
}
const segDist = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t) }
// how far (x, z) is outside a bent drive, and how far along it (0..1)
function offBend(B, x, z) {
  let off = 1e9, t = 0
  for (let i = 1; i < B.length; i++) { const a = B[i - 1], b = B[i], dx = b.x - a.x, dz = b.z - a.z, s = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - a.x - dx * s, z - a.z - dz * s) - (a.half + (b.half - a.half) * s); if (d < off) { off = d; t = a.t + (b.t - a.t) * s } }
  return { off, t }
}

export function planAprons(L, N, lotY, places, lanes = []) {
  const h0 = L.height, segs = Object.values(N.segs).filter(s => s.type !== 'motorvag' && s.type !== 'ramp').map(s => { const X = s.pts.map(p => p[0]), Z = s.pts.map(p => p[1]); return Object.assign([...s.pts], { box: [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)] }) })
  const rings = Object.values(N.nodes).filter(n => n.kind === 'ring')
  // the road's height nearest (x, z)
  const roadY = (x, z) => {
    let best = 1e9, y = 0
    for (const P of segs) { if (P.box[0] - x > 60 || x - P.box[1] > 60 || P.box[2] - z > 60 || z - P.box[3] > 60) continue
      for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (d < best) { best = d; y = a[2] + (b[2] - a[2]) * t } } }
    return y
  }
  const grus = Object.values(N.segs).filter(s => s.type === 'grus').map(s => s.pts), gravel = (x, z) => grus.some(P => P.some(p => Math.hypot(p[0] - x, p[1] - z) < 5))
  const lots = SIGHTS.filter(s => /^(biz|kp|gupikulma|gbcentrum|vbcentrum|depa)/.test(s.id)).map(s => ({ ...s, level: true }))
  if (STATION) lots.push({ ...STATION, level: true, bare: true })
  const K = places.sites.kungsporten
  // (the store row's, by the pylon: between the front row's bays and it)
  lots.push({ id: 'row', x: K[0], z: K[1], a: K[2], w: 41, d: 27.8, open: true, level: true, flat: true, k: ROAD_UP / TOP, gates: [SITES.kungsGate] })
  // (Snigel's, off Harabackagatan: a way in at each end of its front)
  const kS = SITES.snigelK
  if (kS) { const T = SNIGEL_TANK.lot, [x, z] = snigelAt((T[0] + T[1]) / 2, (T[2] + T[3]) / 2); lots.push({ id: 'snigel', x, z, a: SITES.snigelFace, w: (T[1] - T[0]) * kS, d: (T[3] - T[2]) * kS, open: true, level: true, flat: true, k: ROAD_UP * kS / TOP, gates: SITES.snigelGates.map(x => [(x - (T[0] + T[1]) / 2) * kS, 3.4]) }) }
  lots.push(...gateLots())
  // (Kullo åkeri's drive down to its road, drawn apart, with the depot: later)
  if (SITES.depot && CITY) { const [x0, x1, z0, z1] = DEPOT_LOT.slab, [x, z] = depotAt((x0 + x1) / 2, (z0 + z1) / 2); lots.push({ id: 'depot', x, z, a: SITES.depotA, w: x1 - x0, d: z1 - z0, open: true, level: true, by: 'depot', later: 'depot', far: 40, gates: [[(DEPOT_LOT.rear + DEPOT_LOT.out - x0 - x1) / 2, 5.4]] }) }
  // (Kreppelby's car park, its drive bent down to the road, drawn with the headquarters)
  if (CITY) { const [x0, x1, z0, z1] = KREP.lot.slab, [x, z] = krepAt((x0 + x1) / 2, (z0 + z1) / 2), [gz, half] = KREP.lot.gate; lots.push({ id: 'krep', x, z, a: KREP.a + Math.PI / 2, w: z1 - z0, d: x1 - x0, open: true, level: true, by: KREPPELBY, later: 'krep', k: .9, gates: [[(z0 + z1) / 2 - gz, half, krepAt(...KREP.lot.to)]] }) }
  const out = []
  // where the road (or small road) begins, out from p along f: { t, lane }, or null
  const reach = (p, f, far = 17) => { for (let t = -.4; t < far; t += .2) { const x = p[0] + f[0] * t, z = p[1] + f[1] * t; if (L.roadD(x, z) <= 0) { let a = t - .2, b = t; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; if (L.roadD(p[0] + f[0] * m, p[1] + f[1] * m) <= 0) b = m; else a = m } return { t: b, lane: false } }; if (L.laneD(x, z) <= 0) return { t, lane: true } } return null }
  // the road's edge nearest a point by it, q, and the way in over it there, f
  const edgeBy = p => {
    const e = .4, D = L.roadD; let q = p
    for (let i = 0; i < 60 && D(...q) > .05; i++) { const gx = D(q[0] + e, q[1]) - D(q[0] - e, q[1]), gz = D(q[0], q[1] + e) - D(q[0], q[1] - e), l = Math.hypot(gx, gz) || 1, k = Math.min(.5, D(...q)); q = [q[0] - gx / l * k, q[1] - gz / l * k] }
    const gx = D(q[0] + 1, q[1]) - D(q[0] - 1, q[1]), gz = D(q[0], q[1] + 1) - D(q[0], q[1] - 1), l = Math.hypot(gx, gz) || 1
    return { q, f: [-gx / l, -gz / l] }
  }
  const wayTo = (p, f, to, u, half) => { const e = edgeBy(to), bend = bendRoad(p, f, e.q, e.f, half); return { u, half, bend, lane: false, y: roadY(...e.q) + ON, t: bend.reduce((s, q, i) => i ? s + Math.hypot(q.x - bend[i - 1].x, q.z - bend[i - 1].z) : 0, 0) } }
  for (const s of lots) {
    const f = [Math.sin(s.a), Math.cos(s.a)], r = [Math.cos(s.a), -Math.sin(s.a)], F = [s.x + f[0] * s.d / 2, s.z + f[1] * s.d / 2]
    const at = (u, t) => [F[0] + r[0] * u + f[0] * t, F[1] + r[1] * u + f[1] * t], gates = []
    const own = s.gates ?? GATES[s.id]
    // (in the middle of the front, or as near it as the road there is a road and not a roundabout)
    const tries = own ? [own] : [0, 2, -2, 4, -4, 5.5, -5.5].filter(u => Math.abs(u) + 2.6 < s.w / 2).map(u => [[u, 2.6]])
    for (const t of tries) {
      const G = t.map(([u, half, to]) => { if (to) return wayTo(at(u, 0), f, to, u, half); const q = reach(at(u, 0), f, s.far); if (!q) return null; const e = at(u, q.t); return rings.some(n => Math.hypot(n.x - e[0], n.z - e[1]) < n.ring.ro + 5) ? null : { u, half, ...q, y: q.lane ? h0(...e) + .12 : roadY(...e) } })
      if (G.every(Boolean)) { gates.push(...G); break }
    }
    // (a small road that ends there: the way in bends over into it)
    for (const g of gates) if (g.lane) { const B = g.bend = bendTo(at(g.u, 0), f, at(g.u, g.t), g.half, lanes); if (B) { const e = B.at(-1); g.t = B.reduce((s, q, i) => i ? s + Math.hypot(q.x - B[i - 1].x, q.z - B[i - 1].z) : 0, 0); g.y = h0(e.x, e.z) + .12 } }
    // (its own ground: the land's mean under it; brought no nearer its road's height than the way in needs)
    let base = 0; for (let i = -2; i <= 2; i++) for (let j = 0; j < 5; j++) base += h0(...at(i / 4 * s.w, -s.d * (j + .5) / 5)) / 25
    const road = gates.length ? gates[0].y - TOP * (s.k ?? 1) : 0, slack = gates.length ? STEEP * Math.min(...gates.map(g => g.t)) : 0
    // (or as high as the place it belongs to (by), and the small road's end with it)
    if (s.by) { base = h0(...(SITES[s.by] ?? s.by)); for (const g of gates) if (g.lane) g.y = base + TOP }
    const y = !s.level ? null : s.by || !gates.length ? base : s.flat || FLAT.test(s.id) ? road + (s.up ?? 0) : Math.max(road - slack, Math.min(road + slack, base))
    let drop = 0; if (y != null) for (const [u, t] of [[-1, 0], [0, 0], [1, 0], [-1, -.5], [1, -.5], [-1, -1], [0, -1], [1, -1]]) drop = Math.max(drop, Math.abs(y - h0(...at(u * (s.w / 2 + 3), t < 0 ? t * s.d - 3 : 3))))
    const lot = { s, f, r, F, at, gates, ease: Math.min(12, Math.max(EASE0, drop * RUN)), base: y, top: y == null ? h0(s.x, s.z) + .5 : y + TOP * (s.k ?? 1) }
    // (a yard's way in from a gravel road: gravel too, and no edge line to break)
    if (s.yard) for (const g of gates) g.gravel = !g.lane && gravel(...at(g.u, g.t))
    for (const g of gates) {
      if (g.bend) continue
      g.R = Math.max(.5, Math.min(inPoly(s.x, s.z, OUTLINE) || inSouth(s.x, s.z) ? 1.4 : 3, g.t - .2)); g.n = 14
      g.cols = Array.from({ length: g.n + 1 }, (_, i) => { const k = i / g.n * 2 - 1, v = g.u + k * (g.half + g.R), q = reach(at(v, 0), f, s.far); const t = q && Math.abs(q.t - g.t) < 6 ? q.t : g.t; return { k, v, t, y: g.lane ? g.y : roadY(...at(v, t)) + ON } })
      g.side = (k, t, T) => { const w = t > T - g.R ? g.R - Math.sqrt(Math.max(0, g.R * g.R - (t - T + g.R) ** 2)) : 0; return g.u + k * (g.half + w) }
    }
    out.push(lot)
  }
  // the big stores' gates: their asphalt runs right up to the road, so only the mouth itself
  for (const B of [ASSA, KGUPI]) for (const g of B.gates) {
    const { q, f } = edgeBy(lotXZ(B, ...g)), r = [f[1], -f[0]]
    const F = [q[0] - f[0] * 1.6, q[1] - f[1] * 1.6], at = (u, t) => [F[0] + r[0] * u + f[0] * t, F[1] + r[1] * u + f[1] * t]
    const G = { u: 0, half: 3, R: 1.5, n: 14, t: 1.6, lane: false, y: roadY(...q) }
    G.cols = Array.from({ length: 15 }, (_, i) => { const k = i / 14 * 2 - 1, v = k * 4.5, h = reach(at(v, 0), f, 6); return { k, v, t: h ? h.t : 1.6 } })
    G.side = (k, t, T) => k * (3 + (t > T - 1.5 ? 1.5 - Math.sqrt(Math.max(0, 2.25 - (t - T + 1.5) ** 2)) : 0))
    out.push({ s: { id: 'big', x: F[0], z: F[1], w: 0, d: 0, open: true }, f, r, F, at, gates: [G], base: null, big: true, topAt: (x, z) => (lotY(x, z) ?? G.y) - .05 })
  }
  // the ground: level under each lot and its way in, easing back over 5 round it
  const cells = new Map(), key = (i, j) => i * 100003 + j
  for (const o of out) if (!o.big) { const R = Math.hypot(o.s.w, o.s.d) / 2 + 24; for (let i = Math.floor((o.s.x - R) / 16); i <= (o.s.x + R) / 16; i++) for (let j = Math.floor((o.s.z - R) / 16); j <= (o.s.z + R) / 16; j++) { const k = key(i, j); if (cells.has(k)) cells.get(k).push(o); else cells.set(k, [o]) } }
  // (then under the ways in, up as well as down: no throat hangs in the air. The yards' own last, through their sloping edges)
  const ways = (x, z, y, c, yard) => {
    for (const o of c) if (!!o.s.yard === yard) for (const g of o.gates) {
      const dx = x - o.F[0], dz = z - o.F[1], u = dx * o.r[0] + dz * o.r[1]
      let t = dx * o.f[0] + dz * o.f[1], off = 0, T = g.t, end = g.y
      if (t < -.5 || (!g.bend && t > g.t + 6.6)) continue
      if (g.bend) { const q = offBend(g.bend, x, z); off = q.off - .5; t = q.t * g.t } else off = Math.abs(u - g.u) - Math.abs(g.side(1, Math.min(t, g.t), g.t) - g.u) - (g.lane ? .5 : OUT)
      if (off > SIDE) continue
      const k = off <= 0 ? 1 : smooth(1 - off / SIDE) * Math.min(1, Math.max(0, L.roadD(x, z)) / 1.5)
      // (as drawn: each strip along it at its own slope, where the road runs past at a slant)
      if (g.bend?.road) end = roadY(x, z) + ON
      else if (!g.bend) { const q = Math.max(0, Math.min(g.n, ((u - g.u) / (g.half + g.R) + 1) / 2 * g.n)), i = Math.min(g.n - 1, Math.floor(q)), a = g.cols[i], b = g.cols[i + 1]; T = a.t + (b.t - a.t) * (q - i); end = a.y + (b.y - a.y) * (q - i) }
      y += (o.top + (end - o.top) * smooth(t / T) - (g.lane ? BELOW - (BELOW - .12) * smooth(t / g.t) : BELOW) - y) * k
    }
    return y
  }
  const lotHeight = (x, z) => {
    let y = h0(x, z)
    const c = cells.get(key(Math.floor(x / 16), Math.floor(z / 16)))
    if (!c) return y
    // (first the slopes round the lots, then the lot it lies on itself: a neighbour's slope does not rise through its asphalt)
    for (const own of [false, true]) for (const o of c) {
      const dx = x - o.F[0], dz = z - o.F[1], u = dx * o.r[0] + dz * o.r[1], t = dx * o.f[0] + dz * o.f[1]
      if (o.base == null || own !== (Math.abs(u) < o.s.w / 2 + .6 && t < .6 && t > -o.s.d - .6)) continue
      // (level out to the road in front of it, for those brought up to it)
      const front = FLAT.test(o.s.id) || o.s.id === 'snigel' ? o.gates[0]?.t ?? 0 : 0, EASE = front ? Math.max(9, o.ease) : o.ease
      const e = Math.hypot(Math.max(0, Math.abs(u) - o.s.w / 2), Math.max(0, t - front, -o.s.d - t)), k = smooth(1 - (e - SHOULDER) / EASE) * (e <= 0 ? 1 : Math.min(1, Math.max(0, L.roadD(x, z)) / 2))
      if (k > 0) y += (o.base + .02 - y) * k
    }
    return ways(x, z, y, c, false)
  }
  // (and the industry's yards level with their ways in: industry.js)
  const yardHeight = yardGround(lotHeight, Object.fromEntries(out.filter(o => o.s.id?.startsWith('gate-') && o.base != null).map(o => [o.s.id.slice(5), o.top])), L.roadD)
  const height = (x, z) => { const y = yardHeight(x, z), c = cells.get(key(Math.floor(x / 16), Math.floor(z / 16))); return c ? ways(x, z, y, c, true) : y }
  const yards = YARDS.map(y => { const b = yardBox(y), [x, z] = yardAt(y, (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2); return { s: { x, z, w: b.x1 - b.x0, d: b.z1 - b.z0 } } })
  // Snigel's road widens smoothly into its lot: [[left], [right]] pairs of points across it
  const sn = Object.values(N.segs).filter(s => s.street === 'Snigels infart').map(s => s.pts.slice()).sort((a, b) => b.length - a.length)[0], mouth = []
  if (sn) {
    const D = p => Math.hypot(p[0] - 1373, p[1] - 346); if (D(sn[0]) > D(sn.at(-1))) sn.reverse()
    const S = [0]; for (let i = 1; i < sn.length; i++) S.push(S[i - 1] + Math.hypot(sn[i][0] - sn[i - 1][0], sn[i][1] - sn[i - 1][1]))
    const T = S.at(-1), on = q => { let i = 1; while (i < sn.length - 1 && S[i] < q) i++; const a = sn[i - 1], b = sn[i], t = (q - S[i - 1]) / (S[i] - S[i - 1] || 1), l = S[i] - S[i - 1] || 1; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, (b[0] - a[0]) / l, (b[1] - a[1]) / l] }
    for (let k = 0; k <= 40; k++) { const q = T - 16 + 12.4 * k / 40, t = Math.max(0, Math.min(5.5, q - (T - 9.6))), h = 3.52 + 5.5 - Math.sqrt(30.25 - t * t), [x, z, y, dx, dz] = on(q), w = Math.max(0, (k - 26) / 14) ** 1.5, e0 = -2 * w, e1 = 3.4 * w; mouth.push([[x - dz * h + dx * e0, y + .05, z + dx * h + dz * e0], [x + dz * h + dx * e1, y + .05, z - dx * h + dz * e1]]) }
  }
  // whether (x, z) is on a lot or its way in, or within pad of it: no tree or tall grass there
  const near = (x, z, pad = 0) => onYard(x, z, pad) || (cells.get(key(Math.floor(x / 16), Math.floor(z / 16))) ?? []).some(o => {
    const dx = x - o.F[0], dz = z - o.F[1], u = dx * o.r[0] + dz * o.r[1], t = dx * o.f[0] + dz * o.f[1]
    return (Math.abs(u) < o.s.w / 2 + pad && t < pad && t > -o.s.d - pad) || o.gates.some(g => g.bend ? offBend(g.bend, x, z).off < pad : t > -.5 && t < g.t && Math.abs(u - g.u) < g.half + g.R + pad)
  })
  // whether the asphalt of a lot that is always there, or of its way in, lies at (x, z), or within pad of it: the small roads end at
  // its edge, going over into it as into a road's (lanemesh.js)
  // (a bent one's only up to a little short of its end, which the small road starts under)
  const over = (B, x, z, d) => { const e = B.at(-1); return (x - e.x) * e.dx + (z - e.z) * e.dz > -d }
  const tar = (x, z, pad = 0) => (cells.get(key(Math.floor(x / 16), Math.floor(z / 16))) ?? []).some(o => {
    if (o.s.later || o.s.yard) return false
    const dx = x - o.F[0], dz = z - o.F[1], u = dx * o.r[0] + dz * o.r[1], t = dx * o.f[0] + dz * o.f[1]
    if (Math.abs(u) < o.s.w / 2 + pad && t < pad && t > -o.s.d - pad) return true
    return o.gates.some(g => g.gravel || g.bend?.gravel ? false : g.bend ? offBend(g.bend, x, z).off < pad && !over(g.bend, x, z, .4 - pad) : t > -.5 && t < g.t + pad && Math.abs(u - g.u) < Math.abs(g.side(1, Math.min(t, g.t), g.t) - g.u) + pad)
  })
  return { list: out, yards, height, roadY, mouth, near, tar }
}

// (later: only those that come with that place of the game's own ('depot', 'krep'), kept out else: index.js shows them with it)
export function drawAprons(...of) { return finish(drawApronsSteps(...of)) }
// (the same a piece at a time: slices.js)
export function* drawApronsSteps(scene, plan, later = null) {
  const pos = [], loose = [], over = [], P = [], D = []
  // (a strip over the edge line, along points at the road's edge: [[x, z] and the way in over the road there, [fx, fz]])
  const cover = (edge, f) => { for (let i = 1; i < edge.length; i++) { const [a, d, b, c] = [edge[i - 1], edge[i]].flatMap(p => LINE.map(t => { const x = p[0] + f[0] * t, z = p[1] + f[1] * t; return [x, plan.roadY(x, z) + COVER, z] })); over.push(...a, ...d, ...c, ...a, ...c, ...b) } }
  // (deep: a way in's own reaches down into the ground, its skirt; sunk: lower, down to the road where it ends there)
  const kerb = (a, b, w = .22, deep = .5, color = KERB, sunk = 0) => { const l = Math.hypot(b[0] - a[0], b[2] - a[2]); if (l > .02) P.push(part(box(l + .05, deep, w), color, { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 + .11 - sunk - deep, z: (a[2] + b[2]) / 2, ry: -Math.atan2(b[2] - a[2], b[0] - a[0]) })) }
  for (const o of plan.list) {
    if ((o.s.later ?? null) !== later) continue
    yield
    const topAt = o.topAt ?? (() => o.top)
    for (const g of o.gates) {
      if (g.bend) {
        // (each side of it up to the road's own height where it comes out: the road may slope past it)
        const edge = g.bend.map((q, i) => [-1, 1].map(s => { const x = q.x - q.dz * q.half * s, z = q.z + q.dx * q.half * s, top = topAt(q.x, q.z), end = g.bend.road ? plan.roadY(x, z) + ON : g.y; return [x, top + (end - top) * smooth(q.t) + (i ? 0 : .004), z] }))
        const to = g.bend.gravel ? loose : pos
        for (let i = 1; i < edge.length; i++) { const [a, b] = edge[i - 1], [d, c] = edge[i]; to.push(...a, ...d, ...c, ...a, ...c, ...b); if (i < edge.length - 1) for (const s of [0, 1]) kerb(edge[i - 1][s].map((v, k) => k === 1 && g.bend.gravel ? v - .12 : v), edge[i][s].map((v, k) => k === 1 && g.bend.gravel ? v - .12 : v), .18, 1.5, g.bend.gravel ? 0x9b968a : KERB, g.bend.road ? Math.max(0, .1 - (edge.length - 3 - i) * .05) : 0) }
        // (the road's edge line, broken across the mouth, as below)
        if (g.bend.road) { const e = g.bend.at(-2); cover(Array.from({ length: 9 }, (_, i) => { const v = e.half * (i / 4 - 1); return [e.x - e.dz * v, e.z + e.dx * v] }), [e.dx, e.dz]) }
        if (g.bend.road) { const q = g.bend.at(-2), w = 2 * q.half - 1.5, n = Math.max(1, Math.round(w / 1.7)); for (let i = 0; i <= n; i++) { const v = w * (i / n - .5), x = q.x - q.dz * v + q.dx * .44, z = q.z + q.dx * v + q.dz * .44; D.push(part(box(.95, .008, .2), 0xf2f0e8, { x, y: plan.roadY(x, z) + DASH, z, ry: -Math.atan2(q.dx, -q.dz) })) } }
        continue
      }
      const M = 10, row = g.cols.map(c => Array.from({ length: M + 2 }, (_, j) => {
        const t = j <= M ? j ? c.t * j / M : -.25 : c.t + (g.lane ? .5 : IN), [x, z] = o.at(j <= M ? g.side(c.k, t, c.t) : c.v, t), edge = o.at(c.v, c.t), ye = g.lane ? g.y : plan.roadY(...edge) + ON
        return [x, topAt(x, z) + (ye - topAt(x, z)) * (j > M ? 1 : smooth(j / M)) + (j === 0 ? .004 : 0), z]
      }))
      for (let i = 1; i < row.length; i++) for (let j = 1; j < M + 2; j++) { const a = row[i - 1][j - 1], b = row[i][j - 1], c = row[i][j], d = row[i - 1][j]; (g.gravel ? loose : pos).push(...a, ...d, ...c, ...a, ...c, ...b) }
      if (!o.big) for (const e of [0, g.n]) for (let j = 1; j <= M; j++) kerb(row[e][j - 1].map((v, i) => i === 1 && g.gravel ? v - .12 : v), row[e][j].map((v, i) => i === 1 && g.gravel ? v - .12 : v), .22, 1.8, g.gravel ? 0x9b968a : KERB, j === M ? .1 : j === M - 1 ? .05 : 0)
      // (the road's edge line, broken across the mouth)
      if (!g.lane && !g.gravel) cover(g.cols.map(c => o.at(c.v, c.t)), o.f)
      if (!g.lane && !g.gravel) for (const w = g.cols.at(-1).v - g.cols[0].v - 1.5, nd = Math.max(1, Math.round(w / 1.7)), v0 = g.cols[0].v + .75, q = { i: 0 }; q.i <= nd; q.i++) { const v = v0 + w * q.i / nd, c = g.cols.reduce((a, b) => Math.abs(b.v - v) < Math.abs(a.v - v) ? b : a), i = g.cols.indexOf(c), n = g.cols[Math.min(g.n, i + 1)], m = g.cols[Math.max(0, i - 1)], [x, z] = o.at(v, c.t + .44), A = o.at(m.v, m.t), B = o.at(n.v, n.t); D.push(part(box(.95, .008, .2), 0xf2f0e8, { x, y: plan.roadY(x, z) + DASH, z, ry: -Math.atan2(B[1] - A[1], B[0] - A[0]) })) }
    }
    if (o.s.open) continue
    // (the kerb round the lot, but across its ways in)
    const { w, d } = o.s, run = (a, b, front) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.2); for (let i = 0; i < n; i++) { const u0 = a[0] + (b[0] - a[0]) * i / n, u1 = a[0] + (b[0] - a[0]) * (i + 1) / n, t0 = a[1] + (b[1] - a[1]) * i / n, t1 = a[1] + (b[1] - a[1]) * (i + 1) / n, p = o.at(u0, t0), q = o.at(u1, t1); if (front && o.gates.some(g => Math.abs((u0 + u1) / 2 - g.u) < g.half + .1)) continue; kerb([p[0], o.top, p[1]], [q[0], o.top, q[1]]) } }
    // (the front in pieces that end at the throats)
    // (in the order they lie: a lot may list them in any)
    const cuts = [-w / 2, ...[...o.gates].sort((a, b) => a.u - b.u).flatMap(g => [g.u - g.half, g.u + g.half]), w / 2]
    for (let i = 0; i < cuts.length; i += 2) if (cuts[i + 1] > cuts[i]) run([cuts[i], 0], [cuts[i + 1], 0], false)
    run([-w / 2, 0], [-w / 2, -d]); run([w / 2, 0], [w / 2, -d]); run([-w / 2, -d], [w / 2, -d])
    if (o.s.bare) { const a = o.at(-w / 2, 0), b = o.at(w / 2, 0), c = o.at(w / 2, -d), e = o.at(-w / 2, -d), y = o.top; pos.push(a[0], y, a[1], c[0], y, c[1], e[0], y, e[1], a[0], y, a[1], b[0], y, b[1], c[0], y, c[1]) }
  }
  if (!later) for (let i = 1; i < plan.mouth.length; i++) { const [a, b] = plan.mouth[i - 1], [c, d] = plan.mouth[i], n = 6, L = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t); for (let j = 0; j < n; j++) { const e = L(a, b, j / n), f = L(a, b, (j + 1) / n), g = L(c, d, j / n), h = L(c, d, (j + 1) / n); pos.push(...e, ...f, ...g, ...f, ...h, ...g) } }
  if (!later) { const e = plan.mouth; for (const k of [0, 1]) for (let i = 12; i < e.length - 9; i++) kerb(e[i][k], e[i + 1][k]) }
  // (each triangle turned face up)
  for (const list of [pos, loose, over]) for (let i = 0; i < list.length; i += 9) { const [ax, , az, bx, , bz, cx, , cz] = list.slice(i, i + 9); if ((bx - ax) * (cz - az) - (bz - az) * (cx - ax) > 0) for (let k = 0; k < 3; k++) { const t = list[i + 3 + k]; list[i + 3 + k] = list[i + 6 + k]; list[i + 6 + k] = t } }
  const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); m.computeVertexNormals()
  const g = new THREE.Group(); g.name = 'aprons'
  // (the strip over the road's paint: its edge line stops at the mouth)
  const tar = (factor, units) => asphaltLot(standardMat({ vertexColors: true, roughness: .72, metalness: .05, polygonOffset: true, polygonOffsetFactor: factor, polygonOffsetUnits: units })), top = tar(-1, -1)
  if (over.length) { const l = new THREE.BufferGeometry(); l.setAttribute('position', new THREE.Float32BufferAttribute(over, 3)); l.computeVertexNormals(); g.add(mesh(merge([part(l, ASPHALT)]), tar(-10, -10), { shadow: false })) }
  g.add(mesh(merge([part(m, ASPHALT)]), top, { shadow: false }), mesh(merge(P)))
  if (loose.length) { const l = new THREE.BufferGeometry(); l.setAttribute('position', new THREE.Float32BufferAttribute(loose, 3)); l.computeVertexNormals(); g.add(mesh(merge([part(l, 0x9b968a)]), top, { shadow: false })) }
  g.add(mesh(merge(D), standardMat({ vertexColors: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -14, polygonOffsetUnits: -14 }), { shadow: false }))
  // (what the ground is kept under, as under the roads (roadfloor.js): the ways in as drawn, and each lot's slab)
  const slabs = []
  for (const o of plan.list) if (o.base != null && !o.s.open && (o.s.later ?? null) === later) {
    const [a, b, c, e] = [[-1, 0], [1, 0], [1, -1], [-1, -1]].map(([u, t]) => { const [x, z] = o.at(u * o.s.w / 2, t * o.s.d); return [x, o.top, z] })
    slabs.push(...a, ...b, ...c, ...a, ...c, ...e)
  }
  g.userData.floor = [pos, loose, slabs].filter(l => l.length).map(pos => ({ pos, idx: null, e: null }))
  scene.add(g)
  return g
}
