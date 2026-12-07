// The shape of the land: distance fields, heights, fields and sites. No three.js here.
import { WATER, FARM, RIVER_DEFS, RAIL, E18, ROADS, BORGA, REF, AIR, SOUNDS, SIGNS } from '../data.js'
import { BOARD, rng, makeNoise, clamp, lerp, smooth, sampleCurve, clipToBoard, inPoly, crossings } from './geo.js'

// ---------- sites (map units) ----------
export const DC_SPOTS = [[385, 95, .3], [350, 50, -.2], [372, 2, .5], [105, 375, .1], [120, 585, -.4], [40, 520, .2], [775, 105, -.1], [930, 250, .4], [780, 420, -.3]]
// TJ: the middle of Tjusterby (bales, tractors, press beacons)
export const TJ = [296, 204]
export const SITES = {
  station: [282, 246], depot: [212, 455], rink: [262, 182], party: [268, 214], swim: [684, 128],
  busA: [322, 182], busB: [614, 110], townhall: [600, 66], cathedral: [626, 80], manor: [288, 158],
  // Borgå station on Östbanan; its building faces the town to the north
  borgaSt: [700, 150],
  // the big SKÖLDVIK OLJERAFFINADERI sign by the Sköldvik road
  refSign: [214, 512],
  // Kungsporten (Kuninkaanportti): the shopping area where the E18 meets Kungsvägen, west of Borgå
  kungsporten: [452, 157],
}
export const ROAD_DEFS = [
  { id: 'e18', pts: E18, w: 11, kind: 'e18' },
  ...Object.entries(ROADS).map(([id, pts]) => ({ id, pts, w: 5, kind: 'road' })),
]
const AR = -AIR.a * Math.PI / 180
export const runwayLocal = (x, z) => {
  const c = Math.cos(AR), s = Math.sin(AR), dx = x - AIR.x, dz = z - AIR.y
  return [dx * c - dz * s, dx * s + dz * c]
}
export const fromRunway = (u, v) => {
  const c = Math.cos(-AR), s = Math.sin(-AR)
  return [AIR.x + u * c - v * s, AIR.y + u * s + v * c]
}

// ---------- distance fields ----------
const G = 4, X0 = BOARD.x0 - 16, Z0 = BOARD.z0 - 16
const GX = Math.ceil((BOARD.x1 - BOARD.x0 + 32) / G) + 1, GZ = Math.ceil((BOARD.z1 - BOARD.z0 + 32) / G) + 1

function field(init) { return new Float32Array(GX * GZ).fill(init) }
function stamp(F, pts, radius, offset = 0) {
  const rc = Math.ceil(radius / G)
  for (const [x, z] of pts) {
    const ci = Math.round((x - X0) / G), cj = Math.round((z - Z0) / G)
    for (let j = Math.max(0, cj - rc); j <= Math.min(GZ - 1, cj + rc); j++) {
      const dz = Z0 + j * G - z
      for (let i = Math.max(0, ci - rc); i <= Math.min(GX - 1, ci + rc); i++) {
        const d = Math.hypot(X0 + i * G - x, dz) - offset, k = j * GX + i
        if (d < F[k]) F[k] = d
      }
    }
  }
}
function sampleField(F, x, z) {
  const fx = clamp((x - X0) / G, 0, GX - 1.001), fz = clamp((z - Z0) / G, 0, GZ - 1.001)
  const i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j, k = j * GX + i
  return lerp(lerp(F[k], F[k + 1], tx), lerp(F[k + GX], F[k + GX + 1], tx), tz)
}
// densify a polyline so stamps are at most `step` apart
function dense(P, step = 1.5) {
  const out = []
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], [bx, bz] = P[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step))
    for (let k = 0; k < n; k++) out.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n])
  }
  out.push(P[P.length - 1])
  return out
}
// scanline fill of flat even-odd rings into a grid: calls hit(k) for every cell inside
function fillRings(rings, hit) {
  for (let j = 0; j < GZ; j++) {
    const z = Z0 + j * G, xs = []
    for (const R of rings) {
      const n = R.length / 2
      for (let a = 0, b = n - 1; a < n; b = a++) {
        const za = R[a * 2 + 1], zb = R[b * 2 + 1]
        if ((za > z) !== (zb > z)) xs.push(R[a * 2] + (z - za) / (zb - za) * (R[b * 2] - R[a * 2]))
      }
    }
    xs.sort((p, q) => p - q)
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const i0 = Math.max(0, Math.ceil((xs[k] - X0) / G)), i1 = Math.min(GX - 1, Math.floor((xs[k + 1] - X0) / G))
      for (let i = i0; i <= i1; i++) hit(j * GX + i)
    }
  }
}
const ringPts = R => Array.from({ length: R.length / 2 + 1 }, (_, i) => [R[(i * 2) % R.length], R[(i * 2 + 1) % R.length]])

