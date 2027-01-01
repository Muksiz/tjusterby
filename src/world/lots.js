// The board's car parks on the map (issue #152): Kungsporten's lot, Snigel's pumps and Hax Bil & Plåt's
// yard, which the road cars, the commuters and the raggare drive into (world/traffic.js parks). On the board each hangs
// off the dead end of a short road of its own (data.js r14, r23, r12); here each gets that road again, from its lot's
// way in out to the nearest real street, so the board's lots (land.js KUNGS_LOT, …) work on this map unchanged, only
// on the new road. No DOM, no three.js.
import { KUNGS_LOT, KUNGS_MEET, SNIGEL_PUMPS, SNIGEL_MEET, SNIGEL_TANK, HAX_GARAGE, SITES, ROAD_UP, along } from './land.js'
import { buildRoad, nearestOn, TYPES, dist, unit, segsAt } from './roadgraph.js'
import { clamp, lerp, smooth } from './geo.js'
import { FLARE_REACH } from './ringflare.js'
import { HOMESTEAD } from './homestead.js'
import { finish } from './slices.js'

// each lot's road: its name (Swedish: the street's name in the hover tips), the lots on it, its dead end and a point
// further out along it in the lot's frame (as the board's road runs: r14, r23, r12), and its type (roadgraph TYPES).
// site, face, rect: the place (land.js SITES) that fitSite may move and turn to fit its lot (rect: [x0, x1, z0, z1] in its
// frame) on this map's streets (Kungsporten stays with its stores, which the import placed). ring: its road is a new arm of
// the roundabout nearest it (fitRing), out of the ring's widest gap between the arms there, as Snigel's on K194
export const SPURS = [
  { name: 'Kungsportens parkering', lots: [KUNGS_LOT, KUNGS_MEET], at: (x, z) => KUNGS_LOT.at(x, z), end: [17.04, 8], out: [27.67, 3.08], type: 'vag' },
  // (Snigel's road at least 15 long past the ring's edge: room for the cars and tankers to turn in and out, len)
  { name: 'Snigels infart', lots: [SNIGEL_PUMPS, SNIGEL_MEET], at: (x, z) => SNIGEL_PUMPS.at(x, z), end: SNIGEL_TANK.road[0], out: SNIGEL_TANK.road[1], type: 'vag', ring: true, len: [28, 48], site: 'snigel', face: 'snigelFace', rect: [SNIGEL_TANK.lot[0], SNIGEL_TANK.lot[1], SNIGEL_TANK.lot[2], SNIGEL_TANK.lot[3]], apron: SNIGEL_TANK.apron },
  // (Biltema: no lot for the road cars, only its own road in, the dump trucks' coffee stop. Its car park, sites.js
  // biltema, runs over the end of the road, from -15 to 18 across and -12 to 20 deep, the shed at the back)
  { name: 'Biltemas infart', lots: [], at: (x, z) => along(SITES.biltema, SITES.biltemaA, x, z), end: [-1, 18], out: [-1, 30], type: 'vag', site: 'biltema', face: 'biltemaA', rect: [-15, 18.2, -12, 20] },
  // (the Tjusterby farmhouse's drive, homestead.js: in map coordinates, from its yard out to Storkärrsvägen)
  { name: 'Storkärrs gård', lots: [], at: (x, z) => [x, z], end: HOMESTEAD.drive.end, out: HOMESTEAD.drive.out, type: 'grus' },
  // (its road meets Haxvägen squarer than the others must theirs: at a slant the two ran on side by side, K97)
  { name: 'Hax gård', lots: [HAX_GARAGE], at: (x, z) => HAX_GARAGE.at(x, z), end: [12.03, 0], out: [32.43, 0], type: 'grus', site: 'haxGarage', face: 'haxGarageA', rect: [-13, 13, -9.5, 9.5], square: .85, level: true },
]
// The ground under Hax's yard levelled as the places' is (level.js levelPads: circles over its rectangle), so that it lies on
// the ground and the cars stand on it, where it has been fitted (layAll)
export function haxPads() {
  const { rect: [x0, x1, z0, z1], at } = SPURS.find(s => s.site === 'haxGarage'), r = 4, out = []
  for (let i = 0; i <= 5; i++) for (let j = 0; j <= 3; j++) { const [x, z] = at(x0 + r + (x1 - x0 - 2 * r) * i / 5, z0 + r + (z1 - z0 - 2 * r) * j / 3); out.push({ x, z, r: r + 1, key: 'haxGarage' }) }
  // (and the first bit of its road)
  for (const u of [16, 20]) { const [x, z] = at(u, 0); out.push({ x, z, r: 6, key: 'haxGarage' }) }
  return out
}
// how far out a road may run to meet a street, and how long it runs straight out of its lot before it bends
const REACH = 140, STRAIGHT = 12
// how far a fitted site's road keeps from the streets' ends (junctions, roundabouts: their ring runs out to about 10)
export const JUNCTION_CLEAR = 18

// the nearest point on a street (not the motorway nor a ramp) to p: { seg, at, d }
function streetNear(N, p, skip = new Set()) {
  let best = null
  for (const s of Object.values(N.segs)) {
    if (TYPES[s.type]?.kind !== 'road' || skip.has(s.id)) continue
    const n = nearestOn(s.pts, p)
    if (!best || n.d < best.d) best = { seg: s.id, at: n.q, d: n.d }
  }
  return best
}

// Lay each lot's road on N (before the streets are built from it): from the lot's way in straight out the way the
// board's road leaves it, on to the street it meets; or, when none lies that way (or that would not do: too sharp a
// corner), out STRAIGHT and round to the nearest street, or straight to it. env: roadgraph's (ground, water). Returns [{ name, lots, end: [x, z], line }] for the ones laid.
export function layLots(N, env = {}, spurs = SPURS) {
  const out = []
  for (const sp of spurs) {
    const E = sp.at(...sp.end), O = sp.at(...sp.out), d = unit(O[0] - E[0], O[1] - E[1])
    // (straight out: the first street within its half width of the way)
    let hit = null
    for (let t = 2; t <= REACH && !hit; t += 1) {
      const p = [E[0] + d[0] * t, E[1] + d[1] * t], s = streetNear(N, p)
      if (s && s.d < (TYPES[N.segs[s.seg].type]?.w ?? 5) / 2) hit = s
    }
    const tries = []
    if (hit) tries.push([{ seg: hit.seg, at: hit.at }, null])
    const near = streetNear(N, [E[0] + d[0] * STRAIGHT, E[1] + d[1] * STRAIGHT])
    if (near && dist(near.at, E) < REACH) tries.push([{ seg: near.seg, at: near.at }, [E[0] + d[0] * STRAIGHT * 1.5, E[1] + d[1] * STRAIGHT * 1.5]], [{ seg: near.seg, at: near.at }, null])
    for (const [a, via] of tries) {
      try {
        const res = buildRoad(N, sp.type, a, { at: E }, via, env, sp.name)
        // (up a slope to its lot: level at the way in, then down to its own height)
        if (sp.level && env.ground) { const y = env.ground(E[0], E[1]) + .06; for (const id of res.segs) for (const p of N.segs[id].pts) if (p[2] != null) p[2] = lerp(y, p[2], smooth(9, 36, Math.hypot(p[0] - E[0], p[1] - E[1]))) }
        out.push({ name: sp.name, lots: sp.lots, end: E, line: res.segs.flatMap(id => N.segs[id].pts.map(p => [p[0], p[1]])) })
        break
      } catch { /* (the next way, or none) */ }
    }
  }
  return out
}