// Make road ends meet the roads they join. The simplified OSM lines often stop near another road's end (all such
// ends meet in one point, as at the Kungsporten roundabout), run a little past the road they meet (cut them where
// they cross it), or stop just short of it (carry them on to it). Ends at the board edge stay where they are.
// Everything is worked out on the original lines, so the order of the roads doesn't matter.
function tidyEnds(roads) {
  const inside = ([x, z]) => x > BOARD.x0 + 2 && x < BOARD.x1 - 2 && z > BOARD.z0 + 2 && z < BOARD.z1 - 2
  // each end with its line running towards it (the end is last); keep: how many points stay, to: the new end
  const ends = []
  for (const r of roads) for (const atStart of [true, false]) {
    const line = atStart ? r.line.slice().reverse() : r.line
    if (inside(line.at(-1))) ends.push({ r, atStart, line, end: line.at(-1), keep: line.length, to: null })
  }
  // ends close to each other meet halfway
  for (const e of ends) {
    if (e.to) continue
    const group = ends.filter(f => f.r !== e.r && !f.to && Math.hypot(f.end[0] - e.end[0], f.end[1] - e.end[1]) < 6)
    if (!group.length) continue
    group.push(e)
    const c = [group.reduce((s, f) => s + f.end[0], 0) / group.length, group.reduce((s, f) => s + f.end[1], 0) / group.length]
    for (const f of group) f.to = c
  }
  for (const e of ends) {
    if (e.to) continue
    // does the last 10 units cross another road? then the road ends there (at the crossing farthest from the end,
    // so the whole stub goes)
    const { line } = e
    let k = line.length - 1, len = 0
    while (k > 0 && len < 10) { len += Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]); k-- }
    for (const o of roads) {
      if (o === e.r) continue
      for (let j = k + 1; j < line.length; j++) {
        const [p] = crossings([line[j - 1], line[j]], o.line)
        if (p && j < e.keep) { e.keep = j; e.to = p }
      }
    }
    if (e.to) continue
    // otherwise carried on to the nearest point of a road just ahead
    let best = 6
    for (const o of roads) {
      if (o === e.r) continue
      for (const q of o.line) { const d = Math.hypot(q[0] - e.end[0], q[1] - e.end[1]); if (d > .3 && d < best) { best = d; e.to = q.slice() } }
    }
  }
  for (const r of roads) {
    const [s, t] = [true, false].map(atStart => ends.find(e => e.r === r && e.atStart === atStart && e.to))
    // keep counts points from the far end of the line, so: drop the first n - s.keep and the last n - t.keep
    const n = r.line.length, line = r.line.slice(s ? n - s.keep : 0, t ? t.keep : n)
    if (s) line.unshift(s.to)
    if (t) line.push(t.to)
    r.line = line
  }
}