// All of it, as the map is built (before its streets are): Snigel's and Hax's places fitted to the streets (each lot
// clear of them, on land inside the board, rect, its road straight out to one; SITES and game, places.json's, moved
// with them), then each lot on its own road, one by one, each fitted with the roads before it on the network. Returns
// layLots's list.
export function layAll(...of) { return finish(layAllSteps(...of)) }
// (the same a piece at a time: slices.js)
export function* layAllSteps(N, { rect, natural = () => 0, water = () => false, game = null, again = null }) {
  const on = (x, z) => x > rect.x0 + 4 && x < rect.x1 - 4 && z > rect.z0 + 4 && z < rect.z1 - 4 && !water(x, z), laid = []
  for (const sp of SPURS) {
    yield
    // (one whose road is drawn by hand: from the roundabout through via)
    // (vias: the ways to try, the first that can be laid is)
    if (sp.via) {
      for (const via of sp.vias ?? [sp.via]) { const l = layRingArm(N, { ...sp, via }, ringNear(N, sp.at(...sp.end)), { ground: natural }); if (l) { laid.push(l); break } }
      continue
    }
    // (again: a first run's list, the places as it fitted them; each road laid the same way, nothing moved)
    const was = again?.find(l => l.name === sp.name)
    if (again) {
      const rb = was?.ring && ringNear(N, SITES[sp.site]), l = rb && layRingArm(N, sp, rb, { ground: natural })
      if (l) laid.push(l); else laid.push(...layLots(N, { ground: natural }, [sp]))
      continue
    }
    // (on a roundabout: fitted round its ring, its road laid out of the ring; else as below, when none near fits)
    const rb = sp.ring && sp.site && ringNear(N, SITES[sp.site])
    const fr = rb && fitRing({ rect: sp.rect, end: sp.end, out: sp.out }, rb, pointsOf(N), { ok: on, ground: natural, ...(sp.len && { len: sp.len }) })
    if (fr) {
      SITES[sp.site] = [fr.x, fr.z]; SITES[sp.face] = fr.a; if (game?.[sp.site]) game[sp.site] = [fr.x, fr.z]
      const l = layRingArm(N, sp, rb, { ground: natural })
      if (l) { laid.push(l); continue }
    }
    if (sp.site) {
      const f = fitSite({ x0: SITES[sp.site][0], z0: SITES[sp.site][1], a0: SITES[sp.face], rect: sp.rect, end: sp.end, out: sp.out }, pointsOf(N), { ok: on, ground: natural, ...(sp.square && { square: sp.square }) })
      if (f) { SITES[sp.site] = [f.x, f.z]; SITES[sp.face] = f.a; if (game?.[sp.site]) game[sp.site] = [f.x, f.z] }
    }
    laid.push(...layLots(N, { ground: natural }, [sp]))
  }
  return laid
}

// how far under a roundabout's ring its arms run
export const RING_IN = 1.5
// Every road into a roundabout on N run on in under its ring to RING_IN inside its edge: the map's import stops them at
// the edge, which left a sliver of ground between road and ring. And level with the ring across its flared mouth
// (ringflare.js, out to FLARE_REACH past the edge), easing back to the road's own grade over the next 'ease'. In place.
// (draft: each arm straight out of the ring's middle for its first stretch, then eased into its own way: the flared mouths
// (ringflare.js) are drawn for a road that leaves the ring straight, and on a bent one their kerbs stood out over the grass)
function squareArms(N, straight = 8, back = 26) {
  for (const sg of Object.values(N.segs)) for (const end of [0, 1]) {
    const n = N.nodes[end ? sg.b : sg.a]
    if (n?.kind !== 'ring') continue
    const P = end ? sg.pts.slice().reverse() : sg.pts.slice(), R = p => Math.hypot(p[0] - n.x, p[1] - n.z), ro = n.ring.ro
    let j = P.findIndex(p => R(p) > ro + back)
    const whole = j < 0; if (whole) j = P.length - 1
    const E = P[j], rE = R(E)
    if (rE < ro + 3) continue
    // (the way it leaves: towards a point a little out along it, or its other end when that is near)
    const M = whole && rE < ro + 15 ? E : P.find(p => R(p) > ro + 11) ?? E, l = R(M), u = [(M[0] - n.x) / l, (M[1] - n.z) / l]
    const yAt = r => { for (let i = 1; i < P.length; i++) { const a = R(P[i - 1]), b = R(P[i]); if (b >= r) { const t = b - a > 1e-6 ? Math.max(0, (r - a) / (b - a)) : 1; return P[i - 1][2] + (P[i][2] - P[i - 1][2]) * t } } return P.at(-1)[2] }
    // (a short one that runs on through its other end in another road: curved into that one's way, no corner at the junction)
    const last = whole && rE < ro + 15 ? N.nodes[end ? sg.a : sg.b] : null, head = [E[0] - n.x, E[1] - n.z].map(q => q / rE)
    const on = last && last.kind !== 'ring' ? segsAt(N, last.id).filter(s => s !== sg).map(s => { const Q = s.a === last.id ? s.pts : [...s.pts].reverse(), q = Q[Math.min(3, Q.length - 1)], d = Math.hypot(q[0] - E[0], q[1] - E[1]) || 1; return [(q[0] - E[0]) / d, (q[1] - E[1]) / d] }).sort((a, b) => b[0] * head[0] + b[1] * head[1] - a[0] * head[0] - a[1] * head[1])[0] : null
    const runs = on && on[0] * head[0] + on[1] * head[1] > .6 ? on : null
    const out = [], r1 = Math.min(ro + (runs ? 3 : straight), rE - .5)
    for (let r = ro - 1.5; r < r1; r += 1.5) out.push([n.x + u[0] * r, n.z + u[1] * r, yAt(Math.max(r, R(P[0])))])
    const A = [n.x + u[0] * r1, n.z + u[1] * r1], D = Math.hypot(E[0] - A[0], E[1] - A[1])
    if (D > 2) {
      const q = P[Math.min(P.length - 1, j + 1)], w = P[Math.max(0, j - 1)], tl = Math.hypot(q[0] - w[0], q[1] - w[1]) || 1, v = runs ?? (whole && rE < ro + 15 ? u : [(q[0] - w[0]) / tl, (q[1] - w[1]) / tl]), m = Math.ceil(D / 1.5)
      for (let i = 0; i < m; i++) { const t = i / m, t2 = t * t, t3 = t2 * t, a = 2 * t3 - 3 * t2 + 1, b = t3 - 2 * t2 + t, c = -2 * t3 + 3 * t2, d = t3 - t2, x = a * A[0] + b * D * u[0] + c * E[0] + d * D * v[0], z = a * A[1] + b * D * u[1] + c * E[1] + d * D * v[1]; out.push([x, z, yAt(Math.min(rE, Math.hypot(x - n.x, z - n.z)))]) }
    }
    out.push(...P.slice(j))
    sg.pts = end ? out.reverse() : out
  }
}
export function tuckRingArms(N, under = RING_IN, ease = 8) {
  if (globalThis.__southOfOld) squareArms(N)
  for (const sg of Object.values(N.segs)) for (const end of [0, 1]) {
    const n = N.nodes[end ? sg.b : sg.a]
    if (n?.kind !== 'ring') continue
    const P = sg.pts, q = end ? P[P.length - 1] : P[0], d = Math.hypot(q[0] - n.x, q[1] - n.z), r = n.ring.ro - under
    if (d > r + .05) {
      const p = [n.x + (q[0] - n.x) / d * r, n.z + (q[1] - n.z) / d * r, q[2]]
      if (end) P.push(p); else P.unshift(p)
    }
    if (n.y == null) continue
    const flat = n.ring.ro + FLARE_REACH
    for (let k = 0; k < P.length; k++) {
      const p = P[end ? P.length - 1 - k : k], dk = Math.hypot(p[0] - n.x, p[1] - n.z)
      if (dk >= flat + ease || p[2] == null) break
      p[2] = lerp(n.y, p[2], smooth(flat, flat + ease, dk))
    }
  }
  return N
}
// the roundabout (N's ring node) within reach of p: { id, at, ro, arms: [the way each arm leaves the ring, radians] }
export function ringNear(N, p, reach = 120) {
  let best = null
  for (const n of Object.values(N.nodes)) {
    if (n.kind !== 'ring') continue
    const d = Math.hypot(n.x - p[0], n.z - p[1])
    if (d > reach || (best && d >= best.d)) continue
    const arms = segsAt(N, n.id).map(sg => {
      const P = sg.a === n.id ? sg.pts : sg.pts.slice().reverse(), q = P.find(q => Math.hypot(q[0] - n.x, q[1] - n.z) > n.ring.ro + 3) ?? P[P.length - 1]
      return Math.atan2(q[1] - n.z, q[0] - n.x)
    })
    best = { id: n.id, at: [n.x, n.z], ro: n.ring.ro, arms, d }
  }
  return best
}
const angGap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))