export function buildLand() {
  const noise = makeNoise(7), noise2 = makeNoise(23)

  // coast: signed distance, positive on land
  const coast = field(70)
  for (const R of WATER) stamp(coast, dense(ringPts(R)), 70)
  fillRings(WATER, k => { coast[k] *= -1 })
  for (const s of SOUNDS) stamp(coast, dense(sampleCurve(s.pts, 1.5)), s.w + 16, s.w)
  // farmland: 1 inside
  const farmF = new Uint8Array(GX * GZ)
  fillRings(FARM, k => { farmF[k] = 1 })
  // rivers: distance to the centre line, plus how much narrower than Borgå å the river is
  const river = field(60)
  const riverLines = RIVER_DEFS.map(r => ({ ...r, line: sampleCurve(r.pts, 1.5) }))
  for (const r of riverLines) stamp(river, dense(r.line), 60, -r.narrow)

  const roads = ROAD_DEFS.map(r => ({ ...r, line: clipToBoard(sampleCurve(r.pts, 1.5), -4) }))
  tidyEnds(roads)
  const roadF = field(40)
  for (const r of roads) stamp(roadF, dense(r.line), 30, r.w / 2)
  const railLine = clipToBoard(sampleCurve(RAIL, 1.5), -4)
  const railF = field(40)
  stamp(railF, dense(railLine), 30)

  const sdf = (x, z) => sampleField(coast, x, z)
  const riverD = (x, z) => sampleField(river, x, z)
  const roadD = (x, z) => sampleField(roadF, x, z)
  const railD = (x, z) => sampleField(railF, x, z)
  const farm = (x, z) => {
    const i = Math.round((x - X0) / G), j = Math.round((z - Z0) / G)
    return i >= 0 && j >= 0 && i < GX && j < GZ && farmF[j * GX + i] === 1
  }

  // ---------- heights ----------
  const hills = (x, z) => {
    const n = clamp(noise.fbm(x * .0042 + 11.3, z * .0042 - 4.1, 4) * .9 + .5, 0, 1)
    return 1.2 + 16 * n ** 1.7
  }
  const raw = (x, z) => {
    const sd = sdf(x, z)
    let h = hills(x, z) * lerp(.22, 1, smooth(8, 95, riverD(x, z)))
    if (sd >= 0) h = .7 + (h - .7) * smooth(0, 80, sd)
    else h = .7 - 2.4 * smooth(0, 3, -sd) - 1.6 * smooth(3, 14, -sd) - Math.min(9, -sd * .06)
    return h
  }
  // flat pads for things that get built later
  const pads = []
  const addPad = (x, z, r, blend, h = raw(x, z)) => pads.push({ x, z, r, blend, h })
  for (const [x, z] of DC_SPOTS) addPad(x, z, 22, 24)
  for (const k of ['station', 'borgaSt', 'depot', 'rink', 'party', 'swim']) addPad(...SITES[k], 16, 18)
  addPad(...SITES.kungsporten, 23, 10)
  let airH = 0, airN = 0
  for (let u = -AIR.len / 2; u <= AIR.len / 2; u += 10) for (let v = -80; v <= 25; v += 10) { const [x, z] = fromRunway(u, v); airH += raw(x, z); airN++ }
  airH /= airN
  const airW = (x, z) => {
    const [u, v] = runwayLocal(x, z)
    const du = Math.max(0, Math.abs(u) - AIR.len / 2 - 14), dv = Math.max(0, v - 26, -86 - v)
    return 1 - smooth(0, 40, Math.hypot(du, dv))
  }
  const padW = (x, z) => {
    let w = airW(x, z)
    for (const p of pads) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r + p.blend) w = Math.max(w, 1 - smooth(p.r, p.r + p.blend, d)) }
    return w
  }
  const base = (x, z) => {
    let h = raw(x, z)
    const aw = airW(x, z)
    if (aw > 0) h = lerp(h, airH, aw)
    for (const p of pads) {
      const d = Math.hypot(x - p.x, z - p.z)
      if (d < p.r + p.blend) h = lerp(h, p.h, 1 - smooth(p.r, p.r + p.blend, d))
    }
    return h
  }
  // roads climb over the railway wherever they cross it (the E18 and its neighbours near Tjusterby)
  const railCross = []
  for (const r of roads) for (const p of crossings(r.line, railLine)) if (!railCross.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 6)) railCross.push(p)
  const lift = (x, z) => {
    let m = 0
    for (const [cx, cz] of railCross) { const d = Math.hypot(x - cx, z - cz); if (d < 58) m = Math.max(m, 1 - smooth(18, 58, d)) }
    return 6.2 * m
  }
  // Where the E18 crosses another road it goes over it on a viaduct of its own, as in reality (no embankment: the
  // terrain only follows lift): the old Helsinki road (r0, right where both climb over Östbanan and Svartsån),
  // Lovisavägen (r4) and Västra Mannerheimleden (r9)
  const e18Line = roads.find(r => r.id === 'e18').line
  const overCross = ['r0', 'r4', 'r9'].flatMap(id => crossings(e18Line, roads.find(r => r.id === id).line))
  const over = (x, z) => {
    let m = 0
    for (const [cx, cz] of overCross) { const d = Math.hypot(x - cx, z - cz); if (d < 75) m = Math.max(m, 1 - smooth(20, 75, d)) }
    return 6.6 * m
  }
  // id: the road's id; the E18 gets its viaduct
  const roadY = (x, z, id) => Math.max(base(x, z), .55) + lift(x, z) + (id === 'e18' ? over(x, z) : 0) + .14
  const railY = (x, z) => Math.max(base(x, z), .9) + .55

  const height = (x, z) => {
    const sd = sdf(x, z), b = base(x, z), re = roadD(x, z), rl = railD(x, z)
    let h = b
    const m = smooth(1, 10, Math.min(re, rl - 6.5)) * (sd > 0 ? smooth(0, 25, sd) : .5) * (1 - padW(x, z))
    h += noise2.fbm(x * .03, z * .03, 3) * 2.6 * m
    const L = lift(x, z)
    if (L > .05) h = Math.max(h, b + L * smooth(9, -.5, re) * smooth(6.5, 9.5, rl) - .25)
    const rd = riverD(x, z)
    if (rd < 11) h = lerp(Math.min(h, -1.9), h, smooth(3.5, 11, rd))
    return h
  }
  const isWater = (x, z) => sdf(x, z) < 0 || riverD(x, z) < 6
  const builtUp = (x, z) => inPoly(x, z, BORGA) || inPoly(x, z, REF) || (x > TJ[0] - 50 && x < TJ[0] + 40 && z > TJ[1] - 54 && z < TJ[1] + 36)
  // road signs, nudged off the carriageway and the rail (trees keep clear of them: see planTrees)
  const signs = SIGNS.map(([text, x, z, a, kind]) => {
    for (let k = 0; k < 40 && (roadD(x, z) < 2.5 || railD(x, z) < 9); k++) { x += Math.cos(k * 2.4) * k * .6; z += Math.sin(k * 2.4) * k * .6 }
    return { text, x, z, a, kind }
  })
  const nearSite = (x, z, pad = 0) => {
    if (airW(x, z) > .02) return true
    for (const p of pads) if (Math.hypot(x - p.x, z - p.z) < p.r + 6 + pad) return true
    return false
  }

  // ---------- fields (patchwork) on the real farmland ----------
  const r = rng(11)
  const fields = []
  const fieldOk = (x, z) => !isWater(x, z) && sdf(x, z) > 5 && riverD(x, z) > 9 && !builtUp(x, z) && roadD(x, z) > 2 && railD(x, z) > 9 && !nearSite(x, z) &&
    x > BOARD.x0 + 4 && x < BOARD.x1 - 4 && z > BOARD.z0 + 4 && z < BOARD.z1 - 4
  const overlaps = (x, z, rad) => fields.some(f => Math.hypot(f.x - x, f.z - z) < (rad + Math.hypot(f.w, f.d) / 2) * .62)
  for (let i = 0; i < 40000 && fields.length < 300; i++) {
    const x = r.range(BOARD.x0, BOARD.x1), z = r.range(BOARD.z0, BOARD.z1), w = r.range(20, 50), d = r.range(15, 32), a = r.range(-.5, .5)
    if (!farm(x, z) || overlaps(x, z, Math.hypot(w, d) / 2)) continue
    const c = Math.cos(a), s = Math.sin(a)
    const corners = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [0, 0], [0, -d / 2], [0, d / 2], [-w / 2, 0], [w / 2, 0]].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c])
    // mostly on farmland (the real fields are smaller than these), and never on roads, water or sites
    if (!corners.every(([px, pz]) => fieldOk(px, pz)) || corners.filter(([px, pz]) => farm(px, pz)).length < 6) continue
    fields.push({ x, z, w, d, a, crop: r.pick(['hay', 'hay', 'wheat', 'barley', 'rape', 'stubble', 'oats']), rows: r() < .7 })
  }
  const inField = (x, z, pad = 0) => fields.some(f => {
    const c = Math.cos(-f.a), s = Math.sin(-f.a), u = (x - f.x) * c - (z - f.z) * s, v = (x - f.x) * s + (z - f.z) * c
    return Math.abs(u) < f.w / 2 + pad && Math.abs(v) < f.d / 2 + pad
  })

  return {
    sdf, riverD, roadD, railD, base, height, roadY, railY, lift, railCross, isWater, builtUp, nearSite, padW, airH, farm,
    fields, inField, roads, railLine, riverLines, noise, signs,
  }
}