// A pose for a site whose road is a new arm of roundabout rb (ringNear's): { x, z, a, dir, len } where its lot lies on no
// street, water nor slope (as fitSite), its road runs straight out of the ring at angle dir, at least 'apart' from every
// other arm, len from the ring's middle to its end, clear of every street on the way. The way out nearest the middle of
// the widest gap between the arms wins, then the shortest road; null when none fits.
export function fitRing({ rect, end, out }, rb, roads, { ok = () => true, ground = () => 0, clear = 3, slope = 4, apart = Math.PI / 4, len = [16, 40], step = Math.PI / 36 } = {}) {
  const fits = lotFits(rect, roads, { ok, ground, clear, slope })
  // (the widest gap: its middle)
  const arms = rb.arms.slice().sort((a, b) => a - b)
  let mid = 0, wide = -1
  arms.forEach((a, i) => { const b = i + 1 < arms.length ? arms[i + 1] : arms[0] + Math.PI * 2; if (b - a > wide) { wide = b - a; mid = (a + b) / 2 } })
  if (!arms.length) wide = Math.PI * 2
  const ls = [end[0], end[1]], lo = [out[0] - end[0], out[1] - end[1]], la = Math.atan2(lo[1], lo[0])
  for (let k = 0; k * step <= Math.PI; k++) for (const dir of k ? [mid + k * step, mid - k * step] : [mid]) {
    if (arms.some(a => angGap(a, dir) < apart)) continue
    const u = [Math.cos(dir), Math.sin(dir)]
    for (let L = len[0]; L <= len[1]; L += 2) {
      // (its way out, end to out, points back at the ring: along turns (lx, lz) by -a)
      const a = la - Math.atan2(-u[1], -u[0]), E = [rb.at[0] + u[0] * L, rb.at[1] + u[1] * L]
      const c = Math.cos(a), sn = Math.sin(a), x = E[0] - (ls[0] * c + ls[1] * sn), z = E[1] - (-ls[0] * sn + ls[1] * c)
      if (!fits.lot(x, z, a)) continue
      // (the road: clear of every street between the ring's edge and its end)
      let clearWay = true
      for (let t = rb.ro + 2; t <= L && clearWay; t += 1) { const px = rb.at[0] + u[0] * t, pz = rb.at[1] + u[1] * t; if (fits.roadAt(px, pz, 1) >= 0 || !ok(px, pz)) clearWay = false }
      if (clearWay) return { x, z, a, dir, len: L }
    }
  }
  return null
}

// Lay sp's road (on a ring: fitRing has put its site) from roundabout rb's middle out to its lot's way in, its first
// points cut back to RING_IN under the ring as the other arms'. Returns layLots's entry, or null when it can't be laid.
export function layRingArm(N, sp, rb, env = {}) {
  const E = sp.at(...sp.end)
  try {
    const res = buildRoad(N, sp.type, { node: rb.id }, { at: E }, sp.via ?? null, env, sp.name)
    for (const id of res.segs) {
      const sg = N.segs[id]
      if (sg.a !== rb.id && sg.b !== rb.id) continue
      const P = sg.a === rb.id ? sg.pts : sg.pts.slice().reverse(), r = rb.ro - RING_IN
      const k = P.findIndex(q => Math.hypot(q[0] - rb.at[0], q[1] - rb.at[1]) > r)
      if (k > 0) {
        const q = P[k], d = Math.hypot(q[0] - rb.at[0], q[1] - rb.at[1]), y = P[k][2]
        const cut = [[rb.at[0] + (q[0] - rb.at[0]) / d * r, rb.at[1] + (q[1] - rb.at[1]) / d * r, y], ...P.slice(k)]
        sg.pts = sg.a === rb.id ? cut : cut.reverse()
      }
    }
    // (one straight grade from the ring's height at its edge to its lot's top at its end (sitePads' height), the ground filled up under
    // it: road heights ease to their ends from the ring's middle, most of the way under the ring, and dip between)
    const ry = N.nodes[rb.id]?.y, ey = env.ground ? env.ground(E[0], E[1]) + ROAD_UP : null, r0 = rb.ro - RING_IN
    const span = Math.max(1, Math.hypot(E[0] - rb.at[0], E[1] - rb.at[1]) - r0)
    if (ry != null && ey != null) for (const id of res.segs) for (const p of N.segs[id]?.pts ?? []) {
      const t = clamp((Math.hypot(p[0] - rb.at[0], p[1] - rb.at[1]) - r0) / span, 0, 1)
      p[2] = lerp(ry, ey, smooth(0, 1, t) * .3 + t * .7)
    }
    return { name: sp.name, lots: sp.lots, end: E, ring: rb.id, line: res.segs.flatMap(id => N.segs[id].pts.map(p => [p[0], p[1]])) }
  } catch { return null }
}

// The lots on the streets as built (L.roads): each lot (a copy of the board's) on the road whose dead end is its
// road's end. Returns { parks: the map's car parks (with bays for the road cars), meets: [[place, lot]] for the raggare }
export function parksOn(roads, laid) {
  const parks = [], meets = []
  for (const l of laid) {
    const r = roads.find(q => [q.line[0], q.line[q.line.length - 1]].some(p => dist(p, l.end) < 1))
    if (!r) continue
    for (const lot of l.lots) {
      const L = { ...lot, road: r.id }
      if (lot.free) parks.push(L)
      if (lot.bays) meets.push([lot === KUNGS_MEET ? 'kungsporten' : 'snigel', L])
    }
  }
  return { parks, meets }
}

// For fitSite and fitRing: lot(x, z, a), whether a site's lot (rect, in its frame) at that pose lies on land (ok), clear
// of every street by 'clear' and no more than 'slope' up or down over it; roadAt(x, z, r), the street point nearest (x, z)
// within r past its half width (its index in roads, or -1)
function lotFits(rect, roads, { ok, ground, clear, slope }) {
  const C = 16, grid = new Map(), key = (i, j) => i * 65536 + j
  roads.forEach((p, k) => { const kk = key(Math.floor(p[0] / C), Math.floor(p[1] / C)); if (!grid.has(kk)) grid.set(kk, []); grid.get(kk).push(k) })
  const roadAt = (x, z, r) => {
    let best = -1, bd = Infinity
    for (let i = Math.floor((x - r - 8) / C); i <= Math.floor((x + r + 8) / C); i++) for (let j = Math.floor((z - r - 8) / C); j <= Math.floor((z + r + 8) / C); j++) {
      for (const k of grid.get(key(i, j)) ?? []) {
        // (Math.hypot is slow: only for a point near enough along each axis)
        const p = roads[k], dx = p[0] - x, dz = p[1] - z, far = Math.min(r, bd) + p[2]
        if (Math.abs(dx) > far || Math.abs(dz) > far) continue
        const d = Math.hypot(dx, dz) - p[2]
        if (d < r && d < bd) { bd = d; best = k }
      }
    }
    return best
  }
  const [rx0, rx1, rz0, rz1] = rect, samples = []
  for (let u = rx0; u <= rx1 + .01; u += Math.min(4, (rx1 - rx0) / 2)) for (let v = rz0; v <= rz1 + .01; v += Math.min(4, (rz1 - rz0) / 2)) samples.push([u, v])
  const lot = (x, z, a) => {
    let lo = Infinity, hi = -Infinity
    for (const [u, v] of samples) {
      const p = along([x, z], a, u, v)
      if (!ok(p[0], p[1]) || roadAt(p[0], p[1], clear) >= 0) return false
      const y = ground(p[0], p[1]); lo = Math.min(lo, y); hi = Math.max(hi, y)
      if (hi - lo > slope) return false
    }
    return true
  }
  return { lot, roadAt }
}

// A pose for a site that fits its lot on this map: { x, z, a } (a as rotation.y) near (x0, z0), the nearest of those
// where the lot (rect, in its frame, 'clear' units round it) lies on no street, water nor slope (ok(x, z): land; ground:
// the height; no more than 'slope' up or down over it), and its road, straight out from its end the way out points, meets
// a street (not the motorway) between reach[0] and reach[1] out, not at a slant (square: the least sine of the angle between them) nor within gap of a street's end (a junction, a roundabout) on the way. roads: [[x, z, half width, kind], …]
// (pointsOf). Keeps a's turn as it is where that fits; null when nothing near does.
export function fitSite({ x0, z0, a0, rect, end, out }, roads, { ok = () => true, ground = () => 0, clear = 3, slope = 4, reach = [8, 50], search = 90, step = 5, gap = JUNCTION_CLEAR, square = .6 } = {}) {
  const { lot, roadAt } = lotFits(rect, roads, { ok, ground, clear, slope })
  // (the streets' ends: junctions and roundabouts, whose rings are not among the points yet, and dead ends)
  // (only those a road from a pose tried could come near)
  const far = search + reach[1] + gap + Math.hypot(...end) + 1
  const ends = roads.filter(p => p[5] === 0 && Math.abs(p[0] - x0) < far && Math.abs(p[1] - z0) < far), nearEnd = (x, z) => ends.some(p => Math.abs(p[0] - x) < gap && Math.abs(p[1] - z) < gap && Math.hypot(p[0] - x, p[1] - z) < gap)
  const fits = (x, z, a) => {
    if (!lot(x, z, a)) return false
    // its road: straight out from its end, clear of every street until it meets one, square enough to it
    const E = along([x, z], a, ...end), O = along([x, z], a, ...out), l = Math.hypot(O[0] - E[0], O[1] - E[1]), d = [(O[0] - E[0]) / l, (O[1] - E[1]) / l]
    for (let t = 1; t <= reach[1]; t += 1) {
      const px = E[0] + d[0] * t, pz = E[1] + d[1] * t, k = roadAt(px, pz, 0)
      // (never through nor past a junction: a roundabout's ring is not in the points, so its middle looks clear)
      if (nearEnd(px, pz)) return false
      if (k < 0) { if (!ok(px, pz)) return false; continue }
      // (a street, not the motorway nor a ramp, met well clear of its junctions: roadgraph keeps them MIN_SEG apart)
      if (t < reach[0] || roads[k][3] !== 'road' || roads[k][5] < gap) return false
      // (the street's way there: from its neighbouring points)
      const q = roads[k], n = roads[k + 1]?.[4] === q[4] ? roads[k + 1] : roads[k - 1], tx = n[0] - q[0], tz = n[1] - q[1], tl = Math.hypot(tx, tz) || 1
      return Math.abs(d[0] * tz - d[1] * tx) / tl > square
    }
    return false
  }
  let best = null
  for (let r = 0; r <= search; r += step) {
    const n = r ? Math.ceil(2 * Math.PI * r / step) : 1
    for (let k = 0; k < n; k++) {
      const x = x0 + r * Math.cos(2 * Math.PI * k / n), z = z0 + r * Math.sin(2 * Math.PI * k / n)
      for (let da = 0; da < Math.PI * 2; da += Math.PI / 24) {
        const a = a0 + da, cost = r + Math.min(da, 2 * Math.PI - da) * 10
        if (best && cost >= best.cost) continue
        if (fits(x, z, a)) best = { x, z, a, cost }
      }
    }
    if (best && best.cost <= r) break
  }
  return best && { x: best.x, z: best.z, a: best.a }
}
// the streets' points for fitSite, from N: [x, z, half width, kind, segment, how far along it from its nearer end]
export const pointsOf = N => Object.values(N.segs).flatMap(s => {
  const P = s.pts, acc = [0]
  for (let i = 1; i < P.length; i++) acc.push(acc[i - 1] + dist(P[i], P[i - 1]))
  const L = acc[acc.length - 1]
  return P.map((p, i) => [p[0], p[1], (TYPES[s.type]?.w ?? 5) / 2, TYPES[s.type]?.kind ?? 'road', s.id, Math.min(acc[i], L - acc[i])])
})

// is (x, z) within r of one of the lots' roads (laid: layLots's)? (the houses keep off them)
export const nearLots = (laid, x, z, r) => laid.some(l => nearestOn(l.line, [x, z]).d < r)

// is (x, z) on a fitted site's lot (rect, or its apron, m units round it, at the site as it stands now: SITES)?
export const onLots = (x, z, m = 0, spurs = SPURS) => spurs.some(sp => {
  if (!sp.rect) return false
  // (the point in the site's frame: along's inverse, from its origin and a unit step along x)
  const o = sp.at(0, 0), ux = sp.at(1, 0), dx = ux[0] - o[0], dz = ux[1] - o[1], px = x - o[0], pz = z - o[1]
  const u = px * dx + pz * dz, v = -px * dz + pz * dx
  // (and its apron, if it has one: Snigel's, where the tankers turn in and out, land.js SNIGEL_TANK)
  return [sp.rect, sp.apron].some(r => r && u > r[0] - m && u < r[1] + m && v > r[2] - m && v < r[3] + m)
})
// points over the fitted sites' lots, every 8 units (the trees keep off them)
export const lotPoints = (spurs = SPURS) => spurs.filter(sp => sp.rect).flatMap(sp => [sp.rect, sp.apron].filter(Boolean).flatMap(([x0, x1, z0, z1]) => {
  const out = []
  for (let u = x0; u <= x1 + 4; u += 8) for (let v = z0; v <= z1 + 4; v += 8) { const [x, z] = sp.at(Math.min(u, x1), Math.min(v, z1)); out.push({ x, z, w: 12, d: 12 }) }
  return out
}))
